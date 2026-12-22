package com.pdm.repository;

import com.pdm.entity.Device;
import com.pdm.entity.DeviceStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DeviceRepository extends JpaRepository<Device, Long> {

    List<Device> findAllByOrderByRegisteredAtDesc();

    long countByStatus(DeviceStatus status);

    boolean existsBySerialNumberIgnoreCase(String serialNumber);
}
