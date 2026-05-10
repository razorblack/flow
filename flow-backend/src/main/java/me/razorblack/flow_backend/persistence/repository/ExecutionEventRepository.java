package me.razorblack.flow_backend.persistence.repository;

import me.razorblack.flow_backend.persistence.entity.ExecutionEventEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ExecutionEventRepository extends JpaRepository<ExecutionEventEntity, UUID> {
}

