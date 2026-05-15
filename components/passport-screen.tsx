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

import { ThemedText } from '@/components/themed-text';
import { NezaPalette } from '@/constants/theme';
import {
  type PassportData,
  type PassportStamp,
  clearUserSession,
  getActivePassport,
  getAuthToken,
  getErrorMessage,
  hasUserSession,
  sealPassportStamp,
  subscribeSessionChange,
} from '@/services/explora-neza-api';

const fondoPattern = require('@/assets/img/fondos/fondo.png');
const selloIcon = require('@/assets/img/iconos/sello.png');

const emptyPassport: PassportData = {
  route: null,
  stats: {
    visitedCount: 0,
    totalCount: 0,
    progressPercentage: 0,
    completed: false,
    completedAt: '',
  },
  stamps: [],
};

type AlertState = {
  visible: boolean;
  tone: 'success' | 'error';
  eyebrow: string;
  title: string;
  message: string;
};

function PassportProgressCard({ passport }: { passport: PassportData }) {
  const percent =
    passport.stats.totalCount > 0
      ? Math.round((passport.stats.visitedCount / passport.stats.totalCount) * 100)
      : Math.round(passport.stats.progressPercentage || 0);
  const clampedPercent = Math.max(0, Math.min(100, percent));

  return (
    <View style={styles.progressCard}>
      <View style={styles.progressHeader}>
        <View style={styles.progressCopy}>
          <ThemedText style={styles.progressTitle}>Mi Pasaporte</ThemedText>
          <ThemedText style={styles.progressSubtitle}>Porcentaje de Exploracion</ThemedText>
        </View>

        <View style={styles.levelPill}>
          <ThemedText style={styles.levelPillText}>
            {passport.stats.completed ? 'Completado' : 'En ruta'}
          </ThemedText>
        </View>
      </View>

      <View style={styles.percentRow}>
        <ThemedText style={styles.percentValue}>{clampedPercent}%</ThemedText>
        <ThemedText style={styles.percentLabel}>Completado</ThemedText>
      </View>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${clampedPercent}%` }]} />
      </View>

      <ThemedText style={styles.placeCount}>
        {passport.stats.visitedCount}/{passport.stats.totalCount} lugares
      </ThemedText>
    </View>
  );
}

function RouteMapCallout() {
  return (
    <View style={styles.mapCallout}>
      <View style={styles.calloutCircleTop} />
      <View style={styles.calloutRingBottom} />

      <View style={styles.calloutContent}>
        <ThemedText style={styles.calloutEyebrow}>Ruta Gastronomica</ThemedText>
        <ThemedText style={styles.calloutTitle}>Explora el mapa de la ruta</ThemedText>
        <ThemedText style={styles.calloutText}>
          Consulta ubicaciones, planea tu recorrido y descubre los puntos destacados de la ruta
          gastronomica en Neza.
        </ThemedText>

        <Pressable onPress={() => router.push('/ruta-gastronomica/mapa')} style={styles.mapButton}>
          <ThemedText style={styles.mapButtonText}>Ir al mapa</ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

function StampCard({ stamp, index }: { stamp: PassportStamp; index: number }) {
  const isUnlocked = stamp.status === 'visitado';

  return (
    <View style={[styles.stampCard, !isUnlocked ? styles.stampCardLocked : null]}>
      <View style={styles.stampIconWrap}>
        <View style={[styles.stampOctagon, isUnlocked ? styles.stampOctagonUnlocked : null]}>
          {stamp.logoUrl ? (
            <Image source={{ uri: stamp.logoUrl }} style={styles.stampLogo} />
          ) : (
            <MaterialIcons
              color={isUnlocked ? '#FFFFFF' : '#B9ADB1'}
              name={index % 2 === 0 ? 'restaurant' : 'storefront'}
              size={24}
            />
          )}
        </View>
      </View>

      <ThemedText numberOfLines={2} style={[styles.stampName, !isUnlocked ? styles.stampNameLocked : null]}>
        {stamp.name}
      </ThemedText>
      <ThemedText style={[styles.stampDetail, !isUnlocked ? styles.stampDetailLocked : null]}>
        {stamp.detail}
      </ThemedText>
    </View>
  );
}

function SealModal({
  visible,
  isSubmitting,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (token: string) => void;
}) {
  const [manualToken, setManualToken] = useState('');
  const [permission, requestPermission] = useCameraPermissions();
  const [hasScanned, setHasScanned] = useState(false);

  useEffect(() => {
    if (!visible) {
      setManualToken('');
      setHasScanned(false);
    }
  }, [visible]);

  useEffect(() => {
    if (visible && !permission?.granted) {
      requestPermission();
    }
  }, [permission?.granted, requestPermission, visible]);

  const handleBarcodeScanned = useCallback(
    ({ data }: { data: string }) => {
      if (hasScanned || !data?.trim()) {
        return;
      }

      setHasScanned(true);
      onSubmit(data.trim());
    },
    [hasScanned, onSubmit]
  );

  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <Pressable style={styles.modalBackdropPressable} onPress={onClose} />
        <View style={styles.sealModalCard}>
          <View style={styles.modalHeader}>
            <View>
              <ThemedText style={styles.modalEyebrow}>Sellar pasaporte</ThemedText>
              <ThemedText style={styles.modalTitle}>Escanear QR</ThemedText>
            </View>
            <Pressable onPress={onClose} style={styles.modalCloseButton}>
              <MaterialIcons color={NezaPalette.primary} name="close" size={24} />
            </Pressable>
          </View>

          <View style={styles.scannerPlaceholder}>
            {permission?.granted ? (
              <CameraView
                barcodeScannerSettings={{
                  barcodeTypes: ['qr'],
                }}
                facing="back"
                onBarcodeScanned={hasScanned || isSubmitting ? undefined : handleBarcodeScanned}
                style={styles.cameraPreview}
              />
            ) : (
              <View style={styles.cameraPermissionState}>
                <MaterialIcons color="#FFD175" name="photo-camera" size={58} />
                <ThemedText style={styles.cameraPermissionText}>
                  Permite acceso a la camara para escanear el QR.
                </ThemedText>
                <Pressable onPress={requestPermission} style={styles.cameraPermissionButton}>
                  <ThemedText style={styles.cameraPermissionButtonText}>Permitir camara</ThemedText>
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

          <ThemedText style={styles.scannerStatus}>
            {permission?.granted
              ? 'Apunta la camara al QR del establecimiento.'
              : 'Tambien puedes capturar el token manualmente.'}
          </ThemedText>

          <View style={styles.manualBox}>
            <ThemedText style={styles.manualEyebrow}>Prueba manual</ThemedText>
            <TextInput
              autoCapitalize="none"
              onChangeText={setManualToken}
              placeholder="Ingresa token o QR manual"
              placeholderTextColor="#9D8D92"
              style={styles.manualInput}
              value={manualToken}
            />
            <Pressable
              disabled={isSubmitting || !manualToken.trim()}
              onPress={() => onSubmit(manualToken)}
              style={[styles.validateButton, !manualToken.trim() || isSubmitting ? styles.validateButtonDisabled : null]}>
              {isSubmitting ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <ThemedText style={styles.validateButtonText}>Validar token</ThemedText>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function PassportAlert({ alert, onClose }: { alert: AlertState; onClose: () => void }) {
  if (!alert.visible) {
    return null;
  }

  const isSuccess = alert.tone === 'success';

  return (
    <Modal animationType="fade" transparent visible={alert.visible} onRequestClose={onClose}>
      <View style={styles.alertBackdrop}>
        <Pressable style={styles.modalBackdropPressable} onPress={onClose} />
        <View style={styles.alertCard}>
          <View style={[styles.alertIconOuter, isSuccess ? styles.alertIconOuterSuccess : styles.alertIconOuterError]}>
            <View style={[styles.alertIconInner, isSuccess ? styles.alertIconInnerSuccess : styles.alertIconInnerError]}>
              {isSuccess ? (
                <Image source={selloIcon} style={styles.alertSealIcon} />
              ) : (
                <ThemedText style={styles.alertBang}>!</ThemedText>
              )}
            </View>
          </View>

          <ThemedText style={[styles.alertEyebrow, !isSuccess ? styles.alertEyebrowError : null]}>
            {alert.eyebrow}
          </ThemedText>
          <ThemedText style={styles.alertTitle}>{alert.title}</ThemedText>
          <ThemedText style={styles.alertMessage}>{alert.message}</ThemedText>

          <Pressable onPress={onClose} style={styles.alertButton}>
            <ThemedText style={styles.alertButtonText}>{isSuccess ? 'Continuar' : 'Entendido'}</ThemedText>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

export function PassportScreen() {
  const [sessionEnabled, setSessionEnabled] = useState<boolean | null>(null);
  const [isLoadingPassport, setIsLoadingPassport] = useState(true);
  const [passport, setPassport] = useState<PassportData>(emptyPassport);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isSealing, setIsSealing] = useState(false);
  const [alert, setAlert] = useState<AlertState>({
    visible: false,
    tone: 'success',
    eyebrow: '',
    title: '',
    message: '',
  });

  const routeId = passport.route?.id;

  const refreshPassport = useCallback(async () => {
    const [hasSession, token] = await Promise.all([hasUserSession(), getAuthToken()]);
    setSessionEnabled(hasSession);

    if (!hasSession || !token) {
      setPassport(emptyPassport);
      setIsLoadingPassport(false);
      return;
    }

    setIsLoadingPassport(true);

    try {
      const data = await getActivePassport(token);
      setPassport(data);
    } catch (error) {
      const message = getErrorMessage(error);

      if (/unauthenticated|no autenticado|401/i.test(message)) {
        await clearUserSession();
        setSessionEnabled(false);
        setPassport(emptyPassport);
        setIsLoadingPassport(false);
        return;
      }

      setPassport(emptyPassport);
      setAlert({
        visible: true,
        tone: 'error',
        eyebrow: 'Pasaporte',
        title: 'No se pudo cargar',
        message,
      });
    } finally {
      setIsLoadingPassport(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshPassport();
    }, [refreshPassport])
  );

  useEffect(() => {
    return subscribeSessionChange(() => {
      refreshPassport();
    });
  }, [refreshPassport]);

  const firstVisibleStamps = useMemo(() => passport.stamps.slice(0, 6), [passport.stamps]);

  const handleTokenDetected = useCallback(
    async (rawToken: string) => {
      const normalizedToken = rawToken.trim();
      const token = await getAuthToken();

      if (!routeId) {
        setIsScannerOpen(false);
        setAlert({
          visible: true,
          tone: 'error',
          eyebrow: 'Ruta no disponible',
          title: 'No se puede sellar',
          message: 'No se encontro una ruta activa para registrar este sello.',
        });
        return;
      }

      if (!normalizedToken) {
        return;
      }

      setIsSealing(true);

      try {
        const previousStamps = passport.stamps;
        const nextPassport = await sealPassportStamp(routeId, normalizedToken, token);
        const nextStamps = nextPassport.stamps;
        const unlockedStamp = nextStamps.find((stamp) => {
          const currentStamp = previousStamps.find(
            (current) => current.establishmentId === stamp.establishmentId
          );

          return currentStamp?.status !== 'visitado' && stamp.status === 'visitado';
        });

        setPassport({
          ...nextPassport,
          route: nextPassport.route || passport.route,
        });
        setIsScannerOpen(false);
        setAlert({
          visible: true,
          tone: 'success',
          eyebrow: 'Sello desbloqueado',
          title: 'Listo',
          message: `El establecimiento ${unlockedStamp?.name || 'visitado'} ya fue agregado a tu pasaporte.`,
        });
      } catch (error) {
        setIsScannerOpen(false);
        setAlert({
          visible: true,
          tone: 'error',
          eyebrow: 'Validacion',
          title: 'No se pudo registrar',
          message: getErrorMessage(error),
        });
      } finally {
        setIsSealing(false);
      }
    },
    [passport, routeId]
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ImageBackground source={fondoPattern} resizeMode="cover" style={styles.background}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View
            pointerEvents={sessionEnabled ? 'auto' : 'none'}
            style={[styles.passportContent, sessionEnabled === false ? styles.disabledContent : null]}>
            <PassportProgressCard passport={passport} />

            {passport.route ? (
              <View style={styles.routeCard}>
                <ThemedText style={styles.routeEyebrow}>Ruta actual</ThemedText>
                <ThemedText style={styles.routeTitle}>{passport.route.name}</ThemedText>
                <ThemedText style={styles.routeDescription}>{passport.route.description}</ThemedText>
              </View>
            ) : null}

            <RouteMapCallout />

            {isLoadingPassport ? (
              <View style={styles.loadingCard}>
                <ActivityIndicator color={NezaPalette.primary} size="small" />
                <ThemedText style={styles.loadingText}>Cargando tu pasaporte...</ThemedText>
              </View>
            ) : null}

            <View style={styles.stampsSection}>
              <View style={styles.stampsHeader}>
                <ThemedText style={styles.stampsTitle}>Tus Sellos</ThemedText>
                <Pressable onPress={() => router.push('/ruta-gastronomica/mapa')}>
                  <ThemedText style={styles.stampsLink}>Ver todos</ThemedText>
                </Pressable>
              </View>

              {firstVisibleStamps.length ? (
                <View style={styles.stampsGrid}>
                  {firstVisibleStamps.map((stamp, index) => (
                    <StampCard key={`${stamp.establishmentId}-${stamp.name}-${index}`} stamp={stamp} index={index} />
                  ))}
                </View>
              ) : (
                <View style={styles.emptyStampsCard}>
                  <ThemedText style={styles.emptyStampsText}>
                    Aun no hay establecimientos disponibles en la ruta.
                  </ThemedText>
                </View>
              )}
            </View>
          </View>
        </ScrollView>

        {sessionEnabled ? (
          <Pressable onPress={() => setIsScannerOpen(true)} style={styles.floatingSealButton}>
            <Image source={selloIcon} style={styles.floatingSealIcon} />
            <ThemedText style={styles.floatingSealText}>Sellar</ThemedText>
          </Pressable>
        ) : null}

        {sessionEnabled === false ? (
          <View style={styles.lockOverlay}>
            <View style={styles.lockCard}>
              <ThemedText style={styles.lockEyebrow}>Acceso requerido</ThemedText>
              <ThemedText style={styles.lockTitle}>Tienes que iniciar sesion para ver tu pasaporte</ThemedText>
              <ThemedText style={styles.lockDescription}>
                Entra con tu cuenta para consultar tus sellos, progreso y desbloquear nuevas visitas.
              </ThemedText>
              <Pressable onPress={() => router.push('/auth/login')} style={styles.lockButton}>
                <ThemedText style={styles.lockButtonText}>Ir a iniciar sesion</ThemedText>
              </Pressable>
            </View>
          </View>
        ) : null}

        <SealModal
          isSubmitting={isSealing}
          onClose={() => setIsScannerOpen(false)}
          onSubmit={handleTokenDetected}
          visible={Boolean(sessionEnabled && isScannerOpen)}
        />
        <PassportAlert
          alert={alert}
          onClose={() =>
            setAlert((current) => ({
              ...current,
              visible: false,
            }))
          }
        />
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
    paddingHorizontal: 16,
    paddingTop: 26,
    paddingBottom: 140,
  },
  passportContent: {
    gap: 26,
  },
  disabledContent: {
    opacity: 0.34,
  },
  progressCard: {
    borderRadius: 28,
    backgroundColor: '#F5D9D7',
    padding: 20,
    shadowColor: '#611232',
    shadowOpacity: 0.08,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 5,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 14,
  },
  progressCopy: {
    flex: 1,
  },
  progressTitle: {
    color: '#611232',
    fontSize: 34,
    lineHeight: 37,
    fontWeight: '900',
  },
  progressSubtitle: {
    marginTop: 12,
    maxWidth: 190,
    color: '#6E5A61',
    fontSize: 16,
    lineHeight: 24,
  },
  levelPill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    backgroundColor: '#FFC25A',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  levelPillText: {
    color: '#7A4E00',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  percentRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
    marginTop: 22,
  },
  percentValue: {
    color: '#611232',
    fontSize: 58,
    lineHeight: 60,
    fontWeight: '900',
  },
  percentLabel: {
    marginBottom: 7,
    color: '#9B6200',
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '800',
  },
  progressTrack: {
    marginTop: 24,
    height: 20,
    overflow: 'hidden',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.52)',
  },
  progressFill: {
    height: '100%',
    minWidth: 4,
    borderRadius: 999,
    backgroundColor: '#9F194F',
  },
  placeCount: {
    marginTop: 12,
    color: '#6E5A61',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  },
  routeCard: {
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.65)',
    backgroundColor: 'rgba(255,255,255,0.94)',
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  routeEyebrow: {
    color: NezaPalette.primary,
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '800',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  routeTitle: {
    marginTop: 10,
    color: '#23171C',
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '900',
  },
  routeDescription: {
    marginTop: 10,
    color: '#6F6166',
    fontSize: 14,
    lineHeight: 24,
  },
  mapCallout: {
    overflow: 'hidden',
    borderRadius: 28,
    backgroundColor: NezaPalette.primary,
    padding: 24,
    shadowColor: NezaPalette.primary,
    shadowOpacity: 0.16,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
    elevation: 7,
  },
  calloutCircleTop: {
    position: 'absolute',
    top: -22,
    right: -22,
    width: 142,
    height: 142,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  calloutRingBottom: {
    position: 'absolute',
    right: 36,
    bottom: -34,
    width: 118,
    height: 118,
    borderRadius: 999,
    borderWidth: 18,
    borderColor: 'rgba(255,209,117,0.3)',
  },
  calloutContent: {
    position: 'relative',
    zIndex: 2,
  },
  calloutEyebrow: {
    color: '#FFD175',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
  calloutTitle: {
    marginTop: 12,
    color: '#FFFFFF',
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '900',
  },
  calloutText: {
    marginTop: 12,
    color: 'rgba(255,255,255,0.84)',
    fontSize: 15,
    lineHeight: 24,
  },
  mapButton: {
    alignSelf: 'flex-start',
    marginTop: 22,
    borderRadius: 999,
    backgroundColor: '#FFD175',
    paddingHorizontal: 22,
    paddingVertical: 12,
  },
  mapButtonText: {
    color: '#6F4F00',
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '900',
  },
  loadingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    padding: 20,
  },
  loadingText: {
    color: '#7A6870',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  stampsSection: {
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.96)',
    padding: 20,
  },
  stampsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 18,
  },
  stampsTitle: {
    color: '#1F1318',
    fontSize: 27,
    lineHeight: 32,
    fontWeight: '900',
  },
  stampsLink: {
    color: NezaPalette.primary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
  },
  stampsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  stampCard: {
    width: '45.8%',
    minHeight: 194,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 18,
    borderWidth: 1,
    borderColor: 'rgba(97,18,50,0.04)',
  },
  stampCardLocked: {
    backgroundColor: '#FCF8F8',
    opacity: 0.55,
  },
  stampIconWrap: {
    width: 66,
    height: 66,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stampOctagon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E7DDE0',
    transform: [{ rotate: '45deg' }],
  },
  stampOctagonUnlocked: {
    backgroundColor: NezaPalette.primary,
  },
  stampLogo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    transform: [{ rotate: '-45deg' }],
  },
  stampName: {
    marginTop: 13,
    color: '#221418',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  stampNameLocked: {
    color: '#75666C',
  },
  stampDetail: {
    marginTop: 8,
    color: '#8D7C83',
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
  stampDetailLocked: {
    color: '#A99AA0',
  },
  emptyStampsCard: {
    borderRadius: 24,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#D8C7CC',
    backgroundColor: '#FFFAF9',
    paddingHorizontal: 20,
    paddingVertical: 28,
  },
  emptyStampsText: {
    color: '#5E4B52',
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  floatingSealButton: {
    position: 'absolute',
    right: 18,
    bottom: 124,
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: NezaPalette.gold,
    shadowColor: NezaPalette.gold,
    shadowOpacity: 0.28,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  floatingSealIcon: {
    width: 24,
    height: 24,
  },
  floatingSealText: {
    marginTop: 2,
    color: '#FFFFFF',
    fontSize: 9,
    lineHeight: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  lockOverlay: {
    position: 'absolute',
    top: 18,
    left: 18,
    right: 18,
    zIndex: 30,
    alignItems: 'center',
  },
  lockCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.7)',
    backgroundColor: 'rgba(255,248,244,0.86)',
    padding: 24,
  },
  lockEyebrow: {
    color: NezaPalette.gold,
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    textAlign: 'center',
  },
  lockTitle: {
    marginTop: 10,
    color: NezaPalette.primary,
    fontSize: 27,
    lineHeight: 33,
    fontWeight: '900',
    textAlign: 'center',
  },
  lockDescription: {
    marginTop: 10,
    color: '#5F4B52',
    fontSize: 15,
    lineHeight: 26,
    textAlign: 'center',
  },
  lockButton: {
    alignSelf: 'center',
    marginTop: 18,
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  lockButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '900',
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 16,
  },
  modalBackdropPressable: {
    ...StyleSheet.absoluteFillObject,
  },
  sealModalCard: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0E6E9',
    paddingBottom: 14,
  },
  modalEyebrow: {
    color: '#8D6B10',
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.4,
  },
  modalTitle: {
    marginTop: 3,
    color: NezaPalette.primary,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '900',
  },
  modalCloseButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F7F1F3',
  },
  scannerPlaceholder: {
    marginTop: 18,
    overflow: 'hidden',
    borderRadius: 24,
    backgroundColor: '#1D1015',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraPreview: {
    ...StyleSheet.absoluteFillObject,
  },
  cameraPermissionState: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 22,
  },
  cameraPermissionText: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
  },
  cameraPermissionButton: {
    borderRadius: 999,
    backgroundColor: '#FFD175',
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  cameraPermissionButtonText: {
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
  scannerStatus: {
    marginTop: 14,
    color: '#6B5B61',
    fontSize: 13,
    lineHeight: 20,
  },
  manualBox: {
    marginTop: 16,
    borderRadius: 18,
    backgroundColor: '#FBF6F4',
    padding: 16,
  },
  manualEyebrow: {
    color: '#8D6B10',
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  manualInput: {
    marginTop: 12,
    minHeight: 48,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#EADDE1',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    color: '#4D3A41',
    fontSize: 13,
  },
  validateButton: {
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
    marginTop: 12,
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 18,
  },
  validateButtonDisabled: {
    opacity: 0.55,
  },
  validateButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '900',
  },
  alertBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
    padding: 18,
  },
  alertCard: {
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
    paddingVertical: 28,
  },
  alertIconOuter: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertIconOuterSuccess: {
    backgroundColor: '#FFF1CF',
  },
  alertIconOuterError: {
    backgroundColor: '#FDE4E6',
  },
  alertIconInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertIconInnerSuccess: {
    backgroundColor: NezaPalette.primary,
  },
  alertIconInnerError: {
    backgroundColor: '#9F194F',
  },
  alertSealIcon: {
    width: 30,
    height: 30,
    tintColor: '#FFFFFF',
  },
  alertBang: {
    color: '#FFFFFF',
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '900',
  },
  alertEyebrow: {
    marginTop: 18,
    color: '#8D6B10',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.6,
  },
  alertEyebrowError: {
    color: '#9F194F',
  },
  alertTitle: {
    marginTop: 8,
    color: NezaPalette.primary,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
    textAlign: 'center',
  },
  alertMessage: {
    marginTop: 10,
    color: '#6B5B61',
    fontSize: 14,
    lineHeight: 24,
    textAlign: 'center',
  },
  alertButton: {
    marginTop: 20,
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 22,
    paddingVertical: 13,
  },
  alertButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '900',
  },
});
