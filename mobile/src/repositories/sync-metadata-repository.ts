import type { SQLiteDatabase } from 'expo-sqlite';

import { SYNC_SCOPE } from '@/database/constants';
import type { SyncMetadata } from '@/types/sync';

type SyncMetadataRow = {
  cursor: number;
  last_successful_sync_at: string | null;
  last_attempt_at: string | null;
  server_time: string | null;
  last_error: string | null;
};

export async function getSyncMetadata(db: SQLiteDatabase): Promise<SyncMetadata> {
  const row = await db.getFirstAsync<SyncMetadataRow>(
    `
      SELECT cursor, last_successful_sync_at, last_attempt_at, server_time, last_error
      FROM sync_metadata
      WHERE scope = ?
    `,
    SYNC_SCOPE,
  );

  return {
    cursor: row?.cursor ?? 0,
    lastSuccessfulSyncAt: row?.last_successful_sync_at ?? null,
    lastAttemptAt: row?.last_attempt_at ?? null,
    serverTime: row?.server_time ?? null,
    lastError: row?.last_error ?? null,
  };
}

export async function markSyncAttempt(db: SQLiteDatabase, attemptedAt: string) {
  await db.runAsync(
    `
      UPDATE sync_metadata
      SET last_attempt_at = ?, last_error = NULL, updated_at = ?
      WHERE scope = ?
    `,
    attemptedAt,
    attemptedAt,
    SYNC_SCOPE,
  );
}

export async function markSyncSuccess(db: SQLiteDatabase, completedAt: string) {
  await db.runAsync(
    `
      UPDATE sync_metadata
      SET last_successful_sync_at = ?, last_error = NULL, updated_at = ?
      WHERE scope = ?
    `,
    completedAt,
    completedAt,
    SYNC_SCOPE,
  );
}

export async function markSyncFailure(db: SQLiteDatabase, failedAt: string, message: string) {
  await db.runAsync(
    `
      UPDATE sync_metadata
      SET last_error = ?, updated_at = ?
      WHERE scope = ?
    `,
    message,
    failedAt,
    SYNC_SCOPE,
  );
}
