package com.backend.payment.dto;

public enum IdempotencyStatus {
    CLAIMED,
    IN_FLIGHT,
    SUCCESSFUL,
    FAILED
}
