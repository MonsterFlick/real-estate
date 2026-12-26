import { getSupabaseAdmin } from './supabaseAdmin';
import { PROPERTIES, AGENTS, type Property, type AgentProfile } from '../data/realEstateData';
import { normalizeLandmarks } from './landmarks';

export function mapRowToProperty(row: Record<string, unknown>): Property {
  const image = String(row.image || '/images/hero-villa.jpg');
  return {
    id: String(row.id),
    title: String(row.title),
    location: String(row.location),
    price: String(row.price),
    priceValue: Number(row.price_value || 0),
    category: (row.category as Property['category']) || 'Buy',
    type: (row.type as Property['type']) || 'Villa',
    configuration: String(row.configuration || ''),
    beds: Number(row.beds || 0),
    baths: Number(row.baths || 0),
    sqft: Number(row.sqft || 0),
    image,
    gallery: Array.isArray(row.gallery) && row.gallery.length > 0 ? (row.gallery as string[]) : [image],
    floorPlanSpecs: Array.isArray(row.floor_plan_specs)
      ? (row.floor_plan_specs as Property['floorPlanSpecs'])
      : [],
    floorPlanUrls: Array.isArray(row.floor_plan_urls) ? (row.floor_plan_urls as string[]) : [],
    brochureUrl: row.brochure_url ? String(row.brochure_url) : null,
    reraId: row.rera_id ? String(row.rera_id) : null,
    possessionStatus: String(row.possession_status || 'Ready to Move'),
    listingStatus: (row.listing_status as Property['listingStatus']) || 'available',
    isFeatured: Boolean(row.is_featured),
    latitude:
      row.latitude !== null && row.latitude !== undefined && Number.isFinite(Number(row.latitude))
        ? Number(row.latitude)
        : null,
    longitude:
      row.longitude !== null && row.longitude !== undefined && Number.isFinite(Number(row.longitude))
        ? Number(row.longitude)
        : null,
    googleMapsUrl: row.google_maps_url ? String(row.google_maps_url) : null,
    nearbyLandmarks: normalizeLandmarks(row.nearby_landmarks),
    tag: String(row.tag || 'Featured'),
    description: String(row.description || ''),
    architect: String(row.architect || 'Kanso Studio'),
    yearBuilt: Number(row.year_built || 2025),
  };
}

export function mapRowToAgent(row: Record<string, unknown>): AgentProfile {
  return {
    id: String(row.id),
    name: String(row.name),
    role: String(row.role),
    region: String(row.region),
    volume: String(row.volume || '₹0 Cr+'),
    deals: Number(row.deals || 0),
    phone: String(row.phone),
    image: String(row.image),
    bio: row.bio ? String(row.bio) : '',
  };
}

export async function getAllProperties(options?: {
  includeDrafts?: boolean;
}): Promise<{ properties: Property[]; fromDb: boolean }> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return { properties: PROPERTIES, fromDb: false };

  let query = supabase.from('properties').select('*').order('created_at', { ascending: false });
  if (!options?.includeDrafts) {
    query = query.neq('listing_status', 'draft');
  }

  const { data, error } = await query;
  if (error || !data || data.length === 0) {
    return { properties: PROPERTIES, fromDb: false };
  }

  return {
    properties: data.map((r) => mapRowToProperty(r as Record<string, unknown>)),
    fromDb: true,
  };
}

export async function getPropertyById(id: string): Promise<Property | null> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from('properties')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (!error && data) {
      return mapRowToProperty(data as Record<string, unknown>);
    }
  }
  return PROPERTIES.find((p) => p.id === id) || null;
}

export async function getAllAgents(): Promise<{ agents: AgentProfile[]; fromDb: boolean }> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return { agents: AGENTS, fromDb: false };

  const { data, error } = await supabase
    .from('agents')
    .select('*')
    .order('created_at', { ascending: true });

  if (error || !data || data.length === 0) {
    return { agents: AGENTS, fromDb: false };
  }

  return {
    agents: data.map((r) => mapRowToAgent(r as Record<string, unknown>)),
    fromDb: true,
  };
}
