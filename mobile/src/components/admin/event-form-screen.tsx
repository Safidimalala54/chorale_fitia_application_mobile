import { useQuery, useQueryClient } from '@tanstack/react-query';
import { type Href, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  AdminCard,
  AdminScreen,
  Feedback,
  FormField,
  PrimaryButton,
  ToggleField,
  adminStyles,
} from '@/components/admin/admin-ui';
import { adminApi, type EventPayload } from '@/services/admin/admin-api';
import type { AdminChoirEvent, ChoirEventType } from '@/types/admin';
import { colors, radius, spacing, typography } from '@/theme/tokens';
import { eventFormSchema, firstValidationMessage } from '@/validation/admin-schemas';

const types: { value: ChoirEventType; label: string }[] = [
  { value: 'GENERAL_REHEARSAL', label: 'Répétition générale' },
  { value: 'SECTION_REHEARSAL', label: 'Répétition pupitre' },
  { value: 'MASS', label: 'Messe' },
  { value: 'CONCERT', label: 'Concert' },
  { value: 'MEETING', label: 'Réunion' },
  { value: 'TRAVEL', label: 'Déplacement' },
  { value: 'OTHER', label: 'Autre' },
];

function localDate(offsetHours = 0) {
  const date = new Date(Date.now() + offsetHours * 3600_000);
  const shifted = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return shifted.toISOString().slice(0, 16);
}

const initial: EventPayload = {
  title: '',
  eventType: 'GENERAL_REHEARSAL',
  description: null,
  location: null,
  color: '#25C6B7',
  icon: null,
  startDateTime: localDate(24),
  endDateTime: localDate(26),
  published: false,
  songIds: [],
};

export function EventFormScreen({ eventId }: { eventId?: string }) {
  const query = useQuery({
    queryKey: ['admin', 'event', eventId],
    queryFn: () => adminApi.event(eventId!),
    enabled: Boolean(eventId),
  });

  if (eventId && !query.data) {
    return (
      <AdminScreen title="Modifier l’événement">
        <Feedback error={query.error instanceof Error ? query.error.message : null} />
      </AdminScreen>
    );
  }

  return <EventFormEditor key={query.data?.id ?? 'new'} eventId={eventId} event={query.data} />;
}

function EventFormEditor({ eventId, event }: { eventId?: string; event?: AdminChoirEvent }) {
  const router = useRouter();
  const client = useQueryClient();
  const songsQuery = useQuery({ queryKey: ['admin', 'songs', 'event-picker'], queryFn: adminApi.songs });
  const [form, setForm] = useState<EventPayload>(() => event ? ({
    title: event.title,
    eventType: event.eventType,
    description: event.description,
    location: event.location,
    color: event.color,
    icon: event.icon,
    startDateTime: toLocal(event.startDateTime),
    endDateTime: toLocal(event.endDateTime),
    published: event.published,
    songIds: event.songs.map((song) => song.id),
  }) : initial);
  const [songSearch, setSongSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ error?: string; success?: string }>({});

  const availableSongs = useMemo(() => {
    const normalizedSearch = songSearch.trim().toLocaleLowerCase('fr-FR');
    return (songsQuery.data?.items ?? [])
      .filter((song) => song.published)
      .filter((song) => !normalizedSearch
        || song.title.toLocaleLowerCase('fr-FR').includes(normalizedSearch)
        || (song.composer ?? '').toLocaleLowerCase('fr-FR').includes(normalizedSearch))
      .sort((left, right) => left.title.localeCompare(right.title, 'fr-FR'));
  }, [songSearch, songsQuery.data]);

  function toggleSong(songId: string) {
    const selected = form.songIds.includes(songId);
    setForm({
      ...form,
      songIds: selected ? form.songIds.filter((id) => id !== songId) : [...form.songIds, songId],
    });
  }

  async function save() {
    const validation = eventFormSchema.safeParse(form);
    if (!validation.success) {
      setFeedback({ error: firstValidationMessage(validation.error) });
      return;
    }
    const start = new Date(validation.data.startDateTime);
    const end = new Date(validation.data.endDateTime);

    setBusy(true);
    setFeedback({});
    const payload = {
      ...validation.data,
      startDateTime: start.toISOString(),
      endDateTime: end.toISOString(),
    };
    try {
      const saved = eventId
        ? await adminApi.updateEvent(eventId, payload)
        : await adminApi.createEvent(payload);
      await client.invalidateQueries({ queryKey: ['admin'] });
      setFeedback({ success: 'Événement enregistré.' });
      if (!eventId) {
        router.replace({ pathname: '/admin/events/[id]', params: { id: saved.id } } as unknown as Href);
      }
    } catch (reason) {
      setFeedback({ error: reason instanceof Error ? reason.message : 'Enregistrement impossible.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminScreen
      title={eventId ? 'Modifier l’événement' : 'Nouvel événement'}
      subtitle="Associez les chants du catalogue avant de publier l’événement dans l’agenda.">
      <Feedback error={feedback.error} success={feedback.success} />
      <AdminCard>
        <FormField label="Titre" onChangeText={(title) => setForm({ ...form, title })} value={form.title} />
        <Text style={styles.label}>Type</Text>
        <View style={[adminStyles.row, styles.choices]}>
          {types.map((type) => (
            <Pressable
              key={type.value}
              onPress={() => setForm({ ...form, eventType: type.value })}
              style={[styles.choice, form.eventType === type.value && styles.choiceActive]}>
              <Text style={[styles.choiceText, form.eventType === type.value && styles.choiceTextActive]}>
                {type.label}
              </Text>
            </Pressable>
          ))}
        </View>
        <FormField
          label="Description"
          multiline
          onChangeText={(description) => setForm({ ...form, description })}
          value={form.description ?? ''}
        />
        <FormField
          label="Lieu"
          onChangeText={(location) => setForm({ ...form, location })}
          value={form.location ?? ''}
        />
        <View style={styles.columns}>
          <View style={adminStyles.grow}>
            <FormField
              label="Début (AAAA-MM-JJTHH:mm)"
              onChangeText={(startDateTime) => setForm({ ...form, startDateTime })}
              value={form.startDateTime}
            />
          </View>
          <View style={adminStyles.grow}>
            <FormField
              label="Fin (AAAA-MM-JJTHH:mm)"
              onChangeText={(endDateTime) => setForm({ ...form, endDateTime })}
              value={form.endDateTime}
            />
          </View>
        </View>
        <View style={styles.columns}>
          <View style={adminStyles.grow}>
            <FormField
              label="Couleur hex"
              onChangeText={(color) => setForm({ ...form, color })}
              value={form.color ?? ''}
            />
          </View>
          <View style={adminStyles.grow}>
            <FormField
              label="Icône"
              onChangeText={(icon) => setForm({ ...form, icon })}
              value={form.icon ?? ''}
            />
          </View>
        </View>

        <View style={styles.songSection}>
          <View style={styles.songHeading}>
            <View style={adminStyles.grow}>
              <Text style={styles.songTitle}>Chants de l’événement</Text>
              <Text style={styles.songHelp}>Les membres les verront dans le détail de l’agenda.</Text>
            </View>
            <View style={styles.counter}>
              <Text style={styles.counterText}>{form.songIds.length} sélectionné(s)</Text>
            </View>
          </View>
          <FormField label="Rechercher un chant" onChangeText={setSongSearch} value={songSearch} />
          {songsQuery.isLoading ? <ActivityIndicator color={colors.accent600} /> : null}
          {songsQuery.error instanceof Error ? <Text style={styles.songError}>{songsQuery.error.message}</Text> : null}
          {!songsQuery.isLoading && !songsQuery.error && availableSongs.length === 0 ? (
            <Text style={styles.songEmpty}>Aucun chant publié ne correspond à cette recherche.</Text>
          ) : null}
          <View style={styles.songChoices}>
            {availableSongs.map((song) => {
              const selected = form.songIds.includes(song.id);
              return (
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: selected }}
                  key={song.id}
                  onPress={() => toggleSong(song.id)}
                  style={[styles.songChoice, selected && styles.songChoiceActive]}>
                  <View style={[styles.checkbox, selected && styles.checkboxActive]}>
                    <Text style={[styles.checkmark, selected && styles.checkmarkActive]}>{selected ? '✓' : ''}</Text>
                  </View>
                  <View style={adminStyles.grow}>
                    <Text style={styles.songName}>{song.title}</Text>
                    <Text style={styles.songMeta}>{song.composer || 'Compositeur non renseigné'} · {song.categoryName}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        <ToggleField
          label="Publié dans l’agenda"
          onValueChange={(published) => setForm({ ...form, published })}
          value={form.published}
        />
        <PrimaryButton
          disabled={busy}
          label={busy ? 'Enregistrement…' : 'Enregistrer l’événement'}
          onPress={() => void save()}
        />
      </AdminCard>
    </AdminScreen>
  );
}

function toLocal(value: string) {
  const date = new Date(value);
  const shifted = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return shifted.toISOString().slice(0, 16);
}

const styles = StyleSheet.create({
  label: { color: colors.primary900, fontSize: typography.small, fontWeight: '800', marginBottom: spacing.sm },
  choices: { marginBottom: spacing.md },
  choice: { borderColor: colors.border, borderRadius: radius.full, borderWidth: 1, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  choiceActive: { backgroundColor: colors.primary700, borderColor: colors.primary700 },
  choiceText: { color: colors.text, fontSize: typography.small, fontWeight: '800' },
  choiceTextActive: { color: colors.onPrimary },
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  songSection: { borderTopColor: colors.border, borderTopWidth: 1, marginTop: spacing.sm, paddingTop: spacing.lg },
  songHeading: { alignItems: 'center', flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  songTitle: { color: colors.primary900, fontSize: typography.title, fontWeight: '900' },
  songHelp: { color: colors.textMuted, fontSize: typography.small, marginTop: spacing.xs },
  counter: { backgroundColor: colors.accent100, borderRadius: radius.full, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  counterText: { color: colors.accent700, fontSize: typography.caption, fontWeight: '900' },
  songChoices: { gap: spacing.sm, marginBottom: spacing.lg },
  songChoice: { alignItems: 'center', borderColor: colors.border, borderRadius: radius.md, borderWidth: 1, flexDirection: 'row', gap: spacing.md, padding: spacing.md },
  songChoiceActive: { backgroundColor: colors.accent100, borderColor: colors.accent500 },
  checkbox: { alignItems: 'center', borderColor: colors.border, borderRadius: radius.sm, borderWidth: 2, height: 24, justifyContent: 'center', width: 24 },
  checkboxActive: { backgroundColor: colors.accent600, borderColor: colors.accent600 },
  checkmark: { color: 'transparent', fontSize: typography.small, fontWeight: '900' },
  checkmarkActive: { color: colors.onPrimary },
  songName: { color: colors.primary900, fontSize: typography.body, fontWeight: '800' },
  songMeta: { color: colors.textMuted, fontSize: typography.small, marginTop: spacing.xs },
  songError: { color: colors.error, fontSize: typography.small, marginBottom: spacing.md },
  songEmpty: { color: colors.textMuted, fontSize: typography.small, marginBottom: spacing.md },
});
