import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { AdminCard, AdminScreen, DangerButton, Feedback, FormField, PrimaryButton, ToggleField, adminStyles } from '@/components/admin/admin-ui';
import { adminApi, type CategoryPayload } from '@/services/admin/admin-api';
import type { AdminCategory } from '@/types/admin';
import { colors, radius, spacing, typography } from '@/theme/tokens';
import { categoryFormSchema, firstValidationMessage } from '@/validation/admin-schemas';

const empty: CategoryPayload = { name: '', description: null, icon: null, color: '#25C6B7', displayOrder: 0, active: true };

export default function AdminCategoriesScreen() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ['admin', 'categories'], queryFn: adminApi.categories, staleTime: 10_000 });
  const [form, setForm] = useState<CategoryPayload>(empty);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AdminCategory | null>(null);
  const [replacementId, setReplacementId] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ error?: string; success?: string }>({});

  function edit(category: AdminCategory) {
    setEditingId(category.id);
    setForm({ name: category.name, description: category.description, icon: category.icon, color: category.color, displayOrder: category.displayOrder, active: category.active });
    setFeedback({});
  }
  function reset() { setEditingId(null); setForm(empty); }
  async function save() {
    const validation = categoryFormSchema.safeParse(form);
    if (!validation.success) {
      setFeedback({ error: firstValidationMessage(validation.error) });
      return;
    }
    setBusy(true); setFeedback({});
    try {
      if (editingId) await adminApi.updateCategory(editingId, validation.data);
      else await adminApi.createCategory(validation.data);
      await client.invalidateQueries({ queryKey: ['admin'] });
      setFeedback({ success: editingId ? 'Catégorie mise à jour.' : 'Catégorie créée.' }); reset();
    } catch (reason) { setFeedback({ error: reason instanceof Error ? reason.message : 'Enregistrement impossible.' }); }
    finally { setBusy(false); }
  }
  async function remove(category: AdminCategory, replacement?: string) {
    setBusy(true); setFeedback({});
    try {
      await adminApi.deleteCategory(category.id, replacement);
      await client.invalidateQueries({ queryKey: ['admin'] });
      setPendingDelete(null); setReplacementId(undefined); setFeedback({ success: 'Catégorie supprimée.' });
    } catch (reason) { setFeedback({ error: reason instanceof Error ? reason.message : 'Suppression impossible.' }); }
    finally { setBusy(false); }
  }
  function requestDelete(category: AdminCategory) {
    if (category.songCount > 0) { setPendingDelete(category); setReplacementId(undefined); return; }
    Alert.alert('Supprimer la catégorie ?', category.name, [{ text: 'Annuler', style: 'cancel' }, { text: 'Supprimer', style: 'destructive', onPress: () => void remove(category) }]);
  }

  const alternatives = query.data?.filter((category) => category.id !== pendingDelete?.id && category.active) ?? [];
  return (
    <AdminScreen title="Catégories" subtitle="Structurez le répertoire public sans casser les chants existants.">
      <Feedback error={feedback.error ?? (query.error instanceof Error ? query.error.message : null)} success={feedback.success} />
      <AdminCard>
        <Text style={adminStyles.cardTitle}>{editingId ? 'Modifier la catégorie' : 'Nouvelle catégorie'}</Text>
        <View style={styles.formGap} />
        <FormField label="Nom" onChangeText={(name) => setForm({ ...form, name })} value={form.name} />
        <FormField label="Description" multiline onChangeText={(description) => setForm({ ...form, description })} value={form.description ?? ''} />
        <View style={styles.twoColumns}>
          <View style={adminStyles.grow}><FormField label="Icône" onChangeText={(icon) => setForm({ ...form, icon })} value={form.icon ?? ''} /></View>
          <View style={adminStyles.grow}><FormField autoCapitalize="characters" label="Couleur hex" onChangeText={(color) => setForm({ ...form, color })} value={form.color ?? ''} /></View>
        </View>
        <FormField keyboardType="number-pad" label="Ordre d’affichage" onChangeText={(value) => setForm({ ...form, displayOrder: Number(value) || 0 })} value={String(form.displayOrder)} />
        <ToggleField label="Catégorie active" onValueChange={(active) => setForm({ ...form, active })} value={form.active} />
        <View style={adminStyles.row}><View style={adminStyles.grow}><PrimaryButton disabled={busy} label={busy ? 'Enregistrement…' : 'Enregistrer'} onPress={() => void save()} /></View>{editingId ? <DangerButton label="Annuler" onPress={reset} /> : null}</View>
      </AdminCard>

      {pendingDelete ? <AdminCard>
        <Text style={adminStyles.cardTitle}>Déplacer {pendingDelete.songCount} chant(s)</Text>
        <Text style={[adminStyles.cardText, styles.help]}>Choisissez la catégorie de remplacement avant de supprimer « {pendingDelete.name} ».</Text>
        <View style={adminStyles.row}>{alternatives.map((category) => <Pressable key={category.id} onPress={() => setReplacementId(category.id)} style={[styles.choice, replacementId === category.id && styles.choiceActive]}><Text style={[styles.choiceText, replacementId === category.id && styles.choiceTextActive]}>{category.name}</Text></Pressable>)}</View>
        <View style={[adminStyles.row, styles.confirmRow]}><DangerButton disabled={!replacementId || busy} label="Déplacer et supprimer" onPress={() => replacementId && void remove(pendingDelete, replacementId)} /><PrimaryButton label="Annuler" onPress={() => setPendingDelete(null)} /></View>
      </AdminCard> : null}

      <Text style={adminStyles.sectionTitle}>Catégories existantes</Text>
      {query.data?.map((category) => <AdminCard key={category.id}>
        <View style={styles.categoryHeader}><View style={[styles.swatch, { backgroundColor: category.color ?? colors.border }]} /><View style={adminStyles.grow}><Text style={adminStyles.cardTitle}>{category.name}</Text><Text style={adminStyles.cardText}>{category.songCount} chant(s) · ordre {category.displayOrder} · {category.active ? 'active' : 'masquée'}</Text></View></View>
        {category.description ? <Text style={[adminStyles.cardText, styles.help]}>{category.description}</Text> : null}
        <View style={[adminStyles.row, styles.actions]}><PrimaryButton label="Modifier" onPress={() => edit(category)} /><DangerButton disabled={busy} label="Supprimer" onPress={() => requestDelete(category)} /></View>
      </AdminCard>)}
    </AdminScreen>
  );
}

const styles = StyleSheet.create({
  formGap: { height: spacing.md }, twoColumns: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  categoryHeader: { alignItems: 'center', flexDirection: 'row', gap: spacing.md }, swatch: { borderRadius: radius.full, height: 34, width: 34 },
  help: { marginTop: spacing.sm }, actions: { marginTop: spacing.md }, confirmRow: { marginTop: spacing.lg },
  choice: { borderColor: colors.border, borderRadius: radius.full, borderWidth: 1, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  choiceActive: { backgroundColor: colors.primary700, borderColor: colors.primary700 }, choiceText: { color: colors.text, fontSize: typography.small, fontWeight: '800' }, choiceTextActive: { color: colors.onPrimary },
});
