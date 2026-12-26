import { NextResponse } from 'next/server';
import { requireCrmAuth } from '../../../../lib/crmAuth';
import type { LandmarkCategory, NearbyLandmark } from '../../../../data/realEstateData';
import {
  formatDistanceFromKm,
  haversineDistanceKm,
  isValidLatLng,
} from '../../../../lib/landmarks';

const USER_AGENT = 'KansoRealEstateCRM/1.0 (https://sowebuild-real-estate.vercel.app)';

/**
 * GET /api/crm/places?q=<query>
 * Free Nominatim geocoding search (agent-only, results saved once in Supabase).
 */
export async function GET(request: Request) {
  const auth = await requireCrmAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(request.url);
  const query = (searchParams.get('q') || '').trim();
  if (query.length < 2) {
    return NextResponse.json({ results: [] });
  }

  try {
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('q', query);
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('limit', '5');
    url.searchParams.set('addressdetails', '0');

    const res = await fetch(url.toString(), {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: 'Location search service is temporarily busy. Try again in a moment.' },
        { status: 502 },
      );
    }

    const data = (await res.json()) as Array<{
      display_name: string;
      lat: string;
      lon: string;
    }>;

    const results = (Array.isArray(data) ? data : []).map((item) => ({
      label: item.display_name,
      lat: Number(item.lat),
      lng: Number(item.lon),
    }));

    return NextResponse.json({ results });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Search failed.' },
      { status: 500 },
    );
  }
}

interface OverpassElement {
  id: number;
  type: string;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

function classifyElement(tags: Record<string, string>): LandmarkCategory | null {
  if (tags.railway === 'subway_entrance' || tags.station === 'subway') return 'metro';
  if (tags.railway === 'station' || tags.railway === 'halt') return 'railway';
  if (tags.highway === 'bus_stop' || tags.amenity === 'bus_station') return 'bus';
  if (tags.amenity === 'marketplace' || tags.shop === 'supermarket') return 'market';
  if (tags.amenity === 'hospital' || tags.amenity === 'clinic') return 'hospital';
  if (tags.amenity === 'school' || tags.amenity === 'college') return 'school';
  if (tags.aeroway === 'aerodrome') return 'airport';
  if (tags.shop === 'mall') return 'mall';
  if (tags.leisure === 'park' || tags.natural === 'beach') return 'park';
  return null;
}

/**
 * POST /api/crm/places { lat, lng, radiusMeters? }
 * Free OpenStreetMap Overpass API query to auto-find nearby landmarks (agent-only).
 */
export async function POST(request: Request) {
  const auth = await requireCrmAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const lat = Number(body.lat);
    const lng = Number(body.lng);
    const radius = Math.min(Math.max(Number(body.radiusMeters || 4500), 500), 15000);

    if (!isValidLatLng(lat, lng)) {
      return NextResponse.json({ error: 'Valid latitude and longitude are required.' }, { status: 400 });
    }

    const query = `
[out:json][timeout:18];
(
  node["amenity"="marketplace"](around:${radius},${lat},${lng});
  way["amenity"="marketplace"](around:${radius},${lat},${lng});
  node["shop"="supermarket"](around:${radius},${lat},${lng});
  node["railway"~"^(station|halt|subway_entrance)$"](around:${radius},${lat},${lng});
  node["amenity"="bus_station"](around:${radius},${lat},${lng});
  node["highway"="bus_stop"]["name"](around:${radius},${lat},${lng});
  node["amenity"="hospital"](around:${radius},${lat},${lng});
  way["amenity"="hospital"](around:${radius},${lat},${lng});
  node["amenity"="school"]["name"](around:${radius},${lat},${lng});
  node["shop"="mall"]["name"](around:${radius},${lat},${lng});
  way["shop"="mall"]["name"](around:${radius},${lat},${lng});
  node["leisure"="park"]["name"](around:${radius},${lat},${lng});
  node["natural"="beach"]["name"](around:${radius},${lat},${lng});
);
out center 120;
`.trim();

    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        'User-Agent': USER_AGENT,
      },
      body: `data=${encodeURIComponent(query)}`,
      cache: 'no-store',
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: 'Overpass API is temporarily busy. Please try again in a few seconds.' },
        { status: 502 },
      );
    }

    const payload = (await res.json()) as { elements?: OverpassElement[] };
    const elements = payload.elements || [];

    const candidates: Array<NearbyLandmark & { km: number }> = [];
    const seenNames = new Set<string>();

    for (const el of elements) {
      const tags = el.tags || {};
      const name = (tags['name:en'] || tags.name || '').trim();
      if (!name) continue;
      const category = classifyElement(tags);
      if (!category) continue;

      const elLat = el.lat ?? el.center?.lat;
      const elLon = el.lon ?? el.center?.lon;
      if (typeof elLat !== 'number' || typeof elLon !== 'number') continue;

      const dedupeKey = `${category}:${name.toLowerCase()}`;
      if (seenNames.has(dedupeKey)) continue;
      seenNames.add(dedupeKey);

      const km = haversineDistanceKm(lat, lng, elLat, elLon);
      candidates.push({
        id: `osm-${el.type}-${el.id}`,
        category,
        name,
        distance: formatDistanceFromKm(km),
        travelTime: km < 1.2 ? `${Math.max(2, Math.round(km * 12))} min walk` : `${Math.max(3, Math.round(km * 3))} min drive`,
        latitude: Number(elLat.toFixed(6)),
        longitude: Number(elLon.toFixed(6)),
        km,
      });
    }

    // Keep up to 2 nearest per category, sorted by distance overall
    const byCat = new Map<LandmarkCategory, Array<NearbyLandmark & { km: number }>>();
    for (const item of candidates.sort((a, b) => a.km - b.km)) {
      const bucket = byCat.get(item.category) || [];
      if (bucket.length < 2) {
        bucket.push(item);
        byCat.set(item.category, bucket);
      }
    }

    const landmarks: NearbyLandmark[] = Array.from(byCat.values())
      .flat()
      .sort((a, b) => a.km - b.km)
      .slice(0, 10)
      .map(({ km: _km, ...rest }) => rest);

    return NextResponse.json({ landmarks });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Nearby place lookup failed.' },
      { status: 500 },
    );
  }
}
