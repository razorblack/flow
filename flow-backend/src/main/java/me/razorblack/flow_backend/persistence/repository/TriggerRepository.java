package me.razorblack.flow_backend.persistence.repository;

import me.razorblack.flow_backend.persistence.entity.TriggerEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TriggerRepository extends JpaRepository<TriggerEntity, UUID> {
    List<TriggerEntity> findByWorkflowIdAndDeletedAtIsNull(UUID workflowId);
    Optional<TriggerEntity> findByIdAndWorkflowIdAndDeletedAtIsNull(UUID triggerId, UUID workflowId);
    Optional<TriggerEntity> findByIdAndDeletedAtIsNull(UUID triggerId);
}

