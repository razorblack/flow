package me.razorblack.flow_backend.persistence.repository;

import me.razorblack.flow_backend.persistence.entity.WorkflowEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface WorkflowRepository extends JpaRepository<WorkflowEntity, UUID> {
    List<WorkflowEntity> findByUserIdAndDeletedAtIsNullOrderByCreatedAtDesc(UUID userId);
    Optional<WorkflowEntity> findByIdAndUserIdAndDeletedAtIsNull(UUID id, UUID userId);
}

