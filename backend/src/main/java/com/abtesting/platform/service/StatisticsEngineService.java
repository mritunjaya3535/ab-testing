package com.abtesting.platform.service;

import com.abtesting.platform.model.Experiment.SequentialLook;
import org.apache.commons.math3.distribution.ChiSquaredDistribution;
import org.apache.commons.math3.distribution.NormalDistribution;
import org.apache.commons.math3.distribution.TDistribution;
import org.apache.commons.math3.stat.inference.MannWhitneyUTest;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
public class StatisticsEngineService {

    private final NormalDistribution normalDistribution = new NormalDistribution();

    /**
     * Calculates the required sample size per variant using a two-proportion z-test formula
     */
    public long calculateSampleSize(double baselineRate, double mde, double power, double alpha) {
        if (mde <= 0 || baselineRate <= 0 || baselineRate >= 1 || power <= 0 || power >= 1 || alpha <= 0 || alpha >= 1) {
            return 0;
        }

        double zAlpha = normalDistribution.inverseCumulativeProbability(1.0 - alpha / 2.0);
        double zBeta = normalDistribution.inverseCumulativeProbability(power);
        
        double p1 = baselineRate;
        double p2 = baselineRate + mde; // Treatment rate
        
        // n = (z_alpha/2 + z_beta)^2 * [p1(1-p1) + p2(1-p2)] / mde^2
        double numerator = Math.pow(zAlpha + zBeta, 2) * (p1 * (1.0 - p1) + p2 * (1.0 - p2));
        double denominator = Math.pow(mde, 2);
        
        return (long) Math.ceil(numerator / denominator);
    }

    /**
     * Performs a Chi-square goodness-of-fit test for Sample Ratio Mismatch (SRM)
     * Returns the p-value. SRM is flagged if p-value < 0.01.
     */
    public double calculateSRMPValue(long observedControl, long observedTreatment, double controlSplit) {
        long total = observedControl + observedTreatment;
        if (total == 0) return 1.0;

        double expectedControl = total * (controlSplit / 100.0);
        double expectedTreatment = total * (1.0 - controlSplit / 100.0);

        if (expectedControl == 0 || expectedTreatment == 0) return 1.0;

        double chiSquare = Math.pow(observedControl - expectedControl, 2) / expectedControl +
                           Math.pow(observedTreatment - expectedTreatment, 2) / expectedTreatment;

        try {
            ChiSquaredDistribution chiSquaredDistribution = new ChiSquaredDistribution(1);
            return 1.0 - chiSquaredDistribution.cumulativeProbability(chiSquare);
        } catch (Exception e) {
            return 1.0;
        }
    }

    /**
     * Z-test for comparing two proportions (conversions).
     * Returns: [pValue, confidenceIntervalStart, confidenceIntervalEnd, zScore]
     */
    public double[] performZTest(long controlSuccess, long controlSize, long treatmentSuccess, long treatmentSize, double alpha) {
        if (controlSize == 0 || treatmentSize == 0) {
            return new double[]{1.0, 0.0, 0.0, 0.0};
        }

        double p1 = (double) controlSuccess / controlSize;
        double p2 = (double) treatmentSuccess / treatmentSize;
        double diff = p2 - p1;

        // Pooled proportion for z-statistic
        double pPooled = (double) (controlSuccess + treatmentSuccess) / (controlSize + treatmentSize);
        if (pPooled <= 0 || pPooled >= 1.0) {
            return new double[]{1.0, diff, diff, 0.0};
        }

        double sePooled = Math.sqrt(pPooled * (1.0 - pPooled) * (1.0 / controlSize + 1.0 / treatmentSize));
        double zScore = diff / sePooled;

        double pValue = 2.0 * (1.0 - normalDistribution.cumulativeProbability(Math.abs(zScore)));

        // Unpooled standard error for confidence interval
        double seUnpooled = Math.sqrt((p1 * (1.0 - p1) / controlSize) + (p2 * (1.0 - p2) / treatmentSize));
        double zAlpha = normalDistribution.inverseCumulativeProbability(1.0 - alpha / 2.0);
        
        double ciStart = diff - zAlpha * seUnpooled;
        double ciEnd = diff + zAlpha * seUnpooled;

        return new double[]{pValue, ciStart, ciEnd, zScore};
    }

    /**
     * Welch's t-test for comparing two means with unequal variances.
     * Returns: [pValue, confidenceIntervalStart, confidenceIntervalEnd, tStatistic]
     */
    public double[] performWelchTTest(long n1, double mean1, double var1, long n2, double mean2, double var2, double alpha) {
        if (n1 <= 1 || n2 <= 1) {
            return new double[]{1.0, 0.0, 0.0, 0.0};
        }

        double diff = mean2 - mean1;
        double variancePart = (var1 / n1) + (var2 / n2);
        if (variancePart <= 0) {
            return new double[]{1.0, diff, diff, 0.0};
        }

        double t = diff / Math.sqrt(variancePart);

        // Degrees of freedom (Welch–Satterthwaite equation)
        double num = Math.pow((var1 / n1) + (var2 / n2), 2);
        double den = (Math.pow(var1 / n1, 2) / (n1 - 1)) + (Math.pow(var2 / n2, 2) / (n2 - 1));
        double df = den == 0 ? (n1 + n2 - 2) : (num / den);
        if (df <= 0) df = 1.0;

        double pValue;
        double ciStart;
        double ciEnd;

        try {
            TDistribution tDistribution = new TDistribution(df);
            pValue = 2.0 * (1.0 - tDistribution.cumulativeProbability(Math.abs(t)));
            
            double tAlpha = tDistribution.inverseCumulativeProbability(1.0 - alpha / 2.0);
            ciStart = diff - tAlpha * Math.sqrt(variancePart);
            ciEnd = diff + tAlpha * Math.sqrt(variancePart);
        } catch (Exception e) {
            pValue = 1.0;
            ciStart = diff;
            ciEnd = diff;
        }

        return new double[]{pValue, ciStart, ciEnd, t};
    }

    /**
     * Performs a Mann-Whitney U test on raw values for non-normal continuous data.
     * Returns p-value.
     */
    public double performMannWhitneyUTest(double[] sample1, double[] sample2) {
        if (sample1.length == 0 || sample2.length == 0) return 1.0;
        try {
            MannWhitneyUTest mwuTest = new MannWhitneyUTest();
            return mwuTest.mannWhitneyUTest(sample1, sample2);
        } catch (Exception e) {
            return 1.0;
        }
    }

    /**
     * Applies Bonferroni correction to multiple comparison p-values.
     */
    public double applyBonferroni(double pValue, int comparisons) {
        return Math.min(1.0, pValue * comparisons);
    }

    /**
     * Applies Benjamini-Hochberg adjustment to a list of p-values.
     * Returns a list of adjusted p-values in their original order.
     */
    public List<Double> applyBenjaminiHochberg(List<Double> pValues) {
        int m = pValues.size();
        if (m == 0) return new ArrayList<>();

        List<PValueIndex> indexedPValues = new ArrayList<>();
        for (int i = 0; i < m; i++) {
            indexedPValues.add(new PValueIndex(pValues.get(i), i));
        }

        // Sort by p-value in ascending order
        Collections.sort(indexedPValues);

        double[] adjusted = new double[m];
        double minP = 1.0;

        // Start from the largest p-value and go backwards
        for (int i = m - 1; i >= 0; i--) {
            double rawP = indexedPValues.get(i).pValue;
            int rank = i + 1;
            // BH Formula: p_adj = rawP * m / rank
            double adjP = (rawP * m) / rank;
            
            // Step-down smoothing: p_adj_i = min(p_adj_i, p_adj_{i+1})
            minP = Math.min(minP, adjP);
            adjusted[indexedPValues.get(i).originalIndex] = Math.min(1.0, minP);
        }

        List<Double> result = new ArrayList<>();
        for (double val : adjusted) {
            result.add(val);
        }
        return result;
    }

    private static class PValueIndex implements Comparable<PValueIndex> {
        double pValue;
        int originalIndex;

        public PValueIndex(double pValue, int originalIndex) {
            this.pValue = pValue;
            this.originalIndex = originalIndex;
        }

        @Override
        public int compareTo(PValueIndex o) {
            return Double.compare(this.pValue, o.pValue);
        }
    }

    /**
     * Calculates the O'Brien-Fleming boundary critical Z-score at a given information fraction
     */
    public double getOBFBoundaryZ(double informationFraction, double alpha) {
        if (informationFraction <= 0) return Double.POSITIVE_INFINITY;
        // Approximation: Z_crit = z_{alpha/2} / sqrt(t)
        double zAlpha = normalDistribution.inverseCumulativeProbability(1.0 - alpha / 2.0);
        return zAlpha / Math.sqrt(informationFraction);
    }

    /**
     * Performs CUPED adjustment on user-level post-metrics and pre-metrics.
     * Returns an array of CUPED-adjusted user metrics for Welch's T-test.
     * UserData contains: postMetricValue, preMetricValue
     */
    public double[][] applyCUPED(double[] postMetrics, double[] preMetrics, String[] variants) {
        int n = postMetrics.length;
        if (n == 0 || n != preMetrics.length) {
            return new double[][]{postMetrics, postMetrics}; // No adjustment
        }

        // Calculate Means
        double meanPost = 0;
        double meanPre = 0;
        for (int i = 0; i < n; i++) {
            meanPost += postMetrics[i];
            meanPre += preMetrics[i];
        }
        meanPost /= n;
        meanPre /= n;

        // Calculate Variance of Pre-Metric and Covariance(Post, Pre)
        double varPre = 0;
        double covPostPre = 0;
        for (int i = 0; i < n; i++) {
            double postDiff = postMetrics[i] - meanPost;
            double preDiff = preMetrics[i] - meanPre;
            varPre += preDiff * preDiff;
            covPostPre += postDiff * preDiff;
        }
        
        // Safeguard against zero variance
        if (varPre <= 1e-9) {
            return new double[][]{postMetrics, postMetrics}; // No adjustment possible
        }
        
        varPre /= (n - 1);
        covPostPre /= (n - 1);

        // CUPED theta = Cov(Y, X) / Var(X)
        double theta = covPostPre / varPre;

        // Adjust post-experiment metrics: Y_cuped = Y - theta * (X - meanX)
        double[] adjusted = new double[n];
        for (int i = 0; i < n; i++) {
            adjusted[i] = postMetrics[i] - theta * (preMetrics[i] - meanPre);
        }

        // Separate by variant
        List<Double> controlList = new ArrayList<>();
        List<Double> treatmentList = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            if ("CONTROL".equals(variants[i])) {
                controlList.add(adjusted[i]);
            } else if ("TREATMENT".equals(variants[i])) {
                treatmentList.add(adjusted[i]);
            }
        }

        double[] controlAdj = controlList.stream().mapToDouble(Double::doubleValue).toArray();
        double[] treatmentAdj = treatmentList.stream().mapToDouble(Double::doubleValue).toArray();

        return new double[][]{controlAdj, treatmentAdj};
    }
}
