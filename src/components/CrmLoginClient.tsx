'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Lock, Mail, Loader2 } from 'lucide-react';
import { useToast } from './ToastProvider';

export default function CrmLoginClient() {
  const router = useRouter();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Sign-in failed.');
        toast.error(data.error || 'Sign-in failed.');
        return;
      }
      toast.success('Signed in to Kanso CRM.');
      router.push('/crm');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FBF9F6] px-4 py-12 text-[#141311]">
      <div className="w-full max-w-md rounded-3xl border border-[#141311]/10 bg-white p-8 shadow-[0_24px_60px_-24px_rgba(20,19,17,0.2)]">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-script text-3xl text-[#D96B27]">kanso</p>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#141311]/45">
              Advisory CRM
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#141311]/10 px-3 py-1.5 text-xs font-medium text-[#141311]/65 transition hover:bg-[#141311]/5 hover:text-[#141311]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Site
          </Link>
        </div>

        <h1 className="mt-7 text-2xl font-semibold tracking-tight text-[#141311]">
          Sign in to workspace
        </h1>
        <p className="mt-1.5 text-sm text-[#141311]/55">
          Use your Supabase Auth advisor email and password.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="crm-email" className="text-xs font-medium text-[#141311]/70">
              Email address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#141311]/35" />
              <input
                id="crm-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="agent@kanso.in"
                className="w-full rounded-xl border border-[#141311]/12 bg-[#FBF9F6] py-2.5 pl-10 pr-3.5 text-sm text-[#141311] outline-none transition focus:border-[#D96B27] focus:bg-white"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="crm-password" className="text-xs font-medium text-[#141311]/70">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#141311]/35" />
              <input
                id="crm-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#141311]/12 bg-[#FBF9F6] py-2.5 pl-10 pr-3.5 text-sm text-[#141311] outline-none transition focus:border-[#D96B27] focus:bg-white"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#141311] py-3 text-sm font-semibold text-white transition hover:bg-[#2A2622] disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="mt-6 text-center text-[11px] leading-relaxed text-[#141311]/45">
          Protected via server-side HttpOnly session cookie. Create advisors in Supabase
          Authentication &rarr; Users.
        </p>
      </div>
    </div>
  );
}
