package com.backend.payment.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

import com.backend.payment.Entity.UserType;
import com.backend.payment.Entity.Bank;
import com.backend.payment.Entity.User;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class UserDTO {
    private UUID id;
    private String name;
    private String email;
    private String token;
    private String password;
    private UserType userType;
    private Bank bankName; 
    private String accountNumber;
    private BigDecimal balance;
    private LocalDateTime createdAt;


    public User toEntity(){
        return new User(
            this.id, 
            this.name, 
            this.email,
            this.password,  
            this.userType, 
            this.bankName, 
            this.accountNumber, 
            this.balance, 
            this.createdAt);
    }
}
