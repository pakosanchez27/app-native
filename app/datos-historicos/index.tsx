import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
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
import { getErrorMessage, getHistoricalFacts, HistoricalFact } from '@/services/explora-neza-api';

function HistoricalListCard({ fact }: { fact: HistoricalFact }) {
  return (
    <Pressable onPress={() => router.push(`/datos-historicos/${fact.id}`)} style={styles.card}>
      <Image
        source={
          fact.image ? { uri: fact.image } : require('@/assets/img/portada-historia.png')
        }
        style={styles.cardImage}
      />
      <View style={styles.cardBody}>
        <ThemedText style={styles.cardCategory}>{fact.category}</ThemedText>
        <ThemedText numberOfLines={3} style={styles.cardTitle}>
          {fact.title}
        </ThemedText>
      </View>
    </Pressable>
  );
}

export default function HistoricalFactsIndexScreen() {
  const [facts, setFacts] = useState<HistoricalFact[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadFacts = async () => {
      setIsLoading(true);

      try {
        const data = await getHistoricalFacts();

        if (!isMounted) {
          return;
        }

        setFacts(data.filter((item) => item.status === 1));
        setLoadError('');
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setFacts([]);
        setLoadError(getErrorMessage(error));
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadFacts();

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

            <View style={styles.heroContent}>
              <View style={styles.heroTop}>
                <Pressable onPress={() => router.back()} style={styles.backButton}>
                  <MaterialIcons color={NezaPalette.white} name="arrow-back" size={18} />
                  <ThemedText style={styles.backButtonText}>Regresar</ThemedText>
                </Pressable>
              </View>

              <View style={styles.heroBottom}>
                <ThemedText style={styles.heroEyebrow}>Archivo urbano</ThemedText>
                <ThemedText style={styles.heroTitle}>Datos Historicos</ThemedText>
                <ThemedText style={styles.heroCopy}>
                  Explora los registros que cuentan como Neza fue tomando forma desde su memoria
                  barrial, sus transformaciones urbanas y los momentos que dejaron huella en la
                  ciudad.
                </ThemedText>
              </View>
            </View>
          </View>

          <View style={styles.infoCard}>
            <ThemedText style={styles.infoEyebrow}>Coleccion documental</ThemedText>
            <ThemedText style={styles.infoTitle}>Todos los registros historicos publicados</ThemedText>
            <ThemedText style={styles.infoCopy}>
              Cada ficha concentra una parte de la identidad de Nezahualcoyotl: procesos urbanos,
              testimonios, archivos visuales y hechos que siguen dialogando con el presente.
            </ThemedText>
          </View>

          <View style={styles.sectionHeader}>
            <View>
              <ThemedText style={styles.listEyebrow}>Listado</ThemedText>
              <ThemedText style={styles.listTitle}>Memoria historica de Neza</ThemedText>
            </View>
          </View>

          {isLoading ? (
            <View style={styles.loadingBlock}>
              <ActivityIndicator color={NezaPalette.primary} size="small" />
            </View>
          ) : facts.length ? (
            <View style={styles.grid}>
              {facts.map((fact) => (
                <HistoricalListCard key={fact.id} fact={fact} />
              ))}
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <ThemedText style={styles.emptyTitle}>
                {loadError || 'No hay datos historicos publicados por el momento.'}
              </ThemedText>
              <ThemedText style={styles.emptyCopy}>
                Cuando existan nuevos registros apareceran aqui para su consulta.
              </ThemedText>
            </View>
          )}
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
  hero: {
    minHeight: 280,
    marginHorizontal: -16,
    marginTop: -8,
    overflow: 'hidden',
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    backgroundColor: '#160D11',
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(8, 4, 6, 0.62)',
  },
  heroContent: {
    minHeight: 280,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 32,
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
  heroBottom: {
    maxWidth: 720,
  },
  heroEyebrow: {
    color: '#FFD175',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.4,
  },
  heroTitle: {
    marginTop: 12,
    color: NezaPalette.white,
    fontSize: 38,
    lineHeight: 40,
    fontWeight: '900',
  },
  heroCopy: {
    marginTop: 14,
    color: 'rgba(255,255,255,0.84)',
    fontSize: 15,
    lineHeight: 26,
  },
  infoCard: {
    marginTop: 24,
    marginHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(97, 18, 50, 0.1)',
    borderRadius: 28,
    backgroundColor: NezaPalette.card,
    paddingHorizontal: 24,
    paddingVertical: 24,
    shadowColor: '#63102A',
    shadowOpacity: 0.08,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  infoEyebrow: {
    color: '#8D6B10',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  infoTitle: {
    marginTop: 12,
    color: NezaPalette.text,
    fontSize: 28,
    lineHeight: 32,
    fontWeight: '800',
  },
  infoCopy: {
    marginTop: 12,
    color: '#5F5257',
    fontSize: 15,
    lineHeight: 26,
  },
  sectionHeader: {
    marginTop: 28,
    paddingHorizontal: 16,
  },
  listEyebrow: {
    color: '#8D6B10',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  listTitle: {
    marginTop: 8,
    color: NezaPalette.text,
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '800',
  },
  loadingBlock: {
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    marginTop: 18,
    paddingHorizontal: 16,
    gap: 16,
  },
  card: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F1E6EA',
    borderRadius: 28,
    backgroundColor: NezaPalette.card,
    shadowColor: '#63102A',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  cardImage: {
    width: '100%',
    height: 210,
    backgroundColor: '#E4D5DA',
  },
  cardBody: {
    paddingHorizontal: 18,
    paddingVertical: 18,
    gap: 8,
  },
  cardCategory: {
    color: '#8A6472',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
  cardTitle: {
    color: NezaPalette.text,
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '600',
  },
  emptyCard: {
    marginTop: 18,
    marginHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(97, 18, 50, 0.18)',
    borderRadius: 28,
    borderStyle: 'dashed',
    backgroundColor: NezaPalette.card,
    paddingHorizontal: 24,
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyTitle: {
    color: NezaPalette.text,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyCopy: {
    marginTop: 8,
    color: '#6E6166',
    fontSize: 14,
    lineHeight: 24,
    textAlign: 'center',
  },
});
