package com.pdm.dto;

import java.util.List;

public record DashboardStats(
        long totalDevices,
        long activeDevices,
        long inactiveDevices,
        long underMaintenance,
        long openRequests,
        long inProgressRequests,
        long resolvedRequests,
        long healthyDevices,
        long warningDevices,
        long criticalDevices,
        double averageCpu,
        double averageRam,
        double averageDisk,
        List<DeviceHealth> devices,
        List<ServiceView> recentRequests
) {
    public record DeviceHealth(
            Long id,
            String deviceName,
            String deviceType,
            String status,
            double cpuUsage,
            double ramUsage,
            double diskUsage,
            Double temperature,
            String risk,
            int healthScore
    ) {
    }
}
