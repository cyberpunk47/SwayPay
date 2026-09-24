package com.backend.payment.dto;

import java.math.BigDecimal;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Dashboard numbers for one account, aggregated by Postgres.
 *
 * The dashboards used to download the transaction list and add it up in the
 * browser. That is wrong twice over: it ships thousands of rows to render four
 * tiles, and once the list is paginated the totals silently become "the newest
 * page" instead of "everything".
 */
@Data
@AllArgsConstructor
@NoArgsConstructor
public class UserSummaryDTO {
    private BigDecimal totalSent;
    private BigDecimal totalReceived;
    private long sentCount;
    private long receivedCount;

    // filled in by the service, not by the aggregate query
    private BigDecimal balance;
    private long failedCount;

    public UserSummaryDTO(BigDecimal totalSent, BigDecimal totalReceived, long sentCount, long receivedCount) {
        this(totalSent, totalReceived, sentCount, receivedCount, BigDecimal.ZERO, 0);
    }
}
