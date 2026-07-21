import { useRouter } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { useToggleFavorite } from '@/hooks/favorites/use-toggle-favorite';
import { toAbsoluteMediaUrl } from '@/services/media/media-url';
import { colors, radius, shadow, spacing, typography } from '@/theme/tokens';
import type { SongSummary } from '@/types/song';

type SongCardProps = {
  song: SongSummary;
};

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export function SongCard({ song }: SongCardProps) {
  const router = useRouter();
  const favoriteMutation = useToggleFavorite();

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityHint="Ouvre le détail de la chanson"
        accessibilityRole="button"
        onPress={() => router.push({ pathname: '/songs/[id]', params: { id: song.id } })}
        style={({ pressed }) => [styles.mainAction, pressed && styles.pressed]}>
        {song.coverImageUrl ? (
          <Image
            accessibilityLabel={`Couverture de ${song.title}`}
            source={{ uri: toAbsoluteMediaUrl(song.coverImageUrl) ?? song.coverImageUrl }}
            style={styles.coverImage}
          />
        ) : (
          <View style={[styles.cover, { backgroundColor: song.category.color || colors.primary700 }]}>
            <Text style={styles.coverSymbol}>♫</Text>
          </View>
        )}

        <View style={styles.content}>
          <View style={styles.headingRow}>
            <View style={styles.headingText}>
              <Text numberOfLines={2} style={styles.title}>
                {song.title}
              </Text>
              <Text numberOfLines={1} style={styles.composer}>
                {song.composer || 'Auteur non renseigné'}
              </Text>
            </View>
            <Text style={styles.arrow}>›</Text>
          </View>

          <View style={styles.metaRow}>
            <View style={[styles.categoryPill, { borderColor: song.category.color || colors.accent600 }]}>
              <Text style={styles.categoryText}>{song.category.name}</Text>
            </View>
            <Text style={styles.date}>{dateFormatter.format(new Date(song.createdAt))}</Text>
          </View>

          <View style={styles.assetRow}>
            <AssetBadge active={song.hasPartition} label="PDF" symbol="▤" />
            <AssetBadge active={song.hasPlayback} label="Playback" symbol="▷" />
            <AssetBadge active={song.hasFullMusic} label="Musique" symbol="♪" />
            {song.offlineStatus !== 'NONE' ? <OfflineBadge status={song.offlineStatus} /> : null}
          </View>
        </View>
      </Pressable>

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
  );
}

function AssetBadge({ active, label, symbol }: { active: boolean; label: string; symbol: string }) {
  return (
    <View accessibilityLabel={`${label} ${active ? 'disponible' : 'indisponible'}`} style={[styles.asset, active && styles.assetActive]}>
      <Text style={[styles.assetText, active && styles.assetTextActive]}>
        {symbol} {label}
      </Text>
    </View>
  );
}

function OfflineBadge({ status }: { status: SongSummary['offlineStatus'] }) {
  const label = status === 'COMPLETE' ? 'Hors ligne' : status === 'PARTIAL' ? 'Partiel' : 'À actualiser';
  return (
    <View style={[styles.offlineBadge, status === 'OUTDATED' && styles.offlineBadgeWarning]}>
      <Text style={styles.offlineBadgeText}>↓ {label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    minHeight: 156,
    overflow: 'hidden',
    position: 'relative',
    width: '100%',
    ...shadow.card,
  },
  mainAction: { flex: 1, flexDirection: 'row', minHeight: 156 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.995 }] },
  cover: { alignItems: 'center', justifyContent: 'center', minHeight: 156, width: 112 },
  coverImage: { minHeight: 156, width: 112 },
  coverSymbol: { color: colors.onPrimary, fontSize: 42, fontWeight: '900' },
  content: { flex: 1, minWidth: 0, padding: spacing.md },
  headingRow: { flexDirection: 'row', paddingRight: 30 },
  headingText: { flex: 1 },
  title: { color: colors.primary900, fontSize: typography.title, fontWeight: '800', lineHeight: 25 },
  composer: { color: colors.textMuted, fontSize: typography.small, marginTop: spacing.xs },
  arrow: { color: colors.accent700, fontSize: 28, marginLeft: spacing.sm },
  favoriteButton: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.full,
    borderWidth: 1,
    height: 38,
    justifyContent: 'center',
    position: 'absolute',
    right: spacing.sm,
    top: spacing.sm,
    width: 38,
  },
  favoriteButtonActive: { backgroundColor: colors.accent100, borderColor: colors.accent500 },
  favoriteSymbol: { color: colors.primary700, fontSize: 22 },
  favoriteSymbolActive: { color: colors.accent700 },
  metaRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
  categoryPill: { borderRadius: radius.full, borderWidth: 1, paddingHorizontal: spacing.sm, paddingVertical: 3 },
  categoryText: { color: colors.primary700, fontSize: typography.caption, fontWeight: '800' },
  date: { color: colors.textMuted, fontSize: typography.caption },
  assetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.sm },
  asset: { backgroundColor: colors.background, borderRadius: radius.full, paddingHorizontal: spacing.sm, paddingVertical: 3 },
  assetActive: { backgroundColor: colors.accent100 },
  assetText: { color: colors.textMuted, fontSize: 10, fontWeight: '700' },
  assetTextActive: { color: colors.accent700 },
  offlineBadge: { backgroundColor: colors.primary50, borderRadius: radius.full, paddingHorizontal: spacing.sm, paddingVertical: 3 },
  offlineBadgeWarning: { backgroundColor: '#FFF3D6' },
  offlineBadgeText: { color: colors.primary700, fontSize: 10, fontWeight: '800' },
});
