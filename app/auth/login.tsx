import { Link, router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { NezaPalette } from '@/constants/theme';
import { getErrorMessage, loginUser } from '@/services/explora-neza-api';

export default function UserLoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (isSubmitting) {
      return;
    }

    let hasError = false;

    if (!email.trim()) {
      setEmailError('Escribe tu email.');
      hasError = true;
    } else {
      setEmailError('');
    }

    if (!password.trim()) {
      setPasswordError('Escribe tu password.');
      hasError = true;
    } else {
      setPasswordError('');
    }

    if (hasError) {
      return;
    }

    setErrorMessage('');
    setIsSubmitting(true);

    try {
      await loginUser(email.trim(), password);
      router.replace('/');
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoid}>
        <ImageBackground
          source={require('@/assets/img/fondos/fondo.png')}
          resizeMode="cover"
          style={styles.background}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={styles.container}>
              <View>
                <ThemedText style={styles.eyebrow}>Bienvenido</ThemedText>
                <ThemedText style={styles.title}>Inicia sesion</ThemedText>
                <ThemedText style={styles.subtitle}>
                  Accede a tu cuenta para continuar explorando ExploraNeza.
                </ThemedText>
              </View>

              <View style={styles.altAccessCard}>
                <ThemedText style={styles.altAccessEyebrow}>Acceso para comercios</ThemedText>
                <ThemedText style={styles.altAccessCopy}>
                  Si administras un negocio, este no es tu acceso. Entra desde el portal de comercios.
                </ThemedText>
                <Link href="/auth/comercios/login" style={styles.altAccessLink}>
                  Ir a login de comercios
                </Link>
              </View>

              {errorMessage ? (
                <View style={styles.errorBanner}>
                  <ThemedText style={styles.errorText}>{errorMessage}</ThemedText>
                </View>
              ) : null}

              <View style={styles.form}>
                <View>
                  <ThemedText style={styles.label}>Email</ThemedText>
                  <TextInput
                    autoCapitalize="none"
                    keyboardType="email-address"
                    onChangeText={(value) => {
                      setEmail(value);
                      if (emailError) {
                        setEmailError('');
                      }
                    }}
                    placeholder="tu@email.com"
                    placeholderTextColor="#9A8E92"
                    style={[styles.input, emailError ? styles.inputError : null]}
                    value={email}
                  />
                  {emailError ? <ThemedText style={styles.fieldError}>{emailError}</ThemedText> : null}
                </View>

                <View>
                  <ThemedText style={styles.label}>Password</ThemedText>
                  <TextInput
                    autoCapitalize="none"
                    onChangeText={(value) => {
                      setPassword(value);
                      if (passwordError) {
                        setPasswordError('');
                      }
                    }}
                    placeholder="********"
                    placeholderTextColor="#9A8E92"
                    secureTextEntry
                    style={[styles.input, passwordError ? styles.inputError : null]}
                    value={password}
                  />
                  {passwordError ? <ThemedText style={styles.fieldError}>{passwordError}</ThemedText> : null}
                </View>

                <Pressable disabled={isSubmitting} onPress={handleSubmit} style={styles.submitButton}>
                  {isSubmitting ? (
                    <ActivityIndicator color={NezaPalette.white} size="small" />
                  ) : (
                    <ThemedText style={styles.submitButtonText}>Entrar</ThemedText>
                  )}
                </Pressable>
              </View>

              <ThemedText style={styles.footerText}>
                Aun no tienes cuenta?{' '}
                <Link href="/auth/registro" style={styles.footerLink}>
                  Registrate
                </Link>
              </ThemedText>
            </View>
          </ScrollView>
        </ImageBackground>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: NezaPalette.surfaceSoft,
  },
  background: {
    flex: 1,
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  container: {
    gap: 22,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.9)',
    padding: 22,
  },
  eyebrow: {
    color: NezaPalette.gold,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.4,
  },
  title: {
    marginTop: 10,
    color: NezaPalette.text,
    fontSize: 38,
    lineHeight: 40,
    fontWeight: '900',
  },
  subtitle: {
    marginTop: 12,
    color: '#6F6166',
    fontSize: 15,
    lineHeight: 28,
  },
  altAccessCard: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E4D4B8',
    backgroundColor: '#FBF4E8',
    padding: 16,
  },
  altAccessEyebrow: {
    color: NezaPalette.gold,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  altAccessCopy: {
    marginTop: 8,
    color: '#5D4D42',
    fontSize: 14,
    lineHeight: 24,
  },
  altAccessLink: {
    alignSelf: 'flex-start',
    marginTop: 12,
    overflow: 'hidden',
    borderRadius: 999,
    backgroundColor: NezaPalette.secondary,
    color: NezaPalette.white,
    fontSize: 13,
    fontWeight: '800',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  errorBanner: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F2C6D1',
    backgroundColor: '#FFF6F8',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  errorText: {
    color: '#A3264C',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  form: {
    gap: 16,
  },
  label: {
    marginBottom: 8,
    color: '#4B3940',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  input: {
    height: 56,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E7DCCF',
    backgroundColor: '#FBF5EB',
    paddingHorizontal: 16,
    color: '#24181D',
    fontSize: 15,
  },
  inputError: {
    borderColor: '#C83D68',
    backgroundColor: '#FFF7F9',
  },
  fieldError: {
    marginTop: 8,
    color: '#B42349',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  submitButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    minHeight: 54,
    marginTop: 4,
  },
  submitButtonText: {
    color: NezaPalette.white,
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '800',
  },
  footerText: {
    color: '#6F6166',
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
  },
  footerLink: {
    color: NezaPalette.primary,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '800',
  },
});
