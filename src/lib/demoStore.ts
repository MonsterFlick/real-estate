import { randomBytes, randomUUID } from 'node:crypto';
import { getScoreDelta, type TrackingEventType } from './scoring';

export interface DemoLead {
  id: string;
  phone: string;
  name: string | null;
  interest_score: number;
  last_active_at: string;
  created_at: string;
}

export interface DemoShare {
  id: string;
  token: string;
  lead_id: string;
  property_id: string;
  agent_id: string;
  expires_at: string;
  revoked_at: string | null;
  open_count: number;
  first_opened_at: string | null;
  created_at: string;
}

export interface DemoSession {
  id: string;
  share_id: string;
  lead_id: string;
  fingerprint_id: string | null;
  user_agent: string | null;
  is_returning: boolean;
  started_at: string;
  last_seen_at: string;
}

export interface DemoEvent {
  id: string;
  session_id: string | null;
  share_id: string;
  lead_id: string;
  property_id: string;
  event_type: string;
  metadata: Record<string, unknown>;
  score_delta: number;
  created_at: string;
}

interface DemoDb {
  leads: DemoLead[];
  shares: DemoShare[];
  sessions: DemoSession[];
  events: DemoEvent[];
}

function createInitialDemoDb(): DemoDb {
  const now = Date.now();
  const iso = (offsetMs: number) => new Date(now + offsetMs).toISOString();
  const day = 24 * 60 * 60 * 1000;

  const lead1Id = 'demo-lead-rohan';
  const lead2Id = 'demo-lead-ananya';
  const lead3Id = 'demo-lead-vikram';

  const share1Id = 'demo-share-1';
  const share2Id = 'demo-share-2';
  const share3Id = 'demo-share-3';

  const sess1Id = 'demo-sess-1';
  const sess2Id = 'demo-sess-2';
  const sess3Id = 'demo-sess-3';

  return {
    leads: [
      {
        id: lead1Id,
        phone: '+919876543210',
        name: 'Rohan Sharma',
        interest_score: 65,
        last_active_at: iso(-12 * 60 * 1000),
        created_at: iso(-2 * day),
      },
      {
        id: lead2Id,
        phone: '+919820112233',
        name: 'Ananya Patel',
        interest_score: 40,
        last_active_at: iso(-3 * 60 * 60 * 1000),
        created_at: iso(-3 * day),
      },
      {
        id: lead3Id,
        phone: '+13105550177',
        name: 'Vikram Mehta',
        interest_score: 10,
        last_active_at: iso(-5 * day),
        created_at: iso(-10 * day),
      },
    ],
    shares: [
      {
        id: share1Id,
        token: 'demo-rohan-malibu',
        lead_id: lead1Id,
        property_id: 'pacific-cliff-pavilion',
        agent_id: 'elena-vance',
        expires_at: iso(28 * day),
        revoked_at: null,
        open_count: 2,
        first_opened_at: iso(-1 * day),
        created_at: iso(-2 * day),
      },
      {
        id: share2Id,
        token: 'demo-ananya-ridge',
        lead_id: lead2Id,
        property_id: 'evergreen-ridge-house',
        agent_id: 'marcus-chen',
        expires_at: iso(27 * day),
        revoked_at: null,
        open_count: 1,
        first_opened_at: iso(-3 * 60 * 60 * 1000),
        created_at: iso(-3 * day),
      },
      {
        id: share3Id,
        token: 'demo-vikram-expired',
        lead_id: lead3Id,
        property_id: 'solstice-glass-estate',
        agent_id: 'julian-brooks',
        expires_at: iso(-1 * day),
        revoked_at: null,
        open_count: 1,
        first_opened_at: iso(-5 * day),
        created_at: iso(-10 * day),
      },
    ],
    sessions: [
      {
        id: sess2Id,
        share_id: share1Id,
        lead_id: lead1Id,
        fingerprint_id: 'fp_rohan_chrome_mac',
        user_agent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X)',
        is_returning: true,
        started_at: iso(-18 * 60 * 1000),
        last_seen_at: iso(-12 * 60 * 1000),
      },
      {
        id: sess1Id,
        share_id: share1Id,
        lead_id: lead1Id,
        fingerprint_id: 'fp_rohan_chrome_mac',
        user_agent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X)',
        is_returning: false,
        started_at: iso(-1 * day),
        last_seen_at: iso(-1 * day + 4 * 60 * 1000),
      },
      {
        id: sess3Id,
        share_id: share2Id,
        lead_id: lead2Id,
        fingerprint_id: 'fp_ananya_ios_safari',
        user_agent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)',
        is_returning: false,
        started_at: iso(-3 * 60 * 60 * 1000),
        last_seen_at: iso(-3 * 60 * 60 * 1000 + 2 * 60 * 1000),
      },
    ],
    events: [
      {
        id: 'demo-ev-1',
        session_id: sess2Id,
        share_id: share1Id,
        lead_id: lead1Id,
        property_id: 'pacific-cliff-pavilion',
        event_type: 'brochure_downloaded',
        metadata: {},
        score_delta: 10,
        created_at: iso(-12 * 60 * 1000),
      },
      {
        id: 'demo-ev-2',
        session_id: sess2Id,
        share_id: share1Id,
        lead_id: lead1Id,
        property_id: 'pacific-cliff-pavilion',
        event_type: 'emi_calculator_used',
        metadata: { downPaymentPct: 20 },
        score_delta: 10,
        created_at: iso(-14 * 60 * 1000),
      },
      {
        id: 'demo-ev-3',
        session_id: sess2Id,
        share_id: share1Id,
        lead_id: lead1Id,
        property_id: 'pacific-cliff-pavilion',
        event_type: 'returning_visit',
        metadata: {},
        score_delta: 15,
        created_at: iso(-18 * 60 * 1000),
      },
      {
        id: 'demo-ev-4',
        session_id: sess1Id,
        share_id: share1Id,
        lead_id: lead1Id,
        property_id: 'pacific-cliff-pavilion',
        event_type: 'floor_plan_viewed',
        metadata: {},
        score_delta: 10,
        created_at: iso(-1 * day + 2 * 60 * 1000),
      },
      {
        id: 'demo-ev-5',
        session_id: sess1Id,
        share_id: share1Id,
        lead_id: lead1Id,
        property_id: 'pacific-cliff-pavilion',
        event_type: 'gallery_interaction',
        metadata: { imageIndex: 1 },
        score_delta: 10,
        created_at: iso(-1 * day + 60 * 1000),
      },
      {
        id: 'demo-ev-6',
        session_id: sess1Id,
        share_id: share1Id,
        lead_id: lead1Id,
        property_id: 'pacific-cliff-pavilion',
        event_type: 'property_opened',
        metadata: {},
        score_delta: 10,
        created_at: iso(-1 * day),
      },
      {
        id: 'demo-ev-7',
        session_id: sess3Id,
        share_id: share2Id,
        lead_id: lead2Id,
        property_id: 'evergreen-ridge-house',
        event_type: 'whatsapp_contact_clicked',
        metadata: { agentName: 'Marcus Chen' },
        score_delta: 25,
        created_at: iso(-3 * 60 * 60 * 1000 + 90 * 1000),
      },
      {
        id: 'demo-ev-8',
        session_id: sess3Id,
        share_id: share2Id,
        lead_id: lead2Id,
        property_id: 'evergreen-ridge-house',
        event_type: 'time_spent',
        metadata: { seconds: 30 },
        score_delta: 5,
        created_at: iso(-3 * 60 * 60 * 1000 + 45 * 1000),
      },
      {
        id: 'demo-ev-9',
        session_id: sess3Id,
        share_id: share2Id,
        lead_id: lead2Id,
        property_id: 'evergreen-ridge-house',
        event_type: 'property_opened',
        metadata: {},
        score_delta: 10,
        created_at: iso(-3 * 60 * 60 * 1000),
      },
    ],
  };
}

const globalForDemo = globalThis as unknown as { __kansoDemoDb?: DemoDb };

function getDb(): DemoDb {
  if (!globalForDemo.__kansoDemoDb) {
    globalForDemo.__kansoDemoDb = createInitialDemoDb();
  }
  return globalForDemo.__kansoDemoDb;
}

export function demoCreateShare(params: {
  phone: string;
  name: string | null;
  propertyId: string;
  agentId: string;
  expiryDays: number;
}) {
  const db = getDb();
  const nowIso = new Date().toISOString();
  let lead = db.leads.find((l) => l.phone === params.phone);

  if (!lead) {
    lead = {
      id: randomUUID(),
      phone: params.phone,
      name: params.name,
      interest_score: 0,
      last_active_at: nowIso,
      created_at: nowIso,
    };
    db.leads.unshift(lead);
  } else if (params.name && !lead.name) {
    lead.name = params.name;
  }

  const share: DemoShare = {
    id: randomUUID(),
    token: randomBytes(12).toString('base64url'),
    lead_id: lead.id,
    property_id: params.propertyId,
    agent_id: params.agentId,
    expires_at: new Date(Date.now() + params.expiryDays * 24 * 60 * 60 * 1000).toISOString(),
    revoked_at: null,
    open_count: 0,
    first_opened_at: null,
    created_at: nowIso,
  };

  db.shares.unshift(share);
  return { share, leadId: lead.id };
}

export function demoPatchShare(shareId: string, action: 'revoke' | 'extend', days = 30) {
  const db = getDb();
  const share = db.shares.find((s) => s.id === shareId);
  if (!share) return null;

  if (action === 'revoke') {
    share.revoked_at = new Date().toISOString();
  } else {
    share.revoked_at = null;
    share.expires_at = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
  }
  return share;
}

export function demoGetShareByToken(token: string) {
  return getDb().shares.find((s) => s.token === token) || null;
}

export function demoTrackEvent(params: {
  token: string;
  eventType: TrackingEventType;
  propertyId: string;
  fingerprintId: string | null;
  sessionId: string | null;
  userAgent: string | null;
  metadata: Record<string, unknown>;
}) {
  const db = getDb();
  const share = db.shares.find((s) => s.token === params.token);
  if (!share) return { status: 404 as const, error: 'Share link not found.' };

  const isRevoked = Boolean(share.revoked_at);
  const isExpired = new Date(share.expires_at).getTime() <= Date.now();
  if (isRevoked || isExpired) {
    return { status: 410 as const, error: 'Share link expired or revoked.' };
  }

  let session = params.sessionId
    ? db.sessions.find((s) => s.id === params.sessionId) || null
    : null;
  let isReturningVisit = false;

  if (session) {
    session.last_seen_at = new Date().toISOString();
    if (params.fingerprintId) session.fingerprint_id = params.fingerprintId;
  } else {
    const prior = db.sessions.filter((s) =>
      params.fingerprintId
        ? s.lead_id === share.lead_id && s.fingerprint_id === params.fingerprintId
        : s.lead_id === share.lead_id,
    ).length;

    isReturningVisit = prior > 0;
    const nowIso = new Date().toISOString();
    session = {
      id: randomUUID(),
      share_id: share.id,
      lead_id: share.lead_id,
      fingerprint_id: params.fingerprintId,
      user_agent: params.userAgent,
      is_returning: isReturningVisit,
      started_at: nowIso,
      last_seen_at: nowIso,
    };
    db.sessions.unshift(session);
  }

  const sessionEvents = db.events.filter((e) => e.session_id === session.id);
  const effectiveEvent: TrackingEventType =
    params.eventType === 'property_opened' && isReturningVisit
      ? 'returning_visit'
      : params.eventType;

  const scoreDelta = getScoreDelta(effectiveEvent, sessionEvents);
  const nowIso = new Date().toISOString();

  db.events.unshift({
    id: randomUUID(),
    session_id: session.id,
    share_id: share.id,
    lead_id: share.lead_id,
    property_id: params.propertyId || share.property_id,
    event_type: effectiveEvent,
    metadata: {
      ...params.metadata,
      ...(params.fingerprintId ? { fingerprintId: params.fingerprintId } : {}),
    },
    score_delta: scoreDelta,
    created_at: nowIso,
  });

  if (effectiveEvent === 'property_opened' || effectiveEvent === 'returning_visit') {
    share.open_count += 1;
    if (!share.first_opened_at) share.first_opened_at = nowIso;
  }

  const lead = db.leads.find((l) => l.id === share.lead_id);
  let interestScore = 0;
  if (lead) {
    lead.interest_score += scoreDelta;
    lead.last_active_at = nowIso;
    interestScore = lead.interest_score;
  }

  return {
    status: 200 as const,
    sessionId: session.id,
    eventType: effectiveEvent,
    scoreDelta,
    interestScore,
  };
}

export function demoGetHydratedLeads() {
  const db = getDb();
  return [...db.leads]
    .sort(
      (a, b) =>
        new Date(b.last_active_at).getTime() - new Date(a.last_active_at).getTime(),
    )
    .map((lead) => ({
      ...lead,
      shares: db.shares.filter((s) => s.lead_id === lead.id),
      sessions: db.sessions.filter((sess) => sess.lead_id === lead.id),
      events: db.events.filter((ev) => ev.lead_id === lead.id),
    }));
}
