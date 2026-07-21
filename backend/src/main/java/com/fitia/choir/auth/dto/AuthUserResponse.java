package com.fitia.choir.auth.dto;

import java.util.UUID;

import com.fitia.choir.user.entity.UserRole;

public record AuthUserResponse(UUID id, String email, UserRole role) {
}
