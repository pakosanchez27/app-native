import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ImageBackground,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { ThemedText } from '@/components/themed-text';
import { NezaPalette } from '@/constants/theme';
import {
  EventDetail,
  getErrorMessage,
  getEventById,
  hasMarkedEventAttendance,
  markEventAttendance,
  rememberEventAttendance,
} from '@/services/explora-neza-api';

function buildGoogleMapsDirectionsUrl(event: EventDetail) {
  if (event.latitude == null || event.longitude == null) {
    return null;
  }

  const params = new URLSearchParams({
    api: '1',
    destination: `${event.latitude},${event.longitude}`,
  });

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isAttending, setIsAttending] = useState(false);
  const [isSubmittingAttendance, setIsSubmittingAttendance] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadEvent = async () => {
      setIsLoading(true);
      setError('');

      try {
        const data = await getEventById(id || '');
        const attendanceMarked = data ? await hasMarkedEventAttendance(data.id) : false;

        if (!isMounted) {
          return;
        }

        setEvent(data);
        setIsAttending(attendanceMarked);
      } catch (loadError) {
        if (!isMounted) {
          return;
        }

        setEvent(null);
        setError(getErrorMessage(loadError));
        setIsAttending(false);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadEvent();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const mapsUrl = useMemo(() => (event ? buildGoogleMapsDirectionsUrl(event) : null), [event]);
  const mapEmbedUrl = useMemo(() => {
    if (!event || event.latitude == null || event.longitude == null) {
      return null;
    }

    return `https://www.google.com/maps?q=${event.latitude},${event.longitude}&z=15&output=embed`;
  }, [event]);

  async function handleAttendance() {
    if (!event?.id || isSubmittingAttendance || isAttending) {
      return;
    }

    setIsSubmittingAttendance(true);

    try {
      const response = await markEventAttendance(event.id);

      setEvent((current) =>
        current
          ? {
              ...current,
              interestedCount: response.interestedCount,
            }
          : current
      );
      await rememberEventAttendance(event.id);
      setIsAttending(true);

      Alert.alert(
        response.alreadyMarked ? 'Ya estabas registrado' : 'Asistencia registrada',
        response.message
      );
    } catch (submitError) {
      Alert.alert(
        'No fue posible registrar tu asistencia',
        getErrorMessage(submitError)
      );
    } finally {
      setIsSubmittingAttendance(false);
    }
  }

  if (isLoading) {
    return (
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.centerCard}>
          <ActivityIndicator color={NezaPalette.primary} size="small" />
          <ThemedText style={styles.centerText}>Cargando evento</ThemedText>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !event) {
    return (
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.centerCard}>
          <ThemedText style={styles.centerTitle}>Evento no encontrado</ThemedText>
          <ThemedText style={styles.centerText}>
            {error || 'El evento que intentaste abrir no esta disponible.'}
          </ThemedText>
          <Pressable onPress={() => router.back()} style={styles.centerButton}>
            <MaterialIcons color={NezaPalette.white} name="arrow-back" size={16} />
            <ThemedText style={styles.centerButtonText}>Regresar</ThemedText>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <ImageBackground
        source={require('@/assets/img/fondos/fondo.png')}
        resizeMode="cover"
        style={styles.background}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            <Image
              source={event.image ? { uri: event.image } : require('@/assets/img/eventos/evento1.jpg')}
              style={styles.heroImage}
            />
            <View style={styles.heroShade} />
            <View style={styles.heroContent}>
              <View style={styles.heroTop}>
                <View style={styles.heroBadge}>
                  <ThemedText style={styles.heroBadgeText}>
                    {event.isFeatured ? 'Destacado' : 'Evento'}
                  </ThemedText>
                </View>

                <Pressable onPress={() => router.back()} style={styles.heroBackButton}>
                  <MaterialIcons color={NezaPalette.white} name="arrow-back" size={20} />
                </Pressable>
              </View>

              <View style={styles.heroBottom}>
                <ThemedText style={styles.heroTitle}>{event.title}</ThemedText>
              </View>
            </View>
          </View>

          <View style={styles.metaGrid}>
            <View style={styles.metaCard}>
              <ThemedText style={styles.metaLabel}>Fecha</ThemedText>
              <ThemedText style={styles.metaValue}>{event.dateLabel}</ThemedText>
            </View>

            <View style={styles.metaCard}>
              <ThemedText style={styles.metaLabel}>Hora</ThemedText>
              <ThemedText style={styles.metaValue}>{event.timeLabel}</ThemedText>
            </View>

            <View style={styles.metaCard}>
              <ThemedText style={styles.metaLabel}>Ubicacion</ThemedText>
              <ThemedText style={styles.metaValue}>
                {event.location || 'Ubicacion por confirmar'}
              </ThemedText>
            </View>
          </View>

          <View style={styles.aboutCard}>
            <View style={styles.attendanceRow}>
              <View style={styles.attendanceCopy}>
                <View style={styles.attendanceAvatars}>
                  <View style={[styles.attendanceAvatar, styles.avatarPrimary]}>
                    <ThemedText style={styles.attendanceAvatarText}>N</ThemedText>
                  </View>
                  <View style={[styles.attendanceAvatar, styles.avatarGold]}>
                    <ThemedText style={styles.attendanceAvatarTextDark}>G</ThemedText>
                  </View>
                  <View style={[styles.attendanceAvatar, styles.avatarDark]}>
                    <ThemedText style={styles.attendanceAvatarText}>+</ThemedText>
                  </View>
                </View>

                <View style={styles.attendanceTextWrap}>
                  <ThemedText style={styles.attendanceTitle}>
                    {event.interestedCount}+ personas interesadas
                  </ThemedText>
                  <ThemedText style={styles.attendanceHint}>
                    Confirma si planeas asistir a este evento
                  </ThemedText>
                </View>
              </View>

              <Pressable
                disabled={isSubmittingAttendance || isAttending}
                onPress={handleAttendance}
                style={isAttending ? styles.attendanceButtonActive : styles.attendanceButton}>
                <ThemedText
                  style={isAttending ? styles.attendanceButtonTextActive : styles.attendanceButtonText}>
                  {isSubmittingAttendance
                    ? 'Registrando...'
                    : isAttending
                      ? 'Asistencia confirmada'
                      : 'Asistire'}
                </ThemedText>
              </Pressable>
            </View>

            <ThemedText style={styles.aboutTitle}>Acerca del evento</ThemedText>
            <ThemedText style={styles.aboutText}>{event.about}</ThemedText>
          </View>

          <View style={styles.locationCard}>
            <View style={styles.mapFrame}>
              {mapEmbedUrl ? (
                Platform.OS === 'web' ? (
                  <iframe
                    title={`Mapa de ${event.location || event.title}`}
                    src={mapEmbedUrl}
                    style={styles.mapIframe as never}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                ) : (
                  <WebView
                    source={{ uri: mapEmbedUrl }}
                    style={styles.mapWebView}
                    scrollEnabled={false}
                    javaScriptEnabled
                    domStorageEnabled
                  />
                )
              ) : (
                <View style={styles.mapPlaceholder}>
                  <MaterialIcons color={NezaPalette.primary} name="place" size={34} />
                  <ThemedText style={styles.mapPlaceholderText}>
                    Este evento no cuenta con coordenadas validas para mostrar el mapa.
                  </ThemedText>
                </View>
              )}
            </View>

            <View style={styles.locationFooter}>
              <View style={styles.locationCopy}>
                <ThemedText style={styles.locationTitle}>
                  {event.location || 'Ubicacion del evento'}
                </ThemedText>
                <ThemedText style={styles.locationSubtitle}>
                  {event.category || 'Consulta la ruta para llegar al evento.'}
                </ThemedText>
              </View>

              <Pressable
                disabled={!mapsUrl}
                onPress={() => (mapsUrl ? Linking.openURL(mapsUrl) : null)}
                style={mapsUrl ? styles.directionsButton : styles.directionsButtonDisabled}>
                <MaterialIcons color={NezaPalette.primary} name="directions" size={22} />
              </Pressable>
            </View>
          </View>
        </ScrollView>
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
    paddingBottom: 120,
  },
  centerCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 14,
  },
  centerTitle: {
    color: NezaPalette.primary,
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '800',
    textAlign: 'center',
  },
  centerText: {
    color: '#5F4B52',
    fontSize: 15,
    lineHeight: 24,
    textAlign: 'center',
  },
  centerButton: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  centerButtonText: {
    color: NezaPalette.white,
    fontSize: 14,
    fontWeight: '800',
  },
  hero: {
    marginHorizontal: -16,
    marginTop: -8,
    height: 388,
    overflow: 'hidden',
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
    backgroundColor: '#1C0D18',
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  heroShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
  },
  heroContent: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 0,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroBadge: {
    borderRadius: 999,
    backgroundColor: '#FFD175',
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  heroBadgeText: {
    color: '#7B5200',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  heroBackButton: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBottom: {
    marginHorizontal: -2,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: 'rgba(255,248,242,0.92)',
  },
  heroTitle: {
    color: NezaPalette.primary,
    fontSize: 26,
    lineHeight: 31,
    fontWeight: '900',
  },
  metaGrid: {
    gap: 12,
    marginTop: 18,
    paddingHorizontal: 16,
  },
  metaCard: {
    borderRadius: 24,
    backgroundColor: NezaPalette.card,
    paddingHorizontal: 18,
    paddingVertical: 18,
    shadowColor: '#63102A',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  metaLabel: {
    color: '#9B8890',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.8,
  },
  metaValue: {
    marginTop: 12,
    color: '#2C1C23',
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '500',
  },
  aboutCard: {
    marginTop: 16,
    marginHorizontal: 16,
    borderRadius: 30,
    backgroundColor: NezaPalette.card,
    padding: 20,
    shadowColor: '#63102A',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  attendanceRow: {
    gap: 16,
  },
  attendanceCopy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  attendanceAvatars: {
    flexDirection: 'row',
    marginRight: 2,
  },
  attendanceAvatar: {
    width: 32,
    height: 32,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: NezaPalette.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -8,
  },
  avatarPrimary: {
    marginLeft: 0,
    backgroundColor: NezaPalette.primary,
  },
  avatarGold: {
    backgroundColor: '#FFD175',
  },
  avatarDark: {
    backgroundColor: '#23171C',
  },
  attendanceAvatarText: {
    color: NezaPalette.white,
    fontSize: 11,
    fontWeight: '800',
  },
  attendanceAvatarTextDark: {
    color: '#6A4B00',
    fontSize: 11,
    fontWeight: '800',
  },
  attendanceTextWrap: {
    flex: 1,
  },
  attendanceTitle: {
    color: '#3F3136',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  attendanceHint: {
    marginTop: 2,
    color: '#8B7B81',
    fontSize: 13,
    lineHeight: 18,
  },
  attendanceButton: {
    alignSelf: 'stretch',
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 18,
    paddingVertical: 14,
    shadowColor: '#63102A',
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attendanceButtonActive: {
    alignSelf: 'stretch',
    borderRadius: 999,
    backgroundColor: '#F6EEF1',
    paddingHorizontal: 18,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attendanceButtonText: {
    color: NezaPalette.white,
    fontSize: 14,
    fontWeight: '800',
  },
  attendanceButtonTextActive: {
    color: NezaPalette.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  aboutTitle: {
    marginTop: 22,
    color: '#23171C',
    fontSize: 26,
    lineHeight: 30,
    fontWeight: '800',
  },
  aboutText: {
    marginTop: 14,
    color: '#5F4B52',
    fontSize: 15,
    lineHeight: 30,
  },
  locationCard: {
    marginTop: 16,
    marginHorizontal: 16,
    overflow: 'hidden',
    borderRadius: 30,
    backgroundColor: NezaPalette.card,
    shadowColor: '#63102A',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  mapFrame: {
    height: 220,
    backgroundColor: '#D7E7BD',
  },
  mapIframe: {
    width: '100%',
    height: '100%',
    borderWidth: 0,
  },
  mapWebView: {
    flex: 1,
    backgroundColor: '#D7E7BD',
  },
  mapPlaceholder: {
    flex: 1,
    backgroundColor: '#D7E7BD',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    gap: 10,
  },
  mapPlaceholderText: {
    color: '#5F4B52',
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
  },
  locationFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  locationCopy: {
    flex: 1,
  },
  locationTitle: {
    color: '#2C1C23',
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '500',
  },
  locationSubtitle: {
    marginTop: 4,
    color: '#8B7B81',
    fontSize: 15,
    lineHeight: 22,
  },
  directionsButton: {
    width: 44,
    height: 44,
    borderRadius: 999,
    backgroundColor: '#F6F0F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  directionsButtonDisabled: {
    width: 44,
    height: 44,
    borderRadius: 999,
    backgroundColor: '#EEE7EA',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.55,
  },
});
