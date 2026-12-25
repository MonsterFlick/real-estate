import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../lib/supabaseAdmin';
import { PROPERTIES, AGENTS } from '../../../data/realEstateData';
import { formatWhatsAppShareText, normalizePhone } from '../../../lib/scoring';
import { demoCreateShare, demoPatchShare } from '../../../lib/demoStore';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawPhone = String(body.phone || '');
    const phone = normalizePhone(rawPhone);
    const name = body.name ? String(body.name).trim() : null;
    const propertyId = String(body.propertyId || '');
    const agentId = String(body.agentId || AGENTS[0].id);
    const expiryDays = Math.min(Math.max(Number(body.expiryDays || 30), 1), 365);

    if (!phone || phone.length < 8) {
      return NextResponse.json({ error: 'Valid customer phone number is required.' }, { status: 400 });
    }

    const property = PROPERTIES.find((p) => p.id === propertyId);
    if (!property) {
      return NextResponse.json({ error: 'Invalid propertyId.' }, { status: 404 });
    }

    const origin =
      process.env.NEXT_PUBLIC_SITE_URL ||
      request.headers.get('origin') ||
      'http://localhost:3000';

    const supabase = getSupabaseAdmin();

    // Demo fallback when Supabase env vars are not set (e.g. Vercel preview)
    if (!supabase) {
      const { share, leadId } = demoCreateShare({
        phone,
        name,
        propertyId: property.id,
        agentId,
        expiryDays,
      });
      const trackingUrl = `${origin.replace(/\/$/, '')}/p/${share.token}`;
      const message = formatWhatsAppShareText({
        title: property.title,
        price: property.price,
        configuration: property.configuration,
        sqft: property.sqft,
        location: property.location,
        trackingUrl,
      });
      const waPhone = phone.replace(/[^\d]/g, '');
      const whatsappUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`;

      return NextResponse.json({
        demoMode: true,
        share,
        leadId,
        trackingUrl,
        message,
        whatsappUrl,
      });
    }

    // Supabase mode
    const { data: existingLead } = await supabase
      .from('leads')
      .select('*')
      .eq('phone', phone)
      .maybeSingle();

    let leadId = existingLead?.id as string | undefined;

    if (!leadId) {
      const { data: insertedLead, error: leadErr } = await supabase
        .from('leads')
        .insert({ phone, name })
        .select('id')
        .single();
      if (leadErr || !insertedLead) {
        return NextResponse.json({ error: leadErr?.message || 'Failed to create lead.' }, { status: 500 });
      }
      leadId = insertedLead.id;
    } else if (name && !existingLead?.name) {
      await supabase.from('leads').update({ name }).eq('id', leadId);
    }

    const token = randomBytes(16).toString('base64url');
    const expiresAt = new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000).toISOString();

    const { data: share, error: shareErr } = await supabase
      .from('property_shares')
      .insert({
        token,
        lead_id: leadId,
        property_id: property.id,
        agent_id: agentId,
        expires_at: expiresAt,
      })
      .select('*')
      .single();

    if (shareErr || !share) {
      return NextResponse.json({ error: shareErr?.message || 'Failed to create share link.' }, { status: 500 });
    }

    const trackingUrl = `${origin.replace(/\/$/, '')}/p/${token}`;
    const message = formatWhatsAppShareText({
      title: property.title,
      price: property.price,
      configuration: property.configuration,
      sqft: property.sqft,
      location: property.location,
      trackingUrl,
    });
    const waPhone = phone.replace(/[^\d]/g, '');
    const whatsappUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`;

    return NextResponse.json({
      share,
      leadId,
      trackingUrl,
      message,
      whatsappUrl,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const shareId = String(body.shareId || '');
    const action = String(body.action || '') as 'revoke' | 'extend';
    const days = Math.min(Math.max(Number(body.days || 30), 1), 365);

    if (!shareId || (action !== 'revoke' && action !== 'extend')) {
      return NextResponse.json({ error: 'Valid shareId and action are required.' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    if (!supabase) {
      const share = demoPatchShare(shareId, action, days);
      if (!share) return NextResponse.json({ error: 'Share not found.' }, { status: 404 });
      return NextResponse.json({ demoMode: true, share });
    }

    if (action === 'revoke') {
      const { data, error } = await supabase
        .from('property_shares')
        .update({ revoked_at: new Date().toISOString() })
        .eq('id', shareId)
        .select('*')
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ share: data });
    }

    const newExpiry = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await supabase
      .from('property_shares')
      .update({ expires_at: newExpiry, revoked_at: null })
      .eq('id', shareId)
      .select('*')
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ share: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      { status: 500 },
    );
  }
}
