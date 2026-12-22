package com.pdm.controller;

import com.pdm.dto.ReadingRequest;
import com.pdm.dto.ReadingView;
import com.pdm.service.MonitoringService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class MonitoringController {

    private final MonitoringService monitoringService;

    public MonitoringController(MonitoringService monitoringService) {
        this.monitoringService = monitoringService;
    }

    @PostMapping("/devices/{deviceId}/readings")
    public ResponseEntity<ReadingView> addReading(@PathVariable Long deviceId,
                                                  @Valid @RequestBody ReadingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(monitoringService.addReading(deviceId, request));
    }

    @GetMapping("/devices/{deviceId}/readings")
    public List<ReadingView> history(@PathVariable Long deviceId) {
        return monitoringService.history(deviceId);
    }

    @GetMapping("/devices/{deviceId}/readings/latest")
    public ReadingView latest(@PathVariable Long deviceId) {
        return monitoringService.latest(deviceId);
    }

    @GetMapping("/readings/latest")
    public List<ReadingView> latestReadings() {
        return monitoringService.latestReadings();
    }
}
