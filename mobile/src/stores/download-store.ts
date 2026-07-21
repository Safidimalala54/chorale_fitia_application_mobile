import { create } from 'zustand';

import type { DownloadRuntime, DownloadStatus } from '@/types/download';

type DownloadStore = {
  items: Record<string, DownloadRuntime>;
  update: (
    assetId: string,
    status: DownloadStatus,
    bytesWritten: number,
    totalBytes: number,
    error?: string | null,
  ) => void;
  clear: (assetId: string) => void;
};

export const useDownloadStore = create<DownloadStore>((set) => ({
  items: {},
  update: (assetId, status, bytesWritten, totalBytes, error = null) =>
    set((state) => ({
      items: {
        ...state.items,
        [assetId]: {
          status,
          bytesWritten,
          totalBytes,
          progress: totalBytes > 0 ? Math.min(1, Math.max(0, bytesWritten / totalBytes)) : 0,
          error,
        },
      },
    })),
  clear: (assetId) =>
    set((state) => {
      const items = { ...state.items };
      delete items[assetId];
      return { items };
    }),
}));
