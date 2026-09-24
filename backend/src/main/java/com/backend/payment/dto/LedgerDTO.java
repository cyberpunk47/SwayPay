package com.backend.payment.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

import com.backend.payment.Entity.EntryType;
import com.backend.payment.Entity.Ledger;

import jakarta.persistence.Column;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class LedgerDTO {
    private Long id;
    private UUID transactionId;
    private UUID accountId;
    private BigDecimal amount;
    private LocalDateTime createdAt;
    private EntryType entryType;

    // public Ledger toEntity(){
    //     Ledger ledger = new Ledger();
    //     ledger.setId(this.id);
    //     ledger.setAmount(this.amount);
    //     ledger.setCreatedAt(this.createdAt);
    //     ledger.setEntryType(this.entryType);
    //     // transaction and account must be set by the service layer using the IDs
    //     return ledger;
    // }
    public Ledger toEntity(){
        return new Ledger(this.id, null,null, this.amount, this.createdAt, this.entryType);
    }

}
