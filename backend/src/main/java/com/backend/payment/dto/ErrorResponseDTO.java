package com.backend.payment.dto;

import java.time.Instant;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class ErrorResponseDTO {
    private String code;      // stable machine-readable tag, safe for clients to switch on
    private String message;   // human-readable detail
    private Instant timestamp;

    public static ErrorResponseDTO of(String code, String message) {
        return new ErrorResponseDTO(code, message, Instant.now());
    }
}
