package com.fitia.choir.sync.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "sync_changes")
public class SyncChangeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long revision;

    @Enumerated(EnumType.STRING)
    @Column(name = "entity_type", nullable = false, length = 32)
    private SyncEntityType entityType;

    @Column(name = "entity_id", nullable = false)
    private UUID entityId;

    @Enumerated(EnumType.STRING)
    @Column(name = "change_type", nullable = false, length = 16)
    private SyncChangeType changeType;

    @Column(name = "entity_version", nullable = false)
    private long entityVersion;

    @Column(name = "changed_at", nullable = false)
    private Instant changedAt;

    protected SyncChangeEntity() {
    }

    public SyncChangeEntity(SyncEntityType entityType, UUID entityId, SyncChangeType changeType,
            long entityVersion) {
        this.entityType = entityType;
        this.entityId = entityId;
        this.changeType = changeType;
        this.entityVersion = entityVersion;
        this.changedAt = Instant.now();
    }

    public Long getRevision() {
        return revision;
    }

    public SyncEntityType getEntityType() {
        return entityType;
    }

    public UUID getEntityId() {
        return entityId;
    }

    public SyncChangeType getChangeType() {
        return changeType;
    }

    public long getEntityVersion() {
        return entityVersion;
    }

    public Instant getChangedAt() {
        return changedAt;
    }
}
