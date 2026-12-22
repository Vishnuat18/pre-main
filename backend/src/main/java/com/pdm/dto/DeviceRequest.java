package com.pdm.dto;

import com.pdm.entity.DeviceStatus;
import com.pdm.entity.DeviceType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record DeviceRequest(
        @NotBlank(message = "Device name is required")
        @Size(max = 100, message = "Device name must be 100 characters or less")
        String deviceName,

        @Size(max = 100)
        String hostname,

        @Pattern(regexp = "(LAPTOP|DESKTOP)?", message = "Device type must be LAPTOP or DESKTOP")
        String deviceType,

        @Size(max = 100)
        String manufacturer,

        @Size(max = 100)
        String model,

        @Size(max = 100)
        String serialNumber,

        @Size(max = 100)
        String location,

        @Size(max = 100)
        String ownerName,

        @Size(max = 100)
        String osVersion,

        @Pattern(regexp = "(ACTIVE|INACTIVE|UNDER_MAINTENANCE)?", message = "Invalid device status")
        String status
) {
    public DeviceType deviceTypeOrDefault() {
        return deviceType == null || deviceType.isBlank() ? DeviceType.LAPTOP : DeviceType.valueOf(deviceType);
    }

    public DeviceStatus statusOrDefault() {
        return status == null || status.isBlank() ? DeviceStatus.ACTIVE : DeviceStatus.valueOf(status);
    }
}
