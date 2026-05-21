import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { IconName } from '@/constants/mock-data';
import { NezaPalette } from '@/constants/theme';

type SidebarLink = {
  label: string;
  route: string;
  icon: IconName;
};

type MobileSidebarProps = {
  open: boolean;
  activeRoute: string;
  items: SidebarLink[];
  hasUserSession?: boolean;
  subtitle?: string;
  onClose: () => void;
  onNavigate: (route: string) => void;
};

export function MobileSidebar({
  open,
  activeRoute,
  items,
  hasUserSession = false,
  subtitle,
  onClose,
  onNavigate,
}: MobileSidebarProps) {
  const [isVisible, setIsVisible] = useState(open);
  const translateX = useRef(new Animated.Value(-340)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (open) {
      setIsVisible(true);
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: 0,
          duration: 260,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 220,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start();

      return;
    }

    Animated.parallel([
      Animated.timing(translateX, {
        toValue: -340,
        duration: 220,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 180,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        setIsVisible(false);
      }
    });
  }, [backdropOpacity, open, translateX]);

  if (!isVisible) {
    return null;
  }

  return (
    <Modal animationType="none" transparent visible={isVisible} onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Animated.View style={[styles.backdropLayer, { opacity: backdropOpacity }]}>
          <Pressable style={styles.backdrop} onPress={onClose} />
        </Animated.View>
        <Animated.View style={[styles.panelWrap, { transform: [{ translateX }] }]}>
          <SafeAreaView edges={['top', 'bottom']} style={styles.panel}>
            <View style={styles.header}>
              <View style={styles.brandWrap}>
                <ThemedText style={styles.brand}>
                  Explora
                  <ThemedText style={styles.brandAccent}>Neza</ThemedText>
                </ThemedText>
                {subtitle ? <ThemedText style={styles.subtitle}>{subtitle}</ThemedText> : null}
              </View>
              <Pressable onPress={onClose} style={styles.closeButton}>
                <MaterialIcons color={NezaPalette.white} name="close" size={28} />
              </Pressable>
            </View>

            <ScrollView
              bounces={false}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}>
              <View style={styles.list}>
                {items.map((item) => {
                  const isActive = activeRoute === item.route;

                  return (
                    <Pressable
                      key={`${item.route}-${item.label}`}
                      onPress={() => onNavigate(item.route)}
                      style={[styles.item, isActive && styles.itemActive]}>
                      <MaterialIcons
                        color={NezaPalette.white}
                        name={item.icon}
                        size={28}
                        style={styles.itemIcon}
                      />
                      <ThemedText style={styles.itemLabel}>{item.label}</ThemedText>
                    </Pressable>
                  );
                })}
              </View>

              {!hasUserSession ? (
                <View style={styles.accessSection}>
                  <Pressable onPress={() => onNavigate('/auth/login')} style={styles.loginButton}>
                    <ThemedText style={styles.loginButtonText}>Iniciar sesion</ThemedText>
                  </Pressable>

                  <View style={styles.commerceCard}>
                    <ThemedText style={styles.commerceEyebrow}>Portal comercial</ThemedText>
                    <ThemedText style={styles.commerceDescription}>
                      Accede al panel para administrar tu negocio o continuar tu registro como comercio.
                    </ThemedText>
                    <Pressable onPress={() => onNavigate('/auth/comercios/login')} style={styles.commerceButton}>
                      <ThemedText style={styles.commerceButtonText}>Comercios</ThemedText>
                    </Pressable>
                  </View>
                </View>
              ) : null}
            </ScrollView>
          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
  },
  backdropLayer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(19, 5, 11, 0.28)',
  },
  backdrop: {
    flex: 1,
  },
  panelWrap: {
    height: '100%',
  },
  panel: {
    width: '84%',
    maxWidth: 320,
    height: '100%',
    backgroundColor: NezaPalette.primary,
    borderTopRightRadius: 0,
    borderBottomRightRadius: 36,
    overflow: 'hidden',
  },
  header: {
    minHeight: 92,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.12)',
  },
  brandWrap: {
    flex: 1,
    paddingRight: 12,
  },
  brand: {
    color: NezaPalette.white,
    fontSize: 28,
    fontWeight: '900',
    lineHeight: 32,
  },
  brandAccent: {
    color: NezaPalette.sand,
    fontSize: 28,
    fontWeight: '900',
  },
  subtitle: {
    marginTop: 4,
    color: NezaPalette.sand,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.4,
  },
  closeButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    paddingTop: 4,
  },
  scrollContent: {
    paddingBottom: 16,
  },
  accessSection: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 24,
    gap: 14,
  },
  item: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  itemActive: {
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  itemIcon: {
    marginRight: 14,
  },
  itemLabel: {
    flex: 1,
    color: NezaPalette.white,
    fontSize: 17,
    fontWeight: '700',
    lineHeight: 24,
  },
  loginButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  loginButtonText: {
    color: NezaPalette.white,
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 16,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  commerceCard: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.1)',
    padding: 16,
  },
  commerceEyebrow: {
    color: NezaPalette.sand,
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 14,
    textTransform: 'uppercase',
    letterSpacing: 1.1,
  },
  commerceDescription: {
    marginTop: 10,
    color: 'rgba(255,255,255,0.88)',
    fontSize: 14,
    lineHeight: 22,
  },
  commerceButton: {
    alignSelf: 'flex-start',
    marginTop: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: NezaPalette.sand,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  commerceButtonText: {
    color: NezaPalette.secondary,
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 18,
  },
});
