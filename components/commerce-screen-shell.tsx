import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { PropsWithChildren, useCallback, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MobileSidebar } from '@/components/mobile-sidebar';
import { ThemedText } from '@/components/themed-text';
import { commerceSidebarLinks } from '@/constants/mock-data';
import { NezaPalette } from '@/constants/theme';
import { AuthUser } from '@/services/explora-neza-api';

type CommerceScreenShellProps = PropsWithChildren<{
  activeRoute: string;
  user: AuthUser;
  isClosingSession?: boolean;
  onLogout: () => void;
}>;

const enabledRoutes = new Set([
  '/comercio',
  '/comercio/perfil',
  '/comercio/negocio',
  '/comercio/horarios',
  '/comercio/galeria',
  '/comercio/configuracion',
  '/comercio/sellar-pasaporte',
  '/comercio/gestion-cupones',
  '/comercio/escanear-cupon',
]);

export function CommerceScreenShell({
  activeRoute,
  children,
  user,
  isClosingSession = false,
  onLogout,
}: CommerceScreenShellProps) {
  const insets = useSafeAreaInsets();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const commerceInitial = useMemo(
    () => user?.name?.trim?.().charAt(0)?.toUpperCase() || 'C',
    [user]
  );

  const handleNavigate = useCallback((route: string) => {
    setSidebarOpen(false);

    if (!enabledRoutes.has(route)) {
      return;
    }

    if (route === activeRoute) {
      return;
    }

    router.push(route as never);
  }, [activeRoute]);

  const handleLogout = useCallback(() => {
    setProfileMenuOpen(false);
    onLogout();
  }, [onLogout]);

  const handleOpenProfile = useCallback(() => {
    setProfileMenuOpen(false);

    if (activeRoute !== '/comercio/perfil') {
      router.push('/comercio/perfil');
    }
  }, [activeRoute]);

  return (
    <>
      <MobileSidebar
        activeRoute={activeRoute}
        hasUserSession
        items={commerceSidebarLinks}
        onClose={() => setSidebarOpen(false)}
        onNavigate={handleNavigate}
        open={sidebarOpen}
        subtitle="Panel comercio"
      />

      {profileMenuOpen ? (
        <Pressable onPress={() => setProfileMenuOpen(false)} style={styles.profileBackdrop} />
      ) : null}

      <View style={[styles.topBar, { marginTop: Math.max(insets.top, 10) }]}>
        <Pressable onPress={() => setSidebarOpen(true)} style={styles.menuButton}>
          <MaterialIcons color={NezaPalette.white} name="menu" size={34} />
        </Pressable>

        <Pressable
          onPress={() => {
            if (activeRoute !== '/comercio') {
              router.push('/comercio');
            }
          }}
          style={styles.logoButton}>
          <ThemedText style={styles.logoText}>
            Explora
            <ThemedText style={styles.logoAccent}>Neza</ThemedText>
          </ThemedText>
        </Pressable>

        <View style={styles.profileMenuWrap}>
          <Pressable onPress={() => setProfileMenuOpen((current) => !current)} style={styles.avatarButton}>
            {user.profilePhotoUrl ? (
              <Image source={{ uri: user.profilePhotoUrl }} style={styles.avatar} />
            ) : (
              <ThemedText style={styles.avatarInitial}>{commerceInitial}</ThemedText>
            )}
          </Pressable>

          {profileMenuOpen ? (
            <View style={styles.profileMenu}>
              <Pressable onPress={handleOpenProfile} style={styles.profileMenuItem}>
                <ThemedText style={styles.profileMenuAction}>Perfil</ThemedText>
              </Pressable>
              <Pressable disabled={isClosingSession} onPress={handleLogout} style={styles.profileMenuItem}>
                <ThemedText style={styles.profileMenuLogout}>
                  {isClosingSession ? 'Cerrando sesion...' : 'Cerrar sesion'}
                </ThemedText>
              </Pressable>
            </View>
          ) : null}
        </View>
      </View>

      {children}
    </>
  );
}

const styles = StyleSheet.create({
  profileBackdrop: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
  },
  topBar: {
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 22,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  menuButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    color: NezaPalette.white,
    fontSize: 22,
    lineHeight: 26,
    fontWeight: '900',
  },
  logoButton: {
    flexShrink: 1,
  },
  logoAccent: {
    color: NezaPalette.sand,
    fontSize: 22,
    lineHeight: 26,
    fontWeight: '900',
  },
  profileMenuWrap: {
    position: 'relative',
  },
  avatarButton: {
    width: 38,
    height: 38,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.7)',
    backgroundColor: 'rgba(255,255,255,0.96)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  avatarInitial: {
    color: NezaPalette.primary,
    fontSize: 16,
    lineHeight: 18,
    fontWeight: '800',
  },
  profileMenu: {
    position: 'absolute',
    right: 0,
    top: 46,
    minWidth: 170,
    borderRadius: 16,
    backgroundColor: NezaPalette.white,
    paddingVertical: 8,
    shadowColor: '#23171C',
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  profileMenuItem: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  profileMenuAction: {
    color: '#5A4A4F',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
  profileMenuLogout: {
    color: '#7A2144',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
});
