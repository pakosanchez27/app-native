import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ImageBackground,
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
  AuthUser,
  CommercePassportQrSession,
  fetchCommerceProfile,
  getCommercePassportActivity,
  getCommercePassportQr,
  getErrorMessage,
  getPrimaryCommerceEstablishment,
  logoutCommerce,
} from '@/services/explora-neza-api';

const QR_REFRESH_MS = 10000;
const ACTIVITY_PAGE_SIZE = 12;
const COMMERCE_BOTTOM_BAR_SPACE = 136;

type CommercePassportActivityItem = {
  id: string | number;
  user: {
    name: string;
    email: string;
    telefono: string;
  };
  routeName: string;
  stampedAt: string | null;
  passportCode: string | null;
  completed: boolean;
};

type CommercePassportStats = {
  totalStamps: number;
  uniqueVisitors: number;
  completedPassports: number;
  activity: CommercePassportActivityItem[];
};

function formatDateTime(dateString?: string | null) {
  if (!dateString) {
    return 'Sin fecha registrada';
  }

  return new Date(dateString).toLocaleString('es-MX', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatShortDate(dateString?: string | null) {
  if (!dateString) {
    return 'Sin fecha';
  }

  return new Date(dateString).toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function buildQrCodeUrl(value?: string, size = 320) {
  if (!value) {
    return '';
  }

  const encodedValue = encodeURIComponent(String(value).trim());
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodedValue}`;
}

function resolvePassportActivityList(payload: any) {
  if (Array.isArray(payload?.redenciones)) return payload.redenciones;
  if (Array.isArray(payload?.sellos)) return payload.sellos;
  if (Array.isArray(payload?.visitas)) return payload.visitas;
  if (Array.isArray(payload?.stamps)) return payload.stamps;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function normalizePassportActivityItem(item: any, index: number): CommercePassportActivityItem {
  const user = item?.user || item?.usuario || item?.cliente || item?.passport_user || {};
  const stamp = item?.stamp || item?.sello || {};
  const route = item?.route || item?.ruta || {};

  return {
    id: item?.id || stamp?.id || `${user?.id || user?.email || 'visitor'}-${index}`,
    user: {
      name: user?.name || user?.nombre || user?.nombre_p || 'Usuario sin nombre',
      email: user?.email || 'Sin correo',
      telefono: user?.telefono || user?.phone || 'Sin telefono',
    },
    routeName: route?.nombre || item?.route_name || item?.ruta_nombre || 'Ruta gastronomica',
    stampedAt:
      item?.stamped_at ||
      item?.created_at ||
      item?.updated_at ||
      stamp?.stamped_at ||
      stamp?.created_at ||
      item?.redeemed_at ||
      null,
    passportCode: item?.passport_code || item?.code || item?.unique_code || stamp?.passport_code || null,
    completed: Boolean(item?.completed) || Boolean(item?.is_completed) || Boolean(item?.completed_at),
  };
}

function derivePassportStats(items: any[], payload: any): CommercePassportStats {
  const normalizedItems = items.map(normalizePassportActivityItem);
  const uniqueVisitors = new Set(
    normalizedItems.map((item) => item.user.email || item.user.name).filter(Boolean)
  ).size;
  const completedPassports = normalizedItems.filter((item) => item.completed).length;

  return {
    totalStamps:
      Number(
        payload?.stats?.total_stamps ??
          payload?.stats?.total_redemptions ??
          payload?.total_stamps ??
          payload?.total ??
          normalizedItems.length
      ) || 0,
    uniqueVisitors: Number(payload?.stats?.unique_visitors ?? payload?.unique_visitors ?? uniqueVisitors) || 0,
    completedPassports:
      Number(payload?.stats?.completed_passports ?? payload?.completed_passports ?? completedPassports) || 0,
    activity: normalizedItems,
  };
}

function PassportStatCard({
  label,
  value,
  helper,
}: {
  label: string;
  value: string | number;
  helper: string;
}) {
  return (
    <View style={styles.statCard}>
      <ThemedText style={styles.statLabel}>{label}</ThemedText>
      <ThemedText style={styles.statValue}>{value}</ThemedText>
      <ThemedText style={styles.statHelper}>{helper}</ThemedText>
    </View>
  );
}

export default function CommercePassportQrScreen() {
  const [isLoading, setIsLoading] = useState(true);
  const [isClosingSession, setIsClosingSession] = useState(false);
  const [commerceUser, setCommerceUser] = useState<AuthUser | null>(null);
  const [establishment, setEstablishment] = useState<Record<string, any> | null>(null);
  const [qrSession, setQrSession] = useState<CommercePassportQrSession | null>(null);
  const [isFetchingQr, setIsFetchingQr] = useState(true);
  const [qrError, setQrError] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(10);
  const [passportStats, setPassportStats] = useState<CommercePassportStats>({
    totalStamps: 0,
    uniqueVisitors: 0,
    completedPassports: 0,
    activity: [],
  });
  const [isLoadingPassportActivity, setIsLoadingPassportActivity] = useState(true);
  const [passportActivityError, setPassportActivityError] = useState('');
  const [activityQuery, setActivityQuery] = useState('');
  const [activityFilter, setActivityFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [activityPage, setActivityPage] = useState(1);

  const redirectToLogin = useCallback(async () => {
    await logoutCommerce();
    router.replace('/auth/comercios/login');
  }, []);

  const loadBaseProfile = useCallback(async () => {
    const profile = await fetchCommerceProfile();
    setCommerceUser(profile);
    setEstablishment(getPrimaryCommerceEstablishment(profile));
    return profile;
  }, []);

  const loadDynamicQr = useCallback(async () => {
    setIsFetchingQr(true);
    setQrError('');

    try {
      const data = await getCommercePassportQr();
      setQrSession(data);
      setSecondsLeft(Math.max(Number(data?.qr?.expires_in_seconds) || 10, 1));
    } catch (error) {
      const authError = error as Error & { status?: number };
      if (authError?.status === 401) {
        await redirectToLogin();
        return;
      }

      setQrError(getErrorMessage(error) || 'No fue posible cargar el QR dinamico del pasaporte.');
    } finally {
      setIsFetchingQr(false);
    }
  }, [redirectToLogin]);

  const loadPassportActivity = useCallback(async () => {
    setIsLoadingPassportActivity(true);
    setPassportActivityError('');

    try {
      const data = await getCommercePassportActivity();
      const activityItems = resolvePassportActivityList(data);
      setPassportStats(derivePassportStats(activityItems, data || {}));
    } catch (error) {
      const authError = error as Error & { status?: number };
      if (authError?.status === 401) {
        await redirectToLogin();
        return;
      }

      setPassportStats({
        totalStamps: 0,
        uniqueVisitors: 0,
        completedPassports: 0,
        activity: [],
      });
      setPassportActivityError(getErrorMessage(error));
    } finally {
      setIsLoadingPassportActivity(false);
    }
  }, [redirectToLogin]);

  const loadScreen = useCallback(async () => {
    setIsLoading(true);

    try {
      await loadBaseProfile();
      await Promise.all([loadDynamicQr(), loadPassportActivity()]);
    } finally {
      setIsLoading(false);
    }
  }, [loadBaseProfile, loadDynamicQr, loadPassportActivity]);

  useFocusEffect(
    useCallback(() => {
      loadScreen();
    }, [loadScreen])
  );

  useEffect(() => {
    if (!commerceUser) {
      return;
    }

    const refreshInterval = setInterval(() => {
      loadDynamicQr();
    }, QR_REFRESH_MS);

    return () => clearInterval(refreshInterval);
  }, [commerceUser, loadDynamicQr]);

  useEffect(() => {
    if (!qrSession?.qr?.expires_at) {
      return;
    }

    const tick = () => {
      const expiresAtMs = new Date(qrSession.qr?.expires_at || '').getTime();
      const remaining = Math.max(0, Math.ceil((expiresAtMs - Date.now()) / 1000));
      setSecondsLeft(remaining);
    };

    tick();
    const countdownInterval = setInterval(tick, 1000);

    return () => clearInterval(countdownInterval);
  }, [qrSession?.qr?.expires_at]);

  const handleCommerceLogout = useCallback(async () => {
    setIsClosingSession(true);
    try {
      await redirectToLogin();
    } finally {
      setIsClosingSession(false);
    }
  }, [redirectToLogin]);

  const establishmentLogoUrl = resolveFileUrl(qrSession?.establishment?.logo || establishment?.logo);
  const qrImageUrl = useMemo(() => buildQrCodeUrl(qrSession?.qr?.token, 360), [qrSession?.qr?.token]);

  const filteredActivity = useMemo(() => {
    const normalizedQuery = activityQuery.trim().toLowerCase();

    return passportStats.activity.filter((item) => {
      const matchesFilter =
        activityFilter === 'all' ||
        (activityFilter === 'completed' && item.completed) ||
        (activityFilter === 'active' && !item.completed);

      const matchesQuery =
        normalizedQuery === '' ||
        item.user.name.toLowerCase().includes(normalizedQuery) ||
        item.user.email.toLowerCase().includes(normalizedQuery) ||
        item.user.telefono.toLowerCase().includes(normalizedQuery) ||
        item.routeName.toLowerCase().includes(normalizedQuery);

      return matchesFilter && matchesQuery;
    });
  }, [activityFilter, activityQuery, passportStats.activity]);

  const activityTotalPages = Math.max(1, Math.ceil(filteredActivity.length / ACTIVITY_PAGE_SIZE));

  const visibleActivity = useMemo(() => {
    const start = (activityPage - 1) * ACTIVITY_PAGE_SIZE;
    return filteredActivity.slice(start, start + ACTIVITY_PAGE_SIZE);
  }, [activityPage, filteredActivity]);

  useEffect(() => {
    setActivityPage(1);
  }, [activityFilter, activityQuery]);

  useEffect(() => {
    setActivityPage((current) => Math.min(current, activityTotalPages));
  }, [activityTotalPages]);

  if (isLoading || !commerceUser) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ImageBackground
          source={require('@/assets/img/fondos/fondo.png')}
          resizeMode="cover"
          style={styles.background}>
          <View style={styles.loaderCard}>
            <ActivityIndicator color={NezaPalette.primary} size="large" />
            <ThemedText style={styles.loaderText}>Cargando pasaporte...</ThemedText>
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
          <CommerceScreenShell activeRoute="/comercio/sellar-pasaporte" isClosingSession={isClosingSession} onLogout={handleCommerceLogout} user={commerceUser}>
            <View style={styles.qrShell}>
              <View style={styles.heroCard}>
                <ThemedText style={styles.heroEyebrow}>Sellar pasaporte</ThemedText>
                <ThemedText style={styles.heroTitle}>QR dinamico del establecimiento</ThemedText>
                <ThemedText style={styles.heroCopy}>
                  Muestra este codigo al visitante. El QR cambia automaticamente cada 10 segundos para evitar reutilizacion.
                </ThemedText>
              </View>

              <View style={styles.qrGrid}>
                <View style={styles.qrPanel}>
                  <View style={styles.establishmentCard}>
                    <View style={styles.logoWrap}>
                      {establishmentLogoUrl ? (
                        <Image source={{ uri: establishmentLogoUrl }} style={styles.logoImage} />
                      ) : (
                        <ThemedText style={styles.logoFallbackText}>
                          {(qrSession?.establishment?.nombre_est || establishment?.nombre_est || 'NG').slice(0, 2).toUpperCase()}
                        </ThemedText>
                      )}
                    </View>
                    <View style={styles.establishmentCopy}>
                      <ThemedText style={styles.establishmentEyebrow}>Establecimiento</ThemedText>
                      <ThemedText style={styles.establishmentTitle}>
                        {qrSession?.establishment?.nombre_est || establishment?.nombre_est || 'Tu comercio'}
                      </ThemedText>
                      <ThemedText style={styles.establishmentSubtitle}>
                        {qrSession?.route?.nombre || 'Ruta Gastronomica Neza'}
                      </ThemedText>
                    </View>
                  </View>

                  <View style={styles.qrCard}>
                    <View style={styles.qrHeader}>
                      <ThemedText style={styles.qrHeaderText}>Codigo activo</ThemedText>
                      <View style={styles.timerPill}>
                        <ThemedText style={styles.timerPillText}>{secondsLeft}s</ThemedText>
                      </View>
                    </View>

                    <View style={styles.qrVisualWrap}>
                      {qrError ? (
                        <View style={styles.qrErrorState}>
                          <ThemedText style={styles.qrErrorTitle}>No se pudo generar el QR</ThemedText>
                          <ThemedText style={styles.qrErrorText}>{qrError}</ThemedText>
                        </View>
                      ) : qrImageUrl ? (
                        <Image
                          resizeMode="contain"
                          source={{ uri: qrImageUrl }}
                          style={[styles.qrImage, isFetchingQr ? styles.qrImageLoading : null]}
                        />
                      ) : (
                        <ThemedText style={styles.qrPendingText}>Generando QR...</ThemedText>
                      )}
                    </View>
                  </View>
                </View>

                <View style={styles.infoPanel}>
                  <View style={styles.infoCard}>
                    <ThemedText style={styles.infoEyebrow}>Como funciona</ThemedText>
                    <ThemedText style={styles.infoText}>
                      El cliente abre su pasaporte en la app, escanea este QR y el sello se valida en backend contra una ventana de 10 segundos.
                    </ThemedText>
                  </View>

                  <View style={styles.infoCard}>
                    <ThemedText style={styles.infoEyebrow}>Seguridad</ThemedText>
                    <ThemedText style={styles.infoText}>
                      El codigo cambia automaticamente y no depende de un token estatico visible para el cliente.
                    </ThemedText>
                  </View>

                  <Pressable disabled={isFetchingQr} onPress={loadDynamicQr} style={styles.refreshButton}>
                    <ThemedText style={styles.refreshButtonText}>
                      {isFetchingQr ? 'Actualizando QR...' : 'Actualizar ahora'}
                    </ThemedText>
                  </Pressable>
                </View>
              </View>
            </View>

            <View style={styles.statsGrid}>
              <PassportStatCard
                helper="Total de validaciones de pasaporte registradas para tu establecimiento."
                label="Sellos registrados"
                value={passportStats.totalStamps}
              />
              <PassportStatCard
                helper="Personas distintas que ya sellaron contigo dentro de la ruta."
                label="Visitantes unicos"
                value={passportStats.uniqueVisitors}
              />
              <PassportStatCard
                helper="Visitantes que completaron su pasaporte despues de registrar este tipo de actividad."
                label="Pasaportes completos"
                value={passportStats.completedPassports}
              />
            </View>

            <View style={styles.activityCard}>
              <View style={styles.activityHeader}>
                <View style={styles.activityHeaderCopy}>
                  <ThemedText style={styles.activityEyebrow}>Actividad del pasaporte</ThemedText>
                  <ThemedText style={styles.activityTitle}>Quien ya sello en tu establecimiento</ThemedText>
                  <ThemedText style={styles.activitySubtitle}>
                    Consulta los visitantes registrados y la fecha exacta en que validaron su sello.
                  </ThemedText>
                </View>

                <Pressable disabled={isLoadingPassportActivity} onPress={loadPassportActivity} style={styles.secondaryAction}>
                  <ThemedText style={styles.secondaryActionText}>
                    {isLoadingPassportActivity ? 'Actualizando...' : 'Actualizar actividad'}
                  </ThemedText>
                </Pressable>
              </View>

              {isLoadingPassportActivity ? (
                <View style={styles.loadingActivityList}>
                  {Array.from({ length: 3 }).map((_, index) => (
                    <View key={index} style={styles.loadingActivityItem} />
                  ))}
                </View>
              ) : passportActivityError ? (
                <View style={styles.errorBanner}>
                  <ThemedText style={styles.errorBannerText}>{passportActivityError}</ThemedText>
                </View>
              ) : passportStats.activity.length ? (
                <View style={styles.activityContent}>
                  <View style={styles.filterCard}>
                    <View style={styles.filterPills}>
                      {[
                        { key: 'all', label: 'Todos' },
                        { key: 'active', label: 'En progreso' },
                        { key: 'completed', label: 'Completados' },
                      ].map((item) => (
                        <Pressable
                          key={item.key}
                          onPress={() => setActivityFilter(item.key as 'all' | 'active' | 'completed')}
                          style={[styles.filterPill, activityFilter === item.key ? styles.filterPillActive : null]}>
                          <ThemedText
                            style={[styles.filterPillText, activityFilter === item.key ? styles.filterPillTextActive : null]}>
                            {item.label}
                          </ThemedText>
                        </Pressable>
                      ))}
                    </View>

                    <TextInput
                      autoCapitalize="none"
                      onChangeText={setActivityQuery}
                      placeholder="Buscar por nombre, correo, telefono o ruta"
                      placeholderTextColor="#9D8D92"
                      style={styles.searchInput}
                      value={activityQuery}
                    />

                    <View style={styles.filterMetaRow}>
                      <View style={styles.metaPill}>
                        <ThemedText style={styles.metaPillText}>{filteredActivity.length} registros encontrados</ThemedText>
                      </View>
                      <View style={styles.metaPill}>
                        <ThemedText style={styles.metaPillText}>
                          Pagina {activityPage} de {activityTotalPages}
                        </ThemedText>
                      </View>
                    </View>
                  </View>

                  {filteredActivity.length ? (
                    <>
                      <View style={styles.activityList}>
                        {visibleActivity.map((item) => (
                          <View key={String(item.id)} style={styles.activityItem}>
                            <View style={styles.activityItemTop}>
                              <View style={styles.activityVisitor}>
                                <ThemedText numberOfLines={1} style={styles.activityVisitorName}>
                                  {item.user.name}
                                </ThemedText>
                                <ThemedText numberOfLines={1} style={styles.activityVisitorMeta}>
                                  {item.user.email}
                                </ThemedText>
                                <ThemedText style={styles.activityVisitorMeta}>{item.user.telefono}</ThemedText>
                              </View>
                              <View style={styles.activityStampPill}>
                                <ThemedText style={styles.activityStampPillText}>Sello registrado</ThemedText>
                              </View>
                            </View>

                            <View style={styles.activityBottom}>
                              <View style={styles.activityMetaBlock}>
                                <ThemedText numberOfLines={1} style={styles.activityRouteName}>
                                  {item.routeName}
                                </ThemedText>
                                {item.passportCode ? (
                                  <ThemedText numberOfLines={1} style={styles.activityCode}>
                                    {item.passportCode}
                                  </ThemedText>
                                ) : null}
                              </View>
                              <View style={styles.activityMetaBlock}>
                                <ThemedText style={styles.activityDate}>{formatShortDate(item.stampedAt)}</ThemedText>
                                <ThemedText style={styles.activityTime}>
                                  {formatDateTime(item.stampedAt).split(', ').slice(-1)[0]}
                                </ThemedText>
                              </View>
                            </View>
                          </View>
                        ))}
                      </View>

                      {activityTotalPages > 1 ? (
                        <View style={styles.paginationRow}>
                          <ThemedText style={styles.paginationText}>
                            Mostrando {visibleActivity.length} de {filteredActivity.length} registros filtrados.
                          </ThemedText>

                          <View style={styles.paginationButtons}>
                            <Pressable
                              disabled={activityPage === 1}
                              onPress={() => setActivityPage((page) => Math.max(1, page - 1))}
                              style={[styles.paginationButton, activityPage === 1 ? styles.paginationButtonDisabled : null]}>
                              <ThemedText style={styles.paginationButtonText}>Anterior</ThemedText>
                            </Pressable>
                            <Pressable
                              disabled={activityPage === activityTotalPages}
                              onPress={() => setActivityPage((page) => Math.min(activityTotalPages, page + 1))}
                              style={[styles.primaryPaginationButton, activityPage === activityTotalPages ? styles.paginationButtonDisabled : null]}>
                              <ThemedText style={styles.primaryPaginationButtonText}>Siguiente</ThemedText>
                            </Pressable>
                          </View>
                        </View>
                      ) : null}
                    </>
                  ) : (
                    <View style={styles.emptyState}>
                      <ThemedText style={styles.emptyStateText}>No hay registros que coincidan con ese filtro.</ThemedText>
                    </View>
                  )}
                </View>
              ) : (
                <View style={styles.emptyState}>
                  <ThemedText style={styles.emptyStateText}>Aun no hay sellos registrados para este establecimiento.</ThemedText>
                </View>
              )}
            </View>
          </CommerceScreenShell>
        </ScrollView>
        <CommerceBottomBar activeRoute="/comercio/sellar-pasaporte" />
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
    paddingBottom: COMMERCE_BOTTOM_BAR_SPACE,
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
    color: NezaPalette.white,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  },
  qrShell: {
    borderRadius: 34,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.98)',
    overflow: 'hidden',
  },
  heroCard: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1DDE3',
    paddingHorizontal: 22,
    paddingVertical: 22,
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
  heroCopy: {
    marginTop: 10,
    color: '#6A555D',
    fontSize: 15,
    lineHeight: 26,
  },
  qrGrid: {
    gap: 18,
    paddingHorizontal: 22,
    paddingVertical: 22,
  },
  qrPanel: {
    borderRadius: 30,
    backgroundColor: '#FFFAF7',
    padding: 18,
    gap: 16,
  },
  establishmentCard: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'center',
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
    lineHeight: 20,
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
  qrCard: {
    borderRadius: 28,
    backgroundColor: NezaPalette.white,
    padding: 16,
    gap: 14,
  },
  qrHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qrHeaderText: {
    color: '#7A2144',
    fontSize: 12,
    lineHeight: 15,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.4,
  },
  timerPill: {
    borderRadius: 999,
    backgroundColor: '#FFF2CF',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  timerPillText: {
    color: '#8D6B10',
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '800',
  },
  qrVisualWrap: {
    minHeight: 320,
    borderRadius: 24,
    backgroundColor: '#FBF5F3',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  qrImage: {
    width: '82%',
    height: undefined,
    maxWidth: 240,
    aspectRatio: 1,
    alignSelf: 'center',
    borderRadius: 20,
    backgroundColor: NezaPalette.white,
  },
  qrImageLoading: {
    opacity: 0.8,
  },
  qrErrorState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  qrErrorTitle: {
    color: '#8D1F4A',
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '900',
    textAlign: 'center',
  },
  qrErrorText: {
    marginTop: 8,
    color: '#7A626A',
    fontSize: 13,
    lineHeight: 22,
    textAlign: 'center',
  },
  qrPendingText: {
    color: '#78676D',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
  infoPanel: {
    borderRadius: 30,
    backgroundColor: '#1A1014',
    padding: 18,
    gap: 14,
  },
  infoCard: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.05)',
    padding: 16,
  },
  infoEyebrow: {
    color: '#FFD175',
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.4,
  },
  infoText: {
    marginTop: 10,
    color: 'rgba(255,255,255,0.82)',
    fontSize: 14,
    lineHeight: 26,
  },
  refreshButton: {
    minHeight: 54,
    borderRadius: 999,
    backgroundColor: '#FFD175',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  refreshButtonText: {
    color: '#3A2310',
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '900',
  },
  statsGrid: {
    gap: 14,
  },
  statCard: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.98)',
    padding: 20,
  },
  statLabel: {
    color: '#8D6B10',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  statValue: {
    marginTop: 12,
    color: '#23171C',
    fontSize: 34,
    lineHeight: 36,
    fontWeight: '900',
  },
  statHelper: {
    marginTop: 12,
    color: '#6F6166',
    fontSize: 14,
    lineHeight: 24,
  },
  activityCard: {
    borderRadius: 32,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.98)',
    padding: 20,
  },
  activityHeader: {
    gap: 12,
  },
  activityHeaderCopy: {
    gap: 8,
  },
  activityEyebrow: {
    color: '#8D6B10',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  activityTitle: {
    color: '#23171C',
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
  },
  activitySubtitle: {
    color: '#6F6166',
    fontSize: 14,
    lineHeight: 24,
  },
  secondaryAction: {
    alignSelf: 'flex-start',
    minHeight: 44,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5D7DC',
    backgroundColor: NezaPalette.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  secondaryActionText: {
    color: '#611232',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
  loadingActivityList: {
    marginTop: 18,
    gap: 12,
  },
  loadingActivityItem: {
    height: 96,
    borderRadius: 22,
    backgroundColor: '#F5E8ED',
  },
  errorBanner: {
    marginTop: 18,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#F2C6D1',
    backgroundColor: '#FFF6F8',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  errorBannerText: {
    color: '#A3264C',
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '700',
  },
  activityContent: {
    marginTop: 18,
    gap: 14,
  },
  filterCard: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#F0E4E8',
    backgroundColor: '#FCFAFB',
    padding: 14,
    gap: 12,
  },
  filterPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterPill: {
    borderRadius: 999,
    backgroundColor: NezaPalette.white,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(97,18,50,0.08)',
  },
  filterPillActive: {
    backgroundColor: '#611232',
    borderColor: '#611232',
  },
  filterPillText: {
    color: '#6D5A61',
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '700',
  },
  filterPillTextActive: {
    color: NezaPalette.white,
  },
  searchInput: {
    minHeight: 48,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#EADDE2',
    backgroundColor: NezaPalette.white,
    paddingHorizontal: 16,
    color: '#24181D',
    fontSize: 14,
    lineHeight: 18,
  },
  filterMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metaPill: {
    borderRadius: 999,
    backgroundColor: NezaPalette.white,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(97,18,50,0.08)',
  },
  metaPillText: {
    color: '#6F6166',
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '600',
  },
  activityList: {
    gap: 12,
  },
  activityItem: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#F0E4E8',
    backgroundColor: NezaPalette.white,
    padding: 16,
    gap: 12,
  },
  activityItemTop: {
    gap: 12,
  },
  activityVisitor: {
    gap: 2,
  },
  activityVisitorName: {
    color: '#23171C',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '900',
  },
  activityVisitorMeta: {
    color: '#6F6166',
    fontSize: 13,
    lineHeight: 18,
  },
  activityStampPill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    backgroundColor: '#ECF8F0',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  activityStampPillText: {
    color: '#256C41',
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.1,
  },
  activityBottom: {
    gap: 10,
  },
  activityMetaBlock: {
    gap: 2,
  },
  activityRouteName: {
    color: '#8D6B10',
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '800',
  },
  activityCode: {
    color: '#7E6870',
    fontSize: 12,
    lineHeight: 16,
  },
  activityDate: {
    color: '#23171C',
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '800',
  },
  activityTime: {
    color: '#6F6166',
    fontSize: 12,
    lineHeight: 16,
  },
  paginationRow: {
    gap: 12,
  },
  paginationText: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 13,
    lineHeight: 20,
  },
  paginationButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  paginationButton: {
    minHeight: 44,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  primaryPaginationButton: {
    minHeight: 44,
    borderRadius: 999,
    backgroundColor: '#611232',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  paginationButtonDisabled: {
    opacity: 0.5,
  },
  paginationButtonText: {
    color: '#611232',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
  primaryPaginationButtonText: {
    color: NezaPalette.white,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
  emptyState: {
    marginTop: 18,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#DBC8CF',
    borderStyle: 'dashed',
    backgroundColor: NezaPalette.white,
    paddingHorizontal: 18,
    paddingVertical: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyStateText: {
    color: '#6F6166',
    fontSize: 15,
    lineHeight: 26,
    textAlign: 'center',
  },
});
