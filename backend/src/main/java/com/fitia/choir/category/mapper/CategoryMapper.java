package com.fitia.choir.category.mapper;

import com.fitia.choir.category.dto.CategoryResponse;
import com.fitia.choir.category.entity.CategoryEntity;

public final class CategoryMapper {

    private CategoryMapper() {
    }

    public static CategoryResponse toResponse(CategoryEntity category) {
        return new CategoryResponse(
                category.getId(),
                category.getName(),
                category.getSlug(),
                category.getDescription(),
                category.getIcon(),
                category.getColor(),
                category.getDisplayOrder(),
                category.isActive(),
                category.getVersion(),
                category.getUpdatedAt(),
                category.getDeletedAt());
    }
}

