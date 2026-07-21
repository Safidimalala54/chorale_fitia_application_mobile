package com.fitia.choir.song.entity;

import com.fitia.choir.common.persistence.AbstractSyncEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "song_assets")
public class SongAssetEntity extends AbstractSyncEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "song_id", nullable = false)
    private SongEntity song;

    @Enumerated(EnumType.STRING)
    @Column(name = "asset_type", nullable = false, length = 32)
    private SongAssetType assetType;

    @Column(name = "file_name", nullable = false)
    private String fileName;

    @Column(name = "original_file_name", nullable = false)
    private String originalFileName;

    @Column(name = "mime_type", nullable = false, length = 120)
    private String mimeType;

    @Column(name = "file_size", nullable = false)
    private long fileSize;

    @Column(name = "storage_key", nullable = false, length = 1024)
    private String storageKey;

    @Column(name = "public_url", columnDefinition = "text")
    private String publicUrl;

    @Column(nullable = false, length = 128)
    private String checksum;

    @Column(name = "duration_seconds")
    private Integer durationSeconds;

    @Column(name = "page_count")
    private Integer pageCount;

    protected SongAssetEntity() {
    }

    public SongAssetEntity(SongEntity song, SongAssetType assetType, String fileName, String originalFileName,
            String mimeType, long fileSize, String storageKey, String publicUrl, String checksum,
            Integer durationSeconds, Integer pageCount) {
        this.song = song;
        this.assetType = assetType;
        replace(fileName, originalFileName, mimeType, fileSize, storageKey, publicUrl, checksum,
                durationSeconds, pageCount);
    }

    public void replace(String fileName, String originalFileName, String mimeType, long fileSize,
            String storageKey, String publicUrl, String checksum, Integer durationSeconds, Integer pageCount) {
        this.fileName = fileName;
        this.originalFileName = originalFileName;
        this.mimeType = mimeType;
        this.fileSize = fileSize;
        this.storageKey = storageKey;
        this.publicUrl = publicUrl;
        this.checksum = checksum;
        this.durationSeconds = durationSeconds;
        this.pageCount = pageCount;
    }

    public SongEntity getSong() {
        return song;
    }

    public SongAssetType getAssetType() {
        return assetType;
    }

    public String getFileName() {
        return fileName;
    }

    public String getOriginalFileName() {
        return originalFileName;
    }

    public String getMimeType() {
        return mimeType;
    }

    public long getFileSize() {
        return fileSize;
    }

    public String getStorageKey() {
        return storageKey;
    }

    public String getPublicUrl() {
        return publicUrl;
    }

    public String getChecksum() {
        return checksum;
    }

    public Integer getDurationSeconds() {
        return durationSeconds;
    }

    public Integer getPageCount() {
        return pageCount;
    }
}
