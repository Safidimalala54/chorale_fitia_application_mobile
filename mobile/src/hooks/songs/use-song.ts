import { useQuery } from '@tanstack/react-query';
import { useSQLiteContext } from 'expo-sqlite';

import { getLocalSong } from '@/repositories/song-local-repository';

export function useSong(id: string | undefined) {
  const db = useSQLiteContext();

  return useQuery({
    queryKey: ['local', 'songs', 'detail', id],
    queryFn: () => getLocalSong(db, id!),
    enabled: Boolean(id),
    networkMode: 'always',
  });
}
