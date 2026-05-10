package me.razorblack.flow_backend.execution.node.handlers;

import me.razorblack.flow_backend.execution.node.NodeExecutionContext;
import me.razorblack.flow_backend.execution.node.NodeExecutionResult;
import me.razorblack.flow_backend.execution.node.NodeHandler;
import org.springframework.stereotype.Component;

import java.util.Map;

@Component
public class NotifyNodeHandler implements NodeHandler {
    @Override
    public String type() {
        return "notify";
    }

    @Override
    public NodeExecutionResult execute(NodeExecutionContext context) {
        String recipient = String.valueOf(context.node().getConfig().getOrDefault("email", "unknown"));
        return NodeExecutionResult.of(Map.of("notified", recipient), "Notification simulated");
    }
}

