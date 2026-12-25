import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from './supabaseAdmin';

export const CRM_COOKIE_NAME = 'kanso_crm_token';

export interface AuthenticatedAgent {
  id: string;
  email?: string;
}

/**
 * Verifies the HttpOnly Supabase Auth access token cookie on the server.
 * Zero NEXT_PUBLIC_ keys required.
 */
export async function getAuthenticatedAgent(): Promise<AuthenticatedAgent | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  const cookieStore = await cookies();
  const token = cookieStore.get(CRM_COOKIE_NAME)?.value;
  if (!token) return null;

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) {
    return null;
  }

  return {
    id: data.user.id,
    email: data.user.email,
  };
}

export async function requireCrmAuth(): Promise<
  { agent: AuthenticatedAgent; errorResponse: null } | { agent: null; errorResponse: NextResponse }
> {
  const agent = await getAuthenticatedAgent();
  if (!agent) {
    return {
      agent: null,
      errorResponse: NextResponse.json(
        { error: 'Unauthorized. Please sign in at /crm/login.' },
        { status: 401 },
      ),
    };
  }
  return { agent, errorResponse: null };
}
