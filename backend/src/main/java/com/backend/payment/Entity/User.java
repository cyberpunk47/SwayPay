package com.backend.payment.Entity;

import java.time.LocalDateTime;
import java.util.UUID;

import com.backend.payment.dto.UserDTO;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@NoArgsConstructor
@AllArgsConstructor
@Data
@Table(name ="Users")
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    private String name;
    private String email;
    private String password;
    @Enumerated(EnumType.STRING)
    private UserType usertype;
    @Enumerated(EnumType.STRING)
    private Bank bankName; 
    @Pattern(regexp = "^[0-9]{9,18}$",message = "Account Number should be numeric and of length between 9 and 18 digits")
    private String accountNumber;
    private Long balance;
    private LocalDateTime createdAt;

    public UserDTO toDTO(){
        return new UserDTO(
            this.id,
            this.name,
            this.email,
            null,
            null,
            this.usertype,
            this.bankName,
            this.accountNumber,
            this.balance,
            this.createdAt);
    }
}
