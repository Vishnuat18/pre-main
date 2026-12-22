package com.pdm.repository;

import com.pdm.entity.ServiceRequest;
import com.pdm.entity.ServiceStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface ServiceRequestRepository extends JpaRepository<ServiceRequest, Long> {

    List<ServiceRequest> findAllByOrderByCreatedAtDesc();

    List<ServiceRequest> findByDeviceIdOrderByCreatedAtDesc(Long deviceId);

    long countByStatusIn(Collection<ServiceStatus> statuses);

    long countByStatus(ServiceStatus status);

    void deleteByDeviceId(Long deviceId);
}
