package me.razorblack.flow_backend.persistence.repository;

import me.razorblack.flow_backend.model.ExecutionStatus;
import me.razorblack.flow_backend.persistence.entity.ExecutionEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ExecutionRepository extends JpaRepository<ExecutionEntity, UUID> {
    List<ExecutionEntity> findByWorkflowIdAndUserIdOrderByCreatedAtDesc(UUID workflowId, UUID userId);
    Optional<ExecutionEntity> findByIdAndUserId(UUID id, UUID userId);
    boolean existsByWorkflowIdAndStatusIn(UUID workflowId, List<ExecutionStatus> statuses);
}

