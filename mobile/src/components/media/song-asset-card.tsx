import { type Href, useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAssetDownload, useDownloadActions } from '@/hooks/downloads/use-downloads';
import { useGlobalAudio } from '@/providers/audio-provider';
import { supportsPersistentDownloads } from '@/services/downloads/download-manager';
import { toAbsoluteMediaUrl } from '@/services/media/media-url';
import { useConnectivityStore } from '@/stores/connectivity-store';
import { colors, radius, shadow, spacing, typography } from '@/theme/tokens';
import type { DownloadedFile } from '@/types/download';
import type { SongAsset, SongAssetType } from '@/types/song';

type SongAssetCardProps = {
  asset: SongAsset;
  songId: string;
  songTitle: string;
  composer: string | null;
  artworkUrl: string | null;
  offlineEnabled: boolean;
};

const assetLabels: Record<SongAssetType, string> = {
  COVER_IMAGE: 'Image de couverture',
  PARTITION_PDF: 'Partition PDF',
  PLAYBACK_AUDIO: 'Playback',
  FULL_AUDIO: 'Musique complète',
};

export function SongAssetCard({
  asset,
  songId,
  songTitle,
  composer,
  artworkUrl,
  offlineEnabled,
}: SongAssetCardProps) {
  const router = useRouter();
  const networkStatus = useConnectivityStore((state) => state.status);
  const audio = useGlobalAudio();
  const download = useAssetDownload(asset.id);
  const actions = useDownloadActions();
  const [launching, setLaunching] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const record = download.data;
  const runtime = download.runtime;
  const isAudio = asset.assetType === 'PLAYBACK_AUDIO' || asset.assetType === 'FULL_AUDIO';
  const isPdf = asset.assetType === 'PARTITION_PDF';
  const isPlaying = audio.track?.assetId === asset.id && audio.isPlaying;
  const paused = record?.status === 'DOWNLOADING' && Boolean(record.resumeData);
  const activelyDownloading = runtime?.status === 'DOWNLOADING' && !paused;
  const bytesWritten = runtime?.bytesWritten ?? record?.bytesWritten ?? 0;
  const totalBytes = runtime?.totalBytes || record?.totalBytes || asset.fileSize;
  const progress = totalBytes > 0 ? Math.min(1, bytesWritten / totalBytes) : 0;
  const availableOffline = record?.status === 'DOWNLOADED' || record?.status === 'OUTDATED';
  const canDownload = offlineEnabled && asset.publicUrl && supportsPersistentDownloads();

  function report(action: () => Promise<void>) {
    setActionError(null);
    void action().catch((error) => {
      setActionError(error instanceof Error ? error.message : "L'action n'a pas pu aboutir.");
    });
  }

  function startDownload() {
    setLaunching(true);
    setActionError(null);
    void actions
      .start(songId, asset)
      .catch((error) => {
        setActionError(error instanceof Error ? error.message : 'Le téléchargement a échoué.');
      })
      .finally(() => setLaunching(false));
  }

  function openAsset() {
    if (isPdf) {
      router.push({
        pathname: '/songs/[id]/pdf/[assetId]',
        params: { id: songId, assetId: asset.id },
      } as unknown as Href);
      return;
    }
    if (!isAudio) {
      return;
    }

    const uri =
      availableOffline && record?.localPath
        ? record.localPath
        : networkStatus !== 'offline'
          ? toAbsoluteMediaUrl(asset.publicUrl)
          : null;
    if (!uri) {
      setActionError('Téléchargez cette piste avant de la lire hors connexion.');
      return;
    }
    audio.playTrack({
      assetId: asset.id,
      songId,
      title: songTitle,
      artist: composer,
      uri,
      artworkUrl: toAbsoluteMediaUrl(artworkUrl),
    });
  }

  return (
    <View style={styles.card}>
      <View style={styles.headingRow}>
        <View style={styles.assetIcon}>
          <Text style={styles.assetSymbol}>{isPdf ? '▤' : isAudio ? '▷' : '▧'}</Text>
        </View>
        <View style={styles.assetTextBox}>
          <Text style={styles.assetTitle}>{assetLabels[asset.assetType]}</Text>
          <Text style={styles.assetDetail}>{assetDetail(asset)}</Text>
        </View>
        <StatusLabel record={record} activelyDownloading={activelyDownloading} paused={paused} />
      </View>

      {activelyDownloading || paused ? (
        <View style={styles.progressBlock}>
          <View style={styles.progressTrack}>
            <View style={[styles.progressValue, { width: `${progress * 100}%` }]} />
          </View>
          <Text style={styles.progressText}>
            {formatBytes(bytesWritten)} / {formatBytes(totalBytes)}
          </Text>
        </View>
      ) : null}

      {record?.status === 'OUTDATED' ? (
        <Text style={styles.warningText}>Une version plus récente est disponible.</Text>
      ) : null}
      {actionError || record?.error ? <Text style={styles.errorText}>{actionError || record?.error}</Text> : null}

      <View style={styles.actions}>
        {isAudio || isPdf ? (
          <ActionButton
            label={isAudio ? (isPlaying ? 'Pause' : 'Écouter') : 'Ouvrir'}
            onPress={openAsset}
            primary
          />
        ) : null}
        {activelyDownloading ? (
          <ActionButton label="Suspendre" onPress={() => report(() => actions.pause(asset.id, songId))} />
        ) : paused ? (
          <>
            <ActionButton label="Reprendre" onPress={() => report(() => actions.resume(asset.id, songId))} />
            <ActionButton label="Annuler" onPress={() => report(() => actions.cancel(asset.id, songId))} />
          </>
        ) : availableOffline ? (
          <>
            {record?.status === 'OUTDATED' && canDownload ? (
              <ActionButton label="Mettre à jour" onPress={startDownload} />
            ) : null}
            <ActionButton label="Supprimer" onPress={() => report(() => actions.remove(asset.id, songId))} />
          </>
        ) : canDownload ? (
          <ActionButton
            disabled={launching}
            label={record?.status === 'FAILED' ? 'Réessayer' : launching ? 'Préparation…' : 'Télécharger'}
            onPress={startDownload}
          />
        ) : null}
      </View>

      {!supportsPersistentDownloads() && Platform.OS === 'web' ? (
        <Text style={styles.platformHint}>Le stockage persistant est proposé dans l’application Android/iOS.</Text>
      ) : !offlineEnabled ? (
        <Text style={styles.platformHint}>Le téléchargement hors ligne n’est pas autorisé pour ce chant.</Text>
      ) : null}
    </View>
  );
}

function StatusLabel({
  record,
  activelyDownloading,
  paused,
}: {
  record: DownloadedFile | null | undefined;
  activelyDownloading: boolean;
  paused: boolean;
}) {
  const status = activelyDownloading
    ? 'En cours'
    : paused
      ? 'Suspendu'
      : record?.status === 'DOWNLOADED'
        ? 'Hors ligne'
        : record?.status === 'OUTDATED'
          ? 'À actualiser'
          : record?.status === 'FAILED'
            ? 'Échec'
            : 'En ligne';
  const alert = record?.status === 'FAILED' || record?.status === 'OUTDATED';
  return (
    <View style={[styles.status, alert && styles.statusAlert]}>
      <Text style={[styles.statusText, alert && styles.statusTextAlert]}>{status}</Text>
    </View>
  );
}

function ActionButton({
  label,
  onPress,
  disabled = false,
  primary = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[styles.action, primary && styles.actionPrimary, disabled && styles.actionDisabled]}>
      <Text style={[styles.actionText, primary && styles.actionTextPrimary]}>{label}</Text>
    </Pressable>
  );
}

function assetDetail(asset: SongAsset) {
  if (asset.pageCount) {
    return `${asset.pageCount} page${asset.pageCount > 1 ? 's' : ''} · ${formatBytes(asset.fileSize)}`;
  }
  if (asset.durationSeconds) {
    return `${formatDuration(asset.durationSeconds)} · ${formatBytes(asset.fileSize)}`;
  }
  return formatBytes(asset.fileSize);
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) {
    return `${Math.max(0, Math.round(bytes))} o`;
  }
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

function formatDuration(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
    ...shadow.card,
  },
  headingRow: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  assetIcon: {
    alignItems: 'center',
    backgroundColor: colors.primary50,
    borderRadius: radius.md,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  assetSymbol: {
    color: colors.primary700,
    fontSize: typography.title,
    fontWeight: '900',
  },
  assetTextBox: {
    flex: 1,
    marginHorizontal: spacing.md,
    minWidth: 0,
  },
  assetTitle: {
    color: colors.primary900,
    fontSize: typography.body,
    fontWeight: '800',
  },
  assetDetail: {
    color: colors.textMuted,
    fontSize: typography.caption,
    marginTop: spacing.xs,
  },
  status: {
    backgroundColor: colors.accent100,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  statusAlert: {
    backgroundColor: '#FFF3D6',
  },
  statusText: {
    color: colors.accent700,
    fontSize: typography.caption,
    fontWeight: '800',
  },
  statusTextAlert: {
    color: '#815600',
  },
  progressBlock: {
    marginTop: spacing.md,
  },
  progressTrack: {
    backgroundColor: colors.border,
    borderRadius: radius.full,
    height: 6,
    overflow: 'hidden',
  },
  progressValue: {
    backgroundColor: colors.accent600,
    borderRadius: radius.full,
    height: 6,
  },
  progressText: {
    color: colors.textMuted,
    fontSize: typography.caption,
    marginTop: spacing.xs,
    textAlign: 'right',
  },
  warningText: {
    color: '#815600',
    fontSize: typography.small,
    marginTop: spacing.sm,
  },
  errorText: {
    color: colors.error,
    fontSize: typography.small,
    marginTop: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  action: {
    alignItems: 'center',
    borderColor: colors.primary700,
    borderRadius: radius.full,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 40,
    paddingHorizontal: spacing.md,
  },
  actionPrimary: {
    backgroundColor: colors.primary700,
  },
  actionDisabled: {
    opacity: 0.5,
  },
  actionText: {
    color: colors.primary700,
    fontSize: typography.small,
    fontWeight: '800',
  },
  actionTextPrimary: {
    color: colors.onPrimary,
  },
  platformHint: {
    color: colors.textMuted,
    fontSize: typography.caption,
    marginTop: spacing.sm,
  },
});
