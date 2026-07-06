package com.abtesting.platform.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "user_assignments")
@CompoundIndex(name = "usr_exp_assign_idx", def = "{'userId': 1, 'experimentId': 1}", unique = false)
public class UserAssignment {
    @Id
    private String id;
    private String userId;
    private String experimentId;
    private String variant; // CONTROL, TREATMENT
    private LocalDateTime timestamp;

    public UserAssignment() {}

    public UserAssignment(String id, String userId, String experimentId, String variant, LocalDateTime timestamp) {
        this.id = id;
        this.userId = userId;
        this.experimentId = experimentId;
        this.variant = variant;
        this.timestamp = timestamp;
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

    public LocalDateTime getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(LocalDateTime timestamp) {
        this.timestamp = timestamp;
    }
}
