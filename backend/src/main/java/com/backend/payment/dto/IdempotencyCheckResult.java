package com.backend.payment.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class IdempotencyCheckResult {
    private IdempotencyStatus status;
    private TransactionDTO cachedResponse;
}
