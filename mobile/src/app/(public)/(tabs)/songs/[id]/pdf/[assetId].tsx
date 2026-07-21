import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ErrorState } from '@/components/common/error-state';
import { PdfViewer } from '@/components/pdf/pdf-viewer';
import { useAssetDownload } from '@/hooks/downloads/use-downloads';
import { useSong } from '@/hooks/songs/use-song';
import { toAbsoluteMediaUrl } from '@/services/media/media-url';
import { useConnectivityStore } from '@/stores/connectivity-store';
import { colors, spacing, typography } from '@/theme/tokens';

export default function PdfReaderScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[]; assetId?: string | string[] }>();
  const songId = firstParam(params.id);
  const assetId = firstParam(params.assetId);
  const songQuery = useSong(songId);
  const downloadQuery = useAssetDownload(assetId ?? '');
  const networkStatus = useConnectivityStore((state) => state.status);
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [readerError, setReaderError] = useState<string | null>(null);

  const asset = useMemo(
    () => songQuery.data?.assets.find((item) => item.id === assetId && item.assetType === 'PARTITION_PDF'),
    [assetId, songQuery.data?.assets],
  );
  const localFile = downloadQuery.data;
  const uri =
    localFile?.localPath && ['DOWNLOADED', 'OUTDATED'].includes(localFile.status)
      ? localFile.localPath
      : networkStatus !== 'offline'
        ? toAbsoluteMediaUrl(asset?.publicUrl ?? null)
        : null;

  const onLoadComplete = useCallback((pages: number) => {
    setPageCount(pages);
    setReaderError(null);
  }, []);
  const onPageChanged = useCallback((nextPage: number) => setPage(nextPage), []);
  const onError = useCallback((message: string) => setReaderError(message), []);

  if (songQuery.isLoading || downloadQuery.isLoading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator color={colors.accent600} size="large" />
        <Text style={styles.loadingText}>Ouverture de la partition…</Text>
      </SafeAreaView>
    );
  }

  if (!asset || !uri || readerError) {
    const description = readerError
      ? `Le document ne peut pas être affiché : ${readerError}`
      : !asset
        ? "Cette partition n'existe plus dans le catalogue local."
        : 'Téléchargez cette partition avant de la consulter hors connexion.';
    return (
      <SafeAreaView style={styles.errorScreen}>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>‹ Retour</Text>
        </Pressable>
        <ErrorState title="Partition indisponible" description={description} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>‹ Retour</Text>
        </Pressable>
        <View style={styles.heading}>
          <Text numberOfLines={1} style={styles.title}>
            {songQuery.data?.title}
          </Text>
          <Text style={styles.pageLabel}>
            Page {page}{pageCount ? ` / ${pageCount}` : ''}
          </Text>
        </View>
        <View style={styles.pageControls}>
          <PageButton disabled={page <= 1} label="Page précédente" onPress={() => setPage((value) => Math.max(1, value - 1))} symbol="‹" />
          <PageButton
            disabled={pageCount > 0 && page >= pageCount}
            label="Page suivante"
            onPress={() => setPage((value) => Math.min(pageCount || value + 1, value + 1))}
            symbol="›"
          />
        </View>
      </View>
      {localFile?.status === 'OUTDATED' ? (
        <View style={styles.warning}>
          <Text style={styles.warningText}>Version locale ancienne — une mise à jour est disponible.</Text>
        </View>
      ) : null}
      <View style={styles.reader}>
        <PdfViewer
          onError={onError}
          onLoadComplete={onLoadComplete}
          onPageChanged={onPageChanged}
          page={page}
          uri={uri}
        />
      </View>
    </SafeAreaView>
  );
}

function PageButton({
  disabled,
  label,
  onPress,
  symbol,
}: {
  disabled: boolean;
  label: string;
  onPress: () => void;
  symbol: string;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[styles.pageButton, disabled && styles.pageButtonDisabled]}>
      <Text style={styles.pageButtonText}>{symbol}</Text>
    </Pressable>
  );
}

function firstParam(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: colors.primary900,
    flex: 1,
  },
  centered: {
    alignItems: 'center',
    backgroundColor: colors.background,
    flex: 1,
    justifyContent: 'center',
  },
  loadingText: {
    color: colors.textMuted,
    fontSize: typography.body,
    marginTop: spacing.md,
  },
  errorScreen: {
    backgroundColor: colors.background,
    flex: 1,
    padding: spacing.lg,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: 68,
    paddingHorizontal: spacing.md,
  },
  backButton: {
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 76,
  },
  backText: {
    color: colors.accent500,
    fontSize: typography.body,
    fontWeight: '800',
  },
  heading: {
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },
  title: {
    color: colors.onPrimary,
    fontSize: typography.body,
    fontWeight: '800',
  },
  pageLabel: {
    color: colors.primary100,
    fontSize: typography.caption,
    marginTop: 2,
  },
  pageControls: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  pageButton: {
    alignItems: 'center',
    backgroundColor: colors.primary700,
    borderRadius: 22,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  pageButtonDisabled: {
    opacity: 0.35,
  },
  pageButtonText: {
    color: colors.onPrimary,
    fontSize: 28,
    lineHeight: 30,
  },
  warning: {
    backgroundColor: colors.warning,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  warningText: {
    color: colors.primary900,
    fontSize: typography.small,
    fontWeight: '800',
    textAlign: 'center',
  },
  reader: {
    backgroundColor: colors.surface,
    flex: 1,
  },
});
