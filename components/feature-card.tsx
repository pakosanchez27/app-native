import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, View } from 'react-native';

import { NezaPalette } from '@/constants/theme';
import { ThemedText } from '@/components/themed-text';

type FeatureCardProps = {
  title: string;
  subtitle: string;
  meta?: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  onPress?: () => void;
};

export function FeatureCard({ title, subtitle, meta, icon, onPress }: FeatureCardProps) {
  const content = (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.badge}>
          <MaterialIcons color={NezaPalette.white} name={icon} size={18} />
        </View>
        {meta ? <ThemedText style={styles.meta}>{meta}</ThemedText> : null}
      </View>
      <ThemedText style={styles.title}>{title}</ThemedText>
      <ThemedText style={styles.subtitle}>{subtitle}</ThemedText>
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
    backgroundColor: NezaPalette.card,
    borderRadius: 26,
    padding: 18,
    gap: 10,
    borderWidth: 1,
    borderColor: '#F3E5EA',
  },
  pressed: {
    opacity: 0.9,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: NezaPalette.secondary,
  },
  meta: {
    color: NezaPalette.gold,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  title: {
    color: NezaPalette.text,
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 22,
  },
  subtitle: {
    color: NezaPalette.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
});
