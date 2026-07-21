package com.fitia.choir.event.repository;

import java.util.List;

import com.fitia.choir.event.entity.ChoirEventEntity;
import com.fitia.choir.event.service.EventSearchCriteria;
import org.springframework.data.jpa.domain.Specification;

public final class ChoirEventSpecifications {

    private ChoirEventSpecifications() {
    }

    public static Specification<ChoirEventEntity> publicCalendar(EventSearchCriteria criteria) {
        return Specification.allOf(List.of(
                isPubliclyVisible(),
                hasType(criteria),
                overlapsRange(criteria),
                updatedSince(criteria)));
    }

    private static Specification<ChoirEventEntity> isPubliclyVisible() {
        return (root, query, builder) -> builder.and(
                builder.isTrue(root.get("published")),
                builder.isNull(root.get("deletedAt")));
    }

    private static Specification<ChoirEventEntity> hasType(EventSearchCriteria criteria) {
        return (root, query, builder) -> criteria.eventType() == null
                ? builder.conjunction()
                : builder.equal(root.get("eventType"), criteria.eventType());
    }

    private static Specification<ChoirEventEntity> overlapsRange(EventSearchCriteria criteria) {
        return (root, query, builder) -> {
            if (criteria.from() == null && criteria.to() == null) {
                return builder.conjunction();
            }
            if (criteria.from() == null) {
                return builder.lessThanOrEqualTo(root.get("startDateTime"), criteria.to());
            }
            if (criteria.to() == null) {
                return builder.greaterThanOrEqualTo(root.get("endDateTime"), criteria.from());
            }
            return builder.and(
                    builder.lessThanOrEqualTo(root.get("startDateTime"), criteria.to()),
                    builder.greaterThanOrEqualTo(root.get("endDateTime"), criteria.from()));
        };
    }

    private static Specification<ChoirEventEntity> updatedSince(EventSearchCriteria criteria) {
        return (root, query, builder) -> criteria.updatedSince() == null
                ? builder.conjunction()
                : builder.greaterThan(root.get("updatedAt"), criteria.updatedSince());
    }
}

