package com.backend.payment.dto;

import java.math.BigDecimal;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Platform-wide dashboard numbers, aggregated by Postgres. */
@Data
@AllArgsConstructor
@NoArgsConstructor
public class AdminSummaryDTO {
    private BigDecimal totalVolume;
    private long transactionCount;
    private long successfulCount;
    private long failedCount;

    // filled in by the service
    private long accountCount;
    private BigDecimal ledgerNet;

    public AdminSummaryDTO(BigDecimal totalVolume, long transactionCount, long successfulCount, long failedCount) {
        this(totalVolume, transactionCount, successfulCount, failedCount, 0, BigDecimal.ZERO);
    }
}
