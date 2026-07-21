import { StyleSheet, Text, View } from 'react-native';

import type { NetworkStatus } from '@/stores/connectivity-store';
import { colors, radius, spacing, typography } from '@/theme/tokens';

const labels: Record<NetworkStatus, string> = {
  offline: 'Hors connexion',
  online: 'En ligne',
  unknown: 'Réseau…',
};

type StatusPillProps = {
  status: NetworkStatus;
};

export function StatusPill({ status }: StatusPillProps) {
  return (
    <View
      accessibilityLabel={`État du réseau : ${labels[status]}`}
      style={[styles.container, status === 'offline' && styles.offline]}>
      <View style={[styles.dot, status === 'offline' && styles.dotOffline]} />
      <Text style={styles.label}>{labels[status]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: radius.full,
    flexDirection: 'row',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  offline: {
    backgroundColor: 'rgba(255, 195, 70, 0.17)',
  },
  dot: {
    backgroundColor: colors.accent400,
    borderRadius: radius.full,
    height: 7,
    width: 7,
  },
  dotOffline: {
    backgroundColor: colors.warning,
  },
  label: {
    color: colors.onPrimary,
    fontSize: typography.caption,
    fontWeight: '800',
  },
});

