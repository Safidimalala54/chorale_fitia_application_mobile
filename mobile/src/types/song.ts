export type Category = {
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
  deletedAt: string | null;
};

export type SongAssetType = 'COVER_IMAGE' | 'PARTITION_PDF' | 'PLAYBACK_AUDIO' | 'FULL_AUDIO';

export type SongAsset = {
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

export type SongSummary = {
  id: string;
  title: string;
  slug: string;
  composer: string | null;
  coverImageUrl: string | null;
  offlineEnabled: boolean;
  category: Category;
  hasPartition: boolean;
  hasPlayback: boolean;
  hasFullMusic: boolean;
  isFavorite: boolean;
  assetCount: number;
  downloadedAssetCount: number;
  offlineStatus: 'NONE' | 'PARTIAL' | 'COMPLETE' | 'OUTDATED';
  version: number;
  createdAt: string;
  updatedAt: string;
};

export type SongDetail = SongSummary & {
  lyrics: string | null;
  notes: string | null;
  assets: SongAsset[];
};

export type SongFilters = {
  search: string;
  categoryId: string | null;
  hasPdf: boolean | null;
  hasAudio: boolean | null;
  sort: 'title,asc' | 'createdAt,desc';
  favoriteOnly?: boolean;
};
