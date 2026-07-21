import { useDeferredValue, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { PageHeader } from '@/components/common/page-header';
import { StatusPill } from '@/components/common/status-pill';
import { SongCard } from '@/components/songs/song-card';
import { SyncStatusBar } from '@/components/sync/sync-status-bar';
import { useCategories } from '@/hooks/songs/use-categories';
import { useSongs } from '@/hooks/songs/use-songs';
import { useConnectivityStore } from '@/stores/connectivity-store';
import { useSyncStore } from '@/stores/sync-store';
import { colors, radius, spacing, typography } from '@/theme/tokens';
import type { SongFilters, SongSummary } from '@/types/song';

export default function SongsScreen() {
  const networkStatus = useConnectivityStore((state) => state.status);
  const syncPhase = useSyncStore((state) => state.phase);
  const lastSuccessfulSyncAt = useSyncStore((state) => state.lastSuccessfulSyncAt);
  const requestSync = useSyncStore((state) => state.requestSync);
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [hasPdf, setHasPdf] = useState<boolean | null>(null);
  const [hasAudio, setHasAudio] = useState<boolean | null>(null);
  const [sort, setSort] = useState<SongFilters['sort']>('title,asc');

  const filters = useMemo<SongFilters>(
    () => ({ search: deferredSearch, categoryId, hasPdf, hasAudio, sort }),
    [categoryId, deferredSearch, hasAudio, hasPdf, sort],
  );
  const categoriesQuery = useCategories();
  const songsQuery = useSongs(filters);
  const songs = useMemo(
    () => songsQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [songsQuery.data],
  );
  const totalSongs = songsQuery.data?.pages[0]?.totalElements ?? 0;

  const errorDescription =
    songsQuery.error instanceof Error
      ? songsQuery.error.message
      : 'La base locale ne peut pas être lue pour le moment.';

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <FlatList
        contentContainerStyle={styles.listContent}
        data={songs}
        keyExtractor={(song) => song.id}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View>
            <View style={styles.brandRow}>
              <View style={styles.brandMark} accessibilityElementsHidden>
                <Text style={styles.brandSymbol}>♪</Text>
              </View>
              <View style={styles.brandText}>
                <Text style={styles.brandEyebrow}>FITIA</Text>
                <Text style={styles.brandName}>Chorale</Text>
              </View>
              <StatusPill status={networkStatus} />
            </View>

            <PageHeader
              title="Chansons"
              subtitle="Retrouvez les chants, partitions et pistes de la chorale."
            />

            <SyncStatusBar variant="dark" />

            <View style={styles.searchBox}>
              <Text style={styles.searchIcon} accessibilityElementsHidden>
                ⌕
              </Text>
              <TextInput
                accessibilityLabel="Rechercher une chanson"
                autoCorrect={false}
                onChangeText={setSearch}
                placeholder="Rechercher un titre ou un auteur"
                placeholderTextColor={colors.textMuted}
                returnKeyType="search"
                style={styles.searchInput}
                value={search}
              />
              {search ? (
                <Pressable accessibilityLabel="Effacer la recherche" onPress={() => setSearch('')}>
                  <Text style={styles.clearSearch}>×</Text>
                </Pressable>
              ) : null}
            </View>

            <ScrollView
              accessibilityLabel="Filtres de catégories"
              contentContainerStyle={styles.categoryFilters}
              horizontal
              showsHorizontalScrollIndicator={false}>
              <FilterChip label="Toutes" onPress={() => setCategoryId(null)} selected={categoryId === null} />
              {(categoriesQuery.data ?? []).map((category) => (
                <FilterChip
                  key={category.id}
                  label={category.name}
                  onPress={() => setCategoryId(category.id)}
                  selected={categoryId === category.id}
                />
              ))}
            </ScrollView>

            <View style={styles.secondaryFilters}>
              <FilterChip
                label="Avec partition"
                onPress={() => setHasPdf((value) => (value ? null : true))}
                selected={hasPdf === true}
              />
              <FilterChip
                label="Avec audio"
                onPress={() => setHasAudio((value) => (value ? null : true))}
                selected={hasAudio === true}
              />
              <Pressable
                accessibilityLabel="Changer le tri"
                accessibilityRole="button"
                onPress={() => setSort((value) => (value === 'title,asc' ? 'createdAt,desc' : 'title,asc'))}
                style={styles.sortButton}>
                <Text style={styles.sortText}>{sort === 'title,asc' ? 'A → Z' : 'Plus récentes'}</Text>
                <Text style={styles.sortSymbol}>⇅</Text>
              </Pressable>
            </View>

            <View style={styles.resultHeader}>
              <Text style={styles.resultCount}>
                {totalSongs} {totalSongs > 1 ? 'chansons' : 'chanson'}
              </Text>
              {syncPhase === 'syncing' ? (
                <Text style={styles.refreshText}>Mise à jour…</Text>
              ) : null}
            </View>
          </View>
        }
        ListEmptyComponent={
          songsQuery.isLoading || (syncPhase === 'syncing' && !lastSuccessfulSyncAt) ? (
            <View style={styles.loadingState}>
              <ActivityIndicator color={colors.accent500} size="large" />
              <Text style={styles.loadingText}>
                {songsQuery.isLoading ? 'Lecture du répertoire local…' : 'Première synchronisation…'}
              </Text>
            </View>
          ) : songsQuery.isError ? (
            <ErrorState
              title="Catalogue local indisponible"
              description={errorDescription}
              onRetry={() => songsQuery.refetch()}
            />
          ) : (
            <EmptyState
              symbol="⌕"
              title={lastSuccessfulSyncAt ? 'Aucune chanson trouvée' : 'Catalogue local vide'}
              description={
                lastSuccessfulSyncAt
                  ? 'Modifiez la recherche ou retirez un filtre pour afficher d’autres résultats.'
                  : networkStatus === 'offline'
                    ? 'Connectez-vous une première fois pour enregistrer le catalogue sur cet appareil.'
                    : 'Utilisez Actualiser pour lancer la première synchronisation.'
              }
            />
          )
        }
        ListFooterComponent={
          songsQuery.isFetchingNextPage ? (
            <ActivityIndicator color={colors.accent500} style={styles.footerLoader} />
          ) : null
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        onEndReached={() => {
          if (songsQuery.hasNextPage && !songsQuery.isFetchingNextPage) {
            void songsQuery.fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl
            colors={[colors.accent600]}
            onRefresh={requestSync}
            refreshing={syncPhase === 'syncing'}
            tintColor={colors.accent500}
          />
        }
        renderItem={({ item }: { item: SongSummary }) => <SongCard song={item} />}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

function FilterChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.filter, selected && styles.filterActive]}>
      <Text style={[styles.filterText, selected && styles.filterTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: colors.primary900,
    flex: 1,
  },
  listContent: {
    alignSelf: 'center',
    maxWidth: 960,
    paddingBottom: spacing.xxl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    width: '100%',
  },
  brandRow: {
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: spacing.xl,
  },
  brandMark: {
    alignItems: 'center',
    backgroundColor: colors.accent500,
    borderRadius: radius.md,
    height: 46,
    justifyContent: 'center',
    marginRight: spacing.sm,
    width: 46,
  },
  brandSymbol: {
    color: colors.primary900,
    fontSize: 27,
    fontWeight: '900',
  },
  brandText: {
    flex: 1,
  },
  brandEyebrow: {
    color: colors.accent300,
    fontSize: typography.caption,
    fontWeight: '900',
    letterSpacing: 2.2,
  },
  brandName: {
    color: colors.onPrimary,
    fontSize: typography.title,
    fontWeight: '800',
  },
  searchBox: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    flexDirection: 'row',
    marginTop: spacing.lg,
    minHeight: 54,
    paddingHorizontal: spacing.md,
  },
  searchIcon: {
    color: colors.primary700,
    fontSize: 25,
    marginRight: spacing.sm,
  },
  searchInput: {
    color: colors.text,
    flex: 1,
    fontSize: typography.body,
    minHeight: 50,
  },
  clearSearch: {
    color: colors.textMuted,
    fontSize: 28,
    paddingHorizontal: spacing.xs,
  },
  categoryFilters: {
    gap: spacing.sm,
    paddingVertical: spacing.lg,
  },
  secondaryFilters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  filter: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: radius.full,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 40,
    paddingHorizontal: spacing.md,
  },
  filterActive: {
    backgroundColor: colors.accent500,
    borderColor: colors.accent500,
  },
  filterText: {
    color: colors.onPrimary,
    fontSize: typography.small,
    fontWeight: '700',
  },
  filterTextActive: {
    color: colors.primary900,
    fontWeight: '900',
  },
  sortButton: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.full,
    flexDirection: 'row',
    gap: spacing.xs,
    justifyContent: 'center',
    minHeight: 40,
    paddingHorizontal: spacing.md,
  },
  sortText: {
    color: colors.primary700,
    fontSize: typography.small,
    fontWeight: '800',
  },
  sortSymbol: {
    color: colors.accent700,
    fontSize: typography.body,
  },
  resultHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    marginTop: spacing.xl,
  },
  resultCount: {
    color: colors.onPrimary,
    fontSize: typography.body,
    fontWeight: '800',
  },
  refreshText: {
    color: colors.primary100,
    fontSize: typography.small,
  },
  loadingState: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xxl,
  },
  loadingText: {
    color: colors.textMuted,
    fontSize: typography.body,
    marginTop: spacing.md,
  },
  separator: {
    height: spacing.md,
  },
  footerLoader: {
    marginTop: spacing.lg,
  },
});
