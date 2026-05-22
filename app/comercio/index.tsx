import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { CommerceBottomBar } from '@/components/commerce-bottom-bar';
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
  logoutCommerce,
} from '@/services/explora-neza-api';

export default function CommerceHomeScreen() {
  const [isLoading, setIsLoading] = useState(true);
  const [commerceUser, setCommerceUser] = useState<AuthUser | null>(null);
  const [commerceEstablishment, setCommerceEstablishment] = useState<Record<string, any> | null>(null);
  const [commerceCoupons, setCommerceCoupons] = useState<Record<string, any>[]>([]);
  const [commerceError, setCommerceError] = useState('');
  const [isClosingSession, setIsClosingSession] = useState(false);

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

  const loadCommerceDashboard = useCallback(async () => {
    setIsLoading(true);

    try {
      setCommerceError('');

      const [profile, coupons] = await Promise.all([fetchCommerceProfile(), getCommerceCoupons()]);
      setCommerceUser(profile);
      setCommerceEstablishment(getPrimaryCommerceEstablishment(profile));
      setCommerceCoupons(coupons);
    } catch (error) {
      const authError = error as Error & { status?: number };

      if (authError?.status === 401) {
        await handleCommerceLogout();
        return;
      }

      setCommerceCoupons([]);
      setCommerceError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [handleCommerceLogout]);

  useFocusEffect(
    useCallback(() => {
      loadCommerceDashboard();
    }, [loadCommerceDashboard])
  );

  if (isLoading || !commerceUser) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ImageBackground
          source={require('@/assets/img/fondos/fondo.png')}
          resizeMode="cover"
          style={styles.background}>
          <View style={styles.loaderCard}>
            <ActivityIndicator color={NezaPalette.primary} size="large" />
            <ThemedText style={styles.loaderText}>Cargando panel del comercio...</ThemedText>
          </View>
        </ImageBackground>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ImageBackground
        source={require('@/assets/img/fondos/fondo.png')}
        resizeMode="cover"
        style={styles.background}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <CommerceScreenShell
            activeRoute="/comercio"
            isClosingSession={isClosingSession}
            onLogout={handleCommerceLogout}
            user={commerceUser}>
            <CommerceDashboard
              coupons={commerceCoupons}
              errorMessage={commerceError}
              establishment={commerceEstablishment}
              isClosingSession={isClosingSession}
              onLogout={handleCommerceLogout}
              user={commerceUser}
            />
          </CommerceScreenShell>
        </ScrollView>
        <CommerceBottomBar activeRoute="/comercio" />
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
    paddingBottom: 140,
    gap: 18,
  },
  loaderCard: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.92)',
    margin: 18,
    paddingVertical: 42,
  },
  loaderText: {
    color: '#6F5E63',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  },
});
