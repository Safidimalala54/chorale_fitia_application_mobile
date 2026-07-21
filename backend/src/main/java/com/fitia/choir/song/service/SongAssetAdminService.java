package com.fitia.choir.song.service;

import java.io.IOException;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import com.fitia.choir.audit.service.AuditService;
import com.fitia.choir.common.exception.ResourceNotFoundException;
import com.fitia.choir.song.dto.SongAssetResponse;
import com.fitia.choir.song.entity.SongAssetEntity;
import com.fitia.choir.song.entity.SongAssetType;
import com.fitia.choir.song.entity.SongEntity;
import com.fitia.choir.song.mapper.SongMapper;
import com.fitia.choir.song.repository.SongAssetRepository;
import com.fitia.choir.song.repository.SongRepository;
import com.fitia.choir.storage.StorageService;
import com.fitia.choir.sync.entity.SyncEntityType;
import com.fitia.choir.sync.service.SyncChangeService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

@Service
public class SongAssetAdminService {

    private final SongRepository songs;
    private final SongAssetRepository assets;
    private final AssetUploadValidator validator;
    private final StorageService storage;
    private final SyncChangeService sync;
    private final AuditService audit;

    public SongAssetAdminService(SongRepository songs, SongAssetRepository assets,
            AssetUploadValidator validator, StorageService storage, SyncChangeService sync, AuditService audit) {
        this.songs = songs;
        this.assets = assets;
        this.validator = validator;
        this.storage = storage;
        this.sync = sync;
        this.audit = audit;
    }

    @Transactional(rollbackFor = Exception.class)
    public SongAssetResponse upload(UUID songId, SongAssetType type, MultipartFile file,
            Integer durationSeconds, Integer pageCount) throws IOException {
        SongEntity song = songs.findByIdAndDeletedAtIsNull(songId)
                .orElseThrow(() -> new ResourceNotFoundException("Chant introuvable."));
        ValidatedUpload upload = validator.validate(type, file);
        String key = "songs/%s/%s/%s.%s".formatted(songId, type.name().toLowerCase(Locale.ROOT),
                UUID.randomUUID(), upload.extension());
        SongAssetEntity asset = assets.findBySongIdAndAssetTypeAndDeletedAtIsNull(songId, type).orElse(null);
        String oldKey = asset == null ? null : asset.getStorageKey();
        storage.store(key, file.getInputStream(), upload.size(), upload.mimeType());
        try {
            if (asset == null) {
                asset = new SongAssetEntity(song, type, key.substring(key.lastIndexOf('/') + 1),
                        upload.originalFileName(), upload.mimeType(), upload.size(), key, null,
                        upload.checksum(), durationSeconds, pageCount);
                asset = assets.saveAndFlush(asset);
            } else {
                asset.replace(key.substring(key.lastIndexOf('/') + 1), upload.originalFileName(),
                        upload.mimeType(), upload.size(), key, null, upload.checksum(), durationSeconds, pageCount);
                asset = assets.saveAndFlush(asset);
            }
            String publicUrl = "/api/public/assets/" + asset.getId() + "/content";
            asset.replace(asset.getFileName(), asset.getOriginalFileName(), asset.getMimeType(), asset.getFileSize(),
                    asset.getStorageKey(), publicUrl, asset.getChecksum(), asset.getDurationSeconds(), asset.getPageCount());
            asset = assets.saveAndFlush(asset);
            sync.upsert(SyncEntityType.SONG_ASSET, asset.getId(), asset.getVersion());
            if (type == SongAssetType.COVER_IMAGE) {
                song.setCoverImageUrl(publicUrl);
                song = songs.saveAndFlush(song);
                sync.upsert(SyncEntityType.SONG, song.getId(), song.getVersion());
            }
            audit.record("ASSET_UPSERT", "SONG_ASSET", asset.getId(), Map.of("songId", songId, "type", type.name()));
            scheduleSwapCleanup(key, oldKey);
            return SongMapper.toAsset(asset);
        } catch (RuntimeException exception) {
            deleteQuietly(key);
            throw exception;
        }
    }

    @Transactional
    public void delete(UUID songId, UUID assetId) {
        SongAssetEntity asset = assets.findByIdAndSongIdAndDeletedAtIsNull(assetId, songId)
                .orElseThrow(() -> new ResourceNotFoundException("Média introuvable."));
        asset.markDeleted();
        asset = assets.saveAndFlush(asset);
        sync.delete(SyncEntityType.SONG_ASSET, asset.getId(), asset.getVersion());
        if (asset.getAssetType() == SongAssetType.COVER_IMAGE) {
            SongEntity song = asset.getSong();
            song.setCoverImageUrl(null);
            song = songs.saveAndFlush(song);
            sync.upsert(SyncEntityType.SONG, song.getId(), song.getVersion());
        }
        audit.record("ASSET_DELETE", "SONG_ASSET", assetId, Map.of("songId", songId));
        deleteAfterCommit(asset.getStorageKey());
    }

    @Transactional
    public void deleteAllForSong(UUID songId) {
        assets.findAllBySongIdAndDeletedAtIsNull(songId)
                .forEach(asset -> delete(songId, asset.getId()));
    }

    private void deleteQuietly(String key) {
        try {
            storage.delete(key);
        } catch (IOException ignored) {
            // A scheduled storage reconciliation can remove orphaned objects later.
        }
    }

    private void scheduleSwapCleanup(String newKey, String oldKey) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            if (oldKey != null && !oldKey.equals(newKey)) deleteQuietly(oldKey);
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status == STATUS_COMMITTED) {
                    if (oldKey != null && !oldKey.equals(newKey)) deleteQuietly(oldKey);
                } else {
                    deleteQuietly(newKey);
                }
            }
        });
    }

    private void deleteAfterCommit(String key) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            deleteQuietly(key);
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                deleteQuietly(key);
            }
        });
    }
}
