import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, type Href } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  AdminCard,
  AdminScreen,
  DangerButton,
  Feedback,
  LinkButton,
  adminStyles,
} from '@/components/admin/admin-ui';
import { adminApi } from '@/services/admin/admin-api';
import type { AdminChoirEvent } from '@/types/admin';
import { colors, radius, spacing, typography } from '@/theme/tokens';

export default function AdminEventsScreen() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['admin', 'events'],
    queryFn: adminApi.events,
    staleTime: 10_000,
  });
  const [error, setError] = useState<string | null>(null);

  function requestDelete(event: AdminChoirEvent) {
    Alert.alert('Supprimer l’événement ?', event.title, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => void remove(event.id) },
    ]);
  }

  async function remove(id: string) {
    setError(null);
    try {
      await adminApi.deleteEvent(id);
      await client.invalidateQueries({ queryKey: ['admin'] });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Suppression impossible.');
    }
  }

  return (
    <AdminScreen title="Agenda" subtitle="Planifiez les rendez-vous et leur programme de chants.">
      <Feedback error={error ?? (query.error instanceof Error ? query.error.message : null)} />
      <View style={styles.toolbar}>
        <Text style={adminStyles.sectionTitle}>{query.data?.items.length ?? 0} événement(s)</Text>
        <LinkButton href="/admin/events/new" label="Nouvel événement" />
      </View>
      {query.data?.items.map((event) => (
        <AdminCard key={event.id}>
          <View style={styles.row}>
            <View style={[styles.marker, { backgroundColor: event.color ?? colors.accent500 }]} />
            <View style={adminStyles.grow}>
              <Text style={adminStyles.cardTitle}>{event.title}</Text>
              <Text style={adminStyles.cardText}>
                {formatDate(event.startDateTime)} · {event.location || 'Lieu à confirmer'}
              </Text>
              <Text style={adminStyles.cardText}>{event.songs.length} chant(s) programmé(s)</Text>
            </View>
            <View style={[styles.status, event.published && styles.published]}>
              <Text style={[styles.statusText, event.published && styles.publishedText]}>
                {event.published ? 'Publié' : 'Brouillon'}
              </Text>
            </View>
          </View>
          <View style={[adminStyles.row, styles.actions]}>
            <Link href={{ pathname: '/admin/events/[id]', params: { id: event.id } } as unknown as Href} asChild>
              <Pressable style={styles.edit}><Text style={styles.editText}>Modifier</Text></Pressable>
            </Link>
            <DangerButton label="Supprimer" onPress={() => requestDelete(event)} />
          </View>
        </AdminCard>
      ))}
    </AdminScreen>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

const styles = StyleSheet.create({
  toolbar: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  row: { alignItems: 'center', flexDirection: 'row', gap: spacing.md },
  marker: { borderRadius: radius.full, height: 38, width: 8 },
  status: { backgroundColor: colors.primary50, borderRadius: radius.full, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  published: { backgroundColor: colors.accent100 },
  statusText: { color: colors.textMuted, fontSize: typography.caption, fontWeight: '900' },
  publishedText: { color: colors.accent700 },
  actions: { marginTop: spacing.md },
  edit: { alignItems: 'center', backgroundColor: colors.primary700, borderRadius: radius.md, justifyContent: 'center', minHeight: 46, paddingHorizontal: spacing.md },
  editText: { color: colors.onPrimary, fontWeight: '900' },
});
