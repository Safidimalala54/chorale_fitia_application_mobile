import React from 'react';
import { StyleSheet, View } from 'react-native';
import { palette } from '@/theme/theme';

const GlassCard = ({ children, elevated = false }: { children: React.ReactNode; elevated?: boolean }) => {
  return <View style={[styles.card, elevated && styles.elevated]}>{children}</View>;
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'rgba(95, 111, 82, 0.78)',
    borderColor: 'rgba(254, 250, 224, 0.3)',
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
  },
  elevated: {
    shadowColor: palette.ink,
    shadowOpacity: 0.28,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 10 },
    elevation: 5,
  },
});

export default GlassCard;
