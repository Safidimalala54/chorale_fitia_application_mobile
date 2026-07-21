import type { SongAssetType } from '@/types/song';

export type DownloadStatus =
  | 'NOT_DOWNLOADED'
  | 'DOWNLOADING'
  | 'DOWNLOADED'
  | 'OUTDATED'
  | 'FAILED';

export type DownloadedFile = {
  assetId: string;
  songId: string;
  assetType: SongAssetType;
  displayName: string;
  mimeType: string;
  localPath: string | null;
  remoteUrl: string | null;
  checksum: string;
  fileSize: number;
  downloadedAt: string | null;
  remoteVersion: number;
  status: DownloadStatus;
  bytesWritten: number;
  totalBytes: number;
  resumeData: string | null;
  error: string | null;
  updatedAt: string;
};

export type DownloadListItem = DownloadedFile & {
  songTitle: string | null;
  composer: string | null;
  categoryName: string | null;
};

export type DownloadRuntime = {
  status: DownloadStatus;
  bytesWritten: number;
  totalBytes: number;
  progress: number;
  error: string | null;
};
