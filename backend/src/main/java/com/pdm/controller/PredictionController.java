package com.pdm.controller;

import com.pdm.dto.PredictionResponse;
import com.pdm.service.PredictionService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/predictions")
public class PredictionController {

    private final PredictionService predictionService;

    public PredictionController(PredictionService predictionService) {
        this.predictionService = predictionService;
    }

    @GetMapping
    public List<PredictionResponse> predictAll() {
        return predictionService.predictAll();
    }

    @GetMapping("/{deviceId}")
    public PredictionResponse predictOne(@PathVariable Long deviceId) {
        return predictionService.predictForDevice(deviceId);
    }
}
