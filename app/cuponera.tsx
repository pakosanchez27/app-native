import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Link, useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
  getAuthToken,
  getCoupons,
  getErrorMessage,
  getSavedCoupons,
  hasUserSession,
  saveCoupon,
  subscribeSessionChange,
} from '@/services/explora-neza-api';

const fondoPattern = require('@/assets/img/fondos/fondo.png');
const fallbackCouponIcon = require('@/assets/img/iconos/coyito.png');

type CategoryChip = {
  label: string;
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
};

function formatDiscount(coupon: Coupon) {
  if (coupon.discountType === 'percentage') {
    return `-${coupon.discountValue}%`;
  }

  return `-$${coupon.discountValue} MXN`;
}

function formatExpireLabel(dateString: string) {
  if (!dateString) {
    return 'Sin fecha limite';
  }

  const expiresAt = new Date(dateString);
  const diffMs = expiresAt.getTime() - Date.now();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) {
    return 'Vence hoy';
  }

  if (diffDays === 1) {
    return 'Vence manana';
  }

  return `Vence en ${diffDays} dias`;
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

function normalizeCategory(coupon: Coupon) {
  return coupon.business.type?.trim() || 'Comercios';
}

function getCategoryIcon(label: string): React.ComponentProps<typeof MaterialIcons>['name'] {
  const category = label.toLowerCase();

  if (category.includes('cafe')) {
    return 'local-cafe';
  }

  if (category.includes('rest')) {
    return 'restaurant';
  }

  return 'storefront';
}

function getCouponAccent(coupon: Coupon) {
  const category = normalizeCategory(coupon).toLowerCase();

  if (category.includes('cafe')) {
    return {
      border: '#F2DFBF',
      chipBackground: '#F7ECD9',
      chipColor: '#8B5A12',
      badgeBackground: '#FFF8EA',
      badgeColor: '#8B5A12',
      glow: '#F6D9A0',
    };
  }

  if (category.includes('rest')) {
    return {
      border: '#EFD5C9',
      chipBackground: '#F6E4DC',
      chipColor: '#9A4025',
      badgeBackground: '#FFF3EE',
      badgeColor: '#9A4025',
      glow: '#F2B69C',
    };
  }

  return {
    border: '#E5D7ED',
    chipBackground: '#EFE7F3',
    chipColor: '#6D3D7F',
    badgeBackground: '#FAF5FF',
    badgeColor: '#6D3D7F',
    glow: '#D9C0E6',
  };
}

function formatDateLabel(value: string) {
  if (!value) {
    return 'Sin fecha visible';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function CouponDetailModal({
  coupon,
  visible,
  onClose,
}: {
  coupon: Coupon | null;
  visible: boolean;
  onClose: () => void;
}) {
  if (!coupon) {
    return null;
  }

  const terms = splitTerms(coupon.terms);

  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <Pressable style={styles.modalBackdropPressable} onPress={onClose} />
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <View style={styles.modalHeaderText}>
              <ThemedText style={styles.modalEyebrow}>Cupon disponible</ThemedText>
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

                <View style={styles.modalExpirePill}>
                  <ThemedText style={styles.modalExpireText}>{formatExpireLabel(coupon.expiresAt)}</ThemedText>
                </View>
              </View>

              <ThemedText style={styles.modalDescription}>
                {coupon.description || 'Este cupon no incluye descripcion adicional.'}
              </ThemedText>
            </View>

            <View style={styles.modalGrid}>
              <View style={styles.modalInfoCard}>
                <ThemedText style={styles.modalInfoLabel}>Vigencia</ThemedText>
                <ThemedText style={styles.modalInfoText}>
                  {coupon.startsAt ? `Disponible desde ${formatDateLabel(coupon.startsAt)}` : 'Disponible inmediatamente'}
                </ThemedText>
                <ThemedText style={styles.modalInfoText}>
                  {coupon.expiresAt ? `Hasta ${formatDateLabel(coupon.expiresAt)}` : 'Sin fecha de cierre visible'}
                </ThemedText>
              </View>

              <View style={styles.modalInfoCard}>
                <ThemedText style={styles.modalInfoLabel}>Disponibilidad</ThemedText>
                <ThemedText style={styles.modalInfoText}>Stock publicado: {coupon.stock}</ThemedText>
                <ThemedText style={styles.modalInfoText}>Tipo: {coupon.business.type || 'Comercio local'}</ThemedText>
              </View>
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

export default function CuponeraScreen() {
  const router = useRouter();
  const [selectedCoupon, setSelectedCoupon] = useState<Coupon | null>(null);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [savedCouponIds, setSavedCouponIds] = useState<(number | string)[]>([]);
  const [activeCategory, setActiveCategory] = useState('Todos');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  const [savingCouponId, setSavingCouponId] = useState<number | string | null>(null);
  const [sessionEnabled, setSessionEnabled] = useState<boolean | null>(null);

  const loadCoupons = useCallback(async () => {
    setIsLoading(true);
    setError('');

    try {
      const token = await getAuthToken();
      const signedIn = await hasUserSession();
      const [publicCoupons, savedCoupons] = await Promise.all([
        getCoupons(),
        getSavedCoupons(token),
      ]);

      setSessionEnabled(signedIn);
      setCoupons(publicCoupons);
      setSavedCouponIds(savedCoupons.map((item) => item.coupon.id).filter(Boolean));
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCoupons();
    }, [loadCoupons])
  );

  React.useEffect(() => {
    return subscribeSessionChange(() => {
      loadCoupons();
    });
  }, [loadCoupons]);

  const availableCoupons = useMemo(
    () => coupons.filter((coupon) => !savedCouponIds.includes(coupon.id)),
    [coupons, savedCouponIds]
  );

  const categories = useMemo<CategoryChip[]>(() => {
    const labels = Array.from(new Set(availableCoupons.map(normalizeCategory)));
    return [{ label: 'Todos', icon: 'confirmation-number' }, ...labels.map((label) => ({ label, icon: getCategoryIcon(label) }))];
  }, [availableCoupons]);

  const filteredCoupons = useMemo(
    () =>
      availableCoupons.filter((coupon) => {
        if (activeCategory === 'Todos') {
          return true;
        }

        return normalizeCategory(coupon) === activeCategory;
      }),
    [activeCategory, availableCoupons]
  );

  const handleSaveCoupon = useCallback(
    async (couponId: number | string) => {
      const token = await getAuthToken();

      if (!token) {
        setSaveError('Necesitas iniciar sesion para guardar cupones.');
        setSaveMessage('');
        return;
      }

      setSavingCouponId(couponId);
      setSaveError('');
      setSaveMessage('');

      try {
        const response = await saveCoupon(couponId, token);
        setSavedCouponIds((current) => (current.includes(couponId) ? current : [...current, couponId]));
        setSaveMessage(response.message);
      } catch (saveCouponError) {
        setSaveError(getErrorMessage(saveCouponError));
      } finally {
        setSavingCouponId(null);
      }
    },
    []
  );

  const heroCount = filteredCoupons.length;

  return (
    <SafeAreaView style={styles.screen}>
      <ImageBackground source={fondoPattern} resizeMode="cover" style={styles.background}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View
            pointerEvents={sessionEnabled ? 'auto' : 'none'}
            style={[styles.contentWrapper, sessionEnabled === false ? styles.disabledWrapper : null]}>
            <View style={styles.heroCard}>
              <View style={styles.heroGlowTop} />
              <View style={styles.heroGlowBottom} />
              <Pressable
                accessibilityLabel="Regresar al inicio"
                onPress={() => router.push('/')}
                style={styles.backHomeButton}>
                <MaterialIcons color={NezaPalette.primary} name="arrow-back" size={22} />
              </Pressable>

              <View style={styles.heroTopRow}>
                <View style={styles.heroCopy}>
                  <ThemedText style={styles.heroEyebrow}>Cuponera local</ThemedText>
                  <ThemedText style={styles.heroTitle}>Descubre Neza con beneficios reales</ThemedText>
                  <ThemedText style={styles.heroDescription}>
                    Explora promociones activas de comercios locales, filtra por categoria y guarda los cupones que te convenga usar en tu recorrido.
                  </ThemedText>

                  <View style={styles.heroPillsRow}>
                    <View style={styles.heroPill}>
                      <ThemedText style={styles.heroPillText}>Promociones activas</ThemedText>
                    </View>
                    <View style={styles.heroPill}>
                      <ThemedText style={styles.heroPillText}>Comercios de Neza</ThemedText>
                    </View>
                    <View style={styles.heroPill}>
                      <ThemedText style={styles.heroPillText}>Guardado rapido</ThemedText>
                    </View>
                  </View>
                </View>

                <View style={styles.heroStatsGrid}>
                  <View style={styles.heroStatCard}>
                    <ThemedText style={styles.heroStatLabel}>Cupones visibles</ThemedText>
                    <ThemedText style={styles.heroStatValue}>{heroCount}</ThemedText>
                    <ThemedText style={styles.heroStatHelp}>Disponibles segun el filtro actual.</ThemedText>
                  </View>

                  <View style={styles.heroStatCardPrimary}>
                    <ThemedText style={styles.heroStatLabelAccent}>Estado</ThemedText>
                    <ThemedText style={styles.heroPrimaryValue}>
                      {isLoading ? 'Cargando cupones...' : error ? 'Con incidencias' : 'Actualizado'}
                    </ThemedText>
                    <ThemedText style={styles.heroPrimaryHelp}>Listo para explorar descuentos locales.</ThemedText>
                  </View>
                </View>
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesRow}>
                {categories.map((category) => {
                  const isActive = category.label === activeCategory;

                  return (
                    <Pressable
                      key={category.label}
                      onPress={() => setActiveCategory(category.label)}
                      style={[styles.categoryChip, isActive ? styles.categoryChipActive : null]}>
                      <MaterialIcons
                        color={isActive ? '#7A5A00' : '#8A8480'}
                        name={category.icon}
                        size={20}
                      />
                      <ThemedText style={[styles.categoryChipText, isActive ? styles.categoryChipTextActive : null]}>
                        {category.label}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {sessionEnabled ? (
                <View style={styles.savedCouponsLinkRow}>
                  <Link href="/cupones" style={styles.savedCouponsLink}>
                    Ver mis cupones guardados
                  </Link>
                </View>
              ) : null}
            </View>

            {error ? <View style={styles.errorBanner}><ThemedText style={styles.errorText}>{error}</ThemedText></View> : null}
            {saveError ? <View style={styles.errorBanner}><ThemedText style={styles.errorText}>{saveError}</ThemedText></View> : null}
            {saveMessage ? <View style={styles.successBanner}><ThemedText style={styles.successText}>{saveMessage}</ThemedText></View> : null}

            {isLoading ? (
              <View style={styles.loaderWrap}>
                <ActivityIndicator color={NezaPalette.primary} size="large" />
                <ThemedText style={styles.loaderText}>Cargando cupones...</ThemedText>
              </View>
            ) : (
              <View style={styles.couponsGrid}>
                {filteredCoupons.map((coupon) => {
                  const accent = getCouponAccent(coupon);
                  const isSaved = savedCouponIds.includes(coupon.id);
                  const isSaving = savingCouponId === coupon.id;

                  return (
                    <View key={String(coupon.id)} style={[styles.couponCard, { borderColor: accent.border }]}>
                      <View style={[styles.couponGlow, { backgroundColor: accent.glow }]} />

                      <View style={styles.couponHeader}>
                        <View style={styles.businessRow}>
                          <View style={styles.businessLogoWrap}>
                            {coupon.business.logoUrl ? (
                              <Image source={{ uri: coupon.business.logoUrl }} style={styles.businessLogo} />
                            ) : (
                              <Image source={fallbackCouponIcon} style={styles.businessLogoFallback} />
                            )}
                          </View>

                          <View style={styles.businessCopy}>
                            <View style={[styles.businessTypeChip, { backgroundColor: accent.chipBackground }]}>
                              <ThemedText style={[styles.businessTypeText, { color: accent.chipColor }]}>
                                {coupon.business.type || 'Comercio local'}
                              </ThemedText>
                            </View>
                            <ThemedText numberOfLines={2} style={styles.businessName}>
                              {coupon.business.name}
                            </ThemedText>
                          </View>
                        </View>

                        <View style={[styles.discountBadge, { backgroundColor: accent.badgeBackground }]}>
                          <ThemedText style={[styles.discountValue, { color: accent.badgeColor }]}>
                            {formatDiscount(coupon)}
                          </ThemedText>
                          <ThemedText style={[styles.discountLabel, { color: accent.badgeColor }]}>Beneficio</ThemedText>
                        </View>
                      </View>

                      <View style={styles.couponBody}>
                        <ThemedText style={styles.couponTitle}>{coupon.title}</ThemedText>
                        <ThemedText numberOfLines={4} style={styles.couponDescription}>
                          {coupon.description || 'Sin descripcion disponible por el momento.'}
                        </ThemedText>
                      </View>

                      <View style={styles.metaRow}>
                        <View style={styles.metaPill}>
                          <View style={styles.metaIconWrap}>
                            <MaterialIcons color="#7B6B70" name="confirmation-number" size={16} />
                          </View>
                          <ThemedText style={styles.metaText}>{formatExpireLabel(coupon.expiresAt)}</ThemedText>
                        </View>

                        <View style={styles.stockPill}>
                          <ThemedText style={styles.stockText}>Stock {coupon.stock}</ThemedText>
                        </View>
                      </View>

                      <View style={styles.cardActions}>
                        <Pressable onPress={() => setSelectedCoupon(coupon)} style={styles.detailButton}>
                          <ThemedText style={styles.detailButtonText}>Ver detalle</ThemedText>
                        </Pressable>

                        <Pressable
                          disabled={isSaved || isSaving}
                          onPress={() => handleSaveCoupon(coupon.id)}
                          style={[styles.saveButton, isSaved ? styles.saveButtonDone : null]}>
                          <MaterialIcons
                            color={isSaved ? '#256C41' : NezaPalette.white}
                            name="confirmation-number"
                            size={18}
                          />
                          <ThemedText style={[styles.saveButtonText, isSaved ? styles.saveButtonTextDone : null]}>
                            {isSaving ? 'Guardando...' : isSaved ? 'Guardado' : 'Guardar'}
                          </ThemedText>
                        </Pressable>
                      </View>
                    </View>
                  );
                })}

                {!filteredCoupons.length && !error ? (
                  <View style={styles.emptyCard}>
                    <ThemedText style={styles.emptyTitle}>Aun no hay cupones disponibles en esta categoria</ThemedText>
                    <ThemedText style={styles.emptyDescription}>
                      Vuelve mas tarde o cambia el filtro para explorar otras promociones activas.
                    </ThemedText>
                  </View>
                ) : null}
              </View>
            )}
          </View>

          {sessionEnabled === false ? (
            <View style={styles.lockOverlay}>
              <View style={styles.lockCard}>
                <ThemedText style={styles.lockEyebrow}>Acceso requerido</ThemedText>
                <ThemedText style={styles.lockTitle}>Tienes que iniciar sesion para explorar la cuponera</ThemedText>
                <ThemedText style={styles.lockDescription}>
                  Configura un token de usuario real para consultar promociones, revisar detalles y preparar tus descuentos locales.
                </ThemedText>
                <Pressable onPress={() => router.push('/auth/login')} style={styles.lockButton}>
                  <ThemedText style={styles.lockButtonText}>Ir a iniciar sesion</ThemedText>
                </Pressable>
              </View>
            </View>
          ) : null}
        </ScrollView>

        <CouponDetailModal coupon={selectedCoupon} onClose={() => setSelectedCoupon(null)} visible={Boolean(selectedCoupon)} />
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
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 34,
    borderWidth: 1,
    borderColor: '#F0E4E8',
    backgroundColor: 'rgba(255,250,244,0.95)',
    padding: 24,
    shadowColor: '#611232',
    shadowOpacity: 0.1,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8,
  },
  backHomeButton: {
    position: 'absolute',
    top: 18,
    right: 18,
    zIndex: 5,
    width: 44,
    height: 44,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E7D7DD',
    backgroundColor: 'rgba(255,255,255,0.92)',
    shadowColor: '#611232',
    shadowOpacity: 0.1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  heroGlowTop: {
    position: 'absolute',
    top: -48,
    right: -52,
    width: 170,
    height: 170,
    borderRadius: 999,
    backgroundColor: 'rgba(255,209,117,0.22)',
  },
  heroGlowBottom: {
    position: 'absolute',
    bottom: -64,
    left: -30,
    width: 190,
    height: 190,
    borderRadius: 999,
    backgroundColor: 'rgba(97,18,50,0.08)',
  },
  heroTopRow: {
    gap: 20,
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
    letterSpacing: 1.8,
  },
  heroTitle: {
    color: '#1F1820',
    fontSize: 37,
    lineHeight: 38,
    fontWeight: '900',
  },
  heroDescription: {
    color: '#736A6D',
    fontSize: 16,
    lineHeight: 30,
    maxWidth: 620,
  },
  heroPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
  heroPill: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.7)',
    backgroundColor: 'rgba(255,255,255,0.82)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  heroPillText: {
    color: '#5F5156',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
  },
  heroStatsGrid: {
    gap: 12,
  },
  heroStatCard: {
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.7)',
    backgroundColor: 'rgba(255,255,255,0.88)',
    padding: 18,
  },
  heroStatCardPrimary: {
    borderRadius: 28,
    backgroundColor: NezaPalette.primary,
    padding: 18,
  },
  heroStatLabel: {
    color: '#8D6B10',
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.4,
  },
  heroStatValue: {
    marginTop: 10,
    color: '#23171C',
    fontSize: 38,
    lineHeight: 40,
    fontWeight: '900',
  },
  heroStatHelp: {
    marginTop: 6,
    color: '#7A6D71',
    fontSize: 13,
    lineHeight: 22,
  },
  heroStatLabelAccent: {
    color: '#FFD175',
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.4,
  },
  heroPrimaryValue: {
    marginTop: 10,
    color: '#FFFFFF',
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
  },
  heroPrimaryHelp: {
    marginTop: 6,
    color: 'rgba(255,255,255,0.76)',
    fontSize: 13,
    lineHeight: 22,
  },
  categoriesRow: {
    gap: 12,
    paddingTop: 18,
    paddingBottom: 4,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#F0E2E6',
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  categoryChipActive: {
    borderColor: '#F4D38D',
    backgroundColor: '#FFD175',
  },
  categoryChipText: {
    color: '#8A8480',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
  categoryChipTextActive: {
    color: '#7A5A00',
  },
  savedCouponsLinkRow: {
    alignItems: 'flex-end',
    marginTop: 16,
  },
  savedCouponsLink: {
    overflow: 'hidden',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E7D7DD',
    backgroundColor: '#FFFFFF',
    color: NezaPalette.primary,
    fontSize: 14,
    fontWeight: '800',
    paddingHorizontal: 18,
    paddingVertical: 12,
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
  successBanner: {
    borderRadius: 28,
    borderWidth: 1,
    borderColor: '#CFE8D7',
    backgroundColor: '#F3FBF6',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  successText: {
    color: '#256C41',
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
  couponsGrid: {
    gap: 16,
  },
  couponCard: {
    overflow: 'hidden',
    borderRadius: 32,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.97)',
    padding: 20,
    shadowColor: '#611232',
    shadowOpacity: 0.1,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 7,
  },
  couponGlow: {
    position: 'absolute',
    top: -18,
    right: -18,
    width: 104,
    height: 104,
    borderRadius: 999,
    opacity: 0.4,
  },
  couponHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
  },
  businessRow: {
    flex: 1,
    flexDirection: 'row',
    gap: 14,
  },
  businessLogoWrap: {
    width: 60,
    height: 60,
    borderRadius: 20,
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
    gap: 8,
  },
  businessTypeChip: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  businessTypeText: {
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  businessName: {
    color: '#392A30',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  },
  discountBadge: {
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minWidth: 92,
    alignItems: 'center',
  },
  discountValue: {
    fontSize: 24,
    lineHeight: 26,
    fontWeight: '900',
  },
  discountLabel: {
    marginTop: 4,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  couponBody: {
    gap: 10,
    marginTop: 18,
  },
  couponTitle: {
    color: '#23171C',
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '900',
  },
  couponDescription: {
    color: '#5E5257',
    fontSize: 15,
    lineHeight: 28,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 18,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  metaIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 999,
    backgroundColor: '#F4ECEF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaText: {
    color: '#8B8581',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
  },
  stockPill: {
    borderRadius: 999,
    backgroundColor: '#F8F2F4',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  stockText: {
    color: '#6D5F64',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
  },
  cardActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  detailButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5D6DB',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  detailButtonText: {
    color: NezaPalette.primary,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
  },
  saveButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  saveButtonDone: {
    backgroundColor: '#DFF3E6',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
  },
  saveButtonTextDone: {
    color: '#256C41',
  },
  emptyCard: {
    borderRadius: 32,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#DBCBD1',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 36,
    alignItems: 'center',
  },
  emptyTitle: {
    color: '#2F2327',
    fontSize: 18,
    lineHeight: 24,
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
    maxHeight: '82%',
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
    fontSize: 24,
    lineHeight: 30,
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
    borderRadius: 28,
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
    borderRadius: 20,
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
    fontSize: 30,
    lineHeight: 32,
    fontWeight: '900',
  },
  modalExpirePill: {
    alignSelf: 'flex-start',
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  modalExpireText: {
    color: '#6F6166',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  modalDescription: {
    marginTop: 16,
    color: '#3C2E34',
    fontSize: 15,
    lineHeight: 28,
  },
  modalGrid: {
    gap: 12,
    marginTop: 16,
  },
  modalInfoCard: {
    borderRadius: 24,
    backgroundColor: '#FAF6F7',
    padding: 18,
    marginTop: 16,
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
    fontSize: 15,
    lineHeight: 26,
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
