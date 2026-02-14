import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useNavigation } from '@react-navigation/native';
import GradientBackdrop from '@/components/GradientBackdrop';
import GlassCard from '@/components/GlassCard';
import ActionButton from '@/components/ActionButton';
import { fetchAdminChants, saveEvenement } from '@/api/client';
import { Chant } from '@/types/models';
import { fonts, palette } from '@/theme/theme';

const dateToPayload = (value: Date) => value.toISOString().split('T')[0];

const AdminCalendarFormScreen = () => {
  const navigation = useNavigation<any>();

  const [songs, setSongs] = useState<Chant[]>([]);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedSongIds, setSelectedSongIds] = useState<number[]>([]);

  useEffect(() => {
    void loadSongs();
  }, []);

  const selectedSongsCount = useMemo(() => selectedSongIds.length, [selectedSongIds]);

  const loadSongs = async () => {
    const response = await fetchAdminChants();
    setSongs(response);
  };

  const toggleSong = (songId: number) => {
    setSelectedSongIds((prev) => (prev.includes(songId) ? prev.filter((id) => id !== songId) : [...prev, songId]));
  };

  const onSave = async () => {
    if (!title.trim()) {
      Alert.alert('Information', 'Le titre de l evenement est obligatoire.');
      return;
    }
    if (!selectedSongIds.length) {
      Alert.alert('Information', 'Selectionne au moins un chant.');
      return;
    }

    setSaving(true);
    try {
      await saveEvenement({
        titre: title.trim(),
        dateEvenement: dateToPayload(date),
        description: description.trim() || undefined,
        chants: selectedSongIds.map((songId, index) => ({
          chantId: songId,
          ordre: index + 1,
        })),
      });

      Alert.alert('Succes', 'Evenement ajoute au calendrier.');
      setTitle('');
      setDescription('');
      setSelectedSongIds([]);
      setDate(new Date());
      navigation.navigate('AdminCalendarList', { refreshAt: Date.now() });
    } catch {
      Alert.alert('Erreur', 'Impossible d enregistrer cet evenement.');
    } finally {
      setSaving(false);
    }
  };

  const onDateChange = (event: DateTimePickerEvent, nextDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (event.type === 'set' && nextDate) {
      setDate(nextDate);
    }
  };

  return (
    <GradientBackdrop>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Formulaire calendrier</Text>
        <Text style={styles.subtitle}>Selection de date et de chants pour un culte/repetition.</Text>

        <GlassCard elevated>
          <Text style={styles.sectionTitle}>Nouvel evenement</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Titre (ex: Culte du dimanche)"
            placeholderTextColor="rgba(243, 235, 217, 0.5)"
          />
          <TextInput
            style={[styles.input, styles.descriptionInput]}
            value={description}
            onChangeText={setDescription}
            multiline
            placeholder="Description (optionnel)"
            placeholderTextColor="rgba(243, 235, 217, 0.5)"
          />

          <ActionButton
            label={`Date: ${date.toLocaleDateString('fr-FR')}`}
            variant="secondary"
            onPress={() => setShowDatePicker(true)}
          />

          {showDatePicker ? (
            <DateTimePicker value={date} mode="date" onChange={onDateChange} minimumDate={new Date()} />
          ) : null}

          <Text style={styles.selectionTitle}>Chants selectionnes: {selectedSongsCount}</Text>
          <FlatList
            data={songs}
            horizontal
            keyExtractor={(item) => String(item.id)}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.songPickerList}
            renderItem={({ item }) => {
              const active = selectedSongIds.includes(item.id);
              return (
                <Pressable
                  onPress={() => toggleSong(item.id)}
                  style={[styles.songChip, active && styles.songChipActive]}
                >
                  <Text style={[styles.songChipText, active && styles.songChipTextActive]}>{item.titre}</Text>
                </Pressable>
              );
            }}
          />

          <View style={styles.actions}>
            <ActionButton
              label={saving ? 'Enregistrement...' : 'Enregistrer dans calendrier'}
              onPress={onSave}
              disabled={saving}
            />
            <ActionButton label="Voir la liste calendrier" variant="secondary" onPress={() => navigation.navigate('AdminCalendarList')} />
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
  sectionTitle: {
    color: palette.sand,
    fontFamily: fonts.bodyBold,
    fontSize: 16,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(243, 235, 217, 0.25)',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    color: palette.sand,
    fontFamily: fonts.body,
    marginBottom: 10,
  },
  descriptionInput: {
    minHeight: 68,
    textAlignVertical: 'top',
  },
  selectionTitle: {
    color: palette.sand,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    marginVertical: 10,
  },
  songPickerList: {
    gap: 8,
    marginBottom: 10,
  },
  songChip: {
    paddingVertical: 8,
    paddingHorizontal: 11,
    borderRadius: 999,
    backgroundColor: 'rgba(243, 235, 217, 0.13)',
  },
  songChipActive: {
    backgroundColor: palette.mint,
  },
  songChipText: {
    color: palette.sand,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
  },
  songChipTextActive: {
    color: palette.ink,
  },
  actions: {
    gap: 8,
  },
});

export default AdminCalendarFormScreen;
