import { NextResponse, connection } from 'next/server';
import { getSupabaseAdmin } from '../../../../lib/supabaseAdmin';
import { normalizePhone } from '../../../../lib/scoring';

export async function GET() {
  await connection();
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
    const [
      { data: leads, error: leadsErr },
      { data: shares, error: sharesErr },
      { data: sessions, error: sessionsErr },
      { data: events, error: eventsErr },
    ] = await Promise.all([
      supabase.from('leads').select('*').order('last_active_at', { ascending: false }),
      supabase.from('property_shares').select('*').order('created_at', { ascending: false }),
      supabase.from('visitor_sessions').select('*').order('started_at', { ascending: false }),
      supabase.from('tracking_events').select('*').order('created_at', { ascending: false }).limit(600),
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

export async function PATCH(request: Request) {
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
