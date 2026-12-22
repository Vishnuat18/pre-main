package com.pdm;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.hamcrest.Matchers.hasKey;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class DeviceApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper mapper;

    private String deviceBody(String name, String serial) {
        return """
                {
                  "deviceName": "%s",
                  "hostname": "lab-lt-01",
                  "deviceType": "LAPTOP",
                  "manufacturer": "Dell",
                  "model": "Latitude 5440",
                  "serialNumber": "%s",
                  "location": "Lab A",
                  "ownerName": "Nimal Perera",
                  "osVersion": "Windows 11 Pro",
                  "status": "ACTIVE"
                }
                """.formatted(name, serial);
    }

    private long createDevice(String name, String serial) throws Exception {
        String response = mockMvc.perform(post("/api/devices")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(deviceBody(name, serial)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        JsonNode node = mapper.readTree(response);
        return node.get("id").asLong();
    }

    @Test
    void createAndReadDevice() throws Exception {
        long id = createDevice("LAB-LAPTOP-01", "DL-1001");

        mockMvc.perform(get("/api/devices"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].deviceName").value("LAB-LAPTOP-01"))
                .andExpect(jsonPath("$[0].deviceType").value("LAPTOP"))
                .andExpect(jsonPath("$[0].status").value("ACTIVE"));

        mockMvc.perform(get("/api/devices/{id}", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.serialNumber").value("DL-1001"))
                .andExpect(jsonPath("$.risk").value(nullValue()));
    }

    @Test
    void updateDeviceChangesFieldsAndTimestamp() throws Exception {
        long id = createDevice("LAB-LAPTOP-01", "DL-1001");
        Thread.sleep(10);

        mockMvc.perform(put("/api/devices/{id}", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "deviceName": "LAB-LAPTOP-01B",
                                  "deviceType": "DESKTOP",
                                  "serialNumber": "DL-1001",
                                  "status": "UNDER_MAINTENANCE"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deviceName").value("LAB-LAPTOP-01B"))
                .andExpect(jsonPath("$.deviceType").value("DESKTOP"))
                .andExpect(jsonPath("$.status").value("UNDER_MAINTENANCE"))
                .andExpect(jsonPath("$.updatedAt").isNotEmpty());
    }

    @Test
    void deleteDeviceRemovesIt() throws Exception {
        long id = createDevice("LAB-LAPTOP-02", "DL-1002");

        mockMvc.perform(delete("/api/devices/{id}", id))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/devices/{id}", id))
                .andExpect(status().isNotFound());
    }

    @Test
    void emptyNameIsRejected() throws Exception {
        mockMvc.perform(post("/api/devices")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"deviceName\":\"\",\"deviceType\":\"PHONE\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.errors", hasKey("deviceName")))
                .andExpect(jsonPath("$.errors", hasKey("deviceType")));
    }

    @Test
    void duplicateSerialNumberIsRejected() throws Exception {
        createDevice("LAB-LAPTOP-03", "DL-1003");

        mockMvc.perform(post("/api/devices")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(deviceBody("LAB-LAPTOP-04", "DL-1003")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Serial number DL-1003 is already registered"));
    }

    @Test
    void unknownDeviceReturns404() throws Exception {
        mockMvc.perform(get("/api/devices/{id}", 9999))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Device 9999 was not found"));
    }

    @Test
    void brokenJsonReturns400() throws Exception {
        mockMvc.perform(post("/api/devices")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{not json"))
                .andExpect(status().isBadRequest());
    }
}
