package me.razorblack.flow_backend.execution.dispatch;

import java.util.UUID;

public interface ExecutionDispatcher {
    void dispatch(UUID executionId);

    String type();
}

