import { NextResponse, connection } from 'next/server';
import { getSupabaseAdmin } from '../../../../lib/supabaseAdmin';
import { getAllAgents } from '../../../../lib/propertiesServer';
import { requireCrmAuth } from '../../../../lib/crmAuth';

export async function GET() {
  await connection();
  const result = await getAllAgents();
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
    const name = String(body.name || '').trim();
    if (!name) {
      return NextResponse.json({ error: 'Advisor name is required.' }, { status: 400 });
    }

    const id =
      String(body.id || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-') ||
      `${name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')}-${Date.now().toString(36)}`;

    const { data, error } = await supabase
      .from('agents')
      .insert({
        id,
        name,
        role: String(body.role || 'Senior Advisor').trim(),
        region: String(body.region || 'Mumbai').trim(),
        volume: String(body.volume || '₹0 Cr+').trim(),
        deals: Number(body.deals || 0),
        phone: String(body.phone || '+91 98200 00000').trim(),
        image: String(body.image || '/images/hero-villa.jpg').trim(),
        bio: String(body.bio || '').trim(),
      })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json(
        {
          error: error.message.includes('agents')
            ? 'Run the updated supabase/schema.sql to create the agents table.'
            : error.message,
        },
        { status: 500 },
      );
    }

    return NextResponse.json({ agent: data });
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
      return NextResponse.json({ error: 'Advisor id is required.' }, { status: 400 });
    }

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.name !== undefined) updates.name = String(body.name).trim();
    if (body.role !== undefined) updates.role = String(body.role).trim();
    if (body.region !== undefined) updates.region = String(body.region).trim();
    if (body.volume !== undefined) updates.volume = String(body.volume).trim();
    if (body.deals !== undefined) updates.deals = Number(body.deals);
    if (body.phone !== undefined) updates.phone = String(body.phone).trim();
    if (body.image !== undefined) updates.image = String(body.image).trim();
    if (body.bio !== undefined) updates.bio = String(body.bio).trim();

    const { data, error } = await supabase
      .from('agents')
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ agent: data });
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
      return NextResponse.json({ error: 'Advisor id is required.' }, { status: 400 });
    }

    const { error } = await supabase.from('agents').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected error.' },
      { status: 500 },
    );
  }
}
