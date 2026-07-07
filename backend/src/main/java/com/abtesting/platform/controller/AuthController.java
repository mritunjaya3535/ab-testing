package com.abtesting.platform.controller;

import com.abtesting.platform.model.User;
import com.abtesting.platform.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    @GetMapping("/users")
    public ResponseEntity<List<User>> getUsers() {
        // Seed default users if empty
        if (userRepository.count() == 0) {
            userRepository.save(new User(UUID.randomUUID().toString(), "admin", "admin@wellnest.com", "admin123", "ADMIN", "/images/user-default.png", UUID.randomUUID().toString(), true));
            userRepository.save(new User(UUID.randomUUID().toString(), "owner_alice", "owner_alice@wellnest.com", "owner123", "OWNER", "/images/user-default.png", UUID.randomUUID().toString(), true));
            userRepository.save(new User(UUID.randomUUID().toString(), "viewer_bob", "viewer_bob@wellnest.com", "viewer123", "VIEWER", "/images/user-default.png", UUID.randomUUID().toString(), true));
        }
        return ResponseEntity.ok(userRepository.findAll());
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        String password = request.get("password");
        
        if (email == null || password == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email and password are required"));
        }

        Optional<User> existingUser = userRepository.findByEmail(email);
        if (!existingUser.isPresent()) {
            existingUser = userRepository.findByUsername(email);
        }

        if (!existingUser.isPresent() || !password.equals(existingUser.get().getPassword())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Invalid email/username or password"));
        }

        return ResponseEntity.ok(existingUser.get());
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody Map<String, String> request) {
        String username = request.get("username");
        String email = request.get("email");
        String password = request.get("password");
        String role = request.get("role");

        if (username == null || email == null || password == null || role == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "username, email, password, and role are required"));
        }

        if (userRepository.findByEmail(email).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email already exists"));
        }
        if (userRepository.findByUsername(username).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Username already exists"));
        }

        String upperRole = role.toUpperCase();
        if (!upperRole.equals("ADMIN") && !upperRole.equals("OWNER") && !upperRole.equals("VIEWER")) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid role. Must be ADMIN, OWNER, or VIEWER."));
        }

        String profile = request.getOrDefault("profile", "/images/user-default.png");
        String verificationToken = UUID.randomUUID().toString();
        
        User user = new User(
            UUID.randomUUID().toString(),
            username,
            email,
            password,
            upperRole,
            profile,
            verificationToken,
            true // default to true so it works instantly
        );

        userRepository.save(user);
        return ResponseEntity.ok(user);
    }
}
