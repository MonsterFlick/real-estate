'use client';

import type { TrackingEventType } from './scoring';

const QUEUE_KEY = 'kanso_track_queue_v1';
const SESSION_KEY_PREFIX = 'kanso_sid_';
const FP_KEY = 'kanso_fp_v1';

interface QueuedEvent {
  token: string;
  propertyId: string;
  eventType: TrackingEventType;
  metadata?: Record<string, unknown>;
  sessionId?: string | null;
  fingerprintId?: string | null;
  queuedAt: number;
}

let fpPromise: Promise<string | null> | null = null;

export async function getBrowserFingerprint(): Promise<string | null> {
  if (typeof window === 'undefined') return null;

  const cached = window.localStorage.getItem(FP_KEY);
  if (cached) return cached;

  if (!fpPromise) {
    fpPromise = import('@fingerprintjs/fingerprintjs')
      .then((FingerprintJS) => FingerprintJS.load())
      .then((fp) => fp.get())
      .then((result) => {
        window.localStorage.setItem(FP_KEY, result.visitorId);
        return result.visitorId;
      })
      .catch(() => null);
  }

  return fpPromise;
}

function readQueue(): QueuedEvent[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as QueuedEvent[]) : [];
  } catch {
    return [];
  }
}

function writeQueue(items: QueuedEvent[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(QUEUE_KEY, JSON.stringify(items.slice(-50)));
  } catch {
    // Ignore storage quota errors
  }
}

export async function flushTrackingQueue(): Promise<void> {
  if (typeof window === 'undefined' || !navigator.onLine) return;
  const queue = readQueue();
  if (queue.length === 0) return;

  const remaining: QueuedEvent[] = [];

  for (const item of queue) {
    try {
      const res = await fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item),
        keepalive: true,
      });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data?.sessionId) {
          window.sessionStorage.setItem(`${SESSION_KEY_PREFIX}${item.token}`, data.sessionId);
        }
      } else if (res.status >= 500) {
        remaining.push(item);
      }
    } catch {
      remaining.push(item);
    }
  }

  writeQueue(remaining);
}

export async function trackPropertyEvent(params: {
  token?: string;
  propertyId: string;
  eventType: TrackingEventType;
  metadata?: Record<string, unknown>;
  useBeacon?: boolean;
}): Promise<void> {
  if (typeof window === 'undefined' || !params.token) return;

  const sessionId = window.sessionStorage.getItem(`${SESSION_KEY_PREFIX}${params.token}`);
  const fingerprintId = await getBrowserFingerprint();

  const payload: QueuedEvent = {
    token: params.token,
    propertyId: params.propertyId,
    eventType: params.eventType,
    metadata: params.metadata,
    sessionId,
    fingerprintId,
    queuedAt: Date.now(),
  };

  if (params.useBeacon && 'sendBeacon' in navigator) {
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const sent = navigator.sendBeacon('/api/track', blob);
    if (sent) return;
  }

  if (!navigator.onLine) {
    writeQueue([...readQueue(), payload]);
    return;
  }

  try {
    const res = await fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    });
    if (res.ok) {
      const data = await res.json().catch(() => null);
      if (data?.sessionId) {
        window.sessionStorage.setItem(`${SESSION_KEY_PREFIX}${params.token}`, data.sessionId);
      }
      void flushTrackingQueue();
    } else if (res.status >= 500) {
      writeQueue([...readQueue(), payload]);
    }
  } catch {
    writeQueue([...readQueue(), payload]);
  }
}
