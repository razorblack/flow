package me.razorblack.flow_backend.api.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import me.razorblack.flow_backend.common.api.ApiResponse;
import me.razorblack.flow_backend.persistence.entity.TriggerEntity;
import me.razorblack.flow_backend.security.CurrentUserProvider;
import me.razorblack.flow_backend.service.TriggerService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class TriggerController {
    private final TriggerService triggerService;
    private final CurrentUserProvider currentUserProvider;

    public TriggerController(TriggerService triggerService, CurrentUserProvider currentUserProvider) {
        this.triggerService = triggerService;
        this.currentUserProvider = currentUserProvider;
    }

    @PostMapping("/workflows/{workflowId}/triggers")
    public ResponseEntity<ApiResponse<TriggerEntity>> create(
            @PathVariable UUID workflowId,
            @Valid @RequestBody TriggerUpsertRequest request
    ) {
        TriggerEntity created = triggerService.create(
                currentUserProvider.userId(),
                workflowId,
                request.type(),
                request.config(),
                request.enabled()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(created));
    }

    @GetMapping("/workflows/{workflowId}/triggers")
    public ApiResponse<List<TriggerEntity>> list(@PathVariable UUID workflowId) {
        return ApiResponse.success(triggerService.list(currentUserProvider.userId(), workflowId));
    }

    @PatchMapping("/workflows/{workflowId}/triggers/{triggerId}")
    public ApiResponse<TriggerEntity> update(
            @PathVariable UUID workflowId,
            @PathVariable UUID triggerId,
            @RequestBody TriggerUpdateRequest request
    ) {
        return ApiResponse.success(
                triggerService.update(currentUserProvider.userId(), workflowId, triggerId, request.config(), request.enabled())
        );
    }

    @DeleteMapping("/workflows/{workflowId}/triggers/{triggerId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID workflowId, @PathVariable UUID triggerId) {
        triggerService.delete(currentUserProvider.userId(), workflowId, triggerId);
    }

    @PostMapping("/workflows/{workflowId}/triggers/{triggerId}/test")
    public ApiResponse<Map<String, Object>> test(
            @PathVariable UUID workflowId,
            @PathVariable UUID triggerId,
            @RequestBody(required = false) TriggerTestRequest request
    ) {
        return ApiResponse.success(
                triggerService.testTrigger(
                        currentUserProvider.userId(),
                        workflowId,
                        triggerId,
                        request == null || request.payload() == null ? Map.of() : request.payload()
                )
        );
    }

    @PostMapping("/webhooks/{triggerId}")
    public ApiResponse<Map<String, Object>> webhook(
            @PathVariable UUID triggerId,
            @RequestBody(required = false) Map<String, Object> payload
    ) {
        return ApiResponse.success(triggerService.runWebhook(triggerId, payload == null ? Map.of() : payload));
    }

    public record TriggerUpsertRequest(
            @NotBlank String type,
            Map<String, Object> config,
            Boolean enabled
    ) {
    }

    public record TriggerUpdateRequest(Map<String, Object> config, Boolean enabled) {
    }

    public record TriggerTestRequest(Map<String, Object> payload) {
    }
}

