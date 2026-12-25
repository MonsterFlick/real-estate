import { Suspense } from 'react';
import { connection } from 'next/server';
import { CrmDashboardClient } from '../../components/CrmDashboardClient';

async function CrmContent() {
  await connection();
  const realtimeUrl = process.env.SUPABASE_URL || '';
  const realtimeKey = process.env.SUPABASE_PUBLISHABLE_KEY || '';

  return (
    <CrmDashboardClient
      realtimeUrl={realtimeUrl}
      realtimeKey={realtimeKey}
    />
  );
}

export default function CrmPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full bg-[#FBF9F6] flex items-center justify-center text-[#78736D] text-[14px]">
          Loading CRM...
        </div>
      }
    >
      <CrmContent />
    </Suspense>
  );
}
