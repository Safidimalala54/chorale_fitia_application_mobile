export type AdminRole = 'ADMIN' | 'SUPER_ADMIN';

export type AuthUser = { id: string; email: string; role: AdminRole };
export type AuthResponse = {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  user: AuthUser;
};

export type AdminDashboard = {
  songs: number;
  publishedSongs: number;
  categories: number;
  activeCategories: number;
  events: number;
  publishedEvents: number;
  upcomingEvents: number;
};

export type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  displayOrder: number;
  active: boolean;
  songCount: number;
  version: number;
  createdAt: string;
  updatedAt: string;
};

export type SongAssetType = 'COVER_IMAGE' | 'PARTITION_PDF' | 'PLAYBACK_AUDIO' | 'FULL_AUDIO';
export type AdminSongAsset = {
  id: string;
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

export type AdminSong = {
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
  categoryName: string;
  assets: AdminSongAsset[];
  version: number;
  createdAt: string;
  updatedAt: string;
};

export type ChoirEventType =
  | 'GENERAL_REHEARSAL' | 'SECTION_REHEARSAL' | 'MASS' | 'CONCERT'
  | 'MEETING' | 'TRAVEL' | 'OTHER';
export type AdminChoirEventSong = {
  id: string;
  title: string;
  composer: string | null;
  coverImageUrl: string | null;
  categoryName: string;
};
export type AdminChoirEvent = {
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
  songs: AdminChoirEventSong[];
  version: number;
  createdAt: string;
  updatedAt: string;
};
