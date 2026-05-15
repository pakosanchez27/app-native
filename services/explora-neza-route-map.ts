import { Asset } from 'expo-asset';
import { Linking } from 'react-native';

import { API_URL, resolveFileUrl } from '@/constants/config';
import { buildGoogleMapsDirectionsUrl, isValidPosition, sanitizeText } from '@/services/explora-neza-map';

export type RouteMapHour = {
  day: string;
  value: string;
};

export type RouteMapPlace = {
  id: string;
  name: string;
  position: [number, number];
  description: string;
  image: string;
  address: string;
  menuUrl: string;
  phone: string;
  email: string;
  hours: RouteMapHour[];
  foodType: string;
  category: string;
  amenities: string[];
  gallery: string[];
  facebook: string;
  instagram: string;
  tiktok: string;
  averageCost: string;
};

const nezaCenter: [number, number] = [19.4006, -99.0148];

function parseCoordinate(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function buildAddress(domicilio: any) {
  if (!domicilio) {
    return 'Nezahualcoyotl, Estado de Mexico';
  }

  return [
    domicilio.calle,
    domicilio.num_ext ? `Ext. ${domicilio.num_ext}` : '',
    domicilio.num_int ? `Int. ${domicilio.num_int}` : '',
    domicilio.colonia,
    domicilio.localidad,
    domicilio.cp ? `CP ${domicilio.cp}` : '',
  ]
    .filter(Boolean)
    .join(', ');
}

function normalizeDayLabel(value: unknown) {
  const numericDay = Number(value);

  if (Number.isFinite(numericDay)) {
    const labels: Record<number, string> = {
      1: 'Lunes',
      2: 'Martes',
      3: 'Miercoles',
      4: 'Jueves',
      5: 'Viernes',
      6: 'Sabado',
      7: 'Domingo',
    };

    return labels[numericDay] || String(numericDay);
  }

  const day = sanitizeText(String(value || '')).toLowerCase();
  const labels: Record<string, string> = {
    lunes: 'Lunes',
    martes: 'Martes',
    miercoles: 'Miercoles',
    miércoles: 'Miercoles',
    jueves: 'Jueves',
    viernes: 'Viernes',
    sabado: 'Sabado',
    sábado: 'Sabado',
    domingo: 'Domingo',
  };

  return labels[day] || sanitizeText(String(value || ''));
}

function formatHour(value: unknown) {
  const hour = sanitizeText(String(value || ''));
  const match = hour.match(/^(\d{1,2})(?::(\d{2}))?/);

  if (!hour || !match) {
    return hour;
  }

  const hourNumber = Number(match[1]);
  const minutes = match[2] ?? '00';

  if (!Number.isFinite(hourNumber)) {
    return hour;
  }

  return minutes === '00' ? `${hourNumber}` : `${hourNumber}:${minutes}`;
}

function buildHours(horarios: any[] = []): RouteMapHour[] {
  if (!Array.isArray(horarios)) {
    return [];
  }

  return horarios
    .map((horario) => {
      const day = normalizeDayLabel(horario?.dia || horario?.dia_semana || '');
      const open = formatHour(horario?.hora_apertura || horario?.apertura || '');
      const close = formatHour(
        horario?.hora_cierra || horario?.hora_cierre || horario?.cierre || horario?.close || ''
      );
      const isClosed =
        horario?.cerrado === true ||
        horario?.is_closed === true ||
        sanitizeText(horario?.estatus).toLowerCase() === 'cerrado';

      if (!day && !open && !close && !isClosed) {
        return null;
      }

      if (isClosed) {
        return { day, value: 'Cerrado' };
      }

      return {
        day,
        value: open && close ? `${open} a ${close}` : open || close || '',
      };
    })
    .filter(Boolean) as RouteMapHour[];
}

function buildAmenities(amenidades: any[] = []) {
  if (!Array.isArray(amenidades)) {
    return [];
  }

  return amenidades
    .map((amenidad) => sanitizeText(amenidad?.nombre || amenidad?.amenidad || ''))
    .filter(Boolean);
}

function buildGallery(documentos: any[] = []) {
  if (!Array.isArray(documentos)) {
    return [];
  }

  return documentos
    .filter((documento) => {
      const typeName =
        documento?.tipo_documento?.nombre || documento?.tipoDocumento?.nombre || '';
      return sanitizeText(typeName).toLowerCase() === 'galeria';
    })
    .map((documento) =>
      resolveFileUrl(documento?.ruta_archivo || documento?.ruta || documento?.path || documento?.url)
    )
    .filter(Boolean);
}

function buildSocialUrl(value: unknown) {
  const sanitized = sanitizeText(String(value || ''));

  if (!sanitized) {
    return '';
  }

  return /^https?:\/\//i.test(sanitized) ? sanitized : `https://${sanitized}`;
}

function normalizeRoutePlace(establecimiento: any): RouteMapPlace | null {
  const domicilio = establecimiento?.domicilio;
  const lat =
    parseCoordinate(domicilio?.latitud) ??
    parseCoordinate(domicilio?.y) ??
    parseCoordinate(domicilio?.x);
  const lng =
    parseCoordinate(domicilio?.longitud) ??
    parseCoordinate(domicilio?.x) ??
    parseCoordinate(domicilio?.y);

  if (lat == null || lng == null) {
    return null;
  }

  const position: [number, number] = [lat, lng];

  if (!isValidPosition(position)) {
    return null;
  }

  const gallery = buildGallery(establecimiento?.documentos);
  const logo = resolveFileUrl(establecimiento?.logo);
  const image = logo || gallery[0] || Asset.fromModule(require('@/assets/img/iconos/punto-ruta.png')).uri;
  const type = sanitizeText(establecimiento?.tipo?.nombre || establecimiento?.tipo?.tipo);
  const contacto = establecimiento?.contacto;

  return {
    id: String(establecimiento?.id_establecimiento ?? establecimiento?.id ?? `${lat}-${lng}`),
    name: sanitizeText(establecimiento?.nombre_est) || 'Parada gastronomica',
    position,
    description:
      sanitizeText(establecimiento?.descripcion) ||
      'Comercio incluido en la ruta gastronomica.',
    image,
    address: buildAddress(domicilio),
    menuUrl: resolveFileUrl(establecimiento?.menu),
    phone: sanitizeText(contacto?.telefono || contacto?.telefono1 || contacto?.whatsapp),
    email: sanitizeText(contacto?.email || contacto?.correo),
    hours: buildHours(establecimiento?.horarios),
    foodType: type || 'Ruta gastronomica',
    category: type || 'Ruta gastronomica',
    amenities: buildAmenities(establecimiento?.amenidades),
    gallery: gallery.length ? gallery : [image],
    facebook: buildSocialUrl(contacto?.facebook),
    instagram: buildSocialUrl(contacto?.instagram),
    tiktok: buildSocialUrl(contacto?.tiktok),
    averageCost: establecimiento?.aforo ? `${establecimiento.aforo} personas` : '',
  };
}

export async function getRouteMapPlaces(): Promise<RouteMapPlace[]> {
  const response = await fetch(`${API_URL}/establecimientos/ruta`, {
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error('No fue posible cargar los comercios de la ruta.');
  }

  const data = await response.json();

  if (!Array.isArray(data)) {
    return [];
  }

  return data
    .filter((establecimiento) => establecimiento?.is_visible !== false)
    .map(normalizeRoutePlace)
    .filter(Boolean) as RouteMapPlace[];
}

export async function getRouteMapPlaceById(id: string | number): Promise<RouteMapPlace | null> {
  const places = await getRouteMapPlaces();
  return places.find((place) => place.id === String(id)) ?? null;
}

export async function openRoutePlaceDirections(
  destination?: [number, number] | null,
  origin?: [number, number] | null
) {
  const url = buildGoogleMapsDirectionsUrl(destination, origin);

  if (url !== '#') {
    await Linking.openURL(url);
  }
}

export function getRouteMapHtml(places: RouteMapPlace[]) {
  const routePinUri = Asset.fromModule(require('@/assets/img/iconos/punto-ruta.png')).uri;
  const payload = places.map((place) => ({
    id: place.id,
    name: place.name,
    position: place.position,
  }));

  return `<!DOCTYPE html>
  <html>
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      <style>
        html, body, #map { height: 100%; margin: 0; padding: 0; background: #f4e4d5; }
        .leaflet-control-attribution { font-size: 9px; }
        .route-pin {
          width: 54px;
          height: 54px;
          position: relative;
          filter: drop-shadow(0 10px 20px rgba(0,0,0,0.24));
          transform-origin: 50% 100%;
        }
        .route-pin img {
          position: absolute;
          inset: 0;
          width: 54px;
          height: 54px;
          object-fit: contain;
        }
        .user-dot {
          width: 24px;
          height: 24px;
          border-radius: 999px;
          background: #2563eb;
          border: 4px solid #ffffff;
          box-shadow: 0 10px 24px rgba(37,99,235,0.35);
        }
      </style>
    </head>
    <body>
      <div id="map"></div>
      <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
      <script>
        const places = ${JSON.stringify(payload)};
        const routePinUri = ${JSON.stringify(routePinUri)};
        const map = L.map('map', { zoomControl: false }).setView(${JSON.stringify(nezaCenter)}, 13);
        let userCircle = null;
        let userMarker = null;

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors'
        }).addTo(map);

        places.forEach((place) => {
          const icon = L.divIcon({
            className: '',
            html: '<div class="route-pin"><img src="' + routePinUri + '" alt="" /></div>',
            iconSize: [54, 54],
            iconAnchor: [27, 54]
          });

          const marker = L.marker(place.position, { icon }).addTo(map);
          marker.on('click', () => {
            map.flyTo(place.position, 16, { duration: 0.85 });
            const message = JSON.stringify({ type: 'selectPlace', id: place.id });
            if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
              window.ReactNativeWebView.postMessage(message);
            }
            if (window.parent) {
              window.parent.postMessage(message, '*');
            }
          });
        });

        function ensureUserMarker(position) {
          const userIcon = L.divIcon({
            className: '',
            html: '<div class="user-dot"></div>',
            iconSize: [24, 24],
            iconAnchor: [12, 12]
          });

          if (userCircle) {
            userCircle.setLatLng(position);
          } else {
            userCircle = L.circle(position, {
              color: '#2563eb',
              weight: 1,
              fillColor: '#60a5fa',
              fillOpacity: 0.2,
              radius: 90
            }).addTo(map);
          }

          if (userMarker) {
            userMarker.setLatLng(position);
          } else {
            userMarker = L.marker(position, { icon: userIcon }).addTo(map);
          }
        }

        function handleExternalMessage(rawMessage) {
          try {
            const data = typeof rawMessage === 'string' ? JSON.parse(rawMessage) : rawMessage;

            if (data?.type === 'focusPlace' && data?.id) {
              const place = places.find((item) => item.id === String(data.id));

              if (place) {
                map.flyTo(place.position, 16, { duration: 0.9 });
              }
            }

            if (data?.type === 'focusLocation' && Array.isArray(data?.position)) {
              ensureUserMarker(data.position);
              map.flyTo(data.position, 16, { duration: 0.9 });
            }
          } catch {}
        }

        window.addEventListener('message', (event) => handleExternalMessage(event.data));
        document.addEventListener('message', (event) => handleExternalMessage(event.data));
      </script>
    </body>
  </html>`;
}
