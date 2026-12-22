package com.pdm.service;

import com.pdm.dto.PredictionResponse;
import com.pdm.entity.Device;
import com.pdm.entity.DeviceReading;
import com.pdm.entity.RiskLevel;
import com.pdm.exception.ResourceNotFoundException;
import com.pdm.repository.DeviceReadingRepository;
import com.pdm.repository.DeviceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class PredictionService {

    private final DeviceRepository deviceRepository;
    private final DeviceReadingRepository readingRepository;
    private final AiPredictionClient aiClient;

    public PredictionService(DeviceRepository deviceRepository,
                             DeviceReadingRepository readingRepository,
                             AiPredictionClient aiClient) {
        this.deviceRepository = deviceRepository;
        this.readingRepository = readingRepository;
        this.aiClient = aiClient;
    }

    public PredictionResponse predictForDevice(Long deviceId) {
        Device device = deviceRepository.findById(deviceId)
                .orElseThrow(() -> new ResourceNotFoundException("Device " + deviceId + " was not found"));
        DeviceReading reading = readingRepository
                .findFirstByDeviceIdOrderByRecordedAtDescIdDesc(deviceId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No health reading exists for device " + deviceId + ". Send a reading first."));

        AiPredictionClient.AiResult ai = aiClient.predict(
                reading.getCpuUsage(), reading.getRamUsage(), reading.getDiskUsage(), reading.getTemperature());

        RiskLevel risk;
        int healthScore;
        double confidence;
        String message;
        String source;

        if (ai != null) {
            risk = ai.risk();
            healthScore = (int) Math.round(ai.healthScore());
            confidence = ai.confidence();
            message = ai.message();
            source = "AI MODEL";
        } else {
            Map<String, Object> quick = quickRisk(reading.getCpuUsage(), reading.getRamUsage(),
                    reading.getDiskUsage(), reading.getTemperature());
            risk = (RiskLevel) quick.get("risk");
            healthScore = (Integer) quick.get("healthScore");
            confidence = 0.80;
            message = "Prediction from the built-in rules. The Python model was not reachable.";
            source = "RULE BASED";
        }

        return new PredictionResponse(device.getId(), device.getDeviceName(), risk, healthScore, confidence,
                message, recommendations(reading, risk),
                reading.getCpuUsage(), reading.getRamUsage(), reading.getDiskUsage(), reading.getTemperature(),
                source, LocalDateTime.now());
    }

    @Transactional(readOnly = true)
    public List<PredictionResponse> predictAll() {
        List<PredictionResponse> results = new ArrayList<>();
        for (Device device : deviceRepository.findAll()) {
            if (readingRepository.findFirstByDeviceIdOrderByRecordedAtDescIdDesc(device.getId()).isPresent()) {
                results.add(predictForDevice(device.getId()));
            }
        }
        return results;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> quickRisk(double cpu, double ram, double disk, Double temperature) {
        double temp = temperature == null ? 45.0 : temperature;

        double cpuScore = clamp((cpu - 40) / 55);
        double ramScore = clamp((ram - 40) / 55);
        double diskScore = clamp((disk - 55) / 45);
        double tempScore = clamp((temp - 50) / 35);

        double load = 0.30 * cpuScore + 0.30 * ramScore + 0.20 * diskScore + 0.20 * tempScore;
        int healthScore = (int) Math.round(Math.max(0, 100 - load * 100));

        RiskLevel risk;
        if (cpu >= 90 || ram >= 92 || temp >= 85 || healthScore < 40) {
            risk = RiskLevel.CRITICAL;
        } else if (cpu >= 75 || ram >= 78 || disk >= 88 || temp >= 72 || healthScore < 65) {
            risk = RiskLevel.WARNING;
        } else {
            risk = RiskLevel.HEALTHY;
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("risk", risk);
        result.put("healthScore", healthScore);
        return result;
    }

    private List<String> recommendations(DeviceReading r, RiskLevel risk) {
        List<String> tips = new ArrayList<>();
        if (r.getCpuUsage() >= 75) {
            tips.add("Find and stop the processes that use a lot of CPU.");
        }
        if (r.getRamUsage() >= 78) {
            tips.add("Close programs you do not use, or add more RAM.");
        }
        if (r.getDiskUsage() >= 85) {
            tips.add("Free disk space: remove old files and unused programs.");
        }
        if (r.getTemperature() != null && r.getTemperature() >= 72) {
            tips.add("Clean the fan and the air vents. Use the device on a hard surface.");
        }
        if (risk == RiskLevel.CRITICAL) {
            tips.add("Create a maintenance request now and check the device before the next work day.");
        }
        if (tips.isEmpty()) {
            tips.add("Keep the current usage. Run the monitor again later.");
        }
        return tips;
    }

    private double clamp(double value) {
        return Math.max(0, Math.min(1, value));
    }
}
