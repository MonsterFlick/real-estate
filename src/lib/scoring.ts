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
  | 'site_visit_requested';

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
};

export function getScoreDelta(
  eventType: TrackingEventType,
  existingEventsInSession: { event_type: string; score_delta: number }[] = [],
): number {
  if (eventType === 'time_spent') {
    const timeScoreSoFar = existingEventsInSession
      .filter((e) => e.event_type === 'time_spent')
      .reduce((sum, e) => sum + (e.score_delta || 0), 0);
    // Cap time_spent contribution at +20 per session
    if (timeScoreSoFar >= 20) return 0;
    return Math.min(5, 20 - timeScoreSoFar);
  }

  // Avoid inflating score if the exact same non-time action is repeated in one session
  const alreadyScored = existingEventsInSession.some(
    (e) => e.event_type === eventType && e.score_delta > 0,
  );
  if (alreadyScored) {
    return 0;
  }

  return BASE_EVENT_SCORES[eventType] ?? 0;
}

export function formatWhatsAppShareText(params: {
  title: string;
  price: string;
  configuration: string;
  sqft: number;
  location: string;
  trackingUrl: string;
}): string {
  return [
    `🏡 ${params.title}`,
    `Price: ${params.price}`,
    `Configuration: ${params.configuration}`,
    `Carpet Area: ${params.sqft.toLocaleString()} sq. ft.`,
    `Location: ${params.location}`,
    '',
    'View complete property details, images and floor plans:',
    params.trackingUrl,
  ].join('\n');
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, '');
  if (!digits) return '';
  if (digits.startsWith('+')) return digits;
  // Default to +91 for 10-digit Indian numbers or prepend +
  return digits.length === 10 ? `+91${digits}` : `+${digits}`;
}
