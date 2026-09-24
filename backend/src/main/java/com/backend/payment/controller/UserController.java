package com.backend.payment.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.backend.payment.dto.PayeeDTO;
import com.backend.payment.dto.UserAccountDTO;
import com.backend.payment.dto.UserDTO;
import com.backend.payment.service.UserService;

@RestController
@RequestMapping("/api/v1/user")
public class UserController {

    @Autowired
    private UserService userService;

    // Current user's profile
    @GetMapping("/profile")
    public ResponseEntity<UserDTO> getProfile(Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.ok(userService.getProfile(email));
    }

    
    // Update profile
    @PutMapping("/profile/update")
    public ResponseEntity<UserDTO> updateProfile(Authentication authentication, @RequestBody UserDTO userDTO) {
        String email = authentication.getName();
        return ResponseEntity.ok(userService.updateProfile(email, userDTO));
    }
    // Only Update the Account Bank & Number
    @PutMapping("/account/update")
    public ResponseEntity<String> updateAccount(
        Authentication authentication,
        @RequestBody UserAccountDTO userAccountDTO
    ){
        String email = authentication.getName();
        return ResponseEntity.ok(
            userService.updateAccount(email, userAccountDTO)
        );
    }

    // Update password
    @PutMapping("/password/update")
    public ResponseEntity<String> updatePassword(
            Authentication authentication,
            @RequestParam String oldPassword,
            @RequestParam String newPassword) {
        String email = authentication.getName();
        return ResponseEntity.ok(
                userService.updatePassword(email, oldPassword, newPassword)
        );
    }

    // Everyone a signed-in user may pay. No balances, no emails.
    @GetMapping("/payees")
    public ResponseEntity<List<PayeeDTO>> payees(Authentication authentication) {
        return ResponseEntity.ok(userService.listPayees(authentication.getName()));
    }

    // Admin user management
    @GetMapping("/admin/allUsers")
    public ResponseEntity<List<UserDTO>> getAllUsers() {
        return ResponseEntity.ok(userService.getAllUsers());
    }

    @GetMapping("/admin/allMerchants")
    public ResponseEntity<List<UserDTO>> getAllMerchants() {
        return ResponseEntity.ok(userService.getAllMerchants());
    }

    @GetMapping("/admin/allIndividuals")
    public ResponseEntity<List<UserDTO>> getAllIndividuals() {
        return ResponseEntity.ok(userService.getAllIndividuals());
    }
}

