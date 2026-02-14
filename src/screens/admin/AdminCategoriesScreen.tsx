import React, { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import GradientBackdrop from '@/components/GradientBackdrop';
import GlassCard from '@/components/GlassCard';
import ActionButton from '@/components/ActionButton';
import { deleteCategory, fetchAdminCategories, saveCategory } from '@/api/client';
import { Categorie } from '@/types/models';
import { fonts, palette } from '@/theme/theme';

const emptyForm = {
  id: undefined as number | undefined,
  nom: '',
  description: '',
};

const AdminCategoriesScreen = () => {
  const [categories, setCategories] = useState<Categorie[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void loadCategories();
  }, []);

  const loadCategories = async () => {
    const response = await fetchAdminCategories();
    setCategories(response);
  };

  const onSave = async () => {
    if (!form.nom.trim()) {
      Alert.alert('Information', 'Le nom de categorie est obligatoire.');
      return;
    }

    setSaving(true);
    try {
      await saveCategory({
        id: form.id,
        nom: form.nom.trim(),
        description: form.description.trim() || undefined,
      });
      setForm(emptyForm);
      await loadCategories();
    } finally {
      setSaving(false);
    }
  };

  const onDelete = (category: Categorie) => {
    Alert.alert('Suppression', `Supprimer "${category.nom}" ?`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          await deleteCategory(category.id);
          if (form.id === category.id) {
            setForm(emptyForm);
          }
          await loadCategories();
        },
      },
    ]);
  };

  return (
    <GradientBackdrop>
      <View style={styles.container}>
        <Text style={styles.title}>Categories</Text>
        <Text style={styles.subtitle}>CRUD complet des categories de chants.</Text>

        <GlassCard elevated>
          <Text style={styles.formTitle}>{form.id ? 'Modifier categorie' : 'Nouvelle categorie'}</Text>
          <TextInput
            style={styles.input}
            value={form.nom}
            onChangeText={(value) => setForm((prev) => ({ ...prev, nom: value }))}
            placeholder="Nom de categorie"
            placeholderTextColor="rgba(243, 235, 217, 0.55)"
          />
          <TextInput
            style={[styles.input, styles.textArea]}
            multiline
            value={form.description}
            onChangeText={(value) => setForm((prev) => ({ ...prev, description: value }))}
            placeholder="Description (optionnel)"
            placeholderTextColor="rgba(243, 235, 217, 0.55)"
          />
          <View style={styles.actions}>
            <ActionButton label={saving ? 'Enregistrement...' : 'Enregistrer'} onPress={onSave} disabled={saving} />
            {form.id ? <ActionButton label="Annuler" variant="secondary" onPress={() => setForm(emptyForm)} /> : null}
          </View>
        </GlassCard>

        <FlatList
          data={categories}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          renderItem={({ item }) => (
            <GlassCard elevated>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.categoryName}>{item.nom}</Text>
                  {item.description ? <Text style={styles.categoryDesc}>{item.description}</Text> : null}
                </View>
                <View style={styles.rowActions}>
                  <Pressable onPress={() => setForm({ id: item.id, nom: item.nom, description: item.description ?? '' })}>
                    <Text style={styles.edit}>Editer</Text>
                  </Pressable>
                  <Pressable onPress={() => onDelete(item)}>
                    <Text style={styles.delete}>Supprimer</Text>
                  </Pressable>
                </View>
              </View>
            </GlassCard>
          )}
        />
      </View>
    </GradientBackdrop>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 52,
    paddingHorizontal: 16,
  },
  title: {
    color: palette.white,
    fontFamily: fonts.title,
    fontSize: 32,
  },
  subtitle: {
    color: 'rgba(243, 235, 217, 0.92)',
    fontFamily: fonts.body,
    fontSize: 13,
    marginBottom: 10,
  },
  formTitle: {
    color: palette.sand,
    fontFamily: fonts.bodyBold,
    fontSize: 16,
    marginBottom: 8,
  },
  input: {
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(243, 235, 217, 0.24)',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    color: palette.sand,
    fontFamily: fonts.body,
  },
  textArea: {
    minHeight: 64,
    textAlignVertical: 'top',
  },
  actions: {
    gap: 8,
  },
  list: {
    paddingVertical: 12,
    paddingBottom: 120,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  rowActions: {
    justifyContent: 'space-around',
  },
  categoryName: {
    color: palette.white,
    fontFamily: fonts.bodyBold,
    fontSize: 16,
  },
  categoryDesc: {
    color: 'rgba(243, 235, 217, 0.86)',
    fontFamily: fonts.body,
    fontSize: 13,
    marginTop: 4,
  },
  edit: {
    color: palette.mint,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
  },
  delete: {
    color: palette.coral,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
  },
});

export default AdminCategoriesScreen;
