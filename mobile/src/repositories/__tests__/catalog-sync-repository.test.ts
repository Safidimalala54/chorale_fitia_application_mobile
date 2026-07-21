import type { SQLiteDatabase } from 'expo-sqlite';

import { SYNC_SCOPE } from '@/database/constants';
import { applySyncPage } from '@/repositories/catalog-sync-repository';
import type { SyncResponse } from '@/types/sync';

describe('catalog-sync-repository', () => {
  it('applies a page and advances the cursor in one write transaction', async () => {
    const runAsync = jest.fn().mockResolvedValue({ changes: 1, lastInsertRowId: 1 });
    const transaction = { runAsync } as unknown as SQLiteDatabase;
    const execute = (task: (database: SQLiteDatabase) => Promise<void>) => task(transaction);
    const db = {
      withTransactionAsync: jest.fn(execute),
      withExclusiveTransactionAsync: jest.fn(execute),
    } as unknown as SQLiteDatabase;
    const page: SyncResponse = {
      cursor: 7,
      hasMore: false,
      serverTime: '2026-07-21T12:00:00.000Z',
      categories: [{
        id: '10000000-0000-0000-0000-000000000001',
        name: 'Louange',
        slug: 'louange',
        description: null,
        icon: null,
        color: '#25C6B7',
        displayOrder: 1,
        active: true,
        version: 2,
        updatedAt: '2026-07-21T12:00:00.000Z',
      }],
      songs: [],
      assets: [],
      events: [],
      tombstones: [],
    };

    await applySyncPage(db, page, '2026-07-21T12:01:00.000Z');

    expect(runAsync).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO categories'),
      '10000000-0000-0000-0000-000000000001',
      'Louange',
      'louange',
      null,
      null,
      '#25C6B7',
      1,
      1,
      2,
      '2026-07-21T12:00:00.000Z',
    );
    expect(runAsync).toHaveBeenCalledWith(
      expect.stringContaining('UPDATE sync_metadata'),
      7,
      '2026-07-21T12:00:00.000Z',
      '2026-07-21T12:01:00.000Z',
      '2026-07-21T12:01:00.000Z',
      SYNC_SCOPE,
    );
  });
});
