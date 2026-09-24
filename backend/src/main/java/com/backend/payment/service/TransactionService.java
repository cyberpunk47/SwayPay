package com.backend.payment.service;

import java.math.BigDecimal;
import java.util.UUID;

import com.backend.payment.dto.TransactionDTO;

public interface TransactionService {
    public TransactionDTO execute(UUID fromAccount, UUID toAccount, BigDecimal amount, String idempotencyKey);

    public TransactionDTO recordFailure(UUID fromAccount, UUID toAccount, BigDecimal amount, String idempotencyKey, String reason);
}
