package com.backend.payment.service;

import java.util.List;

import com.backend.payment.dto.UserDTO;
import com.backend.payment.exceptions.SwayPayExceptions;

public interface UserService {
   // Authentication
    UserDTO register(UserDTO userDTO);
    UserDTO login(UserDTO userDTO);

    // Current user's profile
    UserDTO getProfile(String email);
    UserDTO updateProfile(String email, UserDTO userDTO);
    String updatePassword(String email, String oldPassword, String newPassword);

    // Admin user management
    List<UserDTO> getAllUsers();
    List<UserDTO> getAllMerchants();
    List<UserDTO> getAllIndividuals();
    
}
