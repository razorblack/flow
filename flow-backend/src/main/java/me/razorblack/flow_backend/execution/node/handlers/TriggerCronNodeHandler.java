package me.razorblack.flow_backend.execution.node.handlers;

import me.razorblack.flow_backend.execution.node.NodeExecutionContext;
import me.razorblack.flow_backend.execution.node.NodeExecutionResult;
import me.razorblack.flow_backend.execution.node.NodeHandler;
import org.springframework.stereotype.Component;

import java.util.Map;

@Component
public class TriggerCronNodeHandler implements NodeHandler {
    @Override
    public String type() {
        return "trigger:cron";
    }

    @Override
    public NodeExecutionResult execute(NodeExecutionContext context) {
        String schedule = String.valueOf(context.node().getConfig().getOrDefault("schedule", "not-set"));
        return NodeExecutionResult.of(Map.of(
                "triggered", true,
                "schedule", schedule
        ), "Cron trigger accepted");
    }
}
