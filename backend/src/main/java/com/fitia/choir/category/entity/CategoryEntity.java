package com.fitia.choir.category.entity;

import com.fitia.choir.common.persistence.AbstractSyncEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "categories")
public class CategoryEntity extends AbstractSyncEntity {

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, length = 140)
    private String slug;

    @Column(columnDefinition = "text")
    private String description;

    @Column(length = 80)
    private String icon;

    @Column(length = 9)
    private String color;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    @Column(nullable = false)
    private boolean active = true;

    protected CategoryEntity() {
    }

    public CategoryEntity(String name, String slug, String description, String icon, String color,
            int displayOrder, boolean active) {
        update(name, slug, description, icon, color, displayOrder, active);
    }

    public void update(String name, String slug, String description, String icon, String color,
            int displayOrder, boolean active) {
        this.name = name;
        this.slug = slug;
        this.description = description;
        this.icon = icon;
        this.color = color;
        this.displayOrder = displayOrder;
        this.active = active;
    }

    public String getName() {
        return name;
    }

    public String getSlug() {
        return slug;
    }

    public String getDescription() {
        return description;
    }

    public String getIcon() {
        return icon;
    }

    public String getColor() {
        return color;
    }

    public int getDisplayOrder() {
        return displayOrder;
    }

    public boolean isActive() {
        return active;
    }
}
