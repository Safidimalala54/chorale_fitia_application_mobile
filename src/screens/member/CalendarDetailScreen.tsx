import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import GradientBackdrop from '@/components/GradientBackdrop';
import GlassCard from '@/components/GlassCard';
import { fetchChantById } from '@/api/client';
import { Evenement, EvenementChant } from '@/types/models';
import { fonts, palette } from '@/theme/theme';

const formatDate = (isoDate: string) => {
  const date = new Date(isoDate);
  return date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
};

const CalendarDetailScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const event = route.params?.event as Evenement | undefined;
  const [loadingSongId, setLoadingSongId] = useState<number | null>(null);

  const orderedSongs = useMemo(
    () => [...(event?.chants ?? [])].sort((a, b) => (a.ordre ?? 9999) - (b.ordre ?? 9999)),
    [event]
  );

  if (!event) {
    return (
      <GradientBackdrop>
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyText}>Evenement introuvable.</Text>
        </View>
      </GradientBackdrop>
    );
  }

  const openSong = async (eventSong: EvenementChant) => {
    if (!eventSong.chantId) {
      return;
    }

    setLoadingSongId(eventSong.chantId);
    try {
      const song = await fetchChantById(eventSong.chantId);
      navigation.navigate('MemberSongDetailFromCalendar', { song });
    } catch {
      Alert.alert('Erreur', 'Impossible de charger ce chant.');
    } finally {
      setLoadingSongId(null);
    }
  };

  return (
    <GradientBackdrop>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>{event.titre}</Text>
        <Text style={styles.date}>{formatDate(event.dateEvenement)}</Text>

        <GlassCard elevated>
          <Text style={styles.sectionTitle}>Description</Text>
          <Text style={styles.description}>{event.description || 'Pas de description pour cet evenement.'}</Text>
        </GlassCard>

        <GlassCard elevated>
          <Text style={styles.sectionTitle}>Chants programmes</Text>
          {orderedSongs.length ? orderedSongs.map((eventSong, index) => {
            const isLoading = loadingSongId === eventSong.chantId;

            return (
              <Pressable
                key={`${event.id}-${eventSong.chantId}-${index}`}
                onPress={() => openSong(eventSong)}
                style={styles.songRow}
              >
                <View style={styles.songIndex}>
                  <Text style={styles.songIndexText}>{eventSong.ordre ?? index + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.songTitle}>{eventSong.chantTitre ?? `Chant #${eventSong.chantId}`}</Text>
                  <Text style={styles.songHint}>Ouvrir le detail du chant</Text>
                </View>
                {isLoading ? (
                  <ActivityIndicator color={palette.mint} />
                ) : (
                  <Ionicons name="chevron-forward" size={20} color={palette.mint} />
                )}
              </Pressable>
            );
          }) : (
            <Text style={styles.noSongs}>Aucun chant selectionne pour cet evenement.</Text>
          )}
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
    gap: 12,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: palette.sand,
    fontFamily: fonts.bodyBold,
    fontSize: 16,
  },
  title: {
    color: palette.white,
    fontFamily: fonts.title,
    fontSize: 34,
    lineHeight: 40,
  },
  date: {
    color: palette.mint,
    fontFamily: fonts.bodyBold,
    fontSize: 14,
  },
  sectionTitle: {
    color: palette.sand,
    fontFamily: fonts.bodyBold,
    fontSize: 16,
    marginBottom: 8,
  },
  description: {
    color: 'rgba(243, 235, 217, 0.92)',
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 22,
  },
  songRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(243, 235, 217, 0.16)',
    padding: 10,
    marginBottom: 8,
    backgroundColor: 'rgba(243, 235, 217, 0.06)',
  },
  songIndex: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.mint,
  },
  songIndexText: {
    color: palette.ink,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
  },
  songTitle: {
    color: palette.white,
    fontFamily: fonts.bodyBold,
    fontSize: 14,
  },
  songHint: {
    color: 'rgba(243, 235, 217, 0.84)',
    fontFamily: fonts.body,
    fontSize: 12,
  },
  noSongs: {
    color: 'rgba(243, 235, 217, 0.86)',
    fontFamily: fonts.body,
    fontSize: 13,
  },
});

export default CalendarDetailScreen;
