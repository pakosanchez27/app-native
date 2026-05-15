import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { Image, ImageBackground, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { NezaPalette } from '@/constants/theme';
import { buildGoogleMapsDirectionsUrl, mapPlaces } from '@/services/explora-neza-map';

export default function MapPlaceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const place = mapPlaces.find((item) => item.id === String(id));

  if (!place) {
    return (
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.emptyWrap}>
          <ThemedText style={styles.emptyTitle}>Lugar no encontrado</ThemedText>
          <Pressable onPress={() => router.back()} style={styles.backPrimary}>
            <ThemedText style={styles.backPrimaryText}>Regresar</ThemedText>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const directionsUrl = buildGoogleMapsDirectionsUrl(place.position);

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <ImageBackground
        source={require('@/assets/img/fondos/fondo.png')}
        resizeMode="cover"
        style={styles.background}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            <Image
              source={place.image ? { uri: place.image } : require('@/assets/img/iconos/tianguis.png')}
              style={styles.heroImage}
            />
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

              <View style={styles.heroBottom}>
                <ThemedText style={styles.heroTitle}>{place.name}</ThemedText>
              </View>
            </View>
          </View>

          <View style={styles.infoCard}>
            <ThemedText style={styles.infoTitle}>Direccion</ThemedText>
            <ThemedText style={styles.infoText}>{place.address || 'Sin direccion disponible.'}</ThemedText>
          </View>

          <View style={styles.infoCard}>
            <ThemedText style={styles.infoTitle}>Descripcion</ThemedText>
            <ThemedText style={styles.infoText}>{place.description}</ThemedText>
          </View>

          {place.phone ? (
            <View style={styles.infoCard}>
              <ThemedText style={styles.infoTitle}>Telefono</ThemedText>
              <ThemedText style={styles.infoText}>{place.phone}</ThemedText>
            </View>
          ) : null}

          {place.website ? (
            <View style={styles.infoCard}>
              <ThemedText style={styles.infoTitle}>Sitio web</ThemedText>
              <Pressable onPress={() => Linking.openURL(place.website)}>
                <ThemedText style={styles.linkText}>{place.website}</ThemedText>
              </Pressable>
            </View>
          ) : null}

          {place.email ? (
            <View style={styles.infoCard}>
              <ThemedText style={styles.infoTitle}>Correo</ThemedText>
              <ThemedText style={styles.infoText}>{place.email}</ThemedText>
            </View>
          ) : null}

          <Pressable onPress={() => Linking.openURL(directionsUrl)} style={styles.primaryButton}>
            <ThemedText style={styles.primaryButtonText}>Como llegar</ThemedText>
          </Pressable>
        </ScrollView>
      </ImageBackground>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: NezaPalette.surfaceSoft },
  background: { flex: 1 },
  scrollContent: { paddingBottom: 120 },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  emptyTitle: { color: NezaPalette.primary, fontSize: 28, fontWeight: '800' },
  backPrimary: {
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  backPrimaryText: { color: NezaPalette.white, fontSize: 14, fontWeight: '800' },
  hero: {
    marginHorizontal: -16,
    marginTop: -8,
    height: 300,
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
  heroShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(20,10,14,0.3)' },
  heroContent: { flex: 1, justifyContent: 'space-between', padding: 20 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  categoryChip: {
    borderRadius: 999,
    backgroundColor: '#FFD175',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  categoryChipText: {
    color: '#7B5200',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  backCircle: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBottom: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: 'rgba(255,248,242,0.92)',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  heroTitle: { color: NezaPalette.primary, fontSize: 28, lineHeight: 32, fontWeight: '900' },
  infoCard: {
    marginTop: 16,
    marginHorizontal: 16,
    borderRadius: 24,
    backgroundColor: NezaPalette.card,
    padding: 18,
  },
  infoTitle: {
    color: '#9B8890',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.6,
  },
  infoText: { marginTop: 10, color: '#2C1C23', fontSize: 15, lineHeight: 24 },
  linkText: {
    marginTop: 10,
    color: NezaPalette.primary,
    fontSize: 15,
    lineHeight: 24,
    textDecorationLine: 'underline',
  },
  primaryButton: {
    marginTop: 18,
    marginHorizontal: 16,
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingVertical: 15,
    alignItems: 'center',
  },
  primaryButtonText: { color: NezaPalette.white, fontSize: 15, fontWeight: '800' },
});
