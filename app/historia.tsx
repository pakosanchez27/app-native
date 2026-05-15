import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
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
  getHistoricalFacts,
  getHistoricalTimelines,
  HistoricalFact,
  HistoricalTimeline,
} from '@/services/explora-neza-api';

const { width: screenWidth } = Dimensions.get('window');
const timelineCardWidth = screenWidth - 72;

function HistoricalFactCard({
  fact,
  onPress,
}: {
  fact: HistoricalFact;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.factCard}>
      <Image
        source={
          fact.image ? { uri: fact.image } : require('@/assets/img/portada-historia.png')
        }
        style={styles.factImage}
      />
      <View style={styles.factBody}>
        <ThemedText style={styles.factCategory}>{fact.category}</ThemedText>
        <ThemedText numberOfLines={3} style={styles.factTitle}>
          {fact.title}
        </ThemedText>
      </View>
    </Pressable>
  );
}

function TimelineSlider({
  items,
  isLoading,
}: {
  items: HistoricalTimeline[];
  isLoading: boolean;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef<ScrollView | null>(null);

  const onScroll = (event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const nextIndex = Math.round(offsetX / (timelineCardWidth + 12));
    setActiveIndex(Math.max(0, Math.min(nextIndex, items.length - 1)));
  };

  if (isLoading) {
    return (
      <View style={styles.timelineLoading}>
        <ActivityIndicator color={NezaPalette.primary} size="small" />
      </View>
    );
  }

  if (!items.length) {
    return (
      <ThemedText style={styles.emptyText}>
        No hay comparativas historicas disponibles por el momento.
      </ThemedText>
    );
  }

  return (
    <View style={styles.timelineWrap}>
      <ScrollView
        ref={scrollRef}
        horizontal
        decelerationRate="fast"
        onScroll={onScroll}
        pagingEnabled={false}
        scrollEventThrottle={16}
        showsHorizontalScrollIndicator={false}
        snapToAlignment="start"
        snapToInterval={timelineCardWidth + 12}
        contentContainerStyle={styles.timelineRow}>
        {items.map((item) => (
          <View key={item.id} style={styles.timelineCard}>
            <View style={styles.timelineImagesRow}>
              <View style={styles.timelineImageCard}>
                <Image
                  source={
                    item.beforeImage
                      ? { uri: item.beforeImage }
                      : require('@/assets/img/portada-historia.png')
                  }
                  style={[styles.timelineImage, styles.timelineImageMuted]}
                />
                <View style={styles.timelineImageShade} />
                <View style={[styles.timelineChip, styles.timelineChipPrimary]}>
                  <ThemedText style={styles.timelineChipText}>Ayer</ThemedText>
                </View>
              </View>

              <View style={styles.timelineImageCard}>
                <Image
                  source={
                    item.afterImage
                      ? { uri: item.afterImage }
                      : require('@/assets/img/portada-historia.png')
                  }
                  style={styles.timelineImage}
                />
                <View style={styles.timelineImageShade} />
                <View style={[styles.timelineChip, styles.timelineChipGold]}>
                  <ThemedText style={styles.timelineChipText}>Hoy</ThemedText>
                </View>
              </View>
            </View>

            <View style={styles.timelineFooter}>
              <Pressable
                onPress={() => router.push(`/timeline-historico/${item.id}`)}
                style={styles.timelineButton}>
                <ThemedText style={styles.timelineButtonText}>Ver mas</ThemedText>
              </Pressable>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={styles.timelineDots}>
        {items.map((item, index) => (
          <View
            key={item.id}
            style={index === activeIndex ? styles.timelineDotActive : styles.timelineDot}
          />
        ))}
      </View>
    </View>
  );
}

export default function HistoryScreen() {
  const [facts, setFacts] = useState<HistoricalFact[]>([]);
  const [timelines, setTimelines] = useState<HistoricalTimeline[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      setIsLoading(true);

      try {
        const [factsData, timelinesData] = await Promise.all([
          getHistoricalFacts(),
          getHistoricalTimelines(),
        ]);

        if (!isMounted) {
          return;
        }

        setFacts(factsData.filter((item) => item.status === 1).slice(0, 4));
        setTimelines(
          timelinesData
            .filter((item) => item.status === 1 && item.beforeImage && item.afterImage)
            .sort((a, b) => a.order - b.order)
        );
        setLoadError('');
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setFacts([]);
        setTimelines([]);
        setLoadError(getErrorMessage(error));
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <ImageBackground
        source={require('@/assets/img/fondos/fondo.png')}
        resizeMode="cover"
        style={styles.background}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            <Image
              source={require('@/assets/img/portada-historia.png')}
              style={styles.heroImage}
            />
            <View style={styles.heroOverlay} />

            <View style={styles.heroTop}>
              <Pressable onPress={() => router.back()} style={styles.backButton}>
                <MaterialIcons color={NezaPalette.white} name="arrow-back" size={18} />
                <ThemedText style={styles.backButtonText}>Regresar</ThemedText>
              </Pressable>
            </View>

            <View style={styles.heroBottom}>
              <ThemedText style={styles.heroEyebrow}>Raices urbanas</ThemedText>
              <ThemedText style={styles.heroTitle}>Nuestra Identidad</ThemedText>
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <ThemedText style={styles.sectionTitle}>Datos Historicos</ThemedText>
              <Pressable onPress={() => router.push('/datos-historicos')}>
                <ThemedText style={styles.sectionLink}>Ver mas</ThemedText>
              </Pressable>
            </View>

            {isLoading ? (
              <View style={styles.sectionLoading}>
                <ActivityIndicator color={NezaPalette.primary} size="small" />
              </View>
            ) : facts.length ? (
              <ScrollView
                horizontal
                contentContainerStyle={styles.factsRow}
                showsHorizontalScrollIndicator={false}>
                {facts.map((fact) => (
                  <HistoricalFactCard
                    key={fact.id}
                    fact={fact}
                    onPress={() => router.push(`/datos-historicos/${fact.id}`)}
                  />
                ))}
              </ScrollView>
            ) : (
              <ThemedText style={styles.emptyText}>
                {loadError || 'No hay datos historicos publicados por el momento.'}
              </ThemedText>
            )}
          </View>

          <View style={styles.timelineSection}>
            <View style={styles.timelineGlowTop} />
            <View style={styles.timelineGlowBottom} />

            <View style={styles.timelineIntro}>
              <View style={styles.timelineIntroCopy}>
                <View style={styles.memoryBadge}>
                  <ThemedText style={styles.memoryBadgeText}>Memoria visual</ThemedText>
                </View>
                <ThemedText style={styles.timelineHeading}>El paso del tiempo</ThemedText>
                <ThemedText style={styles.timelineLead}>
                  Recorre comparativas de ayer y hoy para descubrir como han cambiado algunos
                  espacios emblematicos de Neza.
                </ThemedText>
              </View>

              <View style={styles.swipePill}>
                <View style={styles.swipeDot} />
                <ThemedText style={styles.swipeText}>Desliza para explorar</ThemedText>
              </View>
            </View>

            <TimelineSlider items={timelines} isLoading={isLoading} />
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
    paddingBottom: 132,
  },
  hero: {
    height: 250,
    marginHorizontal: -16,
    marginTop: -8,
    overflow: 'hidden',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    backgroundColor: '#000',
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.34)',
  },
  heroTop: {
    paddingHorizontal: 24,
    paddingTop: 24,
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
  heroBottom: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 24,
    paddingBottom: 30,
  },
  heroEyebrow: {
    color: '#FFD175',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  heroTitle: {
    marginTop: 8,
    color: NezaPalette.white,
    fontSize: 42,
    lineHeight: 44,
    fontWeight: '900',
  },
  section: {
    marginTop: 28,
    paddingHorizontal: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: NezaPalette.text,
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '800',
  },
  sectionLink: {
    color: NezaPalette.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  sectionLoading: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 120,
  },
  factsRow: {
    gap: 12,
    paddingTop: 16,
    paddingBottom: 4,
    paddingRight: 16,
  },
  factCard: {
    width: 230,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F1E6EA',
    borderRadius: 24,
    backgroundColor: NezaPalette.card,
    shadowColor: '#63102A',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  factImage: {
    width: '100%',
    height: 140,
    backgroundColor: '#E4D5DA',
  },
  factBody: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 8,
  },
  factCategory: {
    color: '#8A6472',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
  factTitle: {
    color: NezaPalette.text,
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '600',
  },
  timelineSection: {
    marginTop: 28,
    marginHorizontal: 16,
    overflow: 'hidden',
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.94)',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 24,
    shadowColor: '#631232',
    shadowOpacity: 0.08,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  timelineGlowTop: {
    position: 'absolute',
    top: -48,
    right: -40,
    width: 144,
    height: 144,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 209, 117, 0.22)',
  },
  timelineGlowBottom: {
    position: 'absolute',
    left: -26,
    bottom: -58,
    width: 128,
    height: 128,
    borderRadius: 999,
    backgroundColor: 'rgba(97, 18, 50, 0.08)',
  },
  timelineIntro: {
    gap: 16,
  },
  timelineIntroCopy: {
    maxWidth: 540,
  },
  memoryBadge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  memoryBadgeText: {
    color: NezaPalette.white,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  timelineHeading: {
    marginTop: 16,
    color: '#240E16',
    fontSize: 32,
    lineHeight: 36,
    fontWeight: '800',
  },
  timelineLead: {
    marginTop: 10,
    color: '#6D5A62',
    fontSize: 15,
    lineHeight: 25,
  },
  swipePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(97, 18, 50, 0.1)',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.85)',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  swipeDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
    backgroundColor: '#A87C14',
  },
  swipeText: {
    color: '#7A626C',
    fontSize: 12,
    fontWeight: '500',
  },
  timelineWrap: {
    marginTop: 22,
  },
  timelineLoading: {
    minHeight: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineRow: {
    gap: 12,
    paddingBottom: 8,
    paddingHorizontal: 2,
  },
  timelineCard: {
    width: timelineCardWidth,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.72)',
    padding: 12,
    shadowColor: '#63102A',
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  timelineImagesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  timelineImageCard: {
    position: 'relative',
    flex: 1,
    height: 178,
    overflow: 'hidden',
    borderRadius: 24,
    backgroundColor: '#000',
  },
  timelineImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  timelineImageMuted: {
    opacity: 0.92,
  },
  timelineImageShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  timelineChip: {
    position: 'absolute',
    top: 12,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  timelineChipPrimary: {
    left: 12,
    backgroundColor: NezaPalette.primary,
  },
  timelineChipGold: {
    right: 12,
    backgroundColor: '#A87C14',
  },
  timelineChipText: {
    color: NezaPalette.white,
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  timelineFooter: {
    marginTop: 14,
    gap: 10,
  },
  timelineButton: {
    width: '100%',
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 18,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineButtonText: {
    color: NezaPalette.white,
    fontSize: 15,
    fontWeight: '700',
  },
  timelineDots: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  timelineDotActive: {
    width: 24,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#A87C14',
  },
  timelineDot: {
    width: 8,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#E5D7DB',
  },
  emptyText: {
    marginTop: 16,
    color: '#7D6870',
    fontSize: 14,
    lineHeight: 22,
  },
});
