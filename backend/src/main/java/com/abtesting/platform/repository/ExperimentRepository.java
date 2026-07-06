package com.abtesting.platform.repository;

import com.abtesting.platform.model.Experiment;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface ExperimentRepository extends MongoRepository<Experiment, String> {
    List<Experiment> findByStatus(String status);
}
