import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Tabs, usePathname, useRouter } from 'expo-router';
import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { NezaPalette } from '@/constants/theme';

type MenuItem = {
  key: string;
  label: string;
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  target: string;
  routeName: string;
  featured?: boolean;
};

const menuItems: MenuItem[] = [
  {
    key: 'mapa',
    label: 'Mapa',
    icon: 'map',
    target: '/mapa',
    routeName: 'mapa',
  },
  {
    key: 'pasaporte',
    label: 'Pasaporte',
    icon: 'badge',
    target: '/pasaporte-tab',
    routeName: 'pasaporte-tab',
  },
  {
    key: 'inicio',
    label: 'Inicio',
    icon: 'home',
    target: '/',
    routeName: 'index',
    featured: true,
  },
  {
    key: 'cupones',
    label: 'Cupones',
    icon: 'confirmation-number',
    target: '/cuponera',
    routeName: 'cupones-tab',
  },
  {
    key: 'eventos',
    label: 'Eventos',
    icon: 'theater-comedy',
    target: '/eventos',
    routeName: 'eventos',
  },
];

const commerceMenuItems: MenuItem[] = [
  {
    key: 'inicio-comercio',
    label: 'Inicio',
    icon: 'dashboard',
    target: '/perfil',
    routeName: 'perfil',
    featured: true,
  },
  {
    key: 'sellar-comercio',
    label: 'Sellar',
    icon: 'badge',
    target: '/comercio/sellar-pasaporte',
    routeName: 'comercio/sellar-pasaporte',
  },
  {
    key: 'escanear-comercio',
    label: 'Escanear',
    icon: 'qr-code-scanner',
    target: '/comercio/escanear-cupon',
    routeName: 'comercio/escanear-cupon',
  },
  {
    key: 'horarios-comercio',
    label: 'Horarios',
    icon: 'event-note',
    target: '/comercio/horarios',
    routeName: 'comercio/horarios',
  },
  {
    key: 'negocio-comercio',
    label: 'Negocio',
    icon: 'storefront',
    target: '/comercio/negocio',
    routeName: 'comercio/negocio',
  },
];

function CustomTabBar({ state, navigation }: BottomTabBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const activeRouteName = state.routes[state.index]?.name;
  const isCommerceContext = pathname.startsWith('/comercio');
  const activeItems = isCommerceContext ? commerceMenuItems : menuItems;

  return (
    <View style={styles.barShell}>
      <View style={styles.grip} />
      <View style={styles.barGrid}>
        {activeItems.map((item) => {
          const isActive = isCommerceContext
            ? pathname === item.target
            : activeRouteName === item.routeName;

          const handlePress = () => {
            const canNavigateWithinTabs =
              !isCommerceContext &&
              (
                item.routeName === 'mapa' ||
                item.routeName === 'pasaporte-tab' ||
                item.routeName === 'index' ||
                item.routeName === 'eventos'
              );

            if (canNavigateWithinTabs) {
              const routeIndex = state.routes.findIndex((route) => route.name === item.routeName);

              if (routeIndex >= 0) {
                navigation.navigate(state.routes[routeIndex].name);
                return;
              }
            }

            router.push(item.target as never);
          };

          return (
            <Pressable key={item.key} onPress={handlePress} style={styles.tabItem}>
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
                  size={item.featured ? 26 : 24}
                />
              </View>

              <ThemedText style={[styles.tabLabel, item.featured ? styles.featuredTabLabel : null, isActive ? styles.tabLabelActive : null]}>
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

export default function TabLayout() {
  return (
    <Tabs
      initialRouteName="index"
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}>
      <Tabs.Screen name="mapa" />
      <Tabs.Screen name="pasaporte-tab" />
      <Tabs.Screen name="index" />
      <Tabs.Screen name="cupones-tab" />
      <Tabs.Screen name="eventos" />
      <Tabs.Screen
        name="perfil"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="tianguis-hoy"
        options={{
          href: null,
        }}
      />
    </Tabs>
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
    paddingBottom: Platform.select({ ios: 22, default: 10 }),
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
