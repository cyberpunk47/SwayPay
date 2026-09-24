package com.backend.payment.service;

import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.backend.payment.Entity.User;
import com.backend.payment.Entity.UserType;
import com.backend.payment.dto.IdempotencyCheckResult;
import com.backend.payment.dto.IdempotencyStatus;
import com.backend.payment.dto.PaymentRequestDTO;
import com.backend.payment.dto.TransactionDTO;
import com.backend.payment.exceptions.SwayPayExceptions;
import com.backend.payment.exceptions.CustomExceptions.PaymentInProgressException;
import com.backend.payment.repository.UserRepository;

/**
 * Orchestrator: gate -> engine -> cache the outcome.
 *
 * Deliberately NOT @Transactional. It talks to Redis, and a transaction here
 * would hold a database connection across every Redis round trip. The database
 * transaction lives one layer down, in TransactionService.
 */
@Service
public class PaymentServiceImpl implements PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentServiceImpl.class);

    private final IdempotencyService idempotencyService;
    private final TransactionService transactionService;
    private final UserRepository userRepository;

    public PaymentServiceImpl(IdempotencyService idempotencyService, TransactionService transactionService,
            UserRepository userRepository) {
        this.idempotencyService = idempotencyService;
        this.transactionService = transactionService;
        this.userRepository = userRepository;
    }

    /**
     * A top-up is not a special kind of money movement - it is an ordinary transfer
     * whose payer happens to be the treasury. Same locks, same ledger, same
     * idempotency, zero new logic. Only the caller differs: this is reached through
     * an ADMIN-only endpoint.
     */
    @Override
    public TransactionDTO topUp(PaymentRequestDTO paymentRequestDTO, String idempotencyKey) {
        User treasury = userRepository.findByUsertype(UserType.SYSTEM).stream().findFirst()
                .orElseThrow(() -> new SwayPayExceptions("System treasury account is not configured"));
        return pay(treasury.getId(), paymentRequestDTO, idempotencyKey);
    }

    @Override
    public TransactionDTO pay(UUID fromAccount, PaymentRequestDTO paymentRequestDTO, String idempotencyKey) {

        IdempotencyCheckResult check = idempotencyService.checkAndLock(idempotencyKey);

        // Already finished, either way -> replay the stored answer, charge nothing.
        if (check.getStatus() == IdempotencyStatus.SUCCESSFUL || check.getStatus() == IdempotencyStatus.FAILED)
            return check.getCachedResponse();

        // Another request owns this key right now -> 409, do nothing.
        if (check.getStatus() == IdempotencyStatus.IN_FLIGHT)
            throw new PaymentInProgressException("Payment already in progress");

        // Anything other than CLAIMED means we do NOT own the lock. Fail loudly rather
        // than falling through and charging money on an unknown state.
        if (check.getStatus() != IdempotencyStatus.CLAIMED)
            throw new IllegalStateException("Unexpected idempotency state: " + check.getStatus());

        // NOTE: only SwayPayExceptions is caught below, on purpose. A DB timeout or a
        // dropped connection is INDETERMINATE - the money may or may not have moved -
        // so it must become PENDING_RECONCILIATION, never FAILED. Calling it FAILED
        // would invite a retry under a fresh key and double-charge. Until
        // ReconciliationService exists, such a key stays IN_FLIGHT in Redis and is
        // released by the staleness check in IdempotencyServiceImpl.
        try {
            TransactionDTO dto = transactionService.execute(
                    fromAccount,
                    paymentRequestDTO.getAccountId(),
                    paymentRequestDTO.getAmount(),
                    idempotencyKey);
            idempotencyService.markCompleted(idempotencyKey, dto);
            return dto;

        } catch (SwayPayExceptions e) {
            // execute() threw, so its transaction rolled back and no money moved.
            // Record the attempt in a fresh transaction - this class is not
            // transactional, so the call below simply starts its own.
            //
            // The inner try/catch is not optional. Bookkeeping inside a catch block
            // must never throw, or the new exception replaces the real one, markFailed
            // never runs, and the caller is told the wrong thing.
            try {
                TransactionDTO failed = transactionService.recordFailure(
                        fromAccount,
                        paymentRequestDTO.getAccountId(),
                        paymentRequestDTO.getAmount(),
                        idempotencyKey,
                        e.getMessage());
                idempotencyService.markFailed(idempotencyKey, failed);
            } catch (Exception bookkeepingFailed) {
                log.error("could not record failure for idempotency key {}", idempotencyKey, bookkeepingFailed);
            }
            throw e; // the ORIGINAL error is what reaches the client
        }
    }
}
