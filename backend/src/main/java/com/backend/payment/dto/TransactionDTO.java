package com.backend.payment.dto;

import java.time.LocalDateTime;
import java.util.UUID;

import com.backend.payment.Entity.Transaction;
import com.backend.payment.Entity.TransactionStatus;

import com.backend.payment.Entity.User;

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
    private Long amount;
    private User fromAccount;
    private User toAccount;
    private LocalDateTime createdAt;
    private TransactionStatus transactionStatus;

    public Transaction toEntity(){
        return new Transaction(
            this.id, 
            this.txnId, 
            this.idempotencyKey, 
            this.amount, 
            this.fromAccount, 
            this.toAccount, 
            this.createdAt, 
            this.transactionStatus
        );
    }
}
