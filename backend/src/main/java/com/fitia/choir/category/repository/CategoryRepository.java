package com.fitia.choir.category.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.fitia.choir.category.entity.CategoryEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryRepository extends JpaRepository<CategoryEntity, UUID> {

    List<CategoryEntity> findByActiveTrueAndDeletedAtIsNullOrderByDisplayOrderAscNameAsc();

    List<CategoryEntity> findAllByIdIn(Collection<UUID> ids);

    List<CategoryEntity> findByDeletedAtIsNullOrderByDisplayOrderAscNameAsc();

    Optional<CategoryEntity> findByIdAndDeletedAtIsNull(UUID id);

    boolean existsBySlugAndDeletedAtIsNullAndIdNot(String slug, UUID id);

    boolean existsBySlugAndDeletedAtIsNull(String slug);

    long countByDeletedAtIsNull();

    long countByActiveTrueAndDeletedAtIsNull();
}
