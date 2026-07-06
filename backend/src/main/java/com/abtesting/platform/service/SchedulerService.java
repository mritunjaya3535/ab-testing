package com.abtesting.platform.service;

import com.abtesting.platform.model.Experiment;
import com.abtesting.platform.repository.ExperimentRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class SchedulerService {

    private static final Logger log = LoggerFactory.getLogger(SchedulerService.class);

    @Autowired
    private ExperimentRepository experimentRepository;

    @Autowired
    private ReportService reportService;

    /**
     * Periodically updates calculations and checks for guardrail breaches on active tests.
     * Scheduled to run every 60 seconds.
     */
    @Scheduled(fixedRate = 60000)
    public void monitorActiveExperiments() {
        List<Experiment> runningExperiments = experimentRepository.findByStatus("RUNNING");
        if (runningExperiments.isEmpty()) return;

        log.debug("[Scheduler] Triggering periodic check on {} active experiments...", runningExperiments.size());
        
        for (Experiment exp : runningExperiments) {
            try {
                reportService.calculateExperimentResults(exp.getId());
            } catch (Exception e) {
                log.error("Failed to run scheduled results update for experiment: {}", exp.getId(), e);
            }
        }
    }
}
