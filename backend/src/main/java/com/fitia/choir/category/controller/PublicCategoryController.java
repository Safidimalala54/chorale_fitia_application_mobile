package com.fitia.choir.category.controller;

import java.util.List;

import com.fitia.choir.category.dto.CategoryResponse;
import com.fitia.choir.category.service.CategoryQueryService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public/categories")
public class PublicCategoryController {

    private final CategoryQueryService categoryService;

    public PublicCategoryController(CategoryQueryService categoryService) {
        this.categoryService = categoryService;
    }

    @GetMapping
    public List<CategoryResponse> listCategories() {
        return categoryService.listPublicCategories();
    }
}

