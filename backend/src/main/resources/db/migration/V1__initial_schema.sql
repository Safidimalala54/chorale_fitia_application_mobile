CREATE TABLE app_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(320) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_app_users_role CHECK (role IN ('ADMIN', 'SUPER_ADMIN'))
);

CREATE UNIQUE INDEX uk_app_users_email_ci ON app_users (lower(email));

CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(120) NOT NULL,
    slug VARCHAR(140) NOT NULL,
    description TEXT,
    icon VARCHAR(80),
    color VARCHAR(9),
    display_order INTEGER NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT ck_categories_display_order CHECK (display_order >= 0),
    CONSTRAINT ck_categories_color CHECK (color IS NULL OR color ~ '^#[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?$')
);

CREATE UNIQUE INDEX uk_categories_slug_active
    ON categories (slug)
    WHERE deleted_at IS NULL;
CREATE INDEX idx_categories_sync ON categories (updated_at, id);
CREATE INDEX idx_categories_display ON categories (active, display_order, name);

CREATE TABLE songs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(240) NOT NULL,
    slug VARCHAR(280) NOT NULL,
    composer VARCHAR(240),
    lyrics TEXT,
    notes TEXT,
    cover_image_url TEXT,
    published BOOLEAN NOT NULL DEFAULT FALSE,
    offline_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    category_id UUID NOT NULL REFERENCES categories (id),
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX uk_songs_slug_active
    ON songs (slug)
    WHERE deleted_at IS NULL;
CREATE INDEX idx_songs_public_catalog ON songs (published, category_id, title);
CREATE INDEX idx_songs_created_at ON songs (created_at DESC);
CREATE INDEX idx_songs_sync ON songs (updated_at, id);

CREATE TABLE song_assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    song_id UUID NOT NULL REFERENCES songs (id) ON DELETE CASCADE,
    asset_type VARCHAR(32) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    original_file_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(120) NOT NULL,
    file_size BIGINT NOT NULL,
    storage_key VARCHAR(1024) NOT NULL,
    public_url TEXT,
    checksum VARCHAR(128) NOT NULL,
    duration_seconds INTEGER,
    page_count INTEGER,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT ck_song_assets_type CHECK (
        asset_type IN ('COVER_IMAGE', 'PARTITION_PDF', 'PLAYBACK_AUDIO', 'FULL_AUDIO')
    ),
    CONSTRAINT ck_song_assets_file_size CHECK (file_size > 0),
    CONSTRAINT ck_song_assets_duration CHECK (duration_seconds IS NULL OR duration_seconds >= 0),
    CONSTRAINT ck_song_assets_page_count CHECK (page_count IS NULL OR page_count > 0)
);

CREATE UNIQUE INDEX uk_song_assets_type_active
    ON song_assets (song_id, asset_type)
    WHERE deleted_at IS NULL;
CREATE INDEX idx_song_assets_sync ON song_assets (updated_at, id);

CREATE TABLE choir_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(240) NOT NULL,
    event_type VARCHAR(40) NOT NULL,
    description TEXT,
    location VARCHAR(300),
    color VARCHAR(9),
    icon VARCHAR(80),
    start_date_time TIMESTAMPTZ NOT NULL,
    end_date_time TIMESTAMPTZ NOT NULL,
    published BOOLEAN NOT NULL DEFAULT FALSE,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT ck_choir_events_type CHECK (
        event_type IN ('GENERAL_REHEARSAL', 'SECTION_REHEARSAL', 'MASS', 'CONCERT', 'MEETING', 'TRAVEL', 'OTHER')
    ),
    CONSTRAINT ck_choir_events_dates CHECK (end_date_time >= start_date_time),
    CONSTRAINT ck_choir_events_color CHECK (color IS NULL OR color ~ '^#[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?$')
);

CREATE INDEX idx_choir_events_public_calendar
    ON choir_events (published, start_date_time, end_date_time);
CREATE INDEX idx_choir_events_sync ON choir_events (updated_at, id);

CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES app_users (id) ON DELETE CASCADE,
    token_hash VARCHAR(128) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_refresh_tokens_hash UNIQUE (token_hash)
);

CREATE INDEX idx_refresh_tokens_user ON refresh_tokens (user_id, expires_at);

CREATE TABLE sync_changes (
    revision BIGSERIAL PRIMARY KEY,
    entity_type VARCHAR(32) NOT NULL,
    entity_id UUID NOT NULL,
    change_type VARCHAR(16) NOT NULL,
    entity_version BIGINT NOT NULL,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_sync_changes_entity_type CHECK (
        entity_type IN ('CATEGORY', 'SONG', 'SONG_ASSET', 'CHOIR_EVENT')
    ),
    CONSTRAINT ck_sync_changes_type CHECK (change_type IN ('UPSERT', 'DELETE'))
);

CREATE INDEX idx_sync_changes_cursor ON sync_changes (revision, entity_type);
CREATE INDEX idx_sync_changes_entity ON sync_changes (entity_type, entity_id, revision DESC);

CREATE TABLE admin_audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES app_users (id) ON DELETE SET NULL,
    action VARCHAR(80) NOT NULL,
    entity_type VARCHAR(80),
    entity_id UUID,
    request_id VARCHAR(100),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_admin_audit_logs_user ON admin_audit_logs (user_id, occurred_at DESC);
CREATE INDEX idx_admin_audit_logs_entity ON admin_audit_logs (entity_type, entity_id, occurred_at DESC);
