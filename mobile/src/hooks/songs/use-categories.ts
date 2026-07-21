import { useQuery } from '@tanstack/react-query';
import { useSQLiteContext } from 'expo-sqlite';

import { listLocalCategories } from '@/repositories/category-local-repository';

export function useCategories() {
  const db = useSQLiteContext();

  return useQuery({
    queryKey: ['local', 'categories'],
    queryFn: () => listLocalCategories(db),
    networkMode: 'always',
  });
}
