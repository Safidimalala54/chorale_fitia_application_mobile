import type { ChoirEventType } from '@/types/event';
import type { SongAssetType } from '@/types/song';

export type SyncEntityType = 'CATEGORY' | 'SONG' | 'SONG_ASSET' | 'CHOIR_EVENT';

export type SyncCategoryItem = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  displayOrder: number;
  active: boolean;
  version: number;
  updatedAt: string;
};

export type SyncSongItem = {
  id: string;
  title: string;
  slug: string;
  composer: string | null;
  lyrics: string | null;
  notes: string | null;
  coverImageUrl: string | null;
  published: boolean;
  offlineEnabled: boolean;
  categoryId: string;
  version: number;
  createdAt: string;
  updatedAt: string;
};

export type SyncSongAssetItem = {
  id: string;
  songId: string;
  assetType: SongAssetType;
  fileName: string;
  originalFileName: string;
  mimeType: string;
  fileSize: number;
  publicUrl: string | null;
  checksum: string;
  durationSeconds: number | null;
  pageCount: number | null;
  version: number;
  updatedAt: string;
};

export type SyncEventItem = {
  id: string;
  title: string;
  eventType: ChoirEventType;
  description: string | null;
  location: string | null;
  color: string | null;
  icon: string | null;
  startDateTime: string;
  endDateTime: string;
  published: boolean;
  songIds: string[];
  version: number;
  updatedAt: string;
};

export type SyncTombstone = {
  revision: number;
  entityType: SyncEntityType;
  entityId: string;
  version: number;
  deletedAt: string;
};

export type SyncResponse = {
  cursor: number;
  hasMore: boolean;
  serverTime: string;
  categories: SyncCategoryItem[];
  songs: SyncSongItem[];
  assets: SyncSongAssetItem[];
  events: SyncEventItem[];
  tombstones: SyncTombstone[];
};

export type SyncMetadata = {
  cursor: number;
  lastSuccessfulSyncAt: string | null;
  lastAttemptAt: string | null;
  serverTime: string | null;
  lastError: string | null;
};
