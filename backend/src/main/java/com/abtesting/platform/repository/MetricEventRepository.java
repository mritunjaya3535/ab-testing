package com.abtesting.platform.repository;

import com.abtesting.platform.model.MetricEvent;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface MetricEventRepository extends MongoRepository<MetricEvent, String> {
    List<MetricEvent> findByExperimentIdAndMetricName(String experimentId, String metricName);
    List<MetricEvent> findByExperimentIdAndMetricNameAndIsPreExperiment(String experimentId, String metricName, boolean isPreExperiment);
    List<MetricEvent> findByExperimentId(String experimentId);
    long countByExperimentIdAndVariant(String experimentId, String variant);
    
    // Custom query to find duplicate events for deduplication
    boolean existsByUserIdAndExperimentIdAndMetricNameAndTimestamp(String userId, String experimentId, String metricName, java.time.LocalDateTime timestamp);
}
