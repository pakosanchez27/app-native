import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  Modal,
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
import {
  AuthUser,
  getStoredUser,
  getErrorMessage,
  hasCommerceSession,
  hasUserSession,
  logoutUser,
  updateUserProfile,
} from '@/services/explora-neza-api';

type FeedbackModalState = {
  visible: boolean;
  title: string;
  message: string;
  tone: 'success' | 'error' | 'info';
};

type SelectedProfilePhoto = {
  uri: string;
  fileName: string;
  mimeType: string;
  file?: File | null;
};

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_IMAGE_HELPER_TEXT = 'Cada imagen debe pesar maximo 10 MB.';

function toUploadPayload(file: SelectedProfilePhoto) {
  if (Platform.OS === 'web' && file.file) {
    return file.file;
  }

  return {
    uri: file.uri,
    name: file.fileName,
    type: file.mimeType,
  };
}

function buildSelectedPhoto(asset: {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
  file?: File | null;
}) {
  const extension = asset.fileName?.split('.').pop()?.toLowerCase() || 'jpg';

  return {
    uri: asset.uri,
    fileName: asset.fileName || `perfil.${extension}`,
    mimeType: asset.mimeType || `image/${extension === 'jpg' ? 'jpeg' : extension}`,
    file: 'file' in asset ? asset.file ?? null : null,
  } satisfies SelectedProfilePhoto;
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  secureTextEntry,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
  secureTextEntry?: boolean;
}) {
  return (
    <View style={styles.fieldWrap}>
      <ThemedText style={styles.fieldLabel}>{label}</ThemedText>
      <TextInput
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#9A8E92"
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={keyboardType === 'email-address' ? 'none' : 'sentences'}
        style={styles.fieldInput}
        value={value}
      />
    </View>
  );
}

function ReadonlyField({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fieldWrap}>
      <ThemedText style={styles.fieldLabel}>{label}</ThemedText>
      <View style={styles.readonlyField}>
        <ThemedText style={styles.readonlyFieldText}>{value || 'Sin dato'}</ThemedText>
      </View>
    </View>
  );
}

export default function ProfileScreen() {
  const [isLoading, setIsLoading] = useState(true);
  const [appUser, setAppUser] = useState<AuthUser | null>(null);
  const [userSessionEnabled, setUserSessionEnabled] = useState(false);
  const [isClosingSession, setIsClosingSession] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [telefono, setTelefono] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirmation, setNewPasswordConfirmation] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState<SelectedProfilePhoto | null>(null);
  const [feedbackModal, setFeedbackModal] = useState<FeedbackModalState>({
    visible: false,
    title: '',
    message: '',
    tone: 'info',
  });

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

  const loadProfile = useCallback(async () => {
    setIsLoading(true);

    try {
      const [userSession, commerceSession, storedUser] = await Promise.all([
        hasUserSession(),
        hasCommerceSession(),
        getStoredUser(),
      ]);

      setUserSessionEnabled(userSession);
      setAppUser(storedUser);
      setFullName(storedUser?.name || '');
      setEmail(storedUser?.email || '');
      setTelefono(storedUser?.phone || '');
      setSelectedPhoto(null);
      setCurrentPassword('');
      setNewPassword('');
      setNewPasswordConfirmation('');

      if (commerceSession) {
        if (Platform.OS === 'web' && typeof window !== 'undefined') {
          window.location.replace('/comercio');
          return;
        }

        router.replace('/comercio');
        return;
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile])
  );

  const handleUserLogout = useCallback(async () => {
    setIsClosingSession(true);
    try {
      await logoutUser();
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.location.replace('/auth/login');
        return;
      }
      router.replace('/auth/login');
    } finally {
      setIsClosingSession(false);
    }
  }, []);

  const profilePhotoUrl = useMemo(() => {
    return selectedPhoto?.uri || appUser?.profilePhotoUrl || '';
  }, [appUser?.profilePhotoUrl, selectedPhoto?.uri]);

  const userInitials = useMemo(() => {
    const source = fullName || appUser?.name || 'U';

    return source
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('');
  }, [appUser?.name, fullName]);

  const handlePickPhoto = useCallback(async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1,
      allowsEditing: true,
      aspect: [1, 1],
    });

    if (result.canceled) {
      return;
    }

    const asset = result.assets?.[0];

    if (!asset) {
      return;
    }

    if (typeof asset.fileSize === 'number' && asset.fileSize > MAX_IMAGE_SIZE_BYTES) {
      showFeedbackModal('Perfil', 'La foto de perfil no debe pesar mas de 10 MB.', 'error');
      return;
    }

    setSelectedPhoto(
      buildSelectedPhoto({
        uri: asset.uri,
        fileName: asset.fileName,
        mimeType: asset.mimeType,
        file: (asset as { file?: File | null }).file ?? null,
      })
    );
  }, [showFeedbackModal]);

  const handleSave = useCallback(async () => {
    setIsSaving(true);

    try {
      const nextUser = await updateUserProfile({
        fullName,
        email,
        telefono,
        currentPassword,
        newPassword,
        newPasswordConfirmation,
        profilePhoto: selectedPhoto ? toUploadPayload(selectedPhoto) : null,
      });

      setAppUser(nextUser);
      setFullName(nextUser.name || fullName.trim());
      setEmail(nextUser.email || email.trim());
      setTelefono(nextUser.phone || telefono.trim());
      setCurrentPassword('');
      setNewPassword('');
      setNewPasswordConfirmation('');
      setSelectedPhoto(null);
      showFeedbackModal('Perfil', 'Perfil actualizado correctamente.', 'success');
    } catch (error) {
      const authError = error as Error & { status?: number };

      if (authError?.status === 401) {
        await handleUserLogout();
        return;
      }

      showFeedbackModal('Perfil', getErrorMessage(error) || 'No fue posible actualizar tu perfil.', 'error');
    } finally {
      setIsSaving(false);
    }
  }, [
    currentPassword,
    email,
    fullName,
    handleUserLogout,
    newPassword,
    newPasswordConfirmation,
    selectedPhoto,
    showFeedbackModal,
    telefono,
  ]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ImageBackground
        source={require('@/assets/img/fondos/fondo.png')}
        resizeMode="cover"
        style={styles.background}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {isLoading ? (
            <View style={styles.loaderCard}>
              <ActivityIndicator color={NezaPalette.primary} size="large" />
              <ThemedText style={styles.loaderText}>Cargando tu sesion...</ThemedText>
            </View>
          ) : (
            <>
              <>
                <View style={styles.header}>
                  <ThemedText style={styles.eyebrow}>Mi cuenta</ThemedText>
                  <ThemedText style={styles.title}>Perfil</ThemedText>
                  <ThemedText style={styles.subtitle}>
                    Actualiza tu foto, tu nombre y la contrasena de tu cuenta de ExploraNeza.
                  </ThemedText>
                </View>

                {userSessionEnabled && appUser ? (
                  <View style={styles.pageCard}>
                    <View style={styles.profileGrid}>
                      <View style={styles.photoCard}>
                        <ThemedText style={styles.cardEyebrow}>Foto de perfil</ThemedText>
                        <View style={styles.photoPreviewWrap}>
                          {profilePhotoUrl ? (
                            <Image source={{ uri: profilePhotoUrl }} style={styles.largeAvatar} />
                          ) : (
                            <View style={styles.largeAvatarFallback}>
                              <ThemedText style={styles.largeAvatarText}>{userInitials || 'U'}</ThemedText>
                            </View>
                          )}
                        </View>

                        <Pressable onPress={handlePickPhoto} style={styles.primaryAction}>
                          <ThemedText style={styles.primaryActionText}>Cambiar imagen</ThemedText>
                        </Pressable>

                        <ThemedText style={styles.helperText}>{MAX_IMAGE_HELPER_TEXT}</ThemedText>
                      </View>

                      <View style={styles.formColumn}>
                        <View style={styles.formGrid}>
                          <Field
                            label="Nombre completo"
                            value={fullName}
                            onChangeText={setFullName}
                            placeholder="Ej. Juan Perez Lopez"
                          />
                          <Field
                            label="Correo electronico"
                            value={email}
                            onChangeText={setEmail}
                            placeholder="correo@ejemplo.com"
                            keyboardType="email-address"
                          />
                          <Field
                            label="Telefono"
                            value={telefono}
                            onChangeText={setTelefono}
                            placeholder="5512345678"
                            keyboardType="phone-pad"
                          />
                          <ReadonlyField label="Tipo de cuenta" value={appUser.role || 'Usuario'} />
                        </View>

                        <View style={styles.infoCard}>
                          <ThemedText style={styles.infoTitle}>Cambiar contrasena</ThemedText>
                          <View style={styles.passwordGrid}>
                            <Field
                              label="Contrasena actual"
                              value={currentPassword}
                              onChangeText={setCurrentPassword}
                              secureTextEntry
                            />
                            <Field
                              label="Nueva contrasena"
                              value={newPassword}
                              onChangeText={setNewPassword}
                              secureTextEntry
                            />
                            <Field
                              label="Confirmar nueva contrasena"
                              value={newPasswordConfirmation}
                              onChangeText={setNewPasswordConfirmation}
                              secureTextEntry
                            />
                          </View>
                        </View>

                        <View style={styles.actionRow}>
                          <Pressable
                            disabled={isSaving}
                            onPress={handleSave}
                            style={[styles.primaryAction, styles.actionButton, isSaving ? styles.buttonDisabled : null]}>
                            {isSaving ? (
                              <ActivityIndicator color={NezaPalette.white} size="small" />
                            ) : (
                              <ThemedText style={styles.primaryActionText}>Guardar cambios</ThemedText>
                            )}
                          </Pressable>

                          <Pressable
                            disabled={isClosingSession}
                            onPress={handleUserLogout}
                            style={[styles.secondaryAction, styles.actionButton]}>
                            <ThemedText style={styles.secondaryActionText}>
                              {isClosingSession ? 'Cerrando sesion...' : 'Cerrar sesion'}
                            </ThemedText>
                          </Pressable>
                        </View>
                      </View>
                    </View>
                  </View>
                ) : (
                  <View style={styles.card}>
                    <ThemedText style={styles.cardEyebrow}>Exploradores</ThemedText>
                    <ThemedText style={styles.cardTitle}>Inicia sesion para desbloquear cupones, pasaporte y perfil</ThemedText>
                    <ThemedText style={styles.cardCopy}>
                      Este acceso es el que usan los usuarios de la app para guardar cupones y consultar su progreso.
                    </ThemedText>
                    <Pressable onPress={() => router.push('/auth/login')} style={styles.primaryAction}>
                      <ThemedText style={styles.primaryActionText}>Ir a login de exploradores</ThemedText>
                    </Pressable>
                  </View>
                )}

                {!userSessionEnabled ? (
                  <View style={styles.card}>
                    <ThemedText style={styles.cardEyebrow}>Comercios</ThemedText>
                    <ThemedText style={styles.cardTitle}>Acceso administrativo para negocios registrados</ThemedText>
                    <ThemedText style={styles.cardCopy}>
                      Este acceso sirve para que un comercio administre cupones, horarios, galeria y herramientas del panel.
                    </ThemedText>
                    <Pressable onPress={() => router.push('/auth/comercios/login')} style={styles.secondaryAction}>
                      <ThemedText style={styles.secondaryActionText}>Ir a login de comercios</ThemedText>
                    </Pressable>
                  </View>
                ) : null}
              </>
            </>
          )}
        </ScrollView>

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
              <Pressable onPress={hideFeedbackModal} style={[styles.primaryAction, styles.feedbackButton]}>
                <ThemedText style={styles.primaryActionText}>Entendido</ThemedText>
              </Pressable>
            </View>
          </View>
        </Modal>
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
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 120,
    gap: 18,
  },
  header: {
    gap: 10,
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
    color: NezaPalette.text,
    fontSize: 36,
    lineHeight: 38,
    fontWeight: '900',
  },
  subtitle: {
    color: '#6F6166',
    fontSize: 15,
    lineHeight: 28,
  },
  loaderCard: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingVertical: 42,
  },
  loaderText: {
    color: '#6F5E63',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  },
  card: {
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.92)',
    padding: 20,
    shadowColor: '#63102A',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  pageCard: {
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.95)',
    padding: 20,
    shadowColor: '#63102A',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  cardEyebrow: {
    color: NezaPalette.gold,
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.3,
  },
  cardTitle: {
    marginTop: 10,
    color: NezaPalette.text,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '900',
  },
  cardCopy: {
    marginTop: 10,
    color: '#66585D',
    fontSize: 15,
    lineHeight: 28,
  },
  profileGrid: {
    gap: 20,
  },
  photoCard: {
    borderRadius: 24,
    backgroundColor: '#FAF5F7',
    padding: 18,
    alignItems: 'center',
  },
  photoPreviewWrap: {
    marginTop: 16,
    marginBottom: 18,
  },
  largeAvatar: {
    width: 144,
    height: 144,
    borderRadius: 999,
    backgroundColor: '#F4E8EC',
  },
  largeAvatarFallback: {
    width: 144,
    height: 144,
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  largeAvatarText: {
    color: NezaPalette.white,
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '900',
  },
  helperText: {
    marginTop: 12,
    color: '#75666D',
    fontSize: 12,
    lineHeight: 20,
    textAlign: 'center',
  },
  formColumn: {
    gap: 18,
  },
  formGrid: {
    gap: 14,
  },
  fieldWrap: {
    gap: 8,
  },
  fieldLabel: {
    color: '#4B3940',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  fieldInput: {
    minHeight: 52,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EADDE2',
    backgroundColor: '#FCF9F8',
    paddingHorizontal: 16,
    color: '#24181D',
    fontSize: 15,
  },
  readonlyField: {
    minHeight: 52,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E9E1E4',
    backgroundColor: '#F3EEF0',
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  readonlyFieldText: {
    color: '#7D6E74',
    fontSize: 15,
    lineHeight: 20,
  },
  infoCard: {
    borderRadius: 24,
    backgroundColor: '#FAF5F7',
    padding: 18,
    gap: 14,
  },
  infoTitle: {
    color: NezaPalette.primary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  passwordGrid: {
    gap: 14,
  },
  actionRow: {
    gap: 12,
  },
  actionButton: {
    width: '100%',
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(29,17,22,0.62)',
    paddingHorizontal: 18,
  },
  feedbackCard: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 380,
    borderRadius: 30,
    backgroundColor: NezaPalette.white,
    paddingHorizontal: 22,
    paddingVertical: 28,
    alignItems: 'center',
    shadowColor: '#23171C',
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10,
  },
  feedbackIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  feedbackIconSuccess: {
    backgroundColor: '#EAF8EE',
  },
  feedbackIconError: {
    backgroundColor: '#FCECEF',
  },
  feedbackIconInfo: {
    backgroundColor: '#EEF3FB',
  },
  feedbackIconText: {
    color: '#23171C',
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '900',
  },
  feedbackTitle: {
    color: '#23171C',
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '900',
    textAlign: 'center',
  },
  feedbackMessage: {
    marginTop: 10,
    color: '#6F6166',
    fontSize: 15,
    lineHeight: 24,
    textAlign: 'center',
  },
  feedbackButton: {
    marginTop: 18,
    minWidth: 132,
  },
  primaryAction: {
    marginTop: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    minHeight: 52,
    paddingHorizontal: 18,
  },
  primaryActionText: {
    color: NezaPalette.white,
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '800',
  },
  secondaryAction: {
    marginTop: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5D7DC',
    backgroundColor: NezaPalette.white,
    minHeight: 52,
    paddingHorizontal: 18,
  },
  secondaryActionText: {
    color: NezaPalette.primary,
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '800',
  },
  desktopTwoColumn: {
    flexDirection: 'row',
  },
  desktopPhotoCard: {
    width: 220,
  },
  desktopFormColumn: {
    flex: 1,
  },
  desktopFormGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  desktopFieldHalf: {
    width: '48%',
  },
  desktopPasswordGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  desktopPasswordField: {
    width: '31%',
  },
});
