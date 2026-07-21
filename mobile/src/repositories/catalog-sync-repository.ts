import type { SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';

import { SYNC_SCOPE } from '@/database/constants';
import type {
  SyncCategoryItem,
  SyncEventItem,
  SyncResponse,
  SyncSongAssetItem,
  SyncSongItem,
  SyncTombstone,
} from '@/types/sync';

export async function applySyncPage(db: SQLiteDatabase, page: SyncResponse, appliedAt: string) {
  await withWriteTransaction(db, async (transaction) => {
    for (const category of page.categories) {
      await upsertCategory(transaction, category);
    }
    for (const song of page.songs) {
      await upsertSong(transaction, song);
    }
    for (const asset of page.assets) {
      await reconcileDownloadedFile(transaction, asset, appliedAt);
      await upsertAsset(transaction, asset);
    }
    for (const event of page.events) {
      await upsertEvent(transaction, event);
    }
    for (const tombstone of [...page.tombstones].sort((left, right) => left.revision - right.revision)) {
      await applyTombstone(transaction, tombstone, appliedAt);
    }

    await transaction.runAsync(
      `
        UPDATE sync_metadata
        SET cursor = ?, server_time = ?, last_attempt_at = ?, updated_at = ?
        WHERE scope = ?
      `,
      page.cursor,
      page.serverTime,
      appliedAt,
      appliedAt,
      SYNC_SCOPE,
    );
  });
}

async function withWriteTransaction(
  db: SQLiteDatabase,
  task: (transaction: SQLiteDatabase) => Promise<void>,
) {
  if (Platform.OS === 'web') {
    await db.withTransactionAsync(() => task(db));
    return;
  }
  await db.withExclusiveTransactionAsync(task);
}

async function upsertCategory(db: SQLiteDatabase, item: SyncCategoryItem) {
  await db.runAsync(
    `
      INSERT INTO categories (
        id, name, slug, description, icon, color, display_order, active, version, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        slug = excluded.slug,
        description = excluded.description,
        icon = excluded.icon,
        color = excluded.color,
        display_order = excluded.display_order,
        active = excluded.active,
        version = excluded.version,
        updated_at = excluded.updated_at
      WHERE excluded.version >= categories.version
    `,
    item.id,
    item.name,
    item.slug,
    item.description,
    item.icon,
    item.color,
    item.displayOrder,
    item.active ? 1 : 0,
    item.version,
    item.updatedAt,
  );
}

async function upsertSong(db: SQLiteDatabase, item: SyncSongItem) {
  await db.runAsync(
    `
      INSERT INTO songs (
        id, title, slug, composer, lyrics, notes, cover_image_url, published,
        offline_enabled, category_id, version, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        slug = excluded.slug,
        composer = excluded.composer,
        lyrics = excluded.lyrics,
        notes = excluded.notes,
        cover_image_url = excluded.cover_image_url,
        published = excluded.published,
        offline_enabled = excluded.offline_enabled,
        category_id = excluded.category_id,
        version = excluded.version,
        created_at = excluded.created_at,
        updated_at = excluded.updated_at
      WHERE excluded.version >= songs.version
    `,
    item.id,
    item.title,
    item.slug,
    item.composer,
    item.lyrics,
    item.notes,
    item.coverImageUrl,
    item.published ? 1 : 0,
    item.offlineEnabled ? 1 : 0,
    item.categoryId,
    item.version,
    item.createdAt,
    item.updatedAt,
  );
}

async function upsertAsset(db: SQLiteDatabase, item: SyncSongAssetItem) {
  await db.runAsync(
    `
      INSERT INTO song_assets (
        id, song_id, asset_type, file_name, original_file_name, mime_type, file_size,
        public_url, checksum, duration_seconds, page_count, version, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        song_id = excluded.song_id,
        asset_type = excluded.asset_type,
        file_name = excluded.file_name,
        original_file_name = excluded.original_file_name,
        mime_type = excluded.mime_type,
        file_size = excluded.file_size,
        public_url = excluded.public_url,
        checksum = excluded.checksum,
        duration_seconds = excluded.duration_seconds,
        page_count = excluded.page_count,
        version = excluded.version,
        updated_at = excluded.updated_at
      WHERE excluded.version >= song_assets.version
    `,
    item.id,
    item.songId,
    item.assetType,
    item.fileName,
    item.originalFileName,
    item.mimeType,
    item.fileSize,
    item.publicUrl,
    item.checksum,
    item.durationSeconds,
    item.pageCount,
    item.version,
    item.updatedAt,
  );
}

async function upsertEvent(db: SQLiteDatabase, item: SyncEventItem) {
  const result = await db.runAsync(
    `
      INSERT INTO choir_events (
        id, title, event_type, description, location, color, icon,
        start_date_time, end_date_time, published, version, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        event_type = excluded.event_type,
        description = excluded.description,
        location = excluded.location,
        color = excluded.color,
        icon = excluded.icon,
        start_date_time = excluded.start_date_time,
        end_date_time = excluded.end_date_time,
        published = excluded.published,
        version = excluded.version,
        updated_at = excluded.updated_at
      WHERE excluded.version >= choir_events.version
    `,
    item.id,
    item.title,
    item.eventType,
    item.description,
    item.location,
    item.color,
    item.icon,
    item.startDateTime,
    item.endDateTime,
    item.published ? 1 : 0,
    item.version,
    item.updatedAt,
  );

  if (result.changes === 0) {
    return;
  }

  await db.runAsync('DELETE FROM choir_event_songs WHERE event_id = ?', item.id);
  for (const [displayOrder, songId] of item.songIds.entries()) {
    await db.runAsync(
      `INSERT OR IGNORE INTO choir_event_songs (event_id, song_id, display_order) VALUES (?, ?, ?)`,
      item.id,
      songId,
      displayOrder,
    );
  }
}

async function reconcileDownloadedFile(
  db: SQLiteDatabase,
  item: SyncSongAssetItem,
  updatedAt: string,
) {
  await db.runAsync(
    `
      UPDATE downloaded_files
      SET
        status = CASE
          WHEN status = 'DOWNLOADED'
            AND (remote_version IS NOT ? OR checksum IS NOT ? OR file_size IS NOT ?)
          THEN 'OUTDATED'
          ELSE status
        END,
        error = CASE
          WHEN status = 'DOWNLOADED'
            AND (remote_version IS NOT ? OR checksum IS NOT ? OR file_size IS NOT ?)
          THEN 'Une version plus récente est disponible.'
          ELSE error
        END,
        remote_url = ?,
        checksum = ?,
        file_size = ?,
        remote_version = ?,
        updated_at = ?
      WHERE asset_id = ?
    `,
    item.version,
    item.checksum,
    item.fileSize,
    item.version,
    item.checksum,
    item.fileSize,
    item.publicUrl,
    item.checksum,
    item.fileSize,
    item.version,
    updatedAt,
    item.id,
  );
}

async function applyTombstone(db: SQLiteDatabase, tombstone: SyncTombstone, updatedAt: string) {
  switch (tombstone.entityType) {
    case 'CATEGORY':
      await db.runAsync('DELETE FROM categories WHERE id = ? AND version <= ?', tombstone.entityId, tombstone.version);
      break;
    case 'SONG':
      await db.runAsync(
        `
          UPDATE downloaded_files
          SET status = 'OUTDATED', error = 'Cette chanson a été supprimée du serveur.', updated_at = ?
          WHERE song_id = ?
            AND EXISTS(SELECT 1 FROM songs WHERE id = ? AND version <= ?)
        `,
        updatedAt,
        tombstone.entityId,
        tombstone.entityId,
        tombstone.version,
      );
      await db.runAsync(
        `DELETE FROM song_assets
         WHERE song_id = ? AND EXISTS(SELECT 1 FROM songs WHERE id = ? AND version <= ?)`,
        tombstone.entityId,
        tombstone.entityId,
        tombstone.version,
      );
      await db.runAsync(
        `DELETE FROM choir_event_songs
         WHERE song_id = ? AND EXISTS(SELECT 1 FROM songs WHERE id = ? AND version <= ?)`,
        tombstone.entityId,
        tombstone.entityId,
        tombstone.version,
      );
      await db.runAsync('DELETE FROM songs WHERE id = ? AND version <= ?', tombstone.entityId, tombstone.version);
      break;
    case 'SONG_ASSET':
      await db.runAsync(
        `
          UPDATE downloaded_files
          SET status = 'OUTDATED', error = 'Cette ressource a été supprimée du serveur.', updated_at = ?
          WHERE asset_id = ?
        `,
        updatedAt,
        tombstone.entityId,
      );
      await db.runAsync(
        'DELETE FROM song_assets WHERE id = ? AND version <= ?',
        tombstone.entityId,
        tombstone.version,
      );
      break;
    case 'CHOIR_EVENT':
      await db.runAsync(
        `DELETE FROM choir_event_songs
         WHERE event_id = ? AND EXISTS(SELECT 1 FROM choir_events WHERE id = ? AND version <= ?)`,
        tombstone.entityId,
        tombstone.entityId,
        tombstone.version,
      );
      await db.runAsync(
        'DELETE FROM choir_events WHERE id = ? AND version <= ?',
        tombstone.entityId,
        tombstone.version,
      );
      break;
  }
}
