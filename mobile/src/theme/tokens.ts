import { Platform } from 'react-native';

export const colors = {
  primary900: '#081D3D',
  primary700: '#123D70',
  primary100: '#C9D8E8',
  primary50: '#EDF3F8',
  accent700: '#087A75',
  accent600: '#0B9189',
  accent500: '#25C6B7',
  accent400: '#55D8CA',
  accent300: '#83E6DC',
  accent100: '#DDF8F4',
  background: '#F4F7FA',
  surface: '#FFFFFF',
  border: '#DCE5ED',
  text: '#132238',
  textMuted: '#607186',
  onPrimary: '#FFFFFF',
  warning: '#FFC346',
  error: '#C94040',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  sm: 8,
  md: 14,
  lg: 22,
  full: 999,
} as const;

export const typography = {
  caption: 11,
  small: 14,
  body: 16,
  title: 21,
  display: 34,
} as const;

export const shadow = {
  card: Platform.select({
    android: { elevation: 2 },
    web: {
      boxShadow: '0 6px 14px rgba(8, 29, 61, 0.08)',
    },
    default: {
      shadowColor: '#081D3D',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.08,
      shadowRadius: 14,
    },
  }),
} as const;
