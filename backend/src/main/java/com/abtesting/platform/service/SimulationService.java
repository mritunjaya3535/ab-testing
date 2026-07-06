package com.abtesting.platform.service;

import com.abtesting.platform.model.Experiment;
import com.abtesting.platform.model.Experiment.GuardrailMetric;
import com.abtesting.platform.model.MetricEvent;
import com.abtesting.platform.model.UserAssignment;
import com.abtesting.platform.repository.ExperimentRepository;
import com.abtesting.platform.repository.MetricEventRepository;
import com.abtesting.platform.repository.UserAssignmentRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.UUID;

@Service
public class SimulationService {

    private static final Logger log = LoggerFactory.getLogger(SimulationService.class);

    @Autowired
    private ExperimentRepository experimentRepository;

    @Autowired
    private MetricEventRepository eventRepository;

    @Autowired
    private UserAssignmentRepository assignmentRepository;

    @Autowired
    private RandomizationService randomizationService;

    @Autowired
    private EventIngestionService ingestionService;

    @Autowired
    private ReportService reportService;

    @Autowired
    private StatisticsEngineService statsEngine;

    /**
     * Seeds the database with a complete worked case study representing an
     * e-commerce checkout experiment.
     * Generates 14 days of pre-experiment baseline data and 7 days of
     * post-experiment events for 5000 users.
     */
    public Experiment runCheckoutFlowSimulation() {
        log.info("Starting V2 Checkout Flow Simulation data seeding...");

        // 1. Clean existing records for this simulation to make it idempotent
        String simId = "sim-checkout-optimization";
        experimentRepository.findById(simId).ifPresent(e -> {
            experimentRepository.deleteById(simId);
            List<MetricEvent> events = eventRepository.findByExperimentId(simId);
            eventRepository.deleteAll(events);
            assignmentRepository.deleteAll(assignmentRepository.findByExperimentId(simId));
            log.info("Cleared previous simulation records for id: {}", simId);
        });

        // 2. Create the Experiment configuration
        Experiment exp = new Experiment();
        exp.setId(simId);
        exp.setName("V2 Checkout Flow Redesign");
        exp.setHypothesis(
                "Simplifying the payment selection layout and making the primary checkout CTA sticky will reduce friction, resulting in a 3% absolute lift in checkout conversion rate, without inflating load latencies beyond a 450ms safety guardrail.");
        exp.setDescription(
                "Redesigned mobile & desktop checkout layout. Consolidates card inputs, supports instant-saved-address select, and introduces a persistent checkout header CTA.");
        exp.setStatus("RUNNING");
        exp.setPrimaryMetric("checkout_conversion");
        exp.setPrimaryMetricType("CONVERSION");
        exp.setBaselineRate(0.12); // 12% baseline conversion
        exp.setMde(0.03); // 3% MDE
        exp.setPower(0.80);
        exp.setAlpha(0.05);
        exp.setTrafficAllocation(100.0);
        exp.setControlSplit(50.0);
        exp.setDailyTraffic(1000);

        // Safety Guardrail Metrics
        GuardrailMetric latencyGuardrail = new GuardrailMetric(
                "checkout_latency",
                "CONTINUOUS",
                450.0, // safety threshold 450ms max
                "GREATER_THAN",
                0.0,
                false);
        GuardrailMetric errorGuardrail = new GuardrailMetric(
                "checkout_error_rate",
                "CONVERSION",
                0.02, // 2% max error rate
                "GREATER_THAN",
                0.0,
                false);
        exp.setGuardrailMetrics(List.of(latencyGuardrail, errorGuardrail));

        // Pre-calculate required sample size
        long reqSizePerVariant = statsEngine.calculateSampleSize(0.12, 0.03, 0.80, 0.05);
        exp.setRequiredSampleSize(reqSizePerVariant);
        exp.setExpectedRunwayDays((int) Math.ceil((double) (reqSizePerVariant * 2) / 1000));

        LocalDateTime now = LocalDateTime.now();
        exp.setStartDate(now.minusDays(7)); // started 7 days ago
        exp.setEndDate(now.plusDays(3)); // ends in 3 days

        experimentRepository.save(exp);

        // 3. Generate Simulated Users & Events
        int totalUsers = 4800; // Almost enough to satisfy required sample size (e.g. ~2031 per variant)
        Random rand = new Random(42); // Seeded for reproducibility

        List<MetricEvent> preEvents = new ArrayList<>();
        List<MetricEvent> postEvents = new ArrayList<>();

        log.info("Generating simulated events for {} users...", totalUsers);

        for (int u = 0; u < totalUsers; u++) {
            String userId = "user-" + String.format("%04d", u);

            // Assign variant deterministically
            String variant = randomizationService.assignUser(userId, simId, 50.0);

            // --- Part A: Historical Pre-Experiment Baseline Data (14 days before start)
            // ---
            // Simulating user events occurring in the pre-experiment period (Days -21 to -7
            // relative to now)
            for (int d = -21; d < -7; d++) {
                LocalDateTime dayTime = now.plusDays(d).withHour(10).withMinute(rand.nextInt(60));

                // Conversions
                boolean converted = rand.nextDouble() < 0.118; // historical baseline: 11.8%
                MetricEvent convEvent = new MetricEvent(
                        UUID.randomUUID().toString(),
                        userId,
                        simId,
                        variant,
                        "checkout_conversion",
                        converted ? 1.0 : 0.0,
                        dayTime,
                        true // is pre-experiment
                );
                preEvents.add(convEvent);

                // Latency
                double latency = 320.0 + rand.nextGaussian() * 45.0; // Mean 320ms, StdDev 45ms
                MetricEvent latEvent = new MetricEvent(
                        UUID.randomUUID().toString(),
                        userId,
                        simId,
                        variant,
                        "checkout_latency",
                        Math.max(50.0, latency),
                        dayTime,
                        true // is pre-experiment
                );
                preEvents.add(latEvent);
            }

            // --- Part B: Post-Experiment Live Data (7 days, from Day -7 to Day 0 relative
            // to now) ---
            for (int d = -7; d < 0; d++) {
                LocalDateTime dayTime = now.plusDays(d).withHour(14).withMinute(rand.nextInt(60));

                // 1. Primary Metric: Checkout Conversion
                // Control conversion rate: 12.0%
                // Treatment conversion rate: 15.2% (+3.2% absolute lift!)
                double convRate = "CONTROL".equals(variant) ? 0.120 : 0.152;
                boolean converted = rand.nextDouble() < convRate;

                MetricEvent convEvent = new MetricEvent(
                        UUID.randomUUID().toString(),
                        userId,
                        simId,
                        variant,
                        "checkout_conversion",
                        converted ? 1.0 : 0.0,
                        dayTime,
                        false // post-experiment
                );
                postEvents.add(convEvent);

                // 2. Guardrail Metric 1: Latency
                // Control latency: 325ms baseline
                // Treatment latency: 315ms baseline, except on Day -4 (Simulated Anomaly Day 3
                // of test)
                double latencyMean = 325.0;
                double latencyStdDev = 40.0;

                if ("TREATMENT".equals(variant)) {
                    if (d == -4) {
                        // Latency spike on day 3 of test (Day -4 relative to now)
                        latencyMean = 560.0; // breaches 450ms guardrail!
                        latencyStdDev = 110.0;
                    } else {
                        latencyMean = 315.0; // slightly faster than control!
                    }
                }

                double latency = latencyMean + rand.nextGaussian() * latencyStdDev;
                MetricEvent latEvent = new MetricEvent(
                        UUID.randomUUID().toString(),
                        userId,
                        simId,
                        variant,
                        "checkout_latency",
                        Math.max(50.0, latency),
                        dayTime,
                        false);
                postEvents.add(latEvent);

                // 3. Guardrail Metric 2: Error Rate
                // Control error rate: 0.5%
                // Treatment error rate: 0.6% (both safe)
                double errorRate = "CONTROL".equals(variant) ? 0.005 : 0.006;
                boolean hasError = rand.nextDouble() < errorRate;
                MetricEvent errEvent = new MetricEvent(
                        UUID.randomUUID().toString(),
                        userId,
                        simId,
                        variant,
                        "checkout_error_rate",
                        hasError ? 1.0 : 0.0,
                        dayTime,
                        false);
                postEvents.add(errEvent);
            }
        }

        log.info("Saving {} pre-experiment and {} post-experiment events to MongoDB...",
                preEvents.size(), postEvents.size());

        eventRepository.saveAll(preEvents);
        eventRepository.saveAll(postEvents);

        // 4. Ingest and record user assignments for the audit log
        log.info("Recording simulated user assignments for auditing...");
        List<UserAssignment> assignments = new ArrayList<>();
        for (int u = 0; u < totalUsers; u++) {
            String userId = "user-" + String.format("%04d", u);
            String variant = randomizationService.assignUser(userId, simId, 50.0);

            UserAssignment assign = new UserAssignment(
                    UUID.randomUUID().toString(),
                    userId,
                    simId,
                    variant,
                    now.minusDays(7).plusMinutes(u));
            assignments.add(assign);
        }
        assignmentRepository.saveAll(assignments);

        log.info("Simulated data seeded successfully. Recalculating experiment results...");

        // 5. Run the stats calculation to generate the report
        Experiment updatedExp = reportService.calculateExperimentResults(simId);

        log.info("Checkout Flow Simulation complete. SRM p-value: {}, Significant: {}",
                updatedExp.getResults().getSrmPValue(),
                updatedExp.getResults().isStatisticallySignificant());

        return updatedExp;
    }
}
