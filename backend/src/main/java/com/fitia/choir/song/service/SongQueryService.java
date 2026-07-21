package com.fitia.choir.song.service;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.fitia.choir.common.api.PageResponse;
import com.fitia.choir.common.exception.ResourceNotFoundException;
import com.fitia.choir.song.dto.SongDetailResponse;
import com.fitia.choir.song.dto.SongSummaryResponse;
import com.fitia.choir.song.entity.SongAssetEntity;
import com.fitia.choir.song.entity.SongEntity;
import com.fitia.choir.song.mapper.SongMapper;
import com.fitia.choir.song.repository.SongAssetRepository;
import com.fitia.choir.song.repository.SongRepository;
import com.fitia.choir.song.repository.SongSpecifications;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class SongQueryService {

    private final SongRepository songRepository;
    private final SongAssetRepository assetRepository;

    public SongQueryService(SongRepository songRepository, SongAssetRepository assetRepository) {
        this.songRepository = songRepository;
        this.assetRepository = assetRepository;
    }

    public PageResponse<SongSummaryResponse> listPublicSongs(
            SongSearchCriteria criteria,
            SongSort sort,
            int page,
            int size) {
        PageRequest pageable = PageRequest.of(page, size, sort.toSort());
        Page<SongEntity> songs = songRepository.findAll(SongSpecifications.publicCatalog(criteria), pageable);
        Map<UUID, List<SongAssetEntity>> assetsBySong = loadAssetsBySong(
                songs.getContent().stream().map(SongEntity::getId).toList());

        List<SongSummaryResponse> items = songs.getContent().stream()
                .map(song -> SongMapper.toSummary(song, assetsBySong.getOrDefault(song.getId(), List.of())))
                .toList();
        return PageResponse.from(songs, items);
    }

    public SongDetailResponse getPublicSong(UUID id) {
        SongEntity song = songRepository.findByIdAndPublishedTrueAndDeletedAtIsNull(id)
                .filter(entity -> entity.getCategory().isActive() && !entity.getCategory().isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Chanson introuvable"));
        List<SongAssetEntity> assets = assetRepository.findAllBySongIdInAndDeletedAtIsNull(List.of(id));
        return SongMapper.toDetail(song, assets);
    }

    private Map<UUID, List<SongAssetEntity>> loadAssetsBySong(Collection<UUID> songIds) {
        if (songIds.isEmpty()) {
            return Map.of();
        }
        return assetRepository.findAllBySongIdInAndDeletedAtIsNull(songIds).stream()
                .collect(Collectors.groupingBy(asset -> asset.getSong().getId()));
    }
}

