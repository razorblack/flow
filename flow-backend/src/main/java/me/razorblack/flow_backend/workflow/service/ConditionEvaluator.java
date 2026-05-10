package me.razorblack.flow_backend.workflow.service;

import org.springframework.expression.Expression;
import org.springframework.expression.ExpressionParser;
import org.springframework.expression.spel.standard.SpelExpressionParser;
import org.springframework.expression.spel.support.StandardEvaluationContext;
import org.springframework.stereotype.Component;

import java.util.Map;

@Component
public class ConditionEvaluator {
    private final ExpressionParser parser = new SpelExpressionParser();

    public boolean evaluate(String expression, Map<String, Object> context) {
        if (expression == null || expression.isBlank() || "true".equalsIgnoreCase(expression)) {
            return true;
        }
        if ("false".equalsIgnoreCase(expression)) {
            return false;
        }

        StandardEvaluationContext evaluationContext = new StandardEvaluationContext();
        evaluationContext.setVariable("ctx", context);
        Expression parsed = parser.parseExpression(expression);
        Boolean value = parsed.getValue(evaluationContext, Boolean.class);
        return Boolean.TRUE.equals(value);
    }
}

