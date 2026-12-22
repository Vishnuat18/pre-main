package com.pdm.dto;

import com.pdm.entity.RiskLevel;

import java.time.LocalDateTime;
import java.util.List;

public record PredictionResponse(
        Long deviceId,
        String deviceName,
        RiskLevel risk,
        int healthScore,
        double confidence,
        String message,
        List<String> recommendations,
        double cpuUsage,
        double ramUsage,
        double diskUsage,
        Double temperature,
        String source,
        LocalDateTime predictedAt
) {
}
