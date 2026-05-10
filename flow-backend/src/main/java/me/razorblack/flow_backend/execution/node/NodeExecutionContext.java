package me.razorblack.flow_backend.execution.node;

import me.razorblack.flow_backend.workflow.model.WorkflowNode;

import java.util.Map;
import java.util.UUID;

public record NodeExecutionContext(
        UUID executionId,
        WorkflowNode node,
        Map<String, Object> context
) {
}

