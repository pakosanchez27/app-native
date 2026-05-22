import { router, useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';

import { CommerceBottomBar } from '@/components/commerce-bottom-bar';
import { CommerceScreenShell } from '@/components/commerce-screen-shell';
import { ThemedText } from '@/components/themed-text';
import { resolveFileUrl } from '@/constants/config';
import { NezaPalette } from '@/constants/theme';
import {
  AuthUser,
  fetchCommerceProfile,
  getCommerceAmenities,
  getCommerceBusinessTypes,
  getErrorMessage,
  getPrimaryCommerceEstablishment,
  logoutCommerce,
  submitCommercePhaseUpdate,
} from '@/services/explora-neza-api';

type CompactCoordinateEntry = [string, string, string, string, string];
type CompactCoordinatesData = {
  streets?: string[];
  lookup?: Record<string, CompactCoordinateEntry>;
};
type SelectedLogoAsset = {
  uri: string;
  fileName: string;
  mimeType: string;
  file?: File | null;
};
type FeedbackModalState = {
  visible: boolean;
  title: string;
  message: string;
  tone: 'success' | 'error' | 'info';
};

const coordinatesData = require('../../data/coordenadas-index.json') as CompactCoordinatesData;
const coordinateStreets = coordinatesData?.streets ?? [];
const coordinateLookup = coordinatesData?.lookup ?? {};
let streetSuggestionsCache: string[] | null = null;
let coordinateIndexCache: Map<string, Record<string, any>> | null = null;
let streetIndexCache: Map<string, number> | null = null;

function parseCoordinate(value?: string | null) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeCoordinateKeyPart(value: unknown) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase();
}

function buildCoordinateLookupKey(street: unknown, exteriorNumber: unknown) {
  return `${normalizeCoordinateKeyPart(street)}|${normalizeCoordinateKeyPart(exteriorNumber)}`;
}

function isValidCoordinatePair(lat: number | null, lng: number | null) {
  return lat !== null && lng !== null && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

function getStreetSuggestions() {
  if (!streetSuggestionsCache) {
    streetSuggestionsCache = [...coordinateStreets].sort((a, b) => a.localeCompare(b, 'es-MX'));
  }

  return streetSuggestionsCache;
}

function getStreetIndex() {
  if (!streetIndexCache) {
    streetIndexCache = new Map<string, number>();

    coordinateStreets.forEach((street, index) => {
      streetIndexCache?.set(normalizeCoordinateKeyPart(street), index);
    });
  }

  return streetIndexCache;
}

function getCoordinateIndex() {
  if (!coordinateIndexCache) {
    coordinateIndexCache = new Map<string, Record<string, any>>();

    Object.entries(coordinateLookup).forEach(([key, value]) => {
      const [streetIndex, exteriorNumber] = key.split('|');
      const street = coordinateStreets[Number(streetIndex)] ?? '';

      if (!street || !exteriorNumber) {
        return;
      }

      const [colonia = '', localidad = '', codigoPostal = '', latitud = '', longitud = ''] = value ?? [];
      const normalizedKey = buildCoordinateLookupKey(street, exteriorNumber);

      if (!normalizedKey || normalizedKey === '|') {
        return;
      }

      if (!coordinateIndexCache?.has(normalizedKey)) {
        coordinateIndexCache?.set(normalizedKey, {
          latitud,
          longitud,
          colonia,
          localidad,
          codigoPostal,
        });
      }
    });
  }

  return coordinateIndexCache;
}

function Field({
  label,
  value,
  onChange,
  editable = true,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  editable?: boolean;
  multiline?: boolean;
}) {
  return (
    <View style={styles.fieldWrap}>
      <ThemedText style={styles.fieldLabel}>{label}</ThemedText>
      <TextInput
        editable={editable}
        multiline={multiline}
        onChangeText={onChange}
        placeholderTextColor="#9A8E92"
        style={[
          styles.fieldInput,
          !editable ? styles.fieldInputDisabled : null,
          multiline ? styles.fieldInputMultiline : null,
        ]}
        value={value}
      />
    </View>
  );
}

function SectionCard({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.sectionCard}>
      <ThemedText style={styles.sectionEyebrow}>{eyebrow}</ThemedText>
      <ThemedText style={styles.sectionTitle}>{title}</ThemedText>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

export default function CommerceBusinessScreen() {
  const [isLoading, setIsLoading] = useState(true);
  const [isClosingSession, setIsClosingSession] = useState(false);
  const [commerceUser, setCommerceUser] = useState<AuthUser | null>(null);
  const [establishment, setEstablishment] = useState<Record<string, any> | null>(null);
  const [businessTypes, setBusinessTypes] = useState<string[]>([]);
  const [amenityOptions, setAmenityOptions] = useState<string[]>([]);
  const [streetSuggestions, setStreetSuggestions] = useState<string[]>([]);
  const [showStreetSuggestions, setShowStreetSuggestions] = useState(false);
  const [isAmenityModalOpen, setIsAmenityModalOpen] = useState(false);
  const [feedbackModal, setFeedbackModal] = useState<FeedbackModalState>({
    visible: false,
    title: '',
    message: '',
    tone: 'info',
  });

  const [generalForm, setGeneralForm] = useState({
    nombreEstablecimiento: '',
    tipo: '',
    aforo: '',
    telefonoPrincipal: '',
    descripcionCorta: '',
  });
  const [locationForm, setLocationForm] = useState({
    calle: '',
    colonia: '',
    numeroExterior: '',
    numeroInterior: '',
    localidad: '',
    codigoPostal: '',
    latitud: '',
    longitud: '',
  });
  const [contactForm, setContactForm] = useState({
    correoNegocio: '',
    telefonoNegocio: '',
    facebook: '',
    instagram: '',
    tiktok: '',
  });
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [amenityDraft, setAmenityDraft] = useState<string[]>([]);
  const [isSavingGeneral, setIsSavingGeneral] = useState(false);
  const [isSavingLocation, setIsSavingLocation] = useState(false);
  const [isSavingContact, setIsSavingContact] = useState(false);
  const [isSavingAmenities, setIsSavingAmenities] = useState(false);
  const [isSavingLogo, setIsSavingLogo] = useState(false);
  const [hasMapPreviewError, setHasMapPreviewError] = useState(false);
  const [selectedLogo, setSelectedLogo] = useState<SelectedLogoAsset | null>(null);

  const showFeedbackModal = useCallback((title: string, message: string, tone: FeedbackModalState['tone']) => {
    setFeedbackModal({
      visible: true,
      title,
      message,
      tone,
    });
  }, []);

  const hideFeedbackModal = useCallback(() => {
    setFeedbackModal((current) => ({ ...current, visible: false }));
  }, []);

  const redirectToLogin = useCallback(async () => {
    await logoutCommerce();
    router.replace('/auth/comercios/login');
  }, []);

  const loadScreen = useCallback(async () => {
    setIsLoading(true);

    try {
      const [profile, types, amenities] = await Promise.all([
        fetchCommerceProfile(),
        getCommerceBusinessTypes().catch(() => []),
        getCommerceAmenities().catch(() => []),
      ]);

      const nextEstablishment = getPrimaryCommerceEstablishment(profile);
      const contacto = nextEstablishment?.contacto;
      const domicilio = nextEstablishment?.domicilio;
      const currentAmenities = (nextEstablishment?.amenidades ?? [])
        .map((item: Record<string, any>) => item?.nombre)
        .filter(Boolean);

      setCommerceUser(profile);
      setEstablishment(nextEstablishment);
      setBusinessTypes(types);
      setAmenityOptions(amenities);
      setSelectedAmenities(currentAmenities.length ? currentAmenities : ['Sin amenidades']);

      setGeneralForm({
        nombreEstablecimiento: nextEstablishment?.nombre_est || '',
        tipo: nextEstablishment?.tipo?.nombre || '',
        aforo: nextEstablishment?.aforo?.toString?.() || '',
        telefonoPrincipal: contacto?.telefono || '',
        descripcionCorta: nextEstablishment?.descripcion || '',
      });
      setLocationForm({
        calle: domicilio?.calle || '',
        colonia: domicilio?.colonia || '',
        numeroExterior: domicilio?.num_ext || '',
        numeroInterior: domicilio?.num_int || '',
        localidad: domicilio?.localidad || '',
        codigoPostal: domicilio?.cp || '',
        latitud: domicilio?.latitud?.toString?.() || '',
        longitud: domicilio?.longitud?.toString?.() || '',
      });
      setContactForm({
        correoNegocio: contacto?.correo || '',
        telefonoNegocio: contacto?.telefono || '',
        facebook: contacto?.facebook || '',
        instagram: contacto?.instagram || '',
        tiktok: contacto?.tiktok || '',
      });
    } catch (error) {
      const authError = error as Error & { status?: number };
      if (authError?.status === 401) {
        await redirectToLogin();
        return;
      }
      showFeedbackModal('No se pudo cargar la informacion', getErrorMessage(error), 'error');
    } finally {
      setIsLoading(false);
    }
  }, [redirectToLogin, showFeedbackModal]);

  useFocusEffect(
    useCallback(() => {
      loadScreen();
    }, [loadScreen])
  );

  useEffect(() => {
    setStreetSuggestions(getStreetSuggestions());
  }, []);

  const handleCommerceLogout = useCallback(async () => {
    setIsClosingSession(true);
    try {
      await redirectToLogin();
    } finally {
      setIsClosingSession(false);
    }
  }, [redirectToLogin]);

  const mapPreviewUrl = useMemo(() => {
    const lat = parseCoordinate(locationForm.latitud);
    const lng = parseCoordinate(locationForm.longitud);

    if (!isValidCoordinatePair(lat, lng)) {
      return '';
    }

    return `https://www.google.com/maps?q=${lat},${lng}&z=16&output=embed`;
  }, [locationForm.latitud, locationForm.longitud]);

  const filteredStreetSuggestions = useMemo(() => {
    const query = locationForm.calle.trim();

    if (!query) {
      return streetSuggestions.slice(0, 12);
    }

    const normalizedQuery = normalizeCoordinateKeyPart(query);

    return streetSuggestions
      .filter((street) => normalizeCoordinateKeyPart(street).includes(normalizedQuery))
      .slice(0, 12);
  }, [locationForm.calle, streetSuggestions]);

  const hasStreetExactMatch = useMemo(() => {
    const currentStreet = normalizeCoordinateKeyPart(locationForm.calle);

    return getStreetIndex().has(currentStreet);
  }, [locationForm.calle]);

  const coordinateMatch = useMemo(() => {
    const street = locationForm.calle.trim();
    const exteriorNumber = locationForm.numeroExterior.trim();

    if (!street || !exteriorNumber || !hasStreetExactMatch) {
      return null;
    }

    return getCoordinateIndex().get(buildCoordinateLookupKey(street, exteriorNumber)) ?? null;
  }, [hasStreetExactMatch, locationForm.calle, locationForm.numeroExterior]);

  const applyCoordinateMatch = useCallback((match: Record<string, any> | null) => {
    setLocationForm((current) => {
      const nextColonia = match?.colonia != null ? String(match.colonia) : '';
      const nextLocalidad = match?.localidad != null ? String(match.localidad) : '';
      const nextCodigoPostal = match?.codigoPostal != null ? String(match.codigoPostal) : '';
      const nextLatitud = match?.latitud != null ? String(match.latitud) : '';
      const nextLongitud = match?.longitud != null ? String(match.longitud) : '';

      if (
        current.colonia === nextColonia &&
        current.localidad === nextLocalidad &&
        current.codigoPostal === nextCodigoPostal &&
        current.latitud === nextLatitud &&
        current.longitud === nextLongitud
      ) {
        return current;
      }

      return {
        ...current,
        colonia: nextColonia,
        localidad: nextLocalidad,
        codigoPostal: nextCodigoPostal,
        latitud: nextLatitud,
        longitud: nextLongitud,
      };
    });
  }, []);

  useEffect(() => {
    applyCoordinateMatch(coordinateMatch);
  }, [applyCoordinateMatch, coordinateMatch]);

  useEffect(() => {
    setHasMapPreviewError(false);
  }, [mapPreviewUrl]);

  const handleAmenityToggle = useCallback((amenityName: string) => {
    setAmenityDraft((current) => {
      if (amenityName === 'Sin amenidades') {
        return current.includes('Sin amenidades') ? [] : ['Sin amenidades'];
      }

      const next = current.filter((item) => item !== 'Sin amenidades');
      return next.includes(amenityName) ? next.filter((item) => item !== amenityName) : [...next, amenityName];
    });
  }, []);

  const handleSaveGeneral = useCallback(async () => {
    setIsSavingGeneral(true);

    try {
      await submitCommercePhaseUpdate(2, {
        nombreEstablecimiento: generalForm.nombreEstablecimiento.trim(),
        tipo: generalForm.tipo.trim(),
        aforo: Number(generalForm.aforo || 0),
        telefonoPrincipal: generalForm.telefonoPrincipal.trim(),
        descripcionCorta: generalForm.descripcionCorta.trim(),
      });
      const message = 'Informacion general actualizada correctamente.';
      showFeedbackModal('Cambios guardados', message, 'success');
      await loadScreen();
    } catch (error) {
      const authError = error as Error & { status?: number };
      if (authError?.status === 401) {
        await redirectToLogin();
        return;
      }
      const message = getErrorMessage(error);
      showFeedbackModal('No se pudo guardar', message, 'error');
    } finally {
      setIsSavingGeneral(false);
    }
  }, [generalForm, loadScreen, redirectToLogin, showFeedbackModal]);

  const handleSaveLocation = useCallback(async () => {
    setIsSavingLocation(true);

    try {
      await submitCommercePhaseUpdate(3, {
        calle: locationForm.calle.trim(),
        colonia: locationForm.colonia.trim(),
        numeroExterior: locationForm.numeroExterior.trim(),
        numeroInterior: locationForm.numeroInterior.trim(),
        localidad: locationForm.localidad.trim(),
        codigoPostal: locationForm.codigoPostal.trim(),
        latitud: locationForm.latitud.trim() || null,
        longitud: locationForm.longitud.trim() || null,
      });
      const message = 'Ubicacion actualizada correctamente.';
      showFeedbackModal('Ubicacion guardada', message, 'success');
      await loadScreen();
    } catch (error) {
      const authError = error as Error & { status?: number };
      if (authError?.status === 401) {
        await redirectToLogin();
        return;
      }
      const message = getErrorMessage(error);
      showFeedbackModal('No se pudo guardar', message, 'error');
    } finally {
      setIsSavingLocation(false);
    }
  }, [loadScreen, locationForm, redirectToLogin, showFeedbackModal]);

  const handleSaveContact = useCallback(async () => {
    setIsSavingContact(true);

    try {
      await submitCommercePhaseUpdate(4, {
        telefonoNegocio: contactForm.telefonoNegocio.trim(),
        correoNegocio: contactForm.correoNegocio.trim(),
        facebook: contactForm.facebook.trim(),
        instagram: contactForm.instagram.trim(),
        tiktok: contactForm.tiktok.trim(),
      });
      const message = 'Contacto publico actualizado correctamente.';
      showFeedbackModal('Contacto guardado', message, 'success');
      await loadScreen();
    } catch (error) {
      const authError = error as Error & { status?: number };
      if (authError?.status === 401) {
        await redirectToLogin();
        return;
      }
      const message = getErrorMessage(error);
      showFeedbackModal('No se pudo guardar', message, 'error');
    } finally {
      setIsSavingContact(false);
    }
  }, [contactForm, loadScreen, redirectToLogin, showFeedbackModal]);

  const handleSaveAmenities = useCallback(async () => {
    setIsSavingAmenities(true);

    try {
      const payloadAmenities = amenityDraft.length ? amenityDraft : ['Sin amenidades'];
      await submitCommercePhaseUpdate(6, {
        amenidades: payloadAmenities,
      });
      setSelectedAmenities(payloadAmenities);
      setIsAmenityModalOpen(false);
      const message = 'Amenidades actualizadas correctamente.';
      showFeedbackModal('Amenidades guardadas', message, 'success');
      await loadScreen();
    } catch (error) {
      const authError = error as Error & { status?: number };
      if (authError?.status === 401) {
        await redirectToLogin();
        return;
      }
      const message = getErrorMessage(error);
      showFeedbackModal('No se pudo guardar', message, 'error');
    } finally {
      setIsSavingAmenities(false);
    }
  }, [amenityDraft, loadScreen, redirectToLogin, showFeedbackModal]);

  const handlePickLogo = useCallback(async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });

      if (result.canceled || !result.assets?.length) {
        return;
      }

      const asset = result.assets[0];
      const extension = asset.fileName?.split('.').pop()?.toLowerCase() || 'jpg';

      setSelectedLogo({
        uri: asset.uri,
        fileName: asset.fileName || `logo-negocio.${extension}`,
        mimeType: asset.mimeType || `image/${extension === 'jpg' ? 'jpeg' : extension}`,
        file: 'file' in asset ? asset.file ?? null : null,
      });
    } catch (error) {
      showFeedbackModal('No fue posible abrir tu galeria', getErrorMessage(error), 'error');
    }
  }, [showFeedbackModal]);

  const handleSaveLogo = useCallback(async () => {
    if (!selectedLogo) {
      return;
    }

    setIsSavingLogo(true);

    try {
      await submitCommercePhaseUpdate(
        2,
        {
          nombreEstablecimiento: establishment?.nombre_est || generalForm.nombreEstablecimiento.trim(),
          tipo: establishment?.tipo?.nombre || generalForm.tipo.trim(),
          aforo: Number(establishment?.aforo ?? generalForm.aforo ?? 0),
          descripcionCorta: establishment?.descripcion || generalForm.descripcionCorta.trim(),
          telefonoPrincipal: establishment?.contacto?.telefono || generalForm.telefonoPrincipal.trim(),
        },
        {
          logo:
            Platform.OS === 'web' && selectedLogo.file
              ? selectedLogo.file
              : {
                  uri: selectedLogo.uri,
                  name: selectedLogo.fileName,
                  type: selectedLogo.mimeType,
                },
        }
      );
      setSelectedLogo(null);
      const message = 'Logo actualizado correctamente.';
      showFeedbackModal('Logo guardado', message, 'success');
      await loadScreen();
    } catch (error) {
      const authError = error as Error & { status?: number };
      if (authError?.status === 401) {
        await redirectToLogin();
        return;
      }
      const message = getErrorMessage(error);
      showFeedbackModal('No se pudo guardar el logo', message, 'error');
    } finally {
      setIsSavingLogo(false);
    }
  }, [establishment, generalForm, loadScreen, redirectToLogin, selectedLogo, showFeedbackModal]);

  if (isLoading || !commerceUser) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ImageBackground
          source={require('@/assets/img/fondos/fondo.png')}
          resizeMode="cover"
          style={styles.background}>
          <View style={styles.loaderCard}>
            <ActivityIndicator color={NezaPalette.primary} size="large" />
            <ThemedText style={styles.loaderText}>Cargando negocio...</ThemedText>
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
          <CommerceScreenShell activeRoute="/comercio/negocio" isClosingSession={isClosingSession} onLogout={handleCommerceLogout} user={commerceUser}>
            <View style={styles.heroCard}>
              <ThemedText style={styles.heroEyebrow}>Mi negocio</ThemedText>
              <ThemedText style={styles.heroTitle}>Edita la informacion principal de tu establecimiento</ThemedText>
              <ThemedText style={styles.heroCopy}>
                Cada bloque funciona como un formulario independiente para que actualices solo la parte que necesites.
              </ThemedText>
            </View>

            <SectionCard eyebrow="Informacion general" title="Datos base del negocio">
              <View style={styles.completeBadge}>
                <ThemedText style={styles.completeBadgeText}>Completo</ThemedText>
              </View>
              <Field
                label="Nombre del establecimiento"
                onChange={(value) => setGeneralForm((current) => ({ ...current, nombreEstablecimiento: value }))}
                value={generalForm.nombreEstablecimiento}
              />
              <Field
                label="Tipo de negocio"
                onChange={(value) => setGeneralForm((current) => ({ ...current, tipo: value }))}
                value={generalForm.tipo}
              />
              {businessTypes.length ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                  {businessTypes.map((item) => (
                    <Pressable
                      key={item}
                      onPress={() => setGeneralForm((current) => ({ ...current, tipo: item }))}
                      style={[styles.typeChip, generalForm.tipo === item ? styles.typeChipActive : null]}>
                      <ThemedText style={[styles.typeChipText, generalForm.tipo === item ? styles.typeChipTextActive : null]}>
                        {item}
                      </ThemedText>
                    </Pressable>
                  ))}
                </ScrollView>
              ) : null}
              <Field
                label="Aforo"
                onChange={(value) => setGeneralForm((current) => ({ ...current, aforo: value }))}
                value={generalForm.aforo}
              />
              <Field
                label="Telefono principal"
                onChange={(value) => setGeneralForm((current) => ({ ...current, telefonoPrincipal: value }))}
                value={generalForm.telefonoPrincipal}
              />
              <Field
                label="Descripcion corta"
                multiline
                onChange={(value) => setGeneralForm((current) => ({ ...current, descripcionCorta: value }))}
                value={generalForm.descripcionCorta}
              />
              <Pressable disabled={isSavingGeneral} onPress={handleSaveGeneral} style={styles.primaryButton}>
                <ThemedText style={styles.primaryButtonText}>
                  {isSavingGeneral ? 'Guardando...' : 'Guardar informacion'}
                </ThemedText>
              </Pressable>
            </SectionCard>

            <SectionCard eyebrow="Ubicacion" title="Direccion del establecimiento">
              <Field
                label="Calle"
                onChange={(value) => {
                  setLocationForm((current) => ({ ...current, calle: value }));
                  setShowStreetSuggestions(true);
                }}
                value={locationForm.calle}
              />
              {showStreetSuggestions && filteredStreetSuggestions.length ? (
                <View style={styles.suggestionCard}>
                  {filteredStreetSuggestions.map((street) => (
                    <Pressable
                      key={street}
                      onPress={() => {
                        setLocationForm((current) => ({ ...current, calle: street }));
                        setShowStreetSuggestions(false);
                      }}
                      style={styles.suggestionItem}>
                      <ThemedText style={styles.suggestionText}>{street}</ThemedText>
                    </Pressable>
                  ))}
                </View>
              ) : null}
              <ThemedText style={styles.helperText}>
                Selecciona una calle de la lista y despues escribe el numero exterior para autollenar colonia, localidad, codigo postal y coordenadas.
              </ThemedText>
              <Field
                label="Numero"
                onChange={(value) => setLocationForm((current) => ({ ...current, numeroExterior: value }))}
                value={locationForm.numeroExterior}
              />
              <Field
                label="Colonia"
                onChange={(value) => setLocationForm((current) => ({ ...current, colonia: value }))}
                value={locationForm.colonia}
              />
              <Field
                label="Numero interior"
                onChange={(value) => setLocationForm((current) => ({ ...current, numeroInterior: value }))}
                value={locationForm.numeroInterior}
              />
              <Field
                label="Localidad"
                onChange={(value) => setLocationForm((current) => ({ ...current, localidad: value }))}
                value={locationForm.localidad}
              />
              <Field
                label="Codigo postal"
                onChange={(value) => setLocationForm((current) => ({ ...current, codigoPostal: value }))}
                value={locationForm.codigoPostal}
              />
              <Field
                label="Latitud"
                editable={false}
                onChange={(value) => setLocationForm((current) => ({ ...current, latitud: value }))}
                value={locationForm.latitud}
              />
              <Field
                label="Longitud"
                editable={false}
                onChange={(value) => setLocationForm((current) => ({ ...current, longitud: value }))}
                value={locationForm.longitud}
              />
              <ThemedText style={styles.helperText}>
                {coordinateMatch
                  ? 'Colonia, localidad, codigo postal y coordenadas rellenados automaticamente desde coordenadas.json.'
                  : 'Selecciona una calle valida y agrega el numero exterior para ubicar el negocio automaticamente.'}
              </ThemedText>
              <View style={styles.mapFrame}>
                {mapPreviewUrl ? (
                  hasMapPreviewError ? (
                    <View style={styles.mapPlaceholder}>
                      <ThemedText style={styles.mapPlaceholderText}>
                        No fue posible cargar la vista previa del mapa.
                      </ThemedText>
                    </View>
                  ) : Platform.OS === 'web' ? (
                    <iframe
                      title="Vista previa del mapa del negocio"
                      src={mapPreviewUrl}
                      style={styles.mapIframe as never}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  ) : (
                    <WebView
                      source={{ uri: mapPreviewUrl }}
                      style={styles.mapWebView}
                      scrollEnabled={false}
                      javaScriptEnabled
                      domStorageEnabled
                      onError={() => setHasMapPreviewError(true)}
                      onHttpError={() => setHasMapPreviewError(true)}
                    />
                  )
                ) : (
                  <View style={styles.mapPlaceholder}>
                    <ThemedText style={styles.mapPlaceholderText}>Sin vista previa del mapa</ThemedText>
                  </View>
                )}
              </View>
              <Pressable disabled={isSavingLocation} onPress={handleSaveLocation} style={styles.primaryButton}>
                <ThemedText style={styles.primaryButtonText}>
                  {isSavingLocation ? 'Guardando...' : 'Guardar ubicacion'}
                </ThemedText>
              </Pressable>
            </SectionCard>

            <SectionCard eyebrow="Contacto publico" title="Redes y medios de contacto">
              <Field
                label="Correo del negocio"
                onChange={(value) => setContactForm((current) => ({ ...current, correoNegocio: value }))}
                value={contactForm.correoNegocio}
              />
              <Field
                label="Telefono del negocio"
                onChange={(value) => setContactForm((current) => ({ ...current, telefonoNegocio: value }))}
                value={contactForm.telefonoNegocio}
              />
              <Field
                label="Facebook"
                onChange={(value) => setContactForm((current) => ({ ...current, facebook: value }))}
                value={contactForm.facebook}
              />
              <Field
                label="Instagram"
                onChange={(value) => setContactForm((current) => ({ ...current, instagram: value }))}
                value={contactForm.instagram}
              />
              <Field
                label="TikTok"
                onChange={(value) => setContactForm((current) => ({ ...current, tiktok: value }))}
                value={contactForm.tiktok}
              />
              <Pressable disabled={isSavingContact} onPress={handleSaveContact} style={styles.primaryButton}>
                <ThemedText style={styles.primaryButtonText}>
                  {isSavingContact ? 'Guardando...' : 'Guardar contacto'}
                </ThemedText>
              </Pressable>
            </SectionCard>

            <SectionCard eyebrow="Identidad visual" title="Logo y estado del perfil">
              <View style={styles.logoRow}>
                {selectedLogo ? (
                  <Image source={{ uri: selectedLogo.uri }} style={styles.logoImage} />
                ) : establishment?.logo ? (
                  <Image source={{ uri: resolveFileUrl(establishment.logo) }} style={styles.logoImage} />
                ) : (
                  <View style={styles.logoFallback}>
                    <ThemedText style={styles.logoFallbackText}>
                      {(establishment?.nombre_est || 'NG').slice(0, 2).toUpperCase()}
                    </ThemedText>
                  </View>
                )}
                <View style={styles.logoCopy}>
                  <ThemedText style={styles.logoTitle}>{establishment?.nombre_est || 'Sin negocio'}</ThemedText>
                  <ThemedText style={styles.logoSubtitle}>
                    {selectedLogo
                      ? 'Vista previa lista para guardarse.'
                      : establishment?.logo
                        ? 'Logo cargado y perfil publico visible.'
                        : 'Sin logo cargado por ahora.'}
                  </ThemedText>
                </View>
              </View>
              <ThemedText style={styles.helperText}>
                Elige una imagen cuadrada o recortala durante la seleccion para que el logo se vea mejor.
              </ThemedText>
              <View style={styles.logoActions}>
                <Pressable disabled={isSavingLogo} onPress={handlePickLogo} style={styles.secondaryButton}>
                  <ThemedText style={styles.secondaryButtonText}>
                    {selectedLogo ? 'Cambiar seleccion' : establishment?.logo ? 'Cambiar logo' : 'Elegir logo'}
                  </ThemedText>
                </Pressable>
                <Pressable
                  disabled={isSavingLogo || !selectedLogo}
                  onPress={handleSaveLogo}
                  style={[styles.primaryButton, !selectedLogo ? styles.primaryButtonDisabled : null]}>
                  <ThemedText style={styles.primaryButtonText}>
                    {isSavingLogo ? 'Guardando...' : 'Guardar logo'}
                  </ThemedText>
                </Pressable>
              </View>
            </SectionCard>

            <SectionCard eyebrow="Amenidades" title="Servicios del establecimiento">
              <View style={styles.amenitiesWrap}>
                {(selectedAmenities.length ? selectedAmenities : ['Sin amenidades']).map((item) => (
                  <View key={item} style={styles.amenityChip}>
                    <ThemedText style={styles.amenityChipText}>{item}</ThemedText>
                  </View>
                ))}
              </View>
              <ThemedText style={styles.helperText}>
                Usa el boton para agregar o quitar amenidades. Si no cuentas con ninguna, puedes dejar `Sin amenidades`.
              </ThemedText>
              <Pressable
                onPress={() => {
                  setAmenityDraft(selectedAmenities.length ? selectedAmenities : ['Sin amenidades']);
                  setIsAmenityModalOpen(true);
                }}
                style={styles.primaryButton}>
                <ThemedText style={styles.primaryButtonText}>Agregar o quitar</ThemedText>
              </Pressable>
            </SectionCard>
          </CommerceScreenShell>
        </ScrollView>
        <CommerceBottomBar activeRoute="/comercio/negocio" />
      </ImageBackground>

      <Modal animationType="fade" transparent visible={isAmenityModalOpen} onRequestClose={() => setIsAmenityModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <ThemedText style={styles.sectionEyebrow}>Amenidades</ThemedText>
            <ThemedText style={styles.sectionTitle}>Selecciona las amenidades del negocio</ThemedText>
            <ScrollView style={styles.modalList} showsVerticalScrollIndicator={false}>
              {['Sin amenidades', ...amenityOptions].map((item) => {
                const isSelected = amenityDraft.includes(item);

                return (
                  <Pressable
                    key={item}
                    onPress={() => handleAmenityToggle(item)}
                    style={[styles.modalOption, isSelected ? styles.modalOptionActive : null]}>
                    <ThemedText style={[styles.modalOptionText, isSelected ? styles.modalOptionTextActive : null]}>
                      {item}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </ScrollView>
            <View style={styles.modalActions}>
              <Pressable onPress={() => setIsAmenityModalOpen(false)} style={styles.secondaryButton}>
                <ThemedText style={styles.secondaryButtonText}>Cancelar</ThemedText>
              </Pressable>
              <Pressable disabled={isSavingAmenities} onPress={handleSaveAmenities} style={styles.primaryButton}>
                <ThemedText style={styles.primaryButtonText}>
                  {isSavingAmenities ? 'Guardando...' : 'Guardar amenidades'}
                </ThemedText>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal animationType="fade" transparent visible={feedbackModal.visible} onRequestClose={hideFeedbackModal}>
        <View style={styles.modalBackdrop}>
          <View style={styles.feedbackCard}>
            <View
              style={[
                styles.feedbackIconWrap,
                feedbackModal.tone === 'success'
                  ? styles.feedbackIconSuccess
                  : feedbackModal.tone === 'error'
                    ? styles.feedbackIconError
                    : styles.feedbackIconInfo,
              ]}>
              <ThemedText style={styles.feedbackIconText}>
                {feedbackModal.tone === 'success' ? 'OK' : feedbackModal.tone === 'error' ? '!' : 'i'}
              </ThemedText>
            </View>
            <ThemedText style={styles.feedbackTitle}>{feedbackModal.title}</ThemedText>
            <ThemedText style={styles.feedbackMessage}>{feedbackModal.message}</ThemedText>
            <Pressable onPress={hideFeedbackModal} style={[styles.primaryButton, styles.feedbackButton]}>
              <ThemedText style={styles.primaryButtonText}>Entendido</ThemedText>
            </Pressable>
          </View>
        </View>
      </Modal>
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
  loaderCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 24,
  },
  loaderText: {
    color: '#6F5E63',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  },
  heroCard: {
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.92)',
    padding: 20,
  },
  heroEyebrow: {
    color: NezaPalette.gold,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.3,
  },
  heroTitle: {
    marginTop: 8,
    color: NezaPalette.text,
    fontSize: 22,
    lineHeight: 30,
    fontWeight: '900',
  },
  heroCopy: {
    marginTop: 10,
    color: '#6F6166',
    fontSize: 14,
    lineHeight: 24,
  },
  sectionCard: {
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.92)',
    padding: 20,
  },
  sectionEyebrow: {
    color: NezaPalette.gold,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  sectionTitle: {
    marginTop: 8,
    color: NezaPalette.text,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '900',
  },
  sectionBody: {
    marginTop: 14,
    gap: 12,
  },
  completeBadge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    backgroundColor: '#E7F8ED',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  completeBadgeText: {
    color: '#1F5A34',
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '800',
  },
  fieldWrap: {
    gap: 6,
  },
  fieldLabel: {
    color: '#4B3940',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  fieldInput: {
    minHeight: 50,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EADDE2',
    backgroundColor: '#FCF9F8',
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: NezaPalette.text,
    fontSize: 15,
    lineHeight: 20,
  },
  fieldInputDisabled: {
    backgroundColor: '#F3EEF0',
    color: '#7D6E74',
  },
  fieldInputMultiline: {
    minHeight: 92,
    textAlignVertical: 'top',
  },
  chipRow: {
    gap: 8,
  },
  typeChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E6D4DA',
    backgroundColor: '#FFF8FA',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  typeChipActive: {
    borderColor: NezaPalette.primary,
    backgroundColor: '#FFF1F5',
  },
  typeChipText: {
    color: '#6F6166',
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '700',
  },
  typeChipTextActive: {
    color: NezaPalette.primary,
  },
  helperText: {
    color: '#75666D',
    fontSize: 13,
    lineHeight: 22,
  },
  suggestionCard: {
    overflow: 'hidden',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EADDE2',
    backgroundColor: NezaPalette.white,
  },
  suggestionItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3E5EA',
  },
  suggestionText: {
    color: NezaPalette.text,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '600',
  },
  mapFrame: {
    overflow: 'hidden',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EADDE2',
    backgroundColor: '#FFF8FA',
    minHeight: 220,
  },
  mapIframe: {
    width: '100%',
    height: 220,
    borderWidth: 0,
  },
  mapWebView: {
    width: '100%',
    height: 220,
  },
  mapPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 220,
    paddingHorizontal: 18,
  },
  mapPlaceholderText: {
    color: '#6F6166',
    fontSize: 14,
    lineHeight: 20,
  },
  logoRow: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'center',
  },
  logoImage: {
    width: 72,
    height: 72,
    borderRadius: 22,
  },
  logoFallback: {
    width: 72,
    height: 72,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: NezaPalette.primary,
  },
  logoFallbackText: {
    color: NezaPalette.white,
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '900',
  },
  logoCopy: {
    flex: 1,
    gap: 4,
  },
  logoTitle: {
    color: NezaPalette.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '900',
  },
  logoSubtitle: {
    color: '#6F6166',
    fontSize: 14,
    lineHeight: 22,
  },
  logoActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  amenitiesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  amenityChip: {
    borderRadius: 999,
    backgroundColor: '#FFF1F5',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  amenityChipText: {
    color: NezaPalette.primary,
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '700',
  },
  primaryButton: {
    alignSelf: 'flex-start',
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
    paddingHorizontal: 18,
  },
  primaryButtonDisabled: {
    opacity: 0.45,
  },
  primaryButtonText: {
    color: NezaPalette.white,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(42,24,32,0.55)',
    paddingHorizontal: 18,
    paddingVertical: 28,
    justifyContent: 'center',
  },
  modalCard: {
    maxHeight: '85%',
    borderRadius: 28,
    backgroundColor: NezaPalette.white,
    padding: 20,
  },
  feedbackCard: {
    borderRadius: 28,
    backgroundColor: NezaPalette.white,
    paddingHorizontal: 24,
    paddingVertical: 28,
    alignItems: 'center',
    gap: 14,
  },
  feedbackIconWrap: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedbackIconSuccess: {
    backgroundColor: '#E8F7EE',
  },
  feedbackIconError: {
    backgroundColor: '#FFF0F3',
  },
  feedbackIconInfo: {
    backgroundColor: '#F4EFD9',
  },
  feedbackIconText: {
    color: NezaPalette.primary,
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '900',
  },
  feedbackTitle: {
    color: NezaPalette.text,
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '900',
    textAlign: 'center',
  },
  feedbackMessage: {
    color: '#5A4A50',
    fontSize: 15,
    lineHeight: 24,
    textAlign: 'center',
  },
  feedbackButton: {
    alignSelf: 'center',
  },
  modalList: {
    marginTop: 16,
  },
  modalOption: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EEE1E6',
    backgroundColor: '#FBF8F9',
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 10,
  },
  modalOptionActive: {
    borderColor: '#D9A8B9',
    backgroundColor: '#FFF3F7',
  },
  modalOptionText: {
    color: '#514148',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
  modalOptionTextActive: {
    color: NezaPalette.primary,
  },
  modalActions: {
    marginTop: 14,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  secondaryButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D8C4CB',
    paddingHorizontal: 18,
  },
  secondaryButtonText: {
    color: '#4B3940',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
  },
});
