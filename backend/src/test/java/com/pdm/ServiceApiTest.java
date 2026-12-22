package com.pdm;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ServiceApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper mapper;

    private long createDevice() throws Exception {
        String response = mockMvc.perform(post("/api/devices")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"deviceName\":\"OFFICE-PC-02\",\"deviceType\":\"DESKTOP\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return mapper.readTree(response).get("id").asLong();
    }

    private long createRequest(long deviceId) throws Exception {
        String response = mockMvc.perform(post("/api/devices/{id}/services", deviceId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "issueTitle": "Fan noise and high temperature",
                                  "issueDescription": "The fan runs all day.",
                                  "priority": "HIGH",
                                  "status": "OPEN",
                                  "reportedBy": "Aisha Khan",
                                  "assignedTo": "IT Support"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("OPEN"))
                .andExpect(jsonPath("$.resolvedAt").value(nullValue()))
                .andReturn().getResponse().getContentAsString();
        return mapper.readTree(response).get("id").asLong();
    }

    @Test
    void createAndListRequest() throws Exception {
        long deviceId = createDevice();
        createRequest(deviceId);

        mockMvc.perform(get("/api/services"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].issueTitle").value("Fan noise and high temperature"))
                .andExpect(jsonPath("$[0].priority").value("HIGH"))
                .andExpect(jsonPath("$[0].deviceName").value("OFFICE-PC-02"));

        mockMvc.perform(get("/api/devices/{id}/services", deviceId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void statusMovesFromOpenToResolvedAndBack() throws Exception {
        long deviceId = createDevice();
        long requestId = createRequest(deviceId);

        mockMvc.perform(patch("/api/services/{id}/status", requestId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"IN_PROGRESS\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.resolvedAt").value(nullValue()));

        mockMvc.perform(patch("/api/services/{id}/status", requestId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"RESOLVED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RESOLVED"))
                .andExpect(jsonPath("$.resolvedAt").isNotEmpty());

        mockMvc.perform(patch("/api/services/{id}/status", requestId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"OPEN\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("OPEN"))
                .andExpect(jsonPath("$.resolvedAt").value(nullValue()));
    }

    @Test
    void invalidStatusReturns400WithClearMessage() throws Exception {
        long requestId = createRequest(createDevice());

        mockMvc.perform(patch("/api/services/{id}/status", requestId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"BROKEN\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Status must be OPEN, IN_PROGRESS, RESOLVED or CLOSED"));
    }

    @Test
    void missingStatusReturns400() throws Exception {
        long requestId = createRequest(createDevice());

        mockMvc.perform(patch("/api/services/{id}/status", requestId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Status is required. Use OPEN, IN_PROGRESS, RESOLVED or CLOSED."));
    }

    @Test
    void missingTitleIsRejected() throws Exception {
        long deviceId = createDevice();

        mockMvc.perform(post("/api/devices/{id}/services", deviceId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"issueTitle\":\"  \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.issueTitle").exists());
    }

    @Test
    void deleteRequestRemovesIt() throws Exception {
        long requestId = createRequest(createDevice());

        mockMvc.perform(delete("/api/services/{id}", requestId))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/services/{id}", requestId))
                .andExpect(status().isNotFound());
    }
}
