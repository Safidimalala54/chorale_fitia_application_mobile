import type { SQLiteDatabase } from 'expo-sqlite';

import { applySyncPage } from '@/repositories/catalog-sync-repository';
import {
  getSyncMetadata,
  markSyncAttempt,
  markSyncFailure,
  markSyncSuccess,
} from '@/repositories/sync-metadata-repository';
import { fetchSyncPage } from '@/services/sync/sync-api';
import { syncCatalog } from '@/services/sync/sync-engine';
import type { SyncResponse } from '@/types/sync';

jest.mock('@/repositories/catalog-sync-repository', () => ({ applySyncPage: jest.fn() }));
jest.mock('@/repositories/sync-metadata-repository', () => ({
  getSyncMetadata: jest.fn(),
  markSyncAttempt: jest.fn(),
  markSyncFailure: jest.fn(),
  markSyncSuccess: jest.fn(),
}));
jest.mock('@/services/sync/sync-api', () => ({ fetchSyncPage: jest.fn() }));

const emptyPage = (cursor: number, hasMore: boolean): SyncResponse => ({
  cursor,
  hasMore,
  serverTime: '2026-07-21T12:00:00.000Z',
  categories: [],
  songs: [],
  assets: [],
  events: [],
  tombstones: [],
});

describe('syncCatalog', () => {
  const db = {} as SQLiteDatabase;

  beforeEach(() => {
    jest.mocked(getSyncMetadata).mockResolvedValue({
      cursor: 0,
      lastSuccessfulSyncAt: null,
      lastAttemptAt: null,
      serverTime: null,
      lastError: null,
    });
    jest.mocked(markSyncAttempt).mockResolvedValue();
    jest.mocked(markSyncSuccess).mockResolvedValue();
    jest.mocked(markSyncFailure).mockResolvedValue();
    jest.mocked(applySyncPage).mockResolvedValue();
  });

  it('applies every server page and reports progress', async () => {
    jest.mocked(fetchSyncPage)
      .mockResolvedValueOnce(emptyPage(4, true))
      .mockResolvedValueOnce(emptyPage(7, false));
    const progress = jest.fn();

    const result = await syncCatalog(db, {
      signal: new AbortController().signal,
      onProgress: progress,
    });

    expect(result).toMatchObject({ cursor: 7, completedPages: 2 });
    expect(applySyncPage).toHaveBeenCalledTimes(2);
    expect(progress).toHaveBeenLastCalledWith({ cursor: 7, completedPages: 2 });
    expect(markSyncSuccess).toHaveBeenCalledTimes(1);
  });

  it('rejects a stalled cursor and persists a readable error', async () => {
    jest.mocked(fetchSyncPage).mockResolvedValue(emptyPage(0, true));

    await expect(syncCatalog(db, { signal: new AbortController().signal }))
      .rejects.toThrow('curseur de synchronisation invalide');
    expect(markSyncFailure).toHaveBeenCalledWith(
      db,
      expect.any(String),
      expect.stringContaining('curseur de synchronisation invalide'),
    );
  });

  it('does not persist an error when cancellation is requested', async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(syncCatalog(db, { signal: controller.signal })).rejects.toMatchObject({
      name: 'AbortError',
    });
    expect(markSyncFailure).not.toHaveBeenCalled();
  });
});
