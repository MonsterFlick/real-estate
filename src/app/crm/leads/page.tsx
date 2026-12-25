import { Suspense } from 'react';
import { CrmAuthGate } from '../../../components/CrmAuthGate';
import { CrmLeadsListClient } from '../../../components/CrmLeadsListClient';

export default function CrmLeadsPage() {
  return (
    <Suspense fallback={<div className="max-w-[1440px] mx-auto px-6 py-12 text-sm text-[#78736D]">Loading leads...</div>}>
      <CrmAuthGate>
        <CrmLeadsListClient />
      </CrmAuthGate>
    </Suspense>
  );
}
