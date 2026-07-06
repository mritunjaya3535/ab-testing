package com.abtesting.platform.controller;

import com.abtesting.platform.model.MetricEvent;
import com.abtesting.platform.service.EventIngestionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/events")
public class EventController {

    @Autowired
    private EventIngestionService ingestionService;

    @PostMapping("/stream")
    public ResponseEntity<?> ingestSingleEvent(@RequestBody MetricEvent event) {
        boolean success = ingestionService.ingestEvent(event);
        if (success) {
            return ResponseEntity.ok(Map.of("message", "Event ingested successfully", "event", event));
        } else {
            return ResponseEntity.ok(Map.of("message", "Duplicate or invalid event skipped"));
        }
    }

    @PostMapping("/batch")
    public ResponseEntity<?> ingestBatchEvents(@RequestBody List<MetricEvent> events) {
        int count = ingestionService.ingestEvents(events);
        return ResponseEntity.ok(Map.of("message", "Ingested " + count + " of " + events.size() + " events"));
    }

    @PostMapping("/upload")
    public ResponseEntity<?> uploadEventFile(@RequestParam("file") MultipartFile file, 
                                             @RequestParam(value = "experimentId", required = false) String experimentId) {
        try {
            int count = ingestionService.ingestFile(file, experimentId);
            return ResponseEntity.ok(Map.of("message", "Successfully parsed and ingested " + count + " events from file"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
