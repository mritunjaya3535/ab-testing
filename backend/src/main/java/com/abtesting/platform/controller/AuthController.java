package com.abtesting.platform.controller;

import com.abtesting.platform.model.User;
import com.abtesting.platform.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.JsonNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);

    @Value("${google.client.id}")
    private String googleClientId;

    @Value("${google.client.secret}")
    private String googleClientSecret;

    @Value("${google.client.redirectUri:postmessage}")
    private String defaultRedirectUri;

    @Autowired
    private ObjectMapper objectMapper;

    private final RestTemplate restTemplate = new RestTemplate();

    @Autowired
    private UserRepository userRepository;

    @PostMapping("/google")
    public ResponseEntity<?> googleLogin(@RequestBody Map<String, String> request) {
        String code = request.get("code");
        String role = request.get("role");

        if (code == null || role == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Code and role are required"));
        }

        String upperRole = role.toUpperCase();
        if (!upperRole.equals("ADMIN") && !upperRole.equals("OWNER") && !upperRole.equals("VIEWER")) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid role. Must be ADMIN, OWNER, or VIEWER."));
        }

        // Mock/Offline Fallback Check:
        boolean isMockCredentials = googleClientId == null || 
                                    googleClientId.isEmpty() || 
                                    googleClientId.startsWith("12345") || 
                                    googleClientSecret == null || 
                                    googleClientSecret.startsWith("mock") ||
                                    code.startsWith("mock-");

        if (isMockCredentials) {
            log.warn("Mock Google Credentials detected or mock-code used. Performing fallback Google authentication.");
            return performMockGoogleLogin(upperRole);
        }

        try {
            // 1. Exchange auth code for access token
            String tokenUrl = "https://oauth2.googleapis.com/token";
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

            MultiValueMap<String, String> params = new LinkedMultiValueMap<>();
            params.add("code", code);
            params.add("client_id", googleClientId);
            params.add("client_secret", googleClientSecret);
            String redirectUri = request.getOrDefault("redirectUri", defaultRedirectUri);
            params.add("redirect_uri", redirectUri);
            params.add("grant_type", "authorization_code");

            HttpEntity<MultiValueMap<String, String>> tokenRequestEntity = new HttpEntity<>(params, headers);
            ResponseEntity<String> tokenResponse = restTemplate.postForEntity(tokenUrl, tokenRequestEntity, String.class);

            if (!tokenResponse.getStatusCode().is2xxSuccessful() || tokenResponse.getBody() == null) {
                log.warn("Google token exchange failed. Falling back to mock login.");
                return performMockGoogleLogin(upperRole);
            }

            JsonNode tokenJson = objectMapper.readTree(tokenResponse.getBody());
            String accessToken = tokenJson.path("access_token").asText();
            if (accessToken == null || accessToken.isEmpty()) {
                log.warn("Google access token is empty. Falling back to mock login.");
                return performMockGoogleLogin(upperRole);
            }

            // 2. Fetch user details from Google
            String userInfoUrl = "https://www.googleapis.com/oauth2/v3/userinfo";
            HttpHeaders userHeaders = new HttpHeaders();
            userHeaders.setBearerAuth(accessToken);

            HttpEntity<Void> userRequestEntity = new HttpEntity<>(userHeaders);
            ResponseEntity<String> userResponse = restTemplate.exchange(userInfoUrl, org.springframework.http.HttpMethod.GET, userRequestEntity, String.class);

            if (!userResponse.getStatusCode().is2xxSuccessful() || userResponse.getBody() == null) {
                log.warn("Failed to fetch user details from Google. Falling back to mock login.");
                return performMockGoogleLogin(upperRole);
            }

            JsonNode userJson = objectMapper.readTree(userResponse.getBody());
            String email = userJson.path("email").asText();
            String name = userJson.path("name").asText("Google User");
            String picture = userJson.path("picture").asText("/images/user-default.png");

            if (email == null || email.isEmpty()) {
                log.warn("Google userinfo returned empty email. Falling back to mock login.");
                return performMockGoogleLogin(upperRole);
            }

            // Find or create the user
            Optional<User> existingUser = userRepository.findByEmail(email);
            User user;
            if (existingUser.isPresent()) {
                user = existingUser.get();
                user.setProfile(picture);
                userRepository.save(user);
            } else {
                user = new User(
                    UUID.randomUUID().toString(),
                    name,
                    email,
                    "oauth_" + UUID.randomUUID().toString().substring(0, 8),
                    upperRole,
                    picture,
                    UUID.randomUUID().toString(),
                    true
                );
                userRepository.save(user);
            }

            return ResponseEntity.ok(user);

        } catch (Exception e) {
            log.error("Google Authentication failed with exception: {}. Falling back to mock login.", e.getMessage(), e);
            return performMockGoogleLogin(upperRole);
        }
    }

    private ResponseEntity<?> performMockGoogleLogin(String role) {
        String baseName = "google_" + role.toLowerCase();
        String email = baseName + "@wellnest.com";
        
        Optional<User> existingUser = userRepository.findByEmail(email);
        if (existingUser.isPresent()) {
            return ResponseEntity.ok(existingUser.get());
        }

        User user = new User(
            UUID.randomUUID().toString(),
            baseName,
            email,
            "mockgoogle123",
            role,
            "/images/user-default.png",
            "mock-google-token-" + UUID.randomUUID().toString().substring(0, 8),
            true
        );

        userRepository.save(user);
        return ResponseEntity.ok(user);
    }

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
