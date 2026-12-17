import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { PROPERTIES } from '../../../data/realEstateData';
import { PropertyDetailClient } from '../../../components/PropertyDetailClient';

export function generateStaticParams() {
  return PROPERTIES.map((property) => ({
    id: property.id,
  }));
}

async function PropertyContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const property = PROPERTIES.find((p) => p.id === id);

  if (!property) {
    notFound();
  }

  const relatedProperties = PROPERTIES.filter((p) => p.id !== property.id).slice(0, 3);

  return (
    <PropertyDetailClient
      property={property}
      relatedProperties={relatedProperties}
    />
  );
}

function PropertyFallback() {
  return (
    <div className="min-h-screen w-full bg-[#FBF9F6] p-2.5 sm:p-4 lg:p-5">
      <div className="w-full h-[76svh] min-h-[520px] rounded-[32px] sm:rounded-[40px] bg-[#EAE5DD] animate-pulse" />
    </div>
  );
}

export default function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<PropertyFallback />}>
      <PropertyContent params={params} />
    </Suspense>
  );
}
