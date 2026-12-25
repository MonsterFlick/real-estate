import { Suspense } from 'react';
import { CrmAuthGate } from '../../../../components/CrmAuthGate';
import CrmPropertyEditorClient from '../../../../components/CrmPropertyEditorClient';

export default function NewPropertyPage() {
  return (
    <Suspense fallback={<div className="max-w-[1100px] mx-auto px-6 py-12 text-sm text-[#78736D]">Loading...</div>}>
      <CrmAuthGate>
        <CrmPropertyEditorClient mode="create" />
      </CrmAuthGate>
    </Suspense>
  );
}
