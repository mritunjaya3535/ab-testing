package com.abtesting.platform;

import com.abtesting.platform.model.User;
import com.abtesting.platform.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.scheduling.annotation.EnableScheduling;

import java.util.UUID;

@SpringBootApplication
@EnableScheduling
public class PlatformApplication {

    public static void main(String[] args) {
        SpringApplication.run(PlatformApplication.class, args);
    }

    @Bean
    public CommandLineRunner seedDatabase(UserRepository userRepository) {
        return args -> {
            // Seed Admin
            if (userRepository.findByUsername("admin").isEmpty()) {
                userRepository.save(new User(UUID.randomUUID().toString(), "admin", "admin@wellnest.com", "admin123", "ADMIN", "/images/user-default.png", UUID.randomUUID().toString(), true));
            }
            // Seed Alice
            if (userRepository.findByUsername("owner_alice").isEmpty()) {
                userRepository.save(new User(UUID.randomUUID().toString(), "owner_alice", "owner_alice@wellnest.com", "owner123", "OWNER", "/images/user-default.png", UUID.randomUUID().toString(), true));
            }
            // Seed Bob
            if (userRepository.findByUsername("viewer_bob").isEmpty()) {
                userRepository.save(new User(UUID.randomUUID().toString(), "viewer_bob", "viewer_bob@wellnest.com", "viewer123", "VIEWER", "/images/user-default.png", UUID.randomUUID().toString(), true));
            }
            System.out.println("Database seeding checked and completed.");
        };
    }
}
