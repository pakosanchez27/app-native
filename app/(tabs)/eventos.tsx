import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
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
  EventCategory,
  EventSummary,
  getErrorMessage,
  getEventCategories,
  getEventSummaries,
} from '@/services/explora-neza-api';

function formatEventSchedule(event: EventSummary) {
  return `${event.date} • ${event.time}`;
}

function EventCard({ event }: { event: EventSummary }) {
  return (
    <Pressable onPress={() => router.push(`/eventos/${event.id}`)} style={styles.eventCard}>
      <View style={styles.eventImageWrap}>
        <Image
          source={
            event.image ? { uri: event.image } : require('@/assets/img/eventos/evento1.jpg')
          }
          style={styles.eventImage}
        />
        <View style={styles.eventImageShade} />
        <View style={styles.eventBadge}>
          <ThemedText style={styles.eventBadgeText}>{formatEventSchedule(event)}</ThemedText>
        </View>
      </View>

      <View style={styles.eventBody}>
        <ThemedText style={styles.eventTitle}>{event.title}</ThemedText>

        <View style={styles.locationRow}>
          <ThemedText style={styles.locationPin}>•</ThemedText>
          <ThemedText style={styles.locationText}>
            {event.location || 'Ubicacion por confirmar'}
          </ThemedText>
        </View>

        <ThemedText style={styles.categoryText}>{event.category}</ThemedText>

        <View style={styles.moreInfoButton}>
          <ThemedText style={styles.moreInfoText}>Mas info</ThemedText>
        </View>
      </View>
    </Pressable>
  );
}

export default function EventsScreen() {
  const [categories, setCategories] = useState<EventCategory[]>([]);
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      setIsLoading(true);

      try {
        const [categoriesData, eventsData] = await Promise.all([
          getEventCategories(),
          getEventSummaries(),
        ]);

        if (!isMounted) {
          return;
        }

        setCategories(categoriesData);
        setEvents(eventsData.filter((item) => item.status === 1));
        setLoadError('');
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setCategories([]);
        setEvents([]);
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

  const featuredEvent = useMemo(
    () => events.find((event) => event.isFeatured) ?? events[0] ?? null,
    [events]
  );

  const categoriesWithAll = useMemo(
    () => [{ id: 'all', name: 'Todos' }, ...categories],
    [categories]
  );

  const filteredEvents = useMemo(() => {
    const activeEvents = events.filter((event) => !event.isFeatured);

    if (selectedCategory === 'all') {
      return activeEvents;
    }

    return activeEvents.filter(
      (event) => String(event.categoryId ?? '') === String(selectedCategory)
    );
  }, [events, selectedCategory]);

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <ImageBackground
        source={require('@/assets/img/fondos/fondo.png')}
        resizeMode="cover"
        style={styles.background}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.section}>
            {featuredEvent ? (
              <Pressable onPress={() => router.push(`/eventos/${featuredEvent.id}`)} style={styles.featuredHero}>
                <Image
                  source={
                    featuredEvent.image
                      ? { uri: featuredEvent.image }
                      : require('@/assets/img/eventos/evento2.jpg')
                  }
                  style={styles.featuredImage}
                />
                <View style={styles.featuredShade} />
                <View style={styles.featuredContent}>
                  <View style={styles.featuredPill}>
                    <ThemedText style={styles.featuredPillText}>
                      {featuredEvent.isFeatured ? 'Destacado' : 'Evento'}
                    </ThemedText>
                  </View>
                  <View style={styles.featuredCopy}>
                    <ThemedText style={styles.featuredCategory}>{featuredEvent.category}</ThemedText>
                    <ThemedText style={styles.featuredTitle}>{featuredEvent.title}</ThemedText>
                    <ThemedText style={styles.featuredMeta}>
                      {formatEventSchedule(featuredEvent)}
                    </ThemedText>
                  </View>
                </View>
              </Pressable>
            ) : isLoading ? (
              <View style={styles.heroLoading}>
                <ActivityIndicator color={NezaPalette.white} size="small" />
              </View>
            ) : null}

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoriesRow}>
              {categoriesWithAll.map((category) => {
                const isActive = String(selectedCategory) === String(category.id);

                return (
                  <Pressable
                    key={category.id}
                    onPress={() => setSelectedCategory(String(category.id))}
                    style={isActive ? styles.categoryChipActive : styles.categoryChip}>
                    <ThemedText style={isActive ? styles.categoryChipTextActive : styles.categoryChipText}>
                      {category.name}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <View style={styles.listSection}>
            <ThemedText style={styles.listTitle}>Proximos Eventos</ThemedText>

            {isLoading ? (
              <View style={styles.loadingBlock}>
                <ActivityIndicator color={NezaPalette.primary} size="small" />
              </View>
            ) : filteredEvents.length ? (
              <View style={styles.eventsGrid}>
                {filteredEvents.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </View>
            ) : (
              <View style={styles.emptyCard}>
                <ThemedText style={styles.emptyText}>
                  {loadError || 'No hay eventos activos para esta categoria en este momento.'}
                </ThemedText>
              </View>
            )}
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
  section: {
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 16,
  },
  featuredHero: {
    height: 280,
    overflow: 'hidden',
    borderRadius: 30,
    backgroundColor: '#1C0D18',
  },
  featuredImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  featuredShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(20, 9, 15, 0.34)',
  },
  featuredContent: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 20,
  },
  featuredPill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    backgroundColor: '#FFD175',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  featuredPillText: {
    color: '#7B5200',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  featuredCopy: {
    gap: 8,
  },
  featuredCategory: {
    color: 'rgba(255,255,255,0.84)',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  featuredTitle: {
    color: NezaPalette.white,
    fontSize: 34,
    lineHeight: 36,
    fontWeight: '900',
    maxWidth: 280,
  },
  featuredMeta: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 14,
    lineHeight: 22,
  },
  heroLoading: {
    height: 280,
    borderRadius: 30,
    backgroundColor: NezaPalette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoriesRow: {
    gap: 10,
    paddingBottom: 4,
  },
  categoryChip: {
    borderRadius: 999,
    backgroundColor: NezaPalette.card,
    paddingHorizontal: 18,
    paddingVertical: 12,
    shadowColor: '#63102A',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  categoryChipActive: {
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
    shadowColor: '#63102A',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  categoryChipText: {
    color: '#6D5F65',
    fontSize: 15,
    fontWeight: '600',
  },
  categoryChipTextActive: {
    color: NezaPalette.white,
    fontSize: 15,
    fontWeight: '700',
  },
  listSection: {
    marginTop: 12,
    paddingHorizontal: 16,
  },
  listTitle: {
    color: NezaPalette.primary,
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '800',
  },
  loadingBlock: {
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventsGrid: {
    marginTop: 16,
    gap: 16,
  },
  eventCard: {
    overflow: 'hidden',
    borderRadius: 34,
    backgroundColor: NezaPalette.card,
    shadowColor: '#63102A',
    shadowOpacity: 0.1,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  eventImageWrap: {
    position: 'relative',
  },
  eventImage: {
    width: '100%',
    height: 240,
    resizeMode: 'cover',
  },
  eventImageShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(97,18,50,0.12)',
  },
  eventBadge: {
    position: 'absolute',
    left: 16,
    top: 16,
    borderRadius: 999,
    backgroundColor: '#FFD175',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  eventBadgeText: {
    color: '#7B5200',
    fontSize: 11,
    fontWeight: '800',
  },
  eventBody: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 22,
    gap: 12,
  },
  eventTitle: {
    color: '#2B2125',
    fontSize: 22,
    lineHeight: 26,
    fontWeight: '800',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  locationPin: {
    color: '#8D6B10',
    fontSize: 14,
    lineHeight: 18,
    marginTop: 1,
  },
  locationText: {
    flex: 1,
    color: '#7F6D73',
    fontSize: 14,
    lineHeight: 22,
  },
  categoryText: {
    color: NezaPalette.primary,
    fontSize: 16,
    fontWeight: '800',
  },
  moreInfoButton: {
    alignSelf: 'flex-end',
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  moreInfoText: {
    color: NezaPalette.white,
    fontSize: 14,
    fontWeight: '800',
  },
  emptyCard: {
    marginTop: 16,
    borderRadius: 28,
    backgroundColor: NezaPalette.card,
    paddingHorizontal: 24,
    paddingVertical: 28,
    alignItems: 'center',
    shadowColor: '#63102A',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  emptyText: {
    color: '#6D5F65',
    fontSize: 15,
    lineHeight: 24,
    textAlign: 'center',
  },
});
