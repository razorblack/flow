package me.razorblack.flow_backend.execution.node;

public interface NodeHandler {
    String type();
    NodeExecutionResult execute(NodeExecutionContext context);
}

