package me.razorblack.flow_backend.persistence.repository;

import me.razorblack.flow_backend.persistence.entity.NodeLogEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface NodeLogRepository extends JpaRepository<NodeLogEntity, UUID> {
    List<NodeLogEntity> findByExecutionIdOrderByCreatedAtAsc(UUID executionId);
}

