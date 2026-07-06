package com.abtesting.platform.controller;

import com.abtesting.platform.model.User;
import com.abtesting.platform.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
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
            userRepository.save(new User(UUID.randomUUID().toString(), "admin", "ADMIN"));
            userRepository.save(new User(UUID.randomUUID().toString(), "owner_alice", "OWNER"));
            userRepository.save(new User(UUID.randomUUID().toString(), "viewer_bob", "VIEWER"));
        }
        return ResponseEntity.ok(userRepository.findAll());
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestParam String username, @RequestParam(required = false) String role) {
        Optional<User> existingUser = userRepository.findByUsername(username);
        if (existingUser.isPresent()) {
            return ResponseEntity.ok(existingUser.get());
        }
        
        String defaultRole = (role != null) ? role.toUpperCase() : "OWNER";
        if (!defaultRole.equals("ADMIN") && !defaultRole.equals("OWNER") && !defaultRole.equals("VIEWER")) {
            defaultRole = "OWNER";
        }
        
        User user = userRepository.save(new User(UUID.randomUUID().toString(), username, defaultRole));
        return ResponseEntity.ok(user);
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestParam String username, @RequestParam String role) {
        if (userRepository.findByUsername(username).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Username already exists"));
        }
        
        String upperRole = role.toUpperCase();
        if (!upperRole.equals("ADMIN") && !upperRole.equals("OWNER") && !upperRole.equals("VIEWER")) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid role. Must be ADMIN, OWNER, or VIEWER."));
        }
        
        User user = userRepository.save(new User(UUID.randomUUID().toString(), username, upperRole));
        return ResponseEntity.ok(user);
    }
}
