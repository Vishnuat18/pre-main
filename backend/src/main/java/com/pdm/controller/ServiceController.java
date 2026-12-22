package com.pdm.controller;

import com.pdm.dto.ServiceRequestDto;
import com.pdm.dto.ServiceView;
import com.pdm.service.ServiceRequestService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ServiceController {

    private final ServiceRequestService service;

    public ServiceController(ServiceRequestService service) {
        this.service = service;
    }

    @GetMapping("/services")
    public List<ServiceView> findAll() {
        return service.findAll();
    }

    @GetMapping("/services/{id}")
    public ServiceView findById(@PathVariable Long id) {
        return service.findById(id);
    }

    @GetMapping("/devices/{deviceId}/services")
    public List<ServiceView> findByDevice(@PathVariable Long deviceId) {
        return service.findByDevice(deviceId);
    }

    @PostMapping("/devices/{deviceId}/services")
    public ResponseEntity<ServiceView> create(@PathVariable Long deviceId,
                                              @Valid @RequestBody ServiceRequestDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(deviceId, dto));
    }

    @PutMapping("/services/{id}")
    public ServiceView update(@PathVariable Long id, @Valid @RequestBody ServiceRequestDto dto) {
        return service.update(id, dto);
    }

    @PatchMapping("/services/{id}/status")
    public ServiceView changeStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        String status = body.get("status");
        if (status == null || status.isBlank()) {
            throw new IllegalArgumentException("Status is required. Use OPEN, IN_PROGRESS, RESOLVED or CLOSED.");
        }
        return service.changeStatus(id, status);
    }

    @DeleteMapping("/services/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
