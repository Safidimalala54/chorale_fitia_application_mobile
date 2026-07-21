import type { SQLiteDatabase } from 'expo-sqlite';

import { isFavorite, toggleFavorite } from '@/repositories/favorite-local-repository';

function fakeDatabase(exists: boolean) {
  const getFirstAsync = jest.fn().mockResolvedValue({ exists_value: exists ? 1 : 0 });
  const runAsync = jest.fn().mockResolvedValue({ changes: 1, lastInsertRowId: 1 });
  const withTransactionAsync = jest.fn(async (task: () => Promise<void>) => task());
  return {
    db: { getFirstAsync, runAsync, withTransactionAsync } as unknown as SQLiteDatabase,
    getFirstAsync,
    runAsync,
    withTransactionAsync,
  };
}

describe('favorite-local-repository', () => {
  it('reads the favorite flag from SQLite', async () => {
    const { db } = fakeDatabase(true);
    await expect(isFavorite(db, 'song-1')).resolves.toBe(true);
  });

  it('inserts a missing favorite in a transaction', async () => {
    const { db, runAsync, withTransactionAsync } = fakeDatabase(false);

    await expect(toggleFavorite(db, 'song-1')).resolves.toBe(true);
    expect(withTransactionAsync).toHaveBeenCalledTimes(1);
    expect(runAsync).toHaveBeenCalledWith(
      expect.stringContaining('INSERT OR IGNORE INTO favorites'),
      'song-1',
      expect.any(String),
    );
  });

  it('deletes an existing favorite', async () => {
    const { db, runAsync } = fakeDatabase(true);

    await expect(toggleFavorite(db, 'song-1')).resolves.toBe(false);
    expect(runAsync).toHaveBeenCalledWith('DELETE FROM favorites WHERE song_id = ?', 'song-1');
  });
});
