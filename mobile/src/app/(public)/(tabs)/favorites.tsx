import { useMemo } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { PageHeader } from '@/components/common/page-header';
import { SongCard } from '@/components/songs/song-card';
import { useSongs } from '@/hooks/songs/use-songs';
import { colors, spacing, typography } from '@/theme/tokens';
import type { SongFilters, SongSummary } from '@/types/song';

const filters: SongFilters = {
  search: '',
  categoryId: null,
  hasPdf: null,
  hasAudio: null,
  sort: 'title,asc',
  favoriteOnly: true,
};

export default function FavoritesScreen() {
  const songsQuery = useSongs(filters);
  const songs = useMemo(
    () => songsQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [songsQuery.data],
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <FlatList
        contentContainerStyle={styles.content}
        data={songs}
        keyExtractor={(song) => song.id}
        ListHeaderComponent={
          <View style={styles.header}>
            <PageHeader
              darkText
              title="Favoris"
              subtitle="Votre sélection personnelle, conservée directement sur cet appareil."
            />
            {songs.length ? (
              <Text style={styles.count}>{songs.length} {songs.length > 1 ? 'chants favoris' : 'chant favori'}</Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          songsQuery.isLoading ? (
            <ActivityIndicator color={colors.accent600} size="large" />
          ) : songsQuery.isError ? (
            <ErrorState
              title="Favoris indisponibles"
              description={songsQuery.error instanceof Error ? songsQuery.error.message : 'La sélection locale ne peut pas être lue.'}
              onRetry={() => songsQuery.refetch()}
            />
          ) : (
            <EmptyState
              symbol="♡"
              title="Aucun favori"
              description="Ajoutez une chanson à vos favoris pour la retrouver rapidement, même hors connexion."
            />
          )
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        onEndReached={() => {
          if (songsQuery.hasNextPage && !songsQuery.isFetchingNextPage) {
            void songsQuery.fetchNextPage();
          }
        }}
        refreshControl={
          <RefreshControl
            colors={[colors.accent600]}
            onRefresh={() => void songsQuery.refetch()}
            refreshing={songsQuery.isRefetching}
            tintColor={colors.accent600}
          />
        }
        renderItem={({ item }: { item: SongSummary }) => <SongCard song={item} />}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.background, flex: 1 },
  content: {
    alignSelf: 'center',
    flexGrow: 1,
    maxWidth: 960,
    paddingBottom: 130,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    width: '100%',
  },
  header: { marginBottom: spacing.xl },
  count: { color: colors.primary700, fontSize: typography.small, fontWeight: '800', marginTop: spacing.md },
  separator: { height: spacing.md },
});
