package com.fitia.choir.song.dto;

import java.time.Instant;
import java.util.UUID;

import com.fitia.choir.song.entity.SongAssetType;

public record SongAssetResponse(
        UUID id,
        SongAssetType assetType,
        String fileName,
        String originalFileName,
        String mimeType,
        long fileSize,
        String publicUrl,
        String checksum,
        Integer durationSeconds,
        Integer pageCount,
        long version,
        Instant updatedAt) {
}

