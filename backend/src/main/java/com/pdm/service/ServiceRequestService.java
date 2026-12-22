package com.pdm.service;

import com.pdm.dto.ServiceRequestDto;
import com.pdm.dto.ServiceView;
import com.pdm.entity.Device;
import com.pdm.entity.Priority;
import com.pdm.entity.ServiceRequest;
import com.pdm.entity.ServiceStatus;
import com.pdm.exception.ResourceNotFoundException;
import com.pdm.repository.ServiceRequestRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@Transactional
public class ServiceRequestService {

    private final ServiceRequestRepository repository;
    private final DeviceService deviceService;

    public ServiceRequestService(ServiceRequestRepository repository, DeviceService deviceService) {
        this.repository = repository;
        this.deviceService = deviceService;
    }

    @Transactional(readOnly = true)
    public List<ServiceView> findAll() {
        return repository.findAllByOrderByCreatedAtDesc().stream().map(ServiceView::of).toList();
    }

    @Transactional(readOnly = true)
    public List<ServiceView> findByDevice(Long deviceId) {
        deviceService.getEntity(deviceId);
        return repository.findByDeviceIdOrderByCreatedAtDesc(deviceId).stream().map(ServiceView::of).toList();
    }

    @Transactional(readOnly = true)
    public ServiceView findById(Long id) {
        return ServiceView.of(getEntity(id));
    }

    public ServiceView create(Long deviceId, ServiceRequestDto dto) {
        Device device = deviceService.getEntity(deviceId);
        ServiceRequest request = new ServiceRequest();
        request.setDevice(device);
        request.setIssueTitle(dto.issueTitle().trim());
        request.setIssueDescription(dto.issueDescription());
        request.setPriority(parsePriority(dto.priority()));
        request.setStatus(parseStatus(dto.status()));
        request.setReportedBy(dto.reportedBy());
        request.setAssignedTo(dto.assignedTo());
        request.setResolutionNote(dto.resolutionNote());
        if (request.getStatus() == ServiceStatus.RESOLVED) {
            request.setResolvedAt(LocalDateTime.now());
        }
        return ServiceView.of(repository.save(request));
    }

    public ServiceView update(Long id, ServiceRequestDto dto) {
        ServiceRequest request = getEntity(id);
        request.setIssueTitle(dto.issueTitle().trim());
        request.setIssueDescription(dto.issueDescription());
        request.setPriority(parsePriority(dto.priority()));
        request.setAssignedTo(dto.assignedTo());
        request.setResolutionNote(dto.resolutionNote());
        if (dto.status() != null && !dto.status().isBlank()) {
            changeStatus(request, parseStatus(dto.status()));
        }
        // Flush now so the @PreUpdate timestamp is visible in the response.
        return ServiceView.of(repository.saveAndFlush(request));
    }

    public ServiceView changeStatus(Long id, String status) {
        ServiceRequest request = getEntity(id);
        changeStatus(request, parseStatus(status));
        return ServiceView.of(repository.saveAndFlush(request));
    }

    public void delete(Long id) {
        repository.delete(getEntity(id));
    }

    @Transactional(readOnly = true)
    public ServiceRequest getEntity(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Service request " + id + " was not found"));
    }

    private void changeStatus(ServiceRequest request, ServiceStatus status) {
        request.setStatus(status);
        if (status == ServiceStatus.RESOLVED || status == ServiceStatus.CLOSED) {
            if (request.getResolvedAt() == null) {
                request.setResolvedAt(LocalDateTime.now());
            }
        } else {
            request.setResolvedAt(null);
        }
    }

    private Priority parsePriority(String value) {
        if (value == null || value.isBlank()) {
            return Priority.MEDIUM;
        }
        try {
            return Priority.valueOf(value.toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Priority must be LOW, MEDIUM, HIGH or URGENT");
        }
    }

    private ServiceStatus parseStatus(String value) {
        if (value == null || value.isBlank()) {
            return ServiceStatus.OPEN;
        }
        try {
            return ServiceStatus.valueOf(value.toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Status must be OPEN, IN_PROGRESS, RESOLVED or CLOSED");
        }
    }
}
