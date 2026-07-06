package com.abtesting.platform;

import com.abtesting.platform.service.RandomizationService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(classes = RandomizationService.class)
public class RandomizationServiceTest {

    @Autowired
    private RandomizationService randomizationService;

    @Test
    public void testDeterministicBucketing() {
        String userId = "user-12345";
        String experimentId = "exp-redesign-checkout";

        // Assignment should be consistent across multiple calls (session persistence without db)
        String variant1 = randomizationService.assignUser(userId, experimentId, 50.0);
        String variant2 = randomizationService.assignUser(userId, experimentId, 50.0);
        String variant3 = randomizationService.assignUser(userId, experimentId, 50.0);

        assertEquals(variant1, variant2);
        assertEquals(variant2, variant3);
    }

    @Test
    public void testUniformDistribution() {
        String experimentId = "exp-test-distribution";
        int controlCount = 0;
        int treatmentCount = 0;
        int totalUsers = 10000;

        for (int i = 0; i < totalUsers; i++) {
            String userId = "user-" + i;
            String variant = randomizationService.assignUser(userId, experimentId, 50.0);
            if ("CONTROL".equals(variant)) {
                controlCount++;
            } else {
                treatmentCount++;
            }
        }

        // With 10,000 users and a 50/50 split, ratio should be very close to 0.50 (e.g. within +/- 2%)
        double controlRatio = (double) controlCount / totalUsers;
        double treatmentRatio = (double) treatmentCount / totalUsers;

        assertEquals(0.50, controlRatio, 0.02, "Control ratio: " + controlRatio);
        assertEquals(0.50, treatmentRatio, 0.02, "Treatment ratio: " + treatmentRatio);
    }
}
