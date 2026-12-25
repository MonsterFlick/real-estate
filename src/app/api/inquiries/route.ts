import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../lib/supabaseAdmin';
import { PROPERTIES } from '../../../data/realEstateData';
import { normalizePhone, getScoreDelta } from '../../../lib/scoring';

export async function POST(request: Request) {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: 'Supabase is not configured. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.' },
      { status: 503 },
    );
  }

  try {
    const body = await request.json();
    const inquiryType = body.inquiryType === 'inquiry' ? 'inquiry' : 'site_visit';
    const rawPhone = String(body.phone || '');
    const countryCode = String(body.countryCode || '+91');
    const phone = normalizePhone(rawPhone, countryCode);
    const name = body.name ? String(body.name).trim() : null;
    const email = body.email ? String(body.email).trim() : null;
    const preferredDate = body.preferredDate ? String(body.preferredDate).trim() : null;
    const notes = body.notes ? String(body.notes).trim() : null;
    const propertyId = String(body.propertyId || '');
    const token = body.token ? String(body.token) : null;

    if (!phone || phone.length < 8) {
      return NextResponse.json(
        { error: 'Please enter a valid mobile number.' },
        { status: 400 },
      );
    }

    const property = PROPERTIES.find((p) => p.id === propertyId);
    const eventType = inquiryType === 'site_visit' ? 'site_visit_requested' : 'inquiry_submitted';
    const scoreDelta = getScoreDelta(eventType, []);
    const nextStatus = inquiryType === 'site_visit' ? 'site_visit_booked' : 'new';

    // Check if there is an active share token to link share_id / lead_id
    let shareId: string | null = null;
    let leadId: string | null = null;

    if (token) {
      const { data: share } = await supabase
        .from('property_shares')
        .select('id, lead_id')
        .eq('token', token)
        .maybeSingle();
      if (share) {
        shareId = share.id;
        leadId = share.lead_id;
      }
    }

    // Find or upsert lead by phone
    if (!leadId) {
      const { data: existingLead } = await supabase
        .from('leads')
        .select('*')
        .eq('phone', phone)
        .maybeSingle();
      if (existingLead) {
        leadId = existingLead.id;
      }
    }

    const nowIso = new Date().toISOString();

    if (!leadId) {
      const insertPayload: Record<string, unknown> = {
        phone,
        name,
        email,
        status: nextStatus,
        source: inquiryType,
        notes,
        interest_score: scoreDelta,
        last_active_at: nowIso,
      };
      const { data: inserted, error: insErr } = await supabase
        .from('leads')
        .insert(insertPayload)
        .select('id')
        .single();

      if (insErr) {
        // Fallback if schema migration hasn't added optional columns yet
        const { data: fallback, error: fbErr } = await supabase
          .from('leads')
          .insert({
            phone,
            name,
            interest_score: scoreDelta,
            last_active_at: nowIso,
          })
          .select('id')
          .single();
        if (fbErr || !fallback) {
          return NextResponse.json({ error: fbErr?.message || insErr.message }, { status: 500 });
        }
        leadId = fallback.id;
      } else {
        leadId = inserted.id;
      }
    } else {
      const { data: currentLead } = await supabase
        .from('leads')
        .select('interest_score, name, email')
        .eq('id', leadId)
        .maybeSingle();

      const updatePayload: Record<string, unknown> = {
        interest_score: (currentLead?.interest_score || 0) + scoreDelta,
        last_active_at: nowIso,
        ...(name ? { name } : {}),
        ...(email ? { email } : {}),
        ...(inquiryType === 'site_visit' ? { status: 'site_visit_booked' } : {}),
        ...(notes ? { notes } : {}),
      };

      const { error: updErr } = await supabase.from('leads').update(updatePayload).eq('id', leadId);
      if (updErr) {
        await supabase
          .from('leads')
          .update({
            interest_score: (currentLead?.interest_score || 0) + scoreDelta,
            last_active_at: nowIso,
            ...(name ? { name } : {}),
          })
          .eq('id', leadId);
      }
    }

    // Record timeline event (share_id may be null for organic inquiries)
    const { error: evErr } = await supabase.from('tracking_events').insert({
      share_id: shareId,
      lead_id: leadId,
      property_id: property?.id || propertyId,
      event_type: eventType,
      metadata: {
        inquiryType,
        propertyTitle: property?.title || propertyId,
        email,
        preferredDate,
        notes,
        source: shareId ? 'tracked_share' : 'website_direct',
      },
      score_delta: scoreDelta,
    });

    if (evErr && shareId === null) {
      // Non-fatal if user hasn't dropped NOT NULL on share_id yet
      return NextResponse.json({
        ok: true,
        leadId,
        warning:
          'Lead saved. Re-run supabase/schema.sql so direct website inquiries also appear in Activity Timeline.',
      });
    }

    return NextResponse.json({
      ok: true,
      leadId,
      eventType,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 },
    );
  }
}
