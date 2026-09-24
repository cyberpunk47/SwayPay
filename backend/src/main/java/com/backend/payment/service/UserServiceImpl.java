package com.backend.payment.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.backend.payment.Entity.User;
import com.backend.payment.Entity.UserType;
import com.backend.payment.dto.PayeeDTO;
import com.backend.payment.dto.UserAccountDTO;
import com.backend.payment.dto.UserDTO;
import com.backend.payment.exceptions.SwayPayExceptions;
import com.backend.payment.repository.UserRepository;
import com.backend.payment.util.JwtUtils;

@Service
public class UserServiceImpl implements UserService {

    

    private final UserRepository userRepository; 
    private final PasswordEncoder passwordEncoder;
    private final JwtUtils jwtUtils;
    
    public UserServiceImpl( UserRepository userRepository , PasswordEncoder passwordEncoder , JwtUtils jwtUtils){ 
        this.userRepository = userRepository ;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtils = jwtUtils;
    }

    @Override
    public UserDTO register(UserDTO userDTO) {
        if (userRepository.findByEmail(userDTO.getEmail()).isPresent()) {
            throw new SwayPayExceptions("User already exists with email: " + userDTO.getEmail());
        }
        // A SYSTEM account can mint money (it is exempt from the balance check and the
        // non-negative constraint). Exactly one exists, created by migration V3.
        if (userDTO.getUserType() == UserType.SYSTEM) {
            throw new SwayPayExceptions("Cannot register a system account");
        }
        // TODO: ADMIN is still self-assignable from the request body. Fine while
        // testing, must become an admin-only endpoint before this is exposed.
        userDTO.setPassword(passwordEncoder.encode(userDTO.getPassword()));

        User user = userDTO.toEntity();
        // Money never comes from the request body. Everyone starts at zero and is
        // funded only through an admin top-up, which writes proper ledger rows.
        // balance is NOT NULL in the schema, so this also stops a null from the client.
        user.setBalance(BigDecimal.ZERO);
        user.setCreatedAt(LocalDateTime.now());

        return userRepository.save(user).toDTO();
    }

    @Override
    public UserDTO login(UserDTO userDTO) {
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

    private UserDTO stripImportantFields(UserDTO user) {
        user.setPassword(null);
        user.setToken(null);
        return user;
    }

    @Override
    public UserDTO updateProfile(String email, UserDTO userDTO) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new SwayPayExceptions("User not found"));

        if (userDTO.getName() == null || userDTO.getName().isBlank()) {
            throw new SwayPayExceptions("Name cannot be empty");
        }

        user.setName(userDTO.getName());

        UserDTO response = userRepository.save(user).toDTO();

        return stripImportantFields(response);
    }

    @Override
    public String updatePassword(String email, String oldPassword, String newPassword) {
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
        stripImportantFields(response);
        return response;
    }

    @Override
    public List<PayeeDTO> listPayees(String requesterEmail) {
        return userRepository.findAll().stream()
                // never a payee: the treasury (money only leaves it via admin top-up)
                // and yourself (execute() rejects a self-transfer anyway)
                .filter(u -> u.getUsertype() != UserType.SYSTEM)
                .filter(u -> !u.getEmail().equalsIgnoreCase(requesterEmail))
                .map(u -> new PayeeDTO(u.getId(), u.getName(), u.getUsertype()))
                .toList();
    }

    @Override
    public List<UserDTO> getAllUsers() {
        return userRepository.findAll().stream().map(User::toDTO).map(this::stripImportantFields).toList();
    }

    @Override
    public List<UserDTO> getAllMerchants() {
        return userRepository.findByUsertype(UserType.MERCHANT).stream().map(User::toDTO)
                .map(this::stripImportantFields)
                .toList();
    }

    @Override
    public List<UserDTO> getAllIndividuals() {
        return userRepository.findByUsertype(UserType.INDIVIDUAL).stream().map(User::toDTO)
                .map(this::stripImportantFields)
                .toList();
    }

    /**
     * Bank details are OPTIONAL profile metadata. They describe where money would be
     * settled in the real world; nothing in the payment path reads them. Balances
     * inside SwayPay are what actually move, so a user can send and receive without
     * ever filling this in.
     *
     * Previously this threw once an account number existed, which meant a typo could
     * never be corrected. Now it is a normal update.
     */
    @Override
    public String updateAccount(String email, UserAccountDTO userAccountDTO) {
        User user = userRepository.findByEmail(email).orElseThrow(
                () -> new SwayPayExceptions("User not found with email: " + email));

        user.setAccountNumber(userAccountDTO.getAccountNumber());
        user.setBankName(userAccountDTO.getBankName());
        userRepository.save(user);
        return "Bank details updated";
    }

}
