import MaterialIcons from '@expo/vector-icons/MaterialIcons';

export type IconName = keyof typeof MaterialIcons.glyphMap;

export const sidebarLinks: Array<{ label: string; route: string; icon: IconName }> = [
  { label: 'Inicio', route: '/', icon: 'home' },
  { label: 'Pasaporte', route: '/pasaporte-tab', icon: 'local-activity' },
  { label: 'Ruta Gastronomica', route: '/rutas-transporte', icon: 'lunch-dining' },
  { label: 'Cuponera', route: '/cuponera', icon: 'confirmation-number' },
  { label: 'Mapa', route: '/mapa', icon: 'explore' },
  { label: 'Eventos', route: '/eventos', icon: 'celebration' },
  { label: 'Historia de Nezahualcoyotl', route: '/historia', icon: 'account-balance' },
  { label: 'Rutas de Transporte', route: '/rutas-transporte', icon: 'alt-route' },
  { label: 'Tianguis de hoy', route: '/tianguis-hoy', icon: 'shopping-bag' },
];

export const commerceSidebarLinks: Array<{ label: string; route: string; icon: IconName }> = [
  { label: 'Dashboard', route: '/comercio', icon: 'dashboard' },
  { label: 'Mi Negocio', route: '/comercio/negocio', icon: 'storefront' },
  { label: 'Horarios', route: '/comercio/horarios', icon: 'schedule' },
  { label: 'Galeria', route: '/comercio/galeria', icon: 'photo-library' },
  { label: 'Configuracion', route: '/comercio/configuracion', icon: 'settings' },
  { label: 'Sellar Pasaporte', route: '/comercio/sellar-pasaporte', icon: 'badge' },
  { label: 'Gestion de Cupones', route: '/comercio/gestion-cupones', icon: 'confirmation-number' },
  { label: 'Escanear Cupon', route: '/comercio/escanear-cupon', icon: 'qr-code-scanner' },
];

export const quickLinks: Array<{ label: string; route: string; icon: IconName }> = [
  { label: 'Historia de Neza', route: '/historia', icon: 'account-balance' },
  { label: 'Pasaporte Gastronomico', route: '/pasaporte-tab', icon: 'local-activity' },
  { label: 'Cuponera Local', route: '/cuponera', icon: 'confirmation-number' },
  { label: 'Proximos Eventos', route: '/eventos', icon: 'celebration' },
];

export const featuredEvents = [
  {
    title: 'Festival del Sabor Neza',
    subtitle: 'Ruta de antojitos, musica en vivo y sello especial para el pasaporte.',
    meta: 'Sabado',
    icon: 'restaurant',
  },
  {
    title: 'Noche de Coyito',
    subtitle: 'Recorrido cultural con historias locales y puntos destacados de la ciudad.',
    meta: 'Viernes',
    icon: 'nightlife',
  },
];

export const tianguisToday = [
  {
    title: 'Tianguis Benito Juarez',
    subtitle: 'Puestos de comida, frutas y ropa desde temprano.',
    meta: '07:00 - 16:00',
    icon: 'storefront',
  },
  {
    title: 'Tianguis Agua Azul',
    subtitle: 'Un recorrido ideal para probar comida local y comprar artesanias.',
    meta: 'Hoy',
    icon: 'shopping-bag',
  },
];
