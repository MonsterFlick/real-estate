export type LeadStatus =
  | 'new'
  | 'contacted'
  | 'shared'
  | 'site_visit_booked'
  | 'negotiation'
  | 'booked'
  | 'closed';

export const LEAD_STATUS_OPTIONS: { value: LeadStatus; label: string; color: string }[] = [
  { value: 'new', label: 'New', color: 'bg-sky-50 text-sky-700 border-sky-200' },
  { value: 'contacted', label: 'Contacted', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { value: 'shared', label: 'Properties Shared', color: 'bg-violet-50 text-violet-700 border-violet-200' },
  { value: 'site_visit_booked', label: 'Site Visit Booked', color: 'bg-amber-50 text-amber-800 border-amber-200' },
  { value: 'negotiation', label: 'Negotiation', color: 'bg-orange-50 text-orange-800 border-orange-200' },
  { value: 'booked', label: 'Property Booked', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  { value: 'closed', label: 'Closed', color: 'bg-stone-100 text-stone-700 border-stone-300' },
];

export type TrackingEventType =
  | 'property_opened'
  | 'returning_visit'
  | 'time_spent'
  | 'gallery_interaction'
  | 'floor_plan_viewed'
  | 'brochure_downloaded'
  | 'emi_calculator_used'
  | 'property_favorited'
  | 'property_compared'
  | 'similar_property_viewed'
  | 'whatsapp_contact_clicked'
  | 'site_visit_requested'
  | 'inquiry_submitted'
  | 'map_opened'
  | 'directions_clicked';

const BASE_EVENT_SCORES: Record<TrackingEventType, number> = {
  property_opened: 10,
  returning_visit: 15,
  time_spent: 5,
  gallery_interaction: 10,
  floor_plan_viewed: 10,
  brochure_downloaded: 10,
  emi_calculator_used: 10,
  property_favorited: 10,
  property_compared: 10,
  similar_property_viewed: 5,
  whatsapp_contact_clicked: 25,
  site_visit_requested: 25,
  inquiry_submitted: 20,
  map_opened: 10,
  directions_clicked: 15,
};

export function getScoreDelta(
  eventType: TrackingEventType,
  existingEventsInSession: { event_type: string; score_delta: number }[] = [],
): number {
  if (eventType === 'time_spent') {
    const timeScoreSoFar = existingEventsInSession
      .filter((e) => e.event_type === 'time_spent')
      .reduce((sum, e) => sum + (e.score_delta || 0), 0);
    if (timeScoreSoFar >= 20) return 0;
    return Math.min(5, 20 - timeScoreSoFar);
  }

  const alreadyScored = existingEventsInSession.some(
    (e) => e.event_type === eventType && e.score_delta > 0,
  );
  if (alreadyScored) {
    return 0;
  }

  return BASE_EVENT_SCORES[eventType] ?? 0;
}

/**
 * Clean ASCII/Markdown-safe WhatsApp message (no fragile 4-byte emoji encoding bugs).
 */
export function formatWhatsAppShareText(params: {
  title: string;
  price: string;
  configuration: string;
  sqft: number;
  location: string;
  trackingUrl: string;
}): string {
  return [
    `*${params.title}*`,
    `- *Price:* ${params.price}`,
    `- *Configuration:* ${params.configuration}`,
    `- *Carpet Area:* ${params.sqft.toLocaleString('en-IN')} sq. ft.`,
    `- *Location:* ${params.location}`,
    '',
    'View complete property details, photos & floor plans:',
    params.trackingUrl,
  ].join('\n');
}

export function normalizePhone(raw: string, countryCode = '+91'): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('+')) {
    return `+${trimmed.slice(1).replace(/[^\d]/g, '')}`;
  }
  const digits = trimmed.replace(/[^\d]/g, '');
  const code = countryCode.startsWith('+') ? countryCode.replace(/[^\d+]/g, '') : `+${countryCode.replace(/[^\d]/g, '')}`;
  if (!digits) return '';
  // Strip leading 0 for local numbers
  const cleanDigits = digits.startsWith('0') ? digits.slice(1) : digits;
  return `${code}${cleanDigits}`;
}
