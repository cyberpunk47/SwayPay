package com.backend.payment.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.backend.payment.Entity.User;
import com.backend.payment.Entity.UserType;
import com.backend.payment.dto.UserDTO;
import com.backend.payment.exceptions.SwayPayExceptions;
import com.backend.payment.repository.UserRepository;
import com.backend.payment.util.JwtUtils;

@Service
public class UserServiceImpl implements UserService {

    @Autowired
    private UserRepository userRepository;
    @Autowired
    private PasswordEncoder passwordEncoder;
    @Autowired
    private JwtUtils jwtUtils;

    @Override
    public UserDTO register(UserDTO userDTO) throws SwayPayExceptions {
        if (userRepository.findByEmail(userDTO.getEmail()).isPresent()) {
            throw new SwayPayExceptions("User already exists with email: " + userDTO.getEmail());
        }
        userDTO.setPassword(passwordEncoder.encode(userDTO.getPassword()));
        return userRepository.save(userDTO.toEntity()).toDTO();
    }

    @Override
    public UserDTO login(UserDTO userDTO) throws SwayPayExceptions {
        User user = userRepository.findByEmail(userDTO.getEmail())
                .orElseThrow(() -> new SwayPayExceptions("User not found with email: " + userDTO.getEmail()));
        if (!passwordEncoder.matches(userDTO.getPassword(), user.getPassword())) {
            throw new SwayPayExceptions("Invalid password");
        }
        String token = jwtUtils.generateJwtToken(user.getEmail());

        UserDTO response = user.toDTO();
        response.setPassword(null);
        response.setToken(token);

        return response;
    }

    private UserDTO stripPassword(UserDTO user) {
        user.setPassword(null);
        user.setToken(null);
        return user;
    }

    @Override
    public UserDTO updateProfile(String email, UserDTO userDTO) throws SwayPayExceptions {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new SwayPayExceptions("User not found"));

        if (userDTO.getName() == null || userDTO.getName().isBlank()) {
            throw new SwayPayExceptions("Name cannot be empty");
        }

        if (userDTO.getBankName() == null) {
            throw new SwayPayExceptions("Bank name cannot be empty");
        }

        user.setName(userDTO.getName());
        user.setBankName(userDTO.getBankName());

        UserDTO response = userRepository.save(user).toDTO();

        return stripPassword(response);
    }

    @Override
    public String updatePassword(String email, String oldPassword, String newPassword) throws SwayPayExceptions {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new SwayPayExceptions("User not found with email: " + email));
        if (!passwordEncoder.matches(oldPassword, user.getPassword())) {
            throw new SwayPayExceptions("Invalid old password");
        }
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        return "Password updated successfully";
    }

    @Override
    public UserDTO getProfile(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new SwayPayExceptions("User not found with email: " + email));
        UserDTO response = user.toDTO();
        stripPassword(response);
        return response;
    }

    @Override
    public List<UserDTO> getAllUsers() {
        return userRepository.findAll().stream().map(User::toDTO).map(this::stripPassword).toList();
    }

    @Override
    public List<UserDTO> getAllMerchants() {
        return userRepository.findByUsertype(UserType.MERCHANT).stream().map(User::toDTO).map(this::stripPassword)
                .toList();
    }

    @Override
    public List<UserDTO> getAllIndividuals() {
        return userRepository.findByUsertype(UserType.INDIVIDUAL).stream().map(User::toDTO).map(this::stripPassword)
                .toList();
    }

}
