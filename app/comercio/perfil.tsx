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

import { CommerceBottomBar } from '@/components/commerce-bottom-bar';
import { CommerceScreenShell } from '@/components/commerce-screen-shell';
import { ThemedText } from '@/components/themed-text';
import { NezaPalette } from '@/constants/theme';
import {
  type AuthUser,
  fetchCommerceProfile,
  getErrorMessage,
  logoutCommerce,
  updateCommerceUserProfile,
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

export default function CommerceProfileScreen() {
  const [isLoading, setIsLoading] = useState(true);
  const [isClosingSession, setIsClosingSession] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [commerceUser, setCommerceUser] = useState<AuthUser | null>(null);
  const [fullName, setFullName] = useState('');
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
      const profile = await fetchCommerceProfile();
      setCommerceUser(profile);
      setFullName(profile.name || profile.raw?.nombre_p || '');
    } catch (error) {
      const authError = error as Error & { status?: number };

      if (authError?.status === 401) {
        await logoutCommerce();
        router.replace('/auth/comercios/login');
        return;
      }

      showFeedbackModal('Perfil', getErrorMessage(error), 'error');
    } finally {
      setIsLoading(false);
    }
  }, [showFeedbackModal]);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile])
  );

  const handleCommerceLogout = useCallback(async () => {
    setIsClosingSession(true);
    try {
      await logoutCommerce();
      router.replace('/auth/comercios/login');
    } finally {
      setIsClosingSession(false);
    }
  }, []);

  const profilePhotoUrl = useMemo(() => {
    return selectedPhoto?.uri || commerceUser?.profilePhotoUrl || '';
  }, [commerceUser?.profilePhotoUrl, selectedPhoto?.uri]);

  const initials = useMemo(() => {
    const source = fullName || commerceUser?.name || 'NG';

    return source
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('');
  }, [commerceUser?.name, fullName]);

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
    if (!fullName.trim()) {
      showFeedbackModal('Perfil', 'Escribe tu nombre completo.', 'error');
      return;
    }

    setIsSaving(true);

    try {
      const nextUser = await updateCommerceUserProfile(
        fullName,
        selectedPhoto ? toUploadPayload(selectedPhoto) : null
      );

      setCommerceUser(nextUser);
      setFullName(nextUser.name || fullName.trim());
      setSelectedPhoto(null);
      showFeedbackModal('Perfil', 'Perfil actualizado correctamente.', 'success');
    } catch (error) {
      const authError = error as Error & { status?: number };

      if (authError?.status === 401) {
        await handleCommerceLogout();
        return;
      }

      showFeedbackModal('Perfil', getErrorMessage(error) || 'No fue posible actualizar tu perfil.', 'error');
    } finally {
      setIsSaving(false);
    }
  }, [fullName, handleCommerceLogout, selectedPhoto, showFeedbackModal]);

  if (isLoading || !commerceUser) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ImageBackground
          source={require('@/assets/img/fondos/fondo.png')}
          resizeMode="cover"
          style={styles.background}>
          <View style={styles.loaderCard}>
            <ActivityIndicator color={NezaPalette.primary} size="large" />
            <ThemedText style={styles.loaderText}>Cargando perfil...</ThemedText>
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
          <CommerceScreenShell
            activeRoute="/comercio/perfil"
            isClosingSession={isClosingSession}
            onLogout={handleCommerceLogout}
            user={commerceUser}>
            <View style={styles.pageCard}>
              <View style={styles.heroCard}>
                <ThemedText style={styles.heroEyebrow}>Perfil</ThemedText>
                <ThemedText style={styles.heroTitle}>Configura tu perfil de usuario</ThemedText>
                <ThemedText style={styles.heroDescription}>
                  Actualiza tu foto de perfil y el nombre completo del usuario administrador del comercio.
                </ThemedText>
              </View>

              <View style={styles.contentGrid}>
                <View style={styles.photoColumn}>
                  {profilePhotoUrl ? (
                    <Image source={{ uri: profilePhotoUrl }} style={styles.profileImage} />
                  ) : (
                    <View style={styles.initialsAvatar}>
                      <ThemedText style={styles.initialsText}>{initials || 'NG'}</ThemedText>
                    </View>
                  )}

                  <Pressable onPress={handlePickPhoto} style={styles.primaryButton}>
                    <ThemedText style={styles.primaryButtonText}>Cambiar foto</ThemedText>
                  </Pressable>

                  <ThemedText style={styles.helperText}>{MAX_IMAGE_HELPER_TEXT}</ThemedText>
                </View>

                <View style={styles.formColumn}>
                  <View style={styles.fieldWrap}>
                    <ThemedText style={styles.fieldLabel}>Nombre completo</ThemedText>
                    <TextInput
                      onChangeText={setFullName}
                      placeholder="Escribe tu nombre completo"
                      placeholderTextColor="#9A8E92"
                      style={styles.fieldInput}
                      value={fullName}
                    />
                  </View>

                  <View style={styles.infoCard}>
                    <ThemedText style={styles.infoText}>
                      Este perfil corresponde al usuario administrador que accede al panel del comercio.
                    </ThemedText>
                  </View>

                  <Pressable disabled={isSaving} onPress={handleSave} style={[styles.primaryButton, isSaving ? styles.buttonDisabled : null]}>
                    {isSaving ? (
                      <ActivityIndicator color={NezaPalette.white} size="small" />
                    ) : (
                      <ThemedText style={styles.primaryButtonText}>Guardar perfil</ThemedText>
                    )}
                  </Pressable>
                </View>
              </View>
            </View>
          </CommerceScreenShell>
        </ScrollView>
        <CommerceBottomBar activeRoute="/comercio/perfil" />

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
    paddingBottom: 140,
  },
  loaderCard: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.92)',
    margin: 18,
    paddingVertical: 42,
  },
  loaderText: {
    color: '#6F5E63',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  },
  pageCard: {
    marginTop: 18,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(255,255,255,0.98)',
    overflow: 'hidden',
  },
  heroCard: {
    paddingHorizontal: 22,
    paddingVertical: 22,
    borderBottomWidth: 1,
    borderBottomColor: '#F1DDE3',
  },
  heroEyebrow: {
    color: '#8D6B10',
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.6,
  },
  heroTitle: {
    marginTop: 10,
    color: '#23171C',
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
  },
  heroDescription: {
    marginTop: 10,
    color: '#6A555D',
    fontSize: 15,
    lineHeight: 26,
  },
  contentGrid: {
    gap: 24,
    padding: 22,
  },
  photoColumn: {
    alignItems: 'center',
    gap: 14,
  },
  profileImage: {
    width: 160,
    height: 160,
    borderRadius: 999,
    backgroundColor: '#F4E8EC',
  },
  initialsAvatar: {
    width: 160,
    height: 160,
    borderRadius: 999,
    backgroundColor: '#EEE5E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    color: NezaPalette.primary,
    fontSize: 40,
    lineHeight: 44,
    fontWeight: '900',
  },
  formColumn: {
    gap: 18,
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
  infoCard: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F2E8EB',
    backgroundColor: '#FFFAF8',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  infoText: {
    color: '#6F6166',
    fontSize: 14,
    lineHeight: 24,
  },
  helperText: {
    color: '#75666D',
    fontSize: 12,
    lineHeight: 20,
    textAlign: 'center',
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  primaryButtonText: {
    color: NezaPalette.white,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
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
});
