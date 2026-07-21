import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/theme/tokens';

type EmptyStateProps = {
  symbol: string;
  title: string;
  description: string;
};

export function EmptyState({ symbol, title, description }: EmptyStateProps) {
  return (
    <View accessibilityRole="summary" style={styles.container}>
      <View style={styles.iconBox} accessibilityElementsHidden>
        <Text style={styles.symbol}>{symbol}</Text>
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderStyle: 'dashed',
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xxl,
  },
  iconBox: {
    alignItems: 'center',
    backgroundColor: colors.primary50,
    borderRadius: radius.full,
    height: 64,
    justifyContent: 'center',
    width: 64,
  },
  symbol: {
    color: colors.primary700,
    fontSize: 31,
    fontWeight: '800',
  },
  title: {
    color: colors.primary900,
    fontSize: typography.title,
    fontWeight: '800',
    marginTop: spacing.md,
    textAlign: 'center',
  },
  description: {
    color: colors.textMuted,
    fontSize: typography.body,
    lineHeight: 23,
    marginTop: spacing.sm,
    maxWidth: 460,
    textAlign: 'center',
  },
});

