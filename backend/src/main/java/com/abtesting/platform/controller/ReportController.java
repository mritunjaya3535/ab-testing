package com.abtesting.platform.controller;

import com.abtesting.platform.model.Experiment;
import com.abtesting.platform.service.NotificationService;
import com.abtesting.platform.service.NotificationService.Alert;
import com.abtesting.platform.service.ReportService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    @Autowired
    private ReportService reportService;

    @Autowired
    private NotificationService notificationService;

    @GetMapping("/calculate/{experimentId}")
    public ResponseEntity<Experiment> calculateReport(@PathVariable String experimentId) {
        try {
            Experiment experiment = reportService.calculateExperimentResults(experimentId);
            return ResponseEntity.ok(experiment);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            return ResponseEntity.internalServerError().build();
        }
    }

    @PostMapping("/{experimentId}/memo")
    public ResponseEntity<?> regenerateMemo(@PathVariable String experimentId, @RequestBody Experiment experiment) {
        if (experiment == null || !experimentId.equals(experiment.getId())) {
            return ResponseEntity.badRequest().body("Invalid experiment data");
        }
        reportService.triggerLLMMemo(experiment);
        return ResponseEntity.ok(Map.of("message", "Generated stakeholder decision memo successfully"));
    }

    @PostMapping("/{experimentId}/anomaly")
    public ResponseEntity<?> explainAnomaly(@PathVariable String experimentId, 
                                            @RequestParam String metricName,
                                            @RequestBody List<Map<String, Object>> timeSeriesData) {
        reportService.triggerAnomalyExplanation(experimentId, metricName, timeSeriesData);
        return ResponseEntity.ok(Map.of("message", "Generated anomaly explanation successfully"));
    }

    @GetMapping("/alerts")
    public ResponseEntity<List<Alert>> getActiveAlerts() {
        return ResponseEntity.ok(notificationService.getActiveAlerts());
    }

    @PostMapping("/alerts/clear")
    public ResponseEntity<?> clearAlerts() {
        notificationService.clearAlerts();
        return ResponseEntity.ok(Map.of("message", "Alert log cleared"));
    }
}
