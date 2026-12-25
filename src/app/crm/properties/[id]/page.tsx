import { Suspense } from 'react';
import { CrmAuthGate } from '../../../../components/CrmAuthGate';
import CrmPropertyEditorClient from '../../../../components/CrmPropertyEditorClient';

async function EditPropertyContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CrmPropertyEditorClient mode="edit" propertyId={id} />;
}

export default function EditPropertyPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="max-w-[1100px] mx-auto px-6 py-12 text-sm text-[#78736D]">Loading property...</div>}>
      <CrmAuthGate>
        <EditPropertyContent params={params} />
      </CrmAuthGate>
    </Suspense>
  );
}
