package com.abtesting.platform.controller;

import com.abtesting.platform.model.Experiment;
import com.abtesting.platform.repository.ExperimentRepository;
import com.abtesting.platform.service.ReportService;
import com.abtesting.platform.service.StatisticsEngineService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/experiments")
public class ExperimentController {

    @Autowired
    private ExperimentRepository experimentRepository;

    @Autowired
    private StatisticsEngineService statsEngine;

    @Autowired
    private ReportService reportService;

    @GetMapping
    public ResponseEntity<List<Experiment>> getAllExperiments() {
        return ResponseEntity.ok(experimentRepository.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Experiment> getExperimentById(@PathVariable String id) {
        return experimentRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> createExperiment(@Validated @RequestBody Experiment experiment) {
        // Run Pre-registration check
        long sampleSize = statsEngine.calculateSampleSize(
                experiment.getBaselineRate(),
                experiment.getMde(),
                experiment.getPower(),
                experiment.getAlpha()
        );
        experiment.setRequiredSampleSize(sampleSize);
        
        long dailyTraffic = experiment.getDailyTraffic() > 0 ? experiment.getDailyTraffic() : 1000;
        int runwayDays = (int) Math.ceil((double) (sampleSize * 2) / dailyTraffic);
        experiment.setExpectedRunwayDays(runwayDays);

        // Pre-registration constraint: block if required runway > 90 days (considered underpowered for business pace)
        if (runwayDays > 90) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Pre-registration check failed: Experiment plan is underpowered.",
                    "requiredSampleSize", sampleSize,
                    "expectedRunwayDays", runwayDays,
                    "reason", "The expected runway is " + runwayDays + " days, which exceeds the 90-day threshold. Increase MDE or baseline daily traffic to launch."
            ));
        }

        experiment.setId(UUID.randomUUID().toString());
        experiment.setStatus("DRAFT");
        experiment.setCreatedAt(LocalDateTime.now());
        experiment.setUpdatedAt(LocalDateTime.now());
        
        Experiment saved = experimentRepository.save(experiment);
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Experiment> updateExperiment(@PathVariable String id, @RequestBody Experiment update) {
        return experimentRepository.findById(id).map(existing -> {
            existing.setName(update.getName());
            existing.setHypothesis(update.getHypothesis());
            existing.setDescription(update.getDescription());
            existing.setPrimaryMetric(update.getPrimaryMetric());
            existing.setPrimaryMetricType(update.getPrimaryMetricType());
            existing.setGuardrailMetrics(update.getGuardrailMetrics());
            existing.setBaselineRate(update.getBaselineRate());
            existing.setMde(update.getMde());
            existing.setPower(update.getPower());
            existing.setAlpha(update.getAlpha());
            existing.setTrafficAllocation(update.getTrafficAllocation());
            existing.setControlSplit(update.getControlSplit());
            existing.setDailyTraffic(update.getDailyTraffic());
            
            // Recompute sample size and runway
            long sampleSize = statsEngine.calculateSampleSize(
                    update.getBaselineRate(),
                    update.getMde(),
                    update.getPower(),
                    update.getAlpha()
            );
            existing.setRequiredSampleSize(sampleSize);
            existing.setExpectedRunwayDays((int) Math.ceil((double) (sampleSize * 2) / update.getDailyTraffic()));
            
            existing.setUpdatedAt(LocalDateTime.now());
            return ResponseEntity.ok(experimentRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/{id}/status")
    public ResponseEntity<Experiment> updateStatus(@PathVariable String id, @RequestParam String status) {
        return experimentRepository.findById(id).map(existing -> {
            String oldStatus = existing.getStatus();
            existing.setStatus(status.toUpperCase());
            existing.setUpdatedAt(LocalDateTime.now());
            
            if ("RUNNING".equalsIgnoreCase(status) && !"RUNNING".equalsIgnoreCase(oldStatus)) {
                existing.setStartDate(LocalDateTime.now());
            } else if ("CONCLUDED".equalsIgnoreCase(status) && !"CONCLUDED".equalsIgnoreCase(oldStatus)) {
                existing.setEndDate(LocalDateTime.now());
            }
            
            Experiment saved = experimentRepository.save(existing);
            // Trigger results calculation if transitioned to Concluded
            if ("CONCLUDED".equalsIgnoreCase(status)) {
                saved = reportService.calculateExperimentResults(id);
            }
            return ResponseEntity.ok(saved);
        }).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/pre-registration-check")
    public ResponseEntity<?> preRegistrationCheck(@RequestParam double baselineRate, 
                                                 @RequestParam double mde, 
                                                 @RequestParam double power, 
                                                 @RequestParam double alpha,
                                                 @RequestParam long dailyTraffic) {
        long sampleSize = statsEngine.calculateSampleSize(baselineRate, mde, power, alpha);
        int runwayDays = (int) Math.ceil((double) (sampleSize * 2) / dailyTraffic);
        boolean underpowered = runwayDays > 90;

        Map<String, Object> response = new HashMap<>();
        response.put("requiredSampleSizePerVariant", sampleSize);
        response.put("totalRequiredSampleSize", sampleSize * 2);
        response.put("expectedRunwayDays", runwayDays);
        response.put("isUnderpowered", underpowered);
        response.put("message", underpowered ? 
                "⚠️ Plan is underpowered. Requires " + runwayDays + " days runway. Maximum recommended is 90 days." : 
                "✅ Plan has sufficient power. Estimated runway is " + runwayDays + " days.");

        return ResponseEntity.ok(response);
    }
}
