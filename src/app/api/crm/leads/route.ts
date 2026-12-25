import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../../lib/supabaseAdmin';
import { demoGetHydratedLeads } from '../../../../lib/demoStore';

export async function GET() {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({
      configured: true,
      demoMode: true,
      leads: demoGetHydratedLeads(),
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
      supabase.from('tracking_events').select('*').order('created_at', { ascending: false }).limit(500),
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
      shares: (shares || []).filter((s) => s.lead_id === lead.id),
      sessions: (sessions || []).filter((sess) => sess.lead_id === lead.id),
      events: (events || []).filter((ev) => ev.lead_id === lead.id),
    }));

    return NextResponse.json({
      configured: true,
      demoMode: false,
      leads: hydratedLeads,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 },
    );
  }
}
