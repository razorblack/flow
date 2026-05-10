package me.razorblack.flow_backend.execution.dispatch;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
@ConditionalOnProperty(name = "flow.execution.dispatcher", havingValue = "redis")
public class RedisExecutionDispatcher implements ExecutionDispatcher {
    @Override
    public void dispatch(UUID executionId) {
        throw new IllegalStateException(
                "Redis dispatcher is configured but not implemented yet. " +
                        "Set flow.execution.dispatcher=in_process or implement Redis queue publishing.");
    }

    @Override
    public String type() {
        return "redis";
    }
}

