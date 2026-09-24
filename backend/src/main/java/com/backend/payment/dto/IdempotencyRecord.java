package com.backend.payment.dto;

import java.time.Instant;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class IdempotencyRecord {
    private IdempotencyStatus status;
    private String transactionId;
    private String responseBody;
    private Instant createdAt;
}