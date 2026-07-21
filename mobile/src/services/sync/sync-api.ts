import { apiGet } from '@/services/api/api-client';
import type { SyncResponse } from '@/types/sync';

const SYNC_PAGE_SIZE = 250;

export function fetchSyncPage(cursor: number, signal?: AbortSignal): Promise<SyncResponse> {
  const params = new URLSearchParams({
    cursor: String(cursor),
    limit: String(SYNC_PAGE_SIZE),
  });
  return apiGet<SyncResponse>(`/api/public/sync?${params.toString()}`, signal);
}
