package com.pdm;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pdm.entity.RiskLevel;
import com.pdm.service.AiPredictionClient;
import com.pdm.service.PredictionService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Checks the rule-based prediction that is used when the Python model is not available.
 * The AI client is mocked to return null, like a missing model file or missing Python.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class PredictionFallbackTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper mapper;

    @Autowired
    private PredictionService predictionService;

    @MockitoBean
    private AiPredictionClient aiClient;

    private long createDeviceWithReading(double cpu, double ram, double disk, double temperature) throws Exception {
        String device = mockMvc.perform(post("/api/devices")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"deviceName\":\"LAB-LAPTOP-01\",\"deviceType\":\"LAPTOP\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long id = mapper.readTree(device).get("id").asLong();

        mockMvc.perform(post("/api/devices/{id}/readings", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"cpuUsage\":" + cpu + ",\"ramUsage\":" + ram
                                + ",\"diskUsage\":" + disk + ",\"temperature\":" + temperature + "}"))
                .andExpect(status().isCreated());
        return id;
    }

    @Test
    void highLoadFallsBackToRuleBasedCritical() throws Exception {
        when(aiClient.predict(anyDouble(), anyDouble(), anyDouble(), any())).thenReturn(null);
        long id = createDeviceWithReading(81, 84, 91, 74);

        mockMvc.perform(get("/api/predictions/{id}", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.risk").value("CRITICAL"))
                .andExpect(jsonPath("$.source").value("RULE BASED"))
                .andExpect(jsonPath("$.healthScore").value(24))
                .andExpect(jsonPath("$.confidence").value(0.8))
                .andExpect(jsonPath("$.recommendations").isArray())
                .andExpect(jsonPath("$.recommendations.length()").value(5));
    }

    @Test
    void predictionsListSkipsDevicesWithoutReadings() throws Exception {
        when(aiClient.predict(anyDouble(), anyDouble(), anyDouble(), any())).thenReturn(null);
        createDeviceWithReading(30, 40, 50, 45);

        mockMvc.perform(post("/api/devices")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"deviceName\":\"NEW-PC\",\"deviceType\":\"DESKTOP\"}"))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/predictions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].deviceName").value("LAB-LAPTOP-01"))
                .andExpect(jsonPath("$[0].source").value("RULE BASED"));
    }

    @Test
    void predictionWithoutReadingReturns404() throws Exception {
        when(aiClient.predict(anyDouble(), anyDouble(), anyDouble(), any())).thenReturn(null);
        String device = mockMvc.perform(post("/api/devices")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"deviceName\":\"NO-DATA\",\"deviceType\":\"LAPTOP\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long id = mapper.readTree(device).get("id").asLong();

        mockMvc.perform(get("/api/predictions/{id}", id))
                .andExpect(status().isNotFound());
    }

    @Test
    void ruleScoreGivesHealthyAtLowUsage() {
        Map<String, Object> result = predictionService.quickRisk(20, 30, 40, 40.0);
        assertThat(result.get("risk")).isEqualTo(RiskLevel.HEALTHY);
        assertThat((Integer) result.get("healthScore")).isGreaterThanOrEqualTo(65);
    }

    @Test
    void ruleScoreGivesWarningAtHighCpu() {
        Map<String, Object> result = predictionService.quickRisk(76, 65, 65, 65.0);
        assertThat(result.get("risk")).isEqualTo(RiskLevel.WARNING);
    }

    @Test
    void ruleScoreGivesCriticalAtVeryHighUsage() {
        Map<String, Object> result = predictionService.quickRisk(95, 93, 90, 86.0);
        assertThat(result.get("risk")).isEqualTo(RiskLevel.CRITICAL);
    }

    @Test
    void ruleScoreTreatsMissingTemperatureAsNormal() {
        Map<String, Object> result = predictionService.quickRisk(20, 30, 40, null);
        assertThat(result.get("risk")).isEqualTo(RiskLevel.HEALTHY);
    }
}
