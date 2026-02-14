import React, { useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import GradientBackdrop from '@/components/GradientBackdrop';
import GlassCard from '@/components/GlassCard';
import ActionButton from '@/components/ActionButton';
import { fetchAdminCategories, saveChant } from '@/api/client';
import { Categorie, Chant } from '@/types/models';
import { fonts, palette } from '@/theme/theme';

const emptyForm = {
  id: undefined as number | undefined,
  titre: '',
  paroles: '',
  categorieId: undefined as number | undefined,
};

const AdminSongFormScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();

  const [categories, setCategories] = useState<Categorie[]>([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    void loadCategories();
  }, []);

  useEffect(() => {
    const song = route.params?.song as Chant | undefined;
    if (!song) {
      return;
    }
    setForm({
      id: song.id,
      titre: song.titre,
      paroles: song.paroles ?? '',
      categorieId: song.categorieId,
    });
  }, [route.params?.song]);

  const loadCategories = async () => {
    const response = await fetchAdminCategories();
    setCategories(response);
    setForm((prev) => ({
      ...prev,
      categorieId: prev.categorieId ?? response[0]?.id,
    }));
  };

  const categoryLabel = useMemo(
    () => categories.find((category) => category.id === form.categorieId)?.nom ?? 'Choisir categorie',
    [categories, form.categorieId]
  );

  const onSubmit = async () => {
    if (!form.titre.trim() || !form.categorieId) {
      Alert.alert('Information', 'Titre et categorie sont obligatoires.');
      return;
    }

    setSaving(true);
    try {
      await saveChant({
        id: form.id,
        titre: form.titre.trim(),
        paroles: form.paroles.trim() || undefined,
        categorieId: form.categorieId,
      });

      Alert.alert('Succes', form.id ? 'Chant mis a jour.' : 'Chant ajoute.');
      setForm({ ...emptyForm, categorieId: categories[0]?.id });
      navigation.navigate('AdminSongsList', { refreshAt: Date.now() });
    } catch {
      Alert.alert('Erreur', 'Impossible d enregistrer le chant.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <GradientBackdrop>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Formulaire chant</Text>
        <Text style={styles.subtitle}>Creation et edition d un chant. Les medias restent optionnels.</Text>

        <GlassCard elevated>
          <Text style={styles.formTitle}>{form.id ? 'Modifier chant' : 'Nouveau chant'}</Text>
          <TextInput
            style={styles.input}
            value={form.titre}
            onChangeText={(value) => setForm((prev) => ({ ...prev, titre: value }))}
            placeholder="Titre du chant"
            placeholderTextColor="rgba(243, 235, 217, 0.55)"
          />
          <TextInput
            style={[styles.input, styles.textArea]}
            value={form.paroles}
            onChangeText={(value) => setForm((prev) => ({ ...prev, paroles: value }))}
            multiline
            placeholder="Paroles (optionnel)"
            placeholderTextColor="rgba(243, 235, 217, 0.55)"
          />
          <Text style={styles.pickerLabel}>Categorie: {categoryLabel}</Text>
          <FlatList
            horizontal
            data={categories}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.categoryList}
            renderItem={({ item }) => {
              const active = form.categorieId === item.id;
              return (
                <Pressable
                  onPress={() => setForm((prev) => ({ ...prev, categorieId: item.id }))}
                  style={[styles.categoryChip, active && styles.categoryChipActive]}
                >
                  <Text style={[styles.categoryText, active && styles.categoryTextActive]}>{item.nom}</Text>
                </Pressable>
              );
            }}
          />

          <View style={styles.actions}>
            <ActionButton label={saving ? 'Enregistrement...' : 'Enregistrer'} onPress={onSubmit} disabled={saving} />
            <ActionButton label="Aller a la liste" variant="secondary" onPress={() => navigation.navigate('AdminSongsList')} />
          </View>
        </GlassCard>
      </ScrollView>
    </GradientBackdrop>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingTop: 52,
    paddingHorizontal: 16,
    paddingBottom: 120,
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
    minHeight: 90,
    textAlignVertical: 'top',
  },
  pickerLabel: {
    color: palette.sand,
    fontFamily: fonts.body,
    fontSize: 13,
    marginBottom: 8,
  },
  categoryList: {
    gap: 8,
    marginBottom: 12,
  },
  categoryChip: {
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(243, 235, 217, 0.12)',
  },
  categoryChipActive: {
    backgroundColor: palette.mint,
  },
  categoryText: {
    color: palette.sand,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
  },
  categoryTextActive: {
    color: palette.ink,
  },
  actions: {
    gap: 8,
  },
});

export default AdminSongFormScreen;
