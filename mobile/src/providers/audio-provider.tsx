import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, shadow, spacing, typography } from '@/theme/tokens';

export type AudioTrack = {
  assetId: string;
  songId: string;
  title: string;
  artist: string | null;
  uri: string;
  artworkUrl: string | null;
};

type AudioContextValue = {
  track: AudioTrack | null;
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  error: string | null;
  playTrack: (track: AudioTrack) => void;
  toggle: () => void;
  seekBy: (seconds: number) => Promise<void>;
  seekTo: (seconds: number) => Promise<void>;
  stop: () => Promise<void>;
};

const AudioContext = createContext<AudioContextValue | null>(null);

export function AudioProvider({ children }: PropsWithChildren) {
  const player = useAudioPlayer(null, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);
  const [track, setTrack] = useState<AudioTrack | null>(null);

  useEffect(() => {
    void setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    });
  }, []);

  useEffect(() => {
    if (status.didJustFinish) {
      player.pause();
      void player.seekTo(0);
    }
  }, [player, status.didJustFinish]);

  const playTrack = useCallback(
    (nextTrack: AudioTrack) => {
      if (track?.assetId === nextTrack.assetId) {
        if (status.playing) {
          player.pause();
        } else {
          player.play();
        }
        return;
      }

      player.pause();
      player.replace({ uri: nextTrack.uri, name: nextTrack.title });
      player.setActiveForLockScreen(
        true,
        {
          title: nextTrack.title,
          artist: nextTrack.artist ?? 'Fitia Chorale',
          artworkUrl: nextTrack.artworkUrl ?? undefined,
        },
        { showSeekBackward: true, showSeekForward: true },
      );
      setTrack(nextTrack);
      player.play();
    },
    [player, status.playing, track?.assetId],
  );

  const toggle = useCallback(() => {
    if (!track) {
      return;
    }
    if (status.playing) {
      player.pause();
    } else {
      player.play();
    }
  }, [player, status.playing, track]);

  const seekTo = useCallback(
    async (seconds: number) => {
      const upperBound = status.duration > 0 ? status.duration : Number.POSITIVE_INFINITY;
      await player.seekTo(Math.min(upperBound, Math.max(0, seconds)));
    },
    [player, status.duration],
  );

  const seekBy = useCallback(
    (seconds: number) => seekTo(status.currentTime + seconds),
    [seekTo, status.currentTime],
  );

  const stop = useCallback(async () => {
    player.pause();
    await player.seekTo(0);
    player.setActiveForLockScreen(false);
    setTrack(null);
  }, [player]);

  const value = useMemo<AudioContextValue>(
    () => ({
      track,
      isPlaying: status.playing,
      isBuffering: status.isBuffering,
      currentTime: status.currentTime,
      duration: status.duration,
      error: status.error,
      playTrack,
      toggle,
      seekBy,
      seekTo,
      stop,
    }),
    [playTrack, seekBy, seekTo, status, stop, toggle, track],
  );

  return (
    <AudioContext.Provider value={value}>
      <View style={styles.root}>{children}</View>
      {track ? <MiniPlayer audio={value} /> : null}
    </AudioContext.Provider>
  );
}

export function useGlobalAudio() {
  const value = useContext(AudioContext);
  if (!value) {
    throw new Error('useGlobalAudio doit être utilisé dans AudioProvider.');
  }
  return value;
}

function MiniPlayer({ audio }: { audio: AudioContextValue }) {
  const progress = audio.duration > 0 ? Math.min(1, audio.currentTime / audio.duration) : 0;

  return (
    <View accessibilityLabel={`Lecteur audio, ${audio.track?.title}`} style={styles.player}>
      <View style={styles.progressTrack}>
        <View style={[styles.progressValue, { width: `${progress * 100}%` }]} />
      </View>
      <View style={styles.playerRow}>
        <View style={styles.playerText}>
          <Text numberOfLines={1} style={styles.title}>
            {audio.track?.title}
          </Text>
          <Text numberOfLines={1} style={styles.subtitle}>
            {audio.error
              ? audio.error
              : `${formatTime(audio.currentTime)} / ${formatTime(audio.duration)}`}
          </Text>
        </View>
        <PlayerButton label="Reculer de 15 secondes" onPress={() => void audio.seekBy(-15)} symbol="−15" />
        <PlayerButton
          emphasis
          label={audio.isPlaying ? 'Mettre en pause' : 'Lire'}
          onPress={audio.toggle}
          symbol={audio.isBuffering ? '…' : audio.isPlaying ? 'Ⅱ' : '▶'}
        />
        <PlayerButton label="Avancer de 15 secondes" onPress={() => void audio.seekBy(15)} symbol="+15" />
        <PlayerButton label="Fermer le lecteur" onPress={() => void audio.stop()} symbol="×" />
      </View>
    </View>
  );
}

function PlayerButton({
  label,
  symbol,
  onPress,
  emphasis = false,
}: {
  label: string;
  symbol: string;
  onPress: () => void;
  emphasis?: boolean;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.control, emphasis && styles.controlEmphasis]}>
      <Text style={[styles.controlText, emphasis && styles.controlTextEmphasis]}>{symbol}</Text>
    </Pressable>
  );
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return '0:00';
  }
  const rounded = Math.floor(seconds);
  return `${Math.floor(rounded / 60)}:${String(rounded % 60).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  player: {
    backgroundColor: colors.primary900,
    borderColor: colors.accent500,
    borderRadius: radius.md,
    borderWidth: 1,
    bottom: 78,
    left: spacing.sm,
    overflow: 'hidden',
    position: 'absolute',
    right: spacing.sm,
    ...shadow.card,
  },
  progressTrack: {
    backgroundColor: colors.primary700,
    height: 3,
  },
  progressValue: {
    backgroundColor: colors.accent500,
    height: 3,
  },
  playerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.xs,
    minHeight: 66,
    paddingHorizontal: spacing.sm,
  },
  playerText: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: spacing.xs,
  },
  title: {
    color: colors.onPrimary,
    fontSize: typography.small,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.primary100,
    fontSize: typography.caption,
    marginTop: 2,
  },
  control: {
    alignItems: 'center',
    height: 40,
    justifyContent: 'center',
    minWidth: 36,
  },
  controlEmphasis: {
    backgroundColor: colors.accent500,
    borderRadius: radius.full,
    width: 40,
  },
  controlText: {
    color: colors.onPrimary,
    fontSize: typography.small,
    fontWeight: '900',
  },
  controlTextEmphasis: {
    color: colors.primary900,
    fontSize: typography.body,
  },
});
