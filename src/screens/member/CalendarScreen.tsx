import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import GradientBackdrop from '@/components/GradientBackdrop';
import GlassCard from '@/components/GlassCard';
import { fetchEvenements } from '@/api/client';
import { Evenement } from '@/types/models';
import { fonts, palette } from '@/theme/theme';

const formatDate = (isoDate: string) => {
  const date = new Date(isoDate);
  return date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
};

const CalendarScreen = () => {
  const navigation = useNavigation<any>();
  const [events, setEvents] = useState<Evenement[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    void loadEvents();
  }, []);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const response = await fetchEvenements({ from: today });
      setEvents(response);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const response = await fetchEvenements({ from: today });
      setEvents(response);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <GradientBackdrop>
      <View style={styles.container}>
        <Text style={styles.title}>Calendrier des chants</Text>
        <Text style={styles.subtitle}>Clique un evenement puis clique un chant a l interieur.</Text>

        {loading ? (
          <ActivityIndicator size="large" color={palette.sand} style={styles.loader} />
        ) : (
          <FlatList
            data={events}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.list}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={palette.sand} />}
            ListEmptyComponent={<Text style={styles.empty}>Aucun evenement programme.</Text>}
            renderItem={({ item }) => (
              <Pressable onPress={() => navigation.navigate('MemberCalendarDetail', { event: item })} style={styles.pressableCard}>
                <GlassCard elevated>
                  <View style={styles.header}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.eventTitle}>{item.titre}</Text>
                      <Text style={styles.eventDate}>{formatDate(item.dateEvenement)}</Text>
                    </View>
                    <Ionicons name="chevron-forward-circle" size={28} color={palette.mint} />
                  </View>

                  {item.description ? <Text style={styles.eventDescription}>{item.description}</Text> : null}

                  <View style={styles.badge}>
                    <Ionicons name="musical-notes-outline" size={14} color={palette.sand} />
                    <Text style={styles.badgeText}>{item.chants?.length ?? 0} chants</Text>
                  </View>
                </GlassCard>
              </Pressable>
            )}
            ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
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
    fontSize: 34,
    lineHeight: 40,
  },
  subtitle: {
    color: 'rgba(243, 235, 217, 0.92)',
    fontFamily: fonts.body,
    fontSize: 13,
    marginBottom: 12,
  },
  loader: {
    marginTop: 24,
  },
  list: {
    paddingBottom: 120,
  },
  pressableCard: {
    borderRadius: 20,
  },
  empty: {
    color: palette.sand,
    fontFamily: fonts.body,
    marginTop: 24,
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  eventTitle: {
    color: palette.white,
    fontFamily: fonts.bodyBold,
    fontSize: 18,
  },
  eventDate: {
    color: palette.mint,
    fontFamily: fonts.body,
    fontSize: 12,
    marginBottom: 6,
  },
  eventDescription: {
    color: 'rgba(243, 235, 217, 0.88)',
    fontFamily: fonts.body,
    fontSize: 13,
    marginTop: 6,
    marginBottom: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 10,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(243, 235, 217, 0.12)',
  },
  badgeText: {
    color: palette.sand,
    fontFamily: fonts.body,
    fontSize: 12,
  },
});

export default CalendarScreen;
