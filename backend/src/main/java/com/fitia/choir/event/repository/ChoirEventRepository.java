package com.fitia.choir.event.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.fitia.choir.event.entity.ChoirEventEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;

public interface ChoirEventRepository
        extends JpaRepository<ChoirEventEntity, UUID>, JpaSpecificationExecutor<ChoirEventEntity> {

    @EntityGraph(attributePaths = { "songs", "songs.category" })
    Optional<ChoirEventEntity> findByIdAndPublishedTrueAndDeletedAtIsNull(UUID id);

    @EntityGraph(attributePaths = { "songs", "songs.category" })
    List<ChoirEventEntity> findAllByIdIn(Collection<UUID> ids);

    Page<ChoirEventEntity> findByDeletedAtIsNull(Pageable pageable);

    @EntityGraph(attributePaths = { "songs", "songs.category" })
    Optional<ChoirEventEntity> findByIdAndDeletedAtIsNull(UUID id);

    long countByDeletedAtIsNull();

    long countByPublishedTrueAndDeletedAtIsNull();

    long countByPublishedTrueAndDeletedAtIsNullAndStartDateTimeAfter(java.time.Instant instant);
}
