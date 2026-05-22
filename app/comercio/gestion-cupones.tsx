import { router, useFocusEffect } from 'expo-router';
import { ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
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
  CommerceCouponRedemption,
  CommerceManagedCoupon,
  CommerceManagedCouponStatus,
  fetchCommerceProfile,
  getCommerceCouponRedemptions,
  getErrorMessage,
  getManagedCommerceCoupons,
  getPrimaryCommerceEstablishment,
  logoutCommerce,
  saveManagedCommerceCoupon,
} from '@/services/explora-neza-api';

const emptyCoupon: CommerceManagedCoupon = {
  id: null,
  title: '',
  category: '',
  discountType: 'percentage',
  discountValue: '',
  stock: '',
  redeemed: 0,
  claimed: 0,
  status: 'draft',
  startsAt: '',
  expiresAt: '',
  description: '',
  terms: '',
  highlight: '',
};

type FeedbackModalState = {
  visible: boolean;
  title: string;
  message: string;
  tone: 'success' | 'error' | 'info';
};

const statusMeta: Record<
  CommerceManagedCouponStatus,
  {
    label: string;
    chip: View['props']['style'];
    text: View['props']['style'];
  }
> = {
  active: {
    label: 'Activos',
    chip: { backgroundColor: '#ECF8F0' },
    text: { color: '#256C41' },
  },
  draft: {
    label: 'Borradores',
    chip: { backgroundColor: '#FFF4DF' },
    text: { color: '#8D6B10' },
  },
  expired: {
    label: 'Finalizados',
    chip: { backgroundColor: '#F3EDF0' },
    text: { color: '#765F68' },
  },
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

function formatDiscount(coupon: CommerceManagedCoupon) {
  if (coupon.discountType === 'percentage') {
    return `${coupon.discountValue || 0}%`;
  }

  return coupon.discountValue ? `$${coupon.discountValue} MXN` : '$0 MXN';
}

function parseInputDate(value?: string) {
  if (!value) {
    return new Date();
  }

  const parts = value.split('-').map((item) => Number(item));

  if (parts.length !== 3 || parts.some((item) => Number.isNaN(item))) {
    return new Date();
  }

  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function formatInputDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function formatMonthLabel(date: Date) {
  return new Intl.DateTimeFormat('es-MX', {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function isSameDay(left: Date, right: Date) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

function buildCalendarCells(date: Date) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const totalDays = lastDay.getDate();
  const cells: (number | null)[] = [];

  for (let index = 0; index < startOffset; index += 1) {
    cells.push(null);
  }

  for (let day = 1; day <= totalDays; day += 1) {
    cells.push(day);
  }

  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  return cells;
}

function CalendarPicker({
  value,
  onChange,
}: {
  value: Date;
  onChange: (date: Date) => void;
}) {
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(value.getFullYear(), value.getMonth(), 1));

  useEffect(() => {
    setVisibleMonth(new Date(value.getFullYear(), value.getMonth(), 1));
  }, [value]);

  const cells = useMemo(() => buildCalendarCells(visibleMonth), [visibleMonth]);

  return (
    <View style={styles.calendarWrap}>
      <View style={styles.calendarHeader}>
        <Pressable
          onPress={() => setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1))}
          style={styles.calendarArrow}>
          <ThemedText style={styles.calendarArrowText}>{'<'}</ThemedText>
        </Pressable>
        <ThemedText style={styles.calendarMonthText}>{formatMonthLabel(visibleMonth)}</ThemedText>
        <Pressable
          onPress={() => setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1))}
          style={styles.calendarArrow}>
          <ThemedText style={styles.calendarArrowText}>{'>'}</ThemedText>
        </Pressable>
      </View>

      <View style={styles.calendarWeekRow}>
        {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((label, index) => (
          <View key={`${label}-${index}`} style={styles.calendarWeekCell}>
            <ThemedText style={styles.calendarWeekLabel}>{label}</ThemedText>
          </View>
        ))}
      </View>

      <View style={styles.calendarGrid}>
        {cells.map((day, index) => {
          if (!day) {
            return <View key={`empty-${index}`} style={styles.calendarDayCell} />;
          }

          const date = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day);
          const isSelected = isSameDay(date, value);

          return (
            <View key={`${visibleMonth.getMonth()}-${day}`} style={styles.calendarDayCell}>
              <Pressable
                onPress={() => onChange(date)}
                style={[styles.calendarDayButton, isSelected ? styles.calendarDayButtonActive : null]}>
                <ThemedText style={[styles.calendarDayText, isSelected ? styles.calendarDayTextActive : null]}>
                  {String(day)}
                </ThemedText>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function StatCard({ label, value, helper }: { label: string; value: number; helper: string }) {
  return (
    <View style={styles.statCard}>
      <ThemedText style={styles.statEyebrow}>{label}</ThemedText>
      <ThemedText style={styles.statValue}>{String(value)}</ThemedText>
      <ThemedText style={styles.statHelper}>{helper}</ThemedText>
    </View>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  keyboardType = 'default',
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'numeric';
}) {
  return (
    <View style={styles.fieldWrap}>
      <ThemedText style={styles.fieldLabel}>{label}</ThemedText>
      <TextInput
        keyboardType={keyboardType}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor="#9A8E92"
        style={styles.fieldInput}
        value={value}
      />
    </View>
  );
}

function DateField({
  label,
  value,
  onPress,
}: {
  label: string;
  value: string;
  onPress: () => void;
}) {
  return (
    <View style={styles.fieldWrap}>
      <ThemedText style={styles.fieldLabel}>{label}</ThemedText>
      <Pressable onPress={onPress} style={styles.fieldInputButton}>
        <ThemedText style={value ? styles.fieldInputButtonText : styles.fieldInputButtonPlaceholder}>
          {value || 'Selecciona una fecha'}
        </ThemedText>
      </Pressable>
    </View>
  );
}

function TextareaField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <View style={styles.fieldWrap}>
      <ThemedText style={styles.fieldLabel}>{label}</ThemedText>
      <TextInput
        multiline
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor="#9A8E92"
        style={styles.textArea}
        textAlignVertical="top"
        value={value}
      />
    </View>
  );
}

function TogglePillGroup<T extends string>({
  items,
  value,
  onChange,
}: {
  items: { key: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.toggleWrap}>
      {items.map((item) => (
        <Pressable
          key={item.key}
          onPress={() => onChange(item.key)}
          style={[styles.togglePill, value === item.key ? styles.togglePillActive : null]}>
          <ThemedText style={[styles.togglePillText, value === item.key ? styles.togglePillTextActive : null]}>
            {item.label}
          </ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

function BottomSheetModal({
  visible,
  children,
  onClose,
}: {
  visible: boolean;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible={visible}>
      <View style={styles.modalBackdrop}>
        <Pressable onPress={onClose} style={StyleSheet.absoluteFillObject} />
        <View style={styles.modalCard}>{children}</View>
      </View>
    </Modal>
  );
}

function CouponEditorModal({
  coupon,
  visible,
  isSaving,
  onClose,
  onChange,
  onSave,
  onReset,
}: {
  coupon: CommerceManagedCoupon | null;
  visible: boolean;
  isSaving: boolean;
  onClose: () => void;
  onChange: (field: keyof CommerceManagedCoupon, value: string) => void;
  onSave: () => void;
  onReset: () => void;
}) {
  const [activeDateField, setActiveDateField] = useState<'startsAt' | 'expiresAt' | null>(null);
  const [pickerDate, setPickerDate] = useState(new Date());

  useEffect(() => {
    if (!visible) {
      setActiveDateField(null);
    }
  }, [visible]);

  if (!coupon) {
    return null;
  }

  const openDatePicker = (field: 'startsAt' | 'expiresAt') => {
    const nextDate = parseInputDate(coupon[field]);
    setPickerDate(nextDate);
    setActiveDateField(field);
  };

  const confirmDatePicker = () => {
    if (!activeDateField) {
      return;
    }

    onChange(activeDateField, formatInputDate(pickerDate));
    setActiveDateField(null);
  };

  return (
    <BottomSheetModal onClose={onClose} visible={visible}>
      <View style={styles.modalHeader}>
        <View style={styles.modalHeaderCopy}>
          <ThemedText style={styles.modalEyebrow}>{coupon.id == null ? 'Nuevo cupon' : 'Editar cupon'}</ThemedText>
          <ThemedText style={styles.modalTitle}>
            {coupon.id == null ? 'Configura una nueva promocion' : coupon.title || 'Actualizar cupon'}
          </ThemedText>
          <ThemedText style={styles.modalSubtitle}>
            Define la oferta, controla la vigencia y prepara las reglas de esta promocion.
          </ThemedText>
        </View>
        <Pressable onPress={onClose} style={styles.closeButton}>
          <ThemedText style={styles.closeButtonText}>×</ThemedText>
        </Pressable>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.modalBody}>
          <Field
            label="Titulo"
            onChange={(value) => onChange('title', value)}
            placeholder="Ej. 20% en desayuno completo"
            value={coupon.title}
          />

          <View style={styles.gridTwo}>
            <View style={styles.fieldWrap}>
              <ThemedText style={styles.fieldLabel}>Estado</ThemedText>
              <TogglePillGroup
                items={[
                  { key: 'draft', label: 'Borrador' },
                  { key: 'active', label: 'Activo' },
                  { key: 'expired', label: 'Finalizado' },
                ]}
                onChange={(value) => onChange('status', value)}
                value={coupon.status}
              />
            </View>
          </View>

          <View style={styles.gridThree}>
            <View style={styles.fieldWrap}>
              <ThemedText style={styles.fieldLabel}>Tipo</ThemedText>
              <TogglePillGroup
                items={[
                  { key: 'percentage', label: 'Porcentaje' },
                  { key: 'fixed', label: 'Monto fijo' },
                ]}
                onChange={(value) => onChange('discountType', value)}
                value={coupon.discountType}
              />
            </View>
            <Field
              keyboardType="numeric"
              label="Valor"
              onChange={(value) => onChange('discountValue', value)}
              placeholder="20"
              value={coupon.discountValue}
            />
            <Field
              keyboardType="numeric"
              label="Stock"
              onChange={(value) => onChange('stock', value)}
              placeholder="100"
              value={coupon.stock}
            />
          </View>

          <View style={styles.gridTwo}>
            <DateField
              label="Inicio"
              onPress={() => openDatePicker('startsAt')}
              value={coupon.startsAt}
            />
            <DateField
              label="Fin"
              onPress={() => openDatePicker('expiresAt')}
              value={coupon.expiresAt}
            />
          </View>

          {activeDateField ? (
            <View style={styles.inlineDatePickerCard}>
              <ThemedText style={styles.modalEyebrow}>Seleccionar fecha</ThemedText>
              <ThemedText style={styles.datePickerTitle}>
                {activeDateField === 'startsAt' ? 'Fecha de inicio' : 'Fecha de fin'}
              </ThemedText>
              <View style={styles.datePickerFrame}>
                <CalendarPicker onChange={setPickerDate} value={pickerDate} />
              </View>
              <View style={styles.datePickerActions}>
                <Pressable onPress={() => setActiveDateField(null)} style={styles.secondaryButtonSmall}>
                  <ThemedText style={styles.secondaryButtonText}>Cancelar</ThemedText>
                </Pressable>
                <Pressable onPress={confirmDatePicker} style={styles.primaryButtonSmall}>
                  <ThemedText style={styles.primaryButtonText}>Usar fecha</ThemedText>
                </Pressable>
              </View>
            </View>
          ) : null}

          <TextareaField
            label="Descripcion"
            onChange={(value) => onChange('description', value)}
            placeholder="Cuenta de que trata el beneficio y cuando conviene usarlo."
            value={coupon.description}
          />

          <TextareaField
            label="Terminos y condiciones"
            onChange={(value) => onChange('terms', value)}
            placeholder="Ej. Un canje por usuario. No acumulable. Solo en consumo local."
            value={coupon.terms}
          />

          <Field
            label="Nota estrategica"
            onChange={(value) => onChange('highlight', value)}
            placeholder="Ej. Ideal para reactivar ventas en horas valle"
            value={coupon.highlight}
          />

          <View style={styles.previewCard}>
            <ThemedText style={styles.previewEyebrow}>Vista previa rapida</ThemedText>
            <ThemedText style={styles.previewTitle}>{coupon.title || 'Nombre del cupon'}</ThemedText>
            <ThemedText style={styles.previewDescription}>
              {coupon.description || 'Aqui aparecera la descripcion del cupon.'}
            </ThemedText>
            <View style={styles.previewDiscountBox}>
              <ThemedText style={styles.previewDiscountLabel}>Descuento</ThemedText>
              <ThemedText style={styles.previewDiscountValue}>{formatDiscount(coupon)}</ThemedText>
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={styles.modalActions}>
        <Pressable onPress={onSave} style={styles.primaryButton} disabled={isSaving}>
          <ThemedText style={styles.primaryButtonText}>
            {isSaving ? 'Guardando...' : coupon.id == null ? 'Crear cupon' : 'Actualizar cupon'}
          </ThemedText>
        </Pressable>
        <Pressable onPress={onReset} style={styles.secondaryButton} disabled={isSaving}>
          <ThemedText style={styles.secondaryButtonText}>Limpiar formulario</ThemedText>
        </Pressable>
      </View>
    </BottomSheetModal>
  );
}

function CouponRedemptionsModal({
  coupon,
  redemptions,
  visible,
  isLoading,
  error,
  onClose,
}: {
  coupon: CommerceManagedCoupon | null;
  redemptions: CommerceCouponRedemption[];
  visible: boolean;
  isLoading: boolean;
  error: string;
  onClose: () => void;
}) {
  const pageSize = 12;
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const filteredRedemptions = useMemo(() => {
    const normalized = search.trim().toLowerCase();

    if (!normalized) {
      return redemptions;
    }

    return redemptions.filter((item) => {
      return (
        item.user.name.toLowerCase().includes(normalized) ||
        item.user.email.toLowerCase().includes(normalized) ||
        item.user.telefono.toLowerCase().includes(normalized) ||
        item.uniqueCode.toLowerCase().includes(normalized)
      );
    });
  }, [redemptions, search]);

  const totalPages = Math.max(1, Math.ceil(filteredRedemptions.length / pageSize));
  const visibleRedemptions = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredRedemptions.slice(start, start + pageSize);
  }, [filteredRedemptions, page]);

  useEffect(() => {
    setPage(1);
  }, [coupon?.id, search]);

  useEffect(() => {
    setPage((current) => Math.min(current, totalPages));
  }, [totalPages]);

  if (!coupon) {
    return null;
  }

  return (
    <BottomSheetModal onClose={onClose} visible={visible}>
      <View style={styles.modalHeader}>
        <View style={styles.modalHeaderCopy}>
          <ThemedText style={styles.modalEyebrow}>Canjes del cupon</ThemedText>
          <ThemedText style={styles.modalTitle}>{coupon.title}</ThemedText>
          <ThemedText style={styles.modalSubtitle}>
            Consulta que usuarios ya redimieron este beneficio y el momento exacto del canje.
          </ThemedText>
        </View>
        <Pressable onPress={onClose} style={styles.closeButton}>
          <ThemedText style={styles.closeButtonText}>×</ThemedText>
        </Pressable>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.modalBody}>
          {isLoading ? (
            <View style={styles.modalLoaderWrap}>
              <ActivityIndicator color={NezaPalette.primary} size="large" />
              <ThemedText style={styles.loaderText}>Cargando canjes...</ThemedText>
            </View>
          ) : error ? (
            <View style={styles.errorCard}>
              <ThemedText style={styles.errorText}>{error}</ThemedText>
            </View>
          ) : redemptions.length ? (
            <>
              <View style={styles.filtersCard}>
                <View style={styles.filterStatRow}>
                  <View style={styles.filterBadge}>
                    <ThemedText style={styles.filterBadgeText}>{redemptions.length} canjes totales</ThemedText>
                  </View>
                  <View style={styles.filterBadge}>
                    <ThemedText style={styles.filterBadgeText}>{filteredRedemptions.length} visibles</ThemedText>
                  </View>
                </View>

                <TextInput
                  onChangeText={setSearch}
                  placeholder="Buscar por nombre, correo, telefono o codigo"
                  placeholderTextColor="#9A8E92"
                  style={styles.searchInput}
                  value={search}
                />
              </View>

              {filteredRedemptions.length ? (
                <>
                  <View style={styles.redemptionList}>
                    {visibleRedemptions.map((item) => (
                      <View key={String(item.id)} style={styles.redemptionCard}>
                        <View style={styles.redemptionColumn}>
                          <ThemedText style={styles.redemptionName}>{item.user.name}</ThemedText>
                          <ThemedText style={styles.redemptionMeta}>{item.user.email}</ThemedText>
                          <ThemedText style={styles.redemptionMeta}>{item.user.telefono}</ThemedText>
                        </View>
                        <View style={styles.redemptionColumn}>
                          <ThemedText style={styles.redemptionDate}>{formatShortDate(item.redeemedAt)}</ThemedText>
                          <ThemedText style={styles.redemptionMeta}>
                            {formatDateTime(item.redeemedAt).split(', ').slice(-1)[0]}
                          </ThemedText>
                        </View>
                        <View style={styles.redemptionCodeWrap}>
                          <ThemedText style={styles.redemptionCode}>{item.uniqueCode}</ThemedText>
                        </View>
                      </View>
                    ))}
                  </View>

                  {totalPages > 1 ? (
                    <View style={styles.paginationRow}>
                      <ThemedText style={styles.paginationText}>
                        Pagina {page} de {totalPages}
                      </ThemedText>
                      <View style={styles.paginationButtons}>
                        <Pressable
                          disabled={page === 1}
                          onPress={() => setPage((current) => Math.max(1, current - 1))}
                          style={[styles.secondaryButtonSmall, page === 1 ? styles.buttonDisabled : null]}>
                          <ThemedText style={styles.secondaryButtonText}>Anterior</ThemedText>
                        </Pressable>
                        <Pressable
                          disabled={page === totalPages}
                          onPress={() => setPage((current) => Math.min(totalPages, current + 1))}
                          style={[styles.primaryButtonSmall, page === totalPages ? styles.buttonDisabled : null]}>
                          <ThemedText style={styles.primaryButtonText}>Siguiente</ThemedText>
                        </Pressable>
                      </View>
                    </View>
                  ) : null}
                </>
              ) : (
                <View style={styles.emptyCard}>
                  <ThemedText style={styles.emptyText}>No hay canjes que coincidan con esa busqueda.</ThemedText>
                </View>
              )}
            </>
          ) : (
            <View style={styles.emptyCard}>
              <ThemedText style={styles.emptyText}>Este cupon todavia no tiene canjes registrados.</ThemedText>
            </View>
          )}
        </View>
      </ScrollView>
    </BottomSheetModal>
  );
}

export default function CommerceCouponsScreen() {
  const [commerceUser, setCommerceUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isClosingSession, setIsClosingSession] = useState(false);
  const [coupons, setCoupons] = useState<CommerceManagedCoupon[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<'all' | CommerceManagedCouponStatus>('all');
  const [search, setSearch] = useState('');
  const [editor, setEditor] = useState<CommerceManagedCoupon | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedbackModal, setFeedbackModal] = useState<FeedbackModalState>({
    visible: false,
    title: '',
    message: '',
    tone: 'info',
  });
  const [selectedCouponForRedemptions, setSelectedCouponForRedemptions] = useState<CommerceManagedCoupon | null>(null);
  const [couponRedemptions, setCouponRedemptions] = useState<CommerceCouponRedemption[]>([]);
  const [isLoadingRedemptions, setIsLoadingRedemptions] = useState(false);
  const [redemptionsError, setRedemptionsError] = useState('');

  const establishment = useMemo(() => getPrimaryCommerceEstablishment(commerceUser?.raw), [commerceUser]);
  const establishmentCategory = establishment?.tipo?.nombre?.trim?.() || 'Establecimiento';

  const showFeedbackModal = useCallback((title: string, message: string, tone: FeedbackModalState['tone']) => {
    setFeedbackModal({
      visible: true,
      title,
      message,
      tone,
    });
  }, []);

  const hideFeedbackModal = useCallback(() => {
    setFeedbackModal((current) => ({
      ...current,
      visible: false,
    }));
  }, []);

  const filteredCoupons = useMemo(() => {
    return coupons.filter((coupon) => {
      const matchesStatus = selectedStatus === 'all' || coupon.status === selectedStatus;
      const normalizedSearch = search.trim().toLowerCase();
      const matchesSearch =
        !normalizedSearch ||
        coupon.title.toLowerCase().includes(normalizedSearch) ||
        coupon.category.toLowerCase().includes(normalizedSearch);

      return matchesStatus && matchesSearch;
    });
  }, [coupons, search, selectedStatus]);

  const stats = useMemo(() => {
    const activeCount = coupons.filter((item) => item.status === 'active').length;
    const totalClaimed = coupons.reduce((sum, item) => sum + item.claimed, 0);
    const totalRedeemed = coupons.reduce((sum, item) => sum + item.redeemed, 0);

    return {
      activeCount,
      totalClaimed,
      totalRedeemed,
    };
  }, [coupons]);

  const loadScreen = useCallback(async () => {
    setIsLoading(true);

    try {
      const profile = await fetchCommerceProfile();
      setCommerceUser(profile);
      const commerceCoupons = await getManagedCommerceCoupons();
      setCoupons(commerceCoupons);
    } catch (error) {
      const message = getErrorMessage(error);
      const status = (error as Error & { status?: number })?.status;

      if (status === 401) {
        router.replace('/auth/comercios/login');
        return;
      }

      showFeedbackModal('Error', message, 'error');
    } finally {
      setIsLoading(false);
    }
  }, [showFeedbackModal]);

  useFocusEffect(
    useCallback(() => {
      loadScreen();
    }, [loadScreen])
  );

  const handleCommerceLogout = useCallback(async () => {
    if (isClosingSession) {
      return;
    }

    setIsClosingSession(true);

    try {
      await logoutCommerce();
    } finally {
      setIsClosingSession(false);
      router.replace('/auth/comercios/login');
    }
  }, [isClosingSession]);

  const handleCreateNew = useCallback(() => {
    setEditor({
      ...emptyCoupon,
      category: establishmentCategory,
      id: null,
    });
    setIsEditorOpen(true);
    hideFeedbackModal();
  }, [establishmentCategory, hideFeedbackModal]);

  const handleSelectCoupon = useCallback(
    (coupon: CommerceManagedCoupon) => {
      setEditor({
        ...coupon,
        category: coupon.category || establishmentCategory,
      });
      setIsEditorOpen(true);
      hideFeedbackModal();
    },
    [establishmentCategory, hideFeedbackModal]
  );

  const handleEditorChange = useCallback((field: keyof CommerceManagedCoupon, value: string) => {
    setEditor((prev) => (prev ? { ...prev, [field]: value } : prev));
    hideFeedbackModal();
  }, [hideFeedbackModal]);

  const handleSave = useCallback(async () => {
    if (!editor?.title.trim() || !editor.discountValue || !editor.stock) {
      const message = 'Completa titulo, descuento y stock para guardar el cupon.';
      showFeedbackModal('Gestion de cupones', message, 'error');
      return;
    }

    setIsSaving(true);
    hideFeedbackModal();

    try {
      const savedCoupon = await saveManagedCommerceCoupon({
        id: editor.id,
        title: editor.title.trim(),
        description: editor.description.trim() || null,
        discountType: editor.discountType,
        discountValue: Number(editor.discountValue),
        stock: Number(editor.stock),
        startsAt: editor.startsAt || null,
        expiresAt: editor.expiresAt || null,
        terms: editor.terms.trim() || null,
        isActive: editor.status === 'active',
      });

      setCoupons((prev) =>
        editor.id != null
          ? prev.map((coupon) => (coupon.id === savedCoupon.id ? { ...coupon, ...savedCoupon } : coupon))
          : [savedCoupon, ...prev]
      );
      setEditor(savedCoupon);
      setIsEditorOpen(false);
      const message = editor.id != null ? 'Cupon actualizado correctamente.' : 'Cupon creado correctamente.';
      showFeedbackModal('Gestion de cupones', message, 'success');
    } catch (error) {
      const status = (error as Error & { status?: number })?.status;

      if (status === 401) {
        router.replace('/auth/comercios/login');
        return;
      }

      const message = getErrorMessage(error);
      showFeedbackModal('Gestion de cupones', message, 'error');
    } finally {
      setIsSaving(false);
    }
  }, [editor, hideFeedbackModal, showFeedbackModal]);

  const handleToggleStatus = useCallback((couponId: string | number | null) => {
    setCoupons((prev) =>
      prev.map((coupon) => {
        if (coupon.id !== couponId) {
          return coupon;
        }

        const nextStatus: CommerceManagedCouponStatus = coupon.status === 'active' ? 'draft' : 'active';
        const updatedCoupon = { ...coupon, status: nextStatus };

        setEditor((current) => (current?.id === couponId ? updatedCoupon : current));
        return updatedCoupon;
      })
    );
  }, []);

  const handleOpenRedemptions = useCallback(async (coupon: CommerceManagedCoupon) => {
    setSelectedCouponForRedemptions(coupon);
    setCouponRedemptions([]);
    setRedemptionsError('');
    setIsLoadingRedemptions(true);

    try {
      const data = await getCommerceCouponRedemptions(coupon.id as string | number);
      setCouponRedemptions(data);
    } catch (error) {
      const status = (error as Error & { status?: number })?.status;

      if (status === 401) {
        router.replace('/auth/comercios/login');
        return;
      }

      setRedemptionsError(getErrorMessage(error));
    } finally {
      setIsLoadingRedemptions(false);
    }
  }, []);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ImageBackground
          resizeMode="cover"
          source={require('@/assets/img/fondos/fondo.png')}
          style={styles.background}>
          <View style={styles.loaderScreen}>
            <ActivityIndicator color={NezaPalette.primary} size="large" />
            <ThemedText style={styles.loaderText}>Cargando cupones...</ThemedText>
          </View>
        </ImageBackground>
      </SafeAreaView>
    );
  }

  if (!commerceUser) {
    return null;
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ImageBackground
        resizeMode="cover"
        source={require('@/assets/img/fondos/fondo.png')}
        style={styles.background}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <CommerceScreenShell
            activeRoute="/comercio/gestion-cupones"
            isClosingSession={isClosingSession}
            onLogout={handleCommerceLogout}
            user={commerceUser}>
            <View style={styles.content}>
              <View style={styles.heroCard}>
                <ThemedText style={styles.heroEyebrow}>Gestion de cupones</ThemedText>
                <ThemedText style={styles.heroTitle}>
                  Controla promociones, stock y vigencia desde un solo lugar
                </ThemedText>
                <ThemedText style={styles.heroDescription}>
                  {establishment?.nombre_est || 'Tu comercio'} puede crear descuentos, revisar su desempeno y preparar
                  nuevas campanas para la cuponera.
                </ThemedText>

                <View style={styles.responsibleCard}>
                  <ThemedText style={styles.responsibleEyebrow}>Responsable</ThemedText>
                  <ThemedText style={styles.responsibleName}>
                    {commerceUser?.raw?.nombre_p || commerceUser?.name || 'Usuario administrador'}
                  </ThemedText>
                  <ThemedText style={styles.responsibleText}>
                    Panel preparado para alta, edicion y seguimiento de cupones.
                  </ThemedText>
                </View>
              </View>

              <View style={styles.statsGrid}>
                <StatCard
                  helper="Promociones publicadas y listas para que el turista las obtenga."
                  label="Cupones activos"
                  value={stats.activeCount}
                />
                <StatCard
                  helper="Veces que los usuarios agregaron cupones a su cuponera."
                  label="Cupones guardados"
                  value={stats.totalClaimed}
                />
                <StatCard
                  helper="Beneficios ya usados en caja o durante la visita."
                  label="Cupones redimidos"
                  value={stats.totalRedeemed}
                />
              </View>

              <View style={styles.filtersCard}>
                <TogglePillGroup
                  items={[
                    { key: 'all', label: 'Todos' },
                    { key: 'active', label: 'Activos' },
                    { key: 'draft', label: 'Borradores' },
                    { key: 'expired', label: 'Finalizados' },
                  ]}
                  onChange={(value) => setSelectedStatus(value)}
                  value={selectedStatus}
                />

                <TextInput
                  onChangeText={setSearch}
                  placeholder="Buscar cupon por nombre o categoria"
                  placeholderTextColor="#9A8E92"
                  style={styles.searchInput}
                  value={search}
                />

                <Pressable onPress={handleCreateNew} style={styles.primaryButton}>
                  <ThemedText style={styles.primaryButtonText}>Crear cupon</ThemedText>
                </Pressable>
              </View>

              <View style={styles.couponList}>
                {filteredCoupons.map((coupon) => {
                  const meta = statusMeta[coupon.status] || statusMeta.draft;

                  return (
                    <View key={String(coupon.id)} style={styles.couponCard}>
                      <View style={styles.couponHeader}>
                        <View style={styles.couponHeaderCopy}>
                          <View style={styles.couponBadgeRow}>
                            <View style={[styles.statusChip, meta.chip]}>
                              <ThemedText style={[styles.statusChipText, meta.text]}>{meta.label}</ThemedText>
                            </View>
                            <ThemedText style={styles.categoryText}>{coupon.category}</ThemedText>
                          </View>

                          <ThemedText style={styles.couponTitle}>{coupon.title}</ThemedText>
                          <ThemedText style={styles.couponDescription}>{coupon.description}</ThemedText>
                          {coupon.highlight ? <ThemedText style={styles.couponHighlight}>{coupon.highlight}</ThemedText> : null}
                        </View>

                        <View style={styles.discountCard}>
                          <ThemedText style={styles.discountLabel}>Descuento</ThemedText>
                          <ThemedText style={styles.discountValue}>{formatDiscount(coupon)}</ThemedText>
                        </View>
                      </View>

                      <View style={styles.couponMetaGrid}>
                        <View style={styles.couponMetaBox}>
                          <ThemedText style={styles.couponMetaLabel}>Vigencia</ThemedText>
                          <ThemedText style={styles.couponMetaValue}>
                            {coupon.startsAt || 'Sin inicio'} al {coupon.expiresAt || 'Sin fin'}
                          </ThemedText>
                        </View>
                        <View style={styles.couponMetaBox}>
                          <ThemedText style={styles.couponMetaLabel}>Stock / guardados</ThemedText>
                          <ThemedText style={styles.couponMetaValue}>
                            {coupon.stock || '0'} / {coupon.claimed}
                          </ThemedText>
                        </View>
                        <View style={styles.couponMetaBox}>
                          <ThemedText style={styles.couponMetaLabel}>Redenciones</ThemedText>
                          <ThemedText style={styles.couponMetaValue}>{String(coupon.redeemed)}</ThemedText>
                        </View>
                      </View>

                      <View style={styles.couponActions}>
                        <Pressable onPress={() => handleSelectCoupon(coupon)} style={styles.primaryButton}>
                          <ThemedText style={styles.primaryButtonText}>Editar cupon</ThemedText>
                        </Pressable>
                        <Pressable onPress={() => handleOpenRedemptions(coupon)} style={styles.secondaryButtonWide}>
                          <ThemedText style={styles.secondaryButtonText}>Ver canjes</ThemedText>
                        </Pressable>
                        {coupon.status !== 'expired' ? (
                          <Pressable onPress={() => handleToggleStatus(coupon.id)} style={styles.secondaryButtonWide}>
                            <ThemedText style={styles.secondaryButtonText}>
                              {coupon.status === 'active' ? 'Pausar cupon' : 'Activar cupon'}
                            </ThemedText>
                          </Pressable>
                        ) : null}
                      </View>
                    </View>
                  );
                })}

                {!filteredCoupons.length ? (
                  <View style={styles.emptyCard}>
                    <ThemedText style={styles.emptyText}>No hay cupones que coincidan con ese filtro.</ThemedText>
                  </View>
                ) : null}
              </View>
            </View>
          </CommerceScreenShell>
        </ScrollView>

        <CouponEditorModal
          coupon={isEditorOpen ? editor : null}
          isSaving={isSaving}
          onChange={handleEditorChange}
          onClose={() => setIsEditorOpen(false)}
          onReset={() => setEditor((current) => ({ ...emptyCoupon, category: establishmentCategory, id: current?.id ?? null }))}
          onSave={handleSave}
          visible={isEditorOpen}
        />

        <CouponRedemptionsModal
          coupon={selectedCouponForRedemptions}
          error={redemptionsError}
          isLoading={isLoadingRedemptions}
          onClose={() => {
            setSelectedCouponForRedemptions(null);
            setCouponRedemptions([]);
            setRedemptionsError('');
          }}
          redemptions={couponRedemptions}
          visible={Boolean(selectedCouponForRedemptions)}
        />
        <CommerceBottomBar activeRoute="/comercio/gestion-cupones" />
      </ImageBackground>

      <Modal animationType="fade" onRequestClose={hideFeedbackModal} transparent visible={feedbackModal.visible}>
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
    padding: 12,
    paddingBottom: 44,
  },
  content: {
    gap: 18,
    paddingTop: 14,
  },
  loaderScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loaderText: {
    color: NezaPalette.primary,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  },
  heroCard: {
    borderRadius: 30,
    borderWidth: 1,
    borderColor: '#F0E3E7',
    backgroundColor: 'rgba(255,251,252,0.96)',
    padding: 20,
    gap: 18,
  },
  heroEyebrow: {
    color: '#8D6B10',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  heroTitle: {
    color: '#23171C',
    fontSize: 28,
    lineHeight: 36,
    fontWeight: '900',
  },
  heroDescription: {
    color: '#6F6166',
    fontSize: 16,
    lineHeight: 30,
  },
  responsibleCard: {
    borderRadius: 24,
    backgroundColor: '#FFF7F8',
    padding: 18,
    gap: 8,
  },
  responsibleEyebrow: {
    color: NezaPalette.primary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  responsibleName: {
    color: '#23171C',
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '800',
  },
  responsibleText: {
    color: '#6F6166',
    fontSize: 14,
    lineHeight: 24,
  },
  statsGrid: {
    gap: 16,
  },
  statCard: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#F0E4E8',
    backgroundColor: '#FFFFFF',
    padding: 18,
  },
  statEyebrow: {
    color: '#8D6B10',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  statValue: {
    marginTop: 10,
    color: '#23171C',
    fontSize: 34,
    lineHeight: 36,
    fontWeight: '900',
  },
  statHelper: {
    marginTop: 10,
    color: '#6F6166',
    fontSize: 14,
    lineHeight: 24,
  },
  filtersCard: {
    borderRadius: 28,
    borderWidth: 1,
    borderColor: '#F0E4E8',
    backgroundColor: '#FFFFFF',
    padding: 18,
    gap: 14,
  },
  toggleWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  togglePill: {
    borderRadius: 999,
    backgroundColor: '#F8F2F4',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  togglePillActive: {
    backgroundColor: NezaPalette.primary,
  },
  togglePillText: {
    color: '#6D5A61',
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '700',
  },
  togglePillTextActive: {
    color: NezaPalette.white,
  },
  searchInput: {
    height: 50,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#EADDE2',
    backgroundColor: '#FCF9F8',
    paddingHorizontal: 18,
    color: '#24181D',
    fontSize: 14,
  },
  primaryButton: {
    minHeight: 50,
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  primaryButtonSmall: {
    minHeight: 44,
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  primaryButtonText: {
    color: NezaPalette.white,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
  },
  secondaryButton: {
    minHeight: 50,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E6D8DD',
    backgroundColor: NezaPalette.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  secondaryButtonWide: {
    minHeight: 50,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5D7DC',
    backgroundColor: NezaPalette.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  secondaryButtonSmall: {
    minHeight: 44,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5D7DC',
    backgroundColor: NezaPalette.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  secondaryButtonText: {
    color: NezaPalette.primary,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
  couponList: {
    gap: 16,
    paddingBottom: 24,
  },
  couponCard: {
    borderRadius: 28,
    borderWidth: 1,
    borderColor: '#F0E4E8',
    backgroundColor: '#FFFFFF',
    padding: 18,
    gap: 16,
  },
  couponHeader: {
    gap: 16,
  },
  couponHeaderCopy: {
    gap: 8,
  },
  couponBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusChip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  statusChipText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  categoryText: {
    color: '#8D6B10',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  couponTitle: {
    color: '#23171C',
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '900',
  },
  couponDescription: {
    color: '#6F6166',
    fontSize: 14,
    lineHeight: 24,
  },
  couponHighlight: {
    color: NezaPalette.primary,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '600',
  },
  discountCard: {
    borderRadius: 24,
    backgroundColor: '#FFF4E6',
    paddingHorizontal: 16,
    paddingVertical: 14,
    alignSelf: 'flex-start',
    minWidth: 180,
  },
  discountLabel: {
    color: '#8D6B10',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  discountValue: {
    marginTop: 8,
    color: '#8D6B10',
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '900',
  },
  couponMetaGrid: {
    gap: 12,
  },
  couponMetaBox: {
    borderRadius: 20,
    backgroundColor: '#FAF5F7',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  couponMetaLabel: {
    color: '#7E6870',
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  couponMetaValue: {
    marginTop: 8,
    color: '#23171C',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  couponActions: {
    gap: 12,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(29,17,22,0.6)',
    paddingHorizontal: 12,
    paddingTop: 24,
    paddingBottom: 18,
  },
  modalCard: {
    maxHeight: '92%',
    borderRadius: 32,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    backgroundColor: '#FFFFFF',
    padding: 18,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 14,
    marginBottom: 16,
  },
  modalHeaderCopy: {
    flex: 1,
    gap: 8,
  },
  modalEyebrow: {
    color: '#8D6B10',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.6,
  },
  modalTitle: {
    color: '#23171C',
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
  },
  modalSubtitle: {
    color: '#6F6166',
    fontSize: 14,
    lineHeight: 24,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: '#F6EEF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    color: NezaPalette.primary,
    fontSize: 24,
    lineHeight: 24,
    fontWeight: '700',
  },
  modalBody: {
    gap: 16,
    paddingBottom: 6,
  },
  fieldWrap: {
    gap: 8,
  },
  fieldLabel: {
    color: '#4B3940',
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '700',
  },
  fieldInput: {
    minHeight: 50,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EADDE2',
    backgroundColor: '#FCF9F8',
    paddingHorizontal: 16,
    color: '#24181D',
    fontSize: 15,
  },
  fieldInputButton: {
    minHeight: 50,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EADDE2',
    backgroundColor: '#FCF9F8',
    paddingHorizontal: 16,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  fieldInputButtonText: {
    color: '#24181D',
    fontSize: 15,
    lineHeight: 20,
  },
  fieldInputButtonPlaceholder: {
    color: '#9A8E92',
    fontSize: 15,
    lineHeight: 20,
  },
  textArea: {
    minHeight: 110,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EADDE2',
    backgroundColor: '#FCF9F8',
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: '#24181D',
    fontSize: 15,
  },
  gridTwo: {
    gap: 16,
  },
  gridThree: {
    gap: 16,
  },
  previewCard: {
    borderRadius: 24,
    backgroundColor: '#FAF5F7',
    padding: 16,
    gap: 12,
  },
  inlineDatePickerCard: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#F0E4E8',
    backgroundColor: '#FFFFFF',
    padding: 16,
    gap: 10,
  },
  previewEyebrow: {
    color: NezaPalette.primary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.4,
  },
  previewTitle: {
    color: '#23171C',
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '900',
  },
  previewDescription: {
    color: '#6F6166',
    fontSize: 14,
    lineHeight: 24,
  },
  previewDiscountBox: {
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewDiscountLabel: {
    color: '#8D6B10',
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.4,
  },
  previewDiscountValue: {
    color: '#8D6B10',
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '900',
  },
  modalActions: {
    marginTop: 16,
    gap: 12,
  },
  datePickerSheet: {
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    backgroundColor: '#FFFFFF',
    padding: 18,
    gap: 10,
  },
  datePickerFrame: {
    minHeight: 340,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  calendarWrap: {
    paddingVertical: 6,
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 6,
  },
  calendarArrow: {
    width: 38,
    height: 38,
    borderRadius: 999,
    backgroundColor: '#F8F2F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarArrowText: {
    color: NezaPalette.primary,
    fontSize: 18,
    lineHeight: 20,
    fontWeight: '800',
  },
  calendarMonthText: {
    color: '#23171C',
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '800',
    textTransform: 'capitalize',
  },
  calendarWeekRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  calendarWeekCell: {
    width: '14.2857%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  calendarWeekLabel: {
    color: '#8D6B10',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calendarDayCell: {
    width: '14.2857%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  calendarDayButton: {
    width: 38,
    height: 38,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarDayButtonActive: {
    backgroundColor: NezaPalette.primary,
  },
  calendarDayText: {
    color: '#23171C',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
  calendarDayTextActive: {
    color: NezaPalette.white,
  },
  datePickerTitle: {
    color: '#23171C',
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
  },
  datePickerActions: {
    marginTop: 10,
    flexDirection: 'row',
    gap: 10,
  },
  modalLoaderWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 30,
    gap: 12,
  },
  filterStatRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  filterBadge: {
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: 'rgba(97,18,50,0.08)',
  },
  filterBadgeText: {
    color: '#6F6166',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  redemptionList: {
    gap: 12,
  },
  redemptionCard: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#F0E4E8',
    backgroundColor: '#FFFFFF',
    padding: 14,
    gap: 10,
  },
  redemptionColumn: {
    gap: 4,
  },
  redemptionName: {
    color: '#23171C',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '800',
  },
  redemptionMeta: {
    color: '#6F6166',
    fontSize: 13,
    lineHeight: 18,
  },
  redemptionDate: {
    color: '#23171C',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  redemptionCodeWrap: {
    borderRadius: 16,
    backgroundColor: '#FAF5F7',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  redemptionCode: {
    color: NezaPalette.primary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '800',
  },
  paginationRow: {
    gap: 12,
  },
  paginationText: {
    color: '#6F6166',
    fontSize: 13,
    lineHeight: 18,
  },
  paginationButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  emptyCard: {
    borderRadius: 24,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#DBC8CF',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 28,
    alignItems: 'center',
  },
  emptyText: {
    color: '#6F6166',
    fontSize: 15,
    lineHeight: 26,
    textAlign: 'center',
  },
  errorCard: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#F2C6D1',
    backgroundColor: '#FFF6F8',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  errorText: {
    color: '#A3264C',
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '600',
  },
  successCard: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#D8EFD9',
    backgroundColor: '#EEF9F0',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  successText: {
    color: '#256C41',
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '600',
  },
  feedbackCard: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 420,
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
    fontSize: 18,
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
    minWidth: 124,
  },
});
