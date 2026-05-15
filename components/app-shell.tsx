import { PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NezaPalette } from '@/constants/theme';

type AppShellProps = PropsWithChildren<{
  scroll?: boolean;
  padded?: boolean;
}>;

export function AppShell({ children, scroll = true, padded = true }: AppShellProps) {
  const content = <View style={padded ? styles.content : undefined}>{children}</View>;

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: NezaPalette.surfaceSoft,
  },
  scrollContent: {
    paddingBottom: 140,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
});
