package com.backend.payment.dto;

import java.time.LocalDateTime;
import java.util.UUID;

import com.backend.payment.Entity.EntryType;
import com.backend.payment.Entity.UserType;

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
    private Long amount;
    private EntryType entryType;
    private LocalDateTime createdAt;

    
    
}
