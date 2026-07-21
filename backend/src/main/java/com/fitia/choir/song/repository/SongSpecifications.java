package com.fitia.choir.song.repository;

import java.util.List;
import java.util.Locale;

import com.fitia.choir.song.entity.SongAssetEntity;
import com.fitia.choir.song.entity.SongAssetType;
import com.fitia.choir.song.entity.SongEntity;
import com.fitia.choir.song.service.SongSearchCriteria;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.jpa.domain.Specification;

public final class SongSpecifications {

    private SongSpecifications() {
    }

    public static Specification<SongEntity> publicCatalog(SongSearchCriteria criteria) {
        return Specification.allOf(List.of(
                isPubliclyVisible(),
                matchesSearch(criteria.search()),
                belongsToCategory(criteria.categoryId()),
                hasAsset(criteria.hasPdf(), List.of(SongAssetType.PARTITION_PDF)),
                hasAsset(criteria.hasAudio(), List.of(SongAssetType.PLAYBACK_AUDIO, SongAssetType.FULL_AUDIO)),
                updatedSince(criteria.updatedSince())));
    }

    private static Specification<SongEntity> isPubliclyVisible() {
        return (root, query, builder) -> builder.and(
                builder.isTrue(root.get("published")),
                builder.isNull(root.get("deletedAt")),
                builder.isTrue(root.get("category").get("active")),
                builder.isNull(root.get("category").get("deletedAt")));
    }

    private static Specification<SongEntity> matchesSearch(String search) {
        return (root, query, builder) -> {
            if (search == null || search.isBlank()) {
                return builder.conjunction();
            }

            String pattern = "%" + escapeLike(search.strip().toLowerCase(Locale.ROOT)) + "%";
            return builder.or(
                    builder.like(builder.lower(root.get("title")), pattern, '\\'),
                    builder.like(builder.lower(root.get("composer")), pattern, '\\'));
        };
    }

    private static Specification<SongEntity> belongsToCategory(java.util.UUID categoryId) {
        return (root, query, builder) -> categoryId == null
                ? builder.conjunction()
                : builder.equal(root.get("category").get("id"), categoryId);
    }

    private static Specification<SongEntity> hasAsset(Boolean expected, List<SongAssetType> types) {
        return (root, query, builder) -> {
            if (expected == null) {
                return builder.conjunction();
            }

            Subquery<Integer> subquery = query.subquery(Integer.class);
            Root<SongAssetEntity> asset = subquery.from(SongAssetEntity.class);
            Predicate belongsToSong = builder.equal(asset.get("song").get("id"), root.get("id"));
            Predicate active = builder.isNull(asset.get("deletedAt"));
            Predicate matchingType = asset.get("assetType").in(types);
            subquery.select(builder.literal(1)).where(belongsToSong, active, matchingType);

            Predicate exists = builder.exists(subquery);
            return expected ? exists : builder.not(exists);
        };
    }

    private static Specification<SongEntity> updatedSince(java.time.Instant updatedSince) {
        return (root, query, builder) -> updatedSince == null
                ? builder.conjunction()
                : builder.greaterThan(root.get("updatedAt"), updatedSince);
    }

    private static String escapeLike(String value) {
        return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}

