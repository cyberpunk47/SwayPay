package com.backend.payment.Entity;

import java.math.BigInteger;
import java.time.LocalDateTime;
import java.util.UUID;

import com.backend.payment.dto.TransactionDTO;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Entity
public class Transaction {
   
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private UUID txnId;
    @Column(unique = true)
    private String idempotencyKey;
    private Long amount;
    
    // Many to One ---- As Many transaction Can occur from same user 
    @ManyToOne
    private User fromAccount;

    @ManyToOne
    private User toAccount;

    private LocalDateTime createdAt;
    
    @Enumerated(EnumType.STRING)
    private TransactionStatus transactionStatus;

    public TransactionDTO toDTO(){
        return new TransactionDTO(
            this.id,
            this.txnId,
            this.idempotencyKey,
            this.amount,
            this.fromAccount,
            this.toAccount,
            this.createdAt,
            this.transactionStatus);
    }
}
