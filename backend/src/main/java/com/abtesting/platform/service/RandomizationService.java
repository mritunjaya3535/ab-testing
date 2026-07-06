package com.abtesting.platform.service;

import org.springframework.stereotype.Service;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

@Service
public class RandomizationService {

    /**
     * Deterministically assigns a user to either CONTROL or TREATMENT variant
     * based on their userId and the experimentId.
     * 
     * @param userId The unique user identifier
     * @param experimentId The unique experiment identifier
     * @param controlSplit The percentage of traffic split into CONTROL (0 to 100)
     * @return "CONTROL" or "TREATMENT"
     */
    public String assignUser(String userId, String experimentId, double controlSplit) {
        if (userId == null || experimentId == null) {
            return "CONTROL";
        }
        
        try {
            // Concatenate userId and experimentId for unique bucketing key
            String key = userId + ":" + experimentId;
            
            // Get SHA-256 digest
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(key.getBytes(StandardCharsets.UTF_8));
            
            // Convert first 4 bytes of hash to a positive integer
            int hashValue = 0;
            for (int i = 0; i < 4; i++) {
                hashValue = (hashValue << 8) | (hash[i] & 0xFF);
            }
            hashValue = Math.abs(hashValue);
            
            // Determine bucket (0-99)
            int bucket = hashValue % 100;
            
            return bucket < controlSplit ? "CONTROL" : "TREATMENT";
            
        } catch (NoSuchAlgorithmException e) {
            // Fallback to simple hashCode in case SHA-256 algorithm is not found
            int hashCode = Math.abs((userId + ":" + experimentId).hashCode());
            return (hashCode % 100) < controlSplit ? "CONTROL" : "TREATMENT";
        }
    }
}
