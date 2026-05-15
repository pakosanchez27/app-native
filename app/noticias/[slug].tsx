import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NezaPalette } from '@/constants/theme';
import { getNoticiaBySlug, HomeArticle } from '@/services/explora-neza-api';
import { ThemedText } from '@/components/themed-text';

export default function NewsDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const [news, setNews] = useState<HomeArticle | null>(null);
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    if (!slug) {
      setNews(null);
      setIsLoading(false);
      return;
    }

    getNoticiaBySlug(slug)
      .then((item) => {
        if (isMounted) {
          setNews(item);
        }
      })
      .catch(() => {
        if (isMounted) {
          setNews(null);
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [slug]);

  if (isLoading) {
    return (
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.centerState}>
          <ActivityIndicator color={NezaPalette.primary} size="small" />
          <ThemedText style={styles.stateText}>Cargando contenido</ThemedText>
        </View>
      </SafeAreaView>
    );
  }

  if (!news) {
    return (
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.centerState}>
          <ThemedText style={styles.stateTitle}>Contenido no encontrado</ThemedText>
          <ThemedText style={styles.stateText}>
            La noticia que intentaste abrir no esta disponible.
          </ThemedText>
          <Pressable onPress={() => router.back()} style={styles.backPill}>
            <ThemedText style={styles.backPillText}>Regresar</ThemedText>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const gallery = news.gallery.length ? news.gallery : [news.image].filter(Boolean);
  const heroImage = news.image || require('@/assets/images/nezago/hero-event.jpg');

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <ImageBackground
          source={typeof heroImage === 'string' ? { uri: heroImage } : heroImage}
          style={styles.hero}
          imageStyle={styles.heroImage}>
          <View style={styles.heroShade} />
          <View style={styles.heroContent}>
            <View style={styles.heroTop}>
              <Pressable onPress={() => router.back()} style={styles.heroBackButton}>
                <ThemedText style={styles.heroBackText}>Regresar</ThemedText>
              </Pressable>
              <View style={styles.statusPill}>
                <ThemedText style={styles.statusText}>Vigente</ThemedText>
              </View>
            </View>

            <View style={styles.heroBottom}>
              <ThemedText style={styles.heroTitle}>{news.title}</ThemedText>
              <ThemedText style={styles.heroSubtitle}>{news.eyebrow}</ThemedText>
              <View style={styles.heroMetaRow}>
                <View style={styles.datePill}>
                  <ThemedText style={styles.dateText}>{news.dateLabel}</ThemedText>
                </View>
                {news.cta ? (
                  <Pressable onPress={() => Linking.openURL(news.cta)} style={styles.ctaPill}>
                    <ThemedText style={styles.ctaText}>Mas informacion</ThemedText>
                  </Pressable>
                ) : null}
              </View>
            </View>
          </View>
        </ImageBackground>

        <View style={styles.body}>
          <View style={styles.summaryCard}>
            <ThemedText style={styles.sectionEyebrow}>Resumen</ThemedText>
            <ThemedText style={styles.summaryText}>{news.summary}</ThemedText>
          </View>

          <View style={styles.infoCard}>
            <ThemedText style={styles.sectionEyebrow}>Fecha de publicacion</ThemedText>
            <ThemedText style={styles.infoText}>{news.dateLabel}</ThemedText>
          </View>

          <View style={styles.galleryCard}>
            <ThemedText style={styles.galleryTitle}>Imagenes del contenido</ThemedText>
            {gallery.length ? (
              <View style={styles.galleryList}>
                {gallery.map((image, index) => (
                  <Pressable key={`${image}-${index}`} onPress={() => setActiveImage(image)}>
                    <Image source={{ uri: image }} style={index === 0 ? styles.galleryHero : styles.galleryImage} />
                  </Pressable>
                ))}
              </View>
            ) : (
              <ThemedText style={styles.emptyText}>No hay imagenes disponibles para esta noticia.</ThemedText>
            )}
          </View>
        </View>
      </ScrollView>

      <Modal animationType="fade" transparent visible={Boolean(activeImage)} onRequestClose={() => setActiveImage(null)}>
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setActiveImage(null)} />
          {activeImage ? (
            <View style={styles.modalCard}>
              <Pressable onPress={() => setActiveImage(null)} style={styles.modalClose}>
                <ThemedText style={styles.modalCloseText}>×</ThemedText>
              </Pressable>
              <Image source={{ uri: activeImage }} style={styles.modalImage} resizeMode="contain" />
            </View>
          ) : null}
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
  scrollContent: {
    paddingBottom: 36,
  },
  centerState: {
    flex: 1,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  stateTitle: {
    color: NezaPalette.text,
    fontSize: 26,
    fontWeight: '900',
    textAlign: 'center',
  },
  stateText: {
    color: '#75656B',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  backPill: {
    marginTop: 8,
    backgroundColor: NezaPalette.primary,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backPillText: {
    color: NezaPalette.white,
    fontSize: 14,
    fontWeight: '700',
  },
  hero: {
    minHeight: 360,
    justifyContent: 'space-between',
  },
  heroImage: {
    opacity: 0.88,
  },
  heroShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(26, 10, 15, 0.58)',
  },
  heroContent: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 22,
    justifyContent: 'space-between',
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroBackButton: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  heroBackText: {
    color: NezaPalette.white,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  statusPill: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  statusText: {
    color: NezaPalette.sand,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  heroBottom: {
    gap: 12,
  },
  heroTitle: {
    color: NezaPalette.white,
    fontSize: 32,
    fontWeight: '900',
    lineHeight: 36,
  },
  heroSubtitle: {
    color: 'rgba(255,255,255,0.84)',
    fontSize: 16,
    lineHeight: 24,
  },
  heroMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  datePill: {
    backgroundColor: 'rgba(0,0,0,0.24)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  dateText: {
    color: NezaPalette.white,
    fontSize: 12,
    fontWeight: '600',
  },
  ctaPill: {
    backgroundColor: NezaPalette.sand,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  ctaText: {
    color: NezaPalette.secondaryDeep,
    fontSize: 13,
    fontWeight: '800',
  },
  body: {
    paddingHorizontal: 18,
    paddingTop: 20,
    gap: 16,
  },
  summaryCard: {
    backgroundColor: NezaPalette.card,
    borderRadius: 28,
    padding: 18,
    shadowColor: '#63102A',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  sectionEyebrow: {
    color: NezaPalette.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  summaryText: {
    marginTop: 12,
    color: '#53474C',
    fontSize: 16,
    lineHeight: 28,
  },
  infoCard: {
    backgroundColor: '#FFF8EA',
    borderRadius: 24,
    padding: 18,
  },
  infoText: {
    marginTop: 10,
    color: NezaPalette.text,
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 24,
  },
  galleryCard: {
    backgroundColor: NezaPalette.card,
    borderRadius: 28,
    padding: 18,
    shadowColor: '#63102A',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  galleryTitle: {
    color: NezaPalette.text,
    fontSize: 22,
    fontWeight: '900',
    lineHeight: 28,
  },
  galleryList: {
    marginTop: 16,
    gap: 12,
  },
  galleryHero: {
    width: '100%',
    height: 240,
    borderRadius: 24,
    backgroundColor: '#E4D5DA',
  },
  galleryImage: {
    width: '100%',
    height: 160,
    borderRadius: 22,
    backgroundColor: '#E4D5DA',
  },
  emptyText: {
    marginTop: 12,
    color: '#7E6A71',
    fontSize: 15,
    lineHeight: 22,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  modalCard: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalClose: {
    alignSelf: 'flex-end',
    marginBottom: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseText: {
    color: NezaPalette.white,
    fontSize: 28,
    lineHeight: 28,
  },
  modalImage: {
    width: '100%',
    height: 520,
  },
});
