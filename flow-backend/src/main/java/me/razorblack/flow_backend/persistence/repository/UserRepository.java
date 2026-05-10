package me.razorblack.flow_backend.persistence.repository;

import me.razorblack.flow_backend.persistence.entity.UserEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<UserEntity, UUID> {
    Optional<UserEntity> findByEmailAndDeletedAtIsNull(String email);
    Optional<UserEntity> findByIdAndDeletedAtIsNull(UUID id);
    boolean existsByEmailAndDeletedAtIsNull(String email);
}

