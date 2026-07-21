import {
  Directory,
  DownloadTask,
  File,
  Paths,
  type DownloadPauseState,
  type DownloadProgress,
} from 'expo-file-system';
import type { SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';

import {
  getDownloadedFile,
  listDownloads,
  markDownloadCompleted,
  markDownloadFailed,
  markDownloadPaused,
  markInterruptedDownloads,
  prepareDownload,
  removeDownloadRecord,
  updateDownloadProgress,
} from '@/repositories/download-local-repository';
import { hashLocalFile, type IntegrityAlgorithm } from '@/services/downloads/file-integrity';
import { toAbsoluteMediaUrl } from '@/services/media/media-url';
import { useDownloadStore } from '@/stores/download-store';
import type { DownloadedFile } from '@/types/download';
import type { SongAsset } from '@/types/song';

type ActiveDownload = {
  task: DownloadTask;
  file: File;
  db: SQLiteDatabase;
};

const activeDownloads = new Map<string, ActiveDownload>();
const cancelledDownloads = new Set<string>();
const lastPersistedAt = new Map<string, number>();

export function supportsPersistentDownloads() {
  return Platform.OS !== 'web';
}

export async function startAssetDownload(
  db: SQLiteDatabase,
  songId: string,
  asset: SongAsset,
) {
  assertNativeDownloadSupport();
  if (activeDownloads.has(asset.id)) {
    throw new Error('Ce téléchargement est déjà en cours.');
  }

  const remoteUrl = toAbsoluteMediaUrl(asset.publicUrl);
  if (!remoteUrl) {
    throw new Error("Cette ressource n'a pas encore de fichier téléchargeable.");
  }

  const existing = await getDownloadedFile(db, asset.id);
  if (
    existing?.status === 'DOWNLOADED' &&
    existing.remoteVersion === asset.version &&
    existing.checksum === asset.checksum &&
    existing.localPath &&
    new File(existing.localPath).exists
  ) {
    return;
  }

  const directory = new Directory(Paths.document, 'fitia-media', songId);
  directory.create({ idempotent: true, intermediates: true });
  const file = new File(directory, `${asset.id}${fileExtension(asset)}`);
  if (file.exists) {
    file.delete();
  }

  await prepareDownload(db, songId, asset, remoteUrl, file.uri);
  useDownloadStore.getState().update(asset.id, 'DOWNLOADING', 0, asset.fileSize);

  const task = File.createDownloadTask(remoteUrl, file, {
    onProgress: createProgressHandler(db, asset.id),
    sessionType: 'background',
  });
  activeDownloads.set(asset.id, { task, file, db });
  await runDownload(asset.id, 'start');
}

export async function pauseAssetDownload(db: SQLiteDatabase, assetId: string) {
  assertNativeDownloadSupport();
  const active = activeDownloads.get(assetId);
  if (!active || active.task.state !== 'active') {
    throw new Error("Ce téléchargement n'est pas actif.");
  }

  await active.task.pauseAsync();
  const saved = active.task.savable();
  await markDownloadPaused(db, assetId, JSON.stringify(saved));
  const record = await getDownloadedFile(db, assetId);
  useDownloadStore
    .getState()
    .update(assetId, 'DOWNLOADING', record?.bytesWritten ?? 0, record?.totalBytes ?? 0);
}

export async function resumeAssetDownload(db: SQLiteDatabase, assetId: string) {
  assertNativeDownloadSupport();
  const live = activeDownloads.get(assetId);
  if (live?.task.state === 'paused') {
    await runDownload(assetId, 'resume');
    return;
  }
  if (live) {
    throw new Error('Ce téléchargement est déjà en cours.');
  }

  const record = await getDownloadedFile(db, assetId);
  if (!record?.resumeData || !record.localPath) {
    throw new Error('La reprise est indisponible. Relancez le téléchargement.');
  }

  let state: DownloadPauseState;
  try {
    state = JSON.parse(record.resumeData) as DownloadPauseState;
  } catch {
    await markDownloadFailed(db, assetId, 'Les données de reprise sont invalides. Relancez le téléchargement.');
    throw new Error('Les données de reprise sont invalides. Relancez le téléchargement.');
  }

  const task = DownloadTask.fromSavable(state, {
    onProgress: createProgressHandler(db, assetId),
    sessionType: 'background',
  });
  activeDownloads.set(assetId, { task, file: new File(state.fileUri), db });
  useDownloadStore
    .getState()
    .update(assetId, 'DOWNLOADING', record.bytesWritten, record.totalBytes);
  await runDownload(assetId, 'resume');
}

export async function cancelAssetDownload(db: SQLiteDatabase, assetId: string) {
  const active = activeDownloads.get(assetId);
  if (active) {
    cancelledDownloads.add(assetId);
    const wasPaused = active.task.state === 'paused';
    active.task.cancel();
    if (wasPaused) {
      deleteLocalFile(active.file.uri);
      cancelledDownloads.delete(assetId);
      releaseDownload(assetId);
    }
  } else {
    const record = await getDownloadedFile(db, assetId);
    deleteLocalFile(record?.localPath ?? null);
  }

  await removeDownloadRecord(db, assetId);
  lastPersistedAt.delete(assetId);
  useDownloadStore.getState().clear(assetId);
}

export async function removeDownloadedAsset(db: SQLiteDatabase, assetId: string) {
  await cancelAssetDownload(db, assetId);
}

export async function reconcileDownloadFiles(db: SQLiteDatabase) {
  await markInterruptedDownloads(db);
  const records = await listDownloads(db);

  for (const record of records) {
    if (record.resumeData) {
      useDownloadStore
        .getState()
        .update(record.assetId, 'DOWNLOADING', record.bytesWritten, record.totalBytes);
      continue;
    }
    if (Platform.OS === 'web' || !['DOWNLOADED', 'OUTDATED'].includes(record.status)) {
      continue;
    }
    if (!record.localPath || !new File(record.localPath).exists) {
      await markDownloadFailed(db, record.assetId, 'Le fichier local est introuvable. Téléchargez-le à nouveau.');
    }
  }
}

async function runDownload(assetId: string, operation: 'start' | 'resume') {
  const active = activeDownloads.get(assetId);
  if (!active) {
    throw new Error('Le téléchargement ne peut pas être démarré.');
  }

  try {
    const output =
      operation === 'start' ? await active.task.downloadAsync() : await active.task.resumeAsync();
    if (!output) {
      const saved = active.task.savable();
      await markDownloadPaused(active.db, assetId, JSON.stringify(saved));
      return;
    }

    const record = await getDownloadedFile(active.db, assetId);
    if (!record) {
      throw new Error('Les métadonnées du téléchargement sont introuvables.');
    }
    await validateDownloadedFile(output, record);
    await markDownloadCompleted(active.db, assetId, output.uri, output.size);
    useDownloadStore.getState().update(assetId, 'DOWNLOADED', output.size, output.size);
    releaseDownload(assetId);
  } catch (error) {
    if (cancelledDownloads.delete(assetId)) {
      deleteLocalFile(active.file.uri);
      releaseDownload(assetId);
      return;
    }
    const message = toDownloadError(error);
    if (active.file.exists) {
      active.file.delete();
    }
    await markDownloadFailed(active.db, assetId, message);
    const record = await getDownloadedFile(active.db, assetId);
    useDownloadStore
      .getState()
      .update(assetId, 'FAILED', record?.bytesWritten ?? 0, record?.totalBytes ?? 0, message);
    releaseDownload(assetId);
    throw new Error(message);
  }
}

function createProgressHandler(db: SQLiteDatabase, assetId: string) {
  return ({ bytesWritten, totalBytes }: DownloadProgress) => {
    useDownloadStore.getState().update(assetId, 'DOWNLOADING', bytesWritten, totalBytes);
    const now = Date.now();
    const last = lastPersistedAt.get(assetId) ?? 0;
    if (now - last >= 500 || bytesWritten === totalBytes) {
      lastPersistedAt.set(assetId, now);
      void updateDownloadProgress(db, assetId, bytesWritten, totalBytes);
    }
  };
}

async function validateDownloadedFile(file: File, record: DownloadedFile) {
  if (!file.exists || file.size <= 0) {
    throw new Error('Le fichier téléchargé est vide ou inaccessible.');
  }
  if (record.fileSize > 0 && file.size !== record.fileSize) {
    throw new Error('La taille du fichier reçu ne correspond pas à la version publiée.');
  }

  const checksum = parseChecksum(record.checksum);
  if (!checksum) {
    throw new Error('Le format du checksum distant est inconnu.');
  }
  const actual = await hashLocalFile(file.uri, checksum.algorithm);
  if (actual !== checksum.value) {
    throw new Error("Le contrôle d'intégrité du fichier a échoué.");
  }
}

function parseChecksum(value: string): { algorithm: IntegrityAlgorithm; value: string } | null {
  const normalized = value.trim().toLowerCase();
  const [prefix, rawValue] = normalized.includes(':')
    ? normalized.split(':', 2)
    : ['', normalized];

  if (prefix === 'sha256' || (!prefix && rawValue.length === 64)) {
    return { algorithm: 'sha256', value: rawValue };
  }
  if (prefix === 'sha1' || (!prefix && rawValue.length === 40)) {
    return { algorithm: 'sha1', value: rawValue };
  }
  if (prefix === 'md5' || (!prefix && rawValue.length === 32)) {
    return { algorithm: 'md5', value: rawValue };
  }
  return null;
}

function fileExtension(asset: SongAsset) {
  const name = asset.originalFileName || asset.fileName;
  const match = name.match(/\.[a-z0-9]{1,8}$/i);
  if (match) {
    return match[0].toLowerCase();
  }
  if (asset.assetType === 'PARTITION_PDF') {
    return '.pdf';
  }
  if (asset.assetType === 'COVER_IMAGE') {
    return '.img';
  }
  return '.mp3';
}

function deleteLocalFile(path: string | null) {
  if (Platform.OS === 'web' || !path) {
    return;
  }
  const file = new File(path);
  if (file.exists) {
    file.delete();
  }
}

function releaseDownload(assetId: string) {
  const active = activeDownloads.get(assetId);
  active?.task.release();
  activeDownloads.delete(assetId);
  lastPersistedAt.delete(assetId);
}

function assertNativeDownloadSupport() {
  if (!supportsPersistentDownloads()) {
    throw new Error('Les téléchargements persistants sont disponibles sur Android et iOS.');
  }
}

function toDownloadError(error: unknown) {
  if (error instanceof Error && error.message) {
    if (error.name === 'AbortError') {
      return 'Le téléchargement a été annulé.';
    }
    return error.message;
  }
  return 'Le téléchargement a échoué. Vous pouvez le relancer.';
}
