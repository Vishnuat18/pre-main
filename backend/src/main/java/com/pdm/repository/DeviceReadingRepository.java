package com.pdm.repository;

import com.pdm.entity.DeviceReading;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DeviceReadingRepository extends JpaRepository<DeviceReading, Long> {

    Optional<DeviceReading> findFirstByDeviceIdOrderByRecordedAtDescIdDesc(Long deviceId);

    List<DeviceReading> findTop20ByDeviceIdOrderByRecordedAtDescIdDesc(Long deviceId);

    List<DeviceReading> findTop50ByOrderByRecordedAtDescIdDesc();

    long countByDeviceId(Long deviceId);

    void deleteByDeviceId(Long deviceId);
}
