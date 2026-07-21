import type { SQLiteDatabase } from 'expo-sqlite';

import { applySyncPage } from '@/repositories/catalog-sync-repository';
import {
  getSyncMetadata,
  markSyncAttempt,
  markSyncFailure,
  markSyncSuccess,
} from '@/repositories/sync-metadata-repository';
import { ApiError } from '@/services/api/api-client';
import { fetchSyncPage } from '@/services/sync/sync-api';

const MAX_ATTEMPTS = 3;
const RETRY_BASE_DELAY_MS = 700;

export type SyncProgress = {
  cursor: number;
  completedPages: number;
};

export type SyncResult = SyncProgress & {
  completedAt: string;
};

type SyncCatalogOptions = {
  signal: AbortSignal;
  onProgress?: (progress: SyncProgress) => void;
};

export async function syncCatalog(
  db: SQLiteDatabase,
  { signal, onProgress }: SyncCatalogOptions,
): Promise<SyncResult> {
  const attemptedAt = new Date().toISOString();
  await markSyncAttempt(db, attemptedAt);

  let { cursor } = await getSyncMetadata(db);
  let completedPages = 0;

  try {
    let hasMore: boolean;
    do {
      throwIfAborted(signal);
      const page = await withExponentialRetry(() => fetchSyncPage(cursor, signal), signal);
      throwIfAborted(signal);
      if (page.cursor < cursor || (page.hasMore && page.cursor === cursor)) {
        throw new Error('Le serveur a retourné un curseur de synchronisation invalide.');
      }

      const appliedAt = new Date().toISOString();
      await applySyncPage(db, page, appliedAt);
      cursor = page.cursor;
      completedPages += 1;
      hasMore = page.hasMore;
      onProgress?.({ cursor, completedPages });

      if (__DEV__) {
        console.info(`[sync] page ${completedPages} appliquée, curseur ${cursor}`);
      }
    } while (hasMore);

    const completedAt = new Date().toISOString();
    await markSyncSuccess(db, completedAt);
    return { cursor, completedPages, completedAt };
  } catch (error) {
    if (!isAbortError(error)) {
      await markSyncFailure(db, new Date().toISOString(), toSyncErrorMessage(error));
    }
    throw error;
  }
}

async function withExponentialRetry<T>(task: () => Promise<T>, signal: AbortSignal): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    try {
      return await task();
    } catch (error) {
      lastError = error;
      if (!isRetryable(error) || attempt === MAX_ATTEMPTS - 1) {
        throw error;
      }
      const delay = RETRY_BASE_DELAY_MS * 2 ** attempt;
      if (__DEV__) {
        console.info(`[sync] nouvelle tentative dans ${delay} ms`);
      }
      await cancellableDelay(delay, signal);
    }
  }
  throw lastError;
}

function isRetryable(error: unknown) {
  return (
    error instanceof ApiError &&
    (error.status === 0 || error.status === 408 || error.status === 429 || error.status >= 500)
  );
}

function cancellableDelay(durationMs: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const finish = () => {
      signal.removeEventListener('abort', abort);
      resolve();
    };
    const timeout = setTimeout(finish, durationMs);
    const abort = () => {
      clearTimeout(timeout);
      signal.removeEventListener('abort', abort);
      reject(createAbortError());
    };

    if (signal.aborted) {
      abort();
      return;
    }
    signal.addEventListener('abort', abort, { once: true });
  });
}

function throwIfAborted(signal: AbortSignal) {
  if (signal.aborted) {
    throw createAbortError();
  }
}

function createAbortError() {
  const error = new Error('Synchronisation annulée.');
  error.name = 'AbortError';
  return error;
}

export function isAbortError(error: unknown) {
  return error instanceof Error && error.name === 'AbortError';
}

export function toSyncErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'La synchronisation a échoué. Les données locales restent disponibles.';
}
