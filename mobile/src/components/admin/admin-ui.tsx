import { Link, type Href } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, type TextInputProps, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, radius, shadow, spacing, typography } from '@/theme/tokens';

export function AdminScreen({ title, subtitle, children }: PropsWithChildren<{ title: string; subtitle?: string }>) {
  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <Text accessibilityRole="header" style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
          <Link href="/admin" asChild><Pressable style={styles.home}><Text style={styles.homeText}>Tableau de bord</Text></Pressable></Link>
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function AdminCard({ children }: PropsWithChildren) { return <View style={styles.card}>{children}</View>; }

export function FormField({ label, error, multiline, ...props }: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...props}
        accessibilityLabel={props.accessibilityLabel ?? label}
        multiline={multiline}
        placeholderTextColor={colors.textMuted}
        style={[styles.input, multiline && styles.multiline, error && styles.inputError]}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export function ToggleField({ label, value, onValueChange }: { label: string; value: boolean; onValueChange: (value: boolean) => void }) {
  return <View style={styles.toggle}><Text style={styles.toggleLabel}>{label}</Text><Switch accessibilityLabel={label} accessibilityRole="switch" accessibilityState={{ checked: value }} value={value} onValueChange={onValueChange} trackColor={{ true: colors.accent500 }} /></View>;
}

export function PrimaryButton({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={[styles.primaryButton, disabled && styles.disabled]}><Text style={styles.primaryText}>{label}</Text></Pressable>;
}

export function DangerButton({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={[styles.dangerButton, disabled && styles.disabled]}><Text style={styles.dangerText}>{label}</Text></Pressable>;
}

export function LinkButton({ label, href }: { label: string; href: Href | string }) {
  return <Link href={href as Href} asChild><Pressable accessibilityRole="button" style={styles.linkButton}><Text style={styles.linkText}>{label}</Text></Pressable></Link>;
}

export function Feedback({ error, success }: { error?: string | null; success?: string | null }) {
  if (!error && !success) return null;
  return <Text accessibilityRole="alert" style={[styles.feedback, error ? styles.feedbackError : styles.feedbackSuccess]}>{error ?? success}</Text>;
}

export const adminStyles = StyleSheet.create({
  row: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  cardTitle: { color: colors.primary900, fontSize: typography.title, fontWeight: '900' },
  cardText: { color: colors.textMuted, fontSize: typography.small, lineHeight: 21 },
  sectionTitle: { color: colors.primary900, fontSize: typography.title, fontWeight: '900', marginBottom: spacing.md, marginTop: spacing.lg },
  grow: { flex: 1 },
});

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.background, flex: 1 },
  scroll: { alignSelf: 'center', maxWidth: 960, padding: spacing.lg, paddingBottom: spacing.xxl, width: '100%' },
  headerRow: { alignItems: 'flex-start', flexDirection: 'row', gap: spacing.md, justifyContent: 'space-between', marginBottom: spacing.lg },
  headerText: { flex: 1 },
  title: { color: colors.primary900, fontSize: typography.display, fontWeight: '900' },
  subtitle: { color: colors.textMuted, fontSize: typography.body, marginTop: spacing.xs },
  home: { borderColor: colors.border, borderRadius: radius.full, borderWidth: 1, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  homeText: { color: colors.primary700, fontSize: typography.small, fontWeight: '800' },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg, borderWidth: 1, marginBottom: spacing.md, padding: spacing.lg, ...shadow.card },
  field: { marginBottom: spacing.md },
  label: { color: colors.primary900, fontSize: typography.small, fontWeight: '800', marginBottom: spacing.xs },
  input: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md, borderWidth: 1, color: colors.text, fontSize: typography.body, minHeight: 50, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  multiline: { minHeight: 112, textAlignVertical: 'top' },
  inputError: { borderColor: colors.error },
  error: { color: colors.error, fontSize: typography.caption, marginTop: spacing.xs },
  toggle: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', minHeight: 50, marginBottom: spacing.sm },
  toggleLabel: { color: colors.text, flex: 1, fontSize: typography.body, fontWeight: '700' },
  primaryButton: { alignItems: 'center', backgroundColor: colors.primary700, borderRadius: radius.md, minHeight: 50, justifyContent: 'center', paddingHorizontal: spacing.lg },
  primaryText: { color: colors.onPrimary, fontSize: typography.body, fontWeight: '900' },
  dangerButton: { alignItems: 'center', borderColor: colors.error, borderRadius: radius.md, borderWidth: 1, minHeight: 46, justifyContent: 'center', paddingHorizontal: spacing.md },
  dangerText: { color: colors.error, fontSize: typography.small, fontWeight: '900' },
  disabled: { opacity: 0.55 },
  linkButton: { alignItems: 'center', backgroundColor: colors.accent100, borderRadius: radius.md, minHeight: 46, justifyContent: 'center', paddingHorizontal: spacing.md },
  linkText: { color: colors.accent700, fontSize: typography.small, fontWeight: '900' },
  feedback: { borderRadius: radius.sm, fontSize: typography.small, marginBottom: spacing.md, padding: spacing.md },
  feedbackError: { backgroundColor: '#FCEAEA', color: colors.error },
  feedbackSuccess: { backgroundColor: colors.accent100, color: colors.accent700 },
});
