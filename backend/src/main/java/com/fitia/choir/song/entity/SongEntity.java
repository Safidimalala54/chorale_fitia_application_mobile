package com.fitia.choir.song.entity;

import com.fitia.choir.category.entity.CategoryEntity;
import com.fitia.choir.common.persistence.AbstractSyncEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "songs")
public class SongEntity extends AbstractSyncEntity {

    @Column(nullable = false, length = 240)
    private String title;

    @Column(nullable = false, length = 280)
    private String slug;

    @Column(length = 240)
    private String composer;

    @Column(columnDefinition = "text")
    private String lyrics;

    @Column(columnDefinition = "text")
    private String notes;

    @Column(name = "cover_image_url", columnDefinition = "text")
    private String coverImageUrl;

    @Column(nullable = false)
    private boolean published;

    @Column(name = "offline_enabled", nullable = false)
    private boolean offlineEnabled;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private CategoryEntity category;

    protected SongEntity() {
    }

    public SongEntity(String title, String slug, String composer, String lyrics, String notes,
            boolean published, boolean offlineEnabled, CategoryEntity category) {
        update(title, slug, composer, lyrics, notes, published, offlineEnabled, category);
    }

    public void update(String title, String slug, String composer, String lyrics, String notes,
            boolean published, boolean offlineEnabled, CategoryEntity category) {
        this.title = title;
        this.slug = slug;
        this.composer = composer;
        this.lyrics = lyrics;
        this.notes = notes;
        this.published = published;
        this.offlineEnabled = offlineEnabled;
        this.category = category;
    }

    public void changeCategory(CategoryEntity category) {
        this.category = category;
    }

    public void setCoverImageUrl(String coverImageUrl) {
        this.coverImageUrl = coverImageUrl;
    }

    public String getTitle() {
        return title;
    }

    public String getSlug() {
        return slug;
    }

    public String getComposer() {
        return composer;
    }

    public String getLyrics() {
        return lyrics;
    }

    public String getNotes() {
        return notes;
    }

    public String getCoverImageUrl() {
        return coverImageUrl;
    }

    public boolean isPublished() {
        return published;
    }

    public boolean isOfflineEnabled() {
        return offlineEnabled;
    }

    public CategoryEntity getCategory() {
        return category;
    }
}
