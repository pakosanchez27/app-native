import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { CommerceDashboard } from '@/components/commerce-dashboard';
import { CommerceScreenShell } from '@/components/commerce-screen-shell';
import { ThemedText } from '@/components/themed-text';
import { NezaPalette } from '@/constants/theme';
import {
  AuthUser,
  fetchCommerceProfile,
  getCommerceCoupons,
  getErrorMessage,
  getPrimaryCommerceEstablishment,
  getStoredCommerceUser,
  getStoredUser,
  hasCommerceSession,
  hasUserSession,
  logoutCommerce,
  logoutUser,
} from '@/services/explora-neza-api';

export default function ProfileScreen() {
  const [isLoading, setIsLoading] = useState(true);
  const [appUser, setAppUser] = useState<AuthUser | null>(null);
  const [commerceUser, setCommerceUser] = useState<AuthUser | null>(null);
  const [userSessionEnabled, setUserSessionEnabled] = useState(false);
  const [commerceSessionEnabled, setCommerceSessionEnabled] = useState(false);
  const [commerceEstablishment, setCommerceEstablishment] = useState<Record<string, any> | null>(null);
  const [commerceCoupons, setCommerceCoupons] = useState<Array<Record<string, any>>>([]);
  const [commerceError, setCommerceError] = useState('');
  const [isClosingSession, setIsClosingSession] = useState(false);

  const loadProfile = useCallback(async () => {
    setIsLoading(true);

    try {
      const [userSession, commerceSession, storedUser, storedCommerceUser] = await Promise.all([
        hasUserSession(),
        hasCommerceSession(),
        getStoredUser(),
        getStoredCommerceUser(),
      ]);

      setUserSessionEnabled(userSession);
      setCommerceSessionEnabled(commerceSession);
      setAppUser(storedUser);
      setCommerceUser(storedCommerceUser);

      if (!commerceSession) {
        setCommerceEstablishment(null);
        setCommerceCoupons([]);
        setCommerceError('');
        return;
      }

      setCommerceEstablishment(getPrimaryCommerceEstablishment(storedCommerceUser));
      setCommerceError('');

      try {
        const [profile, coupons] = await Promise.all([fetchCommerceProfile(), getCommerceCoupons()]);
        setCommerceUser(profile);
        setCommerceEstablishment(getPrimaryCommerceEstablishment(profile));
        setCommerceCoupons(coupons);
      } catch (error) {
        const authError = error as Error & { status?: number };

        if (authError?.status === 401) {
          await logoutCommerce();
          if (Platform.OS === 'web' && typeof window !== 'undefined') {
            window.location.replace('/auth/comercios/login');
            return;
          }
          router.replace('/auth/comercios/login');
          return;
        }

        setCommerceCoupons([]);
        setCommerceError(getErrorMessage(error));
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile])
  );

  const handleUserLogout = useCallback(async () => {
    setIsClosingSession(true);
    try {
      await logoutUser();
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.location.replace('/auth/login');
        return;
      }
      router.replace('/auth/login');
    } finally {
      setIsClosingSession(false);
    }
  }, []);

  const handleCommerceLogout = useCallback(async () => {
    setIsClosingSession(true);
    try {
      await logoutCommerce();
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.location.replace('/auth/comercios/login');
        return;
      }
      router.replace('/auth/comercios/login');
    } finally {
      setIsClosingSession(false);
    }
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ImageBackground
        source={require('@/assets/img/fondos/fondo.png')}
        resizeMode="cover"
        style={styles.background}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {isLoading ? (
            <View style={styles.loaderCard}>
              <ActivityIndicator color={NezaPalette.primary} size="large" />
              <ThemedText style={styles.loaderText}>Cargando tu sesion...</ThemedText>
            </View>
          ) : (
            <>
              {commerceSessionEnabled && commerceUser ? (
                <CommerceScreenShell activeRoute="/perfil" isClosingSession={isClosingSession} onLogout={handleCommerceLogout} user={commerceUser}>
                  <CommerceDashboard
                    coupons={commerceCoupons}
                    errorMessage={commerceError}
                    establishment={commerceEstablishment}
                    isClosingSession={isClosingSession}
                    onLogout={handleCommerceLogout}
                    user={commerceUser}
                  />
                </CommerceScreenShell>
              ) : (
                <>
                  <View style={styles.header}>
                    <ThemedText style={styles.eyebrow}>Mi cuenta</ThemedText>
                    <ThemedText style={styles.title}>Perfil y sesion</ThemedText>
                    <ThemedText style={styles.subtitle}>
                      Administra el acceso de exploradores y comercios desde la app nativa.
                    </ThemedText>
                  </View>

                  {userSessionEnabled && appUser ? (
                    <View style={styles.card}>
                      <ThemedText style={styles.cardEyebrow}>Sesion de explorador</ThemedText>
                      <View style={styles.profileRow}>
                        <View style={styles.avatarWrap}>
                          {appUser.profilePhotoUrl ? (
                            <Image source={{ uri: appUser.profilePhotoUrl }} style={styles.avatar} />
                          ) : (
                            <View style={styles.avatarFallback}>
                              <MaterialIcons color={NezaPalette.white} name="person" size={28} />
                            </View>
                          )}
                        </View>

                        <View style={styles.profileCopy}>
                          <ThemedText style={styles.profileName}>{appUser.name}</ThemedText>
                          <ThemedText style={styles.profileMeta}>{appUser.email || 'Sin correo visible'}</ThemedText>
                          <ThemedText style={styles.profileMeta}>{appUser.role || 'Usuario'}</ThemedText>
                        </View>
                      </View>

                      <Pressable disabled={isClosingSession} onPress={handleUserLogout} style={styles.primaryAction}>
                        <ThemedText style={styles.primaryActionText}>
                          {isClosingSession ? 'Cerrando sesion...' : 'Cerrar sesion'}
                        </ThemedText>
                      </Pressable>
                    </View>
                  ) : (
                    <View style={styles.card}>
                      <ThemedText style={styles.cardEyebrow}>Exploradores</ThemedText>
                      <ThemedText style={styles.cardTitle}>Inicia sesion para desbloquear cupones, pasaporte y perfil</ThemedText>
                      <ThemedText style={styles.cardCopy}>
                        Este acceso es el que usan los usuarios de la app para guardar cupones y consultar su progreso.
                      </ThemedText>
                      <Pressable onPress={() => router.push('/auth/login')} style={styles.primaryAction}>
                        <ThemedText style={styles.primaryActionText}>Ir a login de exploradores</ThemedText>
                      </Pressable>
                    </View>
                  )}

                  <View style={styles.card}>
                    <ThemedText style={styles.cardEyebrow}>Comercios</ThemedText>
                    <ThemedText style={styles.cardTitle}>Acceso administrativo para negocios registrados</ThemedText>
                    <ThemedText style={styles.cardCopy}>
                      Este acceso sirve para que un comercio administre cupones, horarios, galeria y herramientas del panel.
                    </ThemedText>
                    <Pressable onPress={() => router.push('/auth/comercios/login')} style={styles.secondaryAction}>
                      <ThemedText style={styles.secondaryActionText}>Ir a login de comercios</ThemedText>
                    </Pressable>
                  </View>
                </>
              )}
            </>
          )}
        </ScrollView>
      </ImageBackground>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: NezaPalette.surfaceSoft,
  },
  background: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 120,
    gap: 18,
  },
  header: {
    gap: 10,
  },
  eyebrow: {
    color: NezaPalette.gold,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.4,
  },
  title: {
    color: NezaPalette.text,
    fontSize: 36,
    lineHeight: 38,
    fontWeight: '900',
  },
  subtitle: {
    color: '#6F6166',
    fontSize: 15,
    lineHeight: 28,
  },
  loaderCard: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingVertical: 42,
  },
  loaderText: {
    color: '#6F5E63',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  },
  card: {
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.92)',
    padding: 20,
    shadowColor: '#63102A',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  cardEyebrow: {
    color: NezaPalette.gold,
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.3,
  },
  cardTitle: {
    marginTop: 10,
    color: NezaPalette.text,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '900',
  },
  cardCopy: {
    marginTop: 10,
    color: '#66585D',
    fontSize: 15,
    lineHeight: 28,
  },
  profileRow: {
    flexDirection: 'row',
    gap: 14,
    marginTop: 16,
  },
  avatarWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    overflow: 'hidden',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  avatarFallback: {
    width: '100%',
    height: '100%',
    borderRadius: 36,
    backgroundColor: NezaPalette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarFallbackCommerce: {
    backgroundColor: NezaPalette.secondary,
  },
  profileCopy: {
    flex: 1,
    gap: 4,
    justifyContent: 'center',
  },
  profileName: {
    color: NezaPalette.text,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '900',
  },
  profileMeta: {
    color: '#6F6166',
    fontSize: 14,
    lineHeight: 22,
  },
  primaryAction: {
    marginTop: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    minHeight: 52,
    paddingHorizontal: 18,
  },
  primaryActionText: {
    color: NezaPalette.white,
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '800',
  },
  secondaryAction: {
    marginTop: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5D7DC',
    backgroundColor: NezaPalette.white,
    minHeight: 52,
    paddingHorizontal: 18,
  },
  secondaryActionText: {
    color: NezaPalette.primary,
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '800',
  },
  commerceLogoutButton: {
    borderColor: '#E6C9D3',
    backgroundColor: '#FFF5F8',
  },
});
