import { type Href, useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { PageHeader } from '@/components/common/page-header';
import { Screen } from '@/components/common/screen';
import { SyncStatusBar } from '@/components/sync/sync-status-bar';
import { useEvent } from '@/hooks/events/use-events';
import { toAbsoluteMediaUrl } from '@/services/media/media-url';
import { colors, radius, shadow, spacing, typography } from '@/theme/tokens';
import type { ChoirEventSong, ChoirEventType } from '@/types/event';

const eventLabels: Record<ChoirEventType, string> = {
  GENERAL_REHEARSAL: 'Répétition générale',
  SECTION_REHEARSAL: 'Répétition de pupitre',
  MASS: 'Messe',
  CONCERT: 'Concert',
  MEETING: 'Réunion',
  TRAVEL: 'Déplacement',
  OTHER: 'Événement',
};

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'full',
  timeStyle: 'short',
});

export default function CalendarEventDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const eventQuery = useEvent(id);

  if (eventQuery.isLoading) {
    return (
      <Screen background="light">
        <View style={styles.centered}>
          <ActivityIndicator color={colors.accent600} size="large" />
          <Text style={styles.loadingText}>Chargement de l’événement…</Text>
        </View>
      </Screen>
    );
  }

  if (eventQuery.isError || !eventQuery.data) {
    return (
      <Screen background="light">
        <BackButton onPress={() => router.back()} />
        <ErrorState
          title="Événement indisponible"
          description="Cet événement n’est pas enregistré sur cet appareil. Lancez une synchronisation en ligne puis réessayez."
          onRetry={() => void eventQuery.refetch()}
        />
      </Screen>
    );
  }

  const event = eventQuery.data;

  return (
    <Screen background="light">
      <BackButton onPress={() => router.back()} />
      <PageHeader
        darkText
        title={event.title}
        subtitle={`${eventLabels[event.eventType]} · programme synchronisé hors ligne`}
      />
      <SyncStatusBar />

      <View style={[styles.eventCard, { borderLeftColor: event.color || colors.accent600 }]}>
        <Text style={styles.eventDate}>Du {dateFormatter.format(new Date(event.startDateTime))}</Text>
        <Text style={styles.eventDate}>au {dateFormatter.format(new Date(event.endDateTime))}</Text>
        {event.location ? <Text style={styles.eventLocation}>⌖ {event.location}</Text> : null}
        {event.description ? <Text style={styles.eventDescription}>{event.description}</Text> : null}
      </View>

      <View style={styles.sectionHeading}>
        <View style={styles.sectionTitleGroup}>
          <Text style={styles.sectionEyebrow}>Programme</Text>
          <Text style={styles.sectionTitle}>{event.songs.length} chant(s) pour cet événement</Text>
        </View>
        <Text style={styles.sectionHint}>Touchez un chant pour l’ouvrir</Text>
      </View>

      {event.songs.length ? (
        <View style={styles.songList}>
          {event.songs.map((song, index) => (
            <SongLink
              index={index + 1}
              key={song.id}
              onPress={() => router.push({ pathname: '/songs/[id]', params: { id: song.id } } as unknown as Href)}
              song={song}
            />
          ))}
        </View>
      ) : (
        <EmptyState
          symbol="♫"
          title="Aucun chant programmé"
          description="L’administrateur n’a pas encore associé de chant à cet événement."
        />
      )}
    </Screen>
  );
}

function BackButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.backButton}>
      <Text style={styles.backText}>‹ Calendrier</Text>
    </Pressable>
  );
}

function SongLink({ song, index, onPress }: { song: ChoirEventSong; index: number; onPress: () => void }) {
  const imageUrl = toAbsoluteMediaUrl(song.coverImageUrl);
  return (
    <Pressable
      accessibilityHint="Ouvre la fiche et les ressources de ce chant"
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.songCard, pressed && styles.songCardPressed]}>
      {imageUrl ? (
        <Image resizeMode="cover" source={{ uri: imageUrl }} style={styles.songImage} />
      ) : (
        <View style={styles.songFallback}><Text style={styles.songFallbackText}>♫</Text></View>
      )}
      <View style={styles.songContent}>
        <Text style={styles.songIndex}>CHANT {index} · {song.categoryName}</Text>
        <Text style={styles.songName}>{song.title}</Text>
        <Text style={styles.songComposer}>{song.composer || 'Compositeur non renseigné'}</Text>
      </View>
      <Text style={styles.songArrow}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  centered: { alignItems: 'center', flex: 1, justifyContent: 'center', minHeight: 420 },
  loadingText: { color: colors.textMuted, fontSize: typography.body, marginTop: spacing.md },
  backButton: { alignSelf: 'flex-start', justifyContent: 'center', marginBottom: spacing.md, minHeight: 44 },
  backText: { color: colors.primary700, fontSize: typography.body, fontWeight: '900' },
  eventCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderLeftWidth: 7,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginTop: spacing.xl,
    padding: spacing.lg,
    ...shadow.card,
  },
  eventDate: { color: colors.primary900, fontSize: typography.body, fontWeight: '800', lineHeight: 24, textTransform: 'capitalize' },
  eventLocation: { color: colors.accent700, fontSize: typography.small, fontWeight: '800', marginTop: spacing.md },
  eventDescription: { color: colors.text, fontSize: typography.body, lineHeight: 25, marginTop: spacing.md },
  sectionHeading: { alignItems: 'flex-end', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, justifyContent: 'space-between', marginBottom: spacing.md, marginTop: spacing.xl },
  sectionTitleGroup: { flex: 1, minWidth: 240 },
  sectionEyebrow: { color: colors.accent700, fontSize: typography.caption, fontWeight: '900', letterSpacing: 1, textTransform: 'uppercase' },
  sectionTitle: { color: colors.primary900, fontSize: typography.title, fontWeight: '900', marginTop: spacing.xs },
  sectionHint: { color: colors.textMuted, fontSize: typography.small },
  songList: { gap: spacing.sm },
  songCard: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg, borderWidth: 1, flexDirection: 'row', gap: spacing.md, padding: spacing.sm, ...shadow.card },
  songCardPressed: { opacity: 0.74, transform: [{ scale: 0.995 }] },
  songImage: { borderRadius: radius.md, height: 78, width: 78 },
  songFallback: { alignItems: 'center', backgroundColor: colors.primary700, borderRadius: radius.md, height: 78, justifyContent: 'center', width: 78 },
  songFallbackText: { color: colors.onPrimary, fontSize: 32, fontWeight: '900' },
  songContent: { flex: 1 },
  songIndex: { color: colors.accent700, fontSize: typography.caption, fontWeight: '900', letterSpacing: 0.7 },
  songName: { color: colors.primary900, fontSize: typography.title, fontWeight: '900', marginTop: spacing.xs },
  songComposer: { color: colors.textMuted, fontSize: typography.small, marginTop: spacing.xs },
  songArrow: { color: colors.accent700, fontSize: 34, fontWeight: '700', paddingHorizontal: spacing.sm },
});
