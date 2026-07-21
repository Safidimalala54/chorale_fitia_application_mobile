import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { SongAssetCard } from '@/components/media/song-asset-card';
import { SyncStatusBar } from '@/components/sync/sync-status-bar';
import { useDownloadActions } from '@/hooks/downloads/use-downloads';
import { useToggleFavorite } from '@/hooks/favorites/use-toggle-favorite';
import { useSong } from '@/hooks/songs/use-song';
import { supportsPersistentDownloads } from '@/services/downloads/download-manager';
import { toAbsoluteMediaUrl } from '@/services/media/media-url';
import { useConnectivityStore } from '@/stores/connectivity-store';
import { useSyncStore } from '@/stores/sync-store';
import { colors, radius, spacing, typography } from '@/theme/tokens';

const updatedAtFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export default function SongDetailScreen() {
  const router = useRouter();
  const networkStatus = useConnectivityStore((state) => state.status);
  const requestSync = useSyncStore((state) => state.requestSync);
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const songQuery = useSong(id);
  const favoriteMutation = useToggleFavorite();
  const downloadActions = useDownloadActions();
  const [downloadAllPending, setDownloadAllPending] = useState(false);
  const [downloadAllError, setDownloadAllError] = useState<string | null>(null);

  if (songQuery.isLoading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator color={colors.accent600} size="large" />
        <Text style={styles.loadingText}>Chargement de la chanson…</Text>
      </SafeAreaView>
    );
  }

  if (songQuery.isError || !songQuery.data) {
    const description =
      songQuery.error instanceof Error
        ? songQuery.error.message
        : networkStatus === 'offline'
          ? "Cette chanson n'est pas enregistrée sur cet appareil."
          : 'Cette chanson ne peut pas être affichée avant la prochaine synchronisation.';
    return (
      <SafeAreaView style={styles.errorScreen}>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.backButtonLight}>
          <Text style={styles.backTextLight}>‹ Retour</Text>
        </Pressable>
        <ErrorState
          title="Chanson indisponible"
          description={description}
          onRetry={() => {
            void songQuery.refetch();
            requestSync();
          }}
        />
      </SafeAreaView>
    );
  }

  const song = songQuery.data;

  function downloadAll() {
    setDownloadAllPending(true);
    setDownloadAllError(null);
    void downloadActions
      .downloadSong(song)
      .catch((error) => {
        setDownloadAllError(error instanceof Error ? error.message : 'Les ressources n’ont pas pu être téléchargées.');
      })
      .finally(() => setDownloadAllPending(false));
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>‹ Chansons</Text>
        </Pressable>

        {song.coverImageUrl ? (
          <Image
            accessibilityLabel={`Couverture de ${song.title}`}
            source={{ uri: toAbsoluteMediaUrl(song.coverImageUrl) ?? song.coverImageUrl }}
            style={styles.hero}
          />
        ) : (
          <View style={[styles.hero, { backgroundColor: song.category.color || colors.primary700 }]}>
            <Text style={styles.heroSymbol}>♫</Text>
          </View>
        )}

        <View style={styles.contentCard}>
          <SyncStatusBar />

          <View style={styles.categoryRow}>
            <View style={[styles.categoryPill, { borderColor: song.category.color || colors.accent600 }]}>
              <Text style={styles.categoryText}>{song.category.name}</Text>
            </View>
            {song.offlineEnabled ? (
              <View style={styles.offlinePill}>
                <Text style={styles.offlineText}>Hors ligne autorisé</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.titleRow}>
            <Text accessibilityRole="header" style={styles.title}>
              {song.title}
            </Text>
            <Pressable
              accessibilityLabel={song.isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
              accessibilityRole="button"
              disabled={favoriteMutation.isPending}
              onPress={() => favoriteMutation.mutate(song.id)}
              style={[styles.favoriteButton, song.isFavorite && styles.favoriteButtonActive]}>
              <Text style={[styles.favoriteSymbol, song.isFavorite && styles.favoriteSymbolActive]}>
                {song.isFavorite ? '♥' : '♡'}
              </Text>
            </Pressable>
          </View>
          <Text style={styles.composer}>{song.composer || 'Auteur ou compositeur non renseigné'}</Text>
          <Text style={styles.updatedAt}>
            Mis à jour le {updatedAtFormatter.format(new Date(song.updatedAt))}
          </Text>

          <Section title="Paroles">
            <Text style={[styles.bodyText, !song.lyrics && styles.mutedText]}>
              {song.lyrics || 'Les paroles ne sont pas encore renseignées.'}
            </Text>
          </Section>

          {song.notes ? (
            <Section title="Notes">
              <Text style={styles.bodyText}>{song.notes}</Text>
            </Section>
          ) : null}

          <Section title="Ressources">
            {song.assets.length ? (
              <View>
                {song.offlineEnabled && supportsPersistentDownloads() ? (
                  <Pressable
                    accessibilityRole="button"
                    disabled={downloadAllPending}
                    onPress={downloadAll}
                    style={[styles.downloadAllButton, downloadAllPending && styles.buttonDisabled]}>
                    <Text style={styles.downloadAllText}>
                      {downloadAllPending ? 'Téléchargement en cours…' : 'Tout enregistrer hors ligne'}
                    </Text>
                  </Pressable>
                ) : null}
                {downloadAllError ? <Text style={styles.downloadError}>{downloadAllError}</Text> : null}
                <View style={styles.assetList}>
                  {song.assets.map((asset) => (
                    <SongAssetCard
                      artworkUrl={song.coverImageUrl}
                      asset={asset}
                      composer={song.composer}
                      key={asset.id}
                      offlineEnabled={song.offlineEnabled}
                      songId={song.id}
                      songTitle={song.title}
                    />
                  ))}
                </View>
              </View>
            ) : (
              <EmptyState
                symbol="↓"
                title="Aucune ressource associée"
                description="La partition et les pistes audio apparaîtront ici dès leur publication."
              />
            )}
          </Section>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.primary900, flex: 1 },
  scrollContent: { alignSelf: 'center', maxWidth: 760, paddingBottom: 130, width: '100%' },
  centered: { alignItems: 'center', backgroundColor: colors.background, flex: 1, justifyContent: 'center' },
  loadingText: { color: colors.textMuted, fontSize: typography.body, marginTop: spacing.md },
  errorScreen: { backgroundColor: colors.background, flex: 1, padding: spacing.lg },
  backButtonLight: { alignSelf: 'flex-start', justifyContent: 'center', marginBottom: spacing.xl, minHeight: 44 },
  backTextLight: { color: colors.primary700, fontSize: typography.body, fontWeight: '800' },
  backButton: { alignSelf: 'flex-start', justifyContent: 'center', margin: spacing.lg, minHeight: 44 },
  backText: { color: colors.onPrimary, fontSize: typography.body, fontWeight: '800' },
  hero: {
    alignItems: 'center',
    alignSelf: 'center',
    borderRadius: radius.lg,
    height: 250,
    justifyContent: 'center',
    marginBottom: -spacing.xl,
    width: '88%',
  },
  heroSymbol: { color: colors.onPrimary, fontSize: 80, fontWeight: '900' },
  contentCard: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    minHeight: 500,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xxl,
  },
  categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  categoryPill: {
    backgroundColor: colors.surface,
    borderRadius: radius.full,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  categoryText: { color: colors.primary700, fontSize: typography.small, fontWeight: '800' },
  offlinePill: {
    backgroundColor: colors.accent100,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  offlineText: { color: colors.accent700, fontSize: typography.small, fontWeight: '800' },
  titleRow: { alignItems: 'flex-start', flexDirection: 'row', gap: spacing.md },
  title: {
    color: colors.primary900,
    flex: 1,
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: -0.7,
    marginTop: spacing.lg,
  },
  favoriteButton: {
    alignItems: 'center',
    borderColor: colors.border,
    borderRadius: radius.full,
    borderWidth: 1,
    height: 48,
    justifyContent: 'center',
    marginTop: spacing.lg,
    width: 48,
  },
  favoriteButtonActive: { backgroundColor: colors.accent100, borderColor: colors.accent500 },
  favoriteSymbol: { color: colors.primary700, fontSize: 27 },
  favoriteSymbolActive: { color: colors.accent700 },
  composer: { color: colors.textMuted, fontSize: typography.body, marginTop: spacing.sm },
  updatedAt: { color: colors.textMuted, fontSize: typography.caption, marginTop: spacing.sm },
  section: { marginTop: spacing.xl },
  sectionTitle: { color: colors.primary900, fontSize: typography.title, fontWeight: '900', marginBottom: spacing.md },
  bodyText: { color: colors.text, fontSize: typography.body, lineHeight: 26 },
  mutedText: { color: colors.textMuted, fontStyle: 'italic' },
  assetList: { gap: spacing.sm, marginTop: spacing.md },
  downloadAllButton: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.accent500,
    borderRadius: radius.full,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: spacing.lg,
  },
  downloadAllText: { color: colors.primary900, fontSize: typography.small, fontWeight: '900' },
  buttonDisabled: { opacity: 0.55 },
  downloadError: { color: colors.error, fontSize: typography.small, marginTop: spacing.sm },
});
