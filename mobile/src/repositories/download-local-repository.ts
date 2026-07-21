import type { SQLiteDatabase } from 'expo-sqlite';

import type { DownloadedFile, DownloadListItem, DownloadStatus } from '@/types/download';
import type { SongAsset } from '@/types/song';

type DownloadRow = {
  asset_id: string;
  song_id: string;
  asset_type: DownloadedFile['assetType'];
  display_name: string;
  mime_type: string;
  local_path: string | null;
  remote_url: string | null;
  checksum: string;
  file_size: number;
  downloaded_at: string | null;
  remote_version: number;
  status: DownloadStatus;
  bytes_written: number;
  total_bytes: number;
  resume_data: string | null;
  error: string | null;
  updated_at: string;
  song_title?: string | null;
  composer?: string | null;
  category_name?: string | null;
};

type StorageUsageRow = {
  bytes: number;
};

const DOWNLOAD_COLUMNS = `
  d.asset_id, d.song_id, d.asset_type, d.display_name, d.mime_type,
  d.local_path, d.remote_url, d.checksum, d.file_size, d.downloaded_at,
  d.remote_version, d.status, d.bytes_written, d.total_bytes, d.resume_data,
  d.error, d.updated_at
`;

export async function getDownloadedFile(db: SQLiteDatabase, assetId: string) {
  const row = await db.getFirstAsync<DownloadRow>(
    `SELECT ${DOWNLOAD_COLUMNS} FROM downloaded_files d WHERE d.asset_id = ?`,
    assetId,
  );
  return row ? toDownloadedFile(row) : null;
}

export async function listSongDownloads(db: SQLiteDatabase, songId: string) {
  const rows = await db.getAllAsync<DownloadRow>(
    `SELECT ${DOWNLOAD_COLUMNS} FROM downloaded_files d WHERE d.song_id = ? ORDER BY d.asset_type`,
    songId,
  );
  return rows.map(toDownloadedFile);
}

export async function listDownloads(db: SQLiteDatabase): Promise<DownloadListItem[]> {
  const rows = await db.getAllAsync<DownloadRow>(`
    SELECT ${DOWNLOAD_COLUMNS},
           s.title AS song_title, s.composer, c.name AS category_name
    FROM downloaded_files d
    LEFT JOIN songs s ON s.id = d.song_id
    LEFT JOIN categories c ON c.id = s.category_id
    ORDER BY
      CASE d.status
        WHEN 'DOWNLOADING' THEN 0
        WHEN 'OUTDATED' THEN 1
        WHEN 'FAILED' THEN 2
        ELSE 3
      END,
      COALESCE(s.title, d.display_name) COLLATE NOCASE
  `);

  return rows.map((row) => ({
    ...toDownloadedFile(row),
    songTitle: row.song_title ?? null,
    composer: row.composer ?? null,
    categoryName: row.category_name ?? null,
  }));
}

export async function prepareDownload(
  db: SQLiteDatabase,
  songId: string,
  asset: SongAsset,
  remoteUrl: string,
  localPath: string,
) {
  const now = new Date().toISOString();
  await db.runAsync(
    `
      INSERT INTO downloaded_files (
        asset_id, song_id, asset_type, display_name, mime_type, local_path,
        remote_url, checksum, file_size, downloaded_at, remote_version, status,
        bytes_written, total_bytes, resume_data, error, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, 'DOWNLOADING', 0, ?, NULL, NULL, ?)
      ON CONFLICT(asset_id) DO UPDATE SET
        song_id = excluded.song_id,
        asset_type = excluded.asset_type,
        display_name = excluded.display_name,
        mime_type = excluded.mime_type,
        local_path = excluded.local_path,
        remote_url = excluded.remote_url,
        checksum = excluded.checksum,
        file_size = excluded.file_size,
        downloaded_at = NULL,
        remote_version = excluded.remote_version,
        status = 'DOWNLOADING',
        bytes_written = 0,
        total_bytes = excluded.total_bytes,
        resume_data = NULL,
        error = NULL,
        updated_at = excluded.updated_at
    `,
    asset.id,
    songId,
    asset.assetType,
    asset.originalFileName || asset.fileName,
    asset.mimeType,
    localPath,
    remoteUrl,
    asset.checksum,
    asset.fileSize,
    asset.version,
    asset.fileSize,
    now,
  );
}

export async function updateDownloadProgress(
  db: SQLiteDatabase,
  assetId: string,
  bytesWritten: number,
  totalBytes: number,
) {
  await db.runAsync(
    `UPDATE downloaded_files
     SET bytes_written = ?, total_bytes = ?, updated_at = ?
     WHERE asset_id = ?`,
    Math.max(0, bytesWritten),
    Math.max(0, totalBytes),
    new Date().toISOString(),
    assetId,
  );
}

export async function markDownloadPaused(
  db: SQLiteDatabase,
  assetId: string,
  resumeData: string,
) {
  await db.runAsync(
    `UPDATE downloaded_files
     SET status = 'DOWNLOADING', resume_data = ?, error = NULL, updated_at = ?
     WHERE asset_id = ?`,
    resumeData,
    new Date().toISOString(),
    assetId,
  );
}

export async function markDownloadCompleted(
  db: SQLiteDatabase,
  assetId: string,
  localPath: string,
  actualSize: number,
) {
  const now = new Date().toISOString();
  await db.runAsync(
    `UPDATE downloaded_files
     SET local_path = ?, status = 'DOWNLOADED', downloaded_at = ?,
         bytes_written = ?, total_bytes = ?, resume_data = NULL,
         error = NULL, updated_at = ?
     WHERE asset_id = ?`,
    localPath,
    now,
    actualSize,
    actualSize,
    now,
    assetId,
  );
}

export async function markDownloadFailed(db: SQLiteDatabase, assetId: string, message: string) {
  await db.runAsync(
    `UPDATE downloaded_files
     SET status = 'FAILED', resume_data = NULL, error = ?, updated_at = ?
     WHERE asset_id = ?`,
    message,
    new Date().toISOString(),
    assetId,
  );
}

export async function removeDownloadRecord(db: SQLiteDatabase, assetId: string) {
  await db.runAsync('DELETE FROM downloaded_files WHERE asset_id = ?', assetId);
}

export async function markInterruptedDownloads(db: SQLiteDatabase) {
  await db.runAsync(
    `UPDATE downloaded_files
     SET status = 'FAILED', error = 'Le téléchargement a été interrompu. Vous pouvez le relancer.', updated_at = ?
     WHERE status = 'DOWNLOADING' AND resume_data IS NULL`,
    new Date().toISOString(),
  );
}

export async function getStorageUsage(db: SQLiteDatabase) {
  const row = await db.getFirstAsync<StorageUsageRow>(`
    SELECT COALESCE(SUM(
      CASE WHEN status IN ('DOWNLOADED', 'OUTDATED') THEN file_size ELSE bytes_written END
    ), 0) AS bytes
    FROM downloaded_files
  `);
  return row?.bytes ?? 0;
}

function toDownloadedFile(row: DownloadRow): DownloadedFile {
  return {
    assetId: row.asset_id,
    songId: row.song_id,
    assetType: row.asset_type,
    displayName: row.display_name,
    mimeType: row.mime_type,
    localPath: row.local_path,
    remoteUrl: row.remote_url,
    checksum: row.checksum,
    fileSize: row.file_size,
    downloadedAt: row.downloaded_at,
    remoteVersion: row.remote_version,
    status: row.status,
    bytesWritten: row.bytes_written,
    totalBytes: row.total_bytes,
    resumeData: row.resume_data,
    error: row.error,
    updatedAt: row.updated_at,
  };
}
