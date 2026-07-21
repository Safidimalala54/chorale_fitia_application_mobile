package com.fitia.choir.auth.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import com.fitia.choir.audit.service.AuditService;
import com.fitia.choir.auth.dto.AuthResponse;
import com.fitia.choir.auth.dto.AuthUserResponse;
import com.fitia.choir.auth.dto.LoginRequest;
import com.fitia.choir.auth.exception.InvalidRefreshTokenException;
import com.fitia.choir.config.AuthProperties;
import com.fitia.choir.user.entity.RefreshTokenEntity;
import com.fitia.choir.user.entity.UserEntity;
import com.fitia.choir.user.repository.RefreshTokenRepository;
import com.fitia.choir.user.repository.UserRepository;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;
    private final AuthProperties properties;
    private final LoginRateLimiter rateLimiter;
    private final AuditService auditService;

    public AuthService(UserRepository userRepository, RefreshTokenRepository refreshTokenRepository,
            PasswordEncoder passwordEncoder, JwtEncoder jwtEncoder, AuthProperties properties,
            LoginRateLimiter rateLimiter, AuditService auditService) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtEncoder = jwtEncoder;
        this.properties = properties;
        this.rateLimiter = rateLimiter;
        this.auditService = auditService;
    }

    @Transactional
    public AuthResponse login(LoginRequest request, String ipAddress) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        rateLimiter.check(ipAddress, email);
        UserEntity user = userRepository.findByEmailIgnoreCase(email).orElse(null);
        if (user == null || !user.isEnabled() || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            rateLimiter.fail(ipAddress, email);
            auditService.record(user, "AUTH_LOGIN_FAILED", Map.of(
                    "email", email,
                    "ipAddress", ipAddress == null ? "unknown" : ipAddress));
            throw new BadCredentialsException("Identifiants incorrects.");
        }
        rateLimiter.succeed(ipAddress, email);
        AuthResponse response = issueTokens(user, request.rememberMe());
        auditService.record(user, "AUTH_LOGIN", Map.of("rememberMe", request.rememberMe()));
        return response;
    }

    @Transactional(readOnly = true)
    public AuthUserResponse currentUser(String subject) {
        if (subject == null || subject.isBlank()) {
            throw new BadCredentialsException("Session invalide.");
        }
        UUID userId;
        try {
            userId = UUID.fromString(subject);
        } catch (IllegalArgumentException exception) {
            throw new BadCredentialsException("Session invalide.");
        }
        UserEntity user = userRepository.findById(userId)
                .filter(UserEntity::isEnabled)
                .orElseThrow(() -> new BadCredentialsException("Session invalide."));
        return new AuthUserResponse(user.getId(), user.getEmail(), user.getRole());
    }

    @Transactional
    public AuthResponse refresh(String rawRefreshToken) {
        Instant now = Instant.now();
        RefreshTokenEntity current = refreshTokenRepository.findLockedByTokenHash(hash(rawRefreshToken))
                .orElseThrow(InvalidRefreshTokenException::new);
        if (!current.isUsableAt(now) || !current.getUser().isEnabled()) {
            throw new InvalidRefreshTokenException();
        }
        boolean remembered = Duration.between(current.getCreatedAt(), current.getExpiresAt()).toDays()
                > properties.getRefreshTokenDays();
        current.revoke();
        AuthResponse response = issueTokens(current.getUser(), remembered);
        auditService.record(current.getUser(), "AUTH_REFRESH", Map.of());
        return response;
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        refreshTokenRepository.findLockedByTokenHash(hash(rawRefreshToken)).ifPresent(token -> {
            token.revoke();
            auditService.record(token.getUser(), "AUTH_LOGOUT", Map.of());
        });
    }

    private AuthResponse issueTokens(UserEntity user, boolean remembered) {
        Instant now = Instant.now();
        Duration accessDuration = Duration.ofMinutes(Math.max(1, properties.getAccessTokenMinutes()));
        Instant accessExpiresAt = now.plus(accessDuration);
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(properties.getIssuer())
                .issuedAt(now)
                .expiresAt(accessExpiresAt)
                .subject(user.getId().toString())
                .claim("email", user.getEmail())
                .claim("roles", List.of(user.getRole().name()))
                .build();
        String accessToken = jwtEncoder.encode(JwtEncoderParameters.from(claims)).getTokenValue();

        byte[] tokenBytes = new byte[32];
        RANDOM.nextBytes(tokenBytes);
        String refreshToken = Base64.getUrlEncoder().withoutPadding().encodeToString(tokenBytes);
        long refreshDays = Math.max(1,
                remembered ? properties.getRememberedRefreshTokenDays() : properties.getRefreshTokenDays());
        refreshTokenRepository.save(new RefreshTokenEntity(user, hash(refreshToken), now.plus(Duration.ofDays(refreshDays))));

        return new AuthResponse(
                accessToken,
                refreshToken,
                "Bearer",
                accessDuration.toSeconds(),
                new AuthUserResponse(user.getId(), user.getEmail(), user.getRole()));
    }

    private static String hash(String rawToken) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return java.util.HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 indisponible", exception);
        }
    }
}
