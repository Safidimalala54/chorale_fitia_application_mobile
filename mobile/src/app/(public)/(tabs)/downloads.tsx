import { type Href, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { PageHeader } from '@/components/common/page-header';
import { Screen } from '@/components/common/screen';
import { formatBytes } from '@/components/media/song-asset-card';
import { useDownloadActions, useDownloads, useStorageUsage } from '@/hooks/downloads/use-downloads';
import { useGlobalAudio } from '@/providers/audio-provider';
import { supportsPersistentDownloads } from '@/services/downloads/download-manager';
import { useDownloadStore } from '@/stores/download-store';
import { colors, radius, shadow, spacing, typography } from '@/theme/tokens';
import type { DownloadListItem, DownloadRuntime } from '@/types/download';
import type { SongAsset } from '@/types/song';

export default function DownloadsScreen() {
  const downloadsQuery = useDownloads();
  const storageQuery = useStorageUsage();
  const runtimeItems = useDownloadStore((state) => state.items);
  const actions = useDownloadActions();
  const downloads = downloadsQuery.data ?? [];

  return (
    <Screen background="light">
      <PageHeader
        darkText
        title="Hors ligne"
        subtitle="Gérez les partitions et pistes enregistrées sur cet appareil."
      />

      <View style={styles.storageCard}>
        <View>
          <Text style={styles.storageLabel}>Espace utilisé</Text>
          <Text style={styles.storageValue}>{formatBytes(storageQuery.data ?? 0)}</Text>
        </View>
        <View style={styles.offlineBadge}>
          <Text style={styles.offlineBadgeText}>{downloads.length ? `${downloads.length} fichier${downloads.length > 1 ? 's' : ''}` : 'Prêt'}</Text>
        </View>
      </View>

      {!supportsPersistentDownloads() ? (
        <View style={styles.webNotice}>
          <Text style={styles.webNoticeTitle}>Stockage mobile</Text>
          <Text style={styles.webNoticeText}>Les téléchargements persistants sont disponibles dans l’application Android et iOS.</Text>
        </View>
      ) : null}

      {downloadsQuery.isLoading ? (
        <ActivityIndicator color={colors.accent600} size="large" />
      ) : downloadsQuery.isError ? (
        <ErrorState
          title="Stockage indisponible"
          description={downloadsQuery.error instanceof Error ? downloadsQuery.error.message : 'Les fichiers locaux ne peuvent pas être lus.'}
          onRetry={() => downloadsQuery.refetch()}
        />
      ) : downloads.length ? (
        <View style={styles.list}>
          {downloads.map((item) => (
            <DownloadCard
              actions={actions}
              item={item}
              key={item.assetId}
              runtime={runtimeItems[item.assetId] ?? null}
            />
          ))}
        </View>
      ) : (
        <EmptyState
          symbol="↓"
          title="Aucun téléchargement"
          description="Les contenus choisis pour une utilisation hors ligne seront listés avec leur progression."
        />
      )}
    </Screen>
  );
}

function DownloadCard({
  item,
  runtime,
  actions,
}: {
  item: DownloadListItem;
  runtime: DownloadRuntime | null;
  actions: ReturnType<typeof useDownloadActions>;
}) {
  const router = useRouter();
  const audio = useGlobalAudio();
  const [actionError, setActionError] = useState<string | null>(null);
  const paused = item.status === 'DOWNLOADING' && Boolean(item.resumeData);
  const active = runtime?.status === 'DOWNLOADING' && !paused;
  const stored = item.status === 'DOWNLOADED' || item.status === 'OUTDATED';
  const bytesWritten = runtime?.bytesWritten ?? item.bytesWritten;
  const totalBytes = runtime?.totalBytes || item.totalBytes || item.fileSize;
  const progress = totalBytes > 0 ? Math.min(1, bytesWritten / totalBytes) : 0;
  const isAudio = item.assetType === 'PLAYBACK_AUDIO' || item.assetType === 'FULL_AUDIO';
  const isPdf = item.assetType === 'PARTITION_PDF';
  const isPlaying = audio.track?.assetId === item.assetId && audio.isPlaying;

  function run(action: () => Promise<void>) {
    setActionError(null);
    void action().catch((error) => {
      setActionError(error instanceof Error ? error.message : "L'action n'a pas pu aboutir.");
    });
  }

  function open() {
    if (!item.localPath || !stored) {
      setActionError('Le fichier local n’est pas disponible.');
      return;
    }
    if (isPdf) {
      router.push({
        pathname: '/songs/[id]/pdf/[assetId]',
        params: { id: item.songId, assetId: item.assetId },
      } as unknown as Href);
      return;
    }
    if (isAudio) {
      audio.playTrack({
        assetId: item.assetId,
        songId: item.songId,
        title: item.songTitle ?? item.displayName,
        artist: item.composer,
        uri: item.localPath,
        artworkUrl: null,
      });
    }
  }

  return (
    <View style={styles.fileCard}>
      <View style={styles.fileHeading}>
        <View style={styles.fileIcon}>
          <Text style={styles.fileIconText}>{isPdf ? '▤' : isAudio ? '▷' : '▧'}</Text>
        </View>
        <View style={styles.fileText}>
          <Text numberOfLines={1} style={styles.fileTitle}>{item.songTitle ?? item.displayName}</Text>
          <Text numberOfLines={1} style={styles.fileSubtitle}>{downloadTypeLabel(item)} · {formatBytes(item.fileSize)}</Text>
        </View>
        <View style={[styles.statusPill, (item.status === 'FAILED' || item.status === 'OUTDATED') && styles.statusPillWarning]}>
          <Text style={styles.statusText}>{downloadStatusLabel(item, active, paused)}</Text>
        </View>
      </View>

      {active || paused ? (
        <View style={styles.progressBlock}>
          <View style={styles.progressTrack}>
            <View style={[styles.progressValue, { width: `${progress * 100}%` }]} />
          </View>
          <Text style={styles.progressText}>{formatBytes(bytesWritten)} / {formatBytes(totalBytes)}</Text>
        </View>
      ) : null}

      {actionError || item.error ? <Text style={styles.errorText}>{actionError || item.error}</Text> : null}

      <View style={styles.actions}>
        {stored && (isPdf || isAudio) ? <SmallButton label={isPlaying ? 'Pause' : isPdf ? 'Ouvrir' : 'Écouter'} onPress={open} primary /> : null}
        {active ? (
          <SmallButton label="Suspendre" onPress={() => run(() => actions.pause(item.assetId, item.songId))} />
        ) : paused ? (
          <>
            <SmallButton label="Reprendre" onPress={() => run(() => actions.resume(item.assetId, item.songId))} />
            <SmallButton label="Annuler" onPress={() => run(() => actions.cancel(item.assetId, item.songId))} />
          </>
        ) : item.status === 'FAILED' && item.remoteUrl ? (
          <>
            <SmallButton label="Réessayer" onPress={() => run(() => actions.start(item.songId, toSongAsset(item)))} />
            <SmallButton label="Effacer" onPress={() => run(() => actions.remove(item.assetId, item.songId))} />
          </>
        ) : (
          <>
            {item.status === 'OUTDATED' && item.remoteUrl && item.songTitle ? (
              <SmallButton label="Mettre à jour" onPress={() => run(() => actions.start(item.songId, toSongAsset(item)))} />
            ) : null}
            <SmallButton label="Supprimer" onPress={() => run(() => actions.remove(item.assetId, item.songId))} />
          </>
        )}
      </View>
    </View>
  );
}

function SmallButton({ label, onPress, primary = false }: { label: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[styles.action, primary && styles.actionPrimary]}>
      <Text style={[styles.actionText, primary && styles.actionTextPrimary]}>{label}</Text>
    </Pressable>
  );
}

function toSongAsset(item: DownloadListItem): SongAsset {
  return {
    id: item.assetId,
    assetType: item.assetType,
    fileName: item.displayName,
    originalFileName: item.displayName,
    mimeType: item.mimeType,
    fileSize: item.fileSize,
    publicUrl: item.remoteUrl,
    checksum: item.checksum,
    durationSeconds: null,
    pageCount: null,
    version: item.remoteVersion,
    updatedAt: item.updatedAt,
  };
}

function downloadTypeLabel(item: DownloadListItem) {
  switch (item.assetType) {
    case 'PARTITION_PDF': return 'Partition PDF';
    case 'PLAYBACK_AUDIO': return 'Playback';
    case 'FULL_AUDIO': return 'Musique complète';
    default: return 'Couverture';
  }
}

function downloadStatusLabel(item: DownloadListItem, active: boolean, paused: boolean) {
  if (active) return 'En cours';
  if (paused) return 'Suspendu';
  if (item.status === 'DOWNLOADED') return 'Disponible';
  if (item.status === 'OUTDATED') return 'À actualiser';
  if (item.status === 'FAILED') return 'Échec';
  return item.status;
}

const styles = StyleSheet.create({
  storageCard: {
    alignItems: 'center',
    backgroundColor: colors.primary900,
    borderRadius: radius.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: spacing.xl,
    padding: spacing.lg,
  },
  storageLabel: { color: colors.primary100, fontSize: typography.small },
  storageValue: { color: colors.onPrimary, fontSize: typography.title, fontWeight: '800', marginTop: spacing.xs },
  offlineBadge: { backgroundColor: colors.accent500, borderRadius: radius.full, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  offlineBadgeText: { color: colors.primary900, fontSize: typography.small, fontWeight: '900' },
  webNotice: { backgroundColor: colors.primary50, borderRadius: radius.md, marginBottom: spacing.xl, padding: spacing.md },
  webNoticeTitle: { color: colors.primary900, fontSize: typography.body, fontWeight: '800' },
  webNoticeText: { color: colors.textMuted, fontSize: typography.small, lineHeight: 20, marginTop: spacing.xs },
  list: { gap: spacing.md },
  fileCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, ...shadow.card },
  fileHeading: { alignItems: 'center', flexDirection: 'row' },
  fileIcon: { alignItems: 'center', backgroundColor: colors.primary50, borderRadius: radius.md, height: 44, justifyContent: 'center', width: 44 },
  fileIconText: { color: colors.primary700, fontSize: typography.title, fontWeight: '900' },
  fileText: { flex: 1, marginHorizontal: spacing.md, minWidth: 0 },
  fileTitle: { color: colors.primary900, fontSize: typography.body, fontWeight: '800' },
  fileSubtitle: { color: colors.textMuted, fontSize: typography.caption, marginTop: spacing.xs },
  statusPill: { backgroundColor: colors.accent100, borderRadius: radius.full, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  statusPillWarning: { backgroundColor: '#FFF3D6' },
  statusText: { color: colors.primary700, fontSize: typography.caption, fontWeight: '800' },
  progressBlock: { marginTop: spacing.md },
  progressTrack: { backgroundColor: colors.border, borderRadius: radius.full, height: 6, overflow: 'hidden' },
  progressValue: { backgroundColor: colors.accent600, borderRadius: radius.full, height: 6 },
  progressText: { color: colors.textMuted, fontSize: typography.caption, marginTop: spacing.xs, textAlign: 'right' },
  errorText: { color: colors.error, fontSize: typography.small, marginTop: spacing.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  action: { alignItems: 'center', borderColor: colors.primary700, borderRadius: radius.full, borderWidth: 1, justifyContent: 'center', minHeight: 40, paddingHorizontal: spacing.md },
  actionPrimary: { backgroundColor: colors.primary700 },
  actionText: { color: colors.primary700, fontSize: typography.small, fontWeight: '800' },
  actionTextPrimary: { color: colors.onPrimary },
});
