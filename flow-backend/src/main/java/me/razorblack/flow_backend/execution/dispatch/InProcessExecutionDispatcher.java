package me.razorblack.flow_backend.execution.dispatch;

import me.razorblack.flow_backend.service.ExecutionRunnerService;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.task.TaskExecutor;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
@ConditionalOnProperty(name = "flow.execution.dispatcher", havingValue = "in_process", matchIfMissing = true)
public class InProcessExecutionDispatcher implements ExecutionDispatcher {
    private final TaskExecutor taskExecutor;
    private final ExecutionRunnerService executionRunnerService;

    public InProcessExecutionDispatcher(TaskExecutor taskExecutor, ExecutionRunnerService executionRunnerService) {
        this.taskExecutor = taskExecutor;
        this.executionRunnerService = executionRunnerService;
    }

    @Override
    public void dispatch(UUID executionId) {
        taskExecutor.execute(() -> executionRunnerService.run(executionId));
    }

    @Override
    public String type() {
        return "in_process";
    }
}

