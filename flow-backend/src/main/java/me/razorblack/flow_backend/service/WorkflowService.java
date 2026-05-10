package me.razorblack.flow_backend.service;

import me.razorblack.flow_backend.common.exception.BadRequestException;
import me.razorblack.flow_backend.common.exception.NotFoundException;
import me.razorblack.flow_backend.common.util.JsonMapper;
import me.razorblack.flow_backend.persistence.entity.WorkflowEntity;
import me.razorblack.flow_backend.persistence.repository.WorkflowRepository;
import me.razorblack.flow_backend.workflow.model.DagValidationResult;
import me.razorblack.flow_backend.workflow.model.WorkflowDag;
import me.razorblack.flow_backend.workflow.service.DagService;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class WorkflowService {
    private final WorkflowRepository workflowRepository;
    private final DagService dagService;
    private final JsonMapper jsonMapper;

    public WorkflowService(
            WorkflowRepository workflowRepository,
            DagService dagService,
            JsonMapper jsonMapper
    ) {
        this.workflowRepository = workflowRepository;
        this.dagService = dagService;
        this.jsonMapper = jsonMapper;
    }

    public WorkflowEntity create(UUID userId, String name, String description, WorkflowDag dag, Boolean enabled) {
        DagValidationResult validation = dagService.validate(dag);
        if (!validation.isValid()) {
            throw new BadRequestException(String.join("; ", validation.getErrors()));
        }

        WorkflowEntity entity = new WorkflowEntity();
        entity.setUserId(userId);
        entity.setName(name);
        entity.setDescription(description);
        entity.setDagJson(jsonMapper.toJson(dag));
        entity.setEnabled(enabled == null || enabled);
        return workflowRepository.save(entity);
    }

    public List<WorkflowEntity> list(UUID userId) {
        return workflowRepository.findByUserIdAndDeletedAtIsNullOrderByCreatedAtDesc(userId);
    }

    public WorkflowEntity get(UUID userId, UUID workflowId) {
        return workflowRepository.findByIdAndUserIdAndDeletedAtIsNull(workflowId, userId)
                .orElseThrow(() -> new NotFoundException("Workflow not found"));
    }

    public WorkflowEntity update(UUID userId, UUID workflowId, String name, String description, WorkflowDag dag, Boolean enabled) {
        WorkflowEntity entity = get(userId, workflowId);
        DagValidationResult validation = dagService.validate(dag);
        if (!validation.isValid()) {
            throw new BadRequestException(String.join("; ", validation.getErrors()));
        }

        entity.setName(name);
        entity.setDescription(description);
        entity.setDagJson(jsonMapper.toJson(dag));
        if (enabled != null) {
            entity.setEnabled(enabled);
        }
        entity.setVersion(entity.getVersion() + 1);
        return workflowRepository.save(entity);
    }

    public void delete(UUID userId, UUID workflowId) {
        WorkflowEntity entity = get(userId, workflowId);
        entity.setDeletedAt(Instant.now());
        workflowRepository.save(entity);
    }

    public Map<String, Object> validateDag(WorkflowDag dag) {
        DagValidationResult result = dagService.validate(dag);
        return Map.of(
                "valid", result.isValid(),
                "errors", result.getErrors(),
                "warnings", result.getWarnings()
        );
    }
}

