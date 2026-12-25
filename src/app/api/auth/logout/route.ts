import { NextResponse } from 'next/server';
import { CRM_COOKIE_NAME } from '../../../../lib/crmAuth';

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(CRM_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return response;
}
