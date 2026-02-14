import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import GradientBackdrop from '@/components/GradientBackdrop';
import GlassCard from '@/components/GlassCard';
import { fetchCategories, fetchChants } from '@/api/client';
import { Categorie, Chant } from '@/types/models';
import { fonts, palette } from '@/theme/theme';

const SongListScreen = () => {
  const navigation = useNavigation<any>();

  const [categories, setCategories] = useState<Categorie[]>([]);
  const [songs, setSongs] = useState<Chant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>();

  useEffect(() => {
    void loadCategories();
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => {
      void loadSongs();
    }, 300);
    return () => clearTimeout(timeout);
  }, [search, selectedCategory]);

  const loadCategories = async () => {
    try {
      const response = await fetchCategories();
      setCategories(response);
    } catch {
      setCategories([]);
    }
  };

  const loadSongs = async () => {
    setLoading(true);
    try {
      const response = await fetchChants({
        categorieId: selectedCategory,
        q: search.trim() || undefined,
      });
      setSongs(response);
    } finally {
      setLoading(false);
    }
  };

  const renderSong = ({ item }: { item: Chant }) => {
    const pdfCount = item.medias?.filter((media) => media.type === 'PDF').length ?? 0;
    const audioCount = item.medias?.filter((media) => media.type === 'AUDIO').length ?? 0;

    return (
      <Pressable onPress={() => navigation.navigate('MemberSongDetail', { song: item })} style={styles.pressableCard}>
        <GlassCard elevated>
          <View style={styles.songHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.songTitle}>{item.titre}</Text>
              <Text style={styles.songCategory}>{item.categorieNom}</Text>
            </View>
            <Ionicons name="chevron-forward-circle" size={28} color={palette.mint} />
          </View>

          {item.paroles ? (
            <Text numberOfLines={2} style={styles.songText}>
              {item.paroles}
            </Text>
          ) : null}

          <View style={styles.metaRow}>
            <View style={styles.metaChip}>
              <Ionicons name="document-text-outline" size={14} color={palette.sand} />
              <Text style={styles.metaText}>{pdfCount} PDF</Text>
            </View>
            <View style={styles.metaChip}>
              <Ionicons name="musical-notes-outline" size={14} color={palette.sand} />
              <Text style={styles.metaText}>{audioCount} audio</Text>
            </View>
            <View style={styles.metaChip}>
              <Text style={styles.metaText}>Voir details</Text>
            </View>
          </View>
        </GlassCard>
      </Pressable>
    );
  };

  return (
    <GradientBackdrop>
      <View style={styles.container}>
        <Text style={styles.title}>Chants disponibles</Text>
        <Text style={styles.subtitle}>Clique sur une card pour ouvrir le detail complet du chant.</Text>

        <GlassCard>
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher un titre..."
            placeholderTextColor="rgba(243, 235, 217, 0.52)"
            value={search}
            onChangeText={setSearch}
          />
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={[{ id: -1, nom: 'Tous' }, ...categories]}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.categoriesRow}
            renderItem={({ item }) => {
              const isAll = item.id === -1;
              const selected = isAll ? selectedCategory === undefined : selectedCategory === item.id;
              return (
                <Pressable
                  onPress={() => setSelectedCategory(isAll ? undefined : item.id)}
                  style={[styles.categoryChip, selected && styles.categoryChipActive]}
                >
                  <Text style={[styles.categoryText, selected && styles.categoryTextActive]}>{item.nom}</Text>
                </Pressable>
              );
            }}
          />
        </GlassCard>

        {loading ? (
          <ActivityIndicator size="large" color={palette.sand} style={styles.loader} />
        ) : (
          <FlatList
            data={songs}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.list}
            renderItem={renderSong}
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
    color: 'rgba(243, 235, 217, 0.9)',
    fontFamily: fonts.body,
    fontSize: 13,
    marginBottom: 12,
  },
  searchInput: {
    borderWidth: 1,
    borderColor: 'rgba(243, 235, 217, 0.24)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: palette.sand,
    fontFamily: fonts.body,
    marginBottom: 10,
  },
  categoriesRow: {
    gap: 8,
  },
  categoryChip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(243, 235, 217, 0.15)',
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
  list: {
    paddingVertical: 12,
    paddingBottom: 120,
  },
  loader: {
    marginTop: 24,
  },
  pressableCard: {
    borderRadius: 20,
  },
  songHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  songTitle: {
    color: palette.white,
    fontFamily: fonts.bodyBold,
    fontSize: 18,
  },
  songCategory: {
    color: palette.mint,
    fontFamily: fonts.body,
    fontSize: 12,
  },
  songText: {
    color: 'rgba(243, 235, 217, 0.88)',
    fontFamily: fonts.body,
    fontSize: 13,
    marginTop: 8,
    marginBottom: 10,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: 'rgba(243, 235, 217, 0.12)',
  },
  metaText: {
    color: palette.sand,
    fontFamily: fonts.body,
    fontSize: 12,
  },
});

export default SongListScreen;
