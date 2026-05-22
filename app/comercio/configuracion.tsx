import { router, useFocusEffect } from 'expo-router';
import { ReactNode, useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { CommerceBottomBar } from '@/components/commerce-bottom-bar';
import { CommerceScreenShell } from '@/components/commerce-screen-shell';
import { ThemedText } from '@/components/themed-text';
import { NezaPalette } from '@/constants/theme';
import {
  AuthUser,
  fetchCommerceProfile,
  getErrorMessage,
  getPrimaryCommerceEstablishment,
  logoutCommerce,
  submitCommercePhaseUpdate,
  updateCommerceAccess,
  updateCommerceVisibility,
} from '@/services/explora-neza-api';

type FeedbackModalState = {
  visible: boolean;
  title: string;
  message: string;
  tone: 'success' | 'error' | 'info';
};

function InputField({
  label,
  value,
  onChange,
  placeholder,
  secureTextEntry = false,
  keyboardType = 'default',
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
}) {
  return (
    <View style={styles.fieldWrap}>
      <ThemedText style={styles.fieldLabel}>{label}</ThemedText>
      <TextInput
        autoCapitalize="none"
        keyboardType={keyboardType}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor="#9A8E92"
        secureTextEntry={secureTextEntry}
        style={styles.fieldInput}
        value={value}
      />
    </View>
  );
}

function SelectField({
  label,
  value,
  onToggle,
}: {
  label: string;
  value: '1' | '0';
  onToggle: (value: '1' | '0') => void;
}) {
  return (
    <View style={styles.fieldWrap}>
      <ThemedText style={styles.fieldLabel}>{label}</ThemedText>
      <View style={styles.selectWrap}>
        <Pressable
          onPress={() => onToggle('1')}
          style={[styles.selectOption, value === '1' ? styles.selectOptionActive : null]}>
          <ThemedText style={[styles.selectOptionText, value === '1' ? styles.selectOptionTextActive : null]}>
            Visible
          </ThemedText>
        </Pressable>
        <Pressable
          onPress={() => onToggle('0')}
          style={[styles.selectOption, value === '0' ? styles.selectOptionActive : null]}>
          <ThemedText style={[styles.selectOptionText, value === '0' ? styles.selectOptionTextActive : null]}>
            Oculto
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

function SectionCard({
  eyebrow,
  title,
  children,
  accent = false,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
  accent?: boolean;
}) {
  return (
    <View style={[styles.sectionCard, accent ? styles.sectionCardAccent : null]}>
      <ThemedText style={[styles.sectionEyebrow, accent ? styles.sectionEyebrowAccent : null]}>{eyebrow}</ThemedText>
      <ThemedText style={[styles.sectionTitle, accent ? styles.sectionTitleAccent : null]}>{title}</ThemedText>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

export default function CommerceSettingsScreen() {
  const [isLoading, setIsLoading] = useState(true);
  const [isClosingSession, setIsClosingSession] = useState(false);
  const [commerceUser, setCommerceUser] = useState<AuthUser | null>(null);
  const [establishment, setEstablishment] = useState<Record<string, any> | null>(null);
  const [feedbackModal, setFeedbackModal] = useState<FeedbackModalState>({
    visible: false,
    title: '',
    message: '',
    tone: 'info',
  });

  const [accessForm, setAccessForm] = useState({
    email: '',
    telefono: '',
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [visibilityValue, setVisibilityValue] = useState<'1' | '0'>('1');
  const [isUpdatingAccess, setIsUpdatingAccess] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [isUpdatingVisibility, setIsUpdatingVisibility] = useState(false);

  const showFeedbackModal = useCallback((title: string, message: string, tone: FeedbackModalState['tone']) => {
    setFeedbackModal({
      visible: true,
      title,
      message,
      tone,
    });
  }, []);

  const hideFeedbackModal = useCallback(() => {
    setFeedbackModal((current) => ({ ...current, visible: false }));
  }, []);

  const redirectToLogin = useCallback(async () => {
    await logoutCommerce();
    router.replace('/auth/comercios/login');
  }, []);

  const loadScreen = useCallback(async () => {
    setIsLoading(true);

    try {
      const profile = await fetchCommerceProfile();
      const nextEstablishment = getPrimaryCommerceEstablishment(profile);

      setCommerceUser(profile);
      setEstablishment(nextEstablishment);
      setAccessForm({
        email: profile.email || '',
        telefono: profile.raw?.telefono || profile.phone || '',
      });
      setVisibilityValue(nextEstablishment?.is_visible === false ? '0' : '1');
    } catch (error) {
      const authError = error as Error & { status?: number };
      if (authError?.status === 401) {
        await redirectToLogin();
        return;
      }

      showFeedbackModal('No se pudo cargar la informacion', getErrorMessage(error), 'error');
    } finally {
      setIsLoading(false);
    }
  }, [redirectToLogin, showFeedbackModal]);

  useFocusEffect(
    useCallback(() => {
      loadScreen();
    }, [loadScreen])
  );

  const handleCommerceLogout = useCallback(async () => {
    setIsClosingSession(true);
    try {
      await redirectToLogin();
    } finally {
      setIsClosingSession(false);
    }
  }, [redirectToLogin]);

  const visibilityState = useMemo(
    () => (visibilityValue === '1' ? { label: 'Visible', tone: styles.stateBadgeSuccess } : { label: 'Oculto', tone: styles.stateBadgeDanger }),
    [visibilityValue]
  );

  const handleAccessSubmit = useCallback(async () => {
    if (!accessForm.email.trim()) {
      showFeedbackModal('Falta el correo', 'Escribe un correo de acceso.', 'error');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(accessForm.email.trim())) {
      showFeedbackModal('Correo invalido', 'Escribe un correo valido.', 'error');
      return;
    }

    if (accessForm.telefono.replace(/\D/g, '').length < 10) {
      showFeedbackModal('Telefono invalido', 'Escribe un telefono valido de al menos 10 digitos.', 'error');
      return;
    }

    setIsUpdatingAccess(true);

    try {
      await updateCommerceAccess({
        email: accessForm.email.trim(),
        telefono: accessForm.telefono.trim(),
      });

      showFeedbackModal('Acceso guardado', 'Datos de acceso actualizados correctamente.', 'success');
      await loadScreen();
    } catch (error) {
      const authError = error as Error & { status?: number };
      if (authError?.status === 401) {
        await redirectToLogin();
        return;
      }

      showFeedbackModal('No se pudo actualizar', getErrorMessage(error), 'error');
    } finally {
      setIsUpdatingAccess(false);
    }
  }, [accessForm, loadScreen, redirectToLogin, showFeedbackModal]);

  const handlePasswordSubmit = useCallback(async () => {
    if (!passwordForm.currentPassword.trim()) {
      showFeedbackModal('Falta la contraseña', 'Escribe tu contraseña actual.', 'error');
      return;
    }

    if (!passwordForm.newPassword.trim()) {
      showFeedbackModal('Falta la nueva contraseña', 'Escribe una nueva contraseña.', 'error');
      return;
    }

    if (passwordForm.newPassword.length < 8) {
      showFeedbackModal('Contraseña muy corta', 'La nueva contraseña debe tener al menos 8 caracteres.', 'error');
      return;
    }

    if (passwordForm.confirmPassword !== passwordForm.newPassword) {
      showFeedbackModal('Las contraseñas no coinciden', 'Las nuevas contraseñas no coinciden.', 'error');
      return;
    }

    setIsUpdatingPassword(true);

    try {
      await submitCommercePhaseUpdate(1, {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
        confirmPassword: passwordForm.confirmPassword,
      });

      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      showFeedbackModal('Contraseña actualizada', 'Contraseña actualizada correctamente.', 'success');
      await loadScreen();
    } catch (error) {
      const authError = error as Error & { status?: number };
      if (authError?.status === 401) {
        await redirectToLogin();
        return;
      }

      showFeedbackModal('No se pudo actualizar', getErrorMessage(error), 'error');
    } finally {
      setIsUpdatingPassword(false);
    }
  }, [loadScreen, passwordForm, redirectToLogin, showFeedbackModal]);

  const handleVisibilitySubmit = useCallback(async () => {
    setIsUpdatingVisibility(true);

    try {
      await updateCommerceVisibility(visibilityValue === '1');
      showFeedbackModal('Visibilidad guardada', 'Visibilidad actualizada correctamente.', 'success');
      await loadScreen();
    } catch (error) {
      const authError = error as Error & { status?: number };
      if (authError?.status === 401) {
        await redirectToLogin();
        return;
      }

      showFeedbackModal('No se pudo actualizar', getErrorMessage(error), 'error');
    } finally {
      setIsUpdatingVisibility(false);
    }
  }, [loadScreen, redirectToLogin, showFeedbackModal, visibilityValue]);

  if (isLoading || !commerceUser) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ImageBackground
          source={require('@/assets/img/fondos/fondo.png')}
          resizeMode="cover"
          style={styles.background}>
          <View style={styles.loaderCard}>
            <ActivityIndicator color={NezaPalette.primary} size="large" />
            <ThemedText style={styles.loaderText}>Cargando configuracion...</ThemedText>
          </View>
        </ImageBackground>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ImageBackground
        source={require('@/assets/img/fondos/fondo.png')}
        resizeMode="cover"
        style={styles.background}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <CommerceScreenShell activeRoute="/comercio/configuracion" isClosingSession={isClosingSession} onLogout={handleCommerceLogout} user={commerceUser}>
            <View style={styles.heroCard}>
              <ThemedText style={styles.sectionEyebrow}>Configuracion</ThemedText>
              <ThemedText style={styles.heroTitle}>Administra accesos y estado de tu cuenta comercial</ThemedText>
              <ThemedText style={styles.heroCopy}>
                Esta vista concentra los ajustes del perfil administrativo del comercio, contraseñas, visibilidad y acciones sensibles.
              </ThemedText>
            </View>

            <SectionCard eyebrow="Acceso" title="Datos de la cuenta">
              <InputField
                label="Correo de acceso"
                keyboardType="email-address"
                onChange={(value) => setAccessForm((current) => ({ ...current, email: value }))}
                value={accessForm.email}
              />
              <InputField
                label="Telefono de contacto"
                keyboardType="phone-pad"
                onChange={(value) => setAccessForm((current) => ({ ...current, telefono: value }))}
                value={accessForm.telefono}
              />
              <Pressable disabled={isUpdatingAccess} onPress={handleAccessSubmit} style={styles.primaryButton}>
                <ThemedText style={styles.primaryButtonText}>{isUpdatingAccess ? 'Guardando...' : 'Guardar acceso'}</ThemedText>
              </Pressable>
            </SectionCard>

            <SectionCard eyebrow="Seguridad" title="Cambiar contraseña">
              <InputField
                label="Contraseña actual"
                onChange={(value) => setPasswordForm((current) => ({ ...current, currentPassword: value }))}
                placeholder="********"
                secureTextEntry
                value={passwordForm.currentPassword}
              />
              <InputField
                label="Nueva contraseña"
                onChange={(value) => setPasswordForm((current) => ({ ...current, newPassword: value }))}
                placeholder="********"
                secureTextEntry
                value={passwordForm.newPassword}
              />
              <InputField
                label="Repetir nueva contraseña"
                onChange={(value) => setPasswordForm((current) => ({ ...current, confirmPassword: value }))}
                placeholder="********"
                secureTextEntry
                value={passwordForm.confirmPassword}
              />
              <Pressable disabled={isUpdatingPassword} onPress={handlePasswordSubmit} style={styles.primaryButton}>
                <ThemedText style={styles.primaryButtonText}>
                  {isUpdatingPassword ? 'Actualizando...' : 'Actualizar contraseña'}
                </ThemedText>
              </Pressable>
            </SectionCard>

            <SectionCard eyebrow="Visibilidad" title="Vista al publico">
              <SelectField label="Vista al publico" onToggle={setVisibilityValue} value={visibilityValue} />
              <Pressable disabled={isUpdatingVisibility} onPress={handleVisibilitySubmit} style={styles.primaryButton}>
                <ThemedText style={styles.primaryButtonText}>
                  {isUpdatingVisibility ? 'Guardando...' : 'Guardar visibilidad'}
                </ThemedText>
              </Pressable>
            </SectionCard>

            <SectionCard eyebrow="Estado actual" title={establishment?.nombre_est || 'Perfil comercial'}>
              <View style={styles.stateCard}>
                <ThemedText style={styles.stateLabel}>Vista al publico</ThemedText>
                <View style={[styles.stateBadge, visibilityState.tone]}>
                  <ThemedText style={styles.stateBadgeText}>{visibilityState.label}</ThemedText>
                </View>
              </View>
            </SectionCard>

            <SectionCard accent eyebrow="Zona sensible" title="Acciones delicadas">
              <ThemedText style={styles.sensitiveCopy}>
                Estas acciones afectan la visibilidad o el acceso al perfil comercial. Deben requerir confirmacion antes de ejecutarse.
              </ThemedText>
              <Pressable disabled={isClosingSession} onPress={handleCommerceLogout} style={styles.secondaryDangerButton}>
                <ThemedText style={styles.secondaryDangerButtonText}>
                  {isClosingSession ? 'Cerrando sesion...' : 'Cerrar sesion en todos los dispositivos'}
                </ThemedText>
              </Pressable>
            </SectionCard>
          </CommerceScreenShell>
        </ScrollView>
        <CommerceBottomBar activeRoute="/comercio/configuracion" />
      </ImageBackground>

      <Modal animationType="fade" transparent visible={feedbackModal.visible} onRequestClose={hideFeedbackModal}>
        <View style={styles.modalBackdrop}>
          <View style={styles.feedbackCard}>
            <View
              style={[
                styles.feedbackIconWrap,
                feedbackModal.tone === 'success'
                  ? styles.feedbackIconSuccess
                  : feedbackModal.tone === 'error'
                    ? styles.feedbackIconError
                    : styles.feedbackIconInfo,
              ]}>
              <ThemedText style={styles.feedbackIconText}>
                {feedbackModal.tone === 'success' ? 'OK' : feedbackModal.tone === 'error' ? '!' : 'i'}
              </ThemedText>
            </View>
            <ThemedText style={styles.feedbackTitle}>{feedbackModal.title}</ThemedText>
            <ThemedText style={styles.feedbackMessage}>{feedbackModal.message}</ThemedText>
            <Pressable onPress={hideFeedbackModal} style={[styles.primaryButton, styles.feedbackButton]}>
              <ThemedText style={styles.primaryButtonText}>Entendido</ThemedText>
            </Pressable>
          </View>
        </View>
      </Modal>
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
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 120,
    gap: 18,
  },
  loaderCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 24,
  },
  loaderText: {
    color: '#6F5E63',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  },
  heroCard: {
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.92)',
    padding: 20,
  },
  heroTitle: {
    marginTop: 8,
    color: NezaPalette.text,
    fontSize: 22,
    lineHeight: 30,
    fontWeight: '900',
  },
  heroCopy: {
    marginTop: 10,
    color: '#6F6166',
    fontSize: 14,
    lineHeight: 24,
  },
  sectionCard: {
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.92)',
    padding: 20,
  },
  sectionCardAccent: {
    borderWidth: 1,
    borderColor: '#F3C2D0',
    backgroundColor: '#FFF6F8',
  },
  sectionEyebrow: {
    color: NezaPalette.gold,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  sectionEyebrowAccent: {
    color: '#B42349',
  },
  sectionTitle: {
    marginTop: 8,
    color: NezaPalette.text,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '900',
  },
  sectionTitleAccent: {
    color: '#7A2144',
  },
  sectionBody: {
    marginTop: 14,
    gap: 12,
  },
  fieldWrap: {
    gap: 6,
  },
  fieldLabel: {
    color: '#4B3940',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  fieldInput: {
    minHeight: 50,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EADDE2',
    backgroundColor: '#FCF9F8',
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: NezaPalette.text,
    fontSize: 15,
    lineHeight: 20,
  },
  selectWrap: {
    flexDirection: 'row',
    gap: 10,
  },
  selectOption: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EADDE2',
    backgroundColor: '#FCF9F8',
    paddingHorizontal: 16,
  },
  selectOptionActive: {
    borderColor: NezaPalette.primary,
    backgroundColor: '#FFF1F5',
  },
  selectOptionText: {
    color: '#4B3940',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  },
  selectOptionTextActive: {
    color: NezaPalette.primary,
  },
  primaryButton: {
    alignSelf: 'flex-start',
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 18,
  },
  primaryButtonText: {
    color: NezaPalette.white,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
  },
  stateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F2E8EB',
    backgroundColor: '#FFFAF8',
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 12,
  },
  stateLabel: {
    flex: 1,
    color: '#3D2A31',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
  stateBadge: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  stateBadgeSuccess: {
    backgroundColor: '#E8F7EE',
  },
  stateBadgeDanger: {
    backgroundColor: '#FFF1F5',
  },
  stateBadgeText: {
    color: '#1F5A34',
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '800',
  },
  sensitiveCopy: {
    color: '#8B4B63',
    fontSize: 14,
    lineHeight: 24,
  },
  secondaryDangerButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E6B5C6',
    backgroundColor: NezaPalette.white,
    paddingHorizontal: 18,
  },
  secondaryDangerButtonText: {
    color: '#7A2144',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(42,24,32,0.55)',
    paddingHorizontal: 18,
    paddingVertical: 28,
    justifyContent: 'center',
  },
  feedbackCard: {
    borderRadius: 28,
    backgroundColor: NezaPalette.white,
    paddingHorizontal: 24,
    paddingVertical: 28,
    alignItems: 'center',
    gap: 14,
  },
  feedbackIconWrap: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedbackIconSuccess: {
    backgroundColor: '#E8F7EE',
  },
  feedbackIconError: {
    backgroundColor: '#FFF0F3',
  },
  feedbackIconInfo: {
    backgroundColor: '#F4EFD9',
  },
  feedbackIconText: {
    color: NezaPalette.primary,
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '900',
  },
  feedbackTitle: {
    color: NezaPalette.text,
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '900',
    textAlign: 'center',
  },
  feedbackMessage: {
    color: '#5A4A50',
    fontSize: 15,
    lineHeight: 24,
    textAlign: 'center',
  },
  feedbackButton: {
    alignSelf: 'center',
  },
});
