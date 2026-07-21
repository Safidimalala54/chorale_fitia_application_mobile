package com.fitia.choir.song.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.fitia.choir.song.entity.SongEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.domain.Specification;

public interface SongRepository extends JpaRepository<SongEntity, UUID>, JpaSpecificationExecutor<SongEntity> {

    @EntityGraph(attributePaths = "category")
    Page<SongEntity> findAll(Specification<SongEntity> specification, Pageable pageable);

    @EntityGraph(attributePaths = "category")
    Optional<SongEntity> findByIdAndPublishedTrueAndDeletedAtIsNull(UUID id);

    @EntityGraph(attributePaths = "category")
    List<SongEntity> findAllByIdIn(Collection<UUID> ids);

    @EntityGraph(attributePaths = "category")
    Page<SongEntity> findByDeletedAtIsNull(Pageable pageable);

    @EntityGraph(attributePaths = "category")
    Optional<SongEntity> findByIdAndDeletedAtIsNull(UUID id);

    List<SongEntity> findByCategoryIdAndDeletedAtIsNull(UUID categoryId);

    long countByCategoryIdAndDeletedAtIsNull(UUID categoryId);

    long countByDeletedAtIsNull();

    long countByPublishedTrueAndDeletedAtIsNull();

    boolean existsBySlugAndDeletedAtIsNullAndIdNot(String slug, UUID id);

    boolean existsBySlugAndDeletedAtIsNull(String slug);
}
