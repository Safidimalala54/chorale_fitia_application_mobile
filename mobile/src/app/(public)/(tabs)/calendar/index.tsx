import { type Href, useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/common/empty-state';
import { PageHeader } from '@/components/common/page-header';
import { Screen } from '@/components/common/screen';
import { SyncStatusBar } from '@/components/sync/sync-status-bar';
import { useEvents } from '@/hooks/events/use-events';
import { colors, radius, shadow, spacing, typography } from '@/theme/tokens';
import type { ChoirEvent, ChoirEventType } from '@/types/event';

const currentMonth = new Intl.DateTimeFormat('fr-FR', {
  month: 'long',
  year: 'numeric',
}).format(new Date());

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

const eventLabels: Record<ChoirEventType, string> = {
  GENERAL_REHEARSAL: 'Répétition générale',
  SECTION_REHEARSAL: 'Répétition de pupitre',
  MASS: 'Messe',
  CONCERT: 'Concert',
  MEETING: 'Réunion',
  TRAVEL: 'Déplacement',
  OTHER: 'Événement',
};

export default function CalendarScreen() {
  const router = useRouter();
  const eventsQuery = useEvents();
  const events = eventsQuery.data ?? [];

  return (
    <Screen background="light">
      <PageHeader
        darkText
        title="Calendrier"
        subtitle="Ouvrez un rendez-vous pour consulter son programme de chants, même sans réseau."
      />
      <SyncStatusBar />

      <View style={styles.monthCard}>
        <Text style={styles.monthLabel}>Agenda synchronisé</Text>
        <Text style={styles.monthValue}>{currentMonth}</Text>
      </View>

      {eventsQuery.isLoading ? (
        <ActivityIndicator color={colors.accent600} size="large" />
      ) : events.length ? (
        <View style={styles.eventList}>
          {events.map((event) => (
            <EventCard
              event={event}
              key={event.id}
              onPress={() => router.push({ pathname: '/calendar/[id]', params: { id: event.id } } as unknown as Href)}
            />
          ))}
        </View>
      ) : (
        <EmptyState
          symbol="◦"
          title="Aucun événement synchronisé"
          description="Les prochains rendez-vous apparaîtront ici après une synchronisation en ligne."
        />
      )}
    </Screen>
  );
}

function EventCard({ event, onPress }: { event: ChoirEvent; onPress: () => void }) {
  return (
    <Pressable
      accessibilityHint="Affiche les chants programmés pour cet événement"
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.eventCard, pressed && styles.eventCardPressed]}>
      <View style={[styles.eventMarker, { backgroundColor: event.color || colors.accent600 }]} />
      <View style={styles.eventContent}>
        <Text style={styles.eventType}>{eventLabels[event.eventType]}</Text>
        <Text style={styles.eventTitle}>{event.title}</Text>
        <Text style={styles.eventDate}>{dateFormatter.format(new Date(event.startDateTime))}</Text>
        {event.location ? <Text style={styles.eventLocation}>⌖ {event.location}</Text> : null}
        <View style={styles.songRow}>
          <Text style={styles.songCount}>♫ {event.songCount} chant(s)</Text>
          <Text style={styles.openLabel}>Voir le programme ›</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  monthCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginVertical: spacing.xl,
    padding: spacing.lg,
    ...shadow.card,
  },
  monthLabel: { color: colors.accent700, fontSize: typography.caption, fontWeight: '900', letterSpacing: 1.2, textTransform: 'uppercase' },
  monthValue: { color: colors.primary900, fontSize: typography.title, fontWeight: '800', marginTop: spacing.xs, textTransform: 'capitalize' },
  eventList: { gap: spacing.md },
  eventCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    overflow: 'hidden',
    ...shadow.card,
  },
  eventCardPressed: { opacity: 0.76, transform: [{ scale: 0.995 }] },
  eventMarker: { width: 7 },
  eventContent: { flex: 1, padding: spacing.lg },
  eventType: { color: colors.accent700, fontSize: typography.caption, fontWeight: '900', letterSpacing: 0.8, textTransform: 'uppercase' },
  eventTitle: { color: colors.primary900, fontSize: typography.title, fontWeight: '900', marginTop: spacing.xs },
  eventDate: { color: colors.text, fontSize: typography.small, fontWeight: '700', marginTop: spacing.sm, textTransform: 'capitalize' },
  eventLocation: { color: colors.textMuted, fontSize: typography.small, marginTop: spacing.xs },
  songRow: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, justifyContent: 'space-between', marginTop: spacing.md },
  songCount: { color: colors.primary700, fontSize: typography.small, fontWeight: '800' },
  openLabel: { color: colors.accent700, fontSize: typography.small, fontWeight: '900' },
});
