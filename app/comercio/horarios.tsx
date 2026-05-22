import MaterialIcons from '@expo/vector-icons/MaterialIcons';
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
} from '@/services/explora-neza-api';

type FeedbackModalState = {
  visible: boolean;
  title: string;
  message: string;
  tone: 'success' | 'error' | 'info';
};

type DayConfig = {
  key: string;
  number: number;
  label: string;
};

type DaySchedule = {
  closed: boolean;
  open: string;
  close: string;
};

type ScheduleState = Record<string, DaySchedule>;

const orderedDays: DayConfig[] = [
  { key: 'lunes', number: 1, label: 'Lunes' },
  { key: 'martes', number: 2, label: 'Martes' },
  { key: 'miercoles', number: 3, label: 'Miercoles' },
  { key: 'jueves', number: 4, label: 'Jueves' },
  { key: 'viernes', number: 5, label: 'Viernes' },
  { key: 'sabado', number: 6, label: 'Sabado' },
  { key: 'domingo', number: 7, label: 'Domingo' },
];

function buildDefaultSchedules(): ScheduleState {
  return orderedDays.reduce<ScheduleState>((acc, day) => {
    acc[day.key] = {
      closed: false,
      open: '09:00',
      close: '18:00',
    };
    return acc;
  }, {});
}

function normalizeTimeInput(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 4);

  if (digits.length <= 2) {
    return digits;
  }

  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

function isValidTime(value: string) {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(value);
}

function formatTimeForDisplay(value: string) {
  if (!isValidTime(value)) {
    return value || '--:--';
  }

  const [hoursText, minutes] = value.split(':');
  const hours = Number(hoursText);
  const period = hours >= 12 ? 'p. m.' : 'a. m.';
  const normalizedHours = hours % 12 || 12;

  return `${String(normalizedHours).padStart(2, '0')}:${minutes} ${period}`;
}

function buildSchedulePayload(schedules: ScheduleState) {
  return orderedDays.reduce<Record<string, { closed: boolean; open: string | null; close: string | null }>>(
    (acc, day) => {
      const schedule = schedules[day.key];

      acc[day.key] = {
        closed: Boolean(schedule.closed),
        open: schedule.closed ? null : schedule.open,
        close: schedule.closed ? null : schedule.close,
      };

      return acc;
    },
    {}
  );
}

function TimeField({
  label,
  value,
  disabled = false,
  onChange,
}: {
  label: string;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <View style={styles.timeFieldWrap}>
      <ThemedText style={styles.timeFieldLabel}>{label}</ThemedText>
      <View style={[styles.timeFieldInputWrap, disabled ? styles.timeFieldInputWrapDisabled : null]}>
        <TextInput
          editable={!disabled}
          keyboardType="numbers-and-punctuation"
          maxLength={5}
          onChangeText={(text) => onChange(normalizeTimeInput(text))}
          placeholder="09:00"
          placeholderTextColor="#A7969D"
          style={[styles.timeFieldInput, disabled ? styles.timeFieldInputDisabled : null]}
          value={value}
        />
        <MaterialIcons color="#4B3940" name="schedule" size={16} />
      </View>
    </View>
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

export default function CommerceHoursScreen() {
  const [isLoading, setIsLoading] = useState(true);
  const [isClosingSession, setIsClosingSession] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [commerceUser, setCommerceUser] = useState<AuthUser | null>(null);
  const [establishment, setEstablishment] = useState<Record<string, any> | null>(null);
  const [schedules, setSchedules] = useState<ScheduleState>(() => buildDefaultSchedules());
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
      const nextSchedules = buildDefaultSchedules();

      for (const item of nextEstablishment?.horarios ?? []) {
        const matchingDay = orderedDays.find((day) => Number(item?.dia_semana) === day.number);

        if (!matchingDay) {
          continue;
        }

        nextSchedules[matchingDay.key] = {
          closed: Boolean(item?.cerrado),
          open: item?.hora_apertura?.slice?.(0, 5) || '09:00',
          close: item?.hora_cierra?.slice?.(0, 5) || '18:00',
        };
      }

      setCommerceUser(profile);
      setEstablishment(nextEstablishment);
      setSchedules(nextSchedules);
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

  const weekDays = useMemo(
    () =>
      orderedDays.map((day) => ({
        ...day,
        ...schedules[day.key],
      })),
    [schedules]
  );

  const handleScheduleChange = useCallback((dayKey: string, field: 'open' | 'close', value: string) => {
    setSchedules((current) => ({
      ...current,
      [dayKey]: {
        ...current[dayKey],
        [field]: value,
      },
    }));
  }, []);

  const handleClosedToggle = useCallback((dayKey: string) => {
    setSchedules((current) => ({
      ...current,
      [dayKey]: {
        ...current[dayKey],
        closed: !current[dayKey].closed,
      },
    }));
  }, []);

  const handleSave = useCallback(async () => {
    for (const day of orderedDays) {
      const schedule = schedules[day.key];

      if (!schedule.closed) {
        if (!isValidTime(schedule.open) || !isValidTime(schedule.close) || schedule.open >= schedule.close) {
          showFeedbackModal('Horario invalido', `Revisa el horario de ${day.label}.`, 'error');
          return;
        }
      }
    }

    setIsSaving(true);

    try {
      await submitCommercePhaseUpdate(5, {
        horarios: buildSchedulePayload(schedules),
      });

      showFeedbackModal('Horarios guardados', 'Horarios actualizados correctamente.', 'success');
      await loadScreen();
    } catch (error) {
      const authError = error as Error & { status?: number };
      if (authError?.status === 401) {
        await redirectToLogin();
        return;
      }

      showFeedbackModal('No se pudo guardar', getErrorMessage(error), 'error');
    } finally {
      setIsSaving(false);
    }
  }, [loadScreen, redirectToLogin, schedules, showFeedbackModal]);

  if (isLoading || !commerceUser) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ImageBackground
          source={require('@/assets/img/fondos/fondo.png')}
          resizeMode="cover"
          style={styles.background}>
          <View style={styles.loaderCard}>
            <ActivityIndicator color={NezaPalette.primary} size="large" />
            <ThemedText style={styles.loaderText}>Cargando horarios...</ThemedText>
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
          <CommerceScreenShell activeRoute="/comercio/horarios" isClosingSession={isClosingSession} onLogout={handleCommerceLogout} user={commerceUser}>
            <View style={styles.heroCard}>
              <ThemedText style={styles.sectionEyebrow}>Horarios</ThemedText>
              <ThemedText style={styles.heroTitle}>Organiza los horarios de atencion de tu negocio</ThemedText>
              <ThemedText style={styles.heroCopy}>
                Define la apertura por dia y controla la disponibilidad semanal de tu negocio desde un solo lugar.
              </ThemedText>
            </View>

            <SectionCard eyebrow="Horario general" title="Configuracion por dia">
              {weekDays.map((item) => (
                <View key={item.key} style={styles.dayCard}>
                  <View style={styles.dayHeader}>
                    <View style={styles.dayCopy}>
                      <ThemedText style={styles.dayTitle}>{item.label}</ThemedText>
                      <ThemedText style={styles.dayHint}>Ajusta el horario de atencion de este dia.</ThemedText>
                    </View>

                    <Pressable onPress={() => handleClosedToggle(item.key)} style={styles.closedToggle}>
                      <View style={[styles.checkbox, item.closed ? styles.checkboxActive : null]}>
                        {item.closed ? <MaterialIcons color={NezaPalette.white} name="check" size={14} /> : null}
                      </View>
                      <ThemedText style={styles.closedToggleText}>Cerrado</ThemedText>
                    </Pressable>
                  </View>

                  <View style={styles.dayFields}>
                    <TimeField
                      label="Apertura"
                      disabled={item.closed}
                      onChange={(value) => handleScheduleChange(item.key, 'open', value)}
                      value={item.open}
                    />
                    <TimeField
                      label="Cierre"
                      disabled={item.closed}
                      onChange={(value) => handleScheduleChange(item.key, 'close', value)}
                      value={item.close}
                    />
                  </View>
                </View>
              ))}

              <Pressable disabled={isSaving} onPress={handleSave} style={styles.primaryButton}>
                <ThemedText style={styles.primaryButtonText}>{isSaving ? 'Guardando...' : 'Guardar horarios'}</ThemedText>
              </Pressable>
            </SectionCard>

            <SectionCard eyebrow="Vista previa" title={establishment?.nombre_est || 'Tu negocio'}>
              <View style={styles.previewStack}>
                {weekDays.map((item) => (
                  <View key={item.key} style={styles.previewCard}>
                    <ThemedText style={styles.previewTitle}>{item.label}</ThemedText>
                    <ThemedText style={styles.previewValue}>
                      {item.closed ? 'Cerrado' : `${formatTimeForDisplay(item.open)} - ${formatTimeForDisplay(item.close)}`}
                    </ThemedText>
                  </View>
                ))}
              </View>
            </SectionCard>
          </CommerceScreenShell>
        </ScrollView>
        <CommerceBottomBar activeRoute="/comercio/horarios" />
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
  dayCard: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#F2E8EB',
    backgroundColor: '#FFFAF8',
    padding: 16,
    gap: 14,
  },
  dayHeader: {
    gap: 12,
  },
  dayCopy: {
    gap: 4,
  },
  dayTitle: {
    color: '#2F2027',
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
  },
  dayHint: {
    color: '#75666D',
    fontSize: 13,
    lineHeight: 19,
  },
  closedToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    alignSelf: 'flex-start',
  },
  closedToggleText: {
    color: '#4B3940',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#DCC8D0',
    backgroundColor: NezaPalette.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    borderColor: NezaPalette.primary,
    backgroundColor: NezaPalette.primary,
  },
  dayFields: {
    gap: 12,
  },
  timeFieldWrap: {
    gap: 6,
  },
  timeFieldLabel: {
    color: '#4B3940',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  timeFieldInputWrap: {
    minHeight: 50,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EADDE2',
    backgroundColor: '#FCF9F8',
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  timeFieldInputWrapDisabled: {
    backgroundColor: '#F3EEF0',
  },
  timeFieldInput: {
    flex: 1,
    color: NezaPalette.text,
    fontSize: 15,
    lineHeight: 20,
    paddingVertical: 12,
  },
  timeFieldInputDisabled: {
    color: '#9E8E94',
  },
  previewStack: {
    gap: 10,
  },
  previewCard: {
    borderRadius: 20,
    backgroundColor: NezaPalette.white,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  previewTitle: {
    color: '#3D2A31',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
  previewValue: {
    marginTop: 4,
    color: '#75666D',
    fontSize: 13,
    lineHeight: 18,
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
