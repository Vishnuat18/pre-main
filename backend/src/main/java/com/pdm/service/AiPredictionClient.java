package com.pdm.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pdm.entity.RiskLevel;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.TimeUnit;

/**
 * Calls the Python scikit-learn model through a subprocess.
 * The JSON payload is passed as one argument, the script prints one JSON line.
 */
@Component
public class AiPredictionClient {

    private static final Logger log = LoggerFactory.getLogger(AiPredictionClient.class);

    private final ObjectMapper mapper = new ObjectMapper();

    @Value("${app.ai.python-command:python}")
    private String pythonCommand;

    @Value("${app.ai.script-path:../ai-model/predict.py}")
    private String scriptPath;

    @Value("${app.ai.timeout-seconds:10}")
    private long timeoutSeconds;

    public record AiResult(RiskLevel risk, double healthScore, double confidence, String message) {
    }

    public AiResult predict(double cpu, double ram, double disk, Double temperature) {
        Process process = null;
        try {
            String payload = mapper.writeValueAsString(Map.of(
                    "cpu_usage", cpu,
                    "ram_usage", ram,
                    "disk_usage", disk,
                    "temperature", temperature == null ? 45.0 : temperature
            ));

            ProcessBuilder builder = new ProcessBuilder(
                    pythonCommand, scriptPath, payload);
            // Keep stdout clean for JSON. Drop stderr so the process cannot block on a full pipe.
            builder.redirectError(ProcessBuilder.Redirect.DISCARD);
            process = builder.start();

            boolean finished = process.waitFor(timeoutSeconds, TimeUnit.SECONDS);
            if (!finished) {
                process.destroyForcibly();
                log.warn("AI model timed out after {} seconds", timeoutSeconds);
                return null;
            }

            String output;
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(process.getInputStream(), StandardCharsets.UTF_8))) {
                output = reader.readLine();
            }

            if (process.exitValue() != 0 || output == null || output.isBlank()) {
                log.warn("AI model exited with code {}", process.exitValue());
                return null;
            }

            JsonNode node = mapper.readTree(output.trim());
            String label = node.path("risk").asText("HEALTHY").toUpperCase();
            String normalized = label.equals("CRITICAL") ? "CRITICAL"
                    : label.equals("WARNING") ? "WARNING"
                    : "HEALTHY";

            return new AiResult(
                    RiskLevel.valueOf(normalized),
                    node.path("health_score").asDouble(healthScoreFromRisk(normalized)),
                    node.path("confidence").asDouble(0.90),
                    node.path("message").asText("Prediction from the AI model"));
        } catch (Exception ex) {
            log.warn("AI model call failed: {}", ex.getMessage());
            return null;
        } finally {
            if (process != null && process.isAlive()) {
                process.destroyForcibly();
            }
        }
    }

    private int healthScoreFromRisk(String risk) {
        return switch (risk) {
            case "CRITICAL" -> 35;
            case "WARNING" -> 65;
            default -> 90;
        };
    }
}
