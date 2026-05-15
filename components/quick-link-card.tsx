import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, View } from 'react-native';

import { NezaPalette } from '@/constants/theme';
import { ThemedText } from '@/components/themed-text';

type QuickLinkCardProps = {
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  onPress: () => void;
};

export function QuickLinkCard({ label, icon, onPress }: QuickLinkCardProps) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.iconWrap}>
        <MaterialIcons color={NezaPalette.primary} name={icon} size={28} />
      </View>
      <ThemedText style={styles.label}>{label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '48%',
    backgroundColor: NezaPalette.card,
    borderRadius: 24,
    paddingHorizontal: 14,
    paddingVertical: 18,
    gap: 14,
    shadowColor: '#63102A',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  iconWrap: {
    width: 58,
    height: 58,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8F1F4',
  },
  label: {
    color: NezaPalette.text,
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 18,
  },
});
