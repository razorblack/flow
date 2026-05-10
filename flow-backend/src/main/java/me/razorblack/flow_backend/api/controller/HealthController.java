package me.razorblack.flow_backend.api.controller;

import me.razorblack.flow_backend.common.api.ApiResponse;
import me.razorblack.flow_backend.execution.dispatch.ExecutionDispatcher;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.lang.management.ManagementFactory;
import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
public class HealthController {
    private final ExecutionDispatcher executionDispatcher;

    public HealthController(ExecutionDispatcher executionDispatcher) {
        this.executionDispatcher = executionDispatcher;
    }

    @GetMapping("/health")
    public ApiResponse<Map<String, Object>> health() {
        long uptime = ManagementFactory.getRuntimeMXBean().getUptime() / 1000;
        return ApiResponse.success(Map.of(
                "service", "flow-api",
                "version", "1.0.0",
                "uptime_seconds", uptime,
                "components", Map.of(
                        "database", "configured",
                        "queue", executionDispatcher.type(),
                        "cache", "n/a"
                ),
                "timestamp", Instant.now()
        ));
    }
}

