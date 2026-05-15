import { Image, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { TianguisEntry } from '@/constants/tianguis-data';
import { NezaPalette } from '@/constants/theme';

type TianguisCardProps = {
  tianguis: TianguisEntry;
  onPress?: () => void;
};

export function TianguisCard({ tianguis, onPress }: TianguisCardProps) {
  const content = (
    <View style={styles.card}>
      <View style={styles.glowTop} />
      <View style={styles.glowBottom} />

      <View style={styles.header}>
        <ThemedText style={styles.badge}>Tianguis de hoy</ThemedText>
        <View style={styles.iconWrap}>
          <Image source={require('@/assets/img/iconos/tianguis.png')} style={styles.iconImage} />
        </View>
      </View>

      <ThemedText style={styles.location}>{tianguis.location}</ThemedText>
      <ThemedText style={styles.schedule}>{tianguis.schedule}</ThemedText>
    </View>
  );

  if (!onPress) {
    return content;
  }

  return (
    <Pressable onPress={onPress} style={({ pressed }) => pressed && styles.pressed}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 300,
    minHeight: 250,
    backgroundColor: NezaPalette.card,
    borderRadius: 30,
    padding: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F1E7EA',
    shadowColor: '#63102A',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  pressed: {
    opacity: 0.92,
  },
  glowTop: {
    position: 'absolute',
    top: -18,
    right: -18,
    width: 96,
    height: 96,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 209, 117, 0.22)',
  },
  glowBottom: {
    position: 'absolute',
    left: -16,
    bottom: -24,
    width: 88,
    height: 88,
    borderRadius: 999,
    backgroundColor: 'rgba(97, 18, 42, 0.06)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  badge: {
    color: '#8D6B10',
    backgroundColor: '#FFF1CF',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    overflow: 'hidden',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: NezaPalette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#63102A',
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  iconImage: {
    width: 42,
    height: 42,
    resizeMode: 'contain',
  },
  location: {
    marginTop: 28,
    color: NezaPalette.primary,
    fontSize: 18,
    fontWeight: '500',
    lineHeight: 24,
  },
  schedule: {
    marginTop: 18,
    color: '#8F7C82',
    fontSize: 13,
    lineHeight: 18,
  },
});
