import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fonts, palette } from '@/theme/theme';

interface ActionButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
}

const ActionButton = ({ label, onPress, variant = 'primary', disabled = false, icon }: ActionButtonProps) => {
  const lightText = variant === 'secondary' || variant === 'danger';
  const iconColor = lightText ? palette.cream : palette.ink;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        variant === 'secondary' && styles.secondary,
        variant === 'danger' && styles.danger,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}
      disabled={disabled}
      onPress={onPress}
    >
      <View style={styles.content}>
        {icon ? <Ionicons name={icon} size={14} color={iconColor} /> : null}
        <Text style={[styles.text, lightText && styles.textLight]}>{label}</Text>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    backgroundColor: palette.mint,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  secondary: {
    backgroundColor: palette.abyss,
    borderColor: 'rgba(47, 58, 31, 0.2)',
    borderWidth: 1,
  },
  danger: {
    backgroundColor: palette.night,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  text: {
    color: palette.ink,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
  },
  textLight: {
    color: palette.cream,
  },
});

export default ActionButton;
