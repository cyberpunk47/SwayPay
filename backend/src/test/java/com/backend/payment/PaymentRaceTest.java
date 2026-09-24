package com.backend.payment;

import static com.backend.payment.ConcurrencySupport.newKey;
import static com.backend.payment.ConcurrencySupport.rupees;
import static com.backend.payment.ConcurrencySupport.stampede;
import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import com.backend.payment.Entity.EntryType;
import com.backend.payment.Entity.Transaction;
import com.backend.payment.Entity.TransactionStatus;
import com.backend.payment.Entity.User;
import com.backend.payment.Entity.UserType;
import com.backend.payment.dto.PaymentRequestDTO;
import com.backend.payment.repository.LedgerRepository;
import com.backend.payment.repository.TransactionRepository;
import com.backend.payment.repository.UserRepository;
import com.backend.payment.service.PaymentService;

/**
 * These tests are deliberately NOT annotated @Transactional.
 *
 * A @Transactional test rolls back at the end and, worse, keeps everything in one
 * uncommitted transaction - so the worker threads could never see each other's
 * writes and every race would silently "pass". Real commits are the point here, so
 * the rows are cleaned up by hand in @AfterEach instead.
 *
 * Requires Postgres and Redis to be running, because row locks and the idempotency
 * claim cannot be simulated with an in-memory database.
 */
@SpringBootTest
class PaymentRaceTest {

    @Autowired PaymentService paymentService;
    @Autowired UserRepository userRepository;
    @Autowired TransactionRepository transactionRepository;
    @Autowired LedgerRepository ledgerRepository;

    private User alice;
    private User bob;

    @BeforeEach
    void setUp() {
        alice = newUser("race-alice", "1000.0000");
        bob = newUser("race-bob", "1000.0000");
    }

    @AfterEach
    void tearDown() {
        // ledger first: it points at transactions, which point at users
        List<UUID> ids = List.of(alice.getId(), bob.getId());
        ledgerRepository.deleteAll(
                ledgerRepository.findAll().stream()
                        .filter(l -> l.getAccount() != null && ids.contains(l.getAccount().getId()))
                        .toList());
        transactionRepository.deleteAll(
                transactionRepository.findAll().stream()
                        .filter(t -> (t.getFromAccount() != null && ids.contains(t.getFromAccount().getId()))
                                  || (t.getToAccount() != null && ids.contains(t.getToAccount().getId())))
                        .toList());
        userRepository.deleteAll(List.of(alice, bob));
    }

    private User newUser(String name, String balance) {
        User u = new User();
        u.setName(name);
        u.setEmail(name + "-" + UUID.randomUUID() + "@test.local");
        u.setPassword("NOT-A-LOGIN");
        u.setUsertype(UserType.INDIVIDUAL);
        u.setBalance(rupees(balance));
        u.setCreatedAt(LocalDateTime.now());
        return userRepository.save(u);
    }

    private PaymentRequestDTO to(User payee, String amount) {
        return new PaymentRequestDTO(payee.getId(), rupees(amount));
    }

    private BigDecimal balanceOf(User u) {
        return userRepository.findById(u.getId()).orElseThrow().getBalance();
    }

    /* ====================================================================
       1. IDEMPOTENCY STORM
       The "user mashes Pay 50 times" case. One intent, one key, 50 requests.
       ==================================================================== */
    @Test
    @DisplayName("50 requests with the SAME idempotency key charge exactly once")
    void sameKeyChargesOnce() throws Exception {
        String key = newKey();

        var results = stampede(50, () -> paymentService.pay(alice.getId(), to(bob, "300.00"), key));

        long succeeded = results.stream().filter(r -> r.ok()).count();
        assertThat(succeeded).as("at least one request must get a real answer").isPositive();

        // The only thing that matters: how many times did money actually move?
        List<Transaction> rows = transactionRepository.findAll().stream()
                .filter(t -> key.equals(t.getIdempotencyKey())).toList();

        assertThat(rows).as("exactly one transaction row per idempotency key").hasSize(1);

        long legs = ledgerRepository.countByTransaction_Id(rows.get(0).getId());
        assertThat(legs).as("one debit + one credit, never more").isEqualTo(2);

        assertThat(balanceOf(alice)).isEqualByComparingTo(rupees("700.00"));
        assertThat(balanceOf(bob)).isEqualByComparingTo(rupees("1300.00"));
    }

    /* ====================================================================
       2. LOST UPDATE / OVERDRAFT
       20 threads, 20 DIFFERENT keys, all spending the same balance.
       Without SELECT ... FOR UPDATE this is where money gets invented.
       ==================================================================== */
    @Test
    @DisplayName("Concurrent spends can never drive a balance negative")
    void balanceNeverGoesNegative() throws Exception {
        // 1000 available, 20 attempts of 100 -> exactly 10 must win
        var results = stampede(20,
                () -> paymentService.pay(alice.getId(), to(bob, "100.00"), newKey()));

        long succeeded = results.stream().filter(r -> r.ok()).count();

        assertThat(balanceOf(alice))
                .as("never negative, no matter how the threads interleaved")
                .isGreaterThanOrEqualTo(BigDecimal.ZERO);

        assertThat(succeeded).as("only what the balance could fund").isEqualTo(10);
        assertThat(balanceOf(alice)).isEqualByComparingTo(rupees("0.00"));
        assertThat(balanceOf(bob)).isEqualByComparingTo(rupees("2000.00"));
    }

    /* ====================================================================
       3. DEADLOCK
       A->B and B->A at the same instant. In payer-first lock order this
       deadlocks within seconds. In id order it cannot.
       ==================================================================== */
    @Test
    @DisplayName("Opposite-direction transfers do not deadlock")
    void bidirectionalTransfersDoNotDeadlock() throws Exception {
        var results = stampede(40, () -> {
            boolean alicePays = Thread.currentThread().getId() % 2 == 0;
            return alicePays
                    ? paymentService.pay(alice.getId(), to(bob, "10.00"), newKey())
                    : paymentService.pay(bob.getId(), to(alice, "10.00"), newKey());
        });

        String deadlocks = results.stream()
                .filter(r -> !r.ok())
                .map(r -> String.valueOf(r.error()))
                .filter(m -> m.toLowerCase().contains("deadlock"))
                .findFirst().orElse(null);

        assertThat(deadlocks).as("lock ordering should make a cycle impossible").isNull();
        assertLedgerBalances();
    }

    /* ====================================================================
       4. THE INVARIANT
       Whatever happened above, money was never created or destroyed.
       ==================================================================== */
    @Test
    @DisplayName("Ledger sums to zero after a mixed storm")
    void ledgerSumsToZero() throws Exception {
        stampede(30, () -> {
            boolean alicePays = System.nanoTime() % 2 == 0;
            String amount = (System.nanoTime() % 3 == 0) ? "5000.00" : "25.00"; // some must fail
            return alicePays
                    ? paymentService.pay(alice.getId(), to(bob, amount), newKey())
                    : paymentService.pay(bob.getId(), to(alice, amount), newKey());
        });

        assertLedgerBalances();

        // A failed payment is still recorded, but it must never write ledger rows.
        transactionRepository.findAll().stream()
                .filter(t -> t.getTransactionStatus() == TransactionStatus.FAILED)
                .forEach(t -> assertThat(ledgerRepository.countByTransaction_Id(t.getId()))
                        .as("a failure moved no money, so it has no ledger legs")
                        .isZero());
    }

    private void assertLedgerBalances() {
        BigDecimal net = ledgerRepository.findAll().stream()
                .map(l -> l.getEntryType() == EntryType.CREDIT ? l.getAmount() : l.getAmount().negate())
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        assertThat(net)
                .as("credits minus debits across the whole ledger")
                .isEqualByComparingTo(BigDecimal.ZERO);
    }
}
