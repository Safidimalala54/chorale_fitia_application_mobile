import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import { type Href, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { AdminCard, AdminScreen, DangerButton, Feedback, FormField, LinkButton, PrimaryButton, ToggleField, adminStyles } from '@/components/admin/admin-ui';
import { useGlobalAudio } from '@/providers/audio-provider';
import { adminApi, type SongPayload, uploadSongAsset } from '@/services/admin/admin-api';
import type { AdminSong, SongAssetType } from '@/types/admin';
import { colors, radius, spacing, typography } from '@/theme/tokens';
import { firstValidationMessage, songFormSchema } from '@/validation/admin-schemas';

const initial: SongPayload = { title: '', composer: null, lyrics: null, notes: null, published: false, offlineEnabled: false, categoryId: '' };
const assetLabels: Record<SongAssetType, string> = { COVER_IMAGE: 'Couverture', PARTITION_PDF: 'Partition PDF', PLAYBACK_AUDIO: 'Piste de travail', FULL_AUDIO: 'Audio complet' };
const assetMime: Record<SongAssetType, string[]> = { COVER_IMAGE: ['image/jpeg', 'image/png', 'image/webp'], PARTITION_PDF: ['application/pdf'], PLAYBACK_AUDIO: ['audio/mpeg'], FULL_AUDIO: ['audio/mpeg'] };

export function SongFormScreen({ songId }: { songId?: string }) {
  const songQuery = useQuery({ queryKey: ['admin', 'song', songId], queryFn: () => adminApi.song(songId!), enabled: Boolean(songId) });
  if (songId && !songQuery.data) {
    return <AdminScreen title="Modifier le chant"><Feedback error={songQuery.error instanceof Error ? songQuery.error.message : null} /></AdminScreen>;
  }
  return <SongFormEditor key={songQuery.data?.id ?? 'new'} songId={songId} song={songQuery.data} />;
}

function SongFormEditor({ songId, song }: { songId?: string; song?: AdminSong }) {
  const router = useRouter(); const client = useQueryClient(); const audio = useGlobalAudio();
  const categories = useQuery({ queryKey: ['admin', 'categories'], queryFn: adminApi.categories });
  const [form, setForm] = useState<SongPayload>(() => song ? ({ title: song.title, composer: song.composer, lyrics: song.lyrics, notes: song.notes, published: song.published, offlineEnabled: song.offlineEnabled, categoryId: song.categoryId }) : initial);
  const [selected, setSelected] = useState<Partial<Record<SongAssetType, DocumentPicker.DocumentPickerAsset>>>({});
  const [progress, setProgress] = useState<Partial<Record<SongAssetType, number>>>({});
  const [busy, setBusy] = useState(false); const [feedback, setFeedback] = useState<{ error?: string; success?: string }>({});

  async function save() {
    const validation = songFormSchema.safeParse(form);
    if (!validation.success) {
      setFeedback({ error: firstValidationMessage(validation.error) });
      return;
    }
    setBusy(true); setFeedback({});
    try {
      const saved = songId
        ? await adminApi.updateSong(songId, validation.data)
        : await adminApi.createSong(validation.data);
      await client.invalidateQueries({ queryKey: ['admin'] }); setFeedback({ success: 'Chant enregistré.' });
      if (!songId) router.replace({ pathname: '/admin/songs/[id]', params: { id: saved.id } } as unknown as Href);
    } catch (reason) { setFeedback({ error: reason instanceof Error ? reason.message : 'Enregistrement impossible.' }); }
    finally { setBusy(false); }
  }
  async function pick(type: SongAssetType) {
    const result = await DocumentPicker.getDocumentAsync({ type: assetMime[type], copyToCacheDirectory: true, multiple: false });
    if (!result.canceled) setSelected((current) => ({ ...current, [type]: result.assets[0] }));
  }
  async function upload(type: SongAssetType) {
    const file = selected[type]; if (!songId || !file) return;
    setBusy(true); setFeedback({}); setProgress((current) => ({ ...current, [type]: 0 }));
    try {
      await uploadSongAsset(songId, type, file, (value) => setProgress((current) => ({ ...current, [type]: value })));
      setSelected((current) => ({ ...current, [type]: undefined }));
      await client.invalidateQueries({ queryKey: ['admin'] }); setFeedback({ success: `${assetLabels[type]} téléversé.` });
    } catch (reason) { setFeedback({ error: reason instanceof Error ? reason.message : 'Téléversement impossible.' }); }
    finally { setBusy(false); }
  }
  async function removeAsset(assetId: string) {
    if (!songId) return; setBusy(true);
    try { await adminApi.deleteAsset(songId, assetId); await client.invalidateQueries({ queryKey: ['admin'] }); }
    catch (reason) { setFeedback({ error: reason instanceof Error ? reason.message : 'Suppression impossible.' }); }
    finally { setBusy(false); }
  }

  return <AdminScreen title={songId ? 'Modifier le chant' : 'Nouveau chant'} subtitle="Les brouillons restent invisibles dans le catalogue public.">
    <Feedback error={feedback.error} success={feedback.success} />
    <AdminCard>
      <FormField label="Titre" onChangeText={(title) => setForm({ ...form, title })} value={form.title} />
      <FormField label="Compositeur" onChangeText={(composer) => setForm({ ...form, composer })} value={form.composer ?? ''} />
      <Text style={styles.label}>Catégorie</Text><View style={[adminStyles.row, styles.choices]}>{categories.data?.filter((item) => item.active).map((category) => <Pressable key={category.id} onPress={() => setForm({ ...form, categoryId: category.id })} style={[styles.choice, form.categoryId === category.id && styles.choiceActive]}><Text style={[styles.choiceText, form.categoryId === category.id && styles.choiceTextActive]}>{category.name}</Text></Pressable>)}</View>
      <FormField label="Paroles" multiline onChangeText={(lyrics) => setForm({ ...form, lyrics })} value={form.lyrics ?? ''} />
      <FormField label="Notes de répétition" multiline onChangeText={(notes) => setForm({ ...form, notes })} value={form.notes ?? ''} />
      <ToggleField label="Publié dans le catalogue" onValueChange={(published) => setForm({ ...form, published })} value={form.published} />
      <ToggleField label="Téléchargement hors ligne autorisé" onValueChange={(offlineEnabled) => setForm({ ...form, offlineEnabled })} value={form.offlineEnabled} />
      <PrimaryButton disabled={busy} label={busy ? 'Enregistrement…' : 'Enregistrer le chant'} onPress={() => void save()} />
    </AdminCard>
    {songId ? <><Text style={adminStyles.sectionTitle}>Fichiers et aperçus</Text>{(Object.keys(assetLabels) as SongAssetType[]).map((type) => <AssetEditor key={type} type={type} song={song} selected={selected[type]} progress={progress[type]} busy={busy} onPick={() => void pick(type)} onUpload={() => void upload(type)} onDelete={removeAsset} onPlay={(file) => audio.playTrack({ assetId: `preview-${type}`, songId, title: file.name, artist: 'Aperçu administrateur', uri: file.uri, artworkUrl: null })} />)}</> : <AdminCard><Text style={adminStyles.cardText}>Enregistrez d’abord le chant pour ajouter sa couverture, sa partition et ses pistes audio.</Text></AdminCard>}
  </AdminScreen>;
}

function AssetEditor({ type, song, selected, progress, busy, onPick, onUpload, onDelete, onPlay }: { type: SongAssetType; song?: AdminSong; selected?: DocumentPicker.DocumentPickerAsset; progress?: number; busy: boolean; onPick: () => void; onUpload: () => void; onDelete: (id: string) => void; onPlay: (asset: DocumentPicker.DocumentPickerAsset) => void }) {
  const existing = song?.assets.find((asset) => asset.assetType === type);
  return <AdminCard><Text style={adminStyles.cardTitle}>{assetLabels[type]}</Text><Text style={[adminStyles.cardText, styles.fileName]}>{selected?.name ?? existing?.originalFileName ?? 'Aucun fichier'}</Text>
    {selected && type === 'COVER_IMAGE' ? <Image resizeMode="contain" source={{ uri: selected.uri }} style={styles.previewImage} /> : null}
    {selected && type === 'PARTITION_PDF' ? <LinkButton href={{ pathname: '/admin/preview', params: { uri: selected.uri, name: selected.name } } as unknown as Href} label="Prévisualiser le PDF" /> : null}
    {selected && (type === 'PLAYBACK_AUDIO' || type === 'FULL_AUDIO') ? <PrimaryButton label="Écouter l’aperçu" onPress={() => onPlay(selected)} /> : null}
    {progress !== undefined && progress < 1 ? <View style={styles.progressTrack}><View style={[styles.progressValue, { width: `${Math.round(progress * 100)}%` }]} /></View> : null}
    <View style={[adminStyles.row, styles.mediaActions]}><PrimaryButton disabled={busy} label={existing ? 'Choisir un remplacement' : 'Choisir un fichier'} onPress={onPick} />{selected ? <PrimaryButton disabled={busy} label="Téléverser" onPress={onUpload} /> : null}{existing ? <DangerButton disabled={busy} label="Supprimer" onPress={() => onDelete(existing.id)} /> : null}</View>
  </AdminCard>;
}

const styles = StyleSheet.create({
  label: { color: colors.primary900, fontSize: typography.small, fontWeight: '800', marginBottom: spacing.sm }, choices: { marginBottom: spacing.md },
  choice: { borderColor: colors.border, borderRadius: radius.full, borderWidth: 1, paddingHorizontal: spacing.md, paddingVertical: spacing.sm }, choiceActive: { backgroundColor: colors.primary700, borderColor: colors.primary700 },
  choiceText: { color: colors.text, fontSize: typography.small, fontWeight: '800' }, choiceTextActive: { color: colors.onPrimary }, fileName: { marginBottom: spacing.md, marginTop: spacing.xs },
  previewImage: { backgroundColor: colors.primary50, borderRadius: radius.md, height: 180, marginBottom: spacing.md, width: '100%' }, mediaActions: { marginTop: spacing.md },
  progressTrack: { backgroundColor: colors.border, borderRadius: radius.full, height: 8, marginTop: spacing.md, overflow: 'hidden' }, progressValue: { backgroundColor: colors.accent500, height: 8 },
});
