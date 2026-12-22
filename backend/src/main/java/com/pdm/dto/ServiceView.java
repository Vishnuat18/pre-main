package com.pdm.dto;

import com.pdm.entity.ServiceRequest;

import java.time.LocalDateTime;

public record ServiceView(
        Long id,
        Long deviceId,
        String deviceName,
        String issueTitle,
        String issueDescription,
        String priority,
        String status,
        String reportedBy,
        String assignedTo,
        String resolutionNote,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        LocalDateTime resolvedAt
) {
    public static ServiceView of(ServiceRequest s) {
        return new ServiceView(
                s.getId(),
                s.getDevice() == null ? null : s.getDevice().getId(),
                s.getDevice() == null ? null : s.getDevice().getDeviceName(),
                s.getIssueTitle(), s.getIssueDescription(),
                s.getPriority() == null ? null : s.getPriority().name(),
                s.getStatus() == null ? null : s.getStatus().name(),
                s.getReportedBy(), s.getAssignedTo(), s.getResolutionNote(),
                s.getCreatedAt(), s.getUpdatedAt(), s.getResolvedAt());
    }
}
