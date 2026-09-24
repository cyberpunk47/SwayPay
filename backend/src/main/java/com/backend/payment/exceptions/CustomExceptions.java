package com.backend.payment.exceptions;

public class CustomExceptions {
    public static class PaymentInProgressException extends SwayPayExceptions {
        public PaymentInProgressException(String message) {
            super(message);
        }
    }
}
