import type { SQLiteDatabase } from 'expo-sqlite';

type FavoriteRow = {
  exists_value: number;
};

export async function isFavorite(db: SQLiteDatabase, songId: string) {
  const row = await db.getFirstAsync<FavoriteRow>(
    'SELECT EXISTS(SELECT 1 FROM favorites WHERE song_id = ?) AS exists_value',
    songId,
  );
  return row?.exists_value === 1;
}

export async function toggleFavorite(db: SQLiteDatabase, songId: string) {
  let nextValue = false;

  await db.withTransactionAsync(async () => {
    const favorite = await isFavorite(db, songId);
    if (favorite) {
      await db.runAsync('DELETE FROM favorites WHERE song_id = ?', songId);
      nextValue = false;
      return;
    }

    await db.runAsync(
      'INSERT OR IGNORE INTO favorites (song_id, created_at) VALUES (?, ?)',
      songId,
      new Date().toISOString(),
    );
    nextValue = true;
  });

  return nextValue;
}
