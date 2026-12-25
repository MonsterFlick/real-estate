import { Suspense } from 'react';
import { CrmAuthGate } from '../../../components/CrmAuthGate';
import { CrmPropertiesClient } from '../../../components/CrmPropertiesClient';

export default function CrmPropertiesPage() {
  return (
    <Suspense fallback={<div className="max-w-[1440px] mx-auto px-6 py-12 text-sm text-[#78736D]">Loading properties...</div>}>
      <CrmAuthGate>
        <CrmPropertiesClient />
      </CrmAuthGate>
    </Suspense>
  );
}
