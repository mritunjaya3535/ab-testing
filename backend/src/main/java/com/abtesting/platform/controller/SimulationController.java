package com.abtesting.platform.controller;

import com.abtesting.platform.model.Experiment;
import com.abtesting.platform.service.SimulationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/simulation")
public class SimulationController {

    @Autowired
    private SimulationService simulationService;

    @PostMapping("/run-checkout")
    public ResponseEntity<?> runCheckoutSimulation() {
        try {
            Experiment exp = simulationService.runCheckoutFlowSimulation();
            return ResponseEntity.ok(Map.of(
                    "message", "Simulation completed successfully. Seeded 14 days pre-experiment and 7 days post-experiment dataset.",
                    "experiment", exp
            ));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of(
                    "error", "Failed to seed simulation data",
                    "details", e.getMessage()
            ));
        }
    }
}
