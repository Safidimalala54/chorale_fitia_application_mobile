import { Stack } from 'expo-router';

import { colors } from '@/theme/tokens';

export default function CalendarStackLayout() {
  return (
    <Stack
      screenOptions={{
        contentStyle: { backgroundColor: colors.background },
        headerShown: false,
      }}
    />
  );
}
