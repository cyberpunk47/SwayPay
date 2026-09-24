package com.backend.payment.service;

import java.math.BigDecimal;
import java.util.UUID;

import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.backend.payment.Entity.Transaction;
import com.backend.payment.dto.AdminSummaryDTO;
import com.backend.payment.dto.AdminViewLedgerDTO;
import com.backend.payment.dto.LedgerDTO;
import com.backend.payment.dto.PageResponse;
import com.backend.payment.dto.TransactionDTO;
import com.backend.payment.dto.UserSummaryDTO;
import com.backend.payment.exceptions.SwayPayExceptions;
import com.backend.payment.repository.LedgerRepository;
import com.backend.payment.repository.TransactionRepository;
import com.backend.payment.repository.UserRepository;

/**
 * Read-only views over the ledger and transaction history.
 *
 * readOnly = true lets Hibernate skip dirty-checking on these entities; nothing
 * here writes.
 */
@Service
@Transactional(readOnly = true)
public class LedgerServiceImpl implements LedgerService {

    private final TransactionRepository transactionRepository;
    private final LedgerRepository ledgerRepository;
    private final UserRepository userRepository;

    public LedgerServiceImpl(TransactionRepository transactionRepository, LedgerRepository ledgerRepository,
            UserRepository userRepository) {
        this.transactionRepository = transactionRepository;
        this.ledgerRepository = ledgerRepository;
        this.userRepository = userRepository;
    }

    @Override
    public PageResponse<TransactionDTO> myTransactions(UUID userId, Pageable pageable) {
        return PageResponse.of(transactionRepository.findAllForUser(userId, pageable), Transaction::toDTO);
    }

    /**
     * Role alone is not enough. A user may read THEIR OWN payment only - checking the
     * role but not the ownership is the classic IDOR hole, so both gates apply.
     */
    @Override
    public TransactionDTO byTxnId(UUID txnId, UUID requesterId, boolean isAdmin) {
        Transaction txn = transactionRepository.findByTxnId(txnId)
                .orElseThrow(() -> new SwayPayExceptions("Transaction not found: " + txnId));

        boolean isParticipant =
                (txn.getFromAccount() != null && txn.getFromAccount().getId().equals(requesterId))
             || (txn.getToAccount() != null && txn.getToAccount().getId().equals(requesterId));

        if (!isAdmin && !isParticipant) {
            // Same message as "not found" on purpose: telling a stranger that a
            // transaction exists but is not theirs is itself a small leak.
            throw new SwayPayExceptions("Transaction not found: " + txnId);
        }
        return txn.toDTO();
    }

    @Override
    public PageResponse<LedgerDTO> myLedger(UUID userId, Pageable pageable) {
        return PageResponse.of(ledgerRepository.findForAccount(userId, pageable), l -> l.toDTO());
    }

    @Override
    public PageResponse<TransactionDTO> allTransactions(Pageable pageable) {
        return PageResponse.of(transactionRepository.findAllWithAccounts(pageable), Transaction::toDTO);
    }

    @Override
    public PageResponse<AdminViewLedgerDTO> allLedgerEntries(Pageable pageable) {
        return PageResponse.of(ledgerRepository.findAllWithRefs(pageable), l -> l.toAdminDTO());
    }

    @Override
    public BigDecimal ledgerNetBalance() {
        // Computed by Postgres. Summing in Java would mean loading every row just to
        // display one number, which is what the dashboard used to do.
        return ledgerRepository.netBalance();
    }

    @Override
    public UserSummaryDTO summaryForUser(UUID userId, BigDecimal currentBalance) {
        UserSummaryDTO summary = transactionRepository.summaryForUser(userId);
        summary.setBalance(currentBalance);
        summary.setFailedCount(transactionRepository.countFailedForUser(userId));
        return summary;
    }

    @Override
    public AdminSummaryDTO summaryForPlatform() {
        AdminSummaryDTO summary = transactionRepository.summaryForPlatform();
        summary.setAccountCount(userRepository.count());
        summary.setLedgerNet(ledgerRepository.netBalance());
        return summary;
    }
}
