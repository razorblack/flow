package me.razorblack.flow_backend.api.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import me.razorblack.flow_backend.common.api.ApiResponse;
import me.razorblack.flow_backend.persistence.entity.WorkflowEntity;
import me.razorblack.flow_backend.security.CurrentUserProvider;
import me.razorblack.flow_backend.service.WorkflowService;
import me.razorblack.flow_backend.workflow.model.WorkflowDag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/workflows")
public class WorkflowController {
    private final WorkflowService workflowService;
    private final CurrentUserProvider currentUserProvider;

    public WorkflowController(WorkflowService workflowService, CurrentUserProvider currentUserProvider) {
        this.workflowService = workflowService;
        this.currentUserProvider = currentUserProvider;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<WorkflowEntity>> create(@Valid @RequestBody WorkflowUpsertRequest request) {
        WorkflowEntity workflow = workflowService.create(
                currentUserProvider.userId(),
                request.name(),
                request.description(),
                request.dag(),
                request.enabled()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(workflow));
    }

    @GetMapping
    public ApiResponse<List<WorkflowEntity>> list() {
        return ApiResponse.success(workflowService.list(currentUserProvider.userId()));
    }

    @GetMapping("/{workflowId}")
    public ApiResponse<WorkflowEntity> get(@PathVariable UUID workflowId) {
        return ApiResponse.success(workflowService.get(currentUserProvider.userId(), workflowId));
    }

    @PutMapping("/{workflowId}")
    public ApiResponse<WorkflowEntity> update(@PathVariable UUID workflowId, @Valid @RequestBody WorkflowUpsertRequest request) {
        return ApiResponse.success(
                workflowService.update(
                        currentUserProvider.userId(),
                        workflowId,
                        request.name(),
                        request.description(),
                        request.dag(),
                        request.enabled()
                )
        );
    }

    @DeleteMapping("/{workflowId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID workflowId) {
        workflowService.delete(currentUserProvider.userId(), workflowId);
    }

    @PostMapping("/validate")
    public ApiResponse<Map<String, Object>> validate(@Valid @RequestBody ValidateDagRequest request) {
        return ApiResponse.success(workflowService.validateDag(request.dag()));
    }

    public record WorkflowUpsertRequest(
            @NotBlank @Size(min = 1, max = 200) String name,
            String description,
            @NotNull WorkflowDag dag,
            Boolean enabled
    ) {
    }

    public record ValidateDagRequest(@NotNull WorkflowDag dag) {
    }
}

