import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import GradientBackdrop from '@/components/GradientBackdrop';
import GlassCard from '@/components/GlassCard';
import ActionButton from '@/components/ActionButton';
import {
  deleteChant,
  deleteMedia,
  fetchAdminChants,
  fetchCategories,
  saveChant,
  uploadChantMedia,
} from '@/api/client';
import { Categorie, Chant, ChantMedia, MediaType } from '@/types/models';
import { fonts, palette } from '@/theme/theme';

const emptyForm = {
  id: undefined as number | undefined,
  titre: '',
  paroles: '',
  categorieId: undefined as number | undefined,
};

const AdminSongsScreen = () => {
  const [categories, setCategories] = useState<Categorie[]>([]);
  const [songs, setSongs] = useState<Chant[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>();
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    void loadCategories();
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => {
      void loadSongs();
    }, 300);
    return () => clearTimeout(timeout);
  }, [search, selectedCategory]);

  const categoryLabel = useMemo(
    () => categories.find((category) => category.id === form.categorieId)?.nom ?? 'Choisir categorie',
    [categories, form.categorieId]
  );

  const loadCategories = async () => {
    const response = await fetchCategories();
    setCategories(response);
    if (!form.categorieId && response[0]) {
      setForm((prev) => ({ ...prev, categorieId: response[0].id }));
    }
  };

  const loadSongs = async () => {
    setLoading(true);
    try {
      const response = await fetchAdminChants({
        categorieId: selectedCategory,
        q: search.trim() || undefined,
      });
      setSongs(response);
    } finally {
      setLoading(false);
    }
  };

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
        paroles: form.paroles.trim(),
        categorieId: form.categorieId,
      });
      setForm({ ...emptyForm, categorieId: categories[0]?.id });
      await loadSongs();
    } catch {
      Alert.alert('Erreur', 'Impossible d enregistrer le chant.');
    } finally {
      setSaving(false);
    }
  };

  const onDeleteSong = (songId: number) => {
    Alert.alert('Suppression', 'Supprimer ce chant ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          await deleteChant(songId);
          await loadSongs();
        },
      },
    ]);
  };

  const onUpload = async (song: Chant, type: MediaType) => {
    const picker = await DocumentPicker.getDocumentAsync({
      type: type === 'PDF' ? 'application/pdf' : 'audio/*',
      copyToCacheDirectory: true,
    });

    if (picker.canceled) {
      return;
    }

    const file = picker.assets[0];
    try {
      await uploadChantMedia(song.id, type, {
        uri: file.uri,
        name: file.name,
        mimeType: file.mimeType ?? (type === 'PDF' ? 'application/pdf' : 'audio/mpeg'),
      });
      await loadSongs();
    } catch {
      Alert.alert('Erreur', 'Upload impossible.');
    }
  };

  const onDeleteMedia = async (media: ChantMedia) => {
    Alert.alert('Suppression media', `Supprimer ${media.fileName} ?`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          await deleteMedia(media.id);
          await loadSongs();
        },
      },
    ]);
  };

  return (
    <GradientBackdrop>
      <View style={styles.container}>
        <Text style={styles.title}>Gestion des chants</Text>
        <Text style={styles.subtitle}>Creation, edition et upload partition/audio.</Text>

        <GlassCard elevated>
          <Text style={styles.formTitle}>{form.id ? 'Modifier chant' : 'Nouveau chant'}</Text>
          <TextInput
            style={styles.input}
            placeholder="Titre"
            placeholderTextColor="rgba(243, 235, 217, 0.54)"
            value={form.titre}
            onChangeText={(value) => setForm((prev) => ({ ...prev, titre: value }))}
          />
          <TextInput
            style={[styles.input, styles.textArea]}
            multiline
            numberOfLines={3}
            placeholder="Paroles (optionnel)"
            placeholderTextColor="rgba(243, 235, 217, 0.54)"
            value={form.paroles}
            onChangeText={(value) => setForm((prev) => ({ ...prev, paroles: value }))}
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
                  <Text style={[styles.categoryChipText, active && styles.categoryChipTextActive]}>{item.nom}</Text>
                </Pressable>
              );
            }}
          />

          <View style={styles.formButtons}>
            <ActionButton label={saving ? 'Enregistrement...' : 'Enregistrer'} onPress={onSubmit} disabled={saving} />
            {form.id ? (
              <ActionButton
                label="Annuler edition"
                variant="secondary"
                onPress={() => setForm({ ...emptyForm, categorieId: categories[0]?.id })}
              />
            ) : null}
          </View>
        </GlassCard>

        <GlassCard>
          <TextInput
            style={styles.input}
            placeholder="Filtrer par titre..."
            placeholderTextColor="rgba(243, 235, 217, 0.54)"
            value={search}
            onChangeText={setSearch}
          />
          <FlatList
            horizontal
            data={[{ id: -1, nom: 'Toutes' }, ...categories]}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.categoryList}
            renderItem={({ item }) => {
              const selected = item.id === -1 ? selectedCategory === undefined : selectedCategory === item.id;
              return (
                <Pressable
                  onPress={() => setSelectedCategory(item.id === -1 ? undefined : item.id)}
                  style={[styles.categoryChip, selected && styles.categoryChipActive]}
                >
                  <Text style={[styles.categoryChipText, selected && styles.categoryChipTextActive]}>{item.nom}</Text>
                </Pressable>
              );
            }}
          />
        </GlassCard>

        {loading ? (
          <ActivityIndicator style={styles.loader} color={palette.sand} />
        ) : (
          <FlatList
            data={songs}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.list}
            ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
            renderItem={({ item }) => (
              <GlassCard elevated>
                <View style={styles.songHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.songTitle}>{item.titre}</Text>
                    <Text style={styles.songCategory}>{item.categorieNom}</Text>
                  </View>
                  <ActionButton label="Editer" variant="secondary" onPress={() => setForm({
                    id: item.id,
                    titre: item.titre,
                    paroles: item.paroles ?? '',
                    categorieId: item.categorieId,
                  })} />
                </View>

                <View style={styles.mediaActions}>
                  <ActionButton label="Uploader PDF" onPress={() => onUpload(item, 'PDF')} />
                  <ActionButton label="Uploader Audio" variant="secondary" onPress={() => onUpload(item, 'AUDIO')} />
                  <ActionButton label="Supprimer" variant="danger" onPress={() => onDeleteSong(item.id)} />
                </View>

                {item.medias?.length ? (
                  <View style={styles.mediaList}>
                    {item.medias.map((media) => (
                      <Pressable key={media.id} onPress={() => onDeleteMedia(media)} style={styles.mediaRow}>
                        <Text style={styles.mediaText}>
                          [{media.type}] {media.fileName}
                        </Text>
                        <Text style={styles.mediaDelete}>Supprimer</Text>
                      </Pressable>
                    ))}
                  </View>
                ) : (
                  <Text style={styles.noMedia}>Aucun media.</Text>
                )}
              </GlassCard>
            )}
          />
        )}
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
    minHeight: 76,
    textAlignVertical: 'top',
  },
  pickerLabel: {
    color: palette.sand,
    fontFamily: fonts.body,
    fontSize: 13,
    marginBottom: 6,
  },
  categoryList: {
    gap: 8,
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
  categoryChipText: {
    color: palette.sand,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
  },
  categoryChipTextActive: {
    color: palette.ink,
  },
  formButtons: {
    marginTop: 10,
    gap: 8,
  },
  loader: {
    marginTop: 24,
  },
  list: {
    paddingVertical: 12,
    paddingBottom: 140,
  },
  songHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  songTitle: {
    color: palette.white,
    fontFamily: fonts.bodyBold,
    fontSize: 17,
  },
  songCategory: {
    color: palette.mint,
    fontFamily: fonts.body,
    fontSize: 12,
  },
  mediaActions: {
    gap: 8,
    marginTop: 10,
  },
  mediaList: {
    marginTop: 10,
    gap: 6,
  },
  mediaRow: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(243, 235, 217, 0.08)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  mediaText: {
    color: palette.sand,
    fontFamily: fonts.body,
    fontSize: 12,
    flex: 1,
  },
  mediaDelete: {
    color: palette.coral,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
  },
  noMedia: {
    color: 'rgba(243, 235, 217, 0.7)',
    fontFamily: fonts.body,
    marginTop: 10,
  },
});

export default AdminSongsScreen;
