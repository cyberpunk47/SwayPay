package com.backend.payment.dto;

import java.util.UUID;

import com.backend.payment.Entity.UserType;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Who you are allowed to see when choosing someone to pay. Deliberately carries no
 * balance, email or account number - reusing UserDTO here would leak every
 * merchant's balance to every signed-in user.
 */
@Data
@AllArgsConstructor
@NoArgsConstructor
public class PayeeDTO {
    private UUID id;
    private String name;
    private UserType userType;
}
