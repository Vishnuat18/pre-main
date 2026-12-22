package com.pdm.controller;

import com.pdm.dto.DashboardStats;
import com.pdm.service.DashboardService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/dashboard/stats")
    public DashboardStats stats() {
        return dashboardService.getStats();
    }

    @GetMapping("/status")
    public Map<String, String> status() {
        return Map.of("service", "Predictive Maintenance API", "status", "UP");
    }
}
