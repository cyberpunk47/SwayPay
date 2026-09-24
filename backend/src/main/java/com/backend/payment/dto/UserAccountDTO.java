package com.backend.payment.dto;

import com.backend.payment.Entity.Bank;
import com.backend.payment.Entity.User;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

// Only to Update the Bank Logic
@AllArgsConstructor
@NoArgsConstructor
@Data
public class UserAccountDTO {
    private String accountNumber;
    private Bank bankName;

    public User toUserEntity(){
        User user = new User();
        user.setAccountNumber(this.accountNumber);
        user.setBankName(this.bankName);
        return user;
    }
}


