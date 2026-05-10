package me.razorblack.flow_backend.execution.node.handlers;

import me.razorblack.flow_backend.execution.node.NodeExecutionContext;
import me.razorblack.flow_backend.execution.node.NodeExecutionResult;
import me.razorblack.flow_backend.execution.node.NodeHandler;
import me.razorblack.flow_backend.workflow.service.ConditionEvaluator;
import org.springframework.stereotype.Component;

import java.util.Map;

@Component
public class ConditionNodeHandler implements NodeHandler {
    private final ConditionEvaluator conditionEvaluator;

    public ConditionNodeHandler(ConditionEvaluator conditionEvaluator) {
        this.conditionEvaluator = conditionEvaluator;
    }

    @Override
    public String type() {
        return "condition";
    }

    @Override
    public NodeExecutionResult execute(NodeExecutionContext context) {
        String expression = String.valueOf(context.node().getConfig().getOrDefault("expression", "true"));
        boolean value = conditionEvaluator.evaluate(expression, context.context());
        return NodeExecutionResult.of(Map.of("result", value), "Condition evaluated");
    }
}

