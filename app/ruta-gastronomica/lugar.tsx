import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Image,
  ImageBackground,
  Linking,
  Modal,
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
  getRouteMapPlaceById,
  openRoutePlaceDirections,
  RouteMapPlace,
} from '@/services/explora-neza-route-map';

function getAmenityIcon(amenity = '') {
  const normalized = amenity.toLowerCase();

  if (normalized.includes('wifi')) return 'wifi';
  if (normalized.includes('usb') || normalized.includes('carga')) return 'usb';
  if (normalized.includes('estacionamiento') || normalized.includes('valet')) return 'local-parking';
  if (normalized.includes('pet')) return 'pets';
  if (normalized.includes('terraza') || normalized.includes('fumadores')) return 'deck';
  if (normalized.includes('aire') || normalized.includes('calefaccion')) return 'ac-unit';
  if (normalized.includes('infantil') || normalized.includes('kids')) return 'child-care';
  if (normalized.includes('agua')) return 'water-drop';
  if (normalized.includes('libros') || normalized.includes('juegos')) return 'menu-book';
  if (normalized.includes('musica')) return 'music-note';
  if (normalized.includes('pick-up')) return 'local-shipping';
  if (normalized.includes('bicicletas')) return 'directions-bike';
  if (normalized.includes('ergonom')) return 'chair';

  return 'hexagon';
}

function openExternalUrl(url?: string) {
  if (!url) {
    return;
  }

  Linking.openURL(url);
}

function isImageUrl(url = '') {
  return /\.(avif|gif|jpe?g|png|webp)(\?.*)?$/i.test(url);
}

function isPdfUrl(url = '') {
  return /\.pdf(\?.*)?$/i.test(url);
}

function buildPdfViewerUrl(url: string) {
  return `https://docs.google.com/gview?embedded=1&url=${encodeURIComponent(url)}`;
}

function MenuPreview({ url }: { url: string }) {
  if (isImageUrl(url)) {
    return <Image source={{ uri: url }} style={styles.menuImagePreview} />;
  }

  const viewerUrl = isPdfUrl(url) ? buildPdfViewerUrl(url) : url;

  if (Platform.OS === 'web') {
    return (
      <iframe
        src={viewerUrl}
        style={styles.menuIframe as never}
        title="Vista previa del menu"
      />
    );
  }

  return (
    <WebView
      originWhitelist={['*']}
      source={{ uri: viewerUrl }}
      style={styles.menuWebView}
    />
  );
}

export default function RoutePlaceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [place, setPlace] = useState<RouteMapPlace | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeGalleryImage, setActiveGalleryImage] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadPlace() {
      setIsLoading(true);
      setError('');

      try {
        const nextPlace = await getRouteMapPlaceById(String(id || ''));

        if (isMounted) {
          setPlace(nextPlace);
          setError(nextPlace ? '' : 'No encontramos este comercio de la ruta.');
        }
      } catch (loadError) {
        if (isMounted) {
          setPlace(null);
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'No fue posible cargar el detalle del comercio.'
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadPlace();

    return () => {
      isMounted = false;
    };
  }, [id]);

  if (isLoading || error || !place) {
    return (
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <ImageBackground
          source={require('@/assets/img/fondos/fondo.png')}
          resizeMode="cover"
          style={styles.background}>
          <View style={styles.emptyWrap}>
            <ThemedText style={styles.emptyTitle}>
              {isLoading ? 'Cargando comercio' : 'Lugar no encontrado'}
            </ThemedText>
            <ThemedText style={styles.emptyText}>
              {isLoading ? 'Estamos obteniendo la informacion de la ruta.' : error}
            </ThemedText>
            <Pressable onPress={() => router.back()} style={styles.backPrimary}>
              <ThemedText style={styles.backPrimaryText}>Regresar</ThemedText>
            </Pressable>
          </View>
        </ImageBackground>
      </SafeAreaView>
    );
  }

  const socialLinks = [
    { key: 'facebook', label: 'Facebook', icon: 'facebook', url: place.facebook },
    { key: 'instagram', label: 'Instagram', icon: 'photo-camera', url: place.instagram },
    { key: 'tiktok', label: 'TikTok', icon: 'music-note', url: place.tiktok },
  ].filter((social) => social.url);

  const dataItems = [
    place.hours.length ? { key: 'hours', label: 'Horario', type: 'hours' } : null,
    place.averageCost
      ? { key: 'averageCost', label: 'Costo promedio por persona', value: place.averageCost }
      : null,
    place.address ? { key: 'address', label: 'Direccion', value: place.address } : null,
    place.category ? { key: 'category', label: 'Tipo de comercio', value: place.category } : null,
  ].filter(Boolean) as { key: string; label: string; type?: string; value?: string }[];

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <ImageBackground
        source={require('@/assets/img/fondos/fondo.png')}
        resizeMode="cover"
        style={styles.background}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            <Image source={{ uri: place.image }} style={styles.heroImage} />
            <View style={styles.heroShade} />
            <View style={styles.heroContent}>
              <View style={styles.heroTop}>
                <View style={styles.categoryChip}>
                  <ThemedText style={styles.categoryChipText}>{place.category}</ThemedText>
                </View>
                <Pressable onPress={() => router.back()} style={styles.backCircle}>
                  <MaterialIcons color={NezaPalette.white} name="arrow-back" size={20} />
                </Pressable>
              </View>

              <View>
                <ThemedText style={styles.heroTitle}>{place.name}</ThemedText>
              </View>
            </View>
          </View>

          {place.description ? (
            <View style={styles.card}>
              <ThemedText style={styles.sectionTitle}>Descripcion del comercio</ThemedText>
              <ThemedText style={styles.paragraph}>{place.description}</ThemedText>
            </View>
          ) : null}

          {dataItems.length ? (
            <View style={styles.card}>
              <ThemedText style={styles.sectionTitle}>Datos</ThemedText>
              <View style={styles.dataGrid}>
                {dataItems.map((item) => (
                  <View key={item.key} style={styles.dataCard}>
                    <ThemedText style={styles.dataLabel}>{item.label}</ThemedText>
                    {item.type === 'hours' ? (
                      <View style={styles.hoursList}>
                        {place.hours.map((hour) => (
                          <View key={`${hour.day}-${hour.value}`} style={styles.hourRow}>
                            <ThemedText style={styles.hourDay}>{hour.day || 'Horario'}</ThemedText>
                            <ThemedText style={styles.hourValue}>{hour.value || '-'}</ThemedText>
                          </View>
                        ))}
                      </View>
                    ) : (
                      <ThemedText style={styles.dataValue}>{item.value}</ThemedText>
                    )}
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          <View style={styles.contactCard}>
            <ThemedText style={styles.contactTitle}>Datos de contacto</ThemedText>
            {place.phone ? (
              <ThemedText style={styles.contactText}>Telefono: {place.phone}</ThemedText>
            ) : null}
            {place.email ? <ThemedText style={styles.contactText}>Email: {place.email}</ThemedText> : null}

            {socialLinks.length ? (
              <View style={styles.socialRow}>
                {socialLinks.map((social) => (
                  <Pressable
                    key={social.key}
                    onPress={() => openExternalUrl(social.url)}
                    style={styles.socialButton}>
                    <MaterialIcons color={NezaPalette.white} name={social.icon as never} size={20} />
                  </Pressable>
                ))}
              </View>
            ) : null}

            <Pressable
              onPress={() => openRoutePlaceDirections(place.position)}
              style={styles.directionsButton}>
              <ThemedText style={styles.directionsButtonText}>Como llegar</ThemedText>
            </Pressable>
          </View>

          {place.amenities.length ? (
            <View style={styles.card}>
              <ThemedText style={styles.sectionTitle}>Amenidades</ThemedText>
              <View style={styles.amenitiesGrid}>
                {place.amenities.map((amenity) => (
                  <View key={amenity} style={styles.amenityCard}>
                    <MaterialIcons
                      color={NezaPalette.primary}
                      name={getAmenityIcon(amenity) as never}
                      size={22}
                    />
                    <ThemedText style={styles.amenityText}>{amenity}</ThemedText>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {place.menuUrl ? (
            <View style={styles.card}>
              <View style={styles.sectionHeader}>
                <ThemedText style={styles.sectionTitle}>Menu</ThemedText>
                <Pressable onPress={() => openExternalUrl(place.menuUrl)} style={styles.downloadButton}>
                  <ThemedText style={styles.downloadButtonText}>Abrir</ThemedText>
                </Pressable>
              </View>
              <View style={styles.menuPreviewFrame}>
                <MenuPreview url={place.menuUrl} />
              </View>
            </View>
          ) : null}

          {place.gallery.length ? (
            <View style={styles.card}>
              <ThemedText style={styles.sectionTitle}>Galeria de imagenes</ThemedText>
              <View style={styles.galleryGrid}>
                {place.gallery.slice(0, 6).map((image, index) => (
                  <Pressable
                    key={`${image}-${index}`}
                    onPress={() => setActiveGalleryImage(image)}
                    style={styles.galleryButton}>
                    <Image source={{ uri: image }} style={styles.galleryImage} />
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}
        </ScrollView>

        <Modal
          animationType="fade"
          transparent
          visible={Boolean(activeGalleryImage)}
          onRequestClose={() => setActiveGalleryImage('')}>
          <Pressable onPress={() => setActiveGalleryImage('')} style={styles.galleryModal}>
            <Pressable onPress={() => setActiveGalleryImage('')} style={styles.modalClose}>
              <MaterialIcons color={NezaPalette.white} name="close" size={26} />
            </Pressable>
            {activeGalleryImage ? (
              <Image source={{ uri: activeGalleryImage }} style={styles.modalImage} />
            ) : null}
          </Pressable>
        </Modal>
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
    paddingBottom: 118,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 22,
    gap: 14,
  },
  emptyTitle: {
    color: NezaPalette.primary,
    fontSize: 28,
    fontWeight: '900',
    textAlign: 'center',
  },
  emptyText: {
    color: '#5F4B52',
    fontSize: 15,
    lineHeight: 23,
    textAlign: 'center',
  },
  backPrimary: {
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  backPrimaryText: {
    color: NezaPalette.white,
    fontSize: 14,
    fontWeight: '900',
  },
  hero: {
    height: 312,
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
    backgroundColor: 'rgba(20,10,14,0.38)',
  },
  heroContent: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 20,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  categoryChip: {
    maxWidth: '70%',
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  categoryChipText: {
    color: NezaPalette.white,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  backCircle: {
    width: 42,
    height: 42,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    color: NezaPalette.white,
    fontSize: 35,
    lineHeight: 39,
    fontWeight: '900',
  },
  card: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 28,
    backgroundColor: NezaPalette.card,
    padding: 18,
    shadowColor: '#611232',
    shadowOpacity: 0.08,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 5,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionTitle: {
    color: '#23171C',
    fontSize: 25,
    lineHeight: 30,
    fontWeight: '900',
  },
  paragraph: {
    marginTop: 12,
    color: '#5F4B52',
    fontSize: 15,
    lineHeight: 25,
  },
  dataGrid: {
    gap: 12,
    marginTop: 14,
  },
  dataCard: {
    borderRadius: 20,
    backgroundColor: '#F8F3F1',
    padding: 14,
  },
  dataLabel: {
    color: '#8B7B81',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  dataValue: {
    marginTop: 9,
    color: '#2F2026',
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700',
  },
  hoursList: {
    marginTop: 10,
    gap: 8,
  },
  hourRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.82)',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  hourDay: {
    color: '#2F2026',
    fontSize: 12,
    fontWeight: '800',
  },
  hourValue: {
    flex: 1,
    color: '#5F4B52',
    fontSize: 12,
    textAlign: 'right',
  },
  contactCard: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 28,
    backgroundColor: NezaPalette.primary,
    padding: 18,
    shadowColor: '#611232',
    shadowOpacity: 0.16,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 7,
  },
  contactTitle: {
    color: NezaPalette.white,
    fontSize: 24,
    fontWeight: '900',
  },
  contactText: {
    marginTop: 10,
    color: 'rgba(255,255,255,0.9)',
    fontSize: 15,
    lineHeight: 22,
  },
  socialRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  socialButton: {
    width: 44,
    height: 44,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  directionsButton: {
    marginTop: 18,
    borderRadius: 999,
    backgroundColor: '#FFD175',
    paddingVertical: 14,
    alignItems: 'center',
  },
  directionsButtonText: {
    color: '#6A4B00',
    fontSize: 14,
    fontWeight: '900',
  },
  amenitiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14,
  },
  amenityCard: {
    width: '47%',
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderRadius: 20,
    backgroundColor: '#F8F3F1',
    padding: 12,
  },
  amenityText: {
    flex: 1,
    color: '#33242A',
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '800',
  },
  downloadButton: {
    borderRadius: 999,
    backgroundColor: '#F5F1F2',
    paddingHorizontal: 15,
    paddingVertical: 9,
  },
  downloadButtonText: {
    color: NezaPalette.primary,
    fontSize: 13,
    fontWeight: '900',
  },
  menuPreviewFrame: {
    marginTop: 14,
    height: 360,
    overflow: 'hidden',
    borderRadius: 24,
    backgroundColor: '#F8F3F1',
  },
  menuImagePreview: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
    backgroundColor: '#F8F3F1',
  },
  menuWebView: {
    flex: 1,
    backgroundColor: '#F8F3F1',
  },
  menuIframe: {
    width: '100%',
    height: '100%',
    borderWidth: 0,
    backgroundColor: '#F8F3F1',
  },
  galleryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14,
  },
  galleryButton: {
    width: '47%',
    height: 142,
    overflow: 'hidden',
    borderRadius: 22,
    backgroundColor: '#F8F3F1',
  },
  galleryImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  galleryModal: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.92)',
    padding: 16,
  },
  modalClose: {
    position: 'absolute',
    top: 52,
    right: 20,
    zIndex: 2,
    width: 46,
    height: 46,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalImage: {
    width: '100%',
    height: '76%',
    resizeMode: 'contain',
    borderRadius: 24,
  },
});
