package com.abtesting.platform.service;

import com.abtesting.platform.model.Experiment;
import com.abtesting.platform.model.MetricEvent;
import com.abtesting.platform.model.UserAssignment;
import com.abtesting.platform.repository.ExperimentRepository;
import com.abtesting.platform.repository.MetricEventRepository;
import com.abtesting.platform.repository.UserAssignmentRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class EventIngestionService {

    private static final Logger log = LoggerFactory.getLogger(EventIngestionService.class);

    @Autowired
    private MetricEventRepository eventRepository;

    @Autowired
    private UserAssignmentRepository assignmentRepository;

    @Autowired
    private RandomizationService randomizationService;

    @Autowired
    private ExperimentRepository experimentRepository;

    private final ObjectMapper objectMapper = new ObjectMapper();

    /**
     * Ingests a single event with idempotent deduplication.
     */
    public boolean ingestEvent(MetricEvent event) {
        if (event.getUserId() == null || event.getExperimentId() == null || event.getMetricName() == null) {
            return false;
        }

        // Set default timestamp if missing
        if (event.getTimestamp() == null) {
            event.setTimestamp(LocalDateTime.now());
        }

        // Deduplication: Check if an identical event exists
        boolean isDuplicate = eventRepository.existsByUserIdAndExperimentIdAndMetricNameAndTimestamp(
                event.getUserId(), event.getExperimentId(), event.getMetricName(), event.getTimestamp()
        );

        if (isDuplicate) {
            log.debug("Duplicate event skipped for user {} in experiment {}", event.getUserId(), event.getExperimentId());
            return false;
        }

        // Assign variant deterministically if not present
        if (event.getVariant() == null || event.getVariant().equals("NONE")) {
            Experiment exp = experimentRepository.findById(event.getExperimentId()).orElse(null);
            double controlSplit = exp != null ? exp.getControlSplit() : 50.0;
            String assignedVariant = randomizationService.assignUser(event.getUserId(), event.getExperimentId(), controlSplit);
            event.setVariant(assignedVariant);
        }

        // Log assignment for audit trail if it doesn't exist
        logUserAssignment(event.getUserId(), event.getExperimentId(), event.getVariant(), event.getTimestamp());

        // Generate ID if missing
        if (event.getId() == null) {
            event.setId(UUID.randomUUID().toString());
        }

        eventRepository.save(event);
        return true;
    }

    /**
     * Ingests a batch of events.
     */
    public int ingestEvents(List<MetricEvent> events) {
        int count = 0;
        for (MetricEvent event : events) {
            if (ingestEvent(event)) {
                count++;
            }
        }
        return count;
    }

    /**
     * Parses and ingests events from a CSV or JSON file upload.
     */
    public int ingestFile(MultipartFile file, String experimentId) throws Exception {
        String filename = file.getOriginalFilename();
        if (filename == null) return 0;

        List<MetricEvent> events = new ArrayList<>();
        
        if (filename.endsWith(".json")) {
            String content = new String(file.getBytes());
            List<MetricEvent> rawEvents = objectMapper.readValue(content, new TypeReference<List<MetricEvent>>() {});
            for (MetricEvent e : rawEvents) {
                if (experimentId != null && !experimentId.isEmpty()) {
                    e.setExperimentId(experimentId);
                }
                events.add(e);
            }
        } else if (filename.endsWith(".csv")) {
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(file.getInputStream()))) {
                String line;
                String[] headers = null;
                DateTimeFormatter formatter = DateTimeFormatter.ISO_LOCAL_DATE_TIME;
                
                while ((line = reader.readLine()) != null) {
                    if (line.trim().isEmpty()) continue;
                    String[] tokens = line.split(",");
                    if (headers == null) {
                        headers = tokens;
                        continue;
                    }

                    MetricEvent e = new MetricEvent();
                    if (experimentId != null) {
                        e.setExperimentId(experimentId);
                    }

                    for (int i = 0; i < tokens.length && i < headers.length; i++) {
                        String header = headers[i].trim();
                        String val = tokens[i].trim();

                        switch (header) {
                            case "userId":
                                e.setUserId(val);
                                break;
                            case "experimentId":
                                e.setExperimentId(val);
                                break;
                            case "metricName":
                                e.setMetricName(val);
                                break;
                            case "value":
                                e.setValue(Double.parseDouble(val));
                                break;
                            case "timestamp":
                                e.setTimestamp(LocalDateTime.parse(val, formatter));
                                break;
                            case "isPreExperiment":
                                e.setPreExperiment(Boolean.parseBoolean(val));
                                break;
                            case "variant":
                                e.setVariant(val);
                                break;
                        }
                    }
                    events.add(e);
                }
            }
        } else {
            throw new IllegalArgumentException("Unsupported file type. Please upload a .csv or .json file.");
        }

        return ingestEvents(events);
    }

    private void logUserAssignment(String userId, String experimentId, String variant, LocalDateTime timestamp) {
        boolean exists = assignmentRepository.existsByUserIdAndExperimentId(userId, experimentId);
        if (!exists) {
            UserAssignment assignment = new UserAssignment();
            assignment.setId(UUID.randomUUID().toString());
            assignment.setUserId(userId);
            assignment.setExperimentId(experimentId);
            assignment.setVariant(variant);
            assignment.setTimestamp(timestamp != null ? timestamp : LocalDateTime.now());
            assignmentRepository.save(assignment);
        }
    }
}
