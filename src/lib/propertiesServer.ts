import { getSupabaseAdmin } from './supabaseAdmin';
import { PROPERTIES, type Property } from '../data/realEstateData';

function mapRowToProperty(row: Record<string, unknown>): Property {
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
    image: String(row.image || '/images/hero-villa.jpg'),
    gallery: Array.isArray(row.gallery) ? (row.gallery as string[]) : [String(row.image || '/images/hero-villa.jpg')],
    floorPlanSpecs: Array.isArray(row.floor_plan_specs)
      ? (row.floor_plan_specs as Property['floorPlanSpecs'])
      : [],
    tag: String(row.tag || 'Featured'),
    description: String(row.description || ''),
    architect: String(row.architect || 'Kanso Studio'),
    yearBuilt: Number(row.year_built || 2025),
  };
}

export async function getAllProperties(): Promise<{ properties: Property[]; fromDb: boolean }> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return { properties: PROPERTIES, fromDb: false };

  const { data, error } = await supabase
    .from('properties')
    .select('*')
    .order('created_at', { ascending: false });

  if (error || !data || data.length === 0) {
    return { properties: PROPERTIES, fromDb: false };
  }

  return { properties: data.map((r) => mapRowToProperty(r as Record<string, unknown>)), fromDb: true };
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
