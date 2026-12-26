import { NextResponse, connection } from 'next/server';
import { getSupabaseAdmin } from '../../../../lib/supabaseAdmin';
import { getAllProperties, getPropertyById } from '../../../../lib/propertiesServer';
import { requireCrmAuth, getAuthenticatedAgent } from '../../../../lib/crmAuth';

export async function GET(request: Request) {
  await connection();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (id) {
    const property = await getPropertyById(id);
    if (!property) {
      return NextResponse.json({ error: 'Property not found.' }, { status: 404 });
    }
    return NextResponse.json({ property });
  }

  const includeDraftsRequested = searchParams.get('includeDrafts') === '1';
  const authed = includeDraftsRequested ? await getAuthenticatedAgent() : null;
  const result = await getAllProperties({ includeDrafts: Boolean(authed) });
  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const auth = await requireCrmAuth();
  if (auth.errorResponse) return auth.errorResponse;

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

    const gallery = Array.isArray(body.gallery)
      ? body.gallery.map((u: unknown) => String(u).trim()).filter(Boolean)
      : [];
    const image = String(body.image || gallery[0] || '/images/hero-villa.jpg').trim();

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
        gallery: gallery.length > 0 ? gallery : [image],
        floor_plan_specs: Array.isArray(body.floorPlanSpecs) ? body.floorPlanSpecs : [],
        floor_plan_urls: Array.isArray(body.floorPlanUrls) ? body.floorPlanUrls : [],
        brochure_url: body.brochureUrl ? String(body.brochureUrl).trim() : null,
        rera_id: body.reraId ? String(body.reraId).trim() : null,
        possession_status: String(body.possessionStatus || 'Ready to Move').trim(),
        listing_status: String(body.listingStatus || 'available').trim(),
        is_featured: Boolean(body.isFeatured),
        latitude:
          body.latitude !== undefined && body.latitude !== null && body.latitude !== ''
            ? Number(body.latitude)
            : null,
        longitude:
          body.longitude !== undefined && body.longitude !== null && body.longitude !== ''
            ? Number(body.longitude)
            : null,
        google_maps_url: body.googleMapsUrl ? String(body.googleMapsUrl).trim() : null,
        nearby_landmarks: Array.isArray(body.nearbyLandmarks) ? body.nearbyLandmarks : [],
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
          error: error.message.includes('properties') || error.message.includes('column')
            ? 'Run the updated supabase/schema.sql to add all production property columns.'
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
  const auth = await requireCrmAuth();
  if (auth.errorResponse) return auth.errorResponse;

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
    if (body.gallery !== undefined && Array.isArray(body.gallery)) updates.gallery = body.gallery;
    if (body.floorPlanSpecs !== undefined && Array.isArray(body.floorPlanSpecs)) {
      updates.floor_plan_specs = body.floorPlanSpecs;
    }
    if (body.floorPlanUrls !== undefined && Array.isArray(body.floorPlanUrls)) {
      updates.floor_plan_urls = body.floorPlanUrls;
    }
    if (body.brochureUrl !== undefined) {
      updates.brochure_url = body.brochureUrl ? String(body.brochureUrl).trim() : null;
    }
    if (body.reraId !== undefined) {
      updates.rera_id = body.reraId ? String(body.reraId).trim() : null;
    }
    if (body.possessionStatus !== undefined) {
      updates.possession_status = String(body.possessionStatus).trim();
    }
    if (body.listingStatus !== undefined) {
      updates.listing_status = String(body.listingStatus).trim();
    }
    if (body.isFeatured !== undefined) updates.is_featured = Boolean(body.isFeatured);
    if (body.latitude !== undefined) {
      updates.latitude =
        body.latitude !== null && body.latitude !== '' && Number.isFinite(Number(body.latitude))
          ? Number(body.latitude)
          : null;
    }
    if (body.longitude !== undefined) {
      updates.longitude =
        body.longitude !== null && body.longitude !== '' && Number.isFinite(Number(body.longitude))
          ? Number(body.longitude)
          : null;
    }
    if (body.googleMapsUrl !== undefined) {
      updates.google_maps_url = body.googleMapsUrl ? String(body.googleMapsUrl).trim() : null;
    }
    if (body.nearbyLandmarks !== undefined && Array.isArray(body.nearbyLandmarks)) {
      updates.nearby_landmarks = body.nearbyLandmarks;
    }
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
          error: error.message.includes('properties') || error.message.includes('column')
            ? 'Run the updated supabase/schema.sql to create and migrate the properties table.'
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
  const auth = await requireCrmAuth();
  if (auth.errorResponse) return auth.errorResponse;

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
