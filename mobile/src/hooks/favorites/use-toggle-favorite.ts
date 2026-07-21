import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useSQLiteContext } from 'expo-sqlite';

import { toggleFavorite } from '@/repositories/favorite-local-repository';

export function useToggleFavorite() {
  const db = useSQLiteContext();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (songId: string) => toggleFavorite(db, songId),
    networkMode: 'always',
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['local', 'songs'] });
    },
  });
}
