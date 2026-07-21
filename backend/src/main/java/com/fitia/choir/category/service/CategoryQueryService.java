package com.fitia.choir.category.service;

import java.util.List;

import com.fitia.choir.category.dto.CategoryResponse;
import com.fitia.choir.category.mapper.CategoryMapper;
import com.fitia.choir.category.repository.CategoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class CategoryQueryService {

    private final CategoryRepository categoryRepository;

    public CategoryQueryService(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    public List<CategoryResponse> listPublicCategories() {
        return categoryRepository.findByActiveTrueAndDeletedAtIsNullOrderByDisplayOrderAscNameAsc().stream()
                .map(CategoryMapper::toResponse)
                .toList();
    }
}

