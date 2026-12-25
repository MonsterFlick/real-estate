'use client';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Public client values (safe to expose in browser; overridden by env vars when set)
const FALLBACK_SUPABASE_URL = 'https://nmkjkfchnotlhtkbbhep.supabase.co';
const FALLBACK_SUPABASE_PUBLISHABLE_KEY =
  'sb_publishable_QFFj5CEpYa-RW3p1oxfnUA_ytiCTBMS';

let browserClient: SupabaseClient | null = null;

/**
 * Returns a browser-safe Supabase client using NEXT_PUBLIC_ env vars
 * (falling back to the project's public URL & publishable key).
 */
export function getSupabaseBrowser(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || FALLBACK_SUPABASE_URL;
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || FALLBACK_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    return null;
  }

  if (!browserClient) {
    browserClient = createClient(url, publishableKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  return browserClient;
}
