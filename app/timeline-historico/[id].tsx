import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ImageBackground,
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
  getHistoricalTimelineById,
  HistoricalTimeline,
} from '@/services/explora-neza-api';

export default function HistoricalTimelineDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [timeline, setTimeline] = useState<HistoricalTimeline | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadTimeline = async () => {
      if (!id) {
        setTimeline(null);
        setLoadError('No fue posible cargar esta comparativa.');
        setIsLoading(false);
        return;
      }

      setIsLoading(true);

      try {
        const data = await getHistoricalTimelineById(id);

        if (!isMounted) {
          return;
        }

        setTimeline(data);
        setLoadError('');
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setTimeline(null);
        setLoadError(getErrorMessage(error));
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadTimeline();

    return () => {
      isMounted = false;
    };
  }, [id]);

  if (isLoading) {
    return (
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.centerCard}>
          <ActivityIndicator color={NezaPalette.primary} size="small" />
          <ThemedText style={styles.centerText}>Cargando comparativa...</ThemedText>
        </View>
      </SafeAreaView>
    );
  }

  if (!timeline) {
    return (
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.centerCard}>
          <ThemedText style={styles.centerText}>
            {loadError || 'No fue posible cargar esta comparativa.'}
          </ThemedText>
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
          <View style={styles.heroCard}>
            <View style={styles.heroTop}>
              <Pressable onPress={() => router.back()} style={styles.backButton}>
                <MaterialIcons color={NezaPalette.white} name="arrow-back" size={18} />
                <ThemedText style={styles.backButtonText}>Regresar</ThemedText>
              </Pressable>
            </View>

            <View style={styles.heroCopy}>
              <ThemedText style={styles.heroEyebrow}>Antes y despues</ThemedText>
              <ThemedText style={styles.heroTitle}>{timeline.title}</ThemedText>
              {timeline.description ? (
                <ThemedText style={styles.heroDescription}>{timeline.description}</ThemedText>
              ) : null}
            </View>
          </View>

          <View style={styles.comparisonGrid}>
            <View style={styles.imageCard}>
              <View style={styles.imageWrap}>
                <Image
                  source={
                    timeline.beforeImage
                      ? { uri: timeline.beforeImage }
                      : require('@/assets/img/portada-historia.png')
                  }
                  style={[styles.comparisonImage, styles.beforeImage]}
                />
                <View style={[styles.imageChip, styles.beforeChip]}>
                  <ThemedText style={styles.imageChipText}>Ayer</ThemedText>
                </View>
              </View>
            </View>

            <View style={styles.imageCard}>
              <View style={styles.imageWrap}>
                <Image
                  source={
                    timeline.afterImage
                      ? { uri: timeline.afterImage }
                      : require('@/assets/img/portada-historia.png')
                  }
                  style={styles.comparisonImage}
                />
                <View style={[styles.imageChip, styles.afterChip]}>
                  <ThemedText style={styles.imageChipText}>Hoy</ThemedText>
                </View>
              </View>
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
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 120,
    gap: 20,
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
  heroCard: {
    borderRadius: 30,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
    shadowColor: '#63102A',
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 5,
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
  heroCopy: {
    marginTop: 28,
  },
  heroEyebrow: {
    color: '#FFD175',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  heroTitle: {
    marginTop: 12,
    color: NezaPalette.white,
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '900',
  },
  heroDescription: {
    marginTop: 14,
    color: 'rgba(255,255,255,0.84)',
    fontSize: 15,
    lineHeight: 26,
  },
  comparisonGrid: {
    gap: 16,
  },
  imageCard: {
    overflow: 'hidden',
    borderRadius: 28,
    backgroundColor: NezaPalette.card,
    shadowColor: '#63102A',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  imageWrap: {
    position: 'relative',
  },
  comparisonImage: {
    width: '100%',
    height: 280,
    resizeMode: 'cover',
    backgroundColor: '#E4D5DA',
  },
  beforeImage: {
    opacity: 0.96,
  },
  imageChip: {
    position: 'absolute',
    left: 16,
    top: 16,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  beforeChip: {
    backgroundColor: NezaPalette.primary,
  },
  afterChip: {
    backgroundColor: '#A87C14',
  },
  imageChipText: {
    color: NezaPalette.white,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
});
