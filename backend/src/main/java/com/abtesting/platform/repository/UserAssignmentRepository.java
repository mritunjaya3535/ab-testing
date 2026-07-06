package com.abtesting.platform.repository;

import com.abtesting.platform.model.UserAssignment;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;
import java.util.Optional;

public interface UserAssignmentRepository extends MongoRepository<UserAssignment, String> {
    List<UserAssignment> findByExperimentId(String experimentId);
    long countByExperimentIdAndVariant(String experimentId, String variant);
    Optional<UserAssignment> findByUserIdAndExperimentId(String userId, String experimentId);
    boolean existsByUserIdAndExperimentId(String userId, String experimentId);
}
