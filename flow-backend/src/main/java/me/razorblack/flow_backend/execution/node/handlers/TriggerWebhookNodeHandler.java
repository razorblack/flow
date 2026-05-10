package me.razorblack.flow_backend.execution.node.handlers;

import me.razorblack.flow_backend.execution.node.NodeExecutionContext;
import me.razorblack.flow_backend.execution.node.NodeExecutionResult;
import me.razorblack.flow_backend.execution.node.NodeHandler;
import org.springframework.stereotype.Component;

import java.util.Map;

@Component
public class TriggerWebhookNodeHandler implements NodeHandler {
    @Override
    public String type() {
        return "trigger:webhook";
    }

    @Override
    public NodeExecutionResult execute(NodeExecutionContext context) {
        return NodeExecutionResult.of(Map.of("triggered", true), "Webhook trigger accepted");
    }
}

