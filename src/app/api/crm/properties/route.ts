import { NextResponse, connection } from 'next/server';
import { getSupabaseAdmin } from '../../../../lib/supabaseAdmin';
import { getAllProperties } from '../../../../lib/propertiesServer';

export async function GET() {
  await connection();
  const result = await getAllProperties();
  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }

  try {
    const body = await request.json();
    const title = String(body.title || '').trim();
    if (!title) {
      return NextResponse.json({ error: 'Property title is required.' }, { status: 400 });
    }

    const slug =
      String(body.id || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-') ||
      `${title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')}-${Date.now().toString(36)}`;

    const image = String(body.image || '/images/hero-villa.jpg').trim();

    const { data, error } = await supabase
      .from('properties')
      .insert({
        id: slug,
        title,
        location: String(body.location || 'Mumbai, Maharashtra').trim(),
        price: String(body.price || '₹5 Cr').trim(),
        price_value: Number(body.priceValue || 50000000),
        category: String(body.category || 'Buy'),
        type: String(body.type || 'Villa'),
        configuration: String(body.configuration || '4 BHK Residence').trim(),
        beds: Number(body.beds || 4),
        baths: Number(body.baths || 4),
        sqft: Number(body.sqft || 3200),
        image,
        gallery: Array.isArray(body.gallery) && body.gallery.length > 0 ? body.gallery : [image],
        floor_plan_specs: Array.isArray(body.floorPlanSpecs) ? body.floorPlanSpecs : [],
        tag: String(body.tag || 'New Listing').trim(),
        description: String(body.description || '').trim(),
        architect: String(body.architect || 'Kanso Studio').trim(),
        year_built: Number(body.yearBuilt || 2026),
      })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json(
        {
          error: error.message.includes('properties')
            ? 'Run the updated supabase/schema.sql to create the properties table.'
            : error.message,
        },
        { status: 500 },
      );
    }

    return NextResponse.json({ property: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected error.' },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }

  try {
    const body = await request.json();
    const id = String(body.id || '').trim();
    if (!id) {
      return NextResponse.json({ error: 'Property id is required.' }, { status: 400 });
    }

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.title !== undefined) updates.title = String(body.title).trim();
    if (body.location !== undefined) updates.location = String(body.location).trim();
    if (body.price !== undefined) updates.price = String(body.price).trim();
    if (body.priceValue !== undefined) updates.price_value = Number(body.priceValue);
    if (body.category !== undefined) updates.category = String(body.category);
    if (body.type !== undefined) updates.type = String(body.type);
    if (body.configuration !== undefined) updates.configuration = String(body.configuration).trim();
    if (body.beds !== undefined) updates.beds = Number(body.beds);
    if (body.baths !== undefined) updates.baths = Number(body.baths);
    if (body.sqft !== undefined) updates.sqft = Number(body.sqft);
    if (body.image !== undefined) updates.image = String(body.image).trim();
    if (body.tag !== undefined) updates.tag = String(body.tag).trim();
    if (body.description !== undefined) updates.description = String(body.description).trim();
    if (body.architect !== undefined) updates.architect = String(body.architect).trim();
    if (body.yearBuilt !== undefined) updates.year_built = Number(body.yearBuilt);

    const { data, error } = await supabase
      .from('properties')
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      return NextResponse.json(
        {
          error: error.message.includes('properties')
            ? 'Run the updated supabase/schema.sql to create and seed the properties table.'
            : error.message,
        },
        { status: 500 },
      );
    }

    return NextResponse.json({ property: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected error.' },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Property id is required.' }, { status: 400 });
    }

    const { error } = await supabase.from('properties').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected error.' },
      { status: 500 },
    );
  }
}
