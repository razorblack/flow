package me.razorblack.flow_backend.common.api;

import java.time.Instant;
import java.util.Map;

public record ApiErrorResponse(
        String status,
        String code,
        String message,
        Instant timestamp,
        String path,
        Map<String, Object> details
) {
    public static ApiErrorResponse of(String code, String message, String path, Map<String, Object> details) {
        return new ApiErrorResponse("error", code, message, Instant.now(), path, details);
    }
}

