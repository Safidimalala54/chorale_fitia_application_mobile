package com.fitia.choir.song.dto;

import java.time.Instant;
import java.util.UUID;

import com.fitia.choir.category.dto.CategoryResponse;

public record SongSummaryResponse(
        UUID id,
        String title,
        String slug,
        String composer,
        String coverImageUrl,
        boolean offlineEnabled,
        CategoryResponse category,
        boolean hasPartition,
        boolean hasPlayback,
        boolean hasFullMusic,
        long version,
        Instant createdAt,
        Instant updatedAt) {
}

