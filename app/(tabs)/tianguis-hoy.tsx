import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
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
  getTianguisByDay,
  getTianguisMapHtml,
  getTodayTianguisDay,
  openTianguisDirections,
  TianguisDayKey,
  TianguisRoute,
  weekDays,
} from '@/services/explora-neza-tianguis-map';

export default function TianguisTodayMapScreen() {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const webViewRef = useRef<WebView | null>(null);
  const [activeDay, setActiveDay] = useState<TianguisDayKey>(getTodayTianguisDay());
  const [selectedTianguis, setSelectedTianguis] = useState<TianguisRoute | null>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [mapReady, setMapReady] = useState(false);

  const filteredTianguis = useMemo(() => getTianguisByDay(activeDay), [activeDay]);
  const mapHtml = useMemo(() => getTianguisMapHtml(filteredTianguis), [filteredTianguis]);

  useEffect(() => {
    setSelectedTianguis(null);
    setMapReady(false);
  }, [activeDay]);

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
    if (!mapReady || !selectedTianguis) {
      return;
    }

    sendMapCommand({
      type: 'focusTianguis',
      id: selectedTianguis.id,
    });
  }, [mapReady, selectedTianguis]);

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

      if (data?.type !== 'selectTianguis') {
        return;
      }

      const nextTianguis = filteredTianguis.find((item) => item.id === String(data.id));

      if (nextTianguis) {
        setSelectedTianguis(nextTianguis);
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
                title="Mapa de tianguis de hoy"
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
            {!selectedTianguis ? (
              <View style={styles.headerWrap}>
                <View style={styles.headerCard}>
                  <View style={styles.headerOrb} />
                  <View style={styles.headerTop}>
                    <View style={styles.headerCopy}>
                      <ThemedText style={styles.eyebrow}>Tianguis de hoy</ThemedText>
                      <ThemedText style={styles.title}>
                        {filteredTianguis.length} tianguis para {activeDay}
                      </ThemedText>
                    </View>

                    <Pressable onPress={() => router.back()} style={styles.backButton}>
                      <ThemedText style={styles.backButtonText}>Regresar</ThemedText>
                    </Pressable>
                  </View>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.daysRow}>
                    {weekDays.map((day) => {
                      const isActive = activeDay === day.key;

                      return (
                        <Pressable
                          key={day.key}
                          onPress={() => setActiveDay(day.key)}
                          style={isActive ? styles.dayChipActive : styles.dayChip}>
                          <ThemedText style={isActive ? styles.dayChipTextActive : styles.dayChipText}>
                            {day.label}
                          </ThemedText>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>

                {locationError ? (
                  <View style={styles.statusPill}>
                    <ThemedText style={styles.statusText}>{locationError}</ThemedText>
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

            <View style={styles.bottomWrap}>
              {selectedTianguis ? (
                <View style={styles.detailCard}>
                  <View style={styles.detailHero}>
                    <ImageBackground
                      source={require('@/assets/img/fondos/fondo.png')}
                      resizeMode="cover"
                      style={styles.detailHeroBg}>
                      <Pressable
                        onPress={() => setSelectedTianguis(null)}
                        style={styles.closeButton}>
                        <MaterialIcons color="#7A0F35" name="close" size={22} />
                      </Pressable>
                      <View style={styles.detailHeroContent}>
                        <View style={styles.detailBadge}>
                          <ThemedText style={styles.detailBadgeText}>
                            {selectedTianguis.day}
                          </ThemedText>
                        </View>
                        <ThemedText style={styles.detailTitle}>{selectedTianguis.name}</ThemedText>
                      </View>
                    </ImageBackground>
                  </View>

                  <View style={styles.detailBody}>
                    <ThemedText style={styles.description}>{selectedTianguis.description}</ThemedText>
                    <View style={styles.infoCard}>
                      <ThemedText style={styles.infoLabel}>Horario</ThemedText>
                      <ThemedText style={styles.infoValue}>{selectedTianguis.schedule}</ThemedText>
                    </View>
                    <View style={styles.infoCard}>
                      <ThemedText style={styles.infoLabel}>Direccion</ThemedText>
                      <ThemedText style={styles.infoValue}>{selectedTianguis.address}</ThemedText>
                    </View>
                    <Pressable
                      onPress={() =>
                        openTianguisDirections(selectedTianguis.position, userLocation)
                      }
                      style={styles.primaryAction}>
                      <ThemedText style={styles.primaryActionText}>Como llegar</ThemedText>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <View style={styles.emptyCard}>
                  <ThemedText style={styles.emptyText}>
                    Selecciona un tianguis en el mapa para ver los detalles
                  </ThemedText>
                </View>
              )}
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
    backgroundColor: '#F6E7D7',
  },
  background: {
    flex: 1,
  },
  screen: {
    flex: 1,
  },
  mapSurface: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#F6E7D7',
  },
  mapWebView: {
    flex: 1,
    backgroundColor: '#F6E7D7',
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
    padding: 16,
  },
  headerCard: {
    overflow: 'hidden',
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.72)',
    backgroundColor: 'rgba(255,250,244,0.96)',
    padding: 18,
    shadowColor: '#23171C',
    shadowOpacity: 0.12,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  headerOrb: {
    position: 'absolute',
    right: -16,
    top: -18,
    width: 92,
    height: 92,
    borderRadius: 999,
    backgroundColor: 'rgba(255,209,117,0.28)',
  },
  headerTop: {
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
    paddingHorizontal: 12,
    paddingVertical: 6,
    color: '#8D6B10',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  title: {
    marginTop: 10,
    color: NezaPalette.primary,
    fontSize: 31,
    lineHeight: 38,
    fontWeight: '900',
  },
  backButton: {
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButtonText: {
    color: NezaPalette.white,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  daysRow: {
    gap: 10,
    paddingTop: 16,
  },
  dayChip: {
    borderRadius: 999,
    backgroundColor: '#F5F1F2',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  dayChipActive: {
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  dayChipText: {
    color: '#6F5C63',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  dayChipTextActive: {
    color: NezaPalette.white,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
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
    bottom: 142,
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
  bottomWrap: {
    marginTop: 'auto',
    paddingHorizontal: 18,
    paddingBottom: 116,
  },
  emptyCard: {
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.76)',
    paddingHorizontal: 18,
    paddingVertical: 13,
    alignItems: 'center',
  },
  emptyText: {
    color: '#7A6B70',
    fontSize: 14,
    textAlign: 'center',
  },
  detailCard: {
    overflow: 'hidden',
    borderRadius: 30,
    backgroundColor: NezaPalette.card,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  detailHero: {
    height: 150,
    backgroundColor: NezaPalette.primary,
  },
  detailHeroBg: {
    flex: 1,
    backgroundColor: NezaPalette.primary,
  },
  closeButton: {
    position: 'absolute',
    right: 14,
    top: 14,
    zIndex: 2,
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: NezaPalette.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailHeroContent: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 18,
    backgroundColor: 'rgba(97,18,50,0.78)',
  },
  detailBadge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    backgroundColor: '#FFD175',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  detailBadgeText: {
    color: '#6A4B00',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  detailTitle: {
    marginTop: 10,
    color: NezaPalette.white,
    fontSize: 24,
    lineHeight: 29,
    fontWeight: '900',
  },
  detailBody: {
    gap: 12,
    padding: 18,
  },
  description: {
    color: '#5F4B52',
    fontSize: 14,
    lineHeight: 22,
  },
  infoCard: {
    borderRadius: 18,
    backgroundColor: '#F8F3F1',
    padding: 13,
  },
  infoLabel: {
    color: '#8B7B81',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  infoValue: {
    marginTop: 8,
    color: '#2F2026',
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '700',
  },
  primaryAction: {
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryActionText: {
    color: NezaPalette.white,
    fontSize: 14,
    fontWeight: '900',
  },
});
