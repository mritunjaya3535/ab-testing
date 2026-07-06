package com.abtesting.platform.service;

import com.abtesting.platform.model.Experiment;
import com.abtesting.platform.model.Experiment.ExperimentResults;
import com.abtesting.platform.model.Experiment.GuardrailMetric;
import com.abtesting.platform.model.Experiment.SequentialLook;
import com.abtesting.platform.model.MetricEvent;
import com.abtesting.platform.model.UserAssignment;
import com.abtesting.platform.repository.ExperimentRepository;
import com.abtesting.platform.repository.MetricEventRepository;
import com.abtesting.platform.repository.UserAssignmentRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ReportService {

    private static final Logger log = LoggerFactory.getLogger(ReportService.class);

    @Autowired
    private ExperimentRepository experimentRepository;

    @Autowired
    private MetricEventRepository eventRepository;

    @Autowired
    private UserAssignmentRepository assignmentRepository;

    @Autowired
    private StatisticsEngineService statsEngine;

    @Autowired
    private LLMService llmService;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private ObjectMapper objectMapper;

    /**
     * Computes the complete statistical report for an experiment, including SRM,
     * Z-test, Welch T-test, CUPED, guardrails, and OBF sequential looks.
     */
    public Experiment calculateExperimentResults(String experimentId) {
        Optional<Experiment> expOpt = experimentRepository.findById(experimentId);
        if (expOpt.isEmpty()) {
            throw new IllegalArgumentException("Experiment not found");
        }
        Experiment experiment = expOpt.get();

        // 1. Fetch user assignments (Control vs. Treatment sizes)
        List<UserAssignment> assignments = assignmentRepository.findByExperimentId(experimentId);
        Map<String, List<UserAssignment>> assignedByVariant = assignments.stream()
                .collect(Collectors.groupingBy(UserAssignment::getVariant));

        long controlUsers = assignedByVariant.getOrDefault("CONTROL", Collections.emptyList()).size();
        long treatmentUsers = assignedByVariant.getOrDefault("TREATMENT", Collections.emptyList()).size();
        long totalUsers = controlUsers + treatmentUsers;

        if (totalUsers == 0) {
            log.info("No assignments found for experiment {}", experimentId);
            return experiment;
        }

        // Initialize results object
        ExperimentResults results = experiment.getResults();
        if (results == null) {
            results = new ExperimentResults();
        }
        results.setControlUsers(controlUsers);
        results.setTreatmentUsers(treatmentUsers);

        // 2. Perform Sample Ratio Mismatch (SRM) check
        double srmPValue = statsEngine.calculateSRMPValue(controlUsers, treatmentUsers, experiment.getControlSplit());
        results.setSrmPValue(srmPValue);
        boolean srmDetected = srmPValue < 0.01;
        
        if (srmDetected && !results.isSrmDetected()) {
            notificationService.sendAlert("SRM_DETECTED", experimentId, experiment.getName(),
                    String.format("Critical: Sample Ratio Mismatch detected! Observed split: Control=%d, Treatment=%d (Expected: %s%% split). Chi-square p-value = %.6f", 
                            controlUsers, treatmentUsers, experiment.getControlSplit(), srmPValue));
        }
        results.setSrmDetected(srmDetected);

        // Map assignments for fast lookup: userId -> variant
        Map<String, String> userVariants = assignments.stream()
                .collect(Collectors.toMap(UserAssignment::getUserId, UserAssignment::getVariant, (v1, v2) -> v1));

        // 3. Process Primary Metric
        String metricName = experiment.getPrimaryMetric();
        String metricType = experiment.getPrimaryMetricType();
        
        List<MetricEvent> events = eventRepository.findByExperimentIdAndMetricName(experimentId, metricName);
        
        // Group events by userId and pre-experiment flag
        Map<String, List<MetricEvent>> postEventsByUser = new HashMap<>();
        Map<String, List<MetricEvent>> preEventsByUser = new HashMap<>();

        for (MetricEvent e : events) {
            String uid = e.getUserId();
            if (!userVariants.containsKey(uid)) continue; // ignore events from users not assigned

            if (e.isPreExperiment()) {
                preEventsByUser.computeIfAbsent(uid, k -> new ArrayList<>()).add(e);
            } else {
                postEventsByUser.computeIfAbsent(uid, k -> new ArrayList<>()).add(e);
            }
        }

        if ("CONVERSION".equalsIgnoreCase(metricType)) {
            // Count converted users (at least one post-experiment event with value > 0)
            long controlConversions = 0;
            long treatmentConversions = 0;

            for (String uid : userVariants.keySet()) {
                String variant = userVariants.get(uid);
                boolean converted = postEventsByUser.containsKey(uid) &&
                        postEventsByUser.get(uid).stream().anyMatch(e -> e.getValue() >= 1.0);

                if (converted) {
                    if ("CONTROL".equals(variant)) controlConversions++;
                    else if ("TREATMENT".equals(variant)) treatmentConversions++;
                }
            }

            double p1 = controlUsers > 0 ? (double) controlConversions / controlUsers : 0.0;
            double p2 = treatmentUsers > 0 ? (double) treatmentConversions / treatmentUsers : 0.0;
            
            results.setControlMetricVal(p1);
            results.setTreatmentMetricVal(p2);
            
            double lift = p2 - p1;
            results.setLift(lift);
            double liftPct = p1 > 0 ? (lift / p1) * 100.0 : 0.0;
            results.setLiftPercent(liftPct);

            double[] zTestResults = statsEngine.performZTest(controlConversions, controlUsers, treatmentConversions, treatmentUsers, experiment.getAlpha());
            results.setPValue(zTestResults[0]);
            results.setConfidenceIntervalStart(zTestResults[1]);
            results.setConfidenceIntervalEnd(zTestResults[2]);
            results.setStatisticallySignificant(zTestResults[0] < experiment.getAlpha());
            
            double currentZScore = zTestResults[3];
            
            // Check O'Brien-Fleming Sequential monitoring
            updateSequentialLooks(experiment, results, totalUsers, currentZScore);

        } else { // CONTINUOUS (e.g. revenue, latency)
            // Compute aggregated user-level values (sum for revenue, average for latency)
            List<Double> controlVals = new ArrayList<>();
            List<Double> treatmentVals = new ArrayList<>();
            List<Double> allPostVals = new ArrayList<>();
            List<Double> allPreVals = new ArrayList<>();
            List<String> allVariants = new ArrayList<>();

            boolean isLatency = metricName.toLowerCase().contains("latency");

            for (String uid : userVariants.keySet()) {
                String variant = userVariants.get(uid);
                
                // Aggregation: Average for latency, sum for others
                double postVal = 0.0;
                List<MetricEvent> uPost = postEventsByUser.getOrDefault(uid, Collections.emptyList());
                if (!uPost.isEmpty()) {
                    double sum = uPost.stream().mapToDouble(MetricEvent::getValue).sum();
                    postVal = isLatency ? sum / uPost.size() : sum;
                }

                double preVal = 0.0;
                List<MetricEvent> uPre = preEventsByUser.getOrDefault(uid, Collections.emptyList());
                if (!uPre.isEmpty()) {
                    double sum = uPre.stream().mapToDouble(MetricEvent::getValue).sum();
                    preVal = isLatency ? sum / uPre.size() : sum;
                }

                if ("CONTROL".equals(variant)) {
                    controlVals.add(postVal);
                } else if ("TREATMENT".equals(variant)) {
                    treatmentVals.add(postVal);
                }

                allPostVals.add(postVal);
                allPreVals.add(preVal);
                allVariants.add(variant);
            }

            // Calculations for raw metrics
            double mean1 = getMean(controlVals);
            double var1 = getVariance(controlVals, mean1);
            double mean2 = getMean(treatmentVals);
            double var2 = getVariance(treatmentVals, mean2);

            results.setControlMetricVal(mean1);
            results.setTreatmentMetricVal(mean2);

            double lift = mean2 - mean1;
            results.setLift(lift);
            double liftPct = mean1 > 0 ? (lift / mean1) * 100.0 : 0.0;
            results.setLiftPercent(liftPct);

            double[] tTestResults = statsEngine.performWelchTTest(controlUsers, mean1, var1, treatmentUsers, mean2, var2, experiment.getAlpha());
            results.setPValue(tTestResults[0]);
            results.setConfidenceIntervalStart(tTestResults[1]);
            results.setConfidenceIntervalEnd(tTestResults[2]);
            results.setStatisticallySignificant(tTestResults[0] < experiment.getAlpha());

            double currentZOrTScore = tTestResults[3];
            updateSequentialLooks(experiment, results, totalUsers, currentZOrTScore);

            // 4. Apply CUPED variance reduction (if pre-experiment baseline exists)
            double preMetricSum = allPreVals.stream().mapToDouble(Double::doubleValue).sum();
            if (preMetricSum > 0.0) {
                double[] postArray = allPostVals.stream().mapToDouble(Double::doubleValue).toArray();
                double[] preArray = allPreVals.stream().mapToDouble(Double::doubleValue).toArray();
                String[] varArray = allVariants.toArray(new String[0]);

                double[][] cupedSamples = statsEngine.applyCUPED(postArray, preArray, varArray);
                double[] cupedControl = cupedSamples[0];
                double[] cupedTreatment = cupedSamples[1];

                double cupedMean1 = getMean(Arrays.stream(cupedControl).boxed().collect(Collectors.toList()));
                double cupedVar1 = getVariance(Arrays.stream(cupedControl).boxed().collect(Collectors.toList()), cupedMean1);
                double cupedMean2 = getMean(Arrays.stream(cupedTreatment).boxed().collect(Collectors.toList()));
                double cupedVar2 = getVariance(Arrays.stream(cupedTreatment).boxed().collect(Collectors.toList()), cupedMean2);

                results.setCupedControlMetricVal(cupedMean1);
                results.setCupedTreatmentMetricVal(cupedMean2);

                double[] cupedTTest = statsEngine.performWelchTTest(cupedControl.length, cupedMean1, cupedVar1, cupedTreatment.length, cupedMean2, cupedVar2, experiment.getAlpha());
                results.setCupedPValue(cupedTTest[0]);
                results.setCupedConfidenceIntervalStart(cupedTTest[1]);
                results.setCupedConfidenceIntervalEnd(cupedTTest[2]);
                results.setCupedStatisticallySignificant(cupedTTest[0] < experiment.getAlpha());
                results.setCupedApplied(true);
            } else {
                results.setCupedApplied(false);
            }
        }

        // 5. Evaluate Guardrail Metrics
        for (GuardrailMetric guardrail : experiment.getGuardrailMetrics()) {
            List<MetricEvent> gEvents = eventRepository.findByExperimentIdAndMetricName(experimentId, guardrail.getName());
            
            // Average or rate of guardrail metrics on treatment group
            List<Double> tGuardrailVals = new ArrayList<>();
            long convertedTUsers = 0;
            
            for (String uid : userVariants.keySet()) {
                String variant = userVariants.get(uid);
                if (!"TREATMENT".equals(variant)) continue;

                List<MetricEvent> uEvents = gEvents.stream()
                        .filter(e -> uid.equals(e.getUserId()) && !e.isPreExperiment())
                        .collect(Collectors.toList());

                if ("CONVERSION".equalsIgnoreCase(guardrail.getMetricType())) {
                    boolean converted = uEvents.stream().anyMatch(e -> e.getValue() >= 1.0);
                    if (converted) convertedTUsers++;
                } else {
                    if (!uEvents.isEmpty()) {
                        double sum = uEvents.stream().mapToDouble(MetricEvent::getValue).sum();
                        // Average latency/error per user
                        tGuardrailVals.add(sum / uEvents.size());
                    }
                }
            }

            double currentValue = 0.0;
            if ("CONVERSION".equalsIgnoreCase(guardrail.getMetricType())) {
                currentValue = treatmentUsers > 0 ? (double) convertedTUsers / treatmentUsers : 0.0;
            } else {
                currentValue = getMean(tGuardrailVals);
            }

            guardrail.setCurrentValue(currentValue);
            
            boolean breached = false;
            if ("GREATER_THAN".equals(guardrail.getThresholdOperator())) {
                breached = currentValue > guardrail.getSafetyThreshold();
            } else if ("LESS_THAN".equals(guardrail.getThresholdOperator())) {
                breached = currentValue < guardrail.getSafetyThreshold();
            }

            if (breached && !guardrail.isBreached()) {
                notificationService.sendAlert("GUARDRAIL_BREACH", experimentId, experiment.getName(),
                        String.format("Warning: Guardrail Metric breached! Metric: %s, Current Value: %.4f (Threshold operator: %s, Threshold: %.4f)",
                                guardrail.getName(), currentValue, guardrail.getThresholdOperator(), guardrail.getSafetyThreshold()));
            }
            guardrail.setBreached(breached);
        }

        // 6. Check if target sample size has been achieved
        long requiredTotal = experiment.getRequiredSampleSize() * 2;
        if (totalUsers >= requiredTotal && (experiment.getResults() == null || 
                (experiment.getResults().getControlUsers() + experiment.getResults().getTreatmentUsers()) < requiredTotal)) {
            notificationService.sendAlert("SAMPLE_SIZE_REACHED", experimentId, experiment.getName(),
                    String.format("Experiment target sample size achieved! Total assigned: %d (Required: %d)", totalUsers, requiredTotal));
        }

        experiment.setResults(results);
        experiment.setUpdatedAt(LocalDateTime.now());
        
        // 7. Auto-run pre-concluding logic or LLM results memo if concluded
        if ("CONCLUDED".equals(experiment.getStatus()) && (experiment.getDecisionMemo() == null || experiment.getDecisionMemo().isEmpty())) {
            triggerLLMMemo(experiment);
        }

        return experimentRepository.save(experiment);
    }

    private void updateSequentialLooks(Experiment experiment, ExperimentResults results, long totalUsers, double currentZScore) {
        long requiredTotal = experiment.getRequiredSampleSize() * 2;
        if (requiredTotal <= 0) return;

        double infoFraction = (double) totalUsers / requiredTotal;
        
        // We evaluate sequential looks. To avoid adding looks continuously, we add one when
        // information fraction crosses key increments (e.g., 25%, 50%, 75%, 100%)
        List<SequentialLook> looks = results.getSequentialLooks();
        if (looks == null) {
            looks = new ArrayList<>();
        }

        double nextThreshold = 0.25;
        if (!looks.isEmpty()) {
            double lastFrac = looks.get(looks.size() - 1).getInformationFraction();
            if (lastFrac >= 0.25 && lastFrac < 0.50) nextThreshold = 0.50;
            else if (lastFrac >= 0.50 && lastFrac < 0.75) nextThreshold = 0.75;
            else if (lastFrac >= 0.75 && lastFrac < 1.0) nextThreshold = 1.0;
            else nextThreshold = lastFrac + 0.10; // subsequent looks
        }

        if (infoFraction >= nextThreshold || looks.isEmpty()) {
            double boundary = statsEngine.getOBFBoundaryZ(infoFraction, experiment.getAlpha());
            boolean earlySig = Math.abs(currentZScore) >= boundary;

            SequentialLook newLook = new SequentialLook(
                    looks.size() + 1,
                    totalUsers,
                    infoFraction,
                    currentZScore,
                    boundary,
                    earlySig,
                    LocalDateTime.now()
            );
            looks.add(newLook);
            results.setSequentialLooks(looks);

            if (earlySig) {
                notificationService.sendAlert("SIGNIFICANCE_REACHED", experiment.getId(), experiment.getName(),
                        String.format("Significance reached early in sequential monitoring look #%d! Info fraction: %.1f%%, Z-Score: %.4f (OBF boundary critical Z: %.4f)",
                                newLook.getLookIndex(), infoFraction * 100.0, currentZScore, boundary));
            }
        }
    }

    public void triggerLLMMemo(Experiment experiment) {
        try {
            // Serialize experiment to JSON string for prompt context
            String expJson = objectMapper.writeValueAsString(experiment);
            Map<String, String> memoResponse = llmService.generateResultsMemo(expJson);
            
            experiment.setDecisionMemo(memoResponse.get("memo"));
            experiment.setMemoSource(memoResponse.get("source"));
            experimentRepository.save(experiment);
            
            log.info("LLM Decision Memo generated successfully for experiment {} via source: {}", 
                    experiment.getId(), memoResponse.get("source"));
        } catch (Exception e) {
            log.error("Failed to generate LLM Decision Memo for experiment {}", experiment.getId(), e);
        }
    }

    public void triggerAnomalyExplanation(String experimentId, String metricName, List<Map<String, Object>> timeSeriesData) {
        try {
            String timeSeriesJson = objectMapper.writeValueAsString(timeSeriesData);
            Map<String, String> explanationResponse = llmService.explainAnomaly(timeSeriesJson);
            
            Optional<Experiment> expOpt = experimentRepository.findById(experimentId);
            if (expOpt.isPresent()) {
                Experiment exp = expOpt.get();
                // Append anomaly explanation to decision memo or store separately
                String currentMemo = exp.getDecisionMemo() != null ? exp.getDecisionMemo() : "";
                String updatedMemo = currentMemo + "\n\n---\n\n" + explanationResponse.get("explanation");
                exp.setDecisionMemo(updatedMemo);
                experimentRepository.save(exp);
                log.info("Added anomaly explanation to experiment {}", experimentId);
            }
        } catch (Exception e) {
            log.error("Failed to add anomaly explanation", e);
        }
    }

    private double getMean(List<Double> values) {
        if (values == null || values.isEmpty()) return 0.0;
        double sum = 0.0;
        for (double v : values) sum += v;
        return sum / values.size();
    }

    private double getVariance(List<Double> values, double mean) {
        if (values == null || values.size() <= 1) return 0.0;
        double sumSqDiff = 0.0;
        for (double v : values) {
            sumSqDiff += Math.pow(v - mean, 2);
        }
        return sumSqDiff / (values.size() - 1);
    }
}
