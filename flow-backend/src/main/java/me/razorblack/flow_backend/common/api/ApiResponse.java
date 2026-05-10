package me.razorblack.flow_backend.common.api;

import java.time.Instant;

public record ApiResponse<T>(String status, T data, Instant timestamp) {
    public static <T> ApiResponse<T> success(T data) {
        return new ApiResponse<>("success", data, Instant.now());
    }
}

