package com.backend.payment.service;

import java.math.BigDecimal;
import java.util.UUID;

import org.springframework.data.domain.Pageable;

import com.backend.payment.dto.AdminSummaryDTO;
import com.backend.payment.dto.AdminViewLedgerDTO;
import com.backend.payment.dto.LedgerDTO;
import com.backend.payment.dto.PageResponse;
import com.backend.payment.dto.TransactionDTO;
import com.backend.payment.dto.UserSummaryDTO;

public interface LedgerService {

    PageResponse<TransactionDTO> myTransactions(UUID userId, Pageable pageable);

    TransactionDTO byTxnId(UUID txnId, UUID requesterId, boolean isAdmin);

    PageResponse<LedgerDTO> myLedger(UUID userId, Pageable pageable);

    PageResponse<TransactionDTO> allTransactions(Pageable pageable);

    PageResponse<AdminViewLedgerDTO> allLedgerEntries(Pageable pageable);

    /** Credits minus debits across the whole ledger. Must always be zero. */
    BigDecimal ledgerNetBalance();

    /** Dashboard tiles for one account, in a single aggregate query. */
    UserSummaryDTO summaryForUser(UUID userId, BigDecimal currentBalance);

    /** Dashboard tiles for the whole platform. */
    AdminSummaryDTO summaryForPlatform();
}
