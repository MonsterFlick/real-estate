import type { LandmarkCategory, NearbyLandmark, Property } from '../data/realEstateData';

export interface LandmarkCategoryMeta {
  value: LandmarkCategory;
  label: string;
  color: string;
  bgTint: string;
  /** Inline SVG inner markup for Leaflet divIcon pins */
  svgPath: string;
}

export const LANDMARK_CATEGORIES: LandmarkCategoryMeta[] = [
  {
    value: 'market',
    label: 'Market',
    color: '#D96B27',
    bgTint: '#FBF3EE',
    svgPath:
      '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  },
  {
    value: 'railway',
    label: 'Railway Station',
    color: '#1D4ED8',
    bgTint: '#EFF6FF',
    svgPath:
      '<rect width="16" height="16" x="4" y="3" rx="2"/><path d="M4 11h16"/><path d="M12 3v8"/><path d="m8 19-2 3"/><path d="m18 22-2-3"/><path d="M8 15h.01"/><path d="M16 15h.01"/>',
  },
  {
    value: 'bus',
    label: 'Bus Stop',
    color: '#0F766E',
    bgTint: '#F0FDFA',
    svgPath:
      '<path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>',
  },
  {
    value: 'metro',
    label: 'Metro Station',
    color: '#6D28D9',
    bgTint: '#F5F3FF',
    svgPath:
      '<rect width="16" height="16" x="4" y="3" rx="2"/><path d="M4 11h16"/><path d="M8 15h.01"/><path d="M16 15h.01"/><path d="m8 19-2 3"/><path d="m18 22-2-3"/>',
  },
  {
    value: 'hospital',
    label: 'Hospital',
    color: '#DC2626',
    bgTint: '#FEF2F2',
    svgPath:
      '<path d="M12 6v4"/><path d="M14 14h-4"/><path d="M14 18h-4"/><path d="M14 8h-4"/><path d="M18 12h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h2"/><path d="M18 22V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v18"/>',
  },
  {
    value: 'school',
    label: 'School',
    color: '#B45309',
    bgTint: '#FFFBEB',
    svgPath:
      '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
  },
  {
    value: 'airport',
    label: 'Airport',
    color: '#0369A1',
    bgTint: '#F0F9FF',
    svgPath:
      '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
  },
  {
    value: 'mall',
    label: 'Shopping Mall',
    color: '#BE185D',
    bgTint: '#FDF2F8',
    svgPath:
      '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/>',
  },
  {
    value: 'park',
    label: 'Park / Beach',
    color: '#15803D',
    bgTint: '#F0FDF4',
    svgPath:
      '<path d="M10 10v.2A3 3 0 0 1 8.9 16H5a3 3 0 0 1-1-5.8V10a3 3 0 0 1 6 0Z"/><path d="M7 16v6"/><path d="M13 19v3"/><path d="M12 19h8.3a1 1 0 0 0 .7-1.7L18 14h.3a1 1 0 0 0 .7-1.7L16 9h.2a1 1 0 0 0 .8-1.7L13 3l-1.4 1.5"/>',
  },
];

export function getLandmarkMeta(category: LandmarkCategory): LandmarkCategoryMeta {
  return (
    LANDMARK_CATEGORIES.find((c) => c.value === category) || LANDMARK_CATEGORIES[0]
  );
}

/**
 * Extracts latitude & longitude from a pasted Google Maps URL or raw "lat, lng" string.
 */
export function parseCoordsFromInput(
  input: string,
): { lat: number; lng: number } | null {
  const trimmed = (input || '').trim();
  if (!trimmed) return null;

  // Match plain "18.6414, 72.8722"
  const plainMatch = trimmed.match(/^\s*(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/);
  if (plainMatch) {
    const lat = Number(plainMatch[1]);
    const lng = Number(plainMatch[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng };
  }

  // Match Google Maps "@lat,lng"
  const atMatch = trimmed.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng };
  }

  // Match "?q=lat,lng" or "ll=lat,lng" or "!3dLAT!4dLNG"
  const paramMatch = trimmed.match(/[?&](?:q|ll|query)=(-?\d{1,2}\.\d+)(?:%2C|,)(-?\d{1,3}\.\d+)/i);
  if (paramMatch) {
    const lat = Number(paramMatch[1]);
    const lng = Number(paramMatch[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng };
  }

  const bangMatch = trimmed.match(/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/);
  if (bangMatch) {
    const lat = Number(bangMatch[1]);
    const lng = Number(bangMatch[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng };
  }

  return null;
}

export function isValidLatLng(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/**
 * Haversine distance formatted nicely as "450 m" or "2.4 km".
 */
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatDistanceFromKm(km: number): string {
  if (km < 1) {
    const meters = Math.max(50, Math.round((km * 1000) / 50) * 50);
    return `${meters} m`;
  }
  return `${km.toFixed(1)} km`;
}

export function buildGoogleMapsLink(property: Pick<
  Property,
  'googleMapsUrl' | 'latitude' | 'longitude' | 'location' | 'title'
>): string {
  if (property.googleMapsUrl && /^https?:\/\//i.test(property.googleMapsUrl.trim())) {
    return property.googleMapsUrl.trim();
  }
  if (
    typeof property.latitude === 'number' &&
    typeof property.longitude === 'number' &&
    isValidLatLng(property.latitude, property.longitude)
  ) {
    return `https://www.google.com/maps/search/?api=1&query=${property.latitude},${property.longitude}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${property.title}, ${property.location}`,
  )}`;
}

export function hasLocationData(property: Property): boolean {
  const hasCoords =
    typeof property.latitude === 'number' &&
    typeof property.longitude === 'number' &&
    isValidLatLng(property.latitude, property.longitude);
  const hasUrl = Boolean(property.googleMapsUrl?.trim());
  const hasLandmarks = Array.isArray(property.nearbyLandmarks) && property.nearbyLandmarks.length > 0;
  return hasCoords || hasUrl || hasLandmarks;
}

export function normalizeLandmarks(raw: unknown): NearbyLandmark[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      id: String(item.id || `lm-${idx}`),
      category: (item.category as LandmarkCategory) || 'market',
      name: String(item.name || '').trim(),
      distance: String(item.distance || '').trim(),
      travelTime: item.travelTime ? String(item.travelTime).trim() : '',
      latitude:
        typeof item.latitude === 'number' && Number.isFinite(item.latitude)
          ? item.latitude
          : null,
      longitude:
        typeof item.longitude === 'number' && Number.isFinite(item.longitude)
          ? item.longitude
          : null,
    }))
    .filter((item) => item.name.length > 0);
}
