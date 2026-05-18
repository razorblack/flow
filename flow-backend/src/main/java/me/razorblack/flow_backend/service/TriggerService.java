package me.razorblack.flow_backend.service;

import me.razorblack.flow_backend.common.exception.BadRequestException;
import me.razorblack.flow_backend.common.exception.NotFoundException;
import me.razorblack.flow_backend.common.util.JsonMapper;
import me.razorblack.flow_backend.persistence.entity.ExecutionEntity;
import me.razorblack.flow_backend.persistence.entity.TriggerEntity;
import me.razorblack.flow_backend.persistence.entity.WorkflowEntity;
import me.razorblack.flow_backend.persistence.repository.TriggerRepository;
import me.razorblack.flow_backend.persistence.repository.WorkflowRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class TriggerService {
    private final TriggerRepository triggerRepository;
    private final WorkflowRepository workflowRepository;
    private final ExecutionService executionService;
    private final JsonMapper jsonMapper;

    public TriggerService(
            TriggerRepository triggerRepository,
            WorkflowRepository workflowRepository,
            ExecutionService executionService,
            JsonMapper jsonMapper
    ) {
        this.triggerRepository = triggerRepository;
        this.workflowRepository = workflowRepository;
        this.executionService = executionService;
        this.jsonMapper = jsonMapper;
    }

    public TriggerEntity create(UUID userId, UUID workflowId, String type, Map<String, Object> config, Boolean enabled) {
        WorkflowEntity workflow = workflowRepository.findByIdAndUserIdAndDeletedAtIsNull(workflowId, userId)
                .orElseThrow(() -> new NotFoundException("Workflow not found"));
        TriggerEntity trigger = new TriggerEntity();
        trigger.setWorkflowId(workflow.getId());
        trigger.setType(type);
        trigger.setConfigJson(jsonMapper.toJson(config == null ? Map.of() : config));
        trigger.setEnabled(enabled == null || enabled);
        if ("webhook".equalsIgnoreCase(type)) {
            trigger.setWebhookSecret(Base64.getUrlEncoder().withoutPadding()
                    .encodeToString(UUID.randomUUID().toString().getBytes()));
        }
        trigger = triggerRepository.save(trigger);
        if ("webhook".equalsIgnoreCase(type)) {
            trigger.setWebhookUrl("/api/v1/webhooks/" + trigger.getId());
            trigger = triggerRepository.save(trigger);
        }
        return trigger;
    }

    public List<TriggerEntity> list(UUID userId, UUID workflowId) {
        workflowRepository.findByIdAndUserIdAndDeletedAtIsNull(workflowId, userId)
                .orElseThrow(() -> new NotFoundException("Workflow not found"));
        return triggerRepository.findByWorkflowIdAndDeletedAtIsNull(workflowId);
    }

    public TriggerEntity update(UUID userId, UUID workflowId, UUID triggerId, Map<String, Object> config, Boolean enabled) {
        workflowRepository.findByIdAndUserIdAndDeletedAtIsNull(workflowId, userId)
                .orElseThrow(() -> new NotFoundException("Workflow not found"));
        TriggerEntity trigger = triggerRepository.findByIdAndWorkflowIdAndDeletedAtIsNull(triggerId, workflowId)
                .orElseThrow(() -> new NotFoundException("Trigger not found"));
        if (config != null) {
            trigger.setConfigJson(jsonMapper.toJson(config));
        }
        if (enabled != null) {
            trigger.setEnabled(enabled);
        }
        return triggerRepository.save(trigger);
    }

    public void delete(UUID userId, UUID workflowId, UUID triggerId) {
        workflowRepository.findByIdAndUserIdAndDeletedAtIsNull(workflowId, userId)
                .orElseThrow(() -> new NotFoundException("Workflow not found"));
        TriggerEntity trigger = triggerRepository.findByIdAndWorkflowIdAndDeletedAtIsNull(triggerId, workflowId)
                .orElseThrow(() -> new NotFoundException("Trigger not found"));
        trigger.setDeletedAt(Instant.now());
        triggerRepository.save(trigger);
    }

    public Map<String, Object> testTrigger(UUID userId, UUID workflowId, UUID triggerId, Map<String, Object> payload) {
        workflowRepository.findByIdAndUserIdAndDeletedAtIsNull(workflowId, userId)
                .orElseThrow(() -> new NotFoundException("Workflow not found"));
        TriggerEntity trigger = triggerRepository.findByIdAndWorkflowIdAndDeletedAtIsNull(triggerId, workflowId)
                .orElseThrow(() -> new NotFoundException("Trigger not found"));
        ExecutionEntity execution = executionService.create(userId, workflowId, Map.of("trigger_test_payload", payload));
        trigger.setLastTriggeredAt(Instant.now());
        triggerRepository.save(trigger);
        return Map.of("execution_id", execution.getId(), "triggered_at", Instant.now());
    }

    public Map<String, Object> runWebhook(UUID triggerId, Map<String, Object> payload) {
        TriggerEntity trigger = triggerRepository.findByIdAndDeletedAtIsNull(triggerId)
                .orElseThrow(() -> new NotFoundException("Trigger not found"));
        if (!trigger.isEnabled()) {
            throw new NotFoundException("Trigger disabled");
        }
        WorkflowEntity workflow = workflowRepository.findById(trigger.getWorkflowId())
                .orElseThrow(() -> new NotFoundException("Workflow not found"));
        if (!workflow.isEnabled()) {
            throw new BadRequestException("Workflow is disabled");
        }
        ExecutionEntity execution = executionService.create(workflow.getUserId(), workflow.getId(), Map.of("payload", payload));
        trigger.setLastTriggeredAt(Instant.now());
        triggerRepository.save(trigger);
        return Map.of(
                "execution_id", execution.getId(),
                "triggered_at", Instant.now(),
                "message", "Execution created from webhook"
        );
    }
}
