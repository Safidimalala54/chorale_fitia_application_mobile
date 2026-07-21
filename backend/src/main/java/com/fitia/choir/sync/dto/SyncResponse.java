package com.fitia.choir.sync.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.fitia.choir.event.entity.ChoirEventType;
import com.fitia.choir.song.entity.SongAssetType;
import com.fitia.choir.sync.entity.SyncEntityType;

public record SyncResponse(
        long cursor,
        boolean hasMore,
        Instant serverTime,
        List<CategoryItem> categories,
        List<SongItem> songs,
        List<SongAssetItem> assets,
        List<EventItem> events,
        List<TombstoneItem> tombstones) {

    public SyncResponse {
        categories = List.copyOf(categories);
        songs = List.copyOf(songs);
        assets = List.copyOf(assets);
        events = List.copyOf(events);
        tombstones = List.copyOf(tombstones);
    }

    public record CategoryItem(
            UUID id,
            String name,
            String slug,
            String description,
            String icon,
            String color,
            int displayOrder,
            boolean active,
            long version,
            Instant updatedAt) {
    }

    public record SongItem(
            UUID id,
            String title,
            String slug,
            String composer,
            String lyrics,
            String notes,
            String coverImageUrl,
            boolean published,
            boolean offlineEnabled,
            UUID categoryId,
            long version,
            Instant createdAt,
            Instant updatedAt) {
    }

    public record SongAssetItem(
            UUID id,
            UUID songId,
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

    public record EventItem(
            UUID id,
            String title,
            ChoirEventType eventType,
            String description,
            String location,
            String color,
            String icon,
            Instant startDateTime,
            Instant endDateTime,
            boolean published,
            List<UUID> songIds,
            long version,
            Instant updatedAt) {

        public EventItem {
            songIds = List.copyOf(songIds);
        }
    }

    public record TombstoneItem(
            long revision,
            SyncEntityType entityType,
            UUID entityId,
            long version,
            Instant deletedAt) {
    }
}
