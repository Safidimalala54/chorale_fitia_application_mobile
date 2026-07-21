import type { DocumentPickerAsset } from 'expo-document-picker';

import { environment } from '@/config/environment';
import { ApiError, apiGet, apiRequest } from '@/services/api/api-client';
import { getAccessToken, refreshAccessToken } from '@/services/auth/auth-runtime';
import type { PageResponse, ProblemDetail } from '@/types/api';
import type {
  AdminCategory,
  AdminChoirEvent,
  AdminDashboard,
  AdminSong,
  AdminSongAsset,
  ChoirEventType,
  SongAssetType,
} from '@/types/admin';

export type CategoryPayload = Omit<AdminCategory, 'id' | 'slug' | 'songCount' | 'version' | 'createdAt' | 'updatedAt'>;
export type SongPayload = {
  title: string; composer: string | null; lyrics: string | null; notes: string | null;
  published: boolean; offlineEnabled: boolean; categoryId: string;
};
export type EventPayload = {
  title: string; eventType: ChoirEventType; description: string | null; location: string | null;
  color: string | null; icon: string | null; startDateTime: string; endDateTime: string; published: boolean;
  songIds: string[];
};

export const adminApi = {
  dashboard: () => apiGet<AdminDashboard>('/api/admin/dashboard'),
  categories: () => apiGet<AdminCategory[]>('/api/admin/categories'),
  createCategory: (payload: CategoryPayload) => apiRequest<AdminCategory>('/api/admin/categories', json('POST', payload)),
  updateCategory: (id: string, payload: CategoryPayload) => apiRequest<AdminCategory>(`/api/admin/categories/${id}`, json('PUT', payload)),
  deleteCategory: (id: string, replacementCategoryId?: string) => apiRequest<void>(
    `/api/admin/categories/${id}${replacementCategoryId ? `?replacementCategoryId=${replacementCategoryId}` : ''}`,
    { method: 'DELETE' },
  ),
  songs: () => apiGet<PageResponse<AdminSong>>('/api/admin/songs?size=100'),
  song: (id: string) => apiGet<AdminSong>(`/api/admin/songs/${id}`),
  createSong: (payload: SongPayload) => apiRequest<AdminSong>('/api/admin/songs', json('POST', payload)),
  updateSong: (id: string, payload: SongPayload) => apiRequest<AdminSong>(`/api/admin/songs/${id}`, json('PUT', payload)),
  deleteSong: (id: string) => apiRequest<void>(`/api/admin/songs/${id}`, { method: 'DELETE' }),
  events: () => apiGet<PageResponse<AdminChoirEvent>>('/api/admin/events?size=100'),
  event: (id: string) => apiGet<AdminChoirEvent>(`/api/admin/events/${id}`),
  createEvent: (payload: EventPayload) => apiRequest<AdminChoirEvent>('/api/admin/events', json('POST', payload)),
  updateEvent: (id: string, payload: EventPayload) => apiRequest<AdminChoirEvent>(`/api/admin/events/${id}`, json('PUT', payload)),
  deleteEvent: (id: string) => apiRequest<void>(`/api/admin/events/${id}`, { method: 'DELETE' }),
  deleteAsset: (songId: string, assetId: string) => apiRequest<void>(`/api/admin/songs/${songId}/assets/${assetId}`, { method: 'DELETE' }),
};

export function uploadSongAsset(
  songId: string,
  assetType: SongAssetType,
  asset: DocumentPickerAsset,
  onProgress: (progress: number) => void,
): Promise<AdminSongAsset> {
  return upload(songId, assetType, asset, onProgress, true);
}

async function upload(songId: string, assetType: SongAssetType, asset: DocumentPickerAsset,
  onProgress: (progress: number) => void, retry: boolean): Promise<AdminSongAsset> {
  try {
    return await new Promise<AdminSongAsset>((resolve, reject) => {
      const form = new FormData();
      if (asset.file) form.append('file', asset.file);
      else form.append('file', { uri: asset.uri, name: asset.name, type: asset.mimeType ?? 'application/octet-stream' } as unknown as Blob);
      form.append('assetType', assetType);
      const request = new XMLHttpRequest();
      request.open('POST', `${environment.apiUrl}/api/admin/songs/${songId}/assets`);
      request.setRequestHeader('Accept', 'application/json');
      const token = getAccessToken();
      if (token) request.setRequestHeader('Authorization', `Bearer ${token}`);
      request.upload.onprogress = (event) => {
        if (event.lengthComputable) onProgress(event.loaded / event.total);
      };
      request.onerror = () => reject(new ApiError(0, 'Le téléversement a échoué. Vérifiez votre connexion.'));
      request.onload = () => {
        if (request.status >= 200 && request.status < 300) {
          onProgress(1);
          resolve(JSON.parse(request.responseText) as AdminSongAsset);
          return;
        }
        let problem: ProblemDetail | undefined;
        try { problem = JSON.parse(request.responseText) as ProblemDetail; } catch { /* response is not JSON */ }
        reject(new ApiError(request.status, problem?.detail ?? 'Le téléversement a échoué.', problem));
      };
      request.send(form);
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401 && retry && await refreshAccessToken()) {
      return upload(songId, assetType, asset, onProgress, false);
    }
    throw error;
  }
}

function json(method: 'POST' | 'PUT', payload: unknown): RequestInit {
  return { method, body: JSON.stringify(payload) };
}
