import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppShell } from '@/components/app-shell';
import { SectionHeading } from '@/components/section-heading';
import { NezaPalette } from '@/constants/theme';
import { ThemedText } from '@/components/themed-text';

type PlaceholderScreenProps = {
  eyebrow: string;
  title: string;
  description: string;
  bullets: string[];
  icon: keyof typeof MaterialIcons.glyphMap;
  ctaLabel?: string;
  onPressCta?: () => void;
};

export function PlaceholderScreen({
  eyebrow,
  title,
  description,
  bullets,
  icon,
  ctaLabel,
  onPressCta,
}: PlaceholderScreenProps) {
  return (
    <AppShell>
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <MaterialIcons color={NezaPalette.white} name={icon} size={34} />
        </View>
        <SectionHeading eyebrow={eyebrow} title={title} description={description} />
      </View>

      <View style={styles.card}>
        <ThemedText style={styles.cardTitle}>Lo que sigue en esta migracion</ThemedText>
        {bullets.map((bullet) => (
          <View key={bullet} style={styles.bulletRow}>
            <View style={styles.dot} />
            <ThemedText style={styles.bulletText}>{bullet}</ThemedText>
          </View>
        ))}
      </View>

      {ctaLabel && onPressCta ? (
        <Pressable onPress={onPressCta} style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}>
          <ThemedText style={styles.ctaText}>{ctaLabel}</ThemedText>
        </Pressable>
      ) : null}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  hero: {
    marginTop: 12,
    gap: 16,
  },
  heroIcon: {
    width: 74,
    height: 74,
    borderRadius: 24,
    backgroundColor: NezaPalette.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    marginTop: 26,
    backgroundColor: NezaPalette.card,
    borderRadius: 28,
    padding: 20,
    gap: 14,
    borderWidth: 1,
    borderColor: NezaPalette.border,
  },
  cardTitle: {
    color: NezaPalette.text,
    fontSize: 18,
    fontWeight: '800',
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: NezaPalette.gold,
    marginTop: 8,
  },
  bulletText: {
    flex: 1,
    color: NezaPalette.mutedText,
    fontSize: 15,
    lineHeight: 22,
  },
  cta: {
    marginTop: 24,
    backgroundColor: NezaPalette.primary,
    borderRadius: 999,
    alignItems: 'center',
    paddingVertical: 16,
  },
  ctaPressed: {
    opacity: 0.92,
  },
  ctaText: {
    color: NezaPalette.white,
    fontSize: 15,
    fontWeight: '800',
  },
});
