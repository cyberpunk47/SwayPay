package com.backend.payment.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

import com.backend.payment.Entity.TransactionStatus;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class TransactionDTO {
    
    private Long id;
    private UUID txnId;
    private String idempotencyKey;
    private BigDecimal amount;
    private UUID fromAccount;
    private String fromAccountName;
    private UUID toAccount;
    private String toAccountName;
    private LocalDateTime createdAt;
    private TransactionStatus transactionStatus;
    private String failureReason;
    private LocalDateTime completedAt;
}

