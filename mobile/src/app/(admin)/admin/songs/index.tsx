import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { AdminCard, AdminScreen, DangerButton, Feedback, FormField, LinkButton, adminStyles } from '@/components/admin/admin-ui';
import { adminApi } from '@/services/admin/admin-api';
import type { AdminSong } from '@/types/admin';
import { colors, radius, spacing, typography } from '@/theme/tokens';

export default function AdminSongsScreen() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ['admin', 'songs'], queryFn: adminApi.songs, staleTime: 10_000 });
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const items = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (query.data?.items ?? []).filter((song) => !needle || `${song.title} ${song.composer ?? ''} ${song.categoryName}`.toLowerCase().includes(needle));
  }, [query.data?.items, search]);

  function requestDelete(song: AdminSong) {
    Alert.alert('Supprimer le chant ?', 'Ses médias seront également supprimés.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => void remove(song.id) },
    ]);
  }
  async function remove(id: string) {
    setError(null);
    try { await adminApi.deleteSong(id); await client.invalidateQueries({ queryKey: ['admin'] }); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Suppression impossible.'); }
  }

  return (
    <AdminScreen title="Répertoire" subtitle="Préparez les chants, leurs partitions et leurs pistes audio avant publication.">
      <Feedback error={error ?? (query.error instanceof Error ? query.error.message : null)} />
      <View style={styles.toolbar}><View style={styles.search}><FormField label="Rechercher" onChangeText={setSearch} placeholder="Titre, compositeur, catégorie…" value={search} /></View><LinkButton href="/admin/songs/new" label="Nouveau chant" /></View>
      <Text style={adminStyles.sectionTitle}>{items.length} chant(s)</Text>
      {items.map((song) => <AdminCard key={song.id}>
        <View style={styles.row}><View style={adminStyles.grow}><Text style={adminStyles.cardTitle}>{song.title}</Text><Text style={adminStyles.cardText}>{song.composer || 'Compositeur non renseigné'} · {song.categoryName}</Text></View><View style={[styles.status, song.published && styles.published]}><Text style={[styles.statusText, song.published && styles.publishedText]}>{song.published ? 'Publié' : 'Brouillon'}</Text></View></View>
        <Text style={[adminStyles.cardText, styles.assets]}>{song.assets.length} média(s) · {song.offlineEnabled ? 'hors-ligne autorisé' : 'en ligne uniquement'}</Text>
        <View style={[adminStyles.row, styles.actions]}><Link href={{ pathname: '/admin/songs/[id]', params: { id: song.id } } as unknown as Href} asChild><Pressable style={styles.edit}><Text style={styles.editText}>Modifier</Text></Pressable></Link><DangerButton label="Supprimer" onPress={() => requestDelete(song)} /></View>
      </AdminCard>)}
    </AdminScreen>
  );
}

const styles = StyleSheet.create({
  toolbar: { alignItems: 'flex-end', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }, search: { flex: 1, minWidth: 240 },
  row: { alignItems: 'center', flexDirection: 'row', gap: spacing.md }, status: { backgroundColor: colors.primary50, borderRadius: radius.full, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  published: { backgroundColor: colors.accent100 }, statusText: { color: colors.textMuted, fontSize: typography.caption, fontWeight: '900' }, publishedText: { color: colors.accent700 },
  assets: { marginTop: spacing.sm }, actions: { marginTop: spacing.md }, edit: { alignItems: 'center', backgroundColor: colors.primary700, borderRadius: radius.md, justifyContent: 'center', minHeight: 46, paddingHorizontal: spacing.md }, editText: { color: colors.onPrimary, fontWeight: '900' },
});
