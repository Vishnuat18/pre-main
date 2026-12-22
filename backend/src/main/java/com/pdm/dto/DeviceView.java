package com.pdm.dto;

import com.pdm.entity.Device;
import com.pdm.entity.RiskLevel;

import java.time.LocalDateTime;

public record DeviceView(
        Long id,
        String deviceName,
        String hostname,
        String deviceType,
        String manufacturer,
        String model,
        String serialNumber,
        String location,
        String ownerName,
        String osVersion,
        String status,
        LocalDateTime registeredAt,
        LocalDateTime updatedAt,
        Double cpuUsage,
        Double ramUsage,
        Double diskUsage,
        Double temperature,
        LocalDateTime lastReadingAt,
        RiskLevel risk,
        Integer healthScore
) {
    public static DeviceView of(Device d) {
        return new DeviceView(
                d.getId(), d.getDeviceName(), d.getHostname(),
                d.getDeviceType() == null ? null : d.getDeviceType().name(),
                d.getManufacturer(), d.getModel(), d.getSerialNumber(),
                d.getLocation(), d.getOwnerName(), d.getOsVersion(),
                d.getStatus() == null ? null : d.getStatus().name(),
                d.getRegisteredAt(), d.getUpdatedAt(),
                null, null, null, null, null, null, null);
    }
}
