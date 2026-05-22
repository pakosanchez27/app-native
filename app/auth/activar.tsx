import { Link, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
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
import { API_URL } from '@/constants/config';
import { NezaPalette } from '@/constants/theme';

const USER_ACTIVATION_API_URL = `${API_URL}/auth/usuarios/activar`;
const USER_RESEND_ACTIVATION_API_URL = `${API_URL}/auth/usuarios/activar/reenviar`;
const DIGIT_COUNT = 6;

function normalizeDigits(value: string) {
  return value.replace(/\D/g, '').slice(0, DIGIT_COUNT);
}

function getApiErrorMessage(data: any, fallback: string) {
  const fieldError = Object.values(data?.errors ?? {})
    .flat()
    .find(Boolean);

  return (typeof fieldError === 'string' && fieldError) || data?.message || fallback;
}

export default function ActivateAccountScreen() {
  const params = useLocalSearchParams<{ email?: string; message?: string }>();
  const [email, setEmail] = useState(typeof params.email === 'string' ? params.email : '');
  const [digits, setDigits] = useState<string[]>(() => Array(DIGIT_COUNT).fill(''));
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState(
    typeof params.message === 'string' ? params.message : ''
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const inputRefs = useRef<(TextInput | null)[]>([]);

  useEffect(() => {
    if (typeof params.email === 'string') {
      setEmail(params.email);
    }
  }, [params.email]);

  const code = useMemo(() => digits.join(''), [digits]);
  const isSuccess = status === 'success';
  const isError = status === 'error';

  const focusInput = (index: number) => {
    inputRefs.current[index]?.focus();
  };

  const handleDigitChange = (index: number, value: string) => {
    const sanitized = normalizeDigits(value);

    if (!sanitized) {
      setDigits((current) => {
        const next = [...current];
        next[index] = '';
        return next;
      });
      return;
    }

    setDigits((current) => {
      const next = [...current];

      if (sanitized.length === 1) {
        next[index] = sanitized;
        return next;
      }

      sanitized.split('').forEach((digit, offset) => {
        const targetIndex = index + offset;

        if (targetIndex < DIGIT_COUNT) {
          next[targetIndex] = digit;
        }
      });

      return next;
    });

    const nextIndex = Math.min(index + sanitized.length, DIGIT_COUNT - 1);
    setTimeout(() => focusInput(nextIndex), 0);
  };

  const handleKeyPress = (index: number, key: string) => {
    if (key === 'Backspace' && !digits[index] && index > 0) {
      focusInput(index - 1);
    }
  };

  const handleSubmit = async () => {
    setMessage('');
    setStatus('idle');

    if (!email.trim()) {
      setStatus('error');
      setMessage('Escribe el correo con el que te registraste.');
      return;
    }

    if (code.length !== DIGIT_COUNT) {
      setStatus('error');
      setMessage('Escribe el codigo completo de 6 digitos.');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(USER_ACTIVATION_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
          code,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setStatus('error');
        setMessage(getApiErrorMessage(result, 'No fue posible activar la cuenta.'));
        return;
      }

      setStatus('success');
      setMessage(result?.message || 'Tu cuenta fue activada correctamente. Ya puedes iniciar sesion.');

      setTimeout(() => {
        router.replace('/auth/login');
      }, 2200);
    } catch {
      setStatus('error');
      setMessage('No fue posible conectar con el servidor.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendCode = async () => {
    setMessage('');
    setStatus('idle');

    if (!email.trim()) {
      setStatus('error');
      setMessage('Escribe primero el correo con el que te registraste.');
      return;
    }

    setIsResending(true);

    try {
      const response = await fetch(USER_RESEND_ACTIVATION_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setStatus('error');
        setMessage(getApiErrorMessage(result, 'No fue posible reenviar el codigo.'));
        return;
      }

      setDigits(Array(DIGIT_COUNT).fill(''));
      setStatus('success');
      setMessage(result?.message || 'Te enviamos un nuevo codigo de activacion.');
      setTimeout(() => focusInput(0), 0);
    } catch {
      setStatus('error');
      setMessage('No fue posible conectar con el servidor.');
    } finally {
      setIsResending(false);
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
                <ThemedText style={styles.eyebrow}>Activacion</ThemedText>
                <ThemedText style={styles.title}>Ingresa el codigo</ThemedText>
                <ThemedText style={styles.subtitle}>
                  Te enviamos un codigo de 6 digitos a tu correo para activar tu cuenta.
                </ThemedText>
              </View>

              <View style={styles.form}>
                <View>
                  <ThemedText style={styles.label}>Email</ThemedText>
                  <TextInput
                    autoCapitalize="none"
                    keyboardType="email-address"
                    onChangeText={setEmail}
                    placeholder="tu@email.com"
                    placeholderTextColor="#9A8E92"
                    style={styles.input}
                    value={email}
                  />
                </View>

                <View>
                  <ThemedText style={styles.label}>Codigo de verificacion</ThemedText>
                  <View style={styles.digitRow}>
                    {digits.map((digit, index) => (
                      <TextInput
                        key={index}
                        ref={(element) => {
                          inputRefs.current[index] = element;
                        }}
                        autoComplete="one-time-code"
                        inputMode="numeric"
                        keyboardType="number-pad"
                        maxLength={DIGIT_COUNT}
                        onChangeText={(value) => handleDigitChange(index, value)}
                        onKeyPress={({ nativeEvent }) => handleKeyPress(index, nativeEvent.key)}
                        placeholderTextColor="#9A8E92"
                        style={styles.digitInput}
                        textAlign="center"
                        value={digit}
                      />
                    ))}
                  </View>
                  <ThemedText style={styles.helperText}>
                    Puedes escribirlo o pegar los 6 digitos completos.
                  </ThemedText>
                </View>

                {message ? (
                  <View
                    style={[
                      styles.messageCard,
                      isSuccess
                        ? styles.messageCardSuccess
                        : isError
                          ? styles.messageCardError
                          : styles.messageCardNeutral,
                    ]}>
                    <ThemedText
                      style={[
                        styles.messageText,
                        isSuccess
                          ? styles.messageTextSuccess
                          : isError
                            ? styles.messageTextError
                            : styles.messageTextNeutral,
                      ]}>
                      {message}
                    </ThemedText>
                  </View>
                ) : null}

                <Pressable disabled={isSubmitting} onPress={handleSubmit} style={styles.submitButton}>
                  {isSubmitting ? (
                    <ActivityIndicator color={NezaPalette.white} size="small" />
                  ) : (
                    <ThemedText style={styles.submitButtonText}>Activar cuenta</ThemedText>
                  )}
                </Pressable>
              </View>

              <View style={styles.footerRow}>
                <Pressable disabled={isResending} onPress={handleResendCode}>
                  <ThemedText style={styles.resendText}>
                    {isResending ? 'Reenviando codigo...' : 'Reenviar codigo'}
                  </ThemedText>
                </Pressable>
                <ThemedText style={styles.footerSeparator}>o</ThemedText>
                <Link href="/auth/login" style={styles.footerLink}>
                  Ir al login
                </Link>
              </View>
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
  keyboardAvoid: {
    flex: 1,
  },
  background: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  container: {
    gap: 24,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.92)',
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
  form: {
    gap: 18,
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
  digitRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  digitInput: {
    width: 48,
    height: 56,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E7DCCF',
    backgroundColor: '#FBF5EB',
    color: '#24181D',
    fontSize: 24,
    fontWeight: '900',
  },
  helperText: {
    marginTop: 10,
    marginLeft: 2,
    color: '#7B6F74',
    fontSize: 12,
    lineHeight: 18,
  },
  messageCard: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  messageCardSuccess: {
    borderColor: '#BBE5C8',
    backgroundColor: '#EEF9F0',
  },
  messageCardError: {
    borderColor: '#F2C6D1',
    backgroundColor: '#FFF6F8',
  },
  messageCardNeutral: {
    borderColor: '#E4D4B8',
    backgroundColor: '#FBF5EB',
  },
  messageText: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '600',
  },
  messageTextSuccess: {
    color: '#256C41',
  },
  messageTextError: {
    color: '#A3264C',
  },
  messageTextNeutral: {
    color: NezaPalette.secondary,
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
  footerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
  },
  resendText: {
    color: '#7A2144',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '800',
  },
  footerSeparator: {
    color: '#6F6166',
    fontSize: 14,
    lineHeight: 20,
  },
  footerLink: {
    color: '#7A2144',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '800',
  },
});
