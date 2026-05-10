package me.razorblack.flow_backend.service;

import me.razorblack.flow_backend.common.exception.BadRequestException;
import me.razorblack.flow_backend.common.exception.NotFoundException;
import me.razorblack.flow_backend.common.util.JsonMapper;
import me.razorblack.flow_backend.execution.dispatch.ExecutionDispatcher;
import me.razorblack.flow_backend.model.ExecutionStatus;
import me.razorblack.flow_backend.persistence.entity.ExecutionEntity;
import me.razorblack.flow_backend.persistence.entity.NodeExecutionEntity;
import me.razorblack.flow_backend.persistence.entity.NodeLogEntity;
import me.razorblack.flow_backend.persistence.entity.WorkflowEntity;
import me.razorblack.flow_backend.persistence.repository.ExecutionRepository;
import me.razorblack.flow_backend.persistence.repository.NodeExecutionRepository;
import me.razorblack.flow_backend.persistence.repository.NodeLogRepository;
import me.razorblack.flow_backend.persistence.repository.WorkflowRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class ExecutionService {
    private final ExecutionRepository executionRepository;
    private final WorkflowRepository workflowRepository;
    private final NodeExecutionRepository nodeExecutionRepository;
    private final NodeLogRepository nodeLogRepository;
    private final ExecutionDispatcher executionDispatcher;
    private final JsonMapper jsonMapper;

    public ExecutionService(
            ExecutionRepository executionRepository,
            WorkflowRepository workflowRepository,
            NodeExecutionRepository nodeExecutionRepository,
            NodeLogRepository nodeLogRepository,
            ExecutionDispatcher executionDispatcher,
            JsonMapper jsonMapper
    ) {
        this.executionRepository = executionRepository;
        this.workflowRepository = workflowRepository;
        this.nodeExecutionRepository = nodeExecutionRepository;
        this.nodeLogRepository = nodeLogRepository;
        this.executionDispatcher = executionDispatcher;
        this.jsonMapper = jsonMapper;
    }

    public ExecutionEntity create(UUID userId, UUID workflowId, Map<String, Object> context) {
        WorkflowEntity workflow = workflowRepository.findByIdAndUserIdAndDeletedAtIsNull(workflowId, userId)
                .orElseThrow(() -> new NotFoundException("Workflow not found"));
        if (!workflow.isEnabled()) {
            throw new BadRequestException("Workflow is disabled");
        }

        ExecutionEntity execution = new ExecutionEntity();
        execution.setWorkflowId(workflowId);
        execution.setUserId(userId);
        execution.setStatus(ExecutionStatus.CREATED);
        execution.setContextJson(jsonMapper.toJson(context == null ? Map.of() : context));
        execution = executionRepository.save(execution);

        workflow.incrementExecutionCount();
        workflowRepository.save(workflow);
        executionDispatcher.dispatch(execution.getId());
        return execution;
    }

    public List<ExecutionEntity> list(UUID userId, UUID workflowId) {
        return executionRepository.findByWorkflowIdAndUserIdOrderByCreatedAtDesc(workflowId, userId);
    }

    public Map<String, Object> details(UUID userId, UUID executionId) {
        ExecutionEntity execution = executionRepository.findByIdAndUserId(executionId, userId)
                .orElseThrow(() -> new NotFoundException("Execution not found"));
        List<NodeExecutionEntity> nodes = nodeExecutionRepository.findByExecutionIdOrderByCreatedAtAsc(executionId);
        return Map.of(
                "execution", execution,
                "node_executions", nodes
        );
    }

    public ExecutionEntity pause(UUID userId, UUID executionId) {
        ExecutionEntity execution = executionRepository.findByIdAndUserId(executionId, userId)
                .orElseThrow(() -> new NotFoundException("Execution not found"));
        if (execution.getStatus() != ExecutionStatus.RUNNING && execution.getStatus() != ExecutionStatus.RESUMED) {
            throw new BadRequestException("Execution is not running");
        }
        execution.setStatus(ExecutionStatus.PAUSED);
        execution.setPausedAt(Instant.now());
        execution.incrementPausedCount();
        return executionRepository.save(execution);
    }

    public ExecutionEntity resume(UUID userId, UUID executionId) {
        ExecutionEntity execution = executionRepository.findByIdAndUserId(executionId, userId)
                .orElseThrow(() -> new NotFoundException("Execution not found"));
        if (execution.getStatus() != ExecutionStatus.PAUSED) {
            throw new BadRequestException("Execution is not paused");
        }
        execution.setStatus(ExecutionStatus.RESUMED);
        execution.setResumedAt(Instant.now());
        return executionRepository.save(execution);
    }

    public ExecutionEntity stop(UUID userId, UUID executionId, String reason) {
        ExecutionEntity execution = executionRepository.findByIdAndUserId(executionId, userId)
                .orElseThrow(() -> new NotFoundException("Execution not found"));
        if (execution.getStatus() == ExecutionStatus.SUCCESS
                || execution.getStatus() == ExecutionStatus.FAILED
                || execution.getStatus() == ExecutionStatus.STOPPED) {
            throw new BadRequestException("Execution is already finished");
        }
        execution.setStatus(ExecutionStatus.STOPPED);
        execution.setStoppedAt(Instant.now());
        execution.setError(reason);
        return executionRepository.save(execution);
    }

    public ExecutionEntity retry(UUID userId, UUID executionId, String fromNodeId) {
        ExecutionEntity existing = executionRepository.findByIdAndUserId(executionId, userId)
                .orElseThrow(() -> new NotFoundException("Execution not found"));
        Map<String, Object> context = jsonMapper.toMap(existing.getContextJson());
        if (fromNodeId != null && !fromNodeId.isBlank()) {
            context.put("retry_from_node", fromNodeId);
        }
        return create(userId, existing.getWorkflowId(), context);
    }

    public List<NodeLogEntity> logs(UUID userId, UUID executionId) {
        ExecutionEntity execution = executionRepository.findByIdAndUserId(executionId, userId)
                .orElseThrow(() -> new NotFoundException("Execution not found"));
        return nodeLogRepository.findByExecutionIdOrderByCreatedAtAsc(executionId);
    }
}

