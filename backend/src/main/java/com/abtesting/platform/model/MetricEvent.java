package com.abtesting.platform.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "metric_events")
@CompoundIndexes({
    @CompoundIndex(name = "exp_metric_idx", def = "{'experimentId': 1, 'metricName': 1, 'isPreExperiment': 1}"),
    @CompoundIndex(name = "dedup_idx", def = "{'userId': 1, 'experimentId': 1, 'metricName': 1, 'timestamp': 1}", unique = false)
})
public class MetricEvent {
    @Id
    private String id;
    private String userId;
    private String experimentId;
    private String variant; // CONTROL, TREATMENT, NONE
    private String metricName;
    private double value;
    private LocalDateTime timestamp;
    private boolean isPreExperiment = false;

    public MetricEvent() {}

    public MetricEvent(String id, String userId, String experimentId, String variant, String metricName, double value, LocalDateTime timestamp, boolean isPreExperiment) {
        this.id = id;
        this.userId = userId;
        this.experimentId = experimentId;
        this.variant = variant;
        this.metricName = metricName;
        this.value = value;
        this.timestamp = timestamp;
        this.isPreExperiment = isPreExperiment;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public String getExperimentId() {
        return experimentId;
    }

    public void setExperimentId(String experimentId) {
        this.experimentId = experimentId;
    }

    public String getVariant() {
        return variant;
    }

    public void setVariant(String variant) {
        this.variant = variant;
    }

    public String getMetricName() {
        return metricName;
    }

    public void setMetricName(String metricName) {
        this.metricName = metricName;
    }

    public double getValue() {
        return value;
    }

    public void setValue(double value) {
        this.value = value;
    }

    public LocalDateTime getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(LocalDateTime timestamp) {
        this.timestamp = timestamp;
    }

    public boolean isPreExperiment() {
        return isPreExperiment;
    }

    public void setPreExperiment(boolean preExperiment) {
        isPreExperiment = preExperiment;
    }
}
