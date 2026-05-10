package me.razorblack.flow_backend.service;

import me.razorblack.flow_backend.common.exception.BadRequestException;
import me.razorblack.flow_backend.common.exception.NotFoundException;
import me.razorblack.flow_backend.persistence.entity.UserEntity;
import me.razorblack.flow_backend.persistence.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.UUID;

@Service
public class UserService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public UserEntity me(UUID userId) {
        return userRepository.findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(() -> new NotFoundException("User not found"));
    }

    public UserEntity update(UUID userId, String firstName, String lastName, String avatarUrl) {
        UserEntity user = me(userId);
        if (firstName != null) {
            user.setFirstName(firstName);
        }
        if (lastName != null) {
            user.setLastName(lastName);
        }
        if (avatarUrl != null) {
            user.setAvatarUrl(avatarUrl);
        }
        return userRepository.save(user);
    }

    public void changePassword(UUID userId, String currentPassword, String newPassword) {
        UserEntity user = me(userId);
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new BadRequestException("Current password is invalid");
        }
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }

    public void delete(UUID userId) {
        UserEntity user = me(userId);
        user.setDeletedAt(Instant.now());
        userRepository.save(user);
    }
}

