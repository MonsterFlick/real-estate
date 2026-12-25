import { Suspense } from 'react';
import { CrmAuthGate } from '../../../components/CrmAuthGate';
import { CrmAgentsClient } from '../../../components/CrmAgentsClient';

export default function CrmAgentsPage() {
  return (
    <Suspense fallback={<div className="max-w-[1440px] mx-auto px-6 py-12 text-sm text-[#78736D]">Loading advisors...</div>}>
      <CrmAuthGate>
        <CrmAgentsClient />
      </CrmAuthGate>
    </Suspense>
  );
}
