import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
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
  getRouteMapHtml,
  getRouteMapPlaces,
  openRoutePlaceDirections,
  RouteMapPlace,
} from '@/services/explora-neza-route-map';

export default function GastronomicRouteMapScreen() {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const webViewRef = useRef<WebView | null>(null);
  const [places, setPlaces] = useState<RouteMapPlace[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<RouteMapPlace | null>(null);
  const [focusedPlaceId, setFocusedPlaceId] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLocating, setIsLocating] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [error, setError] = useState('');
  const [locationError, setLocationError] = useState('');

  const mapHtml = useMemo(() => getRouteMapHtml(places), [places]);

  useEffect(() => {
    let isMounted = true;

    async function loadPlaces() {
      setIsLoading(true);
      setError('');

      try {
        const nextPlaces = await getRouteMapPlaces();

        if (isMounted) {
          setPlaces(nextPlaces);
        }
      } catch (loadError) {
        if (isMounted) {
          setPlaces([]);
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'No fue posible cargar los comercios de la ruta.'
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadPlaces();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web') {
      return;
    }

    const handleMessage = (event: MessageEvent) => {
      handleMapMessage(String(event.data || '{}'));
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  });

  const sendMapCommand = (payload: Record<string, unknown>) => {
    const message = JSON.stringify(payload);

    if (Platform.OS === 'web') {
      iframeRef.current?.contentWindow?.postMessage(message, '*');
      return;
    }

    webViewRef.current?.postMessage(message);
  };

  useEffect(() => {
    if (!mapReady || !focusedPlaceId) {
      return;
    }

    sendMapCommand({
      type: 'focusPlace',
      id: focusedPlaceId,
    });
  }, [focusedPlaceId, mapReady]);

  useEffect(() => {
    if (!mapReady || !userLocation) {
      return;
    }

    sendMapCommand({
      type: 'focusLocation',
      position: userLocation,
    });
  }, [mapReady, userLocation]);

  const handleMapMessage = (message: string) => {
    try {
      const data = JSON.parse(message);

      if (data?.type !== 'selectPlace') {
        return;
      }

      const nextPlace = places.find((place) => place.id === String(data.id));

      if (nextPlace) {
        setSelectedPlace(nextPlace);
        setFocusedPlaceId(nextPlace.id);
      }
    } catch {}
  };

  const handleLocateUser = async () => {
    setIsLocating(true);
    setLocationError('');

    try {
      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== 'granted') {
        setLocationError('No diste permiso para consultar tu ubicacion.');
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      setUserLocation([location.coords.latitude, location.coords.longitude]);
    } catch {
      setLocationError('No fue posible obtener tu ubicacion.');
    } finally {
      setIsLocating(false);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <ImageBackground
        source={require('@/assets/img/fondos/fondo.png')}
        resizeMode="cover"
        style={styles.background}>
        <View style={styles.screen}>
          <View style={styles.mapSurface}>
            {Platform.OS === 'web' ? (
              <iframe
                ref={iframeRef}
                onLoad={() => setMapReady(true)}
                srcDoc={mapHtml}
                style={styles.mapIframe as never}
                title="Mapa de ruta gastronomica"
              />
            ) : (
              <WebView
                ref={webViewRef}
                originWhitelist={['*']}
                onLoadEnd={() => setMapReady(true)}
                onMessage={(event) => handleMapMessage(event.nativeEvent.data)}
                source={{ html: mapHtml }}
                style={styles.mapWebView}
              />
            )}
          </View>

          <View pointerEvents="box-none" style={styles.overlay}>
            {!selectedPlace ? (
              <View style={styles.headerWrap}>
                <View style={styles.headerCard}>
                  <View style={styles.headerOrb} />
                  <View style={styles.headerContent}>
                    <View style={styles.headerCopy}>
                      <ThemedText style={styles.eyebrow}>Ruta Gastronomica</ThemedText>
                      <ThemedText style={styles.title}>Mapa del recorrido</ThemedText>
                      <ThemedText style={styles.subtitle}>
                        {isLoading
                          ? 'Cargando comercios de la ruta...'
                          : places.length
                            ? `${places.length} comercios disponibles para visitar`
                            : 'No hay establecimientos disponibles en la ruta'}
                      </ThemedText>
                    </View>

                    <Pressable onPress={() => router.back()} style={styles.backButton}>
                      <MaterialIcons color={NezaPalette.white} name="arrow-back" size={16} />
                      <ThemedText style={styles.backButtonText}>Regresar</ThemedText>
                    </Pressable>
                  </View>
                </View>

                {error || locationError ? (
                  <View style={styles.statusPill}>
                    <ThemedText style={styles.statusText}>{error || locationError}</ThemedText>
                  </View>
                ) : userLocation ? (
                  <View style={styles.statusPillOk}>
                    <ThemedText style={styles.statusTextOk}>Ubicacion encontrada.</ThemedText>
                  </View>
                ) : null}
              </View>
            ) : null}

            <View style={styles.locateWrap}>
              <Pressable
                disabled={isLocating}
                onPress={handleLocateUser}
                style={styles.locateButton}>
                {isLocating ? (
                  <View style={styles.locatePulse} />
                ) : (
                  <MaterialIcons color={NezaPalette.primary} name="my-location" size={28} />
                )}
              </Pressable>
            </View>

            <View style={styles.bottomSheetWrap}>
              {selectedPlace ? (
                <View style={styles.placeCard}>
                  <View style={styles.placeHandle} />
                  <ScrollView
                    bounces={false}
                    contentContainerStyle={styles.placeScrollContent}
                    showsVerticalScrollIndicator={false}>
                    <View style={styles.placeImageWrap}>
                      <Image source={{ uri: selectedPlace.image }} style={styles.placeImage} />
                      <View style={styles.placeShade} />
                      <Pressable onPress={() => setSelectedPlace(null)} style={styles.closeButton}>
                        <MaterialIcons color="#7A0F35" name="close" size={22} />
                      </Pressable>
                      <View style={styles.categoryChip}>
                        <ThemedText style={styles.categoryChipText}>
                          {selectedPlace.foodType}
                        </ThemedText>
                      </View>
                    </View>

                    <View style={styles.placeBody}>
                      <View>
                        <ThemedText style={styles.placeTitle}>{selectedPlace.name}</ThemedText>
                        <ThemedText style={styles.placeAddress}>{selectedPlace.address}</ThemedText>
                      </View>

                      <ThemedText style={styles.placeDescription}>
                        {selectedPlace.description}
                      </ThemedText>

                      {selectedPlace.hours.length || selectedPlace.phone ? (
                        <View style={styles.infoGrid}>
                          {selectedPlace.hours.length ? (
                            <View style={styles.infoCard}>
                              <ThemedText style={styles.infoTitle}>Horario</ThemedText>
                              {selectedPlace.hours.slice(0, 4).map((hour) => (
                                <View key={`${hour.day}-${hour.value}`} style={styles.hourRow}>
                                  <ThemedText style={styles.hourDay}>{hour.day}</ThemedText>
                                  <ThemedText style={styles.hourValue}>{hour.value || '-'}</ThemedText>
                                </View>
                              ))}
                            </View>
                          ) : null}

                          {selectedPlace.phone ? (
                            <View style={styles.infoCard}>
                              <ThemedText style={styles.infoTitle}>Telefono</ThemedText>
                              <ThemedText style={styles.infoText}>{selectedPlace.phone}</ThemedText>
                            </View>
                          ) : null}
                        </View>
                      ) : null}

                      {selectedPlace.amenities.length ? (
                        <View style={styles.amenitiesRow}>
                          {selectedPlace.amenities.slice(0, 3).map((amenity) => (
                            <View key={amenity} style={styles.amenityChip}>
                              <ThemedText style={styles.amenityText}>{amenity}</ThemedText>
                            </View>
                          ))}
                        </View>
                      ) : null}

                      <View style={styles.actions}>
                        <Pressable
                          onPress={() =>
                            openRoutePlaceDirections(selectedPlace.position, userLocation)
                          }
                          style={styles.primaryAction}>
                          <ThemedText style={styles.primaryActionText}>Como llegar</ThemedText>
                        </Pressable>

                        <Pressable
                          onPress={() =>
                            router.push(`/ruta-gastronomica/lugar?id=${selectedPlace.id}`)
                          }
                          style={styles.secondaryAction}>
                          <ThemedText style={styles.secondaryActionText}>Ver mas</ThemedText>
                        </Pressable>
                      </View>
                    </View>
                  </ScrollView>
                </View>
              ) : null}
            </View>
          </View>
        </View>
      </ImageBackground>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F4E4D5',
  },
  background: {
    flex: 1,
  },
  screen: {
    flex: 1,
  },
  mapSurface: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#F4E4D5',
  },
  mapWebView: {
    flex: 1,
    backgroundColor: '#F4E4D5',
  },
  mapIframe: {
    width: '100%',
    height: '100%',
    borderWidth: 0,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
  },
  headerWrap: {
    padding: 18,
  },
  headerCard: {
    overflow: 'hidden',
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.72)',
    backgroundColor: 'rgba(255,250,244,0.95)',
    padding: 16,
    shadowColor: '#23171C',
    shadowOpacity: 0.12,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  headerOrb: {
    position: 'absolute',
    right: -18,
    top: -22,
    width: 96,
    height: 96,
    borderRadius: 999,
    backgroundColor: 'rgba(255,209,117,0.28)',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  headerCopy: {
    flex: 1,
  },
  eyebrow: {
    alignSelf: 'flex-start',
    overflow: 'hidden',
    borderRadius: 999,
    backgroundColor: '#FFF1CF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    color: '#8D6B10',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  title: {
    marginTop: 10,
    color: NezaPalette.primary,
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '900',
  },
  subtitle: {
    marginTop: 6,
    color: '#7D6870',
    fontSize: 12,
    lineHeight: 18,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  backButtonText: {
    color: NezaPalette.white,
    fontSize: 11,
    fontWeight: '800',
  },
  statusPill: {
    alignSelf: 'flex-start',
    marginTop: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255,246,248,0.94)',
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  statusPillOk: {
    alignSelf: 'flex-start',
    marginTop: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(239,251,247,0.94)',
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  statusText: {
    color: '#8D3152',
    fontSize: 11,
    fontWeight: '700',
  },
  statusTextOk: {
    color: '#235B4E',
    fontSize: 11,
    fontWeight: '700',
  },
  locateWrap: {
    position: 'absolute',
    right: 18,
    bottom: 156,
  },
  locateButton: {
    width: 58,
    height: 58,
    borderRadius: 21,
    backgroundColor: NezaPalette.card,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#23171C',
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  locatePulse: {
    width: 22,
    height: 22,
    borderRadius: 999,
    backgroundColor: 'rgba(97,16,42,0.24)',
  },
  bottomSheetWrap: {
    marginTop: 'auto',
    paddingHorizontal: 18,
    paddingBottom: 28,
  },
  placeCard: {
    maxHeight: '78%',
    overflow: 'hidden',
    borderRadius: 30,
    backgroundColor: NezaPalette.card,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10,
  },
  placeHandle: {
    alignSelf: 'center',
    width: 52,
    height: 6,
    borderRadius: 999,
    backgroundColor: '#E5D2BE',
    marginTop: 10,
    marginBottom: 4,
  },
  placeScrollContent: {
    paddingBottom: 18,
  },
  placeImageWrap: {
    height: 170,
    overflow: 'hidden',
  },
  placeImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  placeShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(20,10,14,0.16)',
  },
  closeButton: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: NezaPalette.card,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  categoryChip: {
    position: 'absolute',
    left: 14,
    bottom: 14,
    borderRadius: 999,
    backgroundColor: '#FFD175',
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  categoryChipText: {
    color: '#7B5200',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  placeBody: {
    gap: 14,
    padding: 18,
  },
  placeTitle: {
    color: '#23171C',
    fontSize: 21,
    lineHeight: 26,
    fontWeight: '900',
  },
  placeAddress: {
    marginTop: 5,
    color: '#7D6870',
    fontSize: 13,
    lineHeight: 19,
  },
  placeDescription: {
    color: '#5F4B52',
    fontSize: 14,
    lineHeight: 23,
  },
  infoGrid: {
    gap: 10,
  },
  infoCard: {
    borderRadius: 20,
    backgroundColor: '#F8F3F1',
    padding: 14,
  },
  infoTitle: {
    color: NezaPalette.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  infoText: {
    marginTop: 7,
    color: '#5F4B52',
    fontSize: 13,
    lineHeight: 20,
  },
  hourRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.78)',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  hourDay: {
    color: '#4F3940',
    fontSize: 12,
    fontWeight: '800',
  },
  hourValue: {
    color: '#7D6870',
    fontSize: 12,
  },
  amenitiesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  amenityChip: {
    borderRadius: 999,
    backgroundColor: '#FFF1CF',
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  amenityText: {
    color: '#8D6B10',
    fontSize: 11,
    fontWeight: '800',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryAction: {
    flex: 1,
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryActionText: {
    color: NezaPalette.white,
    fontSize: 14,
    fontWeight: '900',
  },
  secondaryAction: {
    borderRadius: 999,
    backgroundColor: '#F5F1F2',
    paddingHorizontal: 18,
    paddingVertical: 14,
    alignItems: 'center',
  },
  secondaryActionText: {
    color: '#3F3136',
    fontSize: 14,
    fontWeight: '900',
  },
});
