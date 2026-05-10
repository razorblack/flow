package me.razorblack.flow_backend.service;

import me.razorblack.flow_backend.common.util.JsonMapper;
import me.razorblack.flow_backend.execution.node.NodeExecutionContext;
import me.razorblack.flow_backend.execution.node.NodeExecutionResult;
import me.razorblack.flow_backend.execution.node.NodeHandlerRegistry;
import me.razorblack.flow_backend.model.ExecutionStatus;
import me.razorblack.flow_backend.model.LogLevel;
import me.razorblack.flow_backend.model.NodeExecutionStatus;
import me.razorblack.flow_backend.persistence.entity.*;
import me.razorblack.flow_backend.persistence.repository.*;
import me.razorblack.flow_backend.workflow.model.WorkflowDag;
import me.razorblack.flow_backend.workflow.model.WorkflowEdge;
import me.razorblack.flow_backend.workflow.model.WorkflowNode;
import me.razorblack.flow_backend.workflow.service.ConditionEvaluator;
import me.razorblack.flow_backend.workflow.service.DagService;
import org.springframework.core.task.TaskExecutor;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.*;

@Service
public class ExecutionRunnerService {
    private final TaskExecutor taskExecutor;
    private final ExecutionRepository executionRepository;
    private final WorkflowRepository workflowRepository;
    private final NodeExecutionRepository nodeExecutionRepository;
    private final ExecutionEventRepository executionEventRepository;
    private final NodeLogRepository nodeLogRepository;
    private final JsonMapper jsonMapper;
    private final DagService dagService;
    private final ConditionEvaluator conditionEvaluator;
    private final NodeHandlerRegistry nodeHandlerRegistry;

    public ExecutionRunnerService(
            TaskExecutor taskExecutor,
            ExecutionRepository executionRepository,
            WorkflowRepository workflowRepository,
            NodeExecutionRepository nodeExecutionRepository,
            ExecutionEventRepository executionEventRepository,
            NodeLogRepository nodeLogRepository,
            JsonMapper jsonMapper,
            DagService dagService,
            ConditionEvaluator conditionEvaluator,
            NodeHandlerRegistry nodeHandlerRegistry
    ) {
        this.taskExecutor = taskExecutor;
        this.executionRepository = executionRepository;
        this.workflowRepository = workflowRepository;
        this.nodeExecutionRepository = nodeExecutionRepository;
        this.executionEventRepository = executionEventRepository;
        this.nodeLogRepository = nodeLogRepository;
        this.jsonMapper = jsonMapper;
        this.dagService = dagService;
        this.conditionEvaluator = conditionEvaluator;
        this.nodeHandlerRegistry = nodeHandlerRegistry;
    }

    public void dispatch(UUID executionId) {
        taskExecutor.execute(() -> run(executionId));
    }

    private void run(UUID executionId) {
        ExecutionEntity execution = executionRepository.findById(executionId).orElseThrow();
        WorkflowEntity workflow = workflowRepository.findById(execution.getWorkflowId()).orElseThrow();

        execution.setStatus(ExecutionStatus.RUNNING);
        if (execution.getStartedAt() == null) {
            execution.setStartedAt(Instant.now());
        }
        executionRepository.save(execution);
        addEvent(executionId, "EXECUTION_STARTED", Map.of());

        WorkflowDag dag = jsonMapper.fromJson(workflow.getDagJson(), WorkflowDag.class);
        Map<String, WorkflowNode> nodesById = dagService.nodesById(dag);
        Map<String, List<WorkflowEdge>> outgoing = dagService.outgoingEdges(dag);
        Map<String, Integer> pendingInbound = dagService.indegree(dag);
        Map<String, Integer> activatedInbound = new HashMap<>();
        for (String nodeId : nodesById.keySet()) {
            activatedInbound.put(nodeId, 0);
        }

        Queue<String> ready = new ArrayDeque<>();
        for (Map.Entry<String, Integer> entry : pendingInbound.entrySet()) {
            if (entry.getValue() == 0) {
                ready.add(entry.getKey());
                activatedInbound.put(entry.getKey(), 1);
            }
        }

        Map<String, Object> context = jsonMapper.toMap(execution.getContextJson());
        Instant runStart = Instant.now();
        try {
            while (!ready.isEmpty()) {
                ExecutionStatus gateStatus = awaitControl(executionId);
                if (gateStatus == ExecutionStatus.STOPPED) {
                    finishExecution(executionId, ExecutionStatus.STOPPED, "Execution stopped by user", runStart);
                    return;
                }

                String nodeId = ready.poll();
                if (activatedInbound.getOrDefault(nodeId, 0) == 0) {
                    markSkippedNode(executionId, nodeId);
                    continue;
                }

                WorkflowNode node = nodesById.get(nodeId);
                if (node == null) {
                    throw new IllegalStateException("Node not found: " + nodeId);
                }

                execution = executionRepository.findById(executionId).orElseThrow();
                execution.setCurrentNodeId(nodeId);
                executionRepository.save(execution);

                NodeExecutionResult result = executeNodeWithRetry(executionId, node, context);
                context.put(nodeId, result.output());
                context.put("last_node_id", nodeId);
                context.put("last_node_output", result.output());

                List<WorkflowEdge> edges = outgoing.getOrDefault(nodeId, List.of());
                for (WorkflowEdge edge : edges) {
                    boolean active = conditionEvaluator.evaluate(edge.getCondition(), context);
                    pendingInbound.put(edge.getTo(), pendingInbound.get(edge.getTo()) - 1);
                    if (active) {
                        activatedInbound.put(edge.getTo(), activatedInbound.getOrDefault(edge.getTo(), 0) + 1);
                    }
                    if (pendingInbound.get(edge.getTo()) == 0) {
                        ready.offer(edge.getTo());
                    }
                }
            }

            execution = executionRepository.findById(executionId).orElseThrow();
            execution.setContextJson(jsonMapper.toJson(context));
            executionRepository.save(execution);
            finishExecution(executionId, ExecutionStatus.SUCCESS, null, runStart);
        } catch (Exception ex) {
            finishExecution(executionId, ExecutionStatus.FAILED, ex.getMessage(), runStart);
        }
    }

    private NodeExecutionResult executeNodeWithRetry(UUID executionId, WorkflowNode node, Map<String, Object> context) {
        int maxRetries = node.getConfig().get("maxRetries") instanceof Number n ? n.intValue() : 3;
        int baseDelayMs = node.getConfig().get("baseDelayMs") instanceof Number n ? n.intValue() : 300;

        int attempts = 0;
        while (true) {
            attempts++;
            NodeExecutionEntity nodeExecution = nodeExecutionRepository
                    .findByExecutionIdAndNodeId(executionId, node.getId())
                    .orElseGet(NodeExecutionEntity::new);
            nodeExecution.setExecutionId(executionId);
            nodeExecution.setNodeId(node.getId());
            nodeExecution.setInputJson(jsonMapper.toJson(context));
            nodeExecution.setStatus(NodeExecutionStatus.RUNNING);
            nodeExecution.setStartedAt(Instant.now());
            nodeExecutionRepository.save(nodeExecution);
            addNodeLog(executionId, node.getId(), LogLevel.INFO, "Node started", Map.of("attempt", attempts));

            try {
                NodeExecutionResult result = nodeHandlerRegistry.get(node.getType())
                        .execute(new NodeExecutionContext(executionId, node, context));
                nodeExecution.setStatus(NodeExecutionStatus.SUCCESS);
                nodeExecution.setOutputJson(jsonMapper.toJson(result.output()));
                nodeExecution.setEndedAt(Instant.now());
                nodeExecution.setDurationMs((int) Duration.between(nodeExecution.getStartedAt(), nodeExecution.getEndedAt()).toMillis());
                nodeExecutionRepository.save(nodeExecution);
                addNodeLog(executionId, node.getId(), LogLevel.INFO, result.message(), result.output());
                return result;
            } catch (Exception ex) {
                nodeExecution.setStatus(NodeExecutionStatus.FAILED);
                nodeExecution.setError(ex.getMessage());
                nodeExecution.setEndedAt(Instant.now());
                nodeExecution.setDurationMs((int) Duration.between(nodeExecution.getStartedAt(), nodeExecution.getEndedAt()).toMillis());
                nodeExecution.incrementRetryCount();
                nodeExecutionRepository.save(nodeExecution);

                addNodeLog(executionId, node.getId(), LogLevel.ERROR, ex.getMessage(), Map.of("attempt", attempts));
                if (attempts > maxRetries) {
                    throw ex;
                }

                executionRepository.findById(executionId).ifPresent(execution -> {
                    execution.incrementRetryCount();
                    executionRepository.save(execution);
                });

                int delay = (int) (baseDelayMs * Math.pow(2, attempts - 1));
                try {
                    Thread.sleep(delay);
                } catch (InterruptedException interruptedException) {
                    Thread.currentThread().interrupt();
                    throw new IllegalStateException("Execution interrupted", interruptedException);
                }
            }
        }
    }

    private ExecutionStatus awaitControl(UUID executionId) {
        while (true) {
            ExecutionEntity execution = executionRepository.findById(executionId).orElseThrow();
            if (execution.getStatus() == ExecutionStatus.STOPPED) {
                return ExecutionStatus.STOPPED;
            }
            if (execution.getStatus() == ExecutionStatus.PAUSED) {
                try {
                    Thread.sleep(300);
                    continue;
                } catch (InterruptedException ex) {
                    Thread.currentThread().interrupt();
                    return ExecutionStatus.STOPPED;
                }
            }
            if (execution.getStatus() == ExecutionStatus.RESUMED) {
                execution.setStatus(ExecutionStatus.RUNNING);
                executionRepository.save(execution);
            }
            return execution.getStatus();
        }
    }

    private void markSkippedNode(UUID executionId, String nodeId) {
        NodeExecutionEntity nodeExecution = nodeExecutionRepository
                .findByExecutionIdAndNodeId(executionId, nodeId)
                .orElseGet(NodeExecutionEntity::new);
        nodeExecution.setExecutionId(executionId);
        nodeExecution.setNodeId(nodeId);
        nodeExecution.setStatus(NodeExecutionStatus.SKIPPED);
        nodeExecution.setEndedAt(Instant.now());
        nodeExecutionRepository.save(nodeExecution);
        addNodeLog(executionId, nodeId, LogLevel.INFO, "Node skipped (inactive branch)", Map.of());
    }

    private void finishExecution(UUID executionId, ExecutionStatus status, String error, Instant runStart) {
        ExecutionEntity execution = executionRepository.findById(executionId).orElseThrow();
        execution.setStatus(status);
        execution.setError(error);
        execution.setEndedAt(Instant.now());
        execution.setDurationMs((int) Duration.between(runStart, execution.getEndedAt()).toMillis());
        executionRepository.save(execution);
        Map<String, Object> event = new HashMap<>();
        if (error != null) {
            event.put("error", error);
        }
        addEvent(executionId, "EXECUTION_" + status.name(), event);
    }

    private void addEvent(UUID executionId, String eventType, Map<String, Object> data) {
        ExecutionEventEntity event = new ExecutionEventEntity();
        event.setExecutionId(executionId);
        event.setEventType(eventType);
        event.setDataJson(jsonMapper.toJson(data));
        executionEventRepository.save(event);
    }

    private void addNodeLog(UUID executionId, String nodeId, LogLevel level, String message, Map<String, Object> context) {
        NodeLogEntity log = new NodeLogEntity();
        log.setExecutionId(executionId);
        log.setNodeId(nodeId);
        log.setLevel(level.name());
        log.setMessage(message);
        log.setContextJson(jsonMapper.toJson(context));
        nodeLogRepository.save(log);
    }
}

