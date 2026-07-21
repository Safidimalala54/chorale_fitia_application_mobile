package com.fitia.choir.song.repository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

import java.util.Optional;

import com.fitia.choir.song.entity.SongAssetEntity;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SongAssetRepository extends JpaRepository<SongAssetEntity, UUID> {

    @EntityGraph(attributePaths = "song")
    List<SongAssetEntity> findAllBySongIdInAndDeletedAtIsNull(Collection<UUID> songIds);

    @EntityGraph(attributePaths = "song")
    List<SongAssetEntity> findAllByIdIn(Collection<UUID> ids);

    @EntityGraph(attributePaths = "song")
    List<SongAssetEntity> findAllBySongIdAndDeletedAtIsNull(UUID songId);

    @EntityGraph(attributePaths = "song")
    Optional<SongAssetEntity> findByIdAndSongIdAndDeletedAtIsNull(UUID id, UUID songId);

    Optional<SongAssetEntity> findBySongIdAndAssetTypeAndDeletedAtIsNull(UUID songId,
            com.fitia.choir.song.entity.SongAssetType assetType);

    @EntityGraph(attributePaths = "song")
    Optional<SongAssetEntity> findByIdAndDeletedAtIsNull(UUID id);
}
