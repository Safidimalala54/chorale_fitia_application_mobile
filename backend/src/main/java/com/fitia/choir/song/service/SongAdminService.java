package com.fitia.choir.song.service;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.fitia.choir.audit.service.AuditService;
import com.fitia.choir.category.entity.CategoryEntity;
import com.fitia.choir.category.repository.CategoryRepository;
import com.fitia.choir.common.api.PageResponse;
import com.fitia.choir.common.exception.ConflictException;
import com.fitia.choir.common.exception.ResourceNotFoundException;
import com.fitia.choir.common.text.Slugifier;
import com.fitia.choir.song.dto.AdminSongRequest;
import com.fitia.choir.song.dto.AdminSongResponse;
import com.fitia.choir.song.entity.SongAssetEntity;
import com.fitia.choir.song.entity.SongEntity;
import com.fitia.choir.song.mapper.SongMapper;
import com.fitia.choir.song.repository.SongAssetRepository;
import com.fitia.choir.song.repository.SongRepository;
import com.fitia.choir.sync.entity.SyncEntityType;
import com.fitia.choir.sync.service.SyncChangeService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SongAdminService {

    private final SongRepository songs;
    private final SongAssetRepository assets;
    private final CategoryRepository categories;
    private final SongAssetAdminService assetService;
    private final SyncChangeService sync;
    private final AuditService audit;

    public SongAdminService(SongRepository songs, SongAssetRepository assets, CategoryRepository categories,
            SongAssetAdminService assetService, SyncChangeService sync, AuditService audit) {
        this.songs = songs;
        this.assets = assets;
        this.categories = categories;
        this.assetService = assetService;
        this.sync = sync;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminSongResponse> list(int page, int size) {
        Page<SongEntity> result = songs.findByDeletedAtIsNull(PageRequest.of(page, Math.min(size, 100),
                Sort.by(Sort.Direction.DESC, "updatedAt")));
        Map<UUID, List<SongAssetEntity>> grouped = assets.findAllBySongIdInAndDeletedAtIsNull(
                        result.getContent().stream().map(SongEntity::getId).toList()).stream()
                .collect(Collectors.groupingBy(asset -> asset.getSong().getId()));
        return PageResponse.from(result, result.getContent().stream()
                .map(song -> toResponse(song, grouped.getOrDefault(song.getId(), List.of())))
                .toList());
    }

    @Transactional(readOnly = true)
    public AdminSongResponse get(UUID id) {
        SongEntity song = getEntity(id);
        return toResponse(song, assets.findAllBySongIdAndDeletedAtIsNull(id));
    }

    @Transactional
    public AdminSongResponse create(AdminSongRequest request) {
        CategoryEntity category = getCategory(request.categoryId());
        String slug = Slugifier.slugify(request.title());
        ensureUnique(slug, null);
        SongEntity song = new SongEntity(request.title().trim(), slug, clean(request.composer()),
                clean(request.lyrics()), clean(request.notes()), request.published(), request.offlineEnabled(), category);
        song = songs.saveAndFlush(song);
        sync.upsert(SyncEntityType.SONG, song.getId(), song.getVersion());
        audit.record("SONG_CREATE", "SONG", song.getId(), Map.of("title", song.getTitle()));
        return toResponse(song, List.of());
    }

    @Transactional
    public AdminSongResponse update(UUID id, AdminSongRequest request) {
        SongEntity song = getEntity(id);
        CategoryEntity category = getCategory(request.categoryId());
        String slug = Slugifier.slugify(request.title());
        ensureUnique(slug, id);
        song.update(request.title().trim(), slug, clean(request.composer()), clean(request.lyrics()),
                clean(request.notes()), request.published(), request.offlineEnabled(), category);
        song = songs.saveAndFlush(song);
        sync.upsert(SyncEntityType.SONG, song.getId(), song.getVersion());
        audit.record("SONG_UPDATE", "SONG", song.getId(), Map.of("title", song.getTitle()));
        return toResponse(song, assets.findAllBySongIdAndDeletedAtIsNull(id));
    }

    @Transactional
    public void delete(UUID id) {
        SongEntity song = getEntity(id);
        assetService.deleteAllForSong(id);
        song.markDeleted();
        song = songs.saveAndFlush(song);
        sync.delete(SyncEntityType.SONG, song.getId(), song.getVersion());
        audit.record("SONG_DELETE", "SONG", id, Map.of("title", song.getTitle()));
    }

    private SongEntity getEntity(UUID id) {
        return songs.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Chant introuvable."));
    }

    private CategoryEntity getCategory(UUID id) {
        return categories.findByIdAndDeletedAtIsNull(id)
                .filter(CategoryEntity::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("Catégorie active introuvable."));
    }

    private void ensureUnique(String slug, UUID id) {
        boolean exists = id == null ? songs.existsBySlugAndDeletedAtIsNull(slug)
                : songs.existsBySlugAndDeletedAtIsNullAndIdNot(slug, id);
        if (exists) throw new ConflictException("Un chant portant ce titre existe déjà.");
    }

    private static AdminSongResponse toResponse(SongEntity song, List<SongAssetEntity> assets) {
        return new AdminSongResponse(song.getId(), song.getTitle(), song.getSlug(), song.getComposer(),
                song.getLyrics(), song.getNotes(), song.getCoverImageUrl(), song.isPublished(),
                song.isOfflineEnabled(), song.getCategory().getId(), song.getCategory().getName(),
                assets.stream().map(SongMapper::toAsset).toList(), song.getVersion(), song.getCreatedAt(),
                song.getUpdatedAt());
    }

    private static String clean(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
