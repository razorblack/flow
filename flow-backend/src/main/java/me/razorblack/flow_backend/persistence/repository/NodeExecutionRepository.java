package me.razorblack.flow_backend.persistence.repository;

import me.razorblack.flow_backend.persistence.entity.NodeExecutionEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface NodeExecutionRepository extends JpaRepository<NodeExecutionEntity, UUID> {
    List<NodeExecutionEntity> findByExecutionIdOrderByCreatedAtAsc(UUID executionId);
    Optional<NodeExecutionEntity> findByExecutionIdAndNodeId(UUID executionId, String nodeId);
}

