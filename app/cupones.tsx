import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ImageBackground,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { NezaPalette } from '@/constants/theme';
import {
  type Coupon,
  type SavedCoupon,
  getAuthToken,
  getErrorMessage,
  getSavedCoupons,
  hasUserSession,
  subscribeSessionChange,
} from '@/services/explora-neza-api';

const fondoPattern = require('@/assets/img/fondos/fondo.png');
const fallbackCouponIcon = require('@/assets/img/iconos/coyito.png');

type SavedCouponFilter = 'all' | 'claimed' | 'redeemed' | 'expired';

function buildCouponQrUrl(uniqueCode: string, size = 220) {
  if (!uniqueCode) {
    return '';
  }

  const encodedValue = encodeURIComponent(String(uniqueCode).trim());
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodedValue}`;
}

function formatDiscount(coupon: Coupon) {
  if (coupon.discountType === 'percentage') {
    return `-${coupon.discountValue}%`;
  }

  return `-$${coupon.discountValue} MXN`;
}

function formatDate(dateString: string) {
  if (!dateString) {
    return 'Sin fecha registrada';
  }

  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return dateString;
  }

  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function formatStatus(status: SavedCoupon['status']) {
  if (status === 'redeemed') {
    return 'Usado';
  }

  if (status === 'expired') {
    return 'Expirado';
  }

  return 'Disponible';
}

function splitTerms(terms: string) {
  if (!terms) {
    return ['Consulta condiciones directamente en el establecimiento.'];
  }

  return String(terms)
    .split(/\.\s+|\n+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function statusStyles(status: SavedCoupon['status']) {
  if (status === 'redeemed') {
    return {
      badgeBackground: '#E2F3EB',
      badgeColor: '#256C41',
      borderColor: '#DBE9E1',
    };
  }

  if (status === 'expired') {
    return {
      badgeBackground: '#F5E8EC',
      badgeColor: '#8D4C61',
      borderColor: '#EAD8DF',
    };
  }

  return {
    badgeBackground: '#FFF4D6',
    badgeColor: '#8D6B10',
    borderColor: '#F0E4CF',
  };
}

function SavedCouponModal({
  savedCoupon,
  visible,
  onClose,
}: {
  savedCoupon: SavedCoupon | null;
  visible: boolean;
  onClose: () => void;
}) {
  if (!savedCoupon) {
    return null;
  }

  const coupon = savedCoupon.coupon;
  const terms = splitTerms(coupon.terms);
  const stylesForStatus = statusStyles(savedCoupon.status);
  const qrCodeUrl = buildCouponQrUrl(savedCoupon.uniqueCode);

  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <Pressable style={styles.modalBackdropPressable} onPress={onClose} />
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <View style={styles.modalHeaderText}>
              <ThemedText style={styles.modalEyebrow}>Mi cupon guardado</ThemedText>
              <ThemedText style={styles.modalTitle}>{coupon.title}</ThemedText>
              <ThemedText style={styles.modalSubtitle}>{coupon.business.name}</ThemedText>
            </View>

            <Pressable onPress={onClose} style={styles.modalCloseButton}>
              <MaterialIcons color={NezaPalette.primary} name="close" size={24} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.modalHighlight}>
              <View style={styles.modalHighlightTopRow}>
                <View style={styles.modalBusinessBlock}>
                  <View style={styles.modalLogoWrap}>
                    {coupon.business.logoUrl ? (
                      <Image source={{ uri: coupon.business.logoUrl }} style={styles.modalLogo} />
                    ) : (
                      <Image source={fallbackCouponIcon} style={styles.modalLogoFallback} />
                    )}
                  </View>

                  <View>
                    <ThemedText style={styles.modalBenefitLabel}>Beneficio</ThemedText>
                    <ThemedText style={styles.modalBenefitValue}>{formatDiscount(coupon)}</ThemedText>
                  </View>
                </View>

                <View style={[styles.modalStatusPill, { backgroundColor: stylesForStatus.badgeBackground }]}>
                  <ThemedText style={[styles.modalStatusText, { color: stylesForStatus.badgeColor }]}>
                    {formatStatus(savedCoupon.status)}
                  </ThemedText>
                </View>
              </View>

              <ThemedText style={styles.modalDescription}>
                {coupon.description || 'Este cupon no incluye descripcion adicional.'}
              </ThemedText>
            </View>

            <View style={styles.modalTwoColumnGrid}>
              <View style={styles.modalInfoCard}>
                <ThemedText style={styles.modalInfoLabel}>Codigo de canje</ThemedText>
                <ThemedText style={styles.codeValue}>{savedCoupon.uniqueCode}</ThemedText>
                <ThemedText style={styles.modalInfoText}>Guardado el {formatDate(savedCoupon.claimedAt)}</ThemedText>
              </View>

              <View style={styles.modalInfoCard}>
                <ThemedText style={styles.modalInfoLabel}>QR de canje</ThemedText>
                {qrCodeUrl ? (
                  <>
                    <View style={styles.qrWrap}>
                      <Image source={{ uri: qrCodeUrl }} style={styles.qrImage} />
                    </View>
                    <ThemedText style={styles.modalInfoText}>
                      Muestra este QR en caja para que el comercio lo pueda escanear.
                    </ThemedText>
                  </>
                ) : (
                  <ThemedText style={styles.modalInfoText}>Este cupon todavia no tiene un codigo QR disponible.</ThemedText>
                )}
              </View>
            </View>

            <View style={styles.modalInfoCard}>
              <ThemedText style={styles.modalInfoLabel}>Vigencia</ThemedText>
              <ThemedText style={styles.modalInfoText}>
                {coupon.startsAt ? `Disponible desde ${formatDate(coupon.startsAt)}` : 'Disponible inmediatamente'}
              </ThemedText>
              <ThemedText style={styles.modalInfoText}>
                {coupon.expiresAt ? `Hasta ${formatDate(coupon.expiresAt)}` : 'Sin fecha de cierre visible'}
              </ThemedText>
            </View>

            <View style={styles.modalInfoCard}>
              <ThemedText style={styles.modalInfoLabel}>Terminos y condiciones</ThemedText>
              {terms.map((term) => (
                <View key={term} style={styles.termRow}>
                  <View style={styles.termDot} />
                  <ThemedText style={styles.termText}>{term}</ThemedText>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export default function SavedCouponsScreen() {
  const router = useRouter();
  const lastAlertIdRef = useRef<string | null>(null);
  const [savedCoupons, setSavedCoupons] = useState<SavedCoupon[]>([]);
  const [selectedCoupon, setSelectedCoupon] = useState<SavedCoupon | null>(null);
  const [activeFilter, setActiveFilter] = useState<SavedCouponFilter>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [sessionEnabled, setSessionEnabled] = useState<boolean | null>(null);

  const loadSavedCoupons = useCallback(async (silent = false) => {
    if (!silent) {
      setIsLoading(true);
    }

    setError('');

    try {
      const token = await getAuthToken();
      const signedIn = await hasUserSession();

      setSessionEnabled(signedIn);

      if (!token) {
        setSavedCoupons([]);
        return;
      }

      const nextCoupons = await getSavedCoupons(token);

      setSavedCoupons((previousCoupons) => {
        const previousById = new Map(previousCoupons.map((coupon) => [String(coupon.id), coupon]));

        nextCoupons.forEach((coupon) => {
          const previousCoupon = previousById.get(String(coupon.id));
          const wasRedeemed = previousCoupon?.status === 'redeemed';
          const isRedeemedNow = coupon.status === 'redeemed';
          const alertId = `${coupon.redeemedAt || coupon.id}`;

          if (!wasRedeemed && isRedeemedNow && lastAlertIdRef.current !== alertId) {
            lastAlertIdRef.current = alertId;
            Alert.alert('Cupon canjeado', `${coupon.coupon.title || 'Tu cupon'} ya fue usado correctamente.`);
          }
        });

        return nextCoupons;
      });
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      if (!silent) {
        setIsLoading(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      loadSavedCoupons();

      const intervalId = setInterval(() => {
        if (isActive) {
          loadSavedCoupons(true);
        }
      }, 3000);

      return () => {
        isActive = false;
        clearInterval(intervalId);
      };
    }, [loadSavedCoupons])
  );

  React.useEffect(() => {
    return subscribeSessionChange(() => {
      loadSavedCoupons();
    });
  }, [loadSavedCoupons]);

  const couponsByState = useMemo(
    () =>
      savedCoupons.reduce(
        (accumulator, savedCoupon) => {
          accumulator[savedCoupon.status].push(savedCoupon);
          return accumulator;
        },
        {
          claimed: [] as SavedCoupon[],
          redeemed: [] as SavedCoupon[],
          expired: [] as SavedCoupon[],
        }
      ),
    [savedCoupons]
  );

  const filters = useMemo(
    () => [
      { id: 'all' as const, label: 'Todos', count: savedCoupons.length },
      { id: 'claimed' as const, label: 'Disponibles', count: couponsByState.claimed.length },
      { id: 'redeemed' as const, label: 'Usados', count: couponsByState.redeemed.length },
      { id: 'expired' as const, label: 'Expirados', count: couponsByState.expired.length },
    ],
    [couponsByState, savedCoupons.length]
  );

  const visibleCoupons = useMemo(() => {
    if (activeFilter === 'all') {
      return savedCoupons;
    }

    return couponsByState[activeFilter] || [];
  }, [activeFilter, couponsByState, savedCoupons]);

  return (
    <SafeAreaView style={styles.screen}>
      <ImageBackground source={fondoPattern} resizeMode="cover" style={styles.background}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View
            pointerEvents={sessionEnabled ? 'auto' : 'none'}
            style={[styles.contentWrapper, sessionEnabled === false ? styles.disabledWrapper : null]}>
            <View style={styles.heroCard}>
              <View style={styles.heroTopRow}>
                <View style={styles.heroCopy}>
                  <ThemedText style={styles.heroEyebrow}>Mis cupones</ThemedText>
                  <ThemedText style={styles.heroTitle}>Tus descuentos guardados en un solo lugar</ThemedText>
                  <ThemedText style={styles.heroDescription}>
                    Revisa los cupones que ya apartaste, consulta su codigo y distingue rapido cuales siguen disponibles, cuales ya usaste y cuales vencieron.
                  </ThemedText>
                </View>

                <View style={styles.heroStatsGrid}>
                  <View style={styles.heroStatCard}>
                    <ThemedText style={styles.heroStatLabel}>Guardados</ThemedText>
                    <ThemedText style={styles.heroStatValue}>{savedCoupons.length}</ThemedText>
                  </View>

                  <View style={styles.heroStatCardPrimary}>
                    <ThemedText style={styles.heroStatLabelAccent}>Disponibles</ThemedText>
                    <ThemedText style={styles.heroStatValuePrimary}>{couponsByState.claimed.length}</ThemedText>
                  </View>
                </View>
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersRow}>
                {filters.map((filter) => {
                  const isActive = filter.id === activeFilter;

                  return (
                    <Pressable
                      key={filter.id}
                      onPress={() => setActiveFilter(filter.id)}
                      style={[styles.filterChip, isActive ? styles.filterChipActive : null]}>
                      <ThemedText style={[styles.filterChipText, isActive ? styles.filterChipTextActive : null]}>
                        {filter.label}
                      </ThemedText>
                      <View style={styles.filterCountPill}>
                        <ThemedText style={styles.filterCountText}>{filter.count}</ThemedText>
                      </View>
                    </Pressable>
                  );
                })}

                <Pressable onPress={() => router.push('/cuponera')} style={styles.returnChip}>
                  <ThemedText style={styles.returnChipText}>Volver a la cuponera</ThemedText>
                </Pressable>
              </ScrollView>
            </View>

            {error ? <View style={styles.errorBanner}><ThemedText style={styles.errorText}>{error}</ThemedText></View> : null}

            {isLoading ? (
              <View style={styles.loaderWrap}>
                <ActivityIndicator color={NezaPalette.primary} size="large" />
                <ThemedText style={styles.loaderText}>Cargando tus cupones...</ThemedText>
              </View>
            ) : (
              <View style={styles.savedCouponsGrid}>
                {visibleCoupons.map((savedCoupon) => {
                  const stylesForStatus = statusStyles(savedCoupon.status);
                  const qrCodeUrl = buildCouponQrUrl(savedCoupon.uniqueCode, 96);

                  return (
                    <View key={String(savedCoupon.id)} style={[styles.savedCouponCard, { borderColor: stylesForStatus.borderColor }]}>
                      <View style={styles.savedCardHeader}>
                        <View style={styles.businessRow}>
                          <View style={styles.businessLogoWrap}>
                            {savedCoupon.coupon.business.logoUrl ? (
                              <Image source={{ uri: savedCoupon.coupon.business.logoUrl }} style={styles.businessLogo} />
                            ) : (
                              <Image source={fallbackCouponIcon} style={styles.businessLogoFallback} />
                            )}
                          </View>

                          <View style={styles.businessCopy}>
                            <ThemedText style={styles.businessTypeText}>
                              {savedCoupon.coupon.business.type || 'Comercio local'}
                            </ThemedText>
                            <ThemedText numberOfLines={2} style={styles.businessName}>
                              {savedCoupon.coupon.business.name}
                            </ThemedText>
                          </View>
                        </View>

                        <View style={[styles.statusBadge, { backgroundColor: stylesForStatus.badgeBackground }]}>
                          <ThemedText style={[styles.statusBadgeText, { color: stylesForStatus.badgeColor }]}>
                            {formatStatus(savedCoupon.status)}
                          </ThemedText>
                        </View>
                      </View>

                      <View style={styles.savedDiscountBox}>
                        <ThemedText style={styles.savedDiscountValue}>{formatDiscount(savedCoupon.coupon)}</ThemedText>
                        <ThemedText style={styles.savedDiscountLabel}>Beneficio guardado</ThemedText>
                      </View>

                      <ThemedText style={styles.savedCouponTitle}>{savedCoupon.coupon.title}</ThemedText>
                      <ThemedText style={styles.savedCouponDescription}>
                        {savedCoupon.coupon.description || 'Sin descripcion disponible por el momento.'}
                      </ThemedText>

                      <View style={styles.codeBox}>
                        <View style={styles.codeCopy}>
                          <ThemedText style={styles.codeLabel}>Codigo</ThemedText>
                          <ThemedText style={styles.codeShortValue}>{savedCoupon.uniqueCode}</ThemedText>
                        </View>

                        {qrCodeUrl ? <Image source={{ uri: qrCodeUrl }} style={styles.qrMiniImage} /> : null}
                      </View>

                      <View style={styles.savedCardFooter}>
                        <View style={styles.expirePill}>
                          <MaterialIcons color="#7B6B70" name="confirmation-number" size={16} />
                          <ThemedText style={styles.expirePillText}>
                            {savedCoupon.coupon.expiresAt ? `Vence ${formatDate(savedCoupon.coupon.expiresAt)}` : 'Sin vencimiento visible'}
                          </ThemedText>
                        </View>

                        <Pressable onPress={() => setSelectedCoupon(savedCoupon)} style={styles.detailButton}>
                          <ThemedText style={styles.detailButtonText}>Ver detalle</ThemedText>
                        </Pressable>
                      </View>
                    </View>
                  );
                })}

                {!visibleCoupons.length && !error ? (
                  <View style={styles.emptyCard}>
                    <ThemedText style={styles.emptyTitle}>Aun no tienes cupones en este apartado</ThemedText>
                    <ThemedText style={styles.emptyDescription}>
                      Explora la cuponera para guardar descuentos y verlos aqui cuando los necesites.
                    </ThemedText>
                    <Pressable onPress={() => router.push('/cuponera')} style={styles.emptyButton}>
                      <ThemedText style={styles.emptyButtonText}>Ir a la cuponera</ThemedText>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            )}
          </View>

          {sessionEnabled === false ? (
            <View style={styles.lockOverlay}>
              <View style={styles.lockCard}>
                <ThemedText style={styles.lockEyebrow}>Acceso requerido</ThemedText>
                <ThemedText style={styles.lockTitle}>Inicia sesion para ver tus cupones guardados</ThemedText>
                <ThemedText style={styles.lockDescription}>
                  Configura un token de usuario valido para consultar los cupones que ya guardaste y revisar sus codigos cuando vayas a usarlos.
                </ThemedText>
                <Pressable onPress={() => router.push('/auth/login')} style={styles.lockButton}>
                  <ThemedText style={styles.lockButtonText}>Ir a iniciar sesion</ThemedText>
                </Pressable>
              </View>
            </View>
          ) : null}
        </ScrollView>

        <SavedCouponModal
          onClose={() => setSelectedCoupon(null)}
          savedCoupon={selectedCoupon}
          visible={Boolean(selectedCoupon)}
        />
      </ImageBackground>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F7EFE9',
  },
  background: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 120,
  },
  contentWrapper: {
    gap: 18,
  },
  disabledWrapper: {
    opacity: 0.34,
  },
  heroCard: {
    borderRadius: 32,
    backgroundColor: 'rgba(255,250,244,0.95)',
    padding: 24,
    shadowColor: '#611232',
    shadowOpacity: 0.08,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  heroTopRow: {
    gap: 18,
  },
  heroCopy: {
    gap: 10,
  },
  heroEyebrow: {
    color: '#8D6B10',
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.6,
  },
  heroTitle: {
    color: '#1F1820',
    fontSize: 36,
    lineHeight: 38,
    fontWeight: '900',
  },
  heroDescription: {
    color: '#736A6D',
    fontSize: 16,
    lineHeight: 29,
  },
  heroStatsGrid: {
    gap: 12,
  },
  heroStatCard: {
    borderRadius: 26,
    backgroundColor: '#FFFFFF',
    padding: 18,
  },
  heroStatCardPrimary: {
    borderRadius: 26,
    backgroundColor: NezaPalette.primary,
    padding: 18,
  },
  heroStatLabel: {
    color: '#8D6B10',
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  heroStatValue: {
    marginTop: 10,
    color: '#23171C',
    fontSize: 34,
    lineHeight: 36,
    fontWeight: '900',
  },
  heroStatLabelAccent: {
    color: '#FFD175',
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  heroStatValuePrimary: {
    marginTop: 10,
    color: '#FFFFFF',
    fontSize: 34,
    lineHeight: 36,
    fontWeight: '900',
  },
  filtersRow: {
    gap: 12,
    paddingTop: 18,
    paddingBottom: 4,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  filterChipActive: {
    backgroundColor: '#FFD175',
  },
  filterChipText: {
    color: '#8A8480',
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '800',
  },
  filterChipTextActive: {
    color: '#7A5A00',
  },
  filterCountPill: {
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.05)',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  filterCountText: {
    color: '#5E5457',
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '800',
  },
  returnChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E7D7DD',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  returnChipText: {
    color: NezaPalette.primary,
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '800',
  },
  errorBanner: {
    borderRadius: 28,
    borderWidth: 1,
    borderColor: '#F2C6D1',
    backgroundColor: '#FFF6F8',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  errorText: {
    color: '#A3264C',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  loaderWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.84)',
    paddingVertical: 44,
  },
  loaderText: {
    color: '#6F5E63',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  },
  savedCouponsGrid: {
    gap: 16,
  },
  savedCouponCard: {
    borderRadius: 32,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.97)',
    padding: 20,
    shadowColor: '#611232',
    shadowOpacity: 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  savedCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 14,
  },
  businessRow: {
    flex: 1,
    flexDirection: 'row',
    gap: 14,
  },
  businessLogoWrap: {
    width: 62,
    height: 62,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  businessLogo: {
    width: '100%',
    height: '100%',
  },
  businessLogoFallback: {
    width: 30,
    height: 30,
    opacity: 0.75,
  },
  businessCopy: {
    flex: 1,
  },
  businessTypeText: {
    color: '#8D6B10',
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  businessName: {
    marginTop: 8,
    color: '#392A30',
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
  },
  statusBadge: {
    borderRadius: 24,
    paddingHorizontal: 14,
    paddingVertical: 12,
    alignSelf: 'flex-start',
  },
  statusBadgeText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  savedDiscountBox: {
    marginTop: 18,
    borderRadius: 24,
    backgroundColor: '#FFF9E7',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  savedDiscountValue: {
    color: '#8D6B10',
    fontSize: 30,
    lineHeight: 32,
    fontWeight: '900',
  },
  savedDiscountLabel: {
    marginTop: 6,
    color: '#8D6B10',
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  savedCouponTitle: {
    marginTop: 18,
    color: '#003B17',
    fontSize: 26,
    lineHeight: 30,
    fontWeight: '900',
  },
  savedCouponDescription: {
    marginTop: 10,
    color: '#261D1F',
    fontSize: 15,
    lineHeight: 28,
  },
  codeBox: {
    marginTop: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    borderRadius: 24,
    backgroundColor: '#FAF6F7',
    padding: 16,
    alignItems: 'center',
  },
  codeCopy: {
    flex: 1,
  },
  codeLabel: {
    color: NezaPalette.primary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.4,
  },
  codeShortValue: {
    marginTop: 8,
    color: '#2F2327',
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '900',
  },
  qrMiniImage: {
    width: 80,
    height: 80,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  savedCardFooter: {
    marginTop: 18,
    gap: 12,
  },
  expirePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  expirePillText: {
    color: '#8B8581',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
  },
  detailButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  detailButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '800',
  },
  emptyCard: {
    alignItems: 'center',
    borderRadius: 32,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#DBCBD1',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 36,
  },
  emptyTitle: {
    color: '#2F2327',
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '900',
    textAlign: 'center',
  },
  emptyDescription: {
    marginTop: 10,
    color: '#6C6165',
    fontSize: 15,
    lineHeight: 26,
    textAlign: 'center',
  },
  emptyButton: {
    marginTop: 18,
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  emptyButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
  },
  lockOverlay: {
    position: 'absolute',
    top: 18,
    left: 18,
    right: 18,
    alignItems: 'center',
  },
  lockCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.7)',
    backgroundColor: 'rgba(255,248,244,0.84)',
    padding: 24,
  },
  lockEyebrow: {
    color: NezaPalette.gold,
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.6,
    textAlign: 'center',
  },
  lockTitle: {
    marginTop: 10,
    color: NezaPalette.primary,
    fontSize: 28,
    lineHeight: 34,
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
    marginTop: 18,
    alignSelf: 'center',
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  lockButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(27,17,21,0.6)',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 90,
  },
  modalBackdropPressable: {
    ...StyleSheet.absoluteFillObject,
  },
  modalCard: {
    maxHeight: '86%',
    borderRadius: 34,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    backgroundColor: '#FFFFFF',
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 18,
  },
  modalHeaderText: {
    flex: 1,
  },
  modalEyebrow: {
    color: '#8D6B10',
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.6,
  },
  modalTitle: {
    marginTop: 8,
    color: '#1F1820',
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
  },
  modalSubtitle: {
    marginTop: 8,
    color: '#6D6164',
    fontSize: 14,
    lineHeight: 20,
  },
  modalCloseButton: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: '#F6F1F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalHighlight: {
    borderRadius: 30,
    backgroundColor: '#FFF9F2',
    padding: 18,
  },
  modalHighlightTopRow: {
    gap: 14,
  },
  modalBusinessBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  modalLogoWrap: {
    width: 62,
    height: 62,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  modalLogo: {
    width: '100%',
    height: '100%',
  },
  modalLogoFallback: {
    width: 30,
    height: 30,
    opacity: 0.75,
  },
  modalBenefitLabel: {
    color: '#8D6B10',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  modalBenefitValue: {
    marginTop: 4,
    color: '#8D6B10',
    fontSize: 34,
    lineHeight: 36,
    fontWeight: '900',
  },
  modalStatusPill: {
    alignSelf: 'flex-start',
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  modalStatusText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '800',
  },
  modalDescription: {
    marginTop: 16,
    color: '#3C2E34',
    fontSize: 15,
    lineHeight: 28,
  },
  modalTwoColumnGrid: {
    gap: 16,
  },
  modalInfoCard: {
    marginTop: 16,
    borderRadius: 24,
    backgroundColor: '#FAF6F7',
    padding: 18,
  },
  modalInfoLabel: {
    color: NezaPalette.primary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.4,
  },
  modalInfoText: {
    marginTop: 10,
    color: '#5C4D53',
    fontSize: 14,
    lineHeight: 24,
  },
  codeValue: {
    marginTop: 10,
    color: '#2F2327',
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '900',
  },
  qrWrap: {
    marginTop: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    padding: 12,
  },
  qrImage: {
    width: 160,
    height: 160,
    borderRadius: 16,
  },
  termRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  termDot: {
    width: 7,
    height: 7,
    borderRadius: 999,
    backgroundColor: NezaPalette.gold,
    marginTop: 9,
  },
  termText: {
    flex: 1,
    color: '#5C4D53',
    fontSize: 14,
    lineHeight: 24,
  },
});
