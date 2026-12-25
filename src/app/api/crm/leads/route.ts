import { NextResponse, connection } from 'next/server';
import { getSupabaseAdmin } from '../../../../lib/supabaseAdmin';
import { normalizePhone } from '../../../../lib/scoring';
import { requireCrmAuth } from '../../../../lib/crmAuth';

export async function GET(request: Request) {
  await connection();
  const auth = await requireCrmAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({
      configured: false,
      leads: [],
      message:
        'Supabase env vars missing. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to .env.local.',
    });
  }

  try {
    const { searchParams } = new URL(request.url);
    const leadId = searchParams.get('leadId');

    if (leadId) {
      const [
        { data: lead, error: leadErr },
        { data: shares },
        { data: sessions },
        { data: events },
      ] = await Promise.all([
        supabase.from('leads').select('*').eq('id', leadId).maybeSingle(),
        supabase.from('property_shares').select('*').eq('lead_id', leadId).order('created_at', { ascending: false }),
        supabase.from('visitor_sessions').select('*').eq('lead_id', leadId).order('started_at', { ascending: false }),
        supabase.from('tracking_events').select('*').eq('lead_id', leadId).order('created_at', { ascending: false }).limit(200),
      ]);

      if (leadErr) return NextResponse.json({ error: leadErr.message }, { status: 500 });
      if (!lead) return NextResponse.json({ error: 'Lead not found.' }, { status: 404 });

      return NextResponse.json({
        configured: true,
        lead: {
          ...lead,
          status: lead.status || 'new',
          source: lead.source || 'share',
          shares: shares || [],
          sessions: sessions || [],
          events: events || [],
        },
      });
    }

    const [
      { data: leads, error: leadsErr },
      { data: shares, error: sharesErr },
      { data: sessions, error: sessionsErr },
      { data: events, error: eventsErr },
    ] = await Promise.all([
      supabase.from('leads').select('*').order('last_active_at', { ascending: false }),
      supabase.from('property_shares').select('*').order('created_at', { ascending: false }),
      supabase.from('visitor_sessions').select('*').order('started_at', { ascending: false }),
      supabase.from('tracking_events').select('*').order('created_at', { ascending: false }).limit(1000),
    ]);

    if (leadsErr || sharesErr || sessionsErr || eventsErr) {
      return NextResponse.json(
        {
          configured: true,
          error:
            leadsErr?.message ||
            sharesErr?.message ||
            sessionsErr?.message ||
            eventsErr?.message,
        },
        { status: 500 },
      );
    }

    const hydratedLeads = (leads || []).map((lead) => ({
      ...lead,
      status: lead.status || 'new',
      source: lead.source || 'share',
      shares: (shares || []).filter((s) => s.lead_id === lead.id),
      sessions: (sessions || []).filter((sess) => sess.lead_id === lead.id),
      events: (events || []).filter((ev) => ev.lead_id === lead.id),
    }));

    return NextResponse.json({
      configured: true,
      leads: hydratedLeads,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 },
    );
  }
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
    const countryCode = String(body.countryCode || '+91');
    const phone = normalizePhone(String(body.phone || ''), countryCode);
    const name = body.name ? String(body.name).trim() : null;
    const email = body.email ? String(body.email).trim() : null;
    const status = String(body.status || 'new');
    const notes = body.notes ? String(body.notes).trim() : null;

    if (!phone || phone.length < 8) {
      return NextResponse.json({ error: 'Valid mobile number is required.' }, { status: 400 });
    }

    const { data: existing } = await supabase
      .from('leads')
      .select('id')
      .eq('phone', phone)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: 'A client with this mobile number already exists.', existingId: existing.id },
        { status: 409 },
      );
    }

    const { data, error } = await supabase
      .from('leads')
      .insert({
        phone,
        name,
        email,
        status,
        source: 'crm_manual',
        notes,
        last_active_at: new Date().toISOString(),
      })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ lead: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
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
    const leadId = String(body.leadId || '');
    if (!leadId) {
      return NextResponse.json({ error: 'leadId is required.' }, { status: 400 });
    }

    const updates: Record<string, unknown> = {};
    if (body.name !== undefined) updates.name = String(body.name).trim() || null;
    if (body.email !== undefined) updates.email = String(body.email).trim() || null;
    if (body.status !== undefined) updates.status = String(body.status);
    if (body.notes !== undefined) updates.notes = String(body.notes).trim() || null;
    if (body.phone !== undefined) {
      const normalized = normalizePhone(
        String(body.phone),
        body.countryCode ? String(body.countryCode) : '+91',
      );
      if (normalized.length < 8) {
        return NextResponse.json({ error: 'Valid phone number is required.' }, { status: 400 });
      }
      updates.phone = normalized;
    }

    const { data, error } = await supabase
      .from('leads')
      .update(updates)
      .eq('id', leadId)
      .select('*')
      .single();

    if (error) {
      return NextResponse.json(
        {
          error: error.message.includes('column')
            ? 'Run the updated supabase/schema.sql to enable status/email/notes columns.'
            : error.message,
        },
        { status: 500 },
      );
    }

    return NextResponse.json({ lead: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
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
    const leadId = searchParams.get('leadId') || searchParams.get('id');
    if (!leadId) {
      return NextResponse.json({ error: 'leadId is required.' }, { status: 400 });
    }

    const { error } = await supabase.from('leads').delete().eq('id', leadId);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 },
    );
  }
}
