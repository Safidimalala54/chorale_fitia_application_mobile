import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import GradientBackdrop from '@/components/GradientBackdrop';
import GlassCard from '@/components/GlassCard';
import ActionButton from '@/components/ActionButton';
import { useAuth } from '@/context/AuthContext';
import { fonts, palette } from '@/theme/theme';

const LoginScreen = () => {
  const { signIn, continueAsMember, isAuthenticating } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Information', 'Email et mot de passe sont obligatoires.');
      return;
    }

    try {
      await signIn(email.trim(), password);
    } catch {
      Alert.alert('Connexion impossible', 'Verifie tes identifiants et la connexion au serveur.');
    }
  };

  return (
    <GradientBackdrop>
      <KeyboardAvoidingView
        style={styles.wrapper}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <Text style={styles.kicker}>Chorale</Text>
          <Text style={styles.title}>Espace liturgique mobile</Text>
          <Text style={styles.subtitle}>Admin et membres connectes sur le meme repertoire de chants.</Text>
        </View>

        <GlassCard elevated>
          <Text style={styles.formTitle}>Connexion</Text>
          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor="rgba(243, 235, 217, 0.55)"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
          <TextInput
            style={styles.input}
            placeholder="Mot de passe"
            placeholderTextColor="rgba(243, 235, 217, 0.55)"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
          <ActionButton
            label={isAuthenticating ? 'Connexion...' : 'Se connecter'}
            onPress={handleLogin}
            disabled={isAuthenticating}
            icon="log-in-outline"
          />
          <View style={styles.guestAccess}>
            <ActionButton
              label="Acces membre"
              onPress={continueAsMember}
              variant="secondary"
              icon="people-outline"
            />
          </View>
        </GlassCard>
      </KeyboardAvoidingView>
    </GradientBackdrop>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    gap: 18,
  },
  header: {
    marginBottom: 8,
  },
  kicker: {
    color: palette.sand,
    fontFamily: fonts.bodyBold,
    letterSpacing: 2,
    textTransform: 'uppercase',
    fontSize: 12,
    marginBottom: 6,
  },
  title: {
    color: palette.white,
    fontFamily: fonts.title,
    fontSize: 36,
    lineHeight: 41,
  },
  subtitle: {
    marginTop: 8,
    color: 'rgba(243, 235, 217, 0.86)',
    fontFamily: fonts.body,
    fontSize: 14,
  },
  formTitle: {
    color: palette.sand,
    fontFamily: fonts.bodyBold,
    fontSize: 18,
    marginBottom: 12,
  },
  input: {
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(243, 235, 217, 0.26)',
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 12,
    color: palette.sand,
    fontFamily: fonts.body,
    backgroundColor: 'rgba(233, 237, 201, 0.2)',
  },
  guestAccess: {
    marginTop: 10,
  },
});

export default LoginScreen;
