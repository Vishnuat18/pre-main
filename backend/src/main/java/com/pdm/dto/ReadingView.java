package com.pdm.dto;

import com.pdm.entity.DeviceReading;

import java.time.LocalDateTime;

public record ReadingView(
        Long id,
        Long deviceId,
        String deviceName,
        double cpuUsage,
        double ramUsage,
        double diskUsage,
        Double temperature,
        LocalDateTime recordedAt
) {
    public static ReadingView of(DeviceReading r) {
        return new ReadingView(
                r.getId(),
                r.getDevice() == null ? null : r.getDevice().getId(),
                r.getDevice() == null ? null : r.getDevice().getDeviceName(),
                r.getCpuUsage(), r.getRamUsage(), r.getDiskUsage(),
                r.getTemperature(), r.getRecordedAt());
    }
}
