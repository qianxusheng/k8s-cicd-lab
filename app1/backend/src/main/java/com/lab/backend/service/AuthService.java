package com.lab.backend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.lab.backend.dto.LoginRequest;
import com.lab.backend.dto.RegisterRequest;
import com.lab.backend.model.User;
import com.lab.backend.repository.UserRepository;

@Service
@RequiredArgsConstructor
public class AuthService {
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    /** Returns false if the username is already taken. */
    public boolean register(RegisterRequest request) {
        String hash = passwordEncoder.encode(request.password());
        try {
            users.saveAndFlush(new User(request.username(), hash));
            return true;
        } catch (DataIntegrityViolationException e) {
            // Rely on the unique constraint, so two requests at the same time cannot both succeed
            return false;
        }
    }

    /** Returns true if the username exists and the password is correct. */
    public boolean login(LoginRequest request) {
        return users.findByUsername(request.username())
                .filter(user -> passwordEncoder.matches(request.password(), user.getPassword()))
                .isPresent();
    }
}
