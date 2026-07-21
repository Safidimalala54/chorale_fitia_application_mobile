package com.fitia.choir.category.service;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.fitia.choir.audit.service.AuditService;
import com.fitia.choir.category.dto.AdminCategoryRequest;
import com.fitia.choir.category.dto.AdminCategoryResponse;
import com.fitia.choir.category.entity.CategoryEntity;
import com.fitia.choir.category.repository.CategoryRepository;
import com.fitia.choir.common.exception.ConflictException;
import com.fitia.choir.common.exception.ResourceNotFoundException;
import com.fitia.choir.common.text.Slugifier;
import com.fitia.choir.song.entity.SongEntity;
import com.fitia.choir.song.repository.SongRepository;
import com.fitia.choir.sync.entity.SyncEntityType;
import com.fitia.choir.sync.service.SyncChangeService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CategoryAdminService {

    private final CategoryRepository categories;
    private final SongRepository songs;
    private final SyncChangeService sync;
    private final AuditService audit;

    public CategoryAdminService(CategoryRepository categories, SongRepository songs,
            SyncChangeService sync, AuditService audit) {
        this.categories = categories;
        this.songs = songs;
        this.sync = sync;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public List<AdminCategoryResponse> list() {
        return categories.findByDeletedAtIsNullOrderByDisplayOrderAscNameAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public AdminCategoryResponse create(AdminCategoryRequest request) {
        String slug = Slugifier.slugify(request.name());
        ensureUnique(slug, null);
        CategoryEntity category = new CategoryEntity(request.name().trim(), slug, clean(request.description()),
                clean(request.icon()), clean(request.color()), request.displayOrder(), request.active());
        category = categories.saveAndFlush(category);
        sync.upsert(SyncEntityType.CATEGORY, category.getId(), category.getVersion());
        audit.record("CATEGORY_CREATE", "CATEGORY", category.getId(), Map.of("name", category.getName()));
        return toResponse(category);
    }

    @Transactional
    public AdminCategoryResponse update(UUID id, AdminCategoryRequest request) {
        CategoryEntity category = get(id);
        String slug = Slugifier.slugify(request.name());
        ensureUnique(slug, id);
        category.update(request.name().trim(), slug, clean(request.description()), clean(request.icon()),
                clean(request.color()), request.displayOrder(), request.active());
        category = categories.saveAndFlush(category);
        sync.upsert(SyncEntityType.CATEGORY, category.getId(), category.getVersion());
        audit.record("CATEGORY_UPDATE", "CATEGORY", category.getId(), Map.of("name", category.getName()));
        return toResponse(category);
    }

    @Transactional
    public void delete(UUID id, UUID replacementCategoryId) {
        CategoryEntity category = get(id);
        List<SongEntity> assignedSongs = songs.findByCategoryIdAndDeletedAtIsNull(id);
        if (!assignedSongs.isEmpty()) {
            if (replacementCategoryId == null) {
                throw new ConflictException("Cette catégorie contient des chants. Choisissez une catégorie de remplacement.");
            }
            if (id.equals(replacementCategoryId)) {
                throw new IllegalArgumentException("La catégorie de remplacement doit être différente.");
            }
            CategoryEntity replacement = get(replacementCategoryId);
            if (!replacement.isActive()) {
                throw new ConflictException("La catégorie de remplacement doit être active.");
            }
            for (SongEntity song : assignedSongs) {
                song.changeCategory(replacement);
                SongEntity saved = songs.saveAndFlush(song);
                sync.upsert(SyncEntityType.SONG, saved.getId(), saved.getVersion());
            }
        }
        category.markDeleted();
        category = categories.saveAndFlush(category);
        sync.delete(SyncEntityType.CATEGORY, category.getId(), category.getVersion());
        audit.record("CATEGORY_DELETE", "CATEGORY", category.getId(), Map.of("movedSongs", assignedSongs.size()));
    }

    private CategoryEntity get(UUID id) {
        return categories.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Catégorie introuvable."));
    }

    private void ensureUnique(String slug, UUID id) {
        boolean exists = id == null ? categories.existsBySlugAndDeletedAtIsNull(slug)
                : categories.existsBySlugAndDeletedAtIsNullAndIdNot(slug, id);
        if (exists) throw new ConflictException("Une catégorie portant ce nom existe déjà.");
    }

    private AdminCategoryResponse toResponse(CategoryEntity category) {
        return new AdminCategoryResponse(category.getId(), category.getName(), category.getSlug(),
                category.getDescription(), category.getIcon(), category.getColor(), category.getDisplayOrder(),
                category.isActive(), songs.countByCategoryIdAndDeletedAtIsNull(category.getId()),
                category.getVersion(), category.getCreatedAt(), category.getUpdatedAt());
    }

    private static String clean(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
