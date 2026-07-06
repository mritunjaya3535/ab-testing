package com.abtesting.platform.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "experiments")
public class Experiment {
    @Id
    private String id;
    private String name;
    private String hypothesis;
    private String description;
    private String status; // DRAFT, RUNNING, PAUSED, CONCLUDED
    
    private String primaryMetric;
    private String primaryMetricType; // CONVERSION, CONTINUOUS
    
    private List<GuardrailMetric> guardrailMetrics = new ArrayList<>();
    
    private double baselineRate; 
    private double baselineVariance; 
    private double mde; 
    private double power = 0.80; 
    private double alpha = 0.05; 
    private double trafficAllocation = 100.0; 
    private double controlSplit = 50.0; 
    
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    
    private long requiredSampleSize; 
    private int expectedRunwayDays;
    private long dailyTraffic = 1000; 
    
    private ExperimentResults results;
    
    private String decisionMemo;
    private String memoSource; // GEMINI, SIMULATED, NONE
    
    private LocalDateTime createdAt = LocalDateTime.now();
    private LocalDateTime updatedAt = LocalDateTime.now();

    public Experiment() {}

    // Getters and Setters
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getHypothesis() { return hypothesis; }
    public void setHypothesis(String hypothesis) { this.hypothesis = hypothesis; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getPrimaryMetric() { return primaryMetric; }
    public void setPrimaryMetric(String primaryMetric) { this.primaryMetric = primaryMetric; }
    public String getPrimaryMetricType() { return primaryMetricType; }
    public void setPrimaryMetricType(String primaryMetricType) { this.primaryMetricType = primaryMetricType; }
    public List<GuardrailMetric> getGuardrailMetrics() { return guardrailMetrics; }
    public void setGuardrailMetrics(List<GuardrailMetric> guardrailMetrics) { this.guardrailMetrics = guardrailMetrics; }
    public double getBaselineRate() { return baselineRate; }
    public void setBaselineRate(double baselineRate) { this.baselineRate = baselineRate; }
    public double getBaselineVariance() { return baselineVariance; }
    public void setBaselineVariance(double baselineVariance) { this.baselineVariance = baselineVariance; }
    public double getMde() { return mde; }
    public void setMde(double mde) { this.mde = mde; }
    public double getPower() { return power; }
    public void setPower(double power) { this.power = power; }
    public double getAlpha() { return alpha; }
    public void setAlpha(double alpha) { this.alpha = alpha; }
    public double getTrafficAllocation() { return trafficAllocation; }
    public void setTrafficAllocation(double trafficAllocation) { this.trafficAllocation = trafficAllocation; }
    public double getControlSplit() { return controlSplit; }
    public void setControlSplit(double controlSplit) { this.controlSplit = controlSplit; }
    public LocalDateTime getStartDate() { return startDate; }
    public void setStartDate(LocalDateTime startDate) { this.startDate = startDate; }
    public LocalDateTime getEndDate() { return endDate; }
    public void setEndDate(LocalDateTime endDate) { this.endDate = endDate; }
    public long getRequiredSampleSize() { return requiredSampleSize; }
    public void setRequiredSampleSize(long requiredSampleSize) { this.requiredSampleSize = requiredSampleSize; }
    public int getExpectedRunwayDays() { return expectedRunwayDays; }
    public void setExpectedRunwayDays(int expectedRunwayDays) { this.expectedRunwayDays = expectedRunwayDays; }
    public long getDailyTraffic() { return dailyTraffic; }
    public void setDailyTraffic(long dailyTraffic) { this.dailyTraffic = dailyTraffic; }
    public ExperimentResults getResults() { return results; }
    public void setResults(ExperimentResults results) { this.results = results; }
    public String getDecisionMemo() { return decisionMemo; }
    public void setDecisionMemo(String decisionMemo) { this.decisionMemo = decisionMemo; }
    public String getMemoSource() { return memoSource; }
    public void setMemoSource(String memoSource) { this.memoSource = memoSource; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }

    public static class GuardrailMetric {
        private String name;
        private String metricType; // CONVERSION, CONTINUOUS
        private double safetyThreshold; 
        private String thresholdOperator; // GREATER_THAN, LESS_THAN
        private double currentValue;
        private boolean breached;

        public GuardrailMetric() {}

        public GuardrailMetric(String name, String metricType, double safetyThreshold, String thresholdOperator, double currentValue, boolean breached) {
            this.name = name;
            this.metricType = metricType;
            this.safetyThreshold = safetyThreshold;
            this.thresholdOperator = thresholdOperator;
            this.currentValue = currentValue;
            this.breached = breached;
        }

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getMetricType() { return metricType; }
        public void setMetricType(String metricType) { this.metricType = metricType; }
        public double getSafetyThreshold() { return safetyThreshold; }
        public void setSafetyThreshold(double safetyThreshold) { this.safetyThreshold = safetyThreshold; }
        public String getThresholdOperator() { return thresholdOperator; }
        public void setThresholdOperator(String thresholdOperator) { this.thresholdOperator = thresholdOperator; }
        public double getCurrentValue() { return currentValue; }
        public void setCurrentValue(double currentValue) { this.currentValue = currentValue; }
        public boolean isBreached() { return breached; }
        public void setBreached(boolean breached) { this.breached = breached; }
    }

    public static class ExperimentResults {
        private long controlUsers;
        private long treatmentUsers;
        private double controlMetricVal; 
        private double treatmentMetricVal;
        
        private double lift; 
        private double liftPercent; 
        private double pValue;
        private boolean statisticallySignificant;
        
        private double confidenceIntervalStart;
        private double confidenceIntervalEnd;
        
        private double cupedControlMetricVal;
        private double cupedTreatmentMetricVal;
        private double cupedPValue;
        private boolean cupedStatisticallySignificant;
        private double cupedConfidenceIntervalStart;
        private double cupedConfidenceIntervalEnd;
        private boolean cupedApplied;
        
        private double srmPValue;
        private boolean srmDetected;
        
        private List<SequentialLook> sequentialLooks = new ArrayList<>();
        
        private LocalDateTime calculatedAt = LocalDateTime.now();

        public ExperimentResults() {}

        // Getters and Setters
        public long getControlUsers() { return controlUsers; }
        public void setControlUsers(long controlUsers) { this.controlUsers = controlUsers; }
        public long getTreatmentUsers() { return treatmentUsers; }
        public void setTreatmentUsers(long treatmentUsers) { this.treatmentUsers = treatmentUsers; }
        public double getControlMetricVal() { return controlMetricVal; }
        public void setControlMetricVal(double controlMetricVal) { this.controlMetricVal = controlMetricVal; }
        public double getTreatmentMetricVal() { return treatmentMetricVal; }
        public void setTreatmentMetricVal(double treatmentMetricVal) { this.treatmentMetricVal = treatmentMetricVal; }
        public double getLift() { return lift; }
        public void setLift(double lift) { this.lift = lift; }
        public double getLiftPercent() { return liftPercent; }
        public void setLiftPercent(double liftPercent) { this.liftPercent = liftPercent; }
        public double getPValue() { return pValue; }
        public void setPValue(double pValue) { this.pValue = pValue; }
        public boolean isStatisticallySignificant() { return statisticallySignificant; }
        public void setStatisticallySignificant(boolean statisticallySignificant) { this.statisticallySignificant = statisticallySignificant; }
        public double getConfidenceIntervalStart() { return confidenceIntervalStart; }
        public void setConfidenceIntervalStart(double confidenceIntervalStart) { this.confidenceIntervalStart = confidenceIntervalStart; }
        public double getConfidenceIntervalEnd() { return confidenceIntervalEnd; }
        public void setConfidenceIntervalEnd(double confidenceIntervalEnd) { this.confidenceIntervalEnd = confidenceIntervalEnd; }
        
        public double getCupedControlMetricVal() { return cupedControlMetricVal; }
        public void setCupedControlMetricVal(double cupedControlMetricVal) { this.cupedControlMetricVal = cupedControlMetricVal; }
        public double getCupedTreatmentMetricVal() { return cupedTreatmentMetricVal; }
        public void setCupedTreatmentMetricVal(double cupedTreatmentMetricVal) { this.cupedTreatmentMetricVal = cupedTreatmentMetricVal; }
        public double getCupedPValue() { return cupedPValue; }
        public void setCupedPValue(double cupedPValue) { this.cupedPValue = cupedPValue; }
        public boolean isCupedStatisticallySignificant() { return cupedStatisticallySignificant; }
        public void setCupedStatisticallySignificant(boolean cupedStatisticallySignificant) { this.cupedStatisticallySignificant = cupedStatisticallySignificant; }
        public double getCupedConfidenceIntervalStart() { return cupedConfidenceIntervalStart; }
        public void setCupedConfidenceIntervalStart(double cupedConfidenceIntervalStart) { this.cupedConfidenceIntervalStart = cupedConfidenceIntervalStart; }
        public double getCupedConfidenceIntervalEnd() { return cupedConfidenceIntervalEnd; }
        public void setCupedConfidenceIntervalEnd(double cupedConfidenceIntervalEnd) { this.cupedConfidenceIntervalEnd = cupedConfidenceIntervalEnd; }
        public boolean isCupedApplied() { return cupedApplied; }
        public void setCupedApplied(boolean cupedApplied) { this.cupedApplied = cupedApplied; }
        
        public double getSrmPValue() { return srmPValue; }
        public void setSrmPValue(double srmPValue) { this.srmPValue = srmPValue; }
        public boolean isSrmDetected() { return srmDetected; }
        public void setSrmDetected(boolean srmDetected) { this.srmDetected = srmDetected; }
        
        public List<SequentialLook> getSequentialLooks() { return sequentialLooks; }
        public void setSequentialLooks(List<SequentialLook> sequentialLooks) { this.sequentialLooks = sequentialLooks; }
        public LocalDateTime getCalculatedAt() { return calculatedAt; }
        public void setCalculatedAt(LocalDateTime calculatedAt) { this.calculatedAt = calculatedAt; }
    }

    public static class SequentialLook {
        private int lookIndex;
        private long totalUsers;
        private double informationFraction; 
        private double zScore;
        private double boundaryOBF; 
        private boolean earlySignificance;
        private LocalDateTime timestamp;

        public SequentialLook() {}

        public SequentialLook(int lookIndex, long totalUsers, double informationFraction, double zScore, double boundaryOBF, boolean earlySignificance, LocalDateTime timestamp) {
            this.lookIndex = lookIndex;
            this.totalUsers = totalUsers;
            this.informationFraction = informationFraction;
            this.zScore = zScore;
            this.boundaryOBF = boundaryOBF;
            this.earlySignificance = earlySignificance;
            this.timestamp = timestamp;
        }

        public int getLookIndex() { return lookIndex; }
        public void setLookIndex(int lookIndex) { this.lookIndex = lookIndex; }
        public long getTotalUsers() { return totalUsers; }
        public void setTotalUsers(long totalUsers) { this.totalUsers = totalUsers; }
        public double getInformationFraction() { return informationFraction; }
        public void setInformationFraction(double informationFraction) { this.informationFraction = informationFraction; }
        public double getZScore() { return zScore; }
        public void setZScore(double zScore) { this.zScore = zScore; }
        public double getBoundaryOBF() { return boundaryOBF; }
        public void setBoundaryOBF(double boundaryOBF) { this.boundaryOBF = boundaryOBF; }
        public boolean isEarlySignificance() { return earlySignificance; }
        public void setEarlySignificance(boolean earlySignificance) { this.earlySignificance = earlySignificance; }
        public LocalDateTime getTimestamp() { return timestamp; }
        public void setTimestamp(LocalDateTime timestamp) { this.timestamp = timestamp; }
    }
}
