import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Feedback, FormField, PrimaryButton, ToggleField } from '@/components/admin/admin-ui';
import { useAuth } from '@/providers/auth-provider';
import { colors, radius, shadow, spacing, typography } from '@/theme/tokens';
import { loginSchema, type LoginFormValues } from '@/validation/admin-schemas';

export default function AdminLoginScreen() {
  const { login } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<LoginFormValues>({
    defaultValues: { email: '', password: '', rememberMe: true },
    resolver: zodResolver(loginSchema),
  });

  async function submit(values: LoginFormValues) {
    setError(null);
    try { await login(values.email, values.password, values.rememberMe); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Connexion impossible.'); }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.center}>
        <View style={styles.panel}>
          <View style={styles.badge}><Text style={styles.badgeText}>FITIA</Text></View>
          <Text accessibilityRole="header" style={styles.title}>Espace administrateur</Text>
          <Text style={styles.subtitle}>Gérez le répertoire et l’agenda de la chorale en toute sécurité.</Text>
          <Feedback error={error} />
          <Controller
            control={control}
            name="email"
            render={({ field, fieldState }) => (
              <FormField
                autoCapitalize="none"
                autoComplete="email"
                error={fieldState.error?.message}
                keyboardType="email-address"
                label="Adresse e-mail"
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                value={field.value}
              />
            )}
          />
          <Controller
            control={control}
            name="password"
            render={({ field, fieldState }) => (
              <FormField
                autoCapitalize="none"
                autoComplete="current-password"
                error={fieldState.error?.message}
                label="Mot de passe"
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                secureTextEntry={!passwordVisible}
                value={field.value}
              />
            )}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: passwordVisible }}
            onPress={() => setPasswordVisible((visible) => !visible)}
            style={styles.passwordToggle}>
            <Text style={styles.passwordToggleText}>
              {passwordVisible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            </Text>
          </Pressable>
          <Controller
            control={control}
            name="rememberMe"
            render={({ field }) => (
              <ToggleField
                label="Se souvenir de moi sur cet appareil"
                onValueChange={field.onChange}
                value={field.value}
              />
            )}
          />
          <PrimaryButton
            disabled={isSubmitting}
            label={isSubmitting ? 'Connexion…' : 'Se connecter'}
            onPress={() => void handleSubmit(submit)()}
          />
          <Text style={styles.note}>Le mot de passe n’est jamais conservé sur l’appareil.</Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.primary900, flex: 1 },
  center: { alignItems: 'center', flex: 1, justifyContent: 'center', padding: spacing.lg },
  panel: { backgroundColor: colors.surface, borderRadius: radius.lg, maxWidth: 480, padding: spacing.xl, width: '100%', ...shadow.card },
  badge: { alignItems: 'center', alignSelf: 'flex-start', backgroundColor: colors.accent100, borderRadius: radius.full, marginBottom: spacing.lg, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  badgeText: { color: colors.accent700, fontSize: typography.small, fontWeight: '900', letterSpacing: 1.5 },
  title: { color: colors.primary900, fontSize: typography.display, fontWeight: '900' },
  subtitle: { color: colors.textMuted, fontSize: typography.body, lineHeight: 23, marginBottom: spacing.lg, marginTop: spacing.xs },
  passwordToggle: { alignSelf: 'flex-end', marginBottom: spacing.md, marginTop: -spacing.sm, minHeight: 44, justifyContent: 'center' },
  passwordToggleText: { color: colors.primary700, fontSize: typography.small, fontWeight: '800' },
  note: { color: colors.textMuted, fontSize: typography.caption, marginTop: spacing.md, textAlign: 'center' },
});
