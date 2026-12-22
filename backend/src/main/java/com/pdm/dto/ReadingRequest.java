package com.pdm.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

public record ReadingRequest(
        @NotNull(message = "CPU usage is required")
        @DecimalMin(value = "0.0", message = "CPU usage must be 0 or more")
        @DecimalMax(value = "100.0", message = "CPU usage must be 100 or less")
        Double cpuUsage,

        @NotNull(message = "RAM usage is required")
        @DecimalMin(value = "0.0", message = "RAM usage must be 0 or more")
        @DecimalMax(value = "100.0", message = "RAM usage must be 100 or less")
        Double ramUsage,

        @NotNull(message = "Disk usage is required")
        @DecimalMin(value = "0.0", message = "Disk usage must be 0 or more")
        @DecimalMax(value = "100.0", message = "Disk usage must be 100 or less")
        Double diskUsage,

        @DecimalMin(value = "0.0", message = "Temperature must be 0 or more")
        @DecimalMax(value = "120.0", message = "Temperature must be 120 or less")
        Double temperature
) {
}
