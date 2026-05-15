import { Linking } from 'react-native';

import { buildGoogleMapsDirectionsUrl, isValidPosition } from '@/services/explora-neza-map';

type RawFeature = {
  properties?: Record<string, any>;
  geometry?: {
    coordinates?: [number, number, number?][];
  };
};

export type TianguisDayKey =
  | 'lunes'
  | 'martes'
  | 'miercoles'
  | 'jueves'
  | 'viernes'
  | 'sabado'
  | 'domingo';

export type TianguisRoute = {
  id: string;
  name: string;
  day: string;
  normalizedDay: TianguisDayKey;
  address: string;
  schedule: string;
  description: string;
  path: [number, number][];
  position: [number, number];
};

const rawTianguisData = require('@/data/tianguis.json');
const nezaCenter: [number, number] = [19.4006, -99.0148];

export const weekDays: { key: TianguisDayKey; label: string }[] = [
  { key: 'lunes', label: 'Lunes' },
  { key: 'martes', label: 'Martes' },
  { key: 'miercoles', label: 'Miercoles' },
  { key: 'jueves', label: 'Jueves' },
  { key: 'viernes', label: 'Viernes' },
  { key: 'sabado', label: 'Sabado' },
  { key: 'domingo', label: 'Domingo' },
];

export function sanitizeTianguisText(value?: string | null) {
  if (!value) return '';

  return String(value)
    .replaceAll('Ã¡', 'á')
    .replaceAll('Ã©', 'é')
    .replaceAll('Ã­', 'í')
    .replaceAll('Ã³', 'ó')
    .replaceAll('Ãº', 'ú')
    .replaceAll('Ã', 'Á')
    .replaceAll('Ã‰', 'É')
    .replaceAll('Ã', 'Í')
    .replaceAll('Ã“', 'Ó')
    .replaceAll('Ãš', 'Ú')
    .replaceAll('Ã±', 'ñ')
    .replaceAll('Ã‘', 'Ñ')
    .replaceAll('Ã¼', 'ü')
    .replaceAll('Ãœ', 'Ü')
    .replaceAll('Ã', 'í')
    .replaceAll('\n', ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeTianguisDay(value = ''): TianguisDayKey {
  const cleaned = sanitizeTianguisText(value).toLowerCase().trim();

  if (cleaned.startsWith('lun')) return 'lunes';
  if (cleaned.startsWith('mar')) return 'martes';
  if (cleaned.startsWith('mie') || cleaned.startsWith('mié')) return 'miercoles';
  if (cleaned.startsWith('jue')) return 'jueves';
  if (cleaned.startsWith('vie')) return 'viernes';
  if (cleaned.startsWith('sab') || cleaned.startsWith('sáb')) return 'sabado';
  if (cleaned.startsWith('dom')) return 'domingo';

  return 'lunes';
}

export function getTodayTianguisDay(): TianguisDayKey {
  const dayIndex = new Date().getDay();
  const days: TianguisDayKey[] = [
    'domingo',
    'lunes',
    'martes',
    'miercoles',
    'jueves',
    'viernes',
    'sabado',
  ];

  return days[dayIndex];
}

function parseCoordinate(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function isValidPath(path: [number, number][]) {
  return path.length > 1 && path.every((position) => isValidPosition(position));
}

function getLineCenter(path: [number, number][]): [number, number] | null {
  if (!isValidPath(path)) {
    return null;
  }

  const total = path.reduce(
    (accumulator, [lat, lng]) => ({
      lat: accumulator.lat + lat,
      lng: accumulator.lng + lng,
    }),
    { lat: 0, lng: 0 }
  );

  return [total.lat / path.length, total.lng / path.length];
}

export const allTianguisRoutes: TianguisRoute[] = ((rawTianguisData?.features ?? []) as RawFeature[])
  .map((feature, index) => {
    const props = feature.properties ?? {};
    const coordinates = feature.geometry?.coordinates ?? [];
    const path = coordinates
      .map((coordinate) => {
        const lng = parseCoordinate(coordinate?.[0]);
        const lat = parseCoordinate(coordinate?.[1]);

        if (lat == null || lng == null) {
          return null;
        }

        return [lat, lng] as [number, number];
      })
      .filter(Boolean) as [number, number][];

    const position = getLineCenter(path);

    if (!position) {
      return null;
    }

    const day = sanitizeTianguisText(props.dia);
    const address =
      sanitizeTianguisText(props.direccion) ||
      sanitizeTianguisText(props.direccion_2) ||
      'Direccion no disponible';

    return {
      id: String(props.fid ?? index),
      name: `Tianguis ${day || 'del dia'}`,
      day,
      normalizedDay: normalizeTianguisDay(day),
      address,
      path,
      position,
      schedule: sanitizeTianguisText(props.horario) || '08:00 / 18:00',
      description:
        'Recorrido comercial al aire libre con productos locales, antojitos y articulos para el hogar.',
    };
  })
  .filter(Boolean) as TianguisRoute[];

export function getTianguisByDay(day: TianguisDayKey) {
  return allTianguisRoutes.filter((tianguis) => tianguis.normalizedDay === day);
}

export async function openTianguisDirections(
  destination?: [number, number] | null,
  origin?: [number, number] | null
) {
  const url = buildGoogleMapsDirectionsUrl(destination, origin);

  if (url !== '#') {
    await Linking.openURL(url);
  }
}

export function getTianguisMapHtml(routes: TianguisRoute[]) {
  const payload = routes.map((route) => ({
    id: route.id,
    path: route.path,
  }));

  return `<!DOCTYPE html>
  <html>
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      <style>
        html, body, #map { height: 100%; margin: 0; padding: 0; background: #f6e7d7; }
        .leaflet-control-attribution { font-size: 9px; }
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
        const routes = ${JSON.stringify(payload)};
        const map = L.map('map', { zoomControl: false }).setView(${JSON.stringify(nezaCenter)}, 13);
        let userCircle = null;
        let userMarker = null;
        const routeLayers = new Map();

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors'
        }).addTo(map);

        function fitRoute(route) {
          if (!route || !route.path || route.path.length < 2) return;
          map.flyToBounds(L.latLngBounds(route.path), {
            padding: [48, 48],
            maxZoom: 16,
            duration: 0.8
          });
        }

        routes.forEach((route) => {
          const layer = L.polyline(route.path, {
            color: '#63102a',
            weight: 7,
            opacity: 0.9,
            lineCap: 'round',
            lineJoin: 'round'
          }).addTo(map);

          routeLayers.set(String(route.id), layer);
          layer.on('click', () => {
            fitRoute(route);
            const message = JSON.stringify({ type: 'selectTianguis', id: route.id });
            if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
              window.ReactNativeWebView.postMessage(message);
            }
            if (window.parent) {
              window.parent.postMessage(message, '*');
            }
          });
        });

        if (routes.length) {
          const bounds = L.latLngBounds(routes.flatMap((route) => route.path));
          map.fitBounds(bounds, { padding: [24, 24], maxZoom: 13 });
        }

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

            if (data?.type === 'focusTianguis' && data?.id) {
              const route = routes.find((item) => String(item.id) === String(data.id));
              fitRoute(route);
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
