package com.backend.payment.service;

import java.time.Instant;

import com.backend.payment.dto.IdempotencyCheckResult;
import com.backend.payment.dto.TransactionDTO;

public interface IdempotencyService {
    IdempotencyCheckResult checkAndLock(String idempotencyKey);

    void markCompleted(String idempotencyKey, TransactionDTO response);
    void markFailed(String idempotencyKey , TransactionDTO transactionDTO);
    boolean isStale(Instant createdAt);

}
