const DEFAULT_API_BASE_URL = 'https://api-neza.oraleweb.com';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL?.trim().replace(/\/+$/, '') || DEFAULT_API_BASE_URL;

export const API_URL = `${API_BASE_URL}/api`;
export const USER_ME_API_URL = `${API_URL}/auth/usuarios/me`;
export const USER_LOGIN_API_URL = `${API_URL}/auth/usuarios/login`;
export const USER_LOGOUT_API_URL = `${API_URL}/auth/usuarios/logout`;
export const USER_PROFILE_API_URL = `${API_URL}/auth/usuarios/profile`;
export const USER_REGISTER_API_URL = `${API_URL}/auth/usuarios/registro`;
export const COMMERCE_LOGIN_API_URL = `${API_URL}/auth/comercios/login`;
export const COMMERCE_LOGOUT_API_URL = `${API_URL}/auth/comercios/logout`;

export function resolveFileUrl(path?: string | null) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE_URL}/storage/${String(path).replace(/^\/+/, '')}`;
}
