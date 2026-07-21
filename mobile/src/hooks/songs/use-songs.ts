import { useInfiniteQuery } from '@tanstack/react-query';
import { useSQLiteContext } from 'expo-sqlite';

import { listLocalSongs } from '@/repositories/song-local-repository';
import type { SongFilters } from '@/types/song';

export function useSongs(filters: SongFilters) {
  const db = useSQLiteContext();

  return useInfiniteQuery({
    queryKey: ['local', 'songs', filters],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => listLocalSongs(db, filters, pageParam),
    getNextPageParam: (lastPage) => (lastPage.last ? undefined : lastPage.page + 1),
    networkMode: 'always',
  });
}
