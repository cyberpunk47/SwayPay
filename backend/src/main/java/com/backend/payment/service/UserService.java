package com.backend.payment.service;

import java.util.List;

import com.backend.payment.dto.PayeeDTO;
import com.backend.payment.dto.UserAccountDTO;
import com.backend.payment.dto.UserDTO;

public interface UserService {

    /** Everyone a signed-in user may send money to. Excludes the SYSTEM treasury. */
    List<PayeeDTO> listPayees(String requesterEmail);

   // Authentication
    UserDTO register(UserDTO userDTO);
    UserDTO login(UserDTO userDTO);

    // Current user's profile
    UserDTO getProfile(String email);
    UserDTO updateProfile(String email, UserDTO userDTO);
    String updatePassword(String email, String oldPassword, String newPassword);
    String updateAccount(String email, UserAccountDTO userAccountDTO);

    // Admin user management
    List<UserDTO> getAllUsers();
    List<UserDTO> getAllMerchants();
    List<UserDTO> getAllIndividuals();
    
}
