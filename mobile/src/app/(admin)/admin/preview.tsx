import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PdfViewer } from '@/components/pdf/pdf-viewer';
import { colors, spacing, typography } from '@/theme/tokens';

export default function AdminPreviewScreen() {
  const { uri, name } = useLocalSearchParams<{ uri: string; name?: string }>();
  const [error, setError] = useState<string | null>(null);
  const noop = useCallback(() => {}, []);
  return <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.safe}><View style={styles.info}><Text numberOfLines={1} style={styles.name}>{name ?? 'Aperçu PDF'}</Text>{error ? <Text style={styles.error}>{error}</Text> : null}</View><View style={styles.viewer}>{uri ? <PdfViewer uri={uri} page={1} onLoadComplete={noop} onPageChanged={noop} onError={setError} /> : <Text style={styles.error}>Fichier indisponible.</Text>}</View></SafeAreaView>;
}
const styles = StyleSheet.create({ safe: { backgroundColor: colors.background, flex: 1 }, info: { backgroundColor: colors.surface, borderBottomColor: colors.border, borderBottomWidth: 1, padding: spacing.md }, name: { color: colors.primary900, fontSize: typography.body, fontWeight: '900' }, error: { color: colors.error, fontSize: typography.small, marginTop: spacing.xs }, viewer: { flex: 1 } });
