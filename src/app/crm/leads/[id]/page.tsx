import { Suspense } from 'react';
import { CrmLeadDetailClient } from '../../../../components/CrmLeadDetailClient';

async function LeadDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CrmLeadDetailClient leadId={id} />;
}

export default function CrmLeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1200px] mx-auto px-6 py-12 text-[#78736D] text-[14px]">
          Loading client...
        </div>
      }
    >
      <LeadDetailContent params={params} />
    </Suspense>
  );
}
