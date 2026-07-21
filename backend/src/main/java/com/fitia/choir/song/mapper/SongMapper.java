package com.fitia.choir.song.mapper;

import java.util.List;

import com.fitia.choir.category.mapper.CategoryMapper;
import com.fitia.choir.song.dto.SongAssetResponse;
import com.fitia.choir.song.dto.SongDetailResponse;
import com.fitia.choir.song.dto.SongSummaryResponse;
import com.fitia.choir.song.entity.SongAssetEntity;
import com.fitia.choir.song.entity.SongAssetType;
import com.fitia.choir.song.entity.SongEntity;

public final class SongMapper {

    private SongMapper() {
    }

    public static SongSummaryResponse toSummary(SongEntity song, List<SongAssetEntity> assets) {
        return new SongSummaryResponse(
                song.getId(),
                song.getTitle(),
                song.getSlug(),
                song.getComposer(),
                song.getCoverImageUrl(),
                song.isOfflineEnabled(),
                CategoryMapper.toResponse(song.getCategory()),
                hasAsset(assets, SongAssetType.PARTITION_PDF),
                hasAsset(assets, SongAssetType.PLAYBACK_AUDIO),
                hasAsset(assets, SongAssetType.FULL_AUDIO),
                song.getVersion(),
                song.getCreatedAt(),
                song.getUpdatedAt());
    }

    public static SongDetailResponse toDetail(SongEntity song, List<SongAssetEntity> assets) {
        return new SongDetailResponse(
                song.getId(),
                song.getTitle(),
                song.getSlug(),
                song.getComposer(),
                song.getLyrics(),
                song.getNotes(),
                song.getCoverImageUrl(),
                song.isOfflineEnabled(),
                CategoryMapper.toResponse(song.getCategory()),
                assets.stream().map(SongMapper::toAsset).toList(),
                song.getVersion(),
                song.getCreatedAt(),
                song.getUpdatedAt());
    }

    public static SongAssetResponse toAsset(SongAssetEntity asset) {
        return new SongAssetResponse(
                asset.getId(),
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

    private static boolean hasAsset(List<SongAssetEntity> assets, SongAssetType type) {
        return assets.stream().anyMatch(asset -> asset.getAssetType() == type && !asset.isDeleted());
    }
}

