package com.pdm.service;

import com.pdm.dto.DeviceRequest;
import com.pdm.dto.DeviceView;
import com.pdm.entity.Device;
import com.pdm.entity.DeviceReading;
import com.pdm.exception.ResourceNotFoundException;
import com.pdm.repository.DeviceReadingRepository;
import com.pdm.repository.DeviceRepository;
import com.pdm.repository.ServiceRequestRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
@Transactional
public class DeviceService {

    private final DeviceRepository deviceRepository;
    private final DeviceReadingRepository readingRepository;
    private final ServiceRequestRepository serviceRequestRepository;
    private final PredictionService predictionService;

    public DeviceService(DeviceRepository deviceRepository,
                         DeviceReadingRepository readingRepository,
                         ServiceRequestRepository serviceRequestRepository,
                         PredictionService predictionService) {
        this.deviceRepository = deviceRepository;
        this.readingRepository = readingRepository;
        this.serviceRequestRepository = serviceRequestRepository;
        this.predictionService = predictionService;
    }

    @Transactional(readOnly = true)
    public List<DeviceView> findAll() {
        return deviceRepository.findAllByOrderByRegisteredAtDesc().stream()
                .map(this::toView)
                .toList();
    }

    @Transactional(readOnly = true)
    public DeviceView findById(Long id) {
        return toView(getEntity(id));
    }

    public DeviceView create(DeviceRequest request) {
        Device device = new Device();
        apply(device, request);
        return toView(deviceRepository.save(device));
    }

    public DeviceView update(Long id, DeviceRequest request) {
        Device device = getEntity(id);
        apply(device, request);
        // Flush now so the @PreUpdate timestamp is visible in the response.
        return toView(deviceRepository.saveAndFlush(device));
    }

    public void delete(Long id) {
        Device device = getEntity(id);
        readingRepository.deleteByDeviceId(id);
        serviceRequestRepository.deleteByDeviceId(id);
        deviceRepository.delete(device);
    }

    @Transactional(readOnly = true)
    public Device getEntity(Long id) {
        return deviceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Device " + id + " was not found"));
    }

    private DeviceView toView(Device device) {
        DeviceView base = DeviceView.of(device);
        Optional<DeviceReading> latest = readingRepository.findFirstByDeviceIdOrderByRecordedAtDescIdDesc(device.getId());
        if (latest.isEmpty()) {
            return base;
        }
        DeviceReading r = latest.get();
        Map<String, Object> risk = predictionService.quickRisk(r.getCpuUsage(), r.getRamUsage(), r.getDiskUsage(), r.getTemperature());
        return new DeviceView(base.id(), base.deviceName(), base.hostname(), base.deviceType(),
                base.manufacturer(), base.model(), base.serialNumber(), base.location(), base.ownerName(),
                base.osVersion(), base.status(), base.registeredAt(), base.updatedAt(),
                r.getCpuUsage(), r.getRamUsage(), r.getDiskUsage(), r.getTemperature(), r.getRecordedAt(),
                (com.pdm.entity.RiskLevel) risk.get("risk"), (Integer) risk.get("healthScore"));
    }

    private void apply(Device device, DeviceRequest request) {
        String serial = request.serialNumber() == null || request.serialNumber().isBlank()
                ? null
                : request.serialNumber().trim();

        if (serial != null) {
            boolean taken = deviceRepository.findAll().stream()
                    .anyMatch(d -> !java.util.Objects.equals(d.getId(), device.getId())
                            && d.getSerialNumber() != null
                            && d.getSerialNumber().equalsIgnoreCase(serial));
            if (taken) {
                throw new IllegalArgumentException("Serial number " + serial + " is already registered");
            }
        }

        device.setDeviceName(request.deviceName().trim());
        device.setHostname(trim(request.hostname()));
        device.setDeviceType(request.deviceTypeOrDefault());
        device.setManufacturer(trim(request.manufacturer()));
        device.setModel(trim(request.model()));
        device.setSerialNumber(serial);
        device.setLocation(trim(request.location()));
        device.setOwnerName(trim(request.ownerName()));
        device.setOsVersion(trim(request.osVersion()));
        device.setStatus(request.statusOrDefault());
    }

    private String trim(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
