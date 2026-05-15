import { Link, router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ImageBackground,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { NezaPalette } from '@/constants/theme';
import { getErrorMessage, registerUser } from '@/services/explora-neza-api';

type FieldErrors = Partial<Record<'nombre_p' | 'app_p' | 'telefono' | 'email' | 'password' | 'confirmPassword', string>>;

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function UserRegisterScreen() {
  const [nombre, setNombre] = useState('');
  const [apellidoPaterno, setApellidoPaterno] = useState('');
  const [apellidoMaterno, setApellidoMaterno] = useState('');
  const [telefono, setTelefono] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [apiError, setApiError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clearError = (field: keyof FieldErrors) => {
    if (!errors[field]) {
      return;
    }

    setErrors((current) => ({
      ...current,
      [field]: '',
    }));
  };

  const validate = () => {
    const nextErrors: FieldErrors = {};
    const normalizedPhone = telefono.replace(/\D/g, '');

    if (!nombre.trim()) {
      nextErrors.nombre_p = 'Escribe tu nombre.';
    }

    if (!apellidoPaterno.trim()) {
      nextErrors.app_p = 'Escribe tu apellido paterno.';
    }

    if (normalizedPhone.length !== 10) {
      nextErrors.telefono = 'Escribe un numero valido de 10 digitos.';
    }

    if (!email.trim()) {
      nextErrors.email = 'Escribe tu email.';
    } else if (!emailRegex.test(email.trim())) {
      nextErrors.email = 'Escribe un email valido.';
    }

    if (!password) {
      nextErrors.password = 'Escribe tu password.';
    } else if (password.length < 8) {
      nextErrors.password = 'La password debe tener al menos 8 caracteres.';
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Confirma tu password.';
    } else if (password !== confirmPassword) {
      nextErrors.confirmPassword = 'Las contrasenas no coinciden.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (isSubmitting) {
      return;
    }

    setApiError('');

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await registerUser({
        nombre_p: nombre.trim(),
        app_p: apellidoPaterno.trim(),
        apm_p: apellidoMaterno.trim() || null,
        telefono: telefono.replace(/\D/g, ''),
        email: email.trim(),
        password,
        password_confirmation: confirmPassword,
      });

      Alert.alert('Cuenta creada', response.message, [
        {
          text: 'Entendido',
          onPress: () => router.replace('/auth/login'),
        },
      ]);
    } catch (error) {
      setApiError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ImageBackground
        source={require('@/assets/img/fondos/fondo.png')}
        resizeMode="cover"
        style={styles.background}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.container}>
            <View>
              <ThemedText style={styles.eyebrow}>Nueva cuenta</ThemedText>
              <ThemedText style={styles.title}>Crea tu registro</ThemedText>
              <ThemedText style={styles.subtitle}>
                Solo te tomara un momento empezar a usar ExploraNeza.
              </ThemedText>
            </View>

            {apiError ? (
              <View style={styles.errorBanner}>
                <ThemedText style={styles.errorText}>{apiError}</ThemedText>
                <Pressable onPress={() => setApiError('')}>
                  <ThemedText style={styles.errorClose}>Cerrar</ThemedText>
                </Pressable>
              </View>
            ) : null}

            <View style={styles.form}>
              <View>
                <ThemedText style={styles.label}>Nombre</ThemedText>
                <TextInput
                  onChangeText={(value) => {
                    setNombre(value);
                    clearError('nombre_p');
                  }}
                  placeholder="Tu nombre"
                  placeholderTextColor="#9A8E92"
                  style={[styles.input, errors.nombre_p ? styles.inputError : null]}
                  value={nombre}
                />
                {errors.nombre_p ? <ThemedText style={styles.fieldError}>{errors.nombre_p}</ThemedText> : null}
              </View>

              <View>
                <ThemedText style={styles.label}>Apellido paterno</ThemedText>
                <TextInput
                  onChangeText={(value) => {
                    setApellidoPaterno(value);
                    clearError('app_p');
                  }}
                  placeholder="Tu apellido paterno"
                  placeholderTextColor="#9A8E92"
                  style={[styles.input, errors.app_p ? styles.inputError : null]}
                  value={apellidoPaterno}
                />
                {errors.app_p ? <ThemedText style={styles.fieldError}>{errors.app_p}</ThemedText> : null}
              </View>

              <View>
                <ThemedText style={styles.label}>Apellido materno</ThemedText>
                <TextInput
                  onChangeText={setApellidoMaterno}
                  placeholder="Tu apellido materno"
                  placeholderTextColor="#9A8E92"
                  style={styles.input}
                  value={apellidoMaterno}
                />
              </View>

              <View>
                <ThemedText style={styles.label}>Telefono</ThemedText>
                <TextInput
                  keyboardType="number-pad"
                  maxLength={10}
                  onChangeText={(value) => {
                    setTelefono(value.replace(/\D/g, '').slice(0, 10));
                    clearError('telefono');
                  }}
                  placeholder="55 0000 0000"
                  placeholderTextColor="#9A8E92"
                  style={[styles.input, errors.telefono ? styles.inputError : null]}
                  value={telefono}
                />
                {errors.telefono ? <ThemedText style={styles.fieldError}>{errors.telefono}</ThemedText> : null}
              </View>

              <View>
                <ThemedText style={styles.label}>Email</ThemedText>
                <TextInput
                  autoCapitalize="none"
                  keyboardType="email-address"
                  onChangeText={(value) => {
                    setEmail(value);
                    clearError('email');
                  }}
                  placeholder="tu@email.com"
                  placeholderTextColor="#9A8E92"
                  style={[styles.input, errors.email ? styles.inputError : null]}
                  value={email}
                />
                {errors.email ? <ThemedText style={styles.fieldError}>{errors.email}</ThemedText> : null}
              </View>

              <View>
                <ThemedText style={styles.label}>Password</ThemedText>
                <TextInput
                  autoCapitalize="none"
                  onChangeText={(value) => {
                    setPassword(value);
                    clearError('password');
                  }}
                  placeholder="********"
                  placeholderTextColor="#9A8E92"
                  secureTextEntry
                  style={[styles.input, errors.password ? styles.inputError : null]}
                  value={password}
                />
                {errors.password ? <ThemedText style={styles.fieldError}>{errors.password}</ThemedText> : null}
              </View>

              <View>
                <ThemedText style={styles.label}>Confirmar password</ThemedText>
                <TextInput
                  autoCapitalize="none"
                  onChangeText={(value) => {
                    setConfirmPassword(value);
                    clearError('confirmPassword');
                  }}
                  placeholder="********"
                  placeholderTextColor="#9A8E92"
                  secureTextEntry
                  style={[styles.input, errors.confirmPassword ? styles.inputError : null]}
                  value={confirmPassword}
                />
                {errors.confirmPassword ? (
                  <ThemedText style={styles.fieldError}>{errors.confirmPassword}</ThemedText>
                ) : null}
              </View>

              <Pressable disabled={isSubmitting} onPress={handleSubmit} style={styles.submitButton}>
                {isSubmitting ? (
                  <ActivityIndicator color={NezaPalette.white} size="small" />
                ) : (
                  <ThemedText style={styles.submitButtonText}>Crear cuenta</ThemedText>
                )}
              </Pressable>
            </View>

            <ThemedText style={styles.footerText}>
              Ya tienes cuenta?{' '}
              <Link href="/auth/login" style={styles.footerLink}>
                Inicia sesion
              </Link>
            </ThemedText>
          </View>
        </ScrollView>
      </ImageBackground>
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
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  container: {
    gap: 22,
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
  errorBanner: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F2C6D1',
    backgroundColor: '#FFF6F8',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  errorText: {
    color: '#A3264C',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  errorClose: {
    color: '#A3264C',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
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
