package com.backend.payment.controller;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.backend.payment.dto.AdminSummaryDTO;
import com.backend.payment.dto.AdminViewLedgerDTO;
import com.backend.payment.dto.PageResponse;
import com.backend.payment.dto.PaymentRequestDTO;
import com.backend.payment.dto.TransactionDTO;
import com.backend.payment.service.LedgerService;
import com.backend.payment.service.PaymentService;

import jakarta.validation.Valid;

/**
 * Everything here is gated to ROLE_ADMIN by SecurityConfig (/api/v1/admin/**).
 */
@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {

    private final PaymentService paymentService;
    private final LedgerService ledgerService;

    public AdminController(PaymentService paymentService, LedgerService ledgerService) {
        this.paymentService = paymentService;
        this.ledgerService = ledgerService;
    }

    /**
     * POST /api/v1/admin/topup
     *   Header: Idempotency-Key: <uuid>
     *   Body:   { "accountId": "<user to fund>", "amount": 1000.00 }
     *
     * Funds a user from the treasury. Idempotent exactly like a normal payment, so a
     * retried top-up can never credit twice.
     */
    @PostMapping("/topup")
    public ResponseEntity<TransactionDTO> topUp(
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @Valid @RequestBody PaymentRequestDTO request) {

        return ResponseEntity.ok(paymentService.topUp(request, idempotencyKey));
    }

    @GetMapping("/transactions")
    public ResponseEntity<PageResponse<TransactionDTO>> allTransactions(
            @PageableDefault(size = 25, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(ledgerService.allTransactions(pageable));
    }

    @GetMapping("/ledger")
    public ResponseEntity<PageResponse<AdminViewLedgerDTO>> allLedger(
            @PageableDefault(size = 25, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(ledgerService.allLedgerEntries(pageable));
    }

    /** Platform dashboard tiles in ONE call. */
    @GetMapping("/summary")
    public ResponseEntity<AdminSummaryDTO> summary() {
        return ResponseEntity.ok(ledgerService.summaryForPlatform());
    }

    /**
     * The invariant, as one number, computed by Postgres.
     * The dashboard used to fetch every ledger row just to add them up.
     */
    @GetMapping("/ledger/net")
    public ResponseEntity<java.math.BigDecimal> ledgerNet() {
        return ResponseEntity.ok(ledgerService.ledgerNetBalance());
    }
}
