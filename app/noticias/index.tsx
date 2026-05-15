import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { API_BASE_URL } from '@/constants/config';
import { NezaPalette } from '@/constants/theme';
import { getErrorMessage, getNoticias, HomeArticle } from '@/services/explora-neza-api';
import { ThemedText } from '@/components/themed-text';

export default function NewsIndexScreen() {
  const [news, setNews] = useState<HomeArticle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let isMounted = true;

    getNoticias()
      .then((items) => {
        if (!isMounted) {
          return;
        }

        setNews(items.filter((item) => item.status === 1));
        setLoadError('');
      })
      .catch((error) => {
        if (isMounted) {
          setNews([]);
          setLoadError(getErrorMessage(error));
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
  }, []);

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <ThemedText style={styles.backText}>Regresar</ThemedText>
          </Pressable>
          <ThemedText style={styles.title}>Noticias</ThemedText>
          <ThemedText style={styles.subtitle}>
            Lo mas reciente de ExploraNeza conectado desde la API.
          </ThemedText>
        </View>

        {isLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator color={NezaPalette.primary} size="small" />
          </View>
        ) : news.length ? (
          <View style={styles.list}>
            {news.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => router.push(`/noticias/${item.slug}` as never)}
                style={styles.card}>
                <Image
                  source={
                    item.image ? { uri: item.image } : require('@/assets/images/nezago/hero-event.jpg')
                  }
                  style={styles.cardImage}
                />
                <View style={styles.cardBody}>
                  <ThemedText style={styles.cardEyebrow}>{item.eyebrow}</ThemedText>
                  <ThemedText style={styles.cardTitle}>{item.title}</ThemedText>
                  <ThemedText numberOfLines={3} style={styles.cardSummary}>
                    {item.summary}
                  </ThemedText>
                  <ThemedText style={styles.cardDate}>{item.dateLabel}</ThemedText>
                </View>
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={styles.debugCard}>
            <ThemedText style={styles.emptyText}>
              {loadError ? 'No se pudieron cargar las noticias.' : 'No hay noticias disponibles por ahora.'}
            </ThemedText>
            {loadError ? (
              <>
                <ThemedText style={styles.debugText}>API: {API_BASE_URL}</ThemedText>
                <ThemedText style={styles.debugText}>Error: {loadError}</ThemedText>
              </>
            ) : null}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: NezaPalette.surfaceSoft,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 36,
  },
  header: {
    marginBottom: 20,
    gap: 10,
  },
  backButton: {
    alignSelf: 'flex-start',
    backgroundColor: NezaPalette.primary,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  backText: {
    color: NezaPalette.white,
    fontSize: 13,
    fontWeight: '700',
  },
  title: {
    color: NezaPalette.text,
    fontSize: 32,
    fontWeight: '900',
    lineHeight: 36,
  },
  subtitle: {
    color: '#7E6A71',
    fontSize: 15,
    lineHeight: 22,
  },
  loadingWrap: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  list: {
    gap: 16,
  },
  card: {
    backgroundColor: NezaPalette.card,
    borderRadius: 26,
    overflow: 'hidden',
    shadowColor: '#63102A',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  cardImage: {
    width: '100%',
    height: 210,
    backgroundColor: '#E4D5DA',
  },
  cardBody: {
    padding: 16,
    gap: 8,
  },
  cardEyebrow: {
    color: NezaPalette.gold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  cardTitle: {
    color: NezaPalette.text,
    fontSize: 21,
    fontWeight: '900',
    lineHeight: 26,
  },
  cardSummary: {
    color: '#6F5E63',
    fontSize: 15,
    lineHeight: 22,
  },
  cardDate: {
    color: NezaPalette.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  emptyText: {
    color: '#7E6A71',
    fontSize: 15,
    lineHeight: 22,
  },
  debugCard: {
    gap: 8,
    backgroundColor: '#FFF6F7',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F0D3DB',
  },
  debugText: {
    color: '#7A4D5C',
    fontSize: 13,
    lineHeight: 18,
  },
});
