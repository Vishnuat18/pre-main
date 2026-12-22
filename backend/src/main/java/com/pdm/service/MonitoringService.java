package com.pdm.service;

import com.pdm.dto.ReadingRequest;
import com.pdm.dto.ReadingView;
import com.pdm.entity.Device;
import com.pdm.entity.DeviceReading;
import com.pdm.exception.ResourceNotFoundException;
import com.pdm.repository.DeviceReadingRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class MonitoringService {

    private final DeviceReadingRepository readingRepository;
    private final DeviceService deviceService;

    public MonitoringService(DeviceReadingRepository readingRepository, DeviceService deviceService) {
        this.readingRepository = readingRepository;
        this.deviceService = deviceService;
    }

    public ReadingView addReading(Long deviceId, ReadingRequest request) {
        Device device = deviceService.getEntity(deviceId);
        DeviceReading reading = new DeviceReading();
        reading.setDevice(device);
        reading.setCpuUsage(request.cpuUsage());
        reading.setRamUsage(request.ramUsage());
        reading.setDiskUsage(request.diskUsage());
        reading.setTemperature(request.temperature());
        return ReadingView.of(readingRepository.save(reading));
    }

    @Transactional(readOnly = true)
    public ReadingView latest(Long deviceId) {
        deviceService.getEntity(deviceId);
        return readingRepository.findFirstByDeviceIdOrderByRecordedAtDescIdDesc(deviceId)
                .map(ReadingView::of)
                .orElseThrow(() -> new ResourceNotFoundException("No reading exists for device " + deviceId));
    }

    @Transactional(readOnly = true)
    public List<ReadingView> history(Long deviceId) {
        deviceService.getEntity(deviceId);
        return readingRepository.findTop20ByDeviceIdOrderByRecordedAtDescIdDesc(deviceId).stream()
                .map(ReadingView::of)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ReadingView> latestReadings() {
        return readingRepository.findTop50ByOrderByRecordedAtDescIdDesc().stream()
                .map(ReadingView::of)
                .toList();
    }
}
