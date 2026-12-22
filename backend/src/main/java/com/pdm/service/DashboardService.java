package com.pdm.service;

import com.pdm.dto.DashboardStats;
import com.pdm.dto.ServiceView;
import com.pdm.entity.DeviceStatus;
import com.pdm.entity.ServiceStatus;
import com.pdm.repository.DeviceRepository;
import com.pdm.repository.ServiceRequestRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class DashboardService {

    private final DeviceRepository deviceRepository;
    private final ServiceRequestRepository serviceRepository;
    private final DeviceService deviceService;

    public DashboardService(DeviceRepository deviceRepository,
                            ServiceRequestRepository serviceRepository,
                            DeviceService deviceService) {
        this.deviceRepository = deviceRepository;
        this.serviceRepository = serviceRepository;
        this.deviceService = deviceService;
    }

    public DashboardStats getStats() {
        var devices = deviceService.findAll();

        // The dashboard uses the fast rule score. The prediction page calls the Python model.
        long healthy = devices.stream().filter(d -> d.risk() != null && d.risk().name().equals("HEALTHY")).count();
        long warning = devices.stream().filter(d -> d.risk() != null && d.risk().name().equals("WARNING")).count();
        long critical = devices.stream().filter(d -> d.risk() != null && d.risk().name().equals("CRITICAL")).count();

        double avgCpu = devices.stream().filter(d -> d.cpuUsage() != null)
                .mapToDouble(d -> d.cpuUsage()).average().orElse(0);
        double avgRam = devices.stream().filter(d -> d.ramUsage() != null)
                .mapToDouble(d -> d.ramUsage()).average().orElse(0);
        double avgDisk = devices.stream().filter(d -> d.diskUsage() != null)
                .mapToDouble(d -> d.diskUsage()).average().orElse(0);

        List<DashboardStats.DeviceHealth> health = devices.stream()
                .map(d -> new DashboardStats.DeviceHealth(
                        d.id(), d.deviceName(), d.deviceType(), d.status(),
                        d.cpuUsage() == null ? 0 : d.cpuUsage(),
                        d.ramUsage() == null ? 0 : d.ramUsage(),
                        d.diskUsage() == null ? 0 : d.diskUsage(),
                        d.temperature(),
                        d.risk() == null ? "NO DATA" : d.risk().name(),
                        d.healthScore() == null ? 0 : d.healthScore()))
                .toList();

        List<ServiceView> recent = serviceRepository.findAllByOrderByCreatedAtDesc().stream()
                .limit(5)
                .map(ServiceView::of)
                .toList();

        return new DashboardStats(
                devices.size(),
                deviceRepository.countByStatus(DeviceStatus.ACTIVE),
                deviceRepository.countByStatus(DeviceStatus.INACTIVE),
                deviceRepository.countByStatus(DeviceStatus.UNDER_MAINTENANCE),
                serviceRepository.countByStatus(ServiceStatus.OPEN),
                serviceRepository.countByStatus(ServiceStatus.IN_PROGRESS),
                serviceRepository.countByStatus(ServiceStatus.RESOLVED)
                        + serviceRepository.countByStatus(ServiceStatus.CLOSED),
                healthy, warning, critical,
                round(avgCpu), round(avgRam), round(avgDisk),
                health, recent);
    }

    private double round(double value) {
        return Math.round(value * 10.0) / 10.0;
    }

    @SuppressWarnings("unused")
    private Map<String, Object> empty() {
        return Map.of();
    }
}
