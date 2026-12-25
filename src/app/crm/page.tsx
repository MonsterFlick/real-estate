import { Suspense } from 'react';
import { CrmAuthGate } from '../../components/CrmAuthGate';
import { CrmDashboardOverview } from '../../components/CrmDashboardOverview';

export default function CrmDashboardPage() {
  return (
    <Suspense fallback={<div className="max-w-[1440px] mx-auto px-6 py-12 text-sm text-[#78736D]">Loading dashboard...</div>}>
      <CrmAuthGate>
        <CrmDashboardOverview />
      </CrmAuthGate>
    </Suspense>
  );
}
