import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { NezaPalette } from '@/constants/theme';

const commerceMenuItems = [
  { key: 'inicio', label: 'Inicio', icon: 'dashboard', route: '/comercio', featured: true },
  { key: 'sellar', label: 'Sellar', icon: 'badge', route: '/comercio/sellar-pasaporte' },
  { key: 'escanear', label: 'Escanear', icon: 'qr-code-scanner', route: '/comercio/escanear-cupon' },
  { key: 'horarios', label: 'Horarios', icon: 'event-note', route: '/comercio/horarios' },
  { key: 'negocio', label: 'Negocio', icon: 'storefront', route: '/comercio/negocio' },
] as const;

export function CommerceBottomBar({ activeRoute }: { activeRoute: string }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.barShell, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View style={styles.grip} />
      <View style={styles.barGrid}>
        {commerceMenuItems.map((item) => {
          const isActive = activeRoute === item.route;

          return (
            <Pressable
              key={item.key}
              onPress={() => {
                if (!isActive) {
                  router.push(item.route as never);
                }
              }}
              style={styles.tabItem}>
              <View
                style={[
                  item.featured ? styles.featuredIconWrap : styles.iconWrap,
                  isActive && item.featured ? styles.featuredIconWrapActive : null,
                  isActive && !item.featured ? styles.iconWrapActive : null,
                ]}>
                <MaterialIcons
                  color={
                    item.featured && isActive
                      ? '#3F2813'
                      : isActive
                        ? NezaPalette.white
                        : '#7D6D70'
                  }
                  name={item.icon}
                  size={item.featured ? 24 : 22}
                />
              </View>

              <ThemedText
                style={[
                  styles.tabLabel,
                  item.featured ? styles.featuredTabLabel : null,
                  isActive ? styles.tabLabelActive : null,
                ]}>
                {item.label}
              </ThemedText>
              <View style={isActive ? styles.activePill : styles.inactivePill} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  barShell: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderWidth: 1,
    borderColor: '#EADFCD',
    backgroundColor: 'rgba(255,255,255,0.98)',
    paddingTop: 8,
    paddingHorizontal: 10,
    shadowColor: '#23171C',
    shadowOpacity: 0.14,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: -8 },
    elevation: 12,
  },
  grip: {
    alignSelf: 'center',
    width: 56,
    height: 6,
    borderRadius: 999,
    backgroundColor: '#DCC8B5',
    marginBottom: 10,
  },
  barGrid: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 4,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    minHeight: 62,
    paddingTop: 2,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.68)',
    shadowColor: '#63102A',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  iconWrapActive: {
    backgroundColor: NezaPalette.primary,
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  featuredIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.82)',
  },
  featuredIconWrapActive: {
    backgroundColor: '#F2CF91',
    shadowColor: '#F2CF91',
    shadowOpacity: 0.42,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
  tabLabel: {
    marginTop: 6,
    color: '#7F7072',
    fontSize: 10.5,
    lineHeight: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  featuredTabLabel: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  tabLabelActive: {
    color: '#2D1A21',
  },
  activePill: {
    marginTop: 6,
    width: 20,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#8D6B10',
  },
  inactivePill: {
    marginTop: 6,
    width: 20,
    height: 4,
    borderRadius: 999,
    backgroundColor: 'transparent',
  },
});
