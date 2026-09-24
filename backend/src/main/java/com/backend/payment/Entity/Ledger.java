package com.backend.payment.Entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.backend.payment.dto.AdminViewLedgerDTO;
import com.backend.payment.dto.LedgerDTO;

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

@Entity
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Ledger {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    private Transaction transaction;
    
    @ManyToOne
    private User account;

    @Column(precision = 19 , scale = 4)
    private BigDecimal amount;

    private LocalDateTime createdAt;

    @Enumerated(EnumType.STRING)
    private EntryType entryType;

    public LedgerDTO toDTO(){
        return new LedgerDTO(id, this.transaction.getTxnId(), this.account.getId(), amount, createdAt, entryType);
    }

    public AdminViewLedgerDTO toAdminDTO(){
        return new AdminViewLedgerDTO(
            this.id, 
            this.transaction.getTxnId(), 
            this.account.getId(), 
            this.account.getName(), 
            this.account.getUsertype(), 
            this.amount, 
            this.entryType, 
            this.createdAt
        );
    }
}
