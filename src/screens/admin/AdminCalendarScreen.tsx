import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import GradientBackdrop from '@/components/GradientBackdrop';
import GlassCard from '@/components/GlassCard';
import ActionButton from '@/components/ActionButton';
import { deleteEvenement, fetchAdminChants, fetchAdminEvenements, saveEvenement } from '@/api/client';
import { Chant, Evenement } from '@/types/models';
import { fonts, palette } from '@/theme/theme';

const dateToPayload = (value: Date) => value.toISOString().split('T')[0];

const eventDateLabel = (isoDate: string) =>
  new Date(isoDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

const AdminCalendarScreen = () => {
  const [events, setEvents] = useState<Evenement[]>([]);
  const [songs, setSongs] = useState<Chant[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedSongIds, setSelectedSongIds] = useState<number[]>([]);

  useEffect(() => {
    void loadData();
  }, []);

  const selectedSongsCount = useMemo(() => selectedSongIds.length, [selectedSongIds]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [songResponse, eventResponse] = await Promise.all([
        fetchAdminChants(),
        fetchAdminEvenements(),
      ]);
      setSongs(songResponse);
      setEvents(eventResponse);
    } finally {
      setLoading(false);
    }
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
        description: description.trim(),
        chants: selectedSongIds.map((songId, index) => ({
          chantId: songId,
          ordre: index + 1,
        })),
      });

      setTitle('');
      setDescription('');
      setSelectedSongIds([]);
      setDate(new Date());
      await loadData();
    } catch {
      Alert.alert('Erreur', 'Impossible d enregistrer cet evenement.');
    } finally {
      setSaving(false);
    }
  };

  const onDeleteEvent = (eventId: number) => {
    Alert.alert('Suppression', 'Supprimer cet evenement du calendrier ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          await deleteEvenement(eventId);
          await loadData();
        },
      },
    ]);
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
      <View style={styles.container}>
        <Text style={styles.title}>Calendrier admin</Text>
        <Text style={styles.subtitle}>Choisir la date et les chants pour chaque repetition ou culte.</Text>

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

          <ActionButton
            label={saving ? 'Enregistrement...' : 'Enregistrer dans calendrier'}
            onPress={onSave}
            disabled={saving}
          />
        </GlassCard>

        {loading ? (
          <ActivityIndicator style={styles.loader} color={palette.sand} />
        ) : (
          <FlatList
            data={events}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.list}
            ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
            renderItem={({ item }) => (
              <GlassCard elevated>
                <View style={styles.eventHeader}>
                  <View>
                    <Text style={styles.eventTitle}>{item.titre}</Text>
                    <Text style={styles.eventDate}>{eventDateLabel(item.dateEvenement)}</Text>
                  </View>
                  <ActionButton label="Supprimer" variant="danger" onPress={() => onDeleteEvent(item.id)} />
                </View>
                {item.chants?.map((song, index) => (
                  <Text key={`${item.id}-${song.chantId}-${index}`} style={styles.eventSongLine}>
                    {song.ordre ?? index + 1}. {song.chantTitre ?? `Chant #${song.chantId}`}
                  </Text>
                ))}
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
  loader: {
    marginTop: 24,
  },
  list: {
    paddingVertical: 12,
    paddingBottom: 140,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    gap: 10,
  },
  eventTitle: {
    color: palette.white,
    fontFamily: fonts.bodyBold,
    fontSize: 16,
  },
  eventDate: {
    color: palette.mint,
    fontFamily: fonts.body,
    fontSize: 12,
  },
  eventSongLine: {
    color: palette.sand,
    fontFamily: fonts.body,
    fontSize: 13,
    marginBottom: 4,
  },
});

export default AdminCalendarScreen;
