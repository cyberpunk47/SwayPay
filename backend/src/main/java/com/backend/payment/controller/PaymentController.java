package com.backend.payment.controller;

import java.util.UUID;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.backend.payment.dto.LedgerDTO;
import com.backend.payment.dto.PageResponse;
import com.backend.payment.dto.PaymentRequestDTO;
import com.backend.payment.dto.TransactionDTO;
import com.backend.payment.dto.UserSummaryDTO;
import com.backend.payment.dto.UserDTO;
import com.backend.payment.service.LedgerService;
import com.backend.payment.service.PaymentService;
import com.backend.payment.service.UserService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/payments")
public class PaymentController {

    private final PaymentService paymentService;
    private final LedgerService ledgerService;
    private final UserService userService;

    public PaymentController(PaymentService paymentService, LedgerService ledgerService, UserService userService) {
        this.paymentService = paymentService;
        this.ledgerService = ledgerService;
        this.userService = userService;
    }

    /**
     * POST /api/v1/payments
     *   Header: Idempotency-Key: <uuid the caller generates, one per payment intent>
     *   Body:   { "accountId": "<payee uuid>", "amount": 500.00 }
     *
     * The payer comes from the JWT, never from the body. If the body carried the
     * payer's id, anyone could send someone else's uuid and drain their account -
     * that is IDOR, the most common API vulnerability there is.
     */
    @PostMapping
    public ResponseEntity<TransactionDTO> pay(
            Authentication authentication,
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @Valid @RequestBody PaymentRequestDTO request) {

        UUID payerId = me(authentication).getId();
        return ResponseEntity.ok(paymentService.pay(payerId, request, idempotencyKey));
    }

    /**
     * Every transaction this user was on either side of, newest first.
     *
     * Paged. Returning the full history was fine with ten rows and fell over at a
     * few thousand - the server serialised all of them and the browser rendered all
     * of them, on every visit.
     *
     *   GET /payments?page=0&size=20
     */
    @GetMapping
    public ResponseEntity<PageResponse<TransactionDTO>> myTransactions(
            Authentication authentication,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(ledgerService.myTransactions(me(authentication).getId(), pageable));
    }

    /** This user's ledger entries - the debit/credit legs, not the transactions. */
    @GetMapping("/ledger")
    public ResponseEntity<PageResponse<LedgerDTO>> myLedger(
            Authentication authentication,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(ledgerService.myLedger(me(authentication).getId(), pageable));
    }

    /** One transaction, but only if the caller was part of it (or is an admin). */
    @GetMapping("/{txnId}")
    public ResponseEntity<TransactionDTO> one(Authentication authentication, @PathVariable UUID txnId) {
        UserDTO caller = me(authentication);
        boolean isAdmin = "ADMIN".equals(String.valueOf(caller.getUserType()));
        return ResponseEntity.ok(ledgerService.byTxnId(txnId, caller.getId(), isAdmin));
    }

    /**
     * Dashboard tiles in ONE small call.
     *
     *   GET /payments/summary
     *
     * Four aggregates from Postgres instead of shipping the whole transaction list
     * to the browser so it can add things up.
     */
    @GetMapping("/summary")
    public ResponseEntity<UserSummaryDTO> summary(Authentication authentication) {
        UserDTO caller = me(authentication);
        return ResponseEntity.ok(ledgerService.summaryForUser(caller.getId(), caller.getBalance()));
    }

    private UserDTO me(Authentication authentication) {
        return userService.getProfile(authentication.getName());
    }
}
