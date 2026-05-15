import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { NezaPalette } from '@/constants/theme';
import {
  getErrorMessage,
  getHistoricalFactById,
  HistoricalFactDetail,
} from '@/services/explora-neza-api';

function stripHtml(html: string) {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .trim();
}

export default function HistoricalFactDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [detail, setDetail] = useState<HistoricalFactDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeImage, setActiveImage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadDetail = async () => {
      if (!id) {
        setDetail(null);
        setLoadError('No fue posible cargar este contenido.');
        setIsLoading(false);
        return;
      }

      setIsLoading(true);

      try {
        const data = await getHistoricalFactById(id);

        if (!isMounted) {
          return;
        }

        setDetail(data);
        setLoadError('');
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setDetail(null);
        setLoadError(getErrorMessage(error));
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadDetail();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const developmentParagraphs = useMemo(() => {
    if (!detail) {
      return [];
    }

    if (detail.development.length) {
      return detail.development;
    }

    if (detail.developmentHtml) {
      return stripHtml(detail.developmentHtml)
        .split(/\n{2,}/)
        .map((item) => item.trim())
        .filter(Boolean);
    }

    return [];
  }, [detail]);

  if (isLoading) {
    return (
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.centerCard}>
          <ActivityIndicator color={NezaPalette.primary} size="small" />
          <ThemedText style={styles.centerText}>Cargando contenido...</ThemedText>
        </View>
      </SafeAreaView>
    );
  }

  if (!detail) {
    return (
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.centerCard}>
          <ThemedText style={styles.centerText}>
            {loadError || 'No fue posible cargar este contenido.'}
          </ThemedText>
        </View>
      </SafeAreaView>
    );
  }

  const [mainGalleryImage, ...secondaryGalleryImages] = detail.gallery;
  const coverImage = detail.cover || require('@/assets/img/portada-historia.png');

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <ImageBackground
        source={require('@/assets/img/fondos/fondo.png')}
        resizeMode="cover"
        style={styles.background}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            <Image
              source={typeof coverImage === 'string' ? { uri: coverImage } : coverImage}
              style={styles.heroImage}
            />
            <View style={styles.heroOverlay} />

            <View style={styles.heroContent}>
              <View style={styles.heroTop}>
                <Pressable onPress={() => router.back()} style={styles.backButton}>
                  <MaterialIcons color={NezaPalette.white} name="arrow-back" size={18} />
                  <ThemedText style={styles.backButtonText}>Regresar</ThemedText>
                </Pressable>
              </View>

              <View>
                <ThemedText style={styles.heroEyebrow}>{detail.type}</ThemedText>
                {detail.dateLabel && detail.dateLabel !== 'Fecha por definir' ? (
                  <View style={styles.datePill}>
                    <ThemedText style={styles.dateText}>{detail.dateLabel}</ThemedText>
                  </View>
                ) : null}
              </View>

              <View>
                <ThemedText style={styles.heroTitle}>{detail.title}</ThemedText>
              </View>
            </View>
          </View>

          {detail.introduction ? (
            <View style={styles.whiteCard}>
              <ThemedText style={styles.cardTitle}>Introduccion</ThemedText>
              <ThemedText style={styles.cardParagraph}>{detail.introduction}</ThemedText>
            </View>
          ) : null}

          {developmentParagraphs.length ? (
            <View style={styles.storyCard}>
              <ThemedText style={styles.storyEyebrow}>Desarrollo</ThemedText>
              <View style={styles.storyBody}>
                {developmentParagraphs.map((paragraph, index) => (
                  <ThemedText key={`${index}-${paragraph.slice(0, 24)}`} style={styles.storyParagraph}>
                    {paragraph}
                  </ThemedText>
                ))}
              </View>
            </View>
          ) : null}

          {mainGalleryImage ? (
            <View style={styles.gallerySection}>
              <ThemedText style={styles.cardTitle}>Galeria</ThemedText>
              <Pressable onPress={() => setActiveImage(mainGalleryImage)}>
                <Image source={{ uri: mainGalleryImage }} style={styles.mainGalleryImage} />
              </Pressable>
              {secondaryGalleryImages.length ? (
                <View style={styles.galleryGrid}>
                  {secondaryGalleryImages.map((image) => (
                    <Pressable key={image} onPress={() => setActiveImage(image)} style={styles.galleryThumbWrap}>
                      <Image source={{ uri: image }} style={styles.galleryThumb} />
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}

          {detail.sources.length ? (
            <View style={styles.whiteCard}>
              <ThemedText style={styles.sourcesEyebrow}>Fuentes</ThemedText>
              <View style={styles.sourcesList}>
                {detail.sources.map((source, index) => (
                  <View key={`${source.title}-${index}`} style={styles.sourceCard}>
                    <ThemedText style={styles.sourceTitle}>{source.title}</ThemedText>
                    {source.description ? (
                      <ThemedText style={styles.sourceDescription}>{source.description}</ThemedText>
                    ) : null}
                    {source.url ? (
                      <Pressable onPress={() => Linking.openURL(source.url)}>
                        <ThemedText style={styles.sourceLink}>Consultar fuente</ThemedText>
                      </Pressable>
                    ) : null}
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </ScrollView>

        <Modal
          animationType="fade"
          transparent
          visible={Boolean(activeImage)}
          onRequestClose={() => setActiveImage(null)}>
          <View style={styles.modalBackdrop}>
            <Pressable style={StyleSheet.absoluteFillObject} onPress={() => setActiveImage(null)} />
            <View style={styles.modalContent}>
              <Pressable onPress={() => setActiveImage(null)} style={styles.closeButton}>
                <MaterialIcons color={NezaPalette.white} name="close" size={26} />
              </Pressable>
              {activeImage ? <Image source={{ uri: activeImage }} style={styles.modalImage} /> : null}
            </View>
          </View>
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
    paddingBottom: 120,
  },
  centerCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 14,
  },
  centerText: {
    color: NezaPalette.text,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  hero: {
    height: 260,
    marginHorizontal: -16,
    marginTop: -8,
    overflow: 'hidden',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    backgroundColor: NezaPalette.primary,
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(97,18,50,0.78)',
  },
  heroContent: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 28,
  },
  heroTop: {
    alignItems: 'flex-end',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  backButtonText: {
    color: NezaPalette.white,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  heroEyebrow: {
    color: '#FFD175',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  datePill: {
    alignSelf: 'flex-start',
    marginTop: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  dateText: {
    color: 'rgba(255,255,255,0.92)',
    fontSize: 12,
  },
  heroTitle: {
    color: NezaPalette.white,
    fontSize: 36,
    lineHeight: 38,
    fontWeight: '900',
  },
  whiteCard: {
    marginTop: 22,
    marginHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(97, 18, 50, 0.08)',
    borderRadius: 28,
    backgroundColor: NezaPalette.card,
    padding: 20,
    shadowColor: '#63102A',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  cardTitle: {
    color: NezaPalette.text,
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '800',
  },
  cardParagraph: {
    marginTop: 16,
    color: '#5E5157',
    fontSize: 15,
    lineHeight: 27,
  },
  storyCard: {
    marginTop: 22,
    marginHorizontal: 16,
    borderRadius: 28,
    backgroundColor: NezaPalette.primary,
    padding: 20,
    shadowColor: '#63102A',
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  storyEyebrow: {
    color: '#FFD175',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  storyBody: {
    marginTop: 16,
    gap: 14,
  },
  storyParagraph: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 15,
    lineHeight: 28,
  },
  gallerySection: {
    marginTop: 22,
    marginHorizontal: 16,
    gap: 14,
  },
  mainGalleryImage: {
    width: '100%',
    height: 220,
    borderRadius: 26,
    backgroundColor: '#E4D5DA',
  },
  galleryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  galleryThumbWrap: {
    width: '48%',
  },
  galleryThumb: {
    width: '100%',
    height: 130,
    borderRadius: 22,
    backgroundColor: '#E4D5DA',
  },
  sourcesEyebrow: {
    color: NezaPalette.primary,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  sourcesList: {
    marginTop: 16,
    gap: 12,
  },
  sourceCard: {
    borderWidth: 1,
    borderColor: 'rgba(97, 18, 50, 0.1)',
    borderRadius: 22,
    backgroundColor: '#FAF7F8',
    padding: 16,
  },
  sourceTitle: {
    color: NezaPalette.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  sourceDescription: {
    marginTop: 8,
    color: '#6D5A62',
    fontSize: 14,
    lineHeight: 24,
  },
  sourceLink: {
    marginTop: 10,
    color: NezaPalette.primary,
    fontSize: 14,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  modalContent: {
    width: '100%',
    maxWidth: 720,
  },
  closeButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 2,
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalImage: {
    width: '100%',
    height: 520,
    borderRadius: 28,
    resizeMode: 'contain',
    backgroundColor: '#000',
  },
});
