import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useConnectivityStore } from '@/stores/connectivity-store';
import { useSyncStore } from '@/stores/sync-store';
import { colors, radius, spacing, typography } from '@/theme/tokens';

type SyncStatusBarProps = {
  variant?: 'dark' | 'light';
};

export function SyncStatusBar({ variant = 'light' }: SyncStatusBarProps) {
  const networkStatus = useConnectivityStore((state) => state.status);
  const phase = useSyncStore((state) => state.phase);
  const completedPages = useSyncStore((state) => state.completedPages);
  const lastSuccessfulSyncAt = useSyncStore((state) => state.lastSuccessfulSyncAt);
  const error = useSyncStore((state) => state.error);
  const requestSync = useSyncStore((state) => state.requestSync);
  const requestCancel = useSyncStore((state) => state.requestCancel);
  const dark = variant === 'dark';
  const isSyncing = phase === 'syncing';
  const disabled = networkStatus !== 'online' && !isSyncing;

  const title = isSyncing
    ? `Synchronisation${completedPages ? ` · page ${completedPages}` : '…'}`
    : networkStatus === 'offline'
      ? 'Mode hors connexion · données locales'
      : lastSuccessfulSyncAt
        ? `Synchronisé ${formatRelativeTime(lastSuccessfulSyncAt)}`
        : 'Première synchronisation en attente';

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.container, dark && styles.containerDark, phase === 'error' && styles.containerError]}>
      <View style={styles.textBox}>
        <Text style={[styles.title, dark && styles.titleDark]}>{title}</Text>
        {phase === 'error' && error ? (
          <Text numberOfLines={2} style={[styles.error, dark && styles.errorDark]}>
            {error} Les données enregistrées restent accessibles.
          </Text>
        ) : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isSyncing ? 'Annuler la synchronisation' : 'Synchroniser maintenant'}
        disabled={disabled}
        onPress={isSyncing ? requestCancel : requestSync}
        style={({ pressed }) => [
          styles.button,
          dark && styles.buttonDark,
          disabled && styles.buttonDisabled,
          pressed && !disabled && styles.buttonPressed,
        ]}>
        <Text style={[styles.buttonText, dark && styles.buttonTextDark]}>
          {isSyncing ? 'Annuler' : 'Actualiser'}
        </Text>
      </Pressable>
    </View>
  );
}

function formatRelativeTime(value: string) {
  const elapsedMs = Date.now() - new Date(value).getTime();
  const elapsedMinutes = Math.max(0, Math.floor(elapsedMs / 60_000));
  if (elapsedMinutes < 1) {
    return "à l'instant";
  }
  if (elapsedMinutes < 60) {
    return `il y a ${elapsedMinutes} min`;
  }
  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) {
    return `il y a ${elapsedHours} h`;
  }
  return `le ${new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(new Date(value))}`;
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
    padding: spacing.md,
  },
  containerDark: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  containerError: {
    borderColor: colors.warning,
  },
  textBox: {
    flex: 1,
  },
  title: {
    color: colors.primary900,
    fontSize: typography.small,
    fontWeight: '800',
  },
  titleDark: {
    color: colors.onPrimary,
  },
  error: {
    color: colors.error,
    fontSize: typography.caption,
    lineHeight: 16,
    marginTop: spacing.xs,
  },
  errorDark: {
    color: colors.warning,
  },
  button: {
    backgroundColor: colors.primary50,
    borderRadius: radius.full,
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  buttonDark: {
    backgroundColor: colors.accent500,
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  buttonPressed: {
    opacity: 0.75,
  },
  buttonText: {
    color: colors.primary700,
    fontSize: typography.small,
    fontWeight: '900',
  },
  buttonTextDark: {
    color: colors.primary900,
  },
});
