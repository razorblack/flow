package me.razorblack.flow_backend.execution.node;

import java.util.Map;

public record NodeExecutionResult(
        Map<String, Object> output,
        String message
) {
    public static NodeExecutionResult of(Map<String, Object> output, String message) {
        return new NodeExecutionResult(output, message);
    }
}

