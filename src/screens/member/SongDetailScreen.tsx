import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Audio, AVPlaybackStatus } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { useRoute } from '@react-navigation/native';
import GradientBackdrop from '@/components/GradientBackdrop';
import GlassCard from '@/components/GlassCard';
import ActionButton from '@/components/ActionButton';
import { API_BASE_URL, getMediaStreamUrl } from '@/api/client';
import { Chant } from '@/types/models';
import { fonts, palette } from '@/theme/theme';

const SongDetailScreen = () => {
  const route = useRoute<any>();
  const song = route.params?.song as Chant | undefined;
  const audioRef = useRef<Audio.Sound | null>(null);

  const [playingMediaId, setPlayingMediaId] = useState<number | null>(null);
  const [positions, setPositions] = useState<Record<number, number>>({});
  const [durations, setDurations] = useState<Record<number, number>>({});
  const [openedPdfUrl, setOpenedPdfUrl] = useState<string | null>(null);

  const pdf = useMemo(() => song?.medias?.find((media) => media.type === 'PDF'), [song]);
  const audios = useMemo(() => song?.medias?.filter((media) => media.type === 'AUDIO') ?? [], [song]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.unloadAsync().catch(() => undefined);
      }
    };
  }, []);

  if (!song) {
    return (
      <GradientBackdrop>
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyText}>Chant introuvable.</Text>
        </View>
      </GradientBackdrop>
    );
  }

  const onAudioStatus = (mediaId: number, status: AVPlaybackStatus) => {
    if (!status.isLoaded) {
      return;
    }

    setPositions((prev) => ({ ...prev, [mediaId]: status.positionMillis ?? 0 }));
    setDurations((prev) => ({ ...prev, [mediaId]: status.durationMillis ?? 0 }));

    if (status.didJustFinish) {
      setPlayingMediaId(null);
    }
  };

  const toggleAudio = async (mediaId: number, fileUrl: string) => {
    if (playingMediaId === mediaId && audioRef.current) {
      const status = await audioRef.current.getStatusAsync();
      if (status.isLoaded && status.isPlaying) {
        await audioRef.current.pauseAsync();
        setPlayingMediaId(null);
        return;
      }
      if (status.isLoaded && !status.isPlaying) {
        await audioRef.current.playAsync();
        setPlayingMediaId(mediaId);
        return;
      }
    }

    if (audioRef.current) {
      await audioRef.current.unloadAsync();
      audioRef.current = null;
    }

    const { sound } = await Audio.Sound.createAsync(
      {
        uri: `${API_BASE_URL}${fileUrl}`,
      },
      { shouldPlay: true },
      (status) => onAudioStatus(mediaId, status)
    );

    audioRef.current = sound;
    setPlayingMediaId(mediaId);
  };

  const openPdfModal = () => {
    if (!pdf) {
      return;
    }
    setOpenedPdfUrl(getMediaStreamUrl(pdf.fileUrl));
  };

  return (
    <GradientBackdrop>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>{song.titre}</Text>
        <Text style={styles.category}>{song.categorieNom}</Text>

        <GlassCard elevated>
          <Text style={styles.sectionTitle}>Paroles</Text>
          <Text style={styles.lyrics}>{song.paroles || 'Aucune parole enregistree pour ce chant.'}</Text>
        </GlassCard>

        <GlassCard elevated>
          <Text style={styles.sectionTitle}>Partition</Text>
          <ActionButton
            label={pdf ? 'Afficher la partition PDF' : 'Pas de partition PDF'}
            onPress={openPdfModal}
            variant="secondary"
            disabled={!pdf}
            icon="document-text-outline"
          />
        </GlassCard>

        <GlassCard elevated>
          <Text style={styles.sectionTitle}>Lecteurs audio</Text>
          {audios.length ? audios.map((audio) => {
            const duration = durations[audio.id] ?? 0;
            const position = positions[audio.id] ?? 0;
            const progress = duration > 0 ? Math.min(position / duration, 1) : 0;

            return (
              <View key={audio.id} style={styles.trackCard}>
                <View style={styles.trackHeader}>
                  <Text style={styles.trackTitle}>{audio.label ?? 'Audio'}</Text>
                  <Pressable
                    onPress={() => toggleAudio(audio.id, audio.fileUrl)}
                    style={styles.playButton}
                  >
                    <Ionicons
                      name={playingMediaId === audio.id ? 'pause' : 'play'}
                      size={18}
                      color={palette.ink}
                    />
                    <Text style={styles.playText}>
                      {playingMediaId === audio.id ? 'Pause' : 'Lecture'}
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.progressBar}>
                  <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
                </View>
                <Text style={styles.trackTime}>
                  {formatMillis(position)} / {formatMillis(duration)}
                </Text>
              </View>
            );
          }) : (
            <Text style={styles.noAudio}>Aucun audio disponible pour ce chant.</Text>
          )}
        </GlassCard>
      </ScrollView>

      <Modal visible={Boolean(openedPdfUrl)} animationType="slide" onRequestClose={() => setOpenedPdfUrl(null)}>
        <View style={styles.pdfHeader}>
          <Text style={styles.pdfTitle}>Partition PDF</Text>
          <ActionButton label="Fermer" onPress={() => setOpenedPdfUrl(null)} variant="secondary" icon="close-outline" />
        </View>
        {openedPdfUrl ? (
          <WebView
            originWhitelist={['*']}
            mixedContentMode="always"
            source={{ html: buildPdfHtml(openedPdfUrl) }}
            style={{ flex: 1 }}
          />
        ) : null}
      </Modal>
    </GradientBackdrop>
  );
};

const formatMillis = (ms: number) => {
  if (!ms || ms < 0) {
    return '00:00';
  }

  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (totalSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
};

const buildPdfHtml = (pdfUrl: string) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>
    body { margin: 0; background: #0b1720; color: #f3ebd9; font-family: Arial, sans-serif; }
    #status { padding: 14px; font-size: 14px; }
    #viewer { padding: 8px; }
    canvas { width: 100% !important; height: auto !important; margin-bottom: 12px; background: white; border-radius: 6px; }
  </style>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
</head>
<body>
  <div id="status">Chargement du PDF...</div>
  <div id="viewer"></div>
  <script>
    const statusEl = document.getElementById('status');
    const viewer = document.getElementById('viewer');
    const url = ${JSON.stringify(pdfUrl)};
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

    async function render() {
      try {
        const pdf = await pdfjsLib.getDocument(url).promise;
        statusEl.textContent = 'Pages: ' + pdf.numPages;

        for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
          const page = await pdf.getPage(pageNo);
          const viewport = page.getViewport({ scale: 1.4 });
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          viewer.appendChild(canvas);
          await page.render({ canvasContext: context, viewport }).promise;
        }
      } catch (e) {
        statusEl.textContent = 'Impossible d\\'afficher le PDF.';
      }
    }
    render();
  </script>
</body>
</html>
`;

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
  category: {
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
  lyrics: {
    color: 'rgba(243, 235, 217, 0.92)',
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 22,
  },
  trackCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(243, 235, 217, 0.16)',
    padding: 10,
    marginBottom: 8,
    backgroundColor: 'rgba(243, 235, 217, 0.06)',
  },
  trackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  trackTitle: {
    color: palette.white,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    flex: 1,
  },
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    backgroundColor: palette.mint,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  playText: {
    color: palette.ink,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
  },
  progressBar: {
    marginTop: 8,
    height: 8,
    borderRadius: 6,
    backgroundColor: 'rgba(243, 235, 217, 0.2)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: palette.coral,
  },
  trackTime: {
    marginTop: 6,
    color: 'rgba(243, 235, 217, 0.88)',
    fontFamily: fonts.body,
    fontSize: 12,
  },
  noAudio: {
    color: 'rgba(243, 235, 217, 0.86)',
    fontFamily: fonts.body,
    fontSize: 13,
  },
  pdfHeader: {
    paddingTop: 54,
    paddingHorizontal: 12,
    paddingBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: palette.night,
  },
  pdfTitle: {
    color: palette.sand,
    fontFamily: fonts.bodyBold,
    fontSize: 16,
  },
});

export default SongDetailScreen;
