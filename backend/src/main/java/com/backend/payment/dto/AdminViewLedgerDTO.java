package com.backend.payment.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

import com.backend.payment.Entity.EntryType;
import com.backend.payment.Entity.UserType;

import jakarta.persistence.Column;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class AdminViewLedgerDTO {
    private Long id;
    private UUID transactionId;
    private UUID accountId;
    private String accountName;      // sirf naam chahiye, poora User object nahi
    private UserType userType;
    // We Use Big Decimal With Scale 4 to handle the tax and percentages but customer History Scale Should be Only to scale = 2
    private BigDecimal amount;
    private EntryType entryType;
    private LocalDateTime createdAt;

    
    
}
