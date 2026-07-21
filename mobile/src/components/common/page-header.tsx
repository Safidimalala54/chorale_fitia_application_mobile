import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '@/theme/tokens';

type PageHeaderProps = {
  title: string;
  subtitle: string;
  darkText?: boolean;
};

export function PageHeader({ title, subtitle, darkText = false }: PageHeaderProps) {
  return (
    <View>
      <Text accessibilityRole="header" style={[styles.title, darkText && styles.titleDark]}>
        {title}
      </Text>
      <Text style={[styles.subtitle, darkText && styles.subtitleDark]}>{subtitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.onPrimary,
    fontSize: typography.display,
    fontWeight: '900',
    letterSpacing: -0.7,
  },
  titleDark: {
    color: colors.primary900,
  },
  subtitle: {
    color: colors.primary100,
    fontSize: typography.body,
    lineHeight: 23,
    marginTop: spacing.xs,
    maxWidth: 560,
  },
  subtitleDark: {
    color: colors.textMuted,
  },
});

