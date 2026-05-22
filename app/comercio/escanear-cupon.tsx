import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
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
import { resolveFileUrl } from '@/constants/config';
import { NezaPalette } from '@/constants/theme';
import {
  type AuthUser,
  fetchCommerceProfile,
  getErrorMessage,
  getPrimaryCommerceEstablishment,
  logoutCommerce,
  redeemCommerceCoupon,
} from '@/services/explora-neza-api';

type FeedbackState = {
  type: 'success' | 'error' | '';
  message: string;
};

type AlertModalState = {
  visible: boolean;
  title: string;
  message: string;
  tone: 'success' | 'error' | 'info';
};

function isForeignCommerceCouponError(error: unknown) {
  const message = getErrorMessage(error).toLowerCase();
  const status = (error as Error & { status?: number })?.status;

  if (status === 403) {
    return true;
  }

  return (
    (message.includes('comercio') || message.includes('establecimiento')) &&
    (message.includes('no pertenece') ||
      message.includes('no corresponde') ||
      message.includes('distinto') ||
      message.includes('otro'))
  );
}

function isAlreadyRedeemedCouponError(error: unknown) {
  const message = getErrorMessage(error).toLowerCase();
  const status = (error as Error & { status?: number })?.status;

  if (status === 409) {
    return true;
  }

  return (
    (message.includes('ya') || message.includes('anteriormente')) &&
    (message.includes('usado') ||
      message.includes('canjeado') ||
      message.includes('redimido') ||
      message.includes('escaneado'))
  );
}

export default function CommerceCouponScannerScreen() {
  const [isLoading, setIsLoading] = useState(true);
  const [isClosingSession, setIsClosingSession] = useState(false);
  const [commerceUser, setCommerceUser] = useState<AuthUser | null>(null);
  const [establishment, setEstablishment] = useState<Record<string, any> | null>(null);
  const [manualCode, setManualCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasScanned, setHasScanned] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState>({
    type: '',
    message: '',
  });
  const [alertModal, setAlertModal] = useState<AlertModalState>({
    visible: false,
    title: '',
    message: '',
    tone: 'info',
  });
  const [permission, requestPermission] = useCameraPermissions();

  const redirectToLogin = useCallback(async () => {
    await logoutCommerce();
    router.replace('/auth/comercios/login');
  }, []);

  const loadScreen = useCallback(async () => {
    setIsLoading(true);

    try {
      const profile = await fetchCommerceProfile();
      setCommerceUser(profile);
      setEstablishment(getPrimaryCommerceEstablishment(profile));
    } catch (error) {
      const authError = error as Error & { status?: number };

      if (authError?.status === 401) {
        await redirectToLogin();
        return;
      }

      setFeedback({
        type: 'error',
        message: getErrorMessage(error) || 'No fue posible cargar la informacion del comercio.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [redirectToLogin]);

  useFocusEffect(
    useCallback(() => {
      loadScreen();
    }, [loadScreen])
  );

  useEffect(() => {
    requestPermission();
  }, [requestPermission]);

  const establishmentLogoUrl = useMemo(
    () => resolveFileUrl(establishment?.logo),
    [establishment?.logo]
  );

  const handleRedeemCoupon = useCallback(
    async (rawCode: string) => {
      const normalizedCode = String(rawCode || '').trim().toUpperCase();

      if (!normalizedCode) {
        setFeedback({
          type: 'error',
          message: 'Captura el codigo manual.',
        });
        return;
      }

      setIsSubmitting(true);
      setFeedback({
        type: '',
        message: '',
      });

      try {
        const result = await redeemCommerceCoupon(normalizedCode);
        setManualCode('');
        setHasScanned(true);
        setFeedback({
          type: 'success',
          message: result.message || 'Cupon usado correctamente.',
        });
      } catch (error) {
        const authError = error as Error & { status?: number };

        if (authError?.status === 401) {
          await redirectToLogin();
          return;
        }

        setHasScanned(false);

        if (isForeignCommerceCouponError(error)) {
          setAlertModal({
            visible: true,
            title: 'Cupon de otro comercio',
            message: 'Este codigo QR no pertenece a tu establecimiento. Verifica que el cliente muestre un cupon emitido para tu comercio.',
            tone: 'error',
          });
        } else if (isAlreadyRedeemedCouponError(error)) {
          setAlertModal({
            visible: true,
            title: 'Cupon ya usado',
            message: 'Este codigo ya fue escaneado o redimido anteriormente. Pide al cliente revisar si el beneficio ya se aplico.',
            tone: 'error',
          });
        }

        setFeedback({
          type: 'error',
          message: getErrorMessage(error) || 'No fue posible usar el cupon.',
        });
      } finally {
        setIsSubmitting(false);
      }
    },
    [redirectToLogin]
  );

  const handleBarcodeScanned = useCallback(
    ({ data }: { data: string }) => {
      if (hasScanned || isSubmitting || !data?.trim()) {
        return;
      }

      void handleRedeemCoupon(data);
    },
    [handleRedeemCoupon, hasScanned, isSubmitting]
  );

  const handleResetScanner = useCallback(() => {
    setHasScanned(false);
    setFeedback({
      type: '',
      message: '',
    });
  }, []);

  const handleCommerceLogout = useCallback(async () => {
    setIsClosingSession(true);

    try {
      await redirectToLogin();
    } finally {
      setIsClosingSession(false);
    }
  }, [redirectToLogin]);

  if (isLoading || !commerceUser) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ImageBackground
          source={require('@/assets/img/fondos/fondo.png')}
          resizeMode="cover"
          style={styles.background}>
          <View style={styles.loaderCard}>
            <ActivityIndicator color={NezaPalette.white} size="large" />
            <ThemedText style={styles.loaderText}>Cargando escaner de cupones...</ThemedText>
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
            activeRoute="/comercio/escanear-cupon"
            isClosingSession={isClosingSession}
            onLogout={handleCommerceLogout}
            user={commerceUser}>
            <View style={styles.pageCard}>
              <View style={styles.heroCard}>
                <ThemedText style={styles.heroEyebrow}>Escanear cupon</ThemedText>
                <ThemedText style={styles.heroTitle}>Valida beneficios desde caja</ThemedText>
                <ThemedText style={styles.heroDescription}>
                  Escanea el QR del cliente o captura el codigo manual para redimir el cupon al momento.
                </ThemedText>
              </View>

              <View style={styles.contentGrid}>
                <View style={styles.scannerPanel}>
                  <View style={styles.establishmentCard}>
                    <View style={styles.logoWrap}>
                      {establishmentLogoUrl ? (
                        <Image source={{ uri: establishmentLogoUrl }} style={styles.logoImage} />
                      ) : (
                        <ThemedText style={styles.logoFallbackText}>
                          {(establishment?.nombre_est || 'NG').slice(0, 2).toUpperCase()}
                        </ThemedText>
                      )}
                    </View>

                    <View style={styles.establishmentCopy}>
                      <ThemedText style={styles.establishmentEyebrow}>Establecimiento</ThemedText>
                      <ThemedText style={styles.establishmentTitle}>
                        {establishment?.nombre_est || 'Tu comercio'}
                      </ThemedText>
                      <ThemedText style={styles.establishmentSubtitle}>
                        Escaner listo para redimir cupones.
                      </ThemedText>
                    </View>
                  </View>

                  <View style={styles.cameraCard}>
                    <View style={styles.cameraHeader}>
                      <ThemedText style={styles.cameraEyebrow}>Camara activa</ThemedText>
                      <View
                        style={[
                          styles.statusPill,
                          hasScanned ? styles.statusPillSuccess : styles.statusPillIdle,
                        ]}>
                        <ThemedText
                          style={[
                            styles.statusPillText,
                            hasScanned ? styles.statusPillTextSuccess : styles.statusPillTextIdle,
                          ]}>
                          {isSubmitting ? 'Validando...' : hasScanned ? 'Canjeado' : 'Esperando QR'}
                        </ThemedText>
                      </View>
                    </View>

                    <View style={styles.scannerViewport}>
                      {permission?.granted ? (
                        <CameraView
                          barcodeScannerSettings={{
                            barcodeTypes: ['qr'],
                          }}
                          facing="back"
                          onBarcodeScanned={
                            hasScanned || isSubmitting ? undefined : handleBarcodeScanned
                          }
                          style={styles.cameraPreview}
                        />
                      ) : (
                        <View style={styles.permissionState}>
                          <MaterialIcons color="#FFD175" name="photo-camera" size={54} />
                          <ThemedText style={styles.permissionText}>
                            Permite acceso a la camara para escanear el QR del cliente.
                          </ThemedText>
                          <Pressable onPress={requestPermission} style={styles.permissionButton}>
                            <ThemedText style={styles.permissionButtonText}>Permitir camara</ThemedText>
                          </Pressable>
                        </View>
                      )}

                      <View pointerEvents="none" style={styles.scannerFrame}>
                        <View style={styles.scannerCornerTopLeft} />
                        <View style={styles.scannerCornerTopRight} />
                        <View style={styles.scannerCornerBottomLeft} />
                        <View style={styles.scannerCornerBottomRight} />
                      </View>
                    </View>

                    <ThemedText style={styles.scannerHelper}>
                      {hasScanned
                        ? 'El ultimo codigo ya se proceso. Reinicia el escaner para validar otro cupon.'
                        : 'Apunta la camara al QR del cupon para usarlo automaticamente.'}
                    </ThemedText>

                    <Pressable
                      disabled={isSubmitting}
                      onPress={handleResetScanner}
                      style={[styles.secondaryButton, isSubmitting ? styles.buttonDisabled : null]}>
                      <ThemedText style={styles.secondaryButtonText}>Escanear otro cupon</ThemedText>
                    </Pressable>
                  </View>
                </View>

                <View style={styles.sidePanel}>
                  <View style={styles.manualCard}>
                    <ThemedText style={styles.manualEyebrow}>Captura manual</ThemedText>
                    <ThemedText style={styles.manualTitle}>Usa el codigo si el QR no responde</ThemedText>
                    <TextInput
                      autoCapitalize="characters"
                      onChangeText={(value) => {
                        setManualCode(value.toUpperCase());

                        if (feedback.message) {
                          setFeedback({
                            type: '',
                            message: '',
                          });
                        }
                      }}
                      placeholder="Capturar codigo manual"
                      placeholderTextColor="#9D8D92"
                      style={styles.manualInput}
                      value={manualCode}
                    />

                    <Pressable
                      disabled={isSubmitting}
                      onPress={() => {
                        setHasScanned(false);
                        void handleRedeemCoupon(manualCode);
                      }}
                      style={[styles.primaryButton, isSubmitting ? styles.buttonDisabled : null]}>
                      {isSubmitting ? (
                        <ActivityIndicator color={NezaPalette.white} size="small" />
                      ) : (
                        <ThemedText style={styles.primaryButtonText}>Usar cupon</ThemedText>
                      )}
                    </Pressable>
                  </View>

                  <View style={styles.infoCard}>
                    <ThemedText style={styles.infoEyebrow}>Operacion</ThemedText>
                    <ThemedText style={styles.infoText}>
                      Cada redencion valida el codigo unico contra el backend del comercio y devuelve el resultado en tiempo real.
                    </ThemedText>
                  </View>

                  <View style={styles.infoCard}>
                    <ThemedText style={styles.infoEyebrow}>Respaldo manual</ThemedText>
                    <ThemedText style={styles.infoText}>
                      Si la camara no esta disponible o el QR viene dañado, puedes usar el mismo flujo con el codigo capturado.
                    </ThemedText>
                  </View>
                </View>
              </View>

              {feedback.message ? (
                <View
                  style={[
                    styles.feedbackCard,
                    feedback.type === 'success' ? styles.feedbackCardSuccess : styles.feedbackCardError,
                  ]}>
                  <ThemedText
                    style={[
                      styles.feedbackText,
                      feedback.type === 'success' ? styles.feedbackTextSuccess : styles.feedbackTextError,
                    ]}>
                    {feedback.message}
                  </ThemedText>
                </View>
              ) : null}
            </View>
          </CommerceScreenShell>
        </ScrollView>
        <CommerceBottomBar activeRoute="/comercio/escanear-cupon" />

        <Modal
          animationType="fade"
          onRequestClose={() =>
            setAlertModal((current) => ({
              ...current,
              visible: false,
            }))
          }
          transparent
          visible={alertModal.visible}>
          <View style={styles.modalBackdrop}>
            <View style={styles.alertCard}>
              <View
                style={[
                  styles.alertIconWrap,
                  alertModal.tone === 'success'
                    ? styles.alertIconSuccess
                    : alertModal.tone === 'error'
                      ? styles.alertIconError
                      : styles.alertIconInfo,
                ]}>
                <ThemedText style={styles.alertIconText}>
                  {alertModal.tone === 'success' ? 'OK' : alertModal.tone === 'error' ? '!' : 'i'}
                </ThemedText>
              </View>
              <ThemedText style={styles.alertTitle}>{alertModal.title}</ThemedText>
              <ThemedText style={styles.alertMessage}>{alertModal.message}</ThemedText>
              <Pressable
                onPress={() =>
                  setAlertModal((current) => ({
                    ...current,
                    visible: false,
                  }))
                }
                style={[styles.primaryButton, styles.alertButton]}>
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
    backgroundColor: '#120B0F',
  },
  background: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 120,
  },
  loaderCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 24,
  },
  loaderText: {
    color: NezaPalette.white,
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
    gap: 18,
    padding: 22,
  },
  scannerPanel: {
    gap: 18,
  },
  sidePanel: {
    gap: 14,
  },
  establishmentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 28,
    backgroundColor: '#FFFAF7',
    padding: 18,
  },
  logoWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: NezaPalette.white,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  logoFallbackText: {
    color: NezaPalette.primary,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '900',
  },
  establishmentCopy: {
    flex: 1,
    gap: 2,
  },
  establishmentEyebrow: {
    color: '#8D6B10',
    fontSize: 12,
    lineHeight: 15,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  establishmentTitle: {
    color: '#23171C',
    fontSize: 18,
    lineHeight: 23,
    fontWeight: '900',
  },
  establishmentSubtitle: {
    color: '#756269',
    fontSize: 13,
    lineHeight: 18,
  },
  cameraCard: {
    borderRadius: 30,
    backgroundColor: '#1A1014',
    padding: 18,
    gap: 14,
  },
  cameraHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  cameraEyebrow: {
    color: '#FFD175',
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.4,
  },
  statusPill: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  statusPillIdle: {
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  statusPillSuccess: {
    backgroundColor: '#ECF8F0',
  },
  statusPillText: {
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '800',
  },
  statusPillTextIdle: {
    color: NezaPalette.white,
  },
  statusPillTextSuccess: {
    color: '#256C41',
  },
  scannerViewport: {
    overflow: 'hidden',
    borderRadius: 24,
    backgroundColor: '#090507',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraPreview: {
    ...StyleSheet.absoluteFillObject,
  },
  permissionState: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
  },
  permissionText: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
  },
  permissionButton: {
    borderRadius: 999,
    backgroundColor: '#FFD175',
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  permissionButtonText: {
    color: '#6F4F00',
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '900',
  },
  scannerFrame: {
    position: 'absolute',
    width: '68%',
    aspectRatio: 1,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255,209,117,0.28)',
  },
  scannerCornerTopLeft: {
    position: 'absolute',
    top: -1,
    left: -1,
    width: 42,
    height: 42,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderColor: '#FFD175',
    borderTopLeftRadius: 24,
  },
  scannerCornerTopRight: {
    position: 'absolute',
    top: -1,
    right: -1,
    width: 42,
    height: 42,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderColor: '#FFD175',
    borderTopRightRadius: 24,
  },
  scannerCornerBottomLeft: {
    position: 'absolute',
    bottom: -1,
    left: -1,
    width: 42,
    height: 42,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderColor: '#FFD175',
    borderBottomLeftRadius: 24,
  },
  scannerCornerBottomRight: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 42,
    height: 42,
    borderRightWidth: 4,
    borderBottomWidth: 4,
    borderColor: '#FFD175',
    borderBottomRightRadius: 24,
  },
  scannerHelper: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 14,
    lineHeight: 24,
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
  secondaryButton: {
    minHeight: 48,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  secondaryButtonText: {
    color: NezaPalette.white,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  manualCard: {
    borderRadius: 28,
    borderWidth: 1,
    borderColor: '#F0E4E8',
    backgroundColor: '#FFFFFF',
    padding: 18,
    gap: 12,
  },
  manualEyebrow: {
    color: '#8D6B10',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  manualTitle: {
    color: '#23171C',
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '900',
  },
  manualInput: {
    minHeight: 52,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#EADDE2',
    backgroundColor: '#FCF9F8',
    paddingHorizontal: 18,
    color: '#24181D',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  infoCard: {
    borderRadius: 24,
    backgroundColor: '#FAF5F7',
    padding: 16,
  },
  infoEyebrow: {
    color: NezaPalette.primary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  infoText: {
    marginTop: 10,
    color: '#6F6166',
    fontSize: 14,
    lineHeight: 24,
  },
  feedbackCard: {
    marginHorizontal: 22,
    marginBottom: 22,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  feedbackCardSuccess: {
    backgroundColor: '#EEF9F0',
    borderWidth: 1,
    borderColor: '#D8EFD9',
  },
  feedbackCardError: {
    backgroundColor: '#FFF6F8',
    borderWidth: 1,
    borderColor: '#F2C6D1',
  },
  feedbackText: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  feedbackTextSuccess: {
    color: '#256C41',
  },
  feedbackTextError: {
    color: '#A3264C',
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(29,17,22,0.62)',
    paddingHorizontal: 18,
  },
  alertCard: {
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
  alertIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  alertIconSuccess: {
    backgroundColor: '#EAF8EE',
  },
  alertIconError: {
    backgroundColor: '#FCECEF',
  },
  alertIconInfo: {
    backgroundColor: '#EEF3FB',
  },
  alertIconText: {
    color: '#23171C',
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '900',
  },
  alertTitle: {
    color: '#23171C',
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '900',
    textAlign: 'center',
  },
  alertMessage: {
    marginTop: 10,
    color: '#6F6166',
    fontSize: 15,
    lineHeight: 24,
    textAlign: 'center',
  },
  alertButton: {
    marginTop: 18,
    minWidth: 132,
  },
});
