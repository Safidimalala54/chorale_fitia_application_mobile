import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSQLiteContext } from 'expo-sqlite';

import {
  getDownloadedFile,
  getStorageUsage,
  listDownloads,
  listSongDownloads,
} from '@/repositories/download-local-repository';
import {
  cancelAssetDownload,
  pauseAssetDownload,
  removeDownloadedAsset,
  resumeAssetDownload,
  startAssetDownload,
} from '@/services/downloads/download-manager';
import { useDownloadStore } from '@/stores/download-store';
import type { SongAsset, SongDetail } from '@/types/song';

export function useDownloads() {
  const db = useSQLiteContext();
  return useQuery({
    queryKey: ['local', 'downloads'],
    queryFn: () => listDownloads(db),
    networkMode: 'always',
  });
}

export function useSongDownloads(songId: string) {
  const db = useSQLiteContext();
  return useQuery({
    queryKey: ['local', 'downloads', 'song', songId],
    queryFn: () => listSongDownloads(db, songId),
    networkMode: 'always',
  });
}

export function useAssetDownload(assetId: string) {
  const db = useSQLiteContext();
  const runtime = useDownloadStore((state) => state.items[assetId] ?? null);
  const query = useQuery({
    queryKey: ['local', 'downloads', 'asset', assetId],
    queryFn: () => getDownloadedFile(db, assetId),
    networkMode: 'always',
  });

  return { ...query, runtime };
}

export function useStorageUsage() {
  const db = useSQLiteContext();
  return useQuery({
    queryKey: ['local', 'downloads', 'storage'],
    queryFn: () => getStorageUsage(db),
    networkMode: 'always',
  });
}

export function useDownloadActions() {
  const db = useSQLiteContext();
  const queryClient = useQueryClient();

  async function refresh(assetId?: string, songId?: string) {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['local', 'downloads'] }),
      queryClient.invalidateQueries({ queryKey: ['local', 'songs'] }),
      assetId
        ? queryClient.invalidateQueries({ queryKey: ['local', 'downloads', 'asset', assetId] })
        : Promise.resolve(),
      songId
        ? queryClient.invalidateQueries({ queryKey: ['local', 'downloads', 'song', songId] })
        : Promise.resolve(),
    ]);
  }

  async function start(songId: string, asset: SongAsset) {
    try {
      await startAssetDownload(db, songId, asset);
    } finally {
      await refresh(asset.id, songId);
    }
  }

  async function pause(assetId: string, songId?: string) {
    await pauseAssetDownload(db, assetId);
    await refresh(assetId, songId);
  }

  async function resume(assetId: string, songId?: string) {
    try {
      await resumeAssetDownload(db, assetId);
    } finally {
      await refresh(assetId, songId);
    }
  }

  async function cancel(assetId: string, songId?: string) {
    await cancelAssetDownload(db, assetId);
    await refresh(assetId, songId);
  }

  async function remove(assetId: string, songId?: string) {
    await removeDownloadedAsset(db, assetId);
    await refresh(assetId, songId);
  }

  async function downloadSong(song: SongDetail) {
    for (const asset of song.assets) {
      if (asset.publicUrl) {
        await start(song.id, asset);
      }
    }
  }

  return { start, pause, resume, cancel, remove, downloadSong };
}
