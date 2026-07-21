package com.fitia.choir.song.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record AdminSongResponse(
        UUID id, String title, String slug, String composer, String lyrics, String notes,
        String coverImageUrl, boolean published, boolean offlineEnabled,
        UUID categoryId, String categoryName, List<SongAssetResponse> assets,
        long version, Instant createdAt, Instant updatedAt) {
    public AdminSongResponse { assets = List.copyOf(assets); }
}
