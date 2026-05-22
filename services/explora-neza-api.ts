import { Platform } from 'react-native';

import {
  API_URL,
  COMMERCE_LOGIN_API_URL,
  COMMERCE_LOGOUT_API_URL,
  USER_LOGIN_API_URL,
  USER_LOGOUT_API_URL,
  USER_ME_API_URL,
  USER_REGISTER_API_URL,
  resolveFileUrl,
} from '@/constants/config';

export type HomeArticle = {
  id: number | string;
  slug: string;
  title: string;
  image: string;
  eyebrow: string;
  summary: string;
  gallery: string[];
  dateLabel: string;
  cta: string;
  status: number;
};

export type HomeEvent = {
  id: number | string;
  title: string;
  image: string;
  category: string;
  status: number;
};

export type EventCategory = {
  id: number | string;
  name: string;
};

export type EventSummary = {
  id: number | string;
  slug: string;
  title: string;
  image: string;
  categoryId: number | string | null;
  category: string;
  date: string;
  time: string;
  location: string;
  isFeatured: boolean;
  status: number;
};

export type EventDetail = {
  id: number | string;
  slug: string;
  title: string;
  image: string;
  category: string;
  categoryId: number | string | null;
  about: string;
  dateLabel: string;
  timeLabel: string;
  location: string;
  interestedCount: number;
  isFeatured: boolean;
  latitude: number | null;
  longitude: number | null;
};

export type HomeUser = {
  name: string;
  profilePhotoUrl: string;
};

export type AuthUser = {
  id?: number | string;
  name: string;
  email: string;
  phone: string;
  role: string;
  profilePhotoUrl: string;
  raw: any;
};

export type LoginResult = {
  token: string;
  user: AuthUser;
};

export type RegisterUserPayload = {
  nombre_p: string;
  app_p: string;
  apm_p?: string | null;
  telefono: string;
  email: string;
  password: string;
  password_confirmation: string;
};

export type HistoricalFact = {
  id: number | string;
  title: string;
  category: string;
  image: string;
  status: number;
};

export type HistoricalTimeline = {
  id: number | string;
  title: string;
  description: string;
  beforeImage: string;
  afterImage: string;
  order: number;
  status: number;
};

export type HistoricalSource = {
  title: string;
  description: string;
  url: string;
};

export type HistoricalFactDetail = {
  id: number | string;
  type: string;
  dateLabel: string;
  title: string;
  cover: string;
  introduction: string;
  development: string[];
  developmentHtml: string;
  gallery: string[];
  sources: HistoricalSource[];
};

export type CouponBusiness = {
  id: number | string | null;
  name: string;
  type: string;
  logoUrl: string;
};

export type Coupon = {
  id: number | string;
  title: string;
  description: string;
  discountType: string;
  discountValue: number;
  stock: number;
  startsAt: string;
  expiresAt: string;
  terms: string;
  business: CouponBusiness;
};

export type SavedCouponStatus = 'claimed' | 'redeemed' | 'expired';

export type SavedCoupon = {
  id: number | string;
  uniqueCode: string;
  claimedAt: string;
  redeemedAt: string;
  status: SavedCouponStatus;
  coupon: Coupon;
};

export type GastronomicRoute = {
  id: number | string;
  name: string;
  description: string;
};

export type PassportStats = {
  visitedCount: number;
  totalCount: number;
  progressPercentage: number;
  completed: boolean;
  completedAt: string;
};

export type PassportStamp = {
  establishmentId: number | string;
  name: string;
  detail: string;
  status: string;
  logoUrl: string;
};

export type PassportData = {
  route: GastronomicRoute | null;
  stats: PassportStats;
  stamps: PassportStamp[];
};

export type CommercePassportQrSession = {
  establishment?: {
    nombre_est?: string;
    logo?: string;
  } | null;
  route?: {
    nombre?: string;
  } | null;
  qr?: {
    token?: string;
    expires_at?: string;
    expires_in_seconds?: number | string;
  } | null;
};

export type CommerceManagedCouponStatus = 'active' | 'draft' | 'expired';

export type CommerceManagedCoupon = {
  id: number | string | null;
  title: string;
  category: string;
  discountType: 'percentage' | 'fixed';
  discountValue: string;
  stock: string;
  redeemed: number;
  claimed: number;
  status: CommerceManagedCouponStatus;
  startsAt: string;
  expiresAt: string;
  description: string;
  terms: string;
  highlight: string;
};

export type CommerceCouponRedemption = {
  id: number | string;
  uniqueCode: string;
  redeemedAt: string;
  user: {
    name: string;
    email: string;
    telefono: string;
  };
};

export type CommerceCouponRedeemResult = {
  message: string;
};

export type CommerceCouponSavePayload = {
  id?: number | string | null;
  title: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  stock: number;
  startsAt?: string | null;
  expiresAt?: string | null;
  description?: string | null;
  terms?: string | null;
  isActive: boolean;
};

export function getErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'No fue posible conectar con la API.';
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const responseText = await response.text();
  let data: any = null;

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = responseText;
    }
  }

  if (!response.ok) {
    const validationMessage =
      data && typeof data === 'object' && data.errors
        ? Object.values(data.errors).flat().find(Boolean)
        : null;

    throw new Error(
      (typeof validationMessage === 'string' && validationMessage) ||
        (typeof data?.message === 'string' && data.message) ||
        `Request failed with status ${response.status}`
    );
  }

  return data as T;
}

function formatDate(value?: string | null) {
  if (!value) {
    return 'Fecha por definir';
  }

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function normalizeHistoricalSources(data: any): HistoricalSource[] {
  const sourceList = data?.fuentes || data?.referencias || data?.sources;

  if (!Array.isArray(sourceList)) {
    return [];
  }

  return sourceList
    .map((item) => {
      if (typeof item === 'string') {
        return {
          title: item,
          description: '',
          url: '',
        };
      }

      return {
        title: item?.titulo || item?.title || item?.nombre || 'Fuente',
        description: item?.descripcion || item?.description || '',
        url: item?.url || item?.link || '',
      };
    })
    .filter((item) => item.title || item.description || item.url);
}

function normalizeHistoricalGallery(data: any): string[] {
  if (!Array.isArray(data?.galeria)) {
    return [];
  }

  return data.galeria
    .map((item: any) => {
      if (typeof item === 'string') {
        return resolveFileUrl(item);
      }

      return resolveFileUrl(item?.imagen_url || item?.image_path || item?.imagen);
    })
    .filter(Boolean)
    .slice(0, 5);
}

function normalizeHistoricalFactDetail(data: any): HistoricalFactDetail {
  const development = Array.isArray(data?.desarrollo)
    ? data.desarrollo
        .map((item: any) => (typeof item === 'string' ? item.trim() : ''))
        .filter(Boolean)
    : [];

  const developmentHtml =
    typeof data?.desarrollo === 'string' ? String(data.desarrollo).trim() : '';

  return {
    id: data?.id ?? '',
    type: data?.tipo || 'Dato historico',
    dateLabel: formatDate(data?.fecha || data?.fecha_publicacion),
    title: data?.titulo || data?.title || 'Sin titulo',
    cover: resolveFileUrl(data?.portada_url || data?.portada || data?.cover_image),
    introduction: data?.introduccion || data?.resumen_corto || data?.introduction || '',
    development,
    developmentHtml,
    gallery: normalizeHistoricalGallery(data),
    sources: normalizeHistoricalSources(data),
  };
}

export async function getNoticias(): Promise<HomeArticle[]> {
  const data = await fetchJson<any[]>(`${API_URL}/noticias`);

  if (!Array.isArray(data)) {
    return [];
  }

  return data.map((item) => ({
    id: item.id,
    slug: item.slug || String(item.id),
    title: item.titulo || 'Sin titulo',
    image: item.portada_url || '',
    eyebrow: item.subtitulo || 'NOTICIA',
    summary: item.resumen || 'Sin resumen disponible.',
    gallery:
      Array.isArray(item.galeria_urls) && item.galeria_urls.length
        ? item.galeria_urls
        : [item.portada_url].filter(Boolean),
    dateLabel: formatDate(item.fecha_publicacion),
    cta: item.cta || '',
    status: Number(item.estatus ?? 0),
  }));
}

export async function getNoticiaBySlug(slug: string) {
  const noticias = await getNoticias();
  return noticias.find((item) => item.slug === slug) ?? null;
}

export async function getEventos(): Promise<HomeEvent[]> {
  const data = await fetchJson<any[]>(`${API_URL}/eventos`);

  if (!Array.isArray(data)) {
    return [];
  }

  return data.filter(isUpcomingEvent).map((item) => ({
    id: item.id,
    title: item.titulo || 'Evento sin titulo',
    image: item.portada_url || '',
    category: item.categoria?.nombre || 'Evento',
    status: Number(item.estatus ?? 0),
  }));
}

function formatEventDate(value?: string | null) {
  if (!value) {
    return 'Fecha por confirmar';
  }

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date
    .toLocaleDateString('es-MX', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    .replace(/ de (\d{4})$/, ' del $1');
}

function formatEventTime(value?: string | null) {
  return value ? String(value).slice(0, 5) : 'Hora por confirmar';
}

function parseEventDateTime(value?: string | null, time?: string | null) {
  if (!value) {
    return null;
  }

  const normalizedTime = time ? String(time).slice(0, 8) : '23:59:59';
  const parsed = new Date(`${value}T${normalizedTime}`);

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed;
}

function isUpcomingEvent(item: any) {
  const eventDate = parseEventDateTime(item?.fecha, item?.hora);

  if (!eventDate) {
    return true;
  }

  return eventDate.getTime() >= Date.now();
}

function formatEventLocation(item: any) {
  return [item?.calle, item?.numero, item?.colonia].filter(Boolean).join(', ');
}

function normalizeCoordinates(item: any) {
  const latitude = Number(item?.latitud);
  const longitude = Number(item?.longitud);

  return {
    latitude: Number.isFinite(latitude) ? latitude : null,
    longitude: Number.isFinite(longitude) ? longitude : null,
  };
}

function normalizeEventSummary(item: any): EventSummary {
  return {
    id: item.id,
    slug: item.slug || String(item.id),
    title: item.titulo || 'Evento sin titulo',
    image: resolveFileUrl(item.portada_url || item.portada),
    categoryId: item.category_id ?? item.categoria?.id ?? null,
    category: item.categoria?.nombre || 'Evento turistico',
    date: formatEventDate(item.fecha),
    time: formatEventTime(item.hora),
    location: formatEventLocation(item),
    isFeatured: Boolean(item.is_destacado),
    status: Number(item.estatus ?? 0),
  };
}

function normalizeEventDetail(item: any): EventDetail {
  const coordinates = normalizeCoordinates(item);

  return {
    id: item.id,
    slug: item.slug || String(item.id),
    title: item.titulo || 'Evento sin titulo',
    image: resolveFileUrl(item.portada_url || item.portada),
    category: item.categoria?.nombre || 'Evento turistico',
    categoryId: item.category_id ?? item.categoria?.id ?? null,
    about: item.acerca || 'Sin descripcion disponible.',
    dateLabel: formatEventDate(item.fecha),
    timeLabel: formatEventTime(item.hora),
    location: formatEventLocation(item),
    interestedCount: Number.parseInt(item.interested_count ?? 0, 10) || 0,
    isFeatured: Boolean(item.is_destacado),
    latitude: coordinates.latitude,
    longitude: coordinates.longitude,
  };
}

export async function getEventCategories(): Promise<EventCategory[]> {
  const data = await fetchJson<any[]>(`${API_URL}/eventos/categorias`);

  if (!Array.isArray(data)) {
    return [];
  }

  return data.map((item) => ({
    id: item.id,
    name: item.nombre || 'Categoria',
  }));
}

export async function getEventSummaries(): Promise<EventSummary[]> {
  const data = await fetchJson<any[]>(`${API_URL}/eventos`);

  if (!Array.isArray(data)) {
    return [];
  }

  return data.filter(isUpcomingEvent).map(normalizeEventSummary);
}

export async function getEventById(id: string | number): Promise<EventDetail | null> {
  const data = await fetchJson<any>(`${API_URL}/eventos/${id}`);

  if (!data) {
    return null;
  }

  return normalizeEventDetail(data);
}

function getAttendanceStorageKey(eventId: string | number) {
  return `evento_attendance_${eventId}`;
}

const VISITOR_ID_STORAGE_KEY = 'visitor_id';
const USER_AUTH_TOKEN_KEYS = ['user_auth_token', 'auth_token'];
const USER_AUTH_USER_KEYS = ['user_auth_user', 'auth_user'];
const COMMERCE_AUTH_TOKEN_KEYS = ['commerce_auth_token'];
const COMMERCE_AUTH_USER_KEYS = ['commerce_auth_user'];
const COMMERCE_ME_API_URL = `${API_URL}/auth/comercios/me`;
const COMMERCE_COUPONS_API_URL = `${API_URL}/auth/comercios/cupones`;
const COMMERCE_COUPON_REDEEM_API_URL = `${COMMERCE_COUPONS_API_URL}/redimir`;
const COMMERCE_PROFILE_API_URL = `${API_URL}/auth/comercios/profile`;
const COMMERCE_USER_PROFILE_API_URL = `${API_URL}/auth/comercios/user-profile`;
const USER_PROFILE_API_URL = `${API_URL}/auth/usuarios/profile`;
const COMMERCE_REGISTRATION_API_URL = `${API_URL}/auth/comercios/registro-establecimiento`;
const COMMERCE_GALLERY_API_URL = `${API_URL}/auth/comercios/galeria/fotos`;
const COMMERCE_TYPES_API_URL = `${API_URL}/tipos`;
const COMMERCE_AMENITIES_API_URL = `${API_URL}/amenidades`;
const COMMERCE_VISIBILITY_API_URL = `${API_URL}/auth/comercios/visibility`;
export const USER_SESSION_UPDATED_EVENT = 'app-user-updated';
export const COMMERCE_SESSION_UPDATED_EVENT = 'app-commerce-updated';
const sessionSubscribers = new Set<() => void>();
const memoryStorage = new Map<string, string>();
type NativeUploadFile = {
  uri: string;
  name: string;
  type: string;
};
type UploadFileValue = File | Blob | NativeUploadFile;

async function getStoredValue(key: string) {
  if (Platform.OS === 'web') {
    return window.localStorage.getItem(key);
  }

  return memoryStorage.get(key) ?? null;
}

async function setStoredValue(key: string, value: string) {
  if (Platform.OS === 'web') {
    window.localStorage.setItem(key, value);
    return;
  }

  memoryStorage.set(key, value);
}

async function removeStoredValue(key: string) {
  if (Platform.OS === 'web') {
    window.localStorage.removeItem(key);
    return;
  }

  memoryStorage.delete(key);
}

async function getFirstStoredValue(keys: string[]) {
  for (const key of keys) {
    const value = await getStoredValue(key);
    if (value) {
      return value;
    }
  }

  return null;
}

async function setStoredJson(key: string, value: unknown) {
  await setStoredValue(key, JSON.stringify(value));
}

async function getFirstStoredJson<T>(keys: string[]) {
  const raw = await getFirstStoredValue(keys);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function dispatchSessionEvent(eventName: string) {
  sessionSubscribers.forEach((listener) => listener());

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.dispatchEvent(new Event(eventName));
  }
}

export function subscribeSessionChange(listener: () => void) {
  sessionSubscribers.add(listener);

  return () => {
    sessionSubscribers.delete(listener);
  };
}

function normalizeAuthUser(data: any): AuthUser {
  const fullName =
    [data?.nombre_p, data?.app_p, data?.apm_p].filter(Boolean).join(' ') ||
    data?.name ||
    data?.nombre ||
    data?.email ||
    'Explorador';

  return {
    id: data?.id,
    name: fullName,
    email: data?.email || '',
    phone: data?.telefono || '',
    role: data?.role?.nombre || data?.role || 'Usuario',
    profilePhotoUrl: resolveFileUrl(data?.foto_perfil),
    raw: data,
  };
}

function normalizeAuthToken(data: any) {
  return data?.token || data?.access_token || data?.accessToken || data?.plainTextToken || '';
}

async function getVisitorId() {
  const storedVisitorId = await getStoredValue(VISITOR_ID_STORAGE_KEY);

  if (storedVisitorId) {
    return storedVisitorId;
  }

  const nextVisitorId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `visitor-${Date.now()}-${Math.random().toString(16).slice(2)}`;

  await setStoredValue(VISITOR_ID_STORAGE_KEY, nextVisitorId);
  return nextVisitorId;
}

export async function hasMarkedEventAttendance(eventId: string | number) {
  if (!eventId) {
    return false;
  }

  return (await getStoredValue(getAttendanceStorageKey(eventId))) === '1';
}

export async function rememberEventAttendance(eventId: string | number) {
  if (!eventId) {
    return;
  }

  await setStoredValue(getAttendanceStorageKey(eventId), '1');
}

export async function markEventAttendance(eventId: string | number) {
  const visitorId = await getVisitorId();
  const response = await fetchJson<any>(`${API_URL}/eventos/${eventId}/asistire`, {
    method: 'POST',
    body: JSON.stringify({
      visitor_id: visitorId,
    }),
  });

  return {
    interestedCount: Number.parseInt(response?.interested_count ?? 0, 10) || 0,
    alreadyMarked: Boolean(response?.already_marked),
    message: response?.message || 'Asistencia registrada.',
  };
}

export async function getCurrentUser(token?: string | null): Promise<HomeUser | null> {
  const sessionToken = token || (await getAuthToken());

  if (!sessionToken) {
    return null;
  }

  try {
    const data = await fetchJson<any>(USER_ME_API_URL, {
      headers: {
        Authorization: `Bearer ${sessionToken}`,
      },
    });

    return {
      name: data?.nombre_p || data?.name || data?.email || 'Explorador',
      profilePhotoUrl: resolveFileUrl(data?.foto_perfil),
    };
  } catch {
    return null;
  }
}

function normalizeCouponBusiness(data: any): CouponBusiness {
  return {
    id: data?.id ?? null,
    name: data?.nombre || 'Establecimiento local',
    type: data?.tipo || 'Comercio local',
    logoUrl: resolveFileUrl(data?.logo_url || data?.logo),
  };
}

function normalizeCoupon(data: any): Coupon {
  return {
    id: data?.id ?? '',
    title: data?.title || 'Cupon sin titulo',
    description: data?.description || '',
    discountType: data?.discount_type || 'fixed',
    discountValue: Number(data?.discount_value ?? 0),
    stock: Number(data?.stock ?? 0),
    startsAt: data?.starts_at || '',
    expiresAt: data?.expires_at || '',
    terms: data?.terms || '',
    business: normalizeCouponBusiness(data?.establecimiento),
  };
}

function resolveManagedCouponStatus(data: any): CommerceManagedCouponStatus {
  if (data?.expires_at) {
    const expiresAt = new Date(data.expires_at);

    if (!Number.isNaN(expiresAt.getTime()) && expiresAt.getTime() < Date.now()) {
      return 'expired';
    }
  }

  return data?.is_active ? 'active' : 'draft';
}

function normalizeManagedCommerceCoupon(data: any): CommerceManagedCoupon {
  return {
    id: data?.id ?? null,
    title: data?.title || '',
    category: data?.establecimiento?.tipo?.nombre || '',
    discountType: data?.discount_type === 'percentage' ? 'percentage' : 'fixed',
    discountValue: String(data?.discount_value ?? ''),
    stock: String(data?.stock ?? ''),
    redeemed: Number(data?.redimidos_count ?? 0),
    claimed: Number(data?.usuarios_cupones_count ?? 0),
    status: resolveManagedCouponStatus(data),
    startsAt: data?.starts_at?.slice?.(0, 10) || '',
    expiresAt: data?.expires_at?.slice?.(0, 10) || '',
    description: data?.description || '',
    terms: data?.terms || '',
    highlight: '',
  };
}

function normalizeCommerceCouponRedemption(data: any): CommerceCouponRedemption {
  const user = data?.user || data?.usuario || data?.cliente || {};

  return {
    id: data?.id ?? data?.redemption?.id ?? data?.unique_code ?? '',
    uniqueCode: data?.unique_code || '',
    redeemedAt: data?.redemption?.redeemed_at || data?.redeemed_at || '',
    user: {
      name: user?.name || user?.nombre || user?.nombre_p || 'Usuario sin nombre',
      email: user?.email || 'Sin correo',
      telefono: user?.telefono || user?.phone || 'Sin telefono',
    },
  };
}

function resolveSavedCouponStatus(data: any, coupon: Coupon): SavedCouponStatus {
  if (data?.status === 'redeemed') {
    return 'redeemed';
  }

  if (data?.status === 'expired') {
    return 'expired';
  }

  if (coupon.expiresAt) {
    const expiresAt = new Date(coupon.expiresAt);
    if (!Number.isNaN(expiresAt.getTime()) && expiresAt.getTime() < Date.now()) {
      return 'expired';
    }
  }

  return 'claimed';
}

function normalizeSavedCoupon(data: any): SavedCoupon {
  const coupon = normalizeCoupon(data?.cupon || {});

  return {
    id: data?.id ?? '',
    uniqueCode: data?.unique_code || '',
    claimedAt: data?.claimed_at || '',
    redeemedAt: data?.redeemed_at || '',
    status: resolveSavedCouponStatus(data, coupon),
    coupon,
  };
}

function normalizeGastronomicRoute(data: any): GastronomicRoute {
  return {
    id: data?.id_ruta ?? data?.id ?? '',
    name: data?.nombre || data?.name || 'Ruta Gastronomica Neza',
    description:
      data?.descripcion ||
      data?.description ||
      'Explora la ruta, escanea cada QR y completa tu pasaporte.',
  };
}

function normalizePassportStats(data: any): PassportStats {
  return {
    visitedCount: Number(data?.visited_count ?? 0),
    totalCount: Number(data?.total_count ?? 0),
    progressPercentage: Number(data?.progress_percentage ?? 0),
    completed: Boolean(data?.completed),
    completedAt: data?.completed_at || '',
  };
}

function normalizePassportStamp(data: any): PassportStamp {
  return {
    establishmentId: data?.id_establecimiento ?? data?.establishment_id ?? data?.id ?? '',
    name: data?.name || data?.nombre || 'Establecimiento',
    detail: data?.detail || data?.detalle || 'Disponible para visitar',
    status: data?.status || 'pendiente',
    logoUrl: resolveFileUrl(data?.logo_url || data?.logo),
  };
}

function normalizePassportData(data: any, fallbackRoute?: GastronomicRoute | null): PassportData {
  return {
    route: data?.route ? normalizeGastronomicRoute(data.route) : fallbackRoute ?? null,
    stats: normalizePassportStats(data?.passport),
    stamps: Array.isArray(data?.stamps) ? data.stamps.map(normalizePassportStamp) : [],
  };
}

export async function getAuthToken() {
  const storedToken = await getFirstStoredValue(USER_AUTH_TOKEN_KEYS);
  return storedToken || null;
}

export async function hasUserSession() {
  const token = await getAuthToken();
  return Boolean(token);
}

export async function getCommerceAuthToken() {
  return getFirstStoredValue(COMMERCE_AUTH_TOKEN_KEYS);
}

export async function hasCommerceSession() {
  const token = await getCommerceAuthToken();
  return Boolean(token);
}

export async function getStoredUser() {
  const user = await getFirstStoredJson<any>(USER_AUTH_USER_KEYS);
  return user ? normalizeAuthUser(user) : null;
}

export async function getStoredCommerceUser() {
  const user = await getFirstStoredJson<any>(COMMERCE_AUTH_USER_KEYS);
  return user ? normalizeAuthUser(user) : null;
}

export function getPrimaryCommerceEstablishment(user: AuthUser | null) {
  return user?.raw?.establecimientos?.[0] ?? null;
}

export async function storeUserSession(token: string, user: any) {
  await Promise.all([
    setStoredValue('auth_token', token),
    setStoredValue('user_auth_token', token),
    setStoredJson('auth_user', user),
    setStoredJson('user_auth_user', user),
  ]);

  dispatchSessionEvent(USER_SESSION_UPDATED_EVENT);
}

export async function storeCommerceSession(token: string, user: any, mustChangePassword = false) {
  await Promise.all([
    setStoredValue('commerce_auth_token', token),
    setStoredJson('commerce_auth_user', user),
    setStoredValue('commerce_must_change_password', mustChangePassword ? '1' : '0'),
  ]);

  dispatchSessionEvent(COMMERCE_SESSION_UPDATED_EVENT);
}

export async function clearUserSession() {
  await Promise.all([...USER_AUTH_TOKEN_KEYS, ...USER_AUTH_USER_KEYS].map(removeStoredValue));
  dispatchSessionEvent(USER_SESSION_UPDATED_EVENT);
}

export async function clearCommerceSession() {
  await Promise.all(
    [...COMMERCE_AUTH_TOKEN_KEYS, ...COMMERCE_AUTH_USER_KEYS, 'commerce_must_change_password'].map(
      removeStoredValue
    )
  );
  dispatchSessionEvent(COMMERCE_SESSION_UPDATED_EVENT);
}

export async function loginUser(email: string, password: string): Promise<LoginResult> {
  const data = await fetchJson<any>(USER_LOGIN_API_URL, {
    method: 'POST',
    body: JSON.stringify({
      email,
      password,
    }),
  });

  const token = normalizeAuthToken(data);

  if (!token) {
    throw new Error('El servidor no devolvio un token de sesion.');
  }

  await storeUserSession(token, data?.user || {});

  return {
    token,
    user: normalizeAuthUser(data?.user || {}),
  };
}

export async function registerUser(payload: RegisterUserPayload) {
  const data = await fetchJson<any>(USER_REGISTER_API_URL, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  return {
    message:
      data?.message ||
      'Tu cuenta fue creada correctamente. Revisa tu correo para activarla.',
  };
}

export async function loginCommerce(email: string, password: string) {
  const data = await fetchJson<any>(COMMERCE_LOGIN_API_URL, {
    method: 'POST',
    body: JSON.stringify({
      email,
      password,
    }),
  });

  const token = normalizeAuthToken(data);

  if (!token) {
    throw new Error('El servidor no devolvio un token de sesion.');
  }

  await storeCommerceSession(token, data?.user || {}, Boolean(data?.must_change_password));

  return {
    token,
    user: normalizeAuthUser(data?.user || {}),
    rawUser: data?.user || {},
    mustChangePassword: Boolean(data?.must_change_password),
  };
}

export async function fetchCommerceProfile() {
  const token = await getCommerceAuthToken();

  if (!token) {
    const error = new Error('No autenticado.') as Error & { status?: number };
    error.status = 401;
    throw error;
  }

  const response = await fetch(COMMERCE_ME_API_URL, {
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  const responseText = await response.text();
  let data: any = null;

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = responseText;
    }
  }

  if (!response.ok) {
    const error = new Error(
      (typeof data?.message === 'string' && data.message) ||
        'No fue posible cargar la informacion del comercio.'
    ) as Error & { status?: number };
    error.status = response.status;
    throw error;
  }

  await setStoredJson('commerce_auth_user', data);
  dispatchSessionEvent(COMMERCE_SESSION_UPDATED_EVENT);

  return normalizeAuthUser(data);
}

export async function getCommerceCoupons(token?: string | null) {
  const sessionToken = token || (await getCommerceAuthToken());

  if (!sessionToken) {
    const error = new Error('No autenticado.') as Error & { status?: number };
    error.status = 401;
    throw error;
  }

  const response = await fetch(COMMERCE_COUPONS_API_URL, {
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionToken}`,
    },
  });

  const responseText = await response.text();
  let data: any = null;

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = responseText;
    }
  }

  if (!response.ok) {
    const error = new Error(
      (typeof data?.message === 'string' && data.message) || 'No fue posible cargar los cupones.'
    ) as Error & { status?: number };
    error.status = response.status;
    throw error;
  }

  return Array.isArray(data) ? data : [];
}

export async function getManagedCommerceCoupons(token?: string | null) {
  const coupons = await getCommerceCoupons(token);

  return Array.isArray(coupons) ? coupons.map(normalizeManagedCommerceCoupon) : [];
}

export async function getCommerceBusinessTypes() {
  const data = await fetchJson<any[]>(COMMERCE_TYPES_API_URL);

  if (!Array.isArray(data)) {
    return [];
  }

  return data
    .map((item) => item?.nombre?.trim?.())
    .filter((value): value is string => Boolean(value));
}

export async function getCommerceAmenities() {
  const data = await fetchJson<any[]>(COMMERCE_AMENITIES_API_URL);

  if (!Array.isArray(data)) {
    return [];
  }

  return data
    .map((item) => item?.nombre?.trim?.())
    .filter((value): value is string => Boolean(value));
}

function getApiErrorMessage(data: any, fallback: string) {
  if (data?.message && typeof data.message === 'string') {
    return data.message;
  }

  if (data?.errors && typeof data.errors === 'object') {
    const firstEntry = Object.values(data.errors).find((value) =>
      Array.isArray(value) ? value.length > 0 : Boolean(value)
    );

    if (Array.isArray(firstEntry) && firstEntry[0]) {
      return firstEntry[0];
    }

    if (typeof firstEntry === 'string' && firstEntry) {
      return firstEntry;
    }
  }

  return fallback;
}

export async function submitCommercePhaseUpdate(
  phase: number,
  payload: Record<string, unknown>,
  files?: Record<string, UploadFileValue | null | undefined>
) {
  const token = await getCommerceAuthToken();

  if (!token) {
    const error = new Error('No autenticado.') as Error & { status?: number };
    error.status = 401;
    throw error;
  }

  const formData = new FormData();
  formData.append('phase', String(phase));
  formData.append('finalize', '0');
  formData.append('payload', JSON.stringify(payload));

  Object.entries(files ?? {}).forEach(([key, value]) => {
    if (value) {
      formData.append(key, value as any);
    }
  });

  const response = await fetch(COMMERCE_REGISTRATION_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    body: formData,
  });

  const responseText = await response.text();
  let data: any = null;

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = responseText;
    }
  }

  if (!response.ok) {
    const error = new Error(getApiErrorMessage(data, 'No fue posible guardar la informacion.')) as Error & {
      status?: number;
    };
    error.status = response.status;
    throw error;
  }

  if (data?.user) {
    await setStoredJson('commerce_auth_user', data.user);
    dispatchSessionEvent(COMMERCE_SESSION_UPDATED_EVENT);
  }

  return data;
}

async function fetchCommerceMultipart<T>(
  url: string,
  {
    method = 'POST',
    files,
    fields,
  }: {
    method?: 'POST' | 'DELETE';
    files?: Record<string, UploadFileValue | UploadFileValue[] | null | undefined>;
    fields?: Record<string, string>;
  }
) {
  const token = await getCommerceAuthToken();

  if (!token) {
    const error = new Error('No autenticado.') as Error & { status?: number };
    error.status = 401;
    throw error;
  }

  const formData = new FormData();

  Object.entries(fields ?? {}).forEach(([key, value]) => {
    formData.append(key, value);
  });

  Object.entries(files ?? {}).forEach(([key, value]) => {
    if (!value) {
      return;
    }

    if (Array.isArray(value)) {
      value.forEach((item) => {
        formData.append(key, item as any);
      });
      return;
    }

    formData.append(key, value as any);
  });

  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    body: method === 'DELETE' ? undefined : formData,
  });

  const responseText = await response.text();
  let data: any = null;

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = responseText;
    }
  }

  if (!response.ok) {
    const error = new Error(getApiErrorMessage(data, 'No fue posible completar la solicitud.')) as Error & {
      status?: number;
    };
    error.status = response.status;
    throw error;
  }

  if (data?.user) {
    await setStoredJson('commerce_auth_user', data.user);
    dispatchSessionEvent(COMMERCE_SESSION_UPDATED_EVENT);
  }

  return data as T;
}

export async function uploadCommerceMenu(
  menu: UploadFileValue,
  options?: { existingMenu?: boolean; existingGalleryCount?: number }
) {
  return submitCommercePhaseUpdate(
    7,
    {
      existingMenu: Boolean(options?.existingMenu),
      existingGalleryCount: Number(options?.existingGalleryCount ?? 0),
    },
    {
      menu,
    }
  );
}

export async function uploadCommerceGalleryPhotos(files: UploadFileValue[]) {
  return fetchCommerceMultipart<any>(COMMERCE_GALLERY_API_URL, {
    method: 'POST',
    files: {
      'galeria[]': files,
    },
  });
}

export async function replaceCommerceGalleryPhoto(documentId: string | number, file: UploadFileValue) {
  return fetchCommerceMultipart<any>(`${COMMERCE_GALLERY_API_URL}/${documentId}/replace`, {
    method: 'POST',
    files: {
      foto: file,
    },
  });
}

export async function deleteCommerceGalleryPhoto(documentId: string | number) {
  const token = await getCommerceAuthToken();

  if (!token) {
    const error = new Error('No autenticado.') as Error & { status?: number };
    error.status = 401;
    throw error;
  }

  const response = await fetch(`${COMMERCE_GALLERY_API_URL}/${documentId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });

  const responseText = await response.text();
  let data: any = null;

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = responseText;
    }
  }

  if (!response.ok) {
    const error = new Error(getApiErrorMessage(data, 'No fue posible eliminar la foto.')) as Error & {
      status?: number;
    };
    error.status = response.status;
    throw error;
  }

  if (data?.user) {
    await setStoredJson('commerce_auth_user', data.user);
    dispatchSessionEvent(COMMERCE_SESSION_UPDATED_EVENT);
  }

  return data;
}

export async function saveManagedCommerceCoupon(payload: CommerceCouponSavePayload) {
  const token = await getCommerceAuthToken();

  if (!token) {
    const error = new Error('No autenticado.') as Error & { status?: number };
    error.status = 401;
    throw error;
  }

  const isEditing = payload.id !== null && payload.id !== undefined && payload.id !== '';
  const response = await fetch(
    isEditing ? `${COMMERCE_COUPONS_API_URL}/${payload.id}` : COMMERCE_COUPONS_API_URL,
    {
      method: isEditing ? 'PUT' : 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: payload.title.trim(),
        description: payload.description?.trim() || null,
        discount_type: payload.discountType,
        discount_value: Number(payload.discountValue),
        stock: Number(payload.stock),
        claim_limit_per_user: 1,
        starts_at: payload.startsAt ? `${payload.startsAt} 00:00:00` : null,
        expires_at: payload.expiresAt ? `${payload.expiresAt} 23:59:59` : null,
        terms: payload.terms?.trim() || null,
        is_active: payload.isActive,
      }),
    }
  );

  const responseText = await response.text();
  let data: any = null;

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = responseText;
    }
  }

  if (!response.ok) {
    const error = new Error(getApiErrorMessage(data, 'No fue posible guardar el cupon.')) as Error & {
      status?: number;
    };
    error.status = response.status;
    throw error;
  }

  return normalizeManagedCommerceCoupon(data?.cupon || {});
}

export async function getCommerceCouponRedemptions(couponId: string | number) {
  const token = await getCommerceAuthToken();

  if (!token) {
    const error = new Error('No autenticado.') as Error & { status?: number };
    error.status = 401;
    throw error;
  }

  const response = await fetch(`${COMMERCE_COUPONS_API_URL}/${couponId}/redenciones`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
  });

  const responseText = await response.text();
  let data: any = null;

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = responseText;
    }
  }

  if (!response.ok) {
    const error = new Error(getApiErrorMessage(data, 'No fue posible cargar las redenciones.')) as Error & {
      status?: number;
    };
    error.status = response.status;
    throw error;
  }

  const redemptions = Array.isArray(data?.redenciones) ? data.redenciones : [];
  return redemptions.map(normalizeCommerceCouponRedemption);
}

export async function redeemCommerceCoupon(uniqueCode: string): Promise<CommerceCouponRedeemResult> {
  const token = await getCommerceAuthToken();

  if (!token) {
    const error = new Error('No autenticado.') as Error & { status?: number };
    error.status = 401;
    throw error;
  }

  const normalizedCode = String(uniqueCode || '').trim().toUpperCase();

  if (!normalizedCode) {
    throw new Error('Captura el codigo manual.');
  }

  const response = await fetch(COMMERCE_COUPON_REDEEM_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      unique_code: normalizedCode,
    }),
  });

  const responseText = await response.text();
  let data: any = null;

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = responseText;
    }
  }

  if (!response.ok) {
    const error = new Error(getApiErrorMessage(data, 'No fue posible usar el cupon.')) as Error & {
      status?: number;
    };
    error.status = response.status;
    throw error;
  }

  return {
    message: data?.message || 'Cupon usado correctamente.',
  };
}

async function fetchCommerceJson<T>(url: string, init?: RequestInit) {
  const token = await getCommerceAuthToken();

  if (!token) {
    const error = new Error('No autenticado.') as Error & { status?: number };
    error.status = 401;
    throw error;
  }

  const response = await fetch(url, {
    ...init,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
  });

  const responseText = await response.text();
  let data: any = null;

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = responseText;
    }
  }

  if (!response.ok) {
    const error = new Error(getApiErrorMessage(data, 'No fue posible completar la solicitud.')) as Error & {
      status?: number;
    };
    error.status = response.status;
    throw error;
  }

  if (data?.user) {
    await setStoredJson('commerce_auth_user', data.user);
    dispatchSessionEvent(COMMERCE_SESSION_UPDATED_EVENT);
  }

  return data as T;
}

export async function updateCommerceAccess(payload: { email: string; telefono: string }) {
  return fetchCommerceJson<any>(COMMERCE_PROFILE_API_URL, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function updateCommerceUserProfile(
  fullName: string,
  profilePhoto?: UploadFileValue | null
) {
  const token = await getCommerceAuthToken();

  if (!token) {
    const error = new Error('No autenticado.') as Error & { status?: number };
    error.status = 401;
    throw error;
  }

  const normalizedName = fullName.trim();

  if (!normalizedName) {
    throw new Error('Escribe tu nombre completo.');
  }

  const formData = new FormData();
  formData.append('full_name', normalizedName);

  if (profilePhoto) {
    formData.append('foto_perfil', profilePhoto as any);
  }

  const response = await fetch(COMMERCE_USER_PROFILE_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    body: formData,
  });

  const responseText = await response.text();
  let data: any = null;

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = responseText;
    }
  }

  if (!response.ok) {
    const error = new Error(getApiErrorMessage(data, 'No fue posible actualizar tu perfil.')) as Error & {
      status?: number;
    };
    error.status = response.status;
    throw error;
  }

  const nextUser = data?.user || data;

  if (nextUser && typeof nextUser === 'object') {
    await setStoredJson('commerce_auth_user', nextUser);
    dispatchSessionEvent(COMMERCE_SESSION_UPDATED_EVENT);
  }

  return normalizeAuthUser(nextUser || {});
}

export async function updateUserProfile(payload: {
  fullName: string;
  email: string;
  telefono?: string;
  currentPassword?: string;
  newPassword?: string;
  newPasswordConfirmation?: string;
  profilePhoto?: UploadFileValue | null;
}) {
  const token = await getAuthToken();

  if (!token) {
    const error = new Error('No autenticado.') as Error & { status?: number };
    error.status = 401;
    throw error;
  }

  const normalizedName = payload.fullName.trim();
  const normalizedEmail = payload.email.trim();

  if (!normalizedName) {
    throw new Error('Escribe tu nombre completo.');
  }

  if (!normalizedEmail) {
    throw new Error('Escribe tu correo electronico.');
  }

  if (
    (payload.newPassword || payload.newPasswordConfirmation) &&
    payload.newPassword !== payload.newPasswordConfirmation
  ) {
    throw new Error('La confirmacion de la nueva contrasena no coincide.');
  }

  const formData = new FormData();
  formData.append('full_name', normalizedName);
  formData.append('email', normalizedEmail);
  formData.append('telefono', payload.telefono?.trim() || '');

  if (payload.profilePhoto) {
    formData.append('foto_perfil', payload.profilePhoto as any);
  }

  if (payload.currentPassword?.trim()) {
    formData.append('current_password', payload.currentPassword);
  }

  if (payload.newPassword?.trim()) {
    formData.append('new_password', payload.newPassword);
    formData.append('new_password_confirmation', payload.newPasswordConfirmation || '');
  }

  const response = await fetch(USER_PROFILE_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    body: formData,
  });

  const responseText = await response.text();
  let data: any = null;

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = responseText;
    }
  }

  if (!response.ok) {
    const error = new Error(getApiErrorMessage(data, 'No fue posible actualizar tu perfil.')) as Error & {
      status?: number;
    };
    error.status = response.status;
    throw error;
  }

  const nextUser = data?.user || data;

  if (nextUser && typeof nextUser === 'object') {
    await Promise.all([setStoredJson('auth_user', nextUser), setStoredJson('user_auth_user', nextUser)]);
    dispatchSessionEvent(USER_SESSION_UPDATED_EVENT);
  }

  return normalizeAuthUser(nextUser || {});
}

export async function updateCommerceVisibility(isVisible: boolean) {
  return fetchCommerceJson<any>(COMMERCE_VISIBILITY_API_URL, {
    method: 'PUT',
    body: JSON.stringify({
      is_visible: isVisible,
    }),
  });
}

export async function getCommercePassportQr() {
  return fetchCommerceJson<CommercePassportQrSession>(`${API_URL}/auth/comercios/pasaporte/qr`);
}

export async function getCommercePassportActivity() {
  return fetchCommerceJson<any>(`${API_URL}/auth/comercios/pasaporte/sellos`);
}

export async function logoutUser() {
  const token = await getAuthToken();
  await clearUserSession();

  try {
    if (token) {
      await fetchJson<any>(USER_LOGOUT_API_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });
    }
  } catch {
    // Ignore logout transport issues once the local session is gone.
  }
}

export async function logoutCommerce() {
  const token = await getCommerceAuthToken();
  await clearCommerceSession();

  try {
    if (token) {
      await fetchJson<any>(COMMERCE_LOGOUT_API_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });
    }
  } catch {
    // Ignore logout transport issues once the local session is gone.
  }
}

export async function getCoupons(): Promise<Coupon[]> {
  const data = await fetchJson<any[]>(`${API_URL}/cupones`);

  if (!Array.isArray(data)) {
    return [];
  }

  return data.map(normalizeCoupon);
}

export async function getSavedCoupons(token?: string | null): Promise<SavedCoupon[]> {
  if (!token) {
    return [];
  }

  const data = await fetchJson<any[]>(`${API_URL}/auth/usuarios/cupones`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!Array.isArray(data)) {
    return [];
  }

  return data.map(normalizeSavedCoupon);
}

export async function saveCoupon(couponId: string | number, token?: string | null) {
  if (!token) {
    throw new Error('Necesitas iniciar sesion para guardar cupones.');
  }

  const response = await fetchJson<any>(`${API_URL}/auth/usuarios/cupones/${couponId}/guardar`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({}),
  });

  return {
    message: response?.message || 'Cupon guardado correctamente.',
  };
}

export async function getGastronomicRoutes(): Promise<GastronomicRoute[]> {
  const data = await fetchJson<any[]>(`${API_URL}/rutas`);

  if (!Array.isArray(data)) {
    return [];
  }

  return data.map(normalizeGastronomicRoute).filter((route) => route.id);
}

export async function getPassport(routeId: string | number, token?: string | null): Promise<PassportData> {
  if (!token) {
    throw new Error('Necesitas iniciar sesion para ver tu pasaporte.');
  }

  const data = await fetchJson<any>(`${API_URL}/auth/usuarios/rutas/${routeId}/pasaporte`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return normalizePassportData(data);
}

export async function getActivePassport(token?: string | null): Promise<PassportData> {
  if (!token) {
    throw new Error('Necesitas iniciar sesion para ver tu pasaporte.');
  }

  const routes = await getGastronomicRoutes();
  const activeRoute = routes[0] ?? null;

  if (!activeRoute?.id) {
    throw new Error('No hay rutas gastronomicas disponibles.');
  }

  const passport = await getPassport(activeRoute.id, token);

  return {
    ...passport,
    route: passport.route || activeRoute,
  };
}

export async function sealPassportStamp(
  routeId: string | number,
  qrToken: string,
  token?: string | null
): Promise<PassportData> {
  if (!token) {
    throw new Error('Necesitas iniciar sesion para sellar tu pasaporte.');
  }

  const data = await fetchJson<any>(`${API_URL}/auth/usuarios/rutas/${routeId}/pasaporte/sellar`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      qr_token: qrToken.trim(),
    }),
  });

  return normalizePassportData(data?.passport || data);
}

export async function getHistoricalFacts(): Promise<HistoricalFact[]> {
  const data = await fetchJson<any[]>(`${API_URL}/historias`);

  if (!Array.isArray(data)) {
    return [];
  }

  return data.map((item) => ({
    id: item.id,
    title: item.titulo || 'Sin titulo',
    category: item.periodo || 'Historia',
    image: resolveFileUrl(item.portada_url || item.portada),
    status: Number(item.estatus ?? 0),
  }));
}

export async function getHistoricalTimelines(): Promise<HistoricalTimeline[]> {
  const data = await fetchJson<any[]>(`${API_URL}/timelines`);

  if (!Array.isArray(data)) {
    return [];
  }

  return data.map((item) => ({
    id: item.id,
    title: item.lugar_turistico || 'Sin nombre',
    description: item.descripcion || '',
    beforeImage: resolveFileUrl(item.imagen_antes_url || item.imagen_antes),
    afterImage: resolveFileUrl(item.imagen_despues_url || item.imagen_despues),
    order: Number(item.orden ?? 0),
    status: Number(item.estatus ?? 0),
  }));
}

export async function getHistoricalFactById(id: string | number): Promise<HistoricalFactDetail | null> {
  const data = await fetchJson<any>(`${API_URL}/historias/${id}`);

  if (!data) {
    return null;
  }

  return normalizeHistoricalFactDetail(data);
}

export async function getHistoricalTimelineById(
  id: string | number
): Promise<HistoricalTimeline | null> {
  const data = await fetchJson<any>(`${API_URL}/timelines/${id}`);

  if (!data) {
    return null;
  }

  return {
    id: data.id,
    title: data.lugar_turistico || 'Sin nombre',
    description: data.descripcion || '',
    beforeImage: resolveFileUrl(data.imagen_antes_url || data.imagen_antes),
    afterImage: resolveFileUrl(data.imagen_despues_url || data.imagen_despues),
    order: Number(data.orden ?? 0),
    status: Number(data.estatus ?? 0),
  };
}
