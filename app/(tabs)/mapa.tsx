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
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { ThemedText } from '@/components/themed-text';
import { NezaPalette } from '@/constants/theme';
import {
  filterPlacesByCategoryAndQuery,
  getCategoryColor,
  getMapHtml,
  mapCategories,
  MapPlace,
  mapPlaces,
  normalizeText,
  openPlaceDirections,
  searchMapPlaces,
} from '@/services/explora-neza-map';

const defaultCategory = normalizeText(mapCategories[0] || '');

export default function MapScreen() {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const webViewRef = useRef<WebView | null>(null);
  const [activeCategory, setActiveCategory] = useState(defaultCategory);
  const [query, setQuery] = useState('');
  const [selectedPlace, setSelectedPlace] = useState<MapPlace | null>(null);
  const [focusedPlaceId, setFocusedPlaceId] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [locationError, setLocationError] = useState('');
  const [isLocating, setIsLocating] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  const visiblePlaces = useMemo(
    () => filterPlacesByCategoryAndQuery(activeCategory, query),
    [activeCategory, query]
  );

  const searchResults = useMemo(() => searchMapPlaces(query), [query]);
  const categoryPlaces = useMemo(
    () => filterPlacesByCategoryAndQuery(activeCategory, '').slice(0, 10),
    [activeCategory]
  );

  const mapHtml = useMemo(
    () =>
      getMapHtml({
        places: visiblePlaces,
      }),
    [visiblePlaces]
  );

  useEffect(() => {
    const nextSelectedStillVisible = visiblePlaces.find((place) => place.id === selectedPlace?.id);
    const nextFocusedStillVisible = visiblePlaces.find((place) => place.id === focusedPlaceId);

    if (selectedPlace && !nextSelectedStillVisible) {
      setSelectedPlace(null);
    }

    if (focusedPlaceId && !nextFocusedStillVisible) {
      setFocusedPlaceId(null);
    }
  }, [focusedPlaceId, selectedPlace, visiblePlaces]);

  useEffect(() => {
    if (Platform.OS !== 'web') {
      return;
    }

    const handleMessage = (event: MessageEvent) => {
      try {
        const data = JSON.parse(String(event.data || '{}'));

        if (data?.type !== 'selectPlace') {
          return;
        }

        const nextPlace = mapPlaces.find((place) => place.id === String(data.id));

        if (nextPlace) {
          setSelectedPlace(nextPlace);
          setFocusedPlaceId(nextPlace.id);
        }
      } catch {}
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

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

      const nextPlace = mapPlaces.find((place) => place.id === String(data.id));

      if (nextPlace) {
        setSelectedPlace(nextPlace);
        setFocusedPlaceId(nextPlace.id);
      }
    } catch {}
  };

  const handleSearchPick = (place: MapPlace) => {
    setActiveCategory(place.normalizedCategory);
    setSelectedPlace(place);
    setFocusedPlaceId(place.id);
    setQuery(place.name);
  };

  const handleCarouselPick = (place: MapPlace) => {
    setActiveCategory(place.normalizedCategory);
    setSelectedPlace(place);
    setFocusedPlaceId(place.id);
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

      setSelectedPlace(null);
      setFocusedPlaceId(null);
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
                title="Mapa de Neza"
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
              <View style={styles.searchWrap}>
                <View style={styles.searchPanel}>
                  <View style={styles.searchInputRow}>
                    <MaterialIcons color="#7D6870" name="search" size={18} />
                    <TextInput
                      onChangeText={setQuery}
                      placeholder="Buscar policias, hospitales o direcciones..."
                      placeholderTextColor="#9B8B91"
                      style={styles.searchInput}
                      value={query}
                    />
                    <Pressable onPress={() => setQuery('')}>
                      <MaterialIcons color="#7A0F35" name={query ? 'close' : 'tune'} size={18} />
                    </Pressable>
                  </View>

                  {categoryPlaces.length ? (
                    <View style={styles.carouselSection}>
                      <ThemedText style={styles.carouselTitle}>Explora esta categoria</ThemedText>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.carouselRow}>
                        {categoryPlaces.map((place) => {
                          const isSelected = selectedPlace?.id === place.id;

                          return (
                            <Pressable
                              key={place.id}
                              onPress={() => handleCarouselPick(place)}
                              style={isSelected ? styles.carouselCardActive : styles.carouselCard}>
                              <Image
                                source={
                                  place.image
                                    ? { uri: place.image }
                                    : require('@/assets/img/iconos/tianguis.png')
                                }
                                style={styles.carouselImage}
                              />
                              <View style={styles.carouselShade} />
                              <View style={styles.carouselCaption}>
                                <ThemedText numberOfLines={2} style={styles.carouselPlaceName}>
                                  {place.name}
                                </ThemedText>
                              </View>
                            </Pressable>
                          );
                        })}
                      </ScrollView>
                    </View>
                  ) : null}

                  {searchResults.length ? (
                    <ScrollView style={styles.searchResults} nestedScrollEnabled>
                      {searchResults.map((place) => (
                        <Pressable
                          key={place.id}
                          onPress={() => handleSearchPick(place)}
                          style={styles.searchResultItem}>
                          <View style={styles.searchResultCopy}>
                            <ThemedText style={styles.searchResultTitle}>{place.name}</ThemedText>
                            <ThemedText style={styles.searchResultAddress}>{place.address}</ThemedText>
                          </View>
                          <View style={styles.searchResultChip}>
                            <ThemedText style={styles.searchResultChipText}>{place.category}</ThemedText>
                          </View>
                        </Pressable>
                      ))}
                    </ScrollView>
                  ) : null}

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.categoriesRow}>
                    {mapCategories.map((category) => {
                      const normalizedCategory = normalizeText(category);
                      const isActive = activeCategory === normalizedCategory;

                      return (
                        <Pressable
                          key={category}
                          onPress={() => setActiveCategory(normalizedCategory)}
                          style={isActive ? styles.categoryChipActive : styles.categoryChip}>
                          <ThemedText style={isActive ? styles.categoryChipTextActive : styles.categoryChipText}>
                            {category}
                          </ThemedText>
                        </Pressable>
                      );
                    })}
                  </ScrollView>

                  {locationError ? (
                    <ThemedText style={styles.locationStatusError}>{locationError}</ThemedText>
                  ) : userLocation ? (
                    <ThemedText style={styles.locationStatusOk}>Ubicacion encontrada.</ThemedText>
                  ) : null}
                </View>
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
                  <View style={styles.placeImageWrap}>
                    <Image
                      source={
                        selectedPlace.image
                          ? { uri: selectedPlace.image }
                          : require('@/assets/img/iconos/tianguis.png')
                      }
                      style={styles.placeImage}
                    />
                    <Pressable onPress={() => setSelectedPlace(null)} style={styles.closeChip}>
                      <MaterialIcons color="#7A0F35" name="close" size={22} />
                    </Pressable>
                    <View style={styles.placeCategoryChip}>
                      <ThemedText style={styles.placeCategoryChipText}>{selectedPlace.category}</ThemedText>
                    </View>
                  </View>

                  <View style={styles.placeBody}>
                    <View style={styles.placeHeader}>
                      <View style={[styles.placeCategoryDot, { backgroundColor: getCategoryColor(selectedPlace.category) }]} />
                      <ThemedText style={styles.placeCategoryLabel}>{selectedPlace.category}</ThemedText>
                    </View>

                    <View>
                      <ThemedText style={styles.placeTitle}>{selectedPlace.name}</ThemedText>
                      <ThemedText style={styles.placeAddress}>{selectedPlace.address}</ThemedText>
                    </View>

                    <ThemedText style={styles.placeDescription}>{selectedPlace.description}</ThemedText>

                    <View style={styles.placeActions}>
                      <Pressable
                        onPress={() => openPlaceDirections(selectedPlace.position, userLocation)}
                        style={styles.primaryAction}>
                        <ThemedText style={styles.primaryActionText}>Como llegar</ThemedText>
                      </Pressable>

                      <Pressable
                        onPress={() => router.push(`/mapa-detalle?id=${selectedPlace.id}` as never)}
                        style={styles.secondaryAction}>
                        <ThemedText style={styles.secondaryActionText}>Ver mas</ThemedText>
                      </Pressable>
                    </View>
                  </View>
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
    backgroundColor: '#D7E8EC',
  },
  background: {
    flex: 1,
  },
  screen: {
    flex: 1,
  },
  mapSurface: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#D7E8EC',
  },
  mapWebView: {
    flex: 1,
    backgroundColor: '#D7E8EC',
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
  searchWrap: {
    padding: 18,
  },
  searchPanel: {
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.92)',
    padding: 14,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  searchInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 999,
    backgroundColor: '#F5F6F8',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  searchInput: {
    flex: 1,
    color: '#4B3940',
    fontSize: 14,
    paddingVertical: 0,
  },
  searchResults: {
    marginTop: 12,
    maxHeight: 220,
    borderRadius: 22,
    backgroundColor: '#F5F6F8',
  },
  carouselSection: {
    marginTop: 14,
    gap: 10,
  },
  carouselTitle: {
    color: '#5F4B52',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  carouselRow: {
    gap: 10,
    paddingRight: 4,
  },
  carouselCard: {
    width: 138,
    height: 104,
    overflow: 'hidden',
    borderRadius: 20,
    backgroundColor: '#E7DCDD',
  },
  carouselCardActive: {
    width: 138,
    height: 104,
    overflow: 'hidden',
    borderRadius: 20,
    backgroundColor: '#E7DCDD',
    borderWidth: 2,
    borderColor: '#FFD175',
  },
  carouselImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  carouselShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(20,10,14,0.22)',
  },
  carouselCaption: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
  },
  carouselPlaceName: {
    color: NezaPalette.white,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  searchResultCopy: {
    flex: 1,
  },
  searchResultTitle: {
    color: '#23171C',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '800',
  },
  searchResultAddress: {
    marginTop: 4,
    color: '#7D6870',
    fontSize: 12,
    lineHeight: 17,
  },
  searchResultChip: {
    borderRadius: 999,
    backgroundColor: NezaPalette.card,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  searchResultChipText: {
    color: NezaPalette.primary,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  categoriesRow: {
    gap: 8,
    paddingTop: 12,
  },
  categoryChip: {
    borderRadius: 999,
    backgroundColor: '#F5F6F8',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  categoryChipActive: {
    borderRadius: 999,
    backgroundColor: '#FFD175',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  categoryChipText: {
    color: '#5F4B52',
    fontSize: 12,
    fontWeight: '600',
  },
  categoryChipTextActive: {
    color: '#6A4B00',
    fontSize: 12,
    fontWeight: '700',
  },
  locationStatusError: {
    marginTop: 10,
    color: '#8D3152',
    fontSize: 11,
    lineHeight: 17,
    fontWeight: '600',
  },
  locationStatusOk: {
    marginTop: 10,
    color: '#4F6478',
    fontSize: 11,
    lineHeight: 17,
    fontWeight: '600',
  },
  locateWrap: {
    position: 'absolute',
    right: 18,
    bottom: 142,
  },
  locateButton: {
    width: 56,
    height: 56,
    borderRadius: 20,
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
    width: 20,
    height: 20,
    borderRadius: 999,
    backgroundColor: 'rgba(97,16,42,0.25)',
  },
  bottomSheetWrap: {
    marginTop: 'auto',
    paddingHorizontal: 18,
    paddingBottom: 100,
  },
  placeCard: {
    overflow: 'hidden',
    borderRadius: 30,
    backgroundColor: NezaPalette.card,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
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
  placeImageWrap: {
    position: 'relative',
    height: 164,
    overflow: 'hidden',
  },
  placeImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  closeChip: {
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
    elevation: 4,
  },
  placeCategoryChip: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    borderRadius: 999,
    backgroundColor: '#7A0F35',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  placeCategoryChipText: {
    color: NezaPalette.white,
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  placeBody: {
    gap: 12,
    padding: 18,
  },
  placeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  placeCategoryDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
  },
  placeCategoryLabel: {
    color: '#7A0F35',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.1,
  },
  placeTitle: {
    color: '#23171C',
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
  },
  placeAddress: {
    marginTop: 4,
    color: '#7D6870',
    fontSize: 13,
    lineHeight: 19,
  },
  placeDescription: {
    color: '#5F4B52',
    fontSize: 14,
    lineHeight: 23,
  },
  placeActions: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryAction: {
    flex: 1,
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 16,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryActionText: {
    color: NezaPalette.white,
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryAction: {
    borderRadius: 999,
    backgroundColor: '#F5F1F2',
    paddingHorizontal: 18,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryActionText: {
    color: '#3F3136',
    fontSize: 14,
    fontWeight: '800',
  },
});
