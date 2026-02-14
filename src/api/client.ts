import axios from 'axios/dist/browser/axios.cjs';
import {
  Categorie,
  Chant,
  CreateChantPayload,
  Evenement,
  LoginRequest,
  LoginResponse,
  MediaType,
  SaveCategoriePayload,
  SaveEvenementPayload,
} from '@/types/models';

const rawBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://192.168.88.21:8090';
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
});

export const setAuthToken = (token: string | null) => {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
    return;
  }
  delete api.defaults.headers.common.Authorization;
};

export const login = async (payload: LoginRequest): Promise<LoginResponse> => {
  const { data } = await api.post<LoginResponse>('/api/auth/login', payload);
  return data;
};

export const fetchCategories = async (): Promise<Categorie[]> => {
  const { data } = await api.get<Categorie[]>('/api/mobile/categories');
  return data;
};

export const fetchAdminCategories = async (): Promise<Categorie[]> => {
  const { data } = await api.get<Categorie[]>('/api/admin/categories');
  return data;
};

export const saveCategory = async (payload: SaveCategoriePayload): Promise<Categorie> => {
  if (payload.id) {
    const { data } = await api.put<Categorie>(`/api/admin/categories/${payload.id}`, payload);
    return data;
  }

  const { data } = await api.post<Categorie>('/api/admin/categories', payload);
  return data;
};

export const deleteCategory = async (id: number): Promise<void> => {
  await api.delete(`/api/admin/categories/${id}`);
};

export const fetchChants = async (params?: { categorieId?: number; q?: string }): Promise<Chant[]> => {
  const { data } = await api.get<Chant[]>('/api/mobile/chants', { params });
  return data;
};

export const fetchChantById = async (chantId: number): Promise<Chant> => {
  const { data } = await api.get<Chant>(`/api/mobile/chants/${chantId}`);
  return data;
};

export const fetchAdminChants = async (params?: { categorieId?: number; q?: string }): Promise<Chant[]> => {
  const { data } = await api.get<Chant[]>('/api/admin/chants', { params });
  return data;
};

export const saveChant = async (payload: CreateChantPayload): Promise<Chant> => {
  if (payload.id) {
    const { data } = await api.put<Chant>(`/api/admin/chants/${payload.id}`, payload);
    return data;
  }

  const { data } = await api.post<Chant>('/api/admin/chants', payload);
  return data;
};

export const deleteChant = async (chantId: number): Promise<void> => {
  await api.delete(`/api/admin/chants/${chantId}`);
};

export interface UploadFilePayload {
  uri: string;
  name: string;
  mimeType: string;
  label?: string;
}

export const uploadChantMedia = async (
  chantId: number,
  mediaType: MediaType,
  file: UploadFilePayload
): Promise<void> => {
  const safeName = sanitizeFileName(file.name);
  const formData = new FormData();
  formData.append('file', {
    uri: file.uri,
    name: safeName,
    type: file.mimeType,
  } as any);

  const endpoint = mediaType === 'PDF' ? 'pdf' : 'audio';
  await api.post(`/api/admin/media/chant/${chantId}/${endpoint}`, formData, {
    params: file.label ? { label: file.label } : undefined,
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const deleteMedia = async (mediaId: number): Promise<void> => {
  await api.delete(`/api/admin/media/${mediaId}`);
};

export const fetchEvenements = async (params?: { from?: string; to?: string }): Promise<Evenement[]> => {
  const { data } = await api.get<Evenement[]>('/api/mobile/evenements', { params });
  return data;
};

export const fetchAdminEvenements = async (params?: { from?: string; to?: string }): Promise<Evenement[]> => {
  const { data } = await api.get<Evenement[]>('/api/admin/evenements', { params });
  return data;
};

export const saveEvenement = async (payload: SaveEvenementPayload): Promise<Evenement> => {
  if (payload.id) {
    const { data } = await api.put<Evenement>(`/api/admin/evenements/${payload.id}`, payload);
    return data;
  }

  const { data } = await api.post<Evenement>('/api/admin/evenements', payload);
  return data;
};

export const deleteEvenement = async (eventId: number): Promise<void> => {
  await api.delete(`/api/admin/evenements/${eventId}`);
};

export const getMediaStreamUrl = (fileUrl: string): string => {
  if (!fileUrl) {
    return '';
  }

  const alreadyStream = fileUrl.endsWith('/stream');
  const normalized = fileUrl.startsWith('/') ? fileUrl : `/${fileUrl}`;
  return `${API_BASE_URL}${alreadyStream ? normalized : `${normalized}/stream`}`;
};

const sanitizeFileName = (name: string): string => {
  const normalized = (name ?? 'media-file').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const cleaned = normalized.replace(/[^a-zA-Z0-9._-]/g, '_');
  return cleaned.length ? cleaned : 'media-file';
};

export default api;
