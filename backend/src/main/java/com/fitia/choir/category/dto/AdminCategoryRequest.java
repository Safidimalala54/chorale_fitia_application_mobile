package com.fitia.choir.category.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AdminCategoryRequest(
        @NotBlank @Size(max = 120) String name,
        @Size(max = 5000) String description,
        @Size(max = 80) String icon,
        @Pattern(regexp = "^#[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?$", message = "doit être une couleur hexadécimale") String color,
        @Min(0) int displayOrder,
        boolean active) {
}
