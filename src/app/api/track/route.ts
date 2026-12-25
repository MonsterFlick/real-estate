import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../lib/supabaseAdmin';
import { getScoreDelta, type TrackingEventType } from '../../../lib/scoring';
import { demoTrackEvent } from '../../../lib/demoStore';

const VALID_EVENTS = new Set<TrackingEventType>([
  'property_opened',
  'returning_visit',
  'time_spent',
  'gallery_interaction',
  'floor_plan_viewed',
  'brochure_downloaded',
  'emi_calculator_used',
  'property_favorited',
  'property_compared',
  'similar_property_viewed',
  'whatsapp_contact_clicked',
  'site_visit_requested',
]);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const token = String(body.token || '');
    const eventType = String(body.eventType || '') as TrackingEventType;
    const propertyId = String(body.propertyId || '');
    const fingerprintId = body.fingerprintId ? String(body.fingerprintId) : null;
    const clientSessionId = body.sessionId ? String(body.sessionId) : null;
    const metadata = (body.metadata && typeof body.metadata === 'object' ? body.metadata : {}) as Record<
      string,
      unknown
    >;

    if (!token || !VALID_EVENTS.has(eventType)) {
      return NextResponse.json({ error: 'Invalid token or eventType.' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    // Demo fallback when Supabase is not configured
    if (!supabase) {
      const result = demoTrackEvent({
        token,
        eventType,
        propertyId,
        fingerprintId,
        sessionId: clientSessionId,
        userAgent: request.headers.get('user-agent'),
        metadata,
      });
      if (result.status !== 200) {
        return NextResponse.json({ error: result.error }, { status: result.status });
      }
      return NextResponse.json({ ok: true, demoMode: true, ...result });
    }

    // Supabase mode
    const { data: share } = await supabase
      .from('property_shares')
      .select('*')
      .eq('token', token)
      .maybeSingle();

    if (!share) {
      return NextResponse.json({ error: 'Share link not found.' }, { status: 404 });
    }

    const isRevoked = Boolean(share.revoked_at);
    const isExpired = new Date(share.expires_at).getTime() <= Date.now();
    if (isRevoked || isExpired) {
      return NextResponse.json({ error: 'Share link expired or revoked.' }, { status: 410 });
    }

    let sessionId = clientSessionId;
    let isReturningVisit = false;

    if (sessionId) {
      const { data: existingSession } = await supabase
        .from('visitor_sessions')
        .select('id')
        .eq('id', sessionId)
        .maybeSingle();

      if (existingSession) {
        await supabase
          .from('visitor_sessions')
          .update({
            last_seen_at: new Date().toISOString(),
            ...(fingerprintId ? { fingerprint_id: fingerprintId } : {}),
          })
          .eq('id', sessionId);
      } else {
        sessionId = null;
      }
    }

    if (!sessionId) {
      let priorCount = 0;
      if (fingerprintId) {
        const { count } = await supabase
          .from('visitor_sessions')
          .select('id', { count: 'exact', head: true })
          .eq('lead_id', share.lead_id)
          .eq('fingerprint_id', fingerprintId);
        priorCount = count ?? 0;
      } else {
        const { count } = await supabase
          .from('visitor_sessions')
          .select('id', { count: 'exact', head: true })
          .eq('lead_id', share.lead_id);
        priorCount = count ?? 0;
      }

      isReturningVisit = priorCount > 0;
      const userAgent = request.headers.get('user-agent') || null;

      const { data: newSession, error: sessErr } = await supabase
        .from('visitor_sessions')
        .insert({
          share_id: share.id,
          lead_id: share.lead_id,
          fingerprint_id: fingerprintId,
          user_agent: userAgent,
          is_returning: isReturningVisit,
        })
        .select('id')
        .single();

      if (sessErr || !newSession) {
        return NextResponse.json({ error: 'Failed to create session.' }, { status: 500 });
      }
      sessionId = newSession.id;
    }

    const { data: sessionEvents } = await supabase
      .from('tracking_events')
      .select('event_type, score_delta')
      .eq('session_id', sessionId);

    const effectiveEvent: TrackingEventType =
      eventType === 'property_opened' && isReturningVisit ? 'returning_visit' : eventType;

    const scoreDelta = getScoreDelta(effectiveEvent, sessionEvents ?? []);

    await supabase.from('tracking_events').insert({
      session_id: sessionId,
      share_id: share.id,
      lead_id: share.lead_id,
      property_id: propertyId || share.property_id,
      event_type: effectiveEvent,
      metadata: {
        ...metadata,
        ...(fingerprintId ? { fingerprintId } : {}),
      },
      score_delta: scoreDelta,
    });

    if (effectiveEvent === 'property_opened' || effectiveEvent === 'returning_visit') {
      await supabase
        .from('property_shares')
        .update({
          open_count: (share.open_count || 0) + 1,
          first_opened_at: share.first_opened_at || new Date().toISOString(),
        })
        .eq('id', share.id);
    }

    const { data: lead } = await supabase
      .from('leads')
      .select('interest_score')
      .eq('id', share.lead_id)
      .single();

    const nextScore = (lead?.interest_score || 0) + scoreDelta;
    await supabase
      .from('leads')
      .update({
        interest_score: nextScore,
        last_active_at: new Date().toISOString(),
      })
      .eq('id', share.lead_id);

    return NextResponse.json({
      ok: true,
      sessionId,
      eventType: effectiveEvent,
      scoreDelta,
      interestScore: nextScore,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 },
    );
  }
}
