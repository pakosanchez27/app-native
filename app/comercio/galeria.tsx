import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect } from 'expo-router';
import { ReactNode, useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  Linking,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';

import { CommerceBottomBar } from '@/components/commerce-bottom-bar';
import { CommerceScreenShell } from '@/components/commerce-screen-shell';
import { ThemedText } from '@/components/themed-text';
import { resolveFileUrl } from '@/constants/config';
import { NezaPalette } from '@/constants/theme';
import {
  AuthUser,
  deleteCommerceGalleryPhoto,
  fetchCommerceProfile,
  getErrorMessage,
  getPrimaryCommerceEstablishment,
  logoutCommerce,
  replaceCommerceGalleryPhoto,
  uploadCommerceGalleryPhotos,
  uploadCommerceMenu,
} from '@/services/explora-neza-api';

type FeedbackModalState = {
  visible: boolean;
  title: string;
  message: string;
  tone: 'success' | 'error' | 'info';
};

type SelectedUploadFile = {
  uri: string;
  fileName: string;
  mimeType: string;
  file?: File | null;
};

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_IMAGE_HELPER_TEXT = 'Cada imagen debe pesar maximo 10 MB.';

function withCacheBuster(url: string, nonce: number) {
  if (!url) {
    return '';
  }

  const separator = url.includes('?') ? '&' : '?';
  return nonce ? `${url}${separator}v=${nonce}` : url;
}

function isImageUrl(url = '') {
  return /\.(avif|gif|jpe?g|png|webp|bmp)(\?.*)?$/i.test(url);
}

function isPdfUrl(url = '') {
  return /\.pdf(\?.*)?$/i.test(url);
}

function buildPdfViewerUrl(url: string) {
  return `https://docs.google.com/gview?embedded=1&url=${encodeURIComponent(url)}`;
}

function toUploadFile(asset: {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
  file?: File | null;
}) {
  const extension = asset.fileName?.split('.').pop()?.toLowerCase() || 'jpg';

  return {
    uri: asset.uri,
    fileName: asset.fileName || `archivo.${extension}`,
    mimeType: asset.mimeType || `image/${extension === 'jpg' ? 'jpeg' : extension}`,
    file: 'file' in asset ? asset.file ?? null : null,
  } satisfies SelectedUploadFile;
}

function toUploadPayload(file: SelectedUploadFile) {
  if (Platform.OS === 'web' && file.file) {
    return file.file;
  }

  return {
    uri: file.uri,
    name: file.fileName,
    type: file.mimeType,
  };
}

function validateFileSize(size?: number | null) {
  return typeof size !== 'number' || size <= MAX_IMAGE_SIZE_BYTES;
}

function MenuPreview({ url }: { url: string }) {
  if (!url) {
    return null;
  }

  if (isImageUrl(url)) {
    return <Image source={{ uri: url }} style={styles.menuImagePreview} />;
  }

  const viewerUrl = isPdfUrl(url) ? buildPdfViewerUrl(url) : url;

  if (Platform.OS === 'web') {
    return <iframe src={viewerUrl} style={styles.menuIframe as never} title="Vista previa del menu" />;
  }

  return (
    <WebView
      originWhitelist={['*']}
      source={{ uri: viewerUrl }}
      style={styles.menuWebView}
    />
  );
}

function SectionCard({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.sectionCard}>
      <ThemedText style={styles.sectionEyebrow}>{eyebrow}</ThemedText>
      <ThemedText style={styles.sectionTitle}>{title}</ThemedText>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

export default function CommerceGalleryScreen() {
  const [isLoading, setIsLoading] = useState(true);
  const [isClosingSession, setIsClosingSession] = useState(false);
  const [commerceUser, setCommerceUser] = useState<AuthUser | null>(null);
  const [establishment, setEstablishment] = useState<Record<string, any> | null>(null);
  const [selectedMenuFile, setSelectedMenuFile] = useState<SelectedUploadFile | null>(null);
  const [selectedGalleryFiles, setSelectedGalleryFiles] = useState<SelectedUploadFile[]>([]);
  const [isSavingMenu, setIsSavingMenu] = useState(false);
  const [isSavingGallery, setIsSavingGallery] = useState(false);
  const [isDeletingPhotoId, setIsDeletingPhotoId] = useState<string | number | null>(null);
  const [isReplacingPhotoId, setIsReplacingPhotoId] = useState<string | number | null>(null);
  const [assetVersion, setAssetVersion] = useState(0);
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
      setAssetVersion(Date.now());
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

  const menuDocument = useMemo(
    () =>
      (establishment?.documentos ?? []).find(
        (item: Record<string, any>) => item?.tipo_documento?.nombre?.toLowerCase?.() === 'menu'
      ) ?? null,
    [establishment?.documentos]
  );

  const menuFilePath = menuDocument?.ruta_archivo || establishment?.menu || '';
  const menuFileUrl = useMemo(
    () =>
      selectedMenuFile?.uri || withCacheBuster(resolveFileUrl(menuFilePath), assetVersion),
    [assetVersion, menuFilePath, selectedMenuFile]
  );

  const menuPreviewName = selectedMenuFile?.fileName || menuDocument?.nombre_original || 'Menu cargado';

  const galleryItems = useMemo(
    () =>
      (establishment?.documentos ?? [])
        .filter((item: Record<string, any>) => item?.tipo_documento?.nombre?.toLowerCase?.() === 'galeria')
        .map((item: Record<string, any>, index: number) => ({
          id: item?.id_documento,
          title: item?.nombre_original || `Imagen ${index + 1}`,
          imageUrl: withCacheBuster(resolveFileUrl(item?.ruta_archivo), assetVersion),
        })),
    [assetVersion, establishment?.documentos]
  );

  const pickMenuFile = useCallback(async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        copyToCacheDirectory: true,
        multiple: false,
        type: ['image/*', 'application/pdf'],
      });

      if (result.canceled || !result.assets?.length) {
        return;
      }

      const asset = result.assets[0];

      if (!validateFileSize(asset.size)) {
        showFeedbackModal('Archivo demasiado grande', 'El archivo no debe pesar mas de 10 MB.', 'error');
        return;
      }

      setSelectedMenuFile(toUploadFile(asset));
    } catch (error) {
      showFeedbackModal('No fue posible abrir tus archivos', getErrorMessage(error), 'error');
    }
  }, [showFeedbackModal]);

  const pickGalleryFiles = useCallback(async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        quality: 0.9,
        selectionLimit: 5,
      });

      if (result.canceled || !result.assets?.length) {
        return;
      }

      if (result.assets.some((asset) => !validateFileSize(asset.fileSize))) {
        showFeedbackModal('Archivo demasiado grande', 'Cada imagen no debe pesar mas de 10 MB.', 'error');
        return;
      }

      setSelectedGalleryFiles(result.assets.map((asset) => toUploadFile(asset)));
    } catch (error) {
      showFeedbackModal('No fue posible abrir tu galeria', getErrorMessage(error), 'error');
    }
  }, [showFeedbackModal]);

  const handleMenuSubmit = useCallback(async () => {
    if (!selectedMenuFile) {
      showFeedbackModal('Falta un archivo', 'Selecciona un archivo de menu para continuar.', 'error');
      return;
    }

    setIsSavingMenu(true);

    try {
      await uploadCommerceMenu(toUploadPayload(selectedMenuFile), {
        existingMenu: Boolean(menuDocument || establishment?.menu),
        existingGalleryCount: galleryItems.length,
      });

      setSelectedMenuFile(null);
      showFeedbackModal('Archivos guardados', 'Menu actualizado correctamente.', 'success');
      await loadScreen();
    } catch (error) {
      const authError = error as Error & { status?: number };
      if (authError?.status === 401) {
        await redirectToLogin();
        return;
      }

      showFeedbackModal('No se pudo guardar el menu', getErrorMessage(error), 'error');
    } finally {
      setIsSavingMenu(false);
    }
  }, [establishment?.menu, galleryItems.length, loadScreen, menuDocument, redirectToLogin, selectedMenuFile, showFeedbackModal]);

  const handleGallerySubmit = useCallback(async () => {
    if (!selectedGalleryFiles.length) {
      showFeedbackModal('Faltan imagenes', 'Selecciona al menos una foto para continuar.', 'error');
      return;
    }

    setIsSavingGallery(true);

    try {
      await uploadCommerceGalleryPhotos(selectedGalleryFiles.map((file) => toUploadPayload(file)));
      setSelectedGalleryFiles([]);
      showFeedbackModal('Fotos guardadas', 'Fotos agregadas correctamente.', 'success');
      await loadScreen();
    } catch (error) {
      const authError = error as Error & { status?: number };
      if (authError?.status === 401) {
        await redirectToLogin();
        return;
      }

      showFeedbackModal('No se pudo guardar las fotos', getErrorMessage(error), 'error');
    } finally {
      setIsSavingGallery(false);
    }
  }, [loadScreen, redirectToLogin, selectedGalleryFiles, showFeedbackModal]);

  const handleReplacePhoto = useCallback(async (documentId: string | number) => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.9,
      });

      if (result.canceled || !result.assets?.length) {
        return;
      }

      const asset = result.assets[0];

      if (!validateFileSize(asset.fileSize)) {
        showFeedbackModal('Archivo demasiado grande', 'La foto no debe pesar mas de 10 MB.', 'error');
        return;
      }

      setIsReplacingPhotoId(documentId);

      await replaceCommerceGalleryPhoto(documentId, toUploadPayload(toUploadFile(asset)));
      showFeedbackModal('Foto reemplazada', 'Foto reemplazada correctamente.', 'success');
      await loadScreen();
    } catch (error) {
      const authError = error as Error & { status?: number };
      if (authError?.status === 401) {
        await redirectToLogin();
        return;
      }

      showFeedbackModal('No se pudo reemplazar la foto', getErrorMessage(error), 'error');
    } finally {
      setIsReplacingPhotoId(null);
    }
  }, [loadScreen, redirectToLogin, showFeedbackModal]);

  const handleDeletePhoto = useCallback(async (documentId: string | number) => {
    setIsDeletingPhotoId(documentId);

    try {
      await deleteCommerceGalleryPhoto(documentId);
      showFeedbackModal('Foto eliminada', 'Foto eliminada correctamente.', 'success');
      await loadScreen();
    } catch (error) {
      const authError = error as Error & { status?: number };
      if (authError?.status === 401) {
        await redirectToLogin();
        return;
      }

      showFeedbackModal('No se pudo eliminar la foto', getErrorMessage(error), 'error');
    } finally {
      setIsDeletingPhotoId(null);
    }
  }, [loadScreen, redirectToLogin, showFeedbackModal]);

  if (isLoading || !commerceUser) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ImageBackground
          source={require('@/assets/img/fondos/fondo.png')}
          resizeMode="cover"
          style={styles.background}>
          <View style={styles.loaderCard}>
            <ActivityIndicator color={NezaPalette.primary} size="large" />
            <ThemedText style={styles.loaderText}>Cargando galeria...</ThemedText>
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
          <CommerceScreenShell activeRoute="/comercio/galeria" isClosingSession={isClosingSession} onLogout={handleCommerceLogout} user={commerceUser}>
            <View style={styles.heroCard}>
              <ThemedText style={styles.sectionEyebrow}>Galeria</ThemedText>
              <ThemedText style={styles.heroTitle}>Administra el contenido visual de tu negocio</ThemedText>
              <ThemedText style={styles.heroCopy}>
                Aqui puedes actualizar el menu y las fotos visibles del establecimiento para mantener una ficha atractiva y ordenada.
              </ThemedText>
            </View>

            <SectionCard eyebrow="Archivos principales" title="Menu del negocio">
              <View style={styles.uploadBlock}>
                <ThemedText style={styles.fieldLabel}>Menu</ThemedText>
                <Pressable onPress={pickMenuFile} style={styles.filePicker}>
                  <View style={styles.filePickerButton}>
                    <ThemedText style={styles.filePickerButtonText}>Seleccionar archivo</ThemedText>
                  </View>
                  <ThemedText numberOfLines={1} style={styles.filePickerValue}>
                    {selectedMenuFile?.fileName || 'Ningun archivo seleccionado'}
                  </ThemedText>
                </Pressable>
                <ThemedText style={styles.helperText}>
                  {menuDocument || establishment?.menu
                    ? 'Ya tienes un menu cargado.'
                    : 'Puedes cargar imagen o PDF con el menu actualizado.'}
                </ThemedText>
                <ThemedText style={styles.helperText}>{MAX_IMAGE_HELPER_TEXT}</ThemedText>
              </View>

              {menuFileUrl ? (
                <View style={styles.previewFrame}>
                  <View style={styles.previewHeader}>
                    <View style={styles.previewHeaderCopy}>
                      <ThemedText style={styles.sectionEyebrow}>Vista previa</ThemedText>
                      <ThemedText style={styles.previewFileName}>{menuPreviewName}</ThemedText>
                    </View>
                    <Pressable onPress={() => Linking.openURL(menuFileUrl)} style={styles.secondaryButton}>
                      <ThemedText style={styles.secondaryButtonText}>Abrir archivo</ThemedText>
                    </Pressable>
                  </View>
                  <MenuPreview url={menuFileUrl} />
                </View>
              ) : null}

              <Pressable disabled={isSavingMenu} onPress={handleMenuSubmit} style={styles.primaryButton}>
                <ThemedText style={styles.primaryButtonText}>{isSavingMenu ? 'Guardando...' : 'Guardar archivos'}</ThemedText>
              </Pressable>
            </SectionCard>

            <SectionCard eyebrow="Fotos actuales" title="Galeria del establecimiento">
              <View style={styles.countBadge}>
                <ThemedText style={styles.countBadgeText}>{galleryItems.length} foto(s)</ThemedText>
              </View>

              <View style={styles.galleryStack}>
                {(galleryItems.length
                  ? galleryItems
                  : [{ id: 'empty', title: 'Sin fotos', imageUrl: '' }]).map((item) => (
                  <View key={String(item.id)} style={styles.galleryCard}>
                    {item.imageUrl ? (
                      <Image source={{ uri: item.imageUrl }} style={styles.galleryImage} />
                    ) : (
                      <View style={styles.galleryEmpty}>
                        <ThemedText style={styles.galleryEmptyText}>Sin fotos</ThemedText>
                      </View>
                    )}

                    <View style={styles.galleryActions}>
                      {item.imageUrl ? (
                        <>
                          <Pressable
                            disabled={isReplacingPhotoId === item.id}
                            onPress={() => handleReplacePhoto(item.id)}
                            style={styles.secondaryButton}>
                            <ThemedText style={styles.secondaryButtonText}>
                              {isReplacingPhotoId === item.id ? 'Reemplazando...' : 'Reemplazar'}
                            </ThemedText>
                          </Pressable>
                          <ThemedText style={styles.helperText}>{MAX_IMAGE_HELPER_TEXT}</ThemedText>
                          <Pressable
                            disabled={isDeletingPhotoId === item.id}
                            onPress={() => handleDeletePhoto(item.id)}
                            style={styles.deleteButton}>
                            <ThemedText style={styles.deleteButtonText}>
                              {isDeletingPhotoId === item.id ? 'Eliminando...' : 'Eliminar'}
                            </ThemedText>
                          </Pressable>
                        </>
                      ) : null}
                    </View>
                  </View>
                ))}
              </View>
            </SectionCard>

            <SectionCard eyebrow="Agregar fotos" title="Subir nuevas imagenes">
              <Pressable onPress={pickGalleryFiles} style={styles.filePicker}>
                <View style={styles.filePickerButton}>
                  <ThemedText style={styles.filePickerButtonText}>Elegir archivos</ThemedText>
                </View>
                <ThemedText numberOfLines={1} style={styles.filePickerValue}>
                  {selectedGalleryFiles.length
                    ? `${selectedGalleryFiles.length} archivo(s) seleccionado(s)`
                    : 'Ningun archivo seleccionado'}
                </ThemedText>
              </Pressable>
              <ThemedText style={styles.helperText}>
                Puedes cargar hasta 5 fotos visibles para el establecimiento.
              </ThemedText>
              <ThemedText style={styles.helperText}>{MAX_IMAGE_HELPER_TEXT}</ThemedText>

              <Pressable disabled={isSavingGallery} onPress={handleGallerySubmit} style={styles.primaryButton}>
                <ThemedText style={styles.primaryButtonText}>{isSavingGallery ? 'Guardando...' : 'Guardar fotos'}</ThemedText>
              </Pressable>
            </SectionCard>

            <SectionCard eyebrow="Recomendaciones" title="Buenas practicas visuales">
              {[
                'Usa fotos bien iluminadas y en formato horizontal.',
                'Muestra fachada, interior y productos principales.',
                'Evita subir imagenes pixeladas o con exceso de texto.',
              ].map((item) => (
                <View key={item} style={styles.tipCard}>
                  <ThemedText style={styles.tipText}>{item}</ThemedText>
                </View>
              ))}
            </SectionCard>
          </CommerceScreenShell>
        </ScrollView>
        <CommerceBottomBar activeRoute="/comercio/galeria" />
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
  sectionEyebrow: {
    color: NezaPalette.gold,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  sectionTitle: {
    marginTop: 8,
    color: NezaPalette.text,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '900',
  },
  sectionBody: {
    marginTop: 14,
    gap: 12,
  },
  uploadBlock: {
    gap: 6,
  },
  fieldLabel: {
    color: '#4B3940',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  filePicker: {
    minHeight: 56,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EADDE2',
    backgroundColor: '#FCF9F8',
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  filePickerButton: {
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  filePickerButtonText: {
    color: NezaPalette.white,
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '800',
  },
  filePickerValue: {
    flex: 1,
    color: '#514148',
    fontSize: 13,
    lineHeight: 18,
  },
  helperText: {
    color: '#75666D',
    fontSize: 12,
    lineHeight: 20,
  },
  previewFrame: {
    overflow: 'hidden',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#EADDE2',
    backgroundColor: '#FFFAF8',
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0E4E8',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  previewHeaderCopy: {
    flex: 1,
    gap: 4,
  },
  previewFileName: {
    color: '#6F6166',
    fontSize: 14,
    lineHeight: 20,
  },
  menuImagePreview: {
    width: '100%',
    height: 280,
    resizeMode: 'contain',
    backgroundColor: NezaPalette.white,
  },
  menuWebView: {
    width: '100%',
    height: 320,
    backgroundColor: NezaPalette.white,
  },
  menuIframe: {
    width: '100%',
    height: 320,
    borderWidth: 0,
    backgroundColor: '#fff',
  },
  countBadge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    backgroundColor: '#E8F7EE',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  countBadgeText: {
    color: '#1F5A34',
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '800',
  },
  galleryStack: {
    gap: 14,
  },
  galleryCard: {
    overflow: 'hidden',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#F2E8EB',
    backgroundColor: '#FFFAF8',
  },
  galleryImage: {
    width: '100%',
    height: 220,
    resizeMode: 'cover',
    backgroundColor: '#F4ECEF',
  },
  galleryEmpty: {
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F4ECEF',
  },
  galleryEmptyText: {
    color: '#75666D',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
  galleryActions: {
    padding: 14,
    gap: 8,
    alignItems: 'flex-start',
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
  secondaryButton: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D8C4CB',
    paddingHorizontal: 14,
    backgroundColor: NezaPalette.white,
  },
  secondaryButtonText: {
    color: '#4B3940',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
  },
  deleteButton: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#F3C2D0',
    backgroundColor: '#FFF6F8',
    paddingHorizontal: 14,
  },
  deleteButtonText: {
    color: '#B42349',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
  },
  tipCard: {
    borderRadius: 20,
    backgroundColor: NezaPalette.white,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  tipText: {
    color: '#3D2A31',
    fontSize: 14,
    lineHeight: 22,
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
