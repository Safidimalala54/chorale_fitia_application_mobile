import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import GradientBackdrop from '@/components/GradientBackdrop';
import GlassCard from '@/components/GlassCard';
import ActionButton from '@/components/ActionButton';
import { deleteChant, deleteMedia, fetchAdminChants, uploadChantMedia } from '@/api/client';
import { Chant, ChantMedia, MediaType } from '@/types/models';
import { fonts, palette } from '@/theme/theme';

const AdminSongsListScreen = () => {
  const navigation = useNavigation<any>();

  const [songs, setSongs] = useState<Chant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [audioLabel, setAudioLabel] = useState('Playback');

  useFocusEffect(
    useCallback(() => {
      void loadSongs();
    }, [search])
  );

  const loadSongs = async () => {
    setLoading(true);
    try {
      const response = await fetchAdminChants({
        q: search.trim() || undefined,
      });
      setSongs(response);
    } finally {
      setLoading(false);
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
        label: type === 'AUDIO' ? audioLabel.trim() || 'Audio' : 'Partition',
      });
      await loadSongs();
    } catch {
      Alert.alert('Erreur', 'Upload impossible. Verifie le format du fichier.');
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
        <Text style={styles.title}>Liste des chants</Text>
        <Text style={styles.subtitle}>Page dediee a la liste + upload medias + suppression.</Text>

        <GlassCard>
          <TextInput
            style={styles.input}
            placeholder="Filtrer par titre..."
            placeholderTextColor="rgba(243, 235, 217, 0.54)"
            value={search}
            onChangeText={setSearch}
          />
          <TextInput
            style={styles.input}
            placeholder="Libelle audio (Playback / Chant entier / Chef de choeur)"
            placeholderTextColor="rgba(243, 235, 217, 0.54)"
            value={audioLabel}
            onChangeText={setAudioLabel}
          />
          <ActionButton label="Ajouter un chant" onPress={() => navigation.navigate('AdminSongForm')} />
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
                  <ActionButton label="Editer" variant="secondary" onPress={() => navigation.navigate('AdminSongForm', { song: item })} />
                </View>

                <View style={styles.mediaActions}>
                  <ActionButton label="Uploader PDF" onPress={() => onUpload(item, 'PDF')} />
                  <ActionButton label="Uploader Audio" variant="secondary" onPress={() => onUpload(item, 'AUDIO')} />
                  <ActionButton label="Supprimer" variant="danger" onPress={() => onDeleteSong(item.id)} />
                </View>

                {item.medias?.length ? (
                  <View style={styles.mediaList}>
                    {item.medias.map((media) => (
                      <View key={media.id} style={styles.mediaRow}>
                        <Text style={styles.mediaText}>
                          [{media.type}] {media.label ? `${media.label} - ` : ''}{media.fileName}
                        </Text>
                        <ActionButton label="Supprimer" variant="danger" onPress={() => onDeleteMedia(media)} />
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text style={styles.noMedia}>Aucun media pour ce chant.</Text>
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
    gap: 8,
  },
  mediaText: {
    color: palette.sand,
    fontFamily: fonts.body,
    fontSize: 12,
    flex: 1,
  },
  noMedia: {
    color: 'rgba(243, 235, 217, 0.7)',
    fontFamily: fonts.body,
    marginTop: 10,
  },
});

export default AdminSongsListScreen;
