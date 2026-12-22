package com.pdm.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ServiceRequestDto(
        @NotBlank(message = "Issue title is required")
        @Size(max = 150, message = "Issue title must be 150 characters or less")
        String issueTitle,

        @Size(max = 1000, message = "Issue description must be 1000 characters or less")
        String issueDescription,

        @Pattern(regexp = "(LOW|MEDIUM|HIGH|URGENT)?", message = "Priority must be LOW, MEDIUM, HIGH or URGENT")
        String priority,

        @Pattern(regexp = "(OPEN|IN_PROGRESS|RESOLVED|CLOSED)?", message = "Invalid service status")
        String status,

        @Size(max = 100)
        String reportedBy,

        @Size(max = 100)
        String assignedTo,

        @Size(max = 500)
        String resolutionNote
) {
}
