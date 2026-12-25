'use client';

import { Suspense, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft, Building2, LayoutDashboard, LogOut, UserCheck, Users } from 'lucide-react';
import { ToastProvider } from './ToastProvider';

const NAV_ITEMS = [
  { href: '/crm', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/crm/leads', label: 'Leads', icon: Users, exact: false },
  { href: '/crm/properties', label: 'Properties', icon: Building2, exact: false },
  { href: '/crm/agents', label: 'Advisors', icon: UserCheck, exact: false },
];

function isItemActive(pathname: string, href: string, exact: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarNavLinks() {
  const pathname = usePathname();
  return (
    <nav className="mt-8 space-y-1.5" aria-label="CRM navigation">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isItemActive(pathname, item.href, item.exact);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-full text-[14px] font-semibold transition-colors ${
              active
                ? 'bg-[#141311] text-white'
                : 'text-[#5C5751] hover:bg-[#F7F5F2] hover:text-[#141311]'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function MobileNavLinks() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Mobile CRM navigation"
      className="lg:hidden fixed bottom-3 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1 rounded-full bg-[#141311]/95 backdrop-blur-xl p-1.5 shadow-[0_18px_40px_-10px_rgba(20,19,17,0.45)] max-w-[96vw] overflow-x-auto"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isItemActive(pathname, item.href, item.exact);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-[12px] font-semibold whitespace-nowrap transition-colors ${
              active ? 'bg-white text-[#141311]' : 'text-white/80 hover:text-white'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {item.label}
          </Link>
        );
      })}
      <Link
        href="/"
        aria-label="Back to website"
        className="inline-flex items-center justify-center w-9 h-9 shrink-0 rounded-full text-white/80 hover:text-white"
      >
        <ArrowLeft className="w-4 h-4" />
      </Link>
    </nav>
  );
}

function CrmShellInner({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  if (pathname === '/crm/login') {
    return <>{children}</>;
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      router.push('/crm/login');
      router.refresh();
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#FBF9F6] text-[#141311] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-white border-r border-[#E8E4DE] p-5 justify-between">
        <div>
          <Link href="/crm" className="flex items-center gap-2.5 px-3 py-2">
            <span className="w-3 h-3 rounded-full bg-[#D96B27]" />
            <div>
              <div className="text-[17px] font-bold tracking-tight leading-none">Kanso</div>
              <div className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#78736D] mt-1">
                CRM Workspace
              </div>
            </div>
          </Link>

          <Suspense fallback={<div className="mt-8 h-40" />}>
            <SidebarNavLinks />
          </Suspense>
        </div>

        <div className="space-y-2">
          <Link
            href="/"
            className="flex items-center gap-2.5 px-4 py-2.5 rounded-full border border-[#E8E4DE] hover:border-[#141311] text-[13.5px] font-medium text-[#141311] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Website
          </Link>
          <button
            type="button"
            disabled={signingOut}
            onClick={handleSignOut}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-full text-[13.5px] font-medium text-[#78736D] hover:bg-red-50 hover:text-red-600 transition-colors disabled:opacity-60"
          >
            <LogOut className="w-4 h-4" />
            {signingOut ? 'Signing out...' : 'Sign out'}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 pb-20 lg:pb-0">{children}</div>

      {/* Mobile Bottom Nav */}
      <Suspense fallback={null}>
        <MobileNavLinks />
      </Suspense>
    </div>
  );
}

export function CrmShell({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <Suspense fallback={<div className="min-h-screen w-full bg-[#FBF9F6]" />}>
        <CrmShellInner>{children}</CrmShellInner>
      </Suspense>
    </ToastProvider>
  );
}
