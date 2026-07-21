import { Stack } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useAuth } from '@/providers/auth-provider';
import { colors } from '@/theme/tokens';

export default function AdminLayout() {
  const auth = useAuth();
  if (auth.isLoading) return <View style={styles.loading}><ActivityIndicator color={colors.accent600} size="large" /></View>;

  return (
    <Stack screenOptions={{ contentStyle: { backgroundColor: colors.background }, headerStyle: { backgroundColor: colors.primary900 }, headerTintColor: colors.onPrimary, headerTitleStyle: { fontWeight: '800' } }}>
      <Stack.Protected guard={!auth.isAuthenticated}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={auth.isAuthenticated}>
        <Stack.Screen name="index" options={{ title: 'Administration' }} />
        <Stack.Screen name="songs/index" options={{ title: 'Chants' }} />
        <Stack.Screen name="songs/new" options={{ title: 'Nouveau chant' }} />
        <Stack.Screen name="songs/[id]" options={{ title: 'Modifier le chant' }} />
        <Stack.Screen name="categories" options={{ title: 'Catégories' }} />
        <Stack.Screen name="events/index" options={{ title: 'Événements' }} />
        <Stack.Screen name="events/new" options={{ title: 'Nouvel événement' }} />
        <Stack.Screen name="events/[id]" options={{ title: 'Modifier l’événement' }} />
        <Stack.Screen name="preview" options={{ title: 'Aperçu du fichier' }} />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({ loading: { alignItems: 'center', backgroundColor: colors.background, flex: 1, justifyContent: 'center' } });
