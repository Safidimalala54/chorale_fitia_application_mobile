import type { SQLiteDatabase } from 'expo-sqlite';

import type { PageResponse } from '@/types/api';
import type { Category, SongAsset, SongAssetType, SongDetail, SongFilters, SongSummary } from '@/types/song';

const PAGE_SIZE = 20;

type SongRow = {
  id: string;
  title: string;
  slug: string;
  composer: string | null;
  lyrics: string | null;
  notes: string | null;
  cover_image_url: string | null;
  offline_enabled: number;
  version: number;
  created_at: string;
  updated_at: string;
  category_id: string;
  category_name: string;
  category_slug: string;
  category_description: string | null;
  category_icon: string | null;
  category_color: string | null;
  category_display_order: number;
  category_active: number;
  category_version: number;
  category_updated_at: string;
  has_partition: number;
  has_playback: number;
  has_full_music: number;
  is_favorite: number;
  asset_count: number;
  downloaded_asset_count: number;
  has_outdated_download: number;
};

type CountRow = {
  total: number;
};

type AssetRow = {
  id: string;
  asset_type: SongAssetType;
  file_name: string;
  original_file_name: string;
  mime_type: string;
  file_size: number;
  public_url: string | null;
  checksum: string;
  duration_seconds: number | null;
  page_count: number | null;
  version: number;
  updated_at: string;
};

export async function listLocalSongs(
  db: SQLiteDatabase,
  filters: SongFilters,
  page: number,
): Promise<PageResponse<SongSummary>> {
  const { whereSql, params } = buildWhere(filters);
  const count = await db.getFirstAsync<CountRow>(
    `SELECT COUNT(*) AS total FROM songs s JOIN categories c ON c.id = s.category_id ${whereSql}`,
    params,
  );
  const totalElements = count?.total ?? 0;
  const totalPages = totalElements === 0 ? 0 : Math.ceil(totalElements / PAGE_SIZE);
  const orderSql =
    filters.sort === 'createdAt,desc'
      ? 's.created_at DESC, s.id ASC'
      : 's.title COLLATE NOCASE ASC, s.id ASC';

  const rows = await db.getAllAsync<SongRow>(
    `
      SELECT
        s.id, s.title, s.slug, s.composer, s.lyrics, s.notes,
        COALESCE(
          (SELECT d.local_path
           FROM downloaded_files d
           WHERE d.song_id = s.id
             AND d.asset_type = 'COVER_IMAGE'
             AND d.status IN ('DOWNLOADED', 'OUTDATED')
             AND d.local_path IS NOT NULL
           LIMIT 1),
          s.cover_image_url
        ) AS cover_image_url,
        s.offline_enabled, s.version, s.created_at, s.updated_at,
        c.id AS category_id, c.name AS category_name, c.slug AS category_slug,
        c.description AS category_description, c.icon AS category_icon, c.color AS category_color,
        c.display_order AS category_display_order, c.active AS category_active,
        c.version AS category_version, c.updated_at AS category_updated_at,
        EXISTS(SELECT 1 FROM song_assets a WHERE a.song_id = s.id AND a.asset_type = 'PARTITION_PDF') AS has_partition,
        EXISTS(SELECT 1 FROM song_assets a WHERE a.song_id = s.id AND a.asset_type = 'PLAYBACK_AUDIO') AS has_playback,
        EXISTS(SELECT 1 FROM song_assets a WHERE a.song_id = s.id AND a.asset_type = 'FULL_AUDIO') AS has_full_music,
        EXISTS(SELECT 1 FROM favorites f WHERE f.song_id = s.id) AS is_favorite,
        (SELECT COUNT(*) FROM song_assets a WHERE a.song_id = s.id) AS asset_count,
        (SELECT COUNT(*)
         FROM downloaded_files d
         JOIN song_assets a ON a.id = d.asset_id
         WHERE a.song_id = s.id AND d.status = 'DOWNLOADED') AS downloaded_asset_count,
        EXISTS(SELECT 1 FROM downloaded_files d WHERE d.song_id = s.id AND d.status = 'OUTDATED') AS has_outdated_download
      FROM songs s
      JOIN categories c ON c.id = s.category_id
      ${whereSql}
      ORDER BY ${orderSql}
      LIMIT ? OFFSET ?
    `,
    [...params, PAGE_SIZE, page * PAGE_SIZE],
  );

  return {
    items: rows.map(toSummary),
    page,
    size: PAGE_SIZE,
    totalElements,
    totalPages,
    first: page === 0,
    last: totalPages === 0 || page >= totalPages - 1,
  };
}

export async function getLocalSong(db: SQLiteDatabase, id: string): Promise<SongDetail | null> {
  const row = await db.getFirstAsync<SongRow>(
    `
      SELECT
        s.id, s.title, s.slug, s.composer, s.lyrics, s.notes,
        COALESCE(
          (SELECT d.local_path
           FROM downloaded_files d
           WHERE d.song_id = s.id
             AND d.asset_type = 'COVER_IMAGE'
             AND d.status IN ('DOWNLOADED', 'OUTDATED')
             AND d.local_path IS NOT NULL
           LIMIT 1),
          s.cover_image_url
        ) AS cover_image_url,
        s.offline_enabled, s.version, s.created_at, s.updated_at,
        c.id AS category_id, c.name AS category_name, c.slug AS category_slug,
        c.description AS category_description, c.icon AS category_icon, c.color AS category_color,
        c.display_order AS category_display_order, c.active AS category_active,
        c.version AS category_version, c.updated_at AS category_updated_at,
        EXISTS(SELECT 1 FROM song_assets a WHERE a.song_id = s.id AND a.asset_type = 'PARTITION_PDF') AS has_partition,
        EXISTS(SELECT 1 FROM song_assets a WHERE a.song_id = s.id AND a.asset_type = 'PLAYBACK_AUDIO') AS has_playback,
        EXISTS(SELECT 1 FROM song_assets a WHERE a.song_id = s.id AND a.asset_type = 'FULL_AUDIO') AS has_full_music,
        EXISTS(SELECT 1 FROM favorites f WHERE f.song_id = s.id) AS is_favorite,
        (SELECT COUNT(*) FROM song_assets a WHERE a.song_id = s.id) AS asset_count,
        (SELECT COUNT(*)
         FROM downloaded_files d
         JOIN song_assets a ON a.id = d.asset_id
         WHERE a.song_id = s.id AND d.status = 'DOWNLOADED') AS downloaded_asset_count,
        EXISTS(SELECT 1 FROM downloaded_files d WHERE d.song_id = s.id AND d.status = 'OUTDATED') AS has_outdated_download
      FROM songs s
      JOIN categories c ON c.id = s.category_id
      WHERE s.id = ? AND s.published = 1 AND c.active = 1
    `,
    id,
  );

  if (!row) {
    return null;
  }

  const assets = await db.getAllAsync<AssetRow>(
    `
      SELECT id, asset_type, file_name, original_file_name, mime_type, file_size,
             public_url, checksum, duration_seconds, page_count, version, updated_at
      FROM song_assets
      WHERE song_id = ?
      ORDER BY asset_type ASC, file_name ASC
    `,
    id,
  );

  return {
    ...toSummary(row),
    lyrics: row.lyrics,
    notes: row.notes,
    assets: assets.map(toAsset),
  };
}

function buildWhere(filters: SongFilters) {
  const conditions = ['s.published = 1', 'c.active = 1'];
  const params: (string | number)[] = [];
  const search = filters.search.trim();

  if (search) {
    const escaped = search.replace(/[\\%_]/g, '\\$&');
    conditions.push(`(
      s.title LIKE ? ESCAPE '\\' COLLATE NOCASE
      OR COALESCE(s.composer, '') LIKE ? ESCAPE '\\' COLLATE NOCASE
      OR COALESCE(s.notes, '') LIKE ? ESCAPE '\\' COLLATE NOCASE
    )`);
    const pattern = `%${escaped}%`;
    params.push(pattern, pattern, pattern);
  }
  if (filters.categoryId) {
    conditions.push('s.category_id = ?');
    params.push(filters.categoryId);
  }
  if (filters.hasPdf !== null) {
    conditions.push(`${filters.hasPdf ? '' : 'NOT '}EXISTS(
      SELECT 1 FROM song_assets a WHERE a.song_id = s.id AND a.asset_type = 'PARTITION_PDF'
    )`);
  }
  if (filters.hasAudio !== null) {
    conditions.push(`${filters.hasAudio ? '' : 'NOT '}EXISTS(
      SELECT 1 FROM song_assets a
      WHERE a.song_id = s.id AND a.asset_type IN ('PLAYBACK_AUDIO', 'FULL_AUDIO')
    )`);
  }
  if (filters.favoriteOnly) {
    conditions.push('EXISTS(SELECT 1 FROM favorites f WHERE f.song_id = s.id)');
  }

  return { whereSql: `WHERE ${conditions.join(' AND ')}`, params };
}

function toSummary(row: SongRow): SongSummary {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    composer: row.composer,
    coverImageUrl: row.cover_image_url,
    offlineEnabled: row.offline_enabled === 1,
    category: toCategory(row),
    hasPartition: row.has_partition === 1,
    hasPlayback: row.has_playback === 1,
    hasFullMusic: row.has_full_music === 1,
    isFavorite: row.is_favorite === 1,
    assetCount: row.asset_count,
    downloadedAssetCount: row.downloaded_asset_count,
    offlineStatus: toOfflineStatus(row),
    version: row.version,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toOfflineStatus(row: SongRow): SongSummary['offlineStatus'] {
  if (row.has_outdated_download === 1) {
    return 'OUTDATED';
  }
  if (row.asset_count > 0 && row.downloaded_asset_count >= row.asset_count) {
    return 'COMPLETE';
  }
  if (row.downloaded_asset_count > 0) {
    return 'PARTIAL';
  }
  return 'NONE';
}

function toCategory(row: SongRow): Category {
  return {
    id: row.category_id,
    name: row.category_name,
    slug: row.category_slug,
    description: row.category_description,
    icon: row.category_icon,
    color: row.category_color,
    displayOrder: row.category_display_order,
    active: row.category_active === 1,
    version: row.category_version,
    updatedAt: row.category_updated_at,
    deletedAt: null,
  };
}

function toAsset(row: AssetRow): SongAsset {
  return {
    id: row.id,
    assetType: row.asset_type,
    fileName: row.file_name,
    originalFileName: row.original_file_name,
    mimeType: row.mime_type,
    fileSize: row.file_size,
    publicUrl: row.public_url,
    checksum: row.checksum,
    durationSeconds: row.duration_seconds,
    pageCount: row.page_count,
    version: row.version,
    updatedAt: row.updated_at,
  };
}
