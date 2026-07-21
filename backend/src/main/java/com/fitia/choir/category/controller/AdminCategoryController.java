package com.fitia.choir.category.controller;

import java.util.List;
import java.util.UUID;

import com.fitia.choir.category.dto.AdminCategoryRequest;
import com.fitia.choir.category.dto.AdminCategoryResponse;
import com.fitia.choir.category.service.CategoryAdminService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/categories")
public class AdminCategoryController {

    private final CategoryAdminService service;

    public AdminCategoryController(CategoryAdminService service) { this.service = service; }

    @GetMapping
    List<AdminCategoryResponse> list() { return service.list(); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    AdminCategoryResponse create(@Valid @RequestBody AdminCategoryRequest request) { return service.create(request); }

    @PutMapping("/{id}")
    AdminCategoryResponse update(@PathVariable UUID id, @Valid @RequestBody AdminCategoryRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable UUID id, @RequestParam(required = false) UUID replacementCategoryId) {
        service.delete(id, replacementCategoryId);
    }
}
