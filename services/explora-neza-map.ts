import { Asset } from 'expo-asset';
import { Linking, Platform } from 'react-native';

type RawFeature = {
  properties?: Record<string, any>;
  geometry?: {
    coordinates?: [number, number];
  };
};

export type MapPlace = {
  id: string;
  name: string;
  category: string;
  normalizedCategory: string;
  position: [number, number];
  description: string;
  image: string;
  address: string;
  phone: string;
  website: string;
  email: string;
};

const nezaCenter: [number, number] = [19.4006, -99.0148];
const rawMapData = require('@/data/mapa-completo.json');

export function getNezaCenter() {
  return nezaCenter;
}

export function sanitizeText(value?: string | null) {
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
    .replaceAll('Â°', '°')
    .replaceAll('Âº', 'º')
    .replaceAll('Â', '')
    .replaceAll('\n', ' ')
    .trim();
}

export function normalizeText(value = '') {
  return sanitizeText(value).toLowerCase().trim().replace(/\s+/g, ' ');
}

function normalizeOrderText(value = '') {
  return normalizeText(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function getCategoryPriority(category: string) {
  const text = normalizeOrderText(category);

  if (text.includes('zona') || text.includes('inter')) return 0;
  if (text.includes('mercad')) return 1;
  if (text.includes('igles')) return 2;
  if (text.includes('clin')) return 3;
  if (text.includes('hospit')) return 4;

  return Number.MAX_SAFE_INTEGER;
}

export function sortCategories(categories: string[]) {
  return [...categories].sort((left, right) => {
    const leftPriority = getCategoryPriority(left);
    const rightPriority = getCategoryPriority(right);

    if (
      leftPriority !== Number.MAX_SAFE_INTEGER ||
      rightPriority !== Number.MAX_SAFE_INTEGER
    ) {
      if (leftPriority !== rightPriority) {
        return leftPriority - rightPriority;
      }
    }

    return left.localeCompare(right, 'es', { sensitivity: 'base' });
  });
}

function parseCoordinate(value: unknown, fallback: number | null) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function isValidPosition(position?: [number, number] | null) {
  return (
    Array.isArray(position) &&
    position.length === 2 &&
    Number.isFinite(position[0]) &&
    Number.isFinite(position[1])
  );
}

export function getCategoryColor(category = '') {
  const text = normalizeOrderText(category);

  if (text.includes('iglesia')) return '#7A0F35';
  if (text.includes('policia')) return '#355C7D';
  if (text.includes('seguridad')) return '#355C7D';
  if (text.includes('bomberos')) return '#C0392B';
  if (text.includes('prote') || text.includes('civil')) return '#E67E22';
  if (text.includes('hospital')) return '#D63384';
  if (text.includes('clin')) return '#A23E6C';
  if (text.includes('mercado')) return '#A87C14';
  if (text.includes('zona') || text.includes('inter')) return '#235B4E';

  return '#611232';
}

function getCategoryIconAsset(category = '') {
  const text = normalizeOrderText(category);

  if (text.includes('iglesia')) return require('@/assets/img/iconos/religion.png');
  if (text.includes('policia')) return require('@/assets/img/iconos/Policia.png');
  if (text.includes('seguridad')) return require('@/assets/img/iconos/seguridad.png');
  if (text.includes('bomberos')) return require('@/assets/img/iconos/Bomberos.png');
  if (text.includes('prote') || text.includes('civil')) return require('@/assets/img/iconos/proteccion-civil.png');
  if (text.includes('hospital')) return require('@/assets/img/iconos/hospital.png');
  if (text.includes('clin')) return require('@/assets/img/iconos/clinica.png');
  if (text.includes('mercado')) return require('@/assets/img/iconos/mercado.png');
  if (text.includes('zona') || text.includes('inter')) return require('@/assets/img/iconos/zona.png');

  return require('@/assets/img/iconos/ubicacion.png');
}

export function getCategoryIconUri(category = '') {
  const asset = Asset.fromModule(getCategoryIconAsset(category));
  return asset?.uri || '';
}

export const mapPlaces: MapPlace[] = ((rawMapData?.features ?? []) as RawFeature[])
  .map((feature) => {
    const props = feature.properties ?? {};
    const coordinates = feature.geometry?.coordinates ?? [];
    const lng = parseCoordinate(coordinates[0], null);
    const lat = parseCoordinate(coordinates[1], null);

    if (lat == null || lng == null) {
      return null;
    }

    const category = sanitizeText(props.nombre_act) || 'Sin categoria';
    const position: [number, number] = [lat, lng];

    if (!isValidPosition(position)) {
      return null;
    }

    return {
      id: String(props.fid ?? `${lat}-${lng}`),
      name: sanitizeText(props.nom_estab) || 'Lugar sin nombre',
      category,
      normalizedCategory: normalizeText(category),
      position,
      description:
        sanitizeText(props.nombre_act) || 'Punto de interes cargado desde GeoJSON.',
      image: sanitizeText(props.imagen) || '',
      address: sanitizeText(props.direccion) || sanitizeText(props.nom_vial),
      phone: sanitizeText(props.telefono),
      website: sanitizeText(props.www),
      email: sanitizeText(props.correoelec),
    } satisfies MapPlace;
  })
  .filter(Boolean) as MapPlace[];

export const mapCategories = sortCategories(
  [...new Set(mapPlaces.map((place) => place.category).filter(Boolean))]
);

export function searchMapPlaces(query: string) {
  const normalizedQuery = normalizeText(query);

  if (!normalizedQuery) {
    return [];
  }

  return mapPlaces
    .filter((place) => {
      return (
        normalizeText(place.name).includes(normalizedQuery) ||
        place.normalizedCategory.includes(normalizedQuery) ||
        normalizeText(place.address).includes(normalizedQuery)
      );
    })
    .slice(0, 6);
}

export function filterPlacesByCategoryAndQuery(category: string, query: string) {
  const normalizedQuery = normalizeText(query);

  return mapPlaces.filter((place) => {
    const matchesCategory = place.normalizedCategory === category;
    const matchesQuery =
      normalizedQuery === '' ||
      normalizeText(place.name).includes(normalizedQuery) ||
      place.normalizedCategory.includes(normalizedQuery) ||
      normalizeText(place.address).includes(normalizedQuery);

    return matchesCategory && matchesQuery;
  });
}

export function buildGoogleMapsDirectionsUrl(
  destination?: [number, number] | null,
  origin?: [number, number] | null
) {
  if (!isValidPosition(destination)) {
    return '#';
  }

  const params = new URLSearchParams({
    api: '1',
    destination: `${destination[0]},${destination[1]}`,
  });

  if (isValidPosition(origin)) {
    params.set('origin', `${origin[0]},${origin[1]}`);
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export async function openPlaceDirections(
  destination?: [number, number] | null,
  origin?: [number, number] | null
) {
  const url = buildGoogleMapsDirectionsUrl(destination, origin);

  if (url === '#') {
    return;
  }

  await Linking.openURL(url);
}

export function getMapHtml(args: {
  places: MapPlace[];
}) {
  const { places } = args;
  const center = getNezaCenter();
  const zoom = 13;

  const payload = places.map((place) => ({
    id: place.id,
    name: place.name,
    category: place.category,
    position: place.position,
    color: getCategoryColor(place.category),
    iconUrl: getCategoryIconUri(place.category),
  }));

  const placesJson = JSON.stringify(payload);
  const centerJson = JSON.stringify(center);

  return `<!DOCTYPE html>
  <html>
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      <style>
        html, body, #map { height: 100%; margin: 0; padding: 0; background: #d7e8ec; }
        .leaflet-control-attribution { font-size: 9px; }
        .marker-wrap {
          width: 48px;
          height: 52px;
          position: relative;
          display: flex;
          align-items: flex-start;
          justify-content: center;
          filter: drop-shadow(0 10px 20px rgba(0,0,0,0.24));
        }
        .marker-pin {
          width: 44px;
          height: 44px;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        }
        .marker-pin.selected {
          transform: scale(1.12);
        }
        .marker-pin img {
          width: 44px;
          height: 44px;
          object-fit: contain;
          display: block;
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
        const places = ${placesJson};
        const center = ${centerJson};
        const map = L.map('map', { zoomControl: false }).setView(center, ${zoom});
        let userCircle = null;
        let userMarker = null;

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors'
        }).addTo(map);

        places.forEach((place) => {
          const icon = L.divIcon({
            className: '',
            html: '<div class="marker-wrap"><div class="marker-pin"><img src="' + place.iconUrl + '" alt="' + place.category + '" /></div></div>',
            iconSize: [48, 52],
            iconAnchor: [24, 44]
          });

          const marker = L.marker(place.position, { icon }).addTo(map);
          marker.on('click', () => {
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
                map.flyTo(place.position, 15, { duration: 0.9 });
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
