package com.backend.payment.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.backend.payment.Entity.EntryType;
import com.backend.payment.Entity.Ledger;
import com.backend.payment.Entity.Transaction;
import com.backend.payment.Entity.TransactionStatus;
import com.backend.payment.Entity.User;
import com.backend.payment.Entity.UserType;
import com.backend.payment.dto.TransactionDTO;
import com.backend.payment.exceptions.SwayPayExceptions;
import com.backend.payment.repository.LedgerRepository;
import com.backend.payment.repository.TransactionRepository;
import com.backend.payment.repository.UserRepository;

@Service
public class TransactionServiceImpl implements TransactionService {

    private final TransactionRepository transactionRepository;
    private final UserRepository userRepository;
    private final LedgerRepository ledgerRepository;

    public TransactionServiceImpl(TransactionRepository transactionRepository, UserRepository userRepository,
            LedgerRepository ledgerRepository) {
        this.transactionRepository = transactionRepository;
        this.userRepository = userRepository;
        this.ledgerRepository = ledgerRepository;
    }

    @Override
    @Transactional
    public TransactionDTO execute(UUID fromAccount, UUID toAccount, BigDecimal amount, String idempotencyKey) {
        // ---- guards: reject nonsense before taking any lock ----
        if (fromAccount.equals(toAccount)) // paying yourself moves no money
            throw new SwayPayExceptions("Cannot transfer to the same account");
        if (amount.compareTo(BigDecimal.ZERO) <= 0) // DB has CHECK (amount > 0) too — this is the nice error
            throw new SwayPayExceptions("Amount must be greater than zero");
        /*
         * WHY WE LOCK IN ID ORDER (not in payer -> payee order)
         *
         * Moving money touches two rows, and both stay locked until commit.
         * If each request locked payer first, two opposite transfers would take
         * the same two locks in opposite orders and wait on each other forever:
         *
         * Ali(1111) -> Zara(9999) Zara(9999) -> Ali(1111)
         * t1 locks Ali OK
         * t2 locks Zara OK
         * t3 wants Zara BLOCKED
         * t4 wants Ali BLOCKED
         *
         * Each holds the row the other needs, and neither releases before commit.
         * Postgres detects the cycle after ~1s and kills one: "deadlock detected".
         *
         * Fix: every request locks the SMALLER uuid first, whichever direction the
         * money flows. Both requests above then ask for Ali(1111) first, so the
         * second one waits while holding nothing. No cycle can form.
         *
         * This holds for chains of any length: a thread only ever waits on an id
         * larger than the one it already holds, so a cycle would require X < Y < X.
         *
         * Note: compareTo() only decides the ORDER. The lock itself comes from
         * 
         * @Lock(PESSIMISTIC_WRITE) on findByIdForUpdate, which Hibernate turns into
         * SELECT ... FOR UPDATE.
         */
        UUID first = fromAccount.compareTo(toAccount) < 0 ? fromAccount : toAccount;
        UUID second = fromAccount.compareTo(toAccount) < 0 ? toAccount : fromAccount;

        User firstUser = userRepository.findByIdForUpdate(first)
                .orElseThrow(() -> new SwayPayExceptions("User not found with id: " + first));
        User secondUser = userRepository.findByIdForUpdate(second)
                .orElseThrow(() -> new SwayPayExceptions("User not found with id: " + second));

        User sendUser = fromAccount.equals(firstUser.getId()) ? firstUser : secondUser;
        User receiveUser = fromAccount.equals(firstUser.getId()) ? secondUser : firstUser;

        // ---- 3: balance check. INSIDE the lock, so nobody can spend it between check
        // and deduct ----
        // The SYSTEM treasury has no balance ceiling: it represents money entering the
        // platform from outside, so it is *meant* to go negative. The DB constraint
        // users_balance_non_negative carries the same exemption (see V3).
        boolean fundedFromOutside = sendUser.getUsertype() == UserType.SYSTEM;
        if (!fundedFromOutside && sendUser.getBalance().compareTo(amount) < 0) // compareTo, never < — BigDecimal is an object
            throw new SwayPayExceptions("Insufficient balance");

        // ---- 4: move the money ----
        sendUser.setBalance(sendUser.getBalance().subtract(amount)); // BigDecimal is immutable:
        receiveUser.setBalance(receiveUser.getBalance().add(amount)); // subtract() RETURNS a new value
        userRepository.save(sendUser);
        userRepository.save(receiveUser);
        // ---- 5: the transaction record ----
        Transaction txn = new Transaction();
        txn.setTxnId(UUID.randomUUID()); // public reference; the reconciler finds rows by this
        txn.setIdempotencyKey(idempotencyKey); // UNIQUE column — a duplicate here throws, and that's the backstop
                                               // working
        txn.setAmount(amount);
        txn.setFromAccount(sendUser);
        txn.setToAccount(receiveUser);
        txn.setCreatedAt(LocalDateTime.now());
        txn.setTransactionStatus(TransactionStatus.SUCCESSFUL);
        txn.setCompletedAt(LocalDateTime.now());
        txn = transactionRepository.save(txn); // reassign — save() returns the row with its generated id

        // ---- 6: two ledger rows. Direction lives in entryType, amount stays positive
        // ----
        ledgerRepository.saveAll(List.of(
                entry(txn, sendUser, amount, EntryType.DEBIT),
                entry(txn, receiveUser, amount, EntryType.CREDIT)));

        // ---- 7 ----
        return txn.toDTO();
    }

    // small helper so the debit and credit read as mirror images of each other
    private Ledger entry(Transaction txn, User account, BigDecimal amount, EntryType type) {
        Ledger l = new Ledger();
        l.setTransaction(txn);
        l.setAccount(account);
        l.setAmount(amount);
        l.setEntryType(type);
        l.setCreatedAt(LocalDateTime.now());
        return l;
    }

    /**
     * Records a payment attempt that did NOT move money. Writes one Transaction row
     * and no ledger rows.
     *
     * Two deliberate differences from execute():
     *
     * 1. findById, not findByIdForUpdate. Nothing here touches a balance, so taking
     *    row locks would block other payments on these accounts for no reason.
     *    No locks also means no lock-ordering to worry about.
     *
     * 2. orElse(null), not orElseThrow. This method runs inside a catch block. If it
     *    throws, the new exception replaces the real failure and markFailed() never
     *    runs, leaving the idempotency key stuck IN_FLIGHT. "User not found" is in
     *    fact a common reason to get here, so throwing on it would be the worst case.
     *    A null account is honest: the account really did not exist, and
     *    failureReason says so.
     */
    @Override
    @Transactional
    public TransactionDTO recordFailure(UUID fromAccount, UUID toAccount, BigDecimal amount, String idempotencyKey,
            String failureReason) {

        User sendUser = userRepository.findById(fromAccount).orElse(null);
        User receiveUser = userRepository.findById(toAccount).orElse(null);

        Transaction txn = new Transaction();
        txn.setTxnId(UUID.randomUUID());
        txn.setIdempotencyKey(idempotencyKey);   // UNIQUE: lets the DB fallback replay this failure if Redis dies
        txn.setAmount(amount);
        txn.setFromAccount(sendUser);
        txn.setToAccount(receiveUser);
        txn.setCreatedAt(LocalDateTime.now());
        txn.setTransactionStatus(TransactionStatus.FAILED);
        txn.setCompletedAt(LocalDateTime.now());
        txn.setFailureReason(failureReason);
        txn = transactionRepository.save(txn);
        return txn.toDTO();
    }
}
