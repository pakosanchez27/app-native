import { StyleSheet, View } from 'react-native';

import { NezaPalette } from '@/constants/theme';
import { ThemedText } from '@/components/themed-text';

type SectionHeadingProps = {
  eyebrow?: string;
  title: string;
  description?: string;
};

export function SectionHeading({ eyebrow, title, description }: SectionHeadingProps) {
  return (
    <View style={styles.container}>
      {eyebrow ? <ThemedText style={styles.eyebrow}>{eyebrow}</ThemedText> : null}
      <ThemedText style={styles.title}>{title}</ThemedText>
      {description ? <ThemedText style={styles.description}>{description}</ThemedText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  eyebrow: {
    color: NezaPalette.gold,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  title: {
    color: NezaPalette.text,
    fontSize: 28,
    fontWeight: '800',
    lineHeight: 32,
  },
  description: {
    color: NezaPalette.mutedText,
    fontSize: 15,
    lineHeight: 22,
  },
});
