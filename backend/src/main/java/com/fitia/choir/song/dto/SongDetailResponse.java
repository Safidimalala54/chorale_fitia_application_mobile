package com.fitia.choir.song.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.fitia.choir.category.dto.CategoryResponse;

public record SongDetailResponse(
        UUID id,
        String title,
        String slug,
        String composer,
        String lyrics,
        String notes,
        String coverImageUrl,
        boolean offlineEnabled,
        CategoryResponse category,
        List<SongAssetResponse> assets,
        long version,
        Instant createdAt,
        Instant updatedAt) {

    public SongDetailResponse {
        assets = List.copyOf(assets);
    }
}

