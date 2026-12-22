package com.pdm;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ReadingApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper mapper;

    private long createDevice(String name) throws Exception {
        String response = mockMvc.perform(post("/api/devices")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"deviceName\":\"" + name + "\",\"deviceType\":\"LAPTOP\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return mapper.readTree(response).get("id").asLong();
    }

    private void addReading(long deviceId, double cpu, double ram, double disk) throws Exception {
        mockMvc.perform(post("/api/devices/{id}/readings", deviceId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"cpuUsage\":" + cpu + ",\"ramUsage\":" + ram
                                + ",\"diskUsage\":" + disk + ",\"temperature\":60}"))
                .andExpect(status().isCreated());
    }

    @Test
    void addReadingAndReadLatestAndHistory() throws Exception {
        long id = createDevice("LAB-LAPTOP-01");

        mockMvc.perform(post("/api/devices/{id}/readings", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"cpuUsage": 42.5, "ramUsage": 55, "diskUsage": 61.2, "temperature": 58}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.cpuUsage").value(42.5))
                .andExpect(jsonPath("$.ramUsage").value(55.0))
                .andExpect(jsonPath("$.deviceId").value(id))
                .andExpect(jsonPath("$.recordedAt").isNotEmpty());

        mockMvc.perform(get("/api/devices/{id}/readings/latest", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cpuUsage").value(42.5));

        mockMvc.perform(get("/api/devices/{id}/readings", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void deviceListShowsLatestRiskAfterReading() throws Exception {
        long id = createDevice("LAB-LAPTOP-02");
        addReading(id, 95, 90, 90);

        mockMvc.perform(get("/api/devices"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].risk").value("CRITICAL"))
                .andExpect(jsonPath("$[0].healthScore").isNumber())
                .andExpect(jsonPath("$[0].lastReadingAt").isNotEmpty());
    }

    @Test
    void readingsAreOrderedNewestFirst() throws Exception {
        long id = createDevice("LAB-LAPTOP-03");
        addReading(id, 10, 20, 30);
        Thread.sleep(5);
        addReading(id, 80, 70, 60);

        mockMvc.perform(get("/api/devices/{id}/readings", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].cpuUsage").value(80.0))
                .andExpect(jsonPath("$[1].cpuUsage").value(10.0));
    }

    @Test
    void usageAbove100IsRejected() throws Exception {
        long id = createDevice("LAB-LAPTOP-04");

        mockMvc.perform(post("/api/devices/{id}/readings", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"cpuUsage\":120,\"ramUsage\":50,\"diskUsage\":50}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void readingForUnknownDeviceReturns404() throws Exception {
        mockMvc.perform(post("/api/devices/{id}/readings", 9999)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"cpuUsage\":10,\"ramUsage\":10,\"diskUsage\":10}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void latestWithoutReadingsReturns404() throws Exception {
        long id = createDevice("LAB-LAPTOP-05");

        mockMvc.perform(get("/api/devices/{id}/readings/latest", id))
                .andExpect(status().isNotFound());
    }
}
