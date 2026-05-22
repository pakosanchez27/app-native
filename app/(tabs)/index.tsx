import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router, usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { MobileSidebar } from '@/components/mobile-sidebar';
import { ThemedText } from '@/components/themed-text';
import { TianguisCard } from '@/components/tianguis-card';
import { API_BASE_URL } from '@/constants/config';
import { quickLinks, sidebarLinks } from '@/constants/mock-data';
import { NezaPalette } from '@/constants/theme';
import { getReadableTodayLabel, getTodayTianguis } from '@/constants/tianguis-data';
import {
  getAuthToken,
  getCurrentUser,
  getErrorMessage,
  getEventos,
  getNoticias,
  getStoredUser,
  HomeArticle,
  HomeEvent,
  logoutUser,
  subscribeSessionChange,
} from '@/services/explora-neza-api';

export default function HomeScreen() {
  const spotifyEmbedUrl =
    'https://open.spotify.com/embed/playlist/6S7m2GAkQlNmo4068emNym?utm_source=generator&theme=0';
  const todayTianguis = getTodayTianguis();
  const todayLabel = getReadableTodayLabel();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [userName, setUserName] = useState('Explorador');
  const [profilePhotoUrl, setProfilePhotoUrl] = useState('');
  const [hasUserSession, setHasUserSession] = useState(false);
  const [articles, setArticles] = useState<HomeArticle[]>([]);
  const [events, setEvents] = useState<HomeEvent[]>([]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const protectedRoutes = new Set(['/pasaporte', '/pasaporte-tab', '/cuponera', '/cupones']);

  const handleNavigate = (route: string) => {
    setSidebarOpen(false);
    setProfileMenuOpen(false);

    if (!hasUserSession && protectedRoutes.has(route)) {
      router.push('/auth/login');
      return;
    }

    router.push(route as never);
  };

  const handleLogout = () => {
    setProfileMenuOpen(false);
    logoutUser().finally(() => {
      setUserName('Explorador');
      setProfilePhotoUrl('');
      setHasUserSession(false);
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.location.replace('/auth/login');
        return;
      }

      router.replace('/auth/login');
    });
  };

  useEffect(() => {
    let isMounted = true;

    const loadHomeData = async () => {
      setIsLoading(true);

      try {
        const [noticiasData, eventosData, storedUser, token] = await Promise.all([
          getNoticias(),
          getEventos(),
          getStoredUser(),
          getAuthToken(),
        ]);

        const currentUser = token ? await getCurrentUser(token) : null;

        if (!isMounted) {
          return;
        }

        const activeArticles = noticiasData.filter((item) => item.status === 1).slice(0, 6);
        const activeEvents = eventosData.filter((item) => item.status === 1).slice(0, 5);

        setArticles(activeArticles);
        setEvents(activeEvents);
        setActiveSlide(0);
        setLoadError('');

        if (currentUser || storedUser) {
          const fallbackUser = storedUser;
          setUserName(currentUser?.name || fallbackUser?.name || 'Explorador');
          setProfilePhotoUrl(currentUser?.profilePhotoUrl || fallbackUser?.profilePhotoUrl || '');
          setHasUserSession(true);
        } else {
          setUserName('Explorador');
          setProfilePhotoUrl('');
          setHasUserSession(false);
        }
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setArticles([]);
        setEvents([]);
        setLoadError(getErrorMessage(error));
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadHomeData();

    const unsubscribe = subscribeSessionChange(() => {
      if (isMounted) {
        loadHomeData();
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (articles.length <= 1) {
      return;
    }

    const interval = setInterval(() => {
      setActiveSlide((current) => (current === articles.length - 1 ? 0 : current + 1));
    }, 4500);

    return () => {
      clearInterval(interval);
    };
  }, [articles]);

  const currentSlide = articles[activeSlide] ?? null;

  const goToPreviousSlide = () => {
    if (!articles.length) {
      return;
    }

    setActiveSlide((current) => (current === 0 ? articles.length - 1 : current - 1));
  };

  const goToNextSlide = () => {
    if (!articles.length) {
      return;
    }

    setActiveSlide((current) => (current === articles.length - 1 ? 0 : current + 1));
  };

  const openCurrentSlide = () => {
    if (!currentSlide?.slug) {
      return;
    }

    router.push(`/noticias/${currentSlide.slug}` as never);
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <MobileSidebar
        activeRoute={pathname}
        hasUserSession={hasUserSession}
        items={sidebarLinks}
        onClose={() => setSidebarOpen(false)}
        onNavigate={handleNavigate}
        open={sidebarOpen}
      />
      {profileMenuOpen ? (
        <Pressable onPress={() => setProfileMenuOpen(false)} style={styles.profileBackdrop} />
      ) : null}
      <ImageBackground
        source={require('@/assets/img/fondos/fondo.png')}
        resizeMode="cover"
        style={styles.screenBackground}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <ImageBackground
            source={require('@/assets/img/fondos/Vector.png')}
            resizeMode="cover"
            style={styles.hero}>
            <View style={styles.heroOverlay} />

            <View style={styles.topBar}>
              <Pressable onPress={() => setSidebarOpen(true)} style={styles.menuButton}>
                <MaterialIcons color={NezaPalette.white} name="menu" size={36} />
              </Pressable>

              <Pressable onPress={() => handleNavigate('/')} style={styles.logoButton}>
                <ThemedText style={styles.logoText}>
                  Explora
                  <ThemedText style={styles.logoAccent}>Neza</ThemedText>
                </ThemedText>
              </Pressable>

              {hasUserSession ? (
                <View style={styles.profileMenuWrap}>
                  <Pressable onPress={() => setProfileMenuOpen((current) => !current)} style={styles.avatarButton}>
                    <Image
                      source={
                        profilePhotoUrl
                          ? { uri: profilePhotoUrl }
                          : require('@/assets/img/avatares/coyito.png')
                      }
                      style={styles.avatar}
                    />
                  </Pressable>

                  {profileMenuOpen ? (
                    <View style={styles.profileMenu}>
                      <Pressable onPress={() => handleNavigate('/perfil')} style={styles.profileMenuItem}>
                        <ThemedText style={styles.profileMenuText}>Perfil</ThemedText>
                      </Pressable>
                      <Pressable onPress={handleLogout} style={styles.profileMenuItem}>
                        <ThemedText style={styles.profileMenuLogout}>Cerrar sesion</ThemedText>
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              ) : (
                <Pressable onPress={() => handleNavigate('/auth/login')} style={styles.loginButton}>
                  <ThemedText style={styles.loginButtonText}>Iniciar sesion</ThemedText>
                </Pressable>
              )}
            </View>

            <View style={styles.heroContent}>
              <ThemedText style={styles.badge}>Bienvenido de vuelta</ThemedText>
              <ThemedText style={styles.heroTitle}>Hola, {userName}</ThemedText>
              <ThemedText style={styles.heroCopy}>Tu viaje urbano continua hoy.</ThemedText>
            </View>

            <View style={styles.carouselWrap}>
              <Pressable onPress={goToPreviousSlide} style={styles.carouselArrowLeft}>
                <MaterialIcons color={NezaPalette.white} name="chevron-left" size={22} />
              </Pressable>
              <Pressable onPress={goToNextSlide} style={styles.carouselArrowRight}>
                <MaterialIcons color={NezaPalette.secondary} name="chevron-right" size={22} />
              </Pressable>

              {isLoading ? (
                <View style={[styles.carouselCard, styles.carouselLoading]}>
                  <ActivityIndicator color={NezaPalette.white} size="small" />
                </View>
              ) : currentSlide ? (
                <Pressable onPress={openCurrentSlide}>
                  <ImageBackground
                    source={
                      currentSlide.image
                        ? { uri: currentSlide.image }
                        : require('@/assets/img/eventos/evento1.jpg')
                    }
                    resizeMode="cover"
                    style={styles.carouselCard}
                    imageStyle={styles.carouselImage}>
                    <View style={styles.carouselShade} />
                    <View style={styles.carouselBottom}>
                      <ThemedText style={styles.carouselTitle}>{currentSlide.title}</ThemedText>
                      <View style={styles.carouselDots}>
                        {articles.map((article, index) => (
                          <View
                            key={article.id}
                            style={index === activeSlide ? styles.carouselDotActive : styles.carouselDot}
                          />
                        ))}
                      </View>
                    </View>
                  </ImageBackground>
                </Pressable>
              ) : (
                <ImageBackground
                  source={require('@/assets/img/eventos/evento1.jpg')}
                  resizeMode="cover"
                  style={styles.carouselCard}
                  imageStyle={styles.carouselImage}>
                  <View style={styles.carouselShade} />
                  <View style={styles.carouselBottom}>
                    <ThemedText style={styles.carouselTitle}>
                      {loadError ? 'No se pudo conectar con noticias' : 'No hay noticias disponibles'}
                    </ThemedText>
                  </View>
                </ImageBackground>
              )}
            </View>
          </ImageBackground>

          <View style={styles.contentPanel}>
          

          {loadError ? (
            <View style={styles.debugBlock}>
              <ThemedText style={styles.debugTitle}>Diagnostico rapido</ThemedText>
              <ThemedText style={styles.debugText}>La app esta intentando usar: {API_BASE_URL}</ThemedText>
              <ThemedText style={styles.debugText}>
                Si cambiaste `.env`, reinicia Expo con `npx expo start --clear`.
              </ThemedText>
            </View>
          ) : null}

          <View style={styles.quickLinksSection}>
            <View style={styles.quickLinksRow}>
              {quickLinks.map((item) => (
                <Pressable
                  key={item.route}
                  onPress={() => router.push(item.route as never)}
                  style={styles.quickLinkItem}>
                  <View style={styles.quickLinkTile}>
                    <MaterialIcons color={NezaPalette.primary} name={item.icon} size={28} />
                  </View>
                  <ThemedText style={styles.quickLinkLabel}>{item.label}</ThemedText>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <ThemedText style={styles.sectionTitle}>Proximos Eventos</ThemedText>
              <Pressable onPress={() => router.push('/eventos')}>
                <ThemedText style={styles.sectionLink}>Ver mas</ThemedText>
              </Pressable>
            </View>
            {isLoading ? (
              <View style={styles.eventsLoading}>
                <ActivityIndicator color={NezaPalette.primary} size="small" />
              </View>
            ) : events.length ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.eventsRow}>
                {events.map((event) => (
                  <Pressable
                    key={event.id}
                    onPress={() => router.push(`/eventos/${event.id}`)}
                    style={styles.eventCard}>
                    <Image
                      source={
                        event.image
                          ? { uri: event.image }
                          : require('@/assets/img/eventos/evento1.jpg')
                      }
                      style={styles.eventImage}
                    />
                    <View style={styles.eventBody}>
                      <ThemedText style={styles.eventCategory}>{event.category}</ThemedText>
                      <ThemedText numberOfLines={3} style={styles.eventTitle}>
                        {event.title}
                      </ThemedText>
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
            ) : (
              <ThemedText style={styles.emptyText}>
                No hay eventos publicados por el momento.
              </ThemedText>
            )}
          </View>

       

          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Escucha Nuestra Playlist</ThemedText>
            <View style={styles.playlistCard}>
              {Platform.OS === 'web' ? (
                <iframe
                  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                  data-testid="embed-iframe"
                  frameBorder="0"
                  height="352"
                  loading="lazy"
                  src={spotifyEmbedUrl}
                  style={styles.spotifyIframe as never}
                  width="100%"
                />
              ) : (
                <WebView
                  source={{ uri: spotifyEmbedUrl }}
                  style={styles.spotifyWebView}
                  scrollEnabled={false}
                  javaScriptEnabled
                  domStorageEnabled
                  allowsInlineMediaPlayback
                />
              )}
            </View>
          </View>

             <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <ThemedText style={styles.sectionTitle}>Tianguis de Hoy</ThemedText>
              <Pressable onPress={() => router.push('/tianguis-hoy')}>
                <ThemedText style={styles.sectionLink}>Ver mas</ThemedText>
              </Pressable>
            </View>
            {todayTianguis.length ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.tianguisRow}>
                {todayTianguis.map((item) => (
                  <TianguisCard
                    key={item.id}
                    tianguis={item}
                    onPress={() => router.push('/tianguis-hoy')}
                  />
                ))}
              </ScrollView>
            ) : (
              <ThemedText style={styles.emptyText}>
                No hay tianguis registrados para {todayLabel}.
              </ThemedText>
            )}
          </View>
          </View>
        </ScrollView>
      </ImageBackground>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: NezaPalette.primary,
  },
  screenBackground: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 132,
    backgroundColor: 'transparent',
  },
  hero: {
    minHeight: 372,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 14,
    paddingTop: 2,
    paddingBottom: 0,
    overflow: 'visible',
    position: 'relative',
    zIndex: 2,
  },
  heroOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(99, 16, 42, 0.18)',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 0,
    zIndex: 30,
  },
  menuButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileBackdrop: {
    ...StyleSheet.absoluteFillObject,
    elevation: 20,
  },
  profileMenuWrap: {
    position: 'relative',
    zIndex: 140,
    elevation: 24,
  },
  loginButton: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  loginButtonText: {
    color: NezaPalette.white,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.9,
  },
  avatarButton: {
    borderRadius: 999,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: NezaPalette.white,
  },
  profileMenu: {
    position: 'absolute',
    top: 56,
    right: 0,
    width: 158,
    backgroundColor: NezaPalette.card,
    borderRadius: 18,
    paddingVertical: 10,
    shadowColor: '#23171C',
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    zIndex: 160,
    elevation: 30,
  },
  profileMenuItem: {
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  profileMenuText: {
    color: NezaPalette.text,
    fontSize: 16,
    lineHeight: 22,
  },
  profileMenuLogout: {
    color: NezaPalette.secondary,
    fontSize: 16,
    lineHeight: 22,
  },
  logoText: {
    color: NezaPalette.white,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.8,
  },
  logoButton: {
    flexShrink: 1,
  },
  logoAccent: {
    color: NezaPalette.sand,
    fontSize: 24,
    fontWeight: '900',
  },
  heroContent: {
    marginTop: 12,
    gap: 6,
    paddingHorizontal: 6,
  },
  badge: {
    alignSelf: 'flex-start',
    color: NezaPalette.secondaryDeep,
    backgroundColor: NezaPalette.sand,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 999,
    fontSize: 11,
    fontWeight: '800',
    overflow: 'hidden',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: NezaPalette.white,
    fontSize: 34,
    fontWeight: '900',
    lineHeight: 38,
  },
  heroCopy: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 15,
    lineHeight: 21,
  },
  carouselWrap: {
    marginTop: 10,
    position: 'relative',
    paddingHorizontal: 16,
    zIndex: 30,
    elevation: 12,
    transform: [{ translateY: 18 }],
  },
  carouselCard: {
    height: 198,
    borderRadius: 22,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  carouselImage: {
    borderRadius: 22,
  },
  carouselLoading: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  carouselShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(24, 16, 19, 0.42)',
  },
  carouselBottom: {
    paddingHorizontal: 18,
    paddingBottom: 18,
    paddingTop: 40,
    gap: 12,
  },
  carouselTitle: {
    color: NezaPalette.white,
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 28,
    maxWidth: 250,
  },
  carouselDots: {
    flexDirection: 'row',
    alignSelf: 'center',
    gap: 6,
  },
  carouselDotActive: {
    width: 18,
    height: 6,
    borderRadius: 999,
    backgroundColor: NezaPalette.white,
  },
  carouselDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
  carouselArrowLeft: {
    position: 'absolute',
    left: 28,
    top: 16,
    zIndex: 2,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  carouselArrowRight: {
    position: 'absolute',
    right: 28,
    top: 16,
    zIndex: 2,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentPanel: {
    marginTop: -96,
    position: 'relative',
    zIndex: 1,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: 'transparent',
    paddingTop: 118,
    paddingHorizontal: 16,
  },
  quickLinksRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  quickLinksSection: {
    marginTop: 20,
  },
  quickLinkItem: {
    width: '23%',
    alignItems: 'center',
    gap: 10,
  },
  quickLinkTile: {
    width: '100%',
    aspectRatio: 1,
    maxWidth: 72,
    backgroundColor: NezaPalette.card,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#63102A',
    shadowOpacity: 0.07,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  quickLinkLabel: {
    color: NezaPalette.text,
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 15,
    textAlign: 'center',
  },
  section: {
    marginTop: 30,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  sectionTitle: {
    color: NezaPalette.text,
    fontSize: 20,
    fontWeight: '900',
    lineHeight: 27,
    maxWidth: 220,
  },
  sectionLink: {
    color: NezaPalette.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  emptyText: {
    marginTop: 12,
    color: '#8F7C82',
    fontSize: 16,
    lineHeight: 24,
  },
  debugBlock: {
    marginTop: 12,
    backgroundColor: '#FFF6F7',
    borderRadius: 18,
    padding: 14,
    gap: 6,
    borderWidth: 1,
    borderColor: '#F0D3DB',
  },
  debugTitle: {
    color: NezaPalette.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  debugText: {
    color: '#7A4D5C',
    fontSize: 13,
    lineHeight: 18,
  },
  eventsLoading: {
    marginTop: 16,
    alignItems: 'flex-start',
  },
  eventsRow: {
    marginTop: 14,
    gap: 14,
    paddingRight: 10,
  },
  newsColumn: {
    marginTop: 14,
    gap: 12,
  },
  tianguisRow: {
    marginTop: 14,
    gap: 14,
    paddingRight: 10,
  },
  newsCard: {
    flexDirection: 'row',
    backgroundColor: NezaPalette.card,
    borderRadius: 22,
    overflow: 'hidden',
    shadowColor: '#63102A',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  newsImage: {
    width: 96,
    height: 104,
    backgroundColor: '#E4D5DA',
  },
  newsBody: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 6,
    justifyContent: 'center',
  },
  newsEyebrow: {
    color: NezaPalette.gold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  newsTitle: {
    color: NezaPalette.text,
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 20,
  },
  newsSummary: {
    color: '#8F7C82',
    fontSize: 13,
    lineHeight: 18,
  },
  eventCard: {
    width: 235,
    backgroundColor: NezaPalette.card,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#63102A',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  eventImage: {
    width: '100%',
    height: 112,
    backgroundColor: '#E4D5DA',
  },
  eventBody: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 6,
    minHeight: 96,
  },
  eventCategory: {
    color: '#B77B4E',
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  eventTitle: {
    color: NezaPalette.text,
    fontSize: 15,
    fontWeight: '500',
    lineHeight: 22,
  },
  playlistCard: {
    marginTop: 12,
    backgroundColor: NezaPalette.card,
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 12,
    shadowColor: '#63102A',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
    overflow: 'hidden',
  },
  spotifyWebView: {
    height: 352,
    borderRadius: 12,
    backgroundColor: NezaPalette.card,
  },
  spotifyIframe: {
    borderRadius: 12,
    width: '100%',
    height: 352,
    borderWidth: 0,
  },
});
