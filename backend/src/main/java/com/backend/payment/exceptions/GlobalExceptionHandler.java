package com.backend.payment.exceptions;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingRequestHeaderException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.backend.payment.dto.ErrorResponseDTO;
import com.backend.payment.exceptions.CustomExceptions.PaymentInProgressException;

/**
 * Turns exceptions into HTTP status codes. Without this every business error is a
 * 500 with a stack trace, which tells a client nothing and leaks internals.
 *
 * Spring picks the MOST SPECIFIC handler, so PaymentInProgressException is matched
 * here even though it extends SwayPayExceptions.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    /**
     * Another request owns this idempotency key right now. 409 tells the client
     * "poll, don't retry with a new key" - the one answer that authorises nothing.
     */
    @ExceptionHandler(PaymentInProgressException.class)
    public ResponseEntity<ErrorResponseDTO> inProgress(PaymentInProgressException e) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .header("Retry-After", "1")
                .body(ErrorResponseDTO.of("PAYMENT_IN_PROGRESS", e.getMessage()));
    }

    /**
     * Business rule said no: insufficient balance, self-transfer, unknown account.
     * The request was well-formed, so 422 rather than 400.
     */
    @ExceptionHandler(SwayPayExceptions.class)
    public ResponseEntity<ErrorResponseDTO> business(SwayPayExceptions e) {
        return ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY)
                .body(ErrorResponseDTO.of("PAYMENT_REJECTED", e.getMessage()));
    }

    /**
     * A database constraint fired - almost always UNIQUE(idempotency_key), meaning a
     * duplicate slipped past Redis. That is the backstop doing its job, so it becomes
     * a clean 409 instead of a 500.
     */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponseDTO> constraint(DataIntegrityViolationException e) {
        log.warn("database constraint rejected a write", e);
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(ErrorResponseDTO.of("DUPLICATE_REQUEST",
                        "This request conflicts with one already recorded"));
    }

    /** @Valid failed on the request body. */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponseDTO> validation(MethodArgumentNotValidException e) {
        String detail = e.getBindingResult().getFieldErrors().stream()
                .map(f -> f.getField() + ": " + f.getDefaultMessage())
                .reduce((a, b) -> a + "; " + b)
                .orElse("invalid request");
        return ResponseEntity.badRequest()
                .body(ErrorResponseDTO.of("VALIDATION_ERROR", detail));
    }

    /** Caller forgot the Idempotency-Key header. */
    @ExceptionHandler(MissingRequestHeaderException.class)
    public ResponseEntity<ErrorResponseDTO> missingHeader(MissingRequestHeaderException e) {
        return ResponseEntity.badRequest()
                .body(ErrorResponseDTO.of("MISSING_HEADER",
                        "Required header is missing: " + e.getHeaderName()));
    }

    /**
     * Redis is unreachable, so the idempotency gate cannot run.
     *
     * This system FAILS CLOSED: rather than process a payment it cannot deduplicate,
     * it refuses. 503 with Retry-After tells the caller to come back, and - crucially
     * - that nothing happened, so retrying the SAME key is safe.
     */
    @ExceptionHandler(RedisConnectionFailureException.class)
    public ResponseEntity<ErrorResponseDTO> redisDown(RedisConnectionFailureException e) {
        log.error("idempotency store unreachable - refusing payments", e);
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .header("Retry-After", "5")
                .body(ErrorResponseDTO.of("IDEMPOTENCY_STORE_DOWN",
                        "Payments are temporarily unavailable. Nothing was charged."));
    }

    /**
     * Anything unplanned. Log the real cause, return a generic message - never echo an
     * internal exception to a client.
     */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponseDTO> unexpected(Exception e) {
        log.error("unhandled exception", e);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ErrorResponseDTO.of("INTERNAL_ERROR", "Something went wrong"));
    }
}
