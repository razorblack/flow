package me.razorblack.flow_backend.api.controller;

import jakarta.validation.Valid;
import me.razorblack.flow_backend.common.api.ApiResponse;
import me.razorblack.flow_backend.persistence.entity.ExecutionEntity;
import me.razorblack.flow_backend.security.CurrentUserProvider;
import me.razorblack.flow_backend.service.ExecutionService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class ExecutionController {
    private final ExecutionService executionService;
    private final CurrentUserProvider currentUserProvider;

    public ExecutionController(ExecutionService executionService, CurrentUserProvider currentUserProvider) {
        this.executionService = executionService;
        this.currentUserProvider = currentUserProvider;
    }

    @PostMapping("/workflows/{workflowId}/executions")
    public ResponseEntity<ApiResponse<ExecutionEntity>> createExecution(
            @PathVariable UUID workflowId,
            @RequestBody(required = false) CreateExecutionRequest request
    ) {
        Map<String, Object> context = request == null || request.context() == null ? Map.of() : request.context();
        ExecutionEntity execution = executionService.create(currentUserProvider.userId(), workflowId, context);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(execution));
    }

    @GetMapping("/workflows/{workflowId}/executions")
    public ApiResponse<List<ExecutionEntity>> listExecutions(@PathVariable UUID workflowId) {
        return ApiResponse.success(executionService.list(currentUserProvider.userId(), workflowId));
    }

    @GetMapping("/executions/{executionId}")
    public ApiResponse<Map<String, Object>> details(@PathVariable UUID executionId) {
        return ApiResponse.success(executionService.details(currentUserProvider.userId(), executionId));
    }

    @PatchMapping("/executions/{executionId}/pause")
    public ApiResponse<ExecutionEntity> pause(@PathVariable UUID executionId) {
        return ApiResponse.success(executionService.pause(currentUserProvider.userId(), executionId));
    }

    @PatchMapping("/executions/{executionId}/resume")
    public ApiResponse<ExecutionEntity> resume(@PathVariable UUID executionId) {
        return ApiResponse.success(executionService.resume(currentUserProvider.userId(), executionId));
    }

    @PatchMapping("/executions/{executionId}/stop")
    public ApiResponse<ExecutionEntity> stop(
            @PathVariable UUID executionId,
            @RequestBody(required = false) StopExecutionRequest request
    ) {
        String reason = request == null ? "Stopped by user" : request.reason();
        return ApiResponse.success(executionService.stop(currentUserProvider.userId(), executionId, reason));
    }

    @PostMapping("/executions/{executionId}/retry")
    public ResponseEntity<ApiResponse<ExecutionEntity>> retry(
            @PathVariable UUID executionId,
            @RequestBody(required = false) RetryExecutionRequest request
    ) {
        String fromNodeId = request == null ? null : request.fromNodeId();
        ExecutionEntity retried = executionService.retry(currentUserProvider.userId(), executionId, fromNodeId);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(retried));
    }

    @GetMapping("/executions/{executionId}/logs")
    public ApiResponse<Object> logs(@PathVariable UUID executionId) {
        return ApiResponse.success(executionService.logs(currentUserProvider.userId(), executionId));
    }

    public record CreateExecutionRequest(Map<String, Object> context) {
    }

    public record StopExecutionRequest(String reason) {
    }

    public record RetryExecutionRequest(String fromNodeId) {
    }
}

