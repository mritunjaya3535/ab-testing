package com.abtesting.platform;

import com.abtesting.platform.service.StatisticsEngineService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(classes = StatisticsEngineService.class)
public class StatisticsEngineServiceTest {

    @Autowired
    private StatisticsEngineService statsEngine;

    @Test
    public void testCalculateSampleSize() {
        // baseline conversion: 10%, MDE: 2%, power: 80%, alpha: 5%
        long sampleSize = statsEngine.calculateSampleSize(0.10, 0.02, 0.80, 0.05);
        
        assertTrue(sampleSize > 0);
        // Standard sample size for 10% baseline, 2% MDE is around 3000-4000 per variant
        assertTrue(sampleSize > 3000 && sampleSize < 4500, "Calculated: " + sampleSize);
    }

    @Test
    public void testCalculateSRMPValue() {
        // Safe case: exactly 50/50 split
        double pValueBalanced = statsEngine.calculateSRMPValue(1000, 1000, 50.0);
        assertEquals(1.0, pValueBalanced, 0.001);

        // Highly mismatched case: 1000 Control, 850 Treatment (Expected 50/50 split)
        double pValueMismatched = statsEngine.calculateSRMPValue(1000, 850, 50.0);
        // Mismatch is large (Chi-Square is ~12.16 with p-value ~0.00049)
        assertTrue(pValueMismatched < 0.01, "Expected mismatch, got p-value: " + pValueMismatched);
    }

    @Test
    public void testPerformZTest() {
        // Control: 100 successes / 1000 total (10%)
        // Treatment: 140 successes / 1000 total (14%)
        double[] results = statsEngine.performZTest(100, 1000, 140, 1000, 0.05);
        
        double pValue = results[0];
        double ciStart = results[1];
        double ciEnd = results[2];
        double zScore = results[3];

        // Lift is +4%, which is significant for this sample size (z-score around 2.72, p-value < 0.01)
        assertTrue(pValue < 0.05, "P-value should be significant: " + pValue);
        assertTrue(zScore > 2.0);
        
        // CI should exclude 0
        assertTrue(ciStart > 0);
        assertTrue(ciEnd > ciStart);
    }

    @Test
    public void testPerformWelchTTest() {
        // Control: Mean = 10, Var = 2, n = 100
        // Treatment: Mean = 11, Var = 3, n = 100
        double[] results = statsEngine.performWelchTTest(100, 10.0, 2.0, 100, 11.0, 3.0, 0.05);

        double pValue = results[0];
        double ciStart = results[1];
        double ciEnd = results[2];
        double tStat = results[3];

        // Difference is 1.0. Variance of diff is 2/100 + 3/100 = 0.05. Standard error is sqrt(0.05) ~0.2236.
        // T-stat is 1.0 / 0.2236 ~ 4.47. Highly significant.
        assertTrue(pValue < 0.05);
        assertTrue(tStat > 4.0);
        assertTrue(ciStart > 0);
    }

    @Test
    public void testApplyCUPED() {
        double[] post = {10.0, 12.0, 15.0, 9.0, 11.0, 13.0};
        double[] pre = {9.5, 11.5, 14.0, 9.0, 11.0, 12.5};
        String[] variants = {"CONTROL", "CONTROL", "CONTROL", "TREATMENT", "TREATMENT", "TREATMENT"};

        double[][] cupedResults = statsEngine.applyCUPED(post, pre, variants);
        
        assertEquals(2, cupedResults.length);
        assertEquals(3, cupedResults[0].length); // Control size
        assertEquals(3, cupedResults[1].length); // Treatment size

        // Test average calculations on adjusted metrics are reasonable
        double meanControlAdj = 0;
        for (double val : cupedResults[0]) meanControlAdj += val;
        meanControlAdj /= 3;
        
        assertTrue(meanControlAdj > 0);
    }
}
