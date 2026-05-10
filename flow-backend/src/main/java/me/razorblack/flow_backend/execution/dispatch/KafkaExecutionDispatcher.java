package me.razorblack.flow_backend.execution.dispatch;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
@ConditionalOnProperty(name = "flow.execution.dispatcher", havingValue = "kafka")
public class KafkaExecutionDispatcher implements ExecutionDispatcher {
    @Override
    public void dispatch(UUID executionId) {
        throw new IllegalStateException(
                "Kafka dispatcher is configured but not implemented yet. " +
                        "Set flow.execution.dispatcher=in_process or implement Kafka producer publishing.");
    }

    @Override
    public String type() {
        return "kafka";
    }
}

