package com.fitia.choir.audit.service;

import java.util.Map;
import java.util.UUID;

import com.fitia.choir.audit.entity.AdminAuditLogEntity;
import com.fitia.choir.audit.repository.AdminAuditLogRepository;
import com.fitia.choir.user.entity.UserEntity;
import com.fitia.choir.user.repository.UserRepository;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;

@Service
public class AuditService {

    private final AdminAuditLogRepository repository;
    private final UserRepository userRepository;

    public AuditService(AdminAuditLogRepository repository, UserRepository userRepository) {
        this.repository = repository;
        this.userRepository = userRepository;
    }

    public void record(String action, String entityType, UUID entityId, Map<String, Object> metadata) {
        repository.save(new AdminAuditLogEntity(currentUser(), action, entityType, entityId, null, metadata));
    }

    public void record(UserEntity user, String action, Map<String, Object> metadata) {
        repository.save(new AdminAuditLogEntity(user, action, null, null, null, metadata));
    }

    private UserEntity currentUser() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null) {
            return null;
        }
        Object principal = authentication.getPrincipal();
        if (principal instanceof Jwt jwt) {
            try {
                return userRepository.findById(UUID.fromString(jwt.getSubject())).orElse(null);
            } catch (IllegalArgumentException ignored) {
                return null;
            }
        }
        return null;
    }
}
