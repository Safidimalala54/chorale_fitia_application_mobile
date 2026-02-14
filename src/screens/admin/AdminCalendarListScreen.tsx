import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import GradientBackdrop from '@/components/GradientBackdrop';
import GlassCard from '@/components/GlassCard';
import ActionButton from '@/components/ActionButton';
import { deleteEvenement, fetchAdminEvenements } from '@/api/client';
import { Evenement } from '@/types/models';
import { fonts, palette } from '@/theme/theme';

const eventDateLabel = (isoDate: string) =>
  new Date(isoDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

const AdminCalendarListScreen = () => {
  const navigation = useNavigation<any>();
  const [events, setEvents] = useState<Evenement[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      void loadEvents();
    }, [])
  );

  const loadEvents = async () => {
    setLoading(true);
    try {
      const response = await fetchAdminEvenements();
      setEvents(response);
    } finally {
      setLoading(false);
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
          await loadEvents();
        },
      },
    ]);
  };

  return (
    <GradientBackdrop>
      <View style={styles.container}>
        <Text style={styles.title}>Liste calendrier</Text>
        <Text style={styles.subtitle}>Page dediee a la liste des evenements planifies.</Text>

        <GlassCard>
          <ActionButton label="Ajouter un evenement" onPress={() => navigation.navigate('AdminCalendarForm')} />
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
                  <View style={{ flex: 1 }}>
                    <Text style={styles.eventTitle}>{item.titre}</Text>
                    <Text style={styles.eventDate}>{eventDateLabel(item.dateEvenement)}</Text>
                    {item.description ? <Text style={styles.eventDesc}>{item.description}</Text> : null}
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
  eventDesc: {
    color: 'rgba(243, 235, 217, 0.88)',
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

export default AdminCalendarListScreen;
