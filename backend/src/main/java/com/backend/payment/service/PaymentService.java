package com.backend.payment.service;

import java.util.UUID;

import com.backend.payment.dto.PaymentRequestDTO;
import com.backend.payment.dto.TransactionDTO;

public interface PaymentService {
    public TransactionDTO pay(UUID fromAccount , PaymentRequestDTO paymentRequestDTO, String idempotencyString);

    /** Admin-only: funds a user from the SYSTEM treasury. */
    public TransactionDTO topUp(PaymentRequestDTO paymentRequestDTO, String idempotencyKey);
}
