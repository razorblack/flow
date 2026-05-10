package me.razorblack.flow_backend.security;

import me.razorblack.flow_backend.config.FlowSecurityProperties;
import me.razorblack.flow_backend.common.exception.UnauthorizedException;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;

@Service
public class TokenService {
    private final FlowSecurityProperties securityProperties;

    public TokenService(FlowSecurityProperties securityProperties) {
        this.securityProperties = securityProperties;
    }

    public String createAccessToken(UUID userId) {
        long expiresAt = Instant.now().plusSeconds(securityProperties.getAccessTokenSeconds()).getEpochSecond();
        String payload = userId + "|" + expiresAt;
        String signature = sign(payload);
        String token = payload + "|" + signature;
        return Base64.getUrlEncoder().withoutPadding().encodeToString(token.getBytes(StandardCharsets.UTF_8));
    }

    public UUID validateAndGetUserId(String token) {
        String decoded;
        try {
            decoded = new String(Base64.getUrlDecoder().decode(token), StandardCharsets.UTF_8);
        } catch (IllegalArgumentException ex) {
            throw new UnauthorizedException("Invalid token");
        }

        String[] parts = decoded.split("\\|");
        if (parts.length != 3) {
            throw new UnauthorizedException("Invalid token");
        }

        String payload = parts[0] + "|" + parts[1];
        String expectedSignature = sign(payload);
        if (!expectedSignature.equals(parts[2])) {
            throw new UnauthorizedException("Invalid token signature");
        }

        try {
            long expiresAt = Long.parseLong(parts[1]);
            if (Instant.now().isAfter(Instant.ofEpochSecond(expiresAt))) {
                throw new UnauthorizedException("Token expired");
            }
            return UUID.fromString(parts[0]);
        } catch (IllegalArgumentException ex) {
            throw new UnauthorizedException("Invalid token");
        }
    }

    private String sign(String payload) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(securityProperties.getSecret().getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] digest = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(digest);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to sign token", ex);
        }
    }
}

