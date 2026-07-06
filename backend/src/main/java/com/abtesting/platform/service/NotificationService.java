package com.abtesting.platform.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final List<Alert> alertsLog = Collections.synchronizedList(new ArrayList<>());

    public static class Alert {
        private String id;
        private String type; // GUARDRAIL_BREACH, SRM_DETECTED, SAMPLE_SIZE_REACHED, EXPERIMENT_LAUNCHED, EXPERIMENT_CONCLUDED
        private String experimentId;
        private String experimentName;
        private String message;
        private LocalDateTime timestamp;
        private boolean read = false;

        public Alert() {}

        public String getId() { return id; }
        public void setId(String id) { this.id = id; }
        public String getType() { return type; }
        public void setType(String type) { this.type = type; }
        public String getExperimentId() { return experimentId; }
        public void setExperimentId(String experimentId) { this.experimentId = experimentId; }
        public String getExperimentName() { return experimentName; }
        public void setExperimentName(String experimentName) { this.experimentName = experimentName; }
        public String getMessage() { return message; }
        public void setMessage(String message) { this.message = message; }
        public LocalDateTime getTimestamp() { return timestamp; }
        public void setTimestamp(LocalDateTime timestamp) { this.timestamp = timestamp; }
        public boolean isRead() { return read; }
        public void setRead(boolean read) { this.read = read; }
    }

    public List<Alert> getActiveAlerts() {
        return new ArrayList<>(alertsLog);
    }

    public void clearAlerts() {
        alertsLog.clear();
    }

    public void sendAlert(String type, String experimentId, String experimentName, String message) {
        Alert alert = new Alert();
        alert.setId(UUID.randomUUID().toString());
        alert.setType(type);
        alert.setExperimentId(experimentId);
        alert.setExperimentName(experimentName);
        alert.setMessage(message);
        alert.setTimestamp(LocalDateTime.now());
        
        alertsLog.add(0, alert); // Latest alerts first

        log.warn("=== ALERT [{}] ON EXPERIMENT '{}' ===\n{}\n======================================", 
                type, experimentName, message);
        
        // Simulating email dispatch
        sendEmail(type, message);
        
        // Simulating Slack dispatch
        sendSlackWebhook(type, message);
    }

    private void sendEmail(String type, String message) {
        log.info("[Email Service] Dispatched alert email of type: {}", type);
    }

    private void sendSlackWebhook(String type, String message) {
        log.info("[Slack Service] Sent notification to webhook for alert: {}", type);
    }
}
