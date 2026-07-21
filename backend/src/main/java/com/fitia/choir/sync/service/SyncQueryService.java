package com.fitia.choir.sync.service;

import java.time.Instant;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import com.fitia.choir.category.entity.CategoryEntity;
import com.fitia.choir.category.repository.CategoryRepository;
import com.fitia.choir.event.entity.ChoirEventEntity;
import com.fitia.choir.event.mapper.ChoirEventMapper;
import com.fitia.choir.event.repository.ChoirEventRepository;
import com.fitia.choir.song.entity.SongAssetEntity;
import com.fitia.choir.song.entity.SongEntity;
import com.fitia.choir.song.repository.SongAssetRepository;
import com.fitia.choir.song.repository.SongRepository;
import com.fitia.choir.sync.dto.SyncResponse;
import com.fitia.choir.sync.entity.SyncChangeEntity;
import com.fitia.choir.sync.entity.SyncChangeType;
import com.fitia.choir.sync.entity.SyncEntityType;
import com.fitia.choir.sync.repository.SyncChangeRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class SyncQueryService {

    private final SyncChangeRepository changeRepository;
    private final CategoryRepository categoryRepository;
    private final SongRepository songRepository;
    private final SongAssetRepository assetRepository;
    private final ChoirEventRepository eventRepository;

    public SyncQueryService(
            SyncChangeRepository changeRepository,
            CategoryRepository categoryRepository,
            SongRepository songRepository,
            SongAssetRepository assetRepository,
            ChoirEventRepository eventRepository) {
        this.changeRepository = changeRepository;
        this.categoryRepository = categoryRepository;
        this.songRepository = songRepository;
        this.assetRepository = assetRepository;
        this.eventRepository = eventRepository;
    }

    public SyncResponse synchronize(long cursor, int limit) {
        Page<SyncChangeEntity> page = changeRepository.findByRevisionGreaterThanOrderByRevisionAsc(
                cursor,
                PageRequest.of(0, limit));
        List<SyncChangeEntity> changes = page.getContent();
        long nextCursor = changes.isEmpty() ? cursor : changes.getLast().getRevision();
        Collection<SyncChangeEntity> latestChanges = deduplicate(changes).values();

        List<CategoryEntity> categories = categoryRepository.findAllByIdIn(
                upsertIds(latestChanges, SyncEntityType.CATEGORY));
        List<SongEntity> songs = songRepository.findAllByIdIn(
                upsertIds(latestChanges, SyncEntityType.SONG));
        List<SongAssetEntity> assets = assetRepository.findAllByIdIn(
                upsertIds(latestChanges, SyncEntityType.SONG_ASSET));
        List<ChoirEventEntity> events = eventRepository.findAllByIdIn(
                upsertIds(latestChanges, SyncEntityType.CHOIR_EVENT));

        List<SyncResponse.TombstoneItem> tombstones = latestChanges.stream()
                .filter(change -> change.getChangeType() == SyncChangeType.DELETE)
                .map(change -> new SyncResponse.TombstoneItem(
                        change.getRevision(),
                        change.getEntityType(),
                        change.getEntityId(),
                        change.getEntityVersion(),
                        change.getChangedAt()))
                .toList();

        return new SyncResponse(
                nextCursor,
                page.hasNext(),
                Instant.now(),
                categories.stream().filter(category -> !category.isDeleted()).map(this::toCategoryItem).toList(),
                songs.stream().filter(song -> !song.isDeleted()).map(this::toSongItem).toList(),
                assets.stream().filter(asset -> !asset.isDeleted()).map(this::toAssetItem).toList(),
                events.stream().filter(event -> !event.isDeleted()).map(this::toEventItem).toList(),
                tombstones);
    }

    private Map<EntityKey, SyncChangeEntity> deduplicate(List<SyncChangeEntity> changes) {
        Map<EntityKey, SyncChangeEntity> latest = new LinkedHashMap<>();
        for (SyncChangeEntity change : changes) {
            EntityKey key = new EntityKey(change.getEntityType(), change.getEntityId());
            latest.remove(key);
            latest.put(key, change);
        }
        return latest;
    }

    private Set<UUID> upsertIds(Collection<SyncChangeEntity> changes, SyncEntityType type) {
        return changes.stream()
                .filter(change -> change.getEntityType() == type)
                .filter(change -> change.getChangeType() == SyncChangeType.UPSERT)
                .map(SyncChangeEntity::getEntityId)
                .collect(Collectors.toSet());
    }

    private SyncResponse.CategoryItem toCategoryItem(CategoryEntity category) {
        return new SyncResponse.CategoryItem(
                category.getId(),
                category.getName(),
                category.getSlug(),
                category.getDescription(),
                category.getIcon(),
                category.getColor(),
                category.getDisplayOrder(),
                category.isActive(),
                category.getVersion(),
                category.getUpdatedAt());
    }

    private SyncResponse.SongItem toSongItem(SongEntity song) {
        return new SyncResponse.SongItem(
                song.getId(),
                song.getTitle(),
                song.getSlug(),
                song.getComposer(),
                song.getLyrics(),
                song.getNotes(),
                song.getCoverImageUrl(),
                song.isPublished(),
                song.isOfflineEnabled(),
                song.getCategory().getId(),
                song.getVersion(),
                song.getCreatedAt(),
                song.getUpdatedAt());
    }

    private SyncResponse.SongAssetItem toAssetItem(SongAssetEntity asset) {
        return new SyncResponse.SongAssetItem(
                asset.getId(),
                asset.getSong().getId(),
                asset.getAssetType(),
                asset.getFileName(),
                asset.getOriginalFileName(),
                asset.getMimeType(),
                asset.getFileSize(),
                asset.getPublicUrl(),
                asset.getChecksum(),
                asset.getDurationSeconds(),
                asset.getPageCount(),
                asset.getVersion(),
                asset.getUpdatedAt());
    }

    private SyncResponse.EventItem toEventItem(ChoirEventEntity event) {
        return new SyncResponse.EventItem(
                event.getId(),
                event.getTitle(),
                event.getEventType(),
                event.getDescription(),
                event.getLocation(),
                event.getColor(),
                event.getIcon(),
                event.getStartDateTime(),
                event.getEndDateTime(),
                event.isPublished(),
                event.getSongs().stream()
                        .filter(ChoirEventMapper::isPubliclyAvailable)
                        .map(SongEntity::getId)
                        .toList(),
                event.getVersion(),
                event.getUpdatedAt());
    }

    private record EntityKey(SyncEntityType type, UUID id) {
    }
}
