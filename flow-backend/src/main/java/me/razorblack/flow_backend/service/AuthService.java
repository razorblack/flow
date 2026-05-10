package me.razorblack.flow_backend.service;

import me.razorblack.flow_backend.common.exception.BadRequestException;
import me.razorblack.flow_backend.common.exception.UnauthorizedException;
import me.razorblack.flow_backend.config.FlowSecurityProperties;
import me.razorblack.flow_backend.persistence.entity.RefreshTokenEntity;
import me.razorblack.flow_backend.persistence.entity.UserEntity;
import me.razorblack.flow_backend.persistence.repository.RefreshTokenRepository;
import me.razorblack.flow_backend.persistence.repository.UserRepository;
import me.razorblack.flow_backend.security.TokenService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;
    private final FlowSecurityProperties securityProperties;

    public AuthService(
            UserRepository userRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordEncoder passwordEncoder,
            TokenService tokenService,
            FlowSecurityProperties securityProperties
    ) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenService = tokenService;
        this.securityProperties = securityProperties;
    }

    public UserEntity signup(String email, String password, String firstName, String lastName) {
        if (userRepository.existsByEmailAndDeletedAtIsNull(email)) {
            throw new BadRequestException("Email already exists");
        }
        UserEntity user = new UserEntity();
        user.setEmail(email.toLowerCase().trim());
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setFirstName(firstName);
        user.setLastName(lastName);
        user.setActive(true);
        return userRepository.save(user);
    }

    public Map<String, Object> login(String email, String password) {
        UserEntity user = userRepository.findByEmailAndDeletedAtIsNull(email.toLowerCase().trim())
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid email or password");
        }
        if (!user.isActive()) {
            throw new UnauthorizedException("Account is inactive");
        }

        String accessToken = tokenService.createAccessToken(user.getId());
        String refreshToken = UUID.randomUUID().toString();

        RefreshTokenEntity refreshTokenEntity = new RefreshTokenEntity();
        refreshTokenEntity.setUserId(user.getId());
        refreshTokenEntity.setToken(refreshToken);
        refreshTokenEntity.setExpiresAt(Instant.now().plus(securityProperties.getRefreshTokenDays(), ChronoUnit.DAYS));
        refreshTokenRepository.save(refreshTokenEntity);

        Map<String, Object> userData = new HashMap<>();
        userData.put("id", user.getId());
        userData.put("email", user.getEmail());
        userData.put("first_name", user.getFirstName());
        userData.put("last_name", user.getLastName());

        Map<String, Object> response = new HashMap<>();
        response.put("access_token", accessToken);
        response.put("refresh_token", refreshToken);
        response.put("expires_in", securityProperties.getAccessTokenSeconds());
        response.put("token_type", "Bearer");
        response.put("user", userData);
        return response;
    }

    public Map<String, Object> refresh(String refreshToken) {
        RefreshTokenEntity tokenEntity = refreshTokenRepository.findByToken(refreshToken)
                .orElseThrow(() -> new UnauthorizedException("Invalid refresh token"));
        if (tokenEntity.getRevokedAt() != null || Instant.now().isAfter(tokenEntity.getExpiresAt())) {
            throw new UnauthorizedException("Refresh token expired or revoked");
        }
        String accessToken = tokenService.createAccessToken(tokenEntity.getUserId());
        return Map.of(
                "access_token", accessToken,
                "expires_in", securityProperties.getAccessTokenSeconds(),
                "token_type", "Bearer"
        );
    }

    public void logout(String refreshToken) {
        RefreshTokenEntity tokenEntity = refreshTokenRepository.findByToken(refreshToken)
                .orElseThrow(() -> new UnauthorizedException("Invalid refresh token"));
        tokenEntity.setRevokedAt(Instant.now());
        refreshTokenRepository.save(tokenEntity);
    }

    public Map<String, Object> verify(String accessToken) {
        UUID userId = tokenService.validateAndGetUserId(accessToken);
        UserEntity user = userRepository.findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(() -> new UnauthorizedException("User not found"));
        return Map.of(
                "valid", true,
                "user_id", user.getId(),
                "email", user.getEmail()
        );
    }
}

