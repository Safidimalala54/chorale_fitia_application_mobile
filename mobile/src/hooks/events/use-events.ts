import { useQuery } from '@tanstack/react-query';
import { useSQLiteContext } from 'expo-sqlite';

import { getLocalEvent, listLocalEvents } from '@/repositories/event-local-repository';

export function useEvents() {
  const db = useSQLiteContext();

  return useQuery({
    queryKey: ['local', 'events'],
    queryFn: () => listLocalEvents(db),
    networkMode: 'always',
  });
}

export function useEvent(id?: string) {
  const db = useSQLiteContext();

  return useQuery({
    queryKey: ['local', 'events', id],
    queryFn: () => getLocalEvent(db, id!),
    enabled: Boolean(id),
    networkMode: 'always',
  });
}
