package com.fitia.choir.category.dto;

import java.time.Instant;
import java.util.UUID;

public record CategoryResponse(
        UUID id,
        String name,
        String slug,
        String description,
        String icon,
        String color,
        int displayOrder,
        boolean active,
        long version,
        Instant updatedAt,
        Instant deletedAt) {
}

