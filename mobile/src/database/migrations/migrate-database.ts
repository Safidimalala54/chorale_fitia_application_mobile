import type { SQLiteDatabase } from 'expo-sqlite';

import { DATABASE_VERSION, SYNC_SCOPE } from '@/database/constants';

type UserVersionRow = {
  user_version: number;
};

export async function migrateDatabase(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');

  const versionRow = await db.getFirstAsync<UserVersionRow>('PRAGMA user_version');
  const currentVersion = versionRow?.user_version ?? 0;

  if (currentVersion > DATABASE_VERSION) {
    throw new Error('La base locale a été créée par une version plus récente de FITIA Chorale.');
  }

  if (currentVersion === 0) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        slug TEXT NOT NULL,
        description TEXT,
        icon TEXT,
        color TEXT,
        display_order INTEGER NOT NULL DEFAULT 0,
        active INTEGER NOT NULL DEFAULT 1,
        version INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );

      CREATE UNIQUE INDEX IF NOT EXISTS idx_categories_slug ON categories(slug);
      CREATE INDEX IF NOT EXISTS idx_categories_order ON categories(active, display_order, name);

      CREATE TABLE IF NOT EXISTS songs (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        slug TEXT NOT NULL,
        composer TEXT,
        lyrics TEXT,
        notes TEXT,
        cover_image_url TEXT,
        published INTEGER NOT NULL DEFAULT 1,
        offline_enabled INTEGER NOT NULL DEFAULT 0,
        category_id TEXT NOT NULL,
        version INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE UNIQUE INDEX IF NOT EXISTS idx_songs_slug ON songs(slug);
      CREATE INDEX IF NOT EXISTS idx_songs_category ON songs(category_id, published);
      CREATE INDEX IF NOT EXISTS idx_songs_title ON songs(title);
      CREATE INDEX IF NOT EXISTS idx_songs_updated ON songs(updated_at);

      CREATE TABLE IF NOT EXISTS song_assets (
        id TEXT PRIMARY KEY NOT NULL,
        song_id TEXT NOT NULL,
        asset_type TEXT NOT NULL,
        file_name TEXT NOT NULL,
        original_file_name TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        file_size INTEGER NOT NULL,
        public_url TEXT,
        checksum TEXT NOT NULL,
        duration_seconds INTEGER,
        page_count INTEGER,
        version INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_song_assets_song ON song_assets(song_id, asset_type);

      CREATE TABLE IF NOT EXISTS choir_events (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        event_type TEXT NOT NULL,
        description TEXT,
        location TEXT,
        color TEXT,
        icon TEXT,
        start_date_time TEXT NOT NULL,
        end_date_time TEXT NOT NULL,
        published INTEGER NOT NULL DEFAULT 1,
        version INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_events_start ON choir_events(published, start_date_time);

      CREATE TABLE IF NOT EXISTS choir_event_songs (
        event_id TEXT NOT NULL,
        song_id TEXT NOT NULL,
        display_order INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (event_id, song_id),
        FOREIGN KEY (event_id) REFERENCES choir_events(id) ON DELETE CASCADE,
        FOREIGN KEY (song_id) REFERENCES songs(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_event_songs_song ON choir_event_songs(song_id);

      CREATE TABLE IF NOT EXISTS favorites (
        song_id TEXT PRIMARY KEY NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS downloaded_files (
        asset_id TEXT PRIMARY KEY NOT NULL,
        song_id TEXT NOT NULL,
        asset_type TEXT NOT NULL,
        display_name TEXT NOT NULL DEFAULT '',
        mime_type TEXT NOT NULL DEFAULT 'application/octet-stream',
        local_path TEXT,
        remote_url TEXT,
        checksum TEXT NOT NULL,
        file_size INTEGER NOT NULL,
        downloaded_at TEXT,
        remote_version INTEGER NOT NULL,
        status TEXT NOT NULL CHECK(status IN ('NOT_DOWNLOADED', 'DOWNLOADING', 'DOWNLOADED', 'OUTDATED', 'FAILED')),
        bytes_written INTEGER NOT NULL DEFAULT 0,
        total_bytes INTEGER NOT NULL DEFAULT 0,
        resume_data TEXT,
        error TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_downloaded_files_status ON downloaded_files(status);
      CREATE INDEX IF NOT EXISTS idx_downloaded_files_song ON downloaded_files(song_id);

      CREATE TABLE IF NOT EXISTS sync_metadata (
        scope TEXT PRIMARY KEY NOT NULL,
        cursor INTEGER NOT NULL DEFAULT 0 CHECK(cursor >= 0),
        last_successful_sync_at TEXT,
        last_attempt_at TEXT,
        server_time TEXT,
        last_error TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS pending_actions (
        id TEXT PRIMARY KEY NOT NULL,
        action_type TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id TEXT,
        payload_json TEXT,
        status TEXT NOT NULL DEFAULT 'PENDING',
        attempts INTEGER NOT NULL DEFAULT 0,
        last_error TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_pending_actions_status ON pending_actions(status, created_at);
    `);

    const now = new Date().toISOString();
    await db.runAsync(
      `INSERT OR IGNORE INTO sync_metadata (scope, cursor, updated_at) VALUES (?, 0, ?)`,
      SYNC_SCOPE,
      now,
    );
    await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
  }

  if (currentVersion === 1) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        ALTER TABLE downloaded_files ADD COLUMN display_name TEXT NOT NULL DEFAULT '';
        ALTER TABLE downloaded_files ADD COLUMN mime_type TEXT NOT NULL DEFAULT 'application/octet-stream';
        ALTER TABLE downloaded_files ADD COLUMN bytes_written INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE downloaded_files ADD COLUMN total_bytes INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE downloaded_files ADD COLUMN resume_data TEXT;
        CREATE TABLE IF NOT EXISTS choir_event_songs (
          event_id TEXT NOT NULL,
          song_id TEXT NOT NULL,
          display_order INTEGER NOT NULL DEFAULT 0,
          PRIMARY KEY (event_id, song_id),
          FOREIGN KEY (event_id) REFERENCES choir_events(id) ON DELETE CASCADE,
          FOREIGN KEY (song_id) REFERENCES songs(id) ON DELETE CASCADE
        );
        CREATE INDEX IF NOT EXISTS idx_event_songs_song ON choir_event_songs(song_id);
        PRAGMA user_version = 3;
      `);
    });
  }

  if (currentVersion === 2) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS choir_event_songs (
          event_id TEXT NOT NULL,
          song_id TEXT NOT NULL,
          display_order INTEGER NOT NULL DEFAULT 0,
          PRIMARY KEY (event_id, song_id),
          FOREIGN KEY (event_id) REFERENCES choir_events(id) ON DELETE CASCADE,
          FOREIGN KEY (song_id) REFERENCES songs(id) ON DELETE CASCADE
        );
        CREATE INDEX IF NOT EXISTS idx_event_songs_song ON choir_event_songs(song_id);
        PRAGMA user_version = 3;
      `);
    });
  }
}
