import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSupabaseAdmin } from '../../../lib/supabaseAdmin';
import { demoGetShareByToken } from '../../../lib/demoStore';
import { PROPERTIES, AGENTS } from '../../../data/realEstateData';
import { PropertyDetailClient } from '../../../components/PropertyDetailClient';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const supabase = getSupabaseAdmin();

  let propertyId: string | undefined;
  if (!supabase) {
    propertyId = demoGetShareByToken(token)?.property_id;
  } else {
    const { data: share } = await supabase
      .from('property_shares')
      .select('property_id')
      .eq('token', token)
      .maybeSingle();
    propertyId = share?.property_id;
  }

  const property = PROPERTIES.find((p) => p.id === propertyId);
  if (!property) {
    return {
      title: 'Shared Residence | Kanso',
      description: 'Architectural property details and private viewing.',
    };
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const imageUrl = property.image.startsWith('http')
    ? property.image
    : `${siteUrl.replace(/\/$/, '')}${property.image}`;

  return {
    title: `${property.title} — ${property.price} | Kanso`,
    description: `${property.configuration} · ${property.sqft.toLocaleString()} sq. ft. · ${property.location}. ${property.description}`,
    openGraph: {
      title: `🏡 ${property.title} (${property.price})`,
      description: `${property.configuration} · ${property.sqft.toLocaleString()} sq. ft. · ${property.location}`,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: property.title,
        },
      ],
    },
  };
}

function InvalidShareNotice({ reason }: { reason: 'missing' | 'expired' | 'revoked' | 'unconfigured' }) {
  const headline =
    reason === 'revoked'
      ? 'This private share link has been revoked.'
      : reason === 'expired'
        ? 'This private share link has expired.'
        : reason === 'unconfigured'
          ? 'Tracking database is not configured yet.'
          : 'This property link could not be found.';

  return (
    <div className="min-h-screen w-full bg-[#FBF9F6] text-[#141311] flex items-center justify-center p-6">
      <div className="max-w-lg w-full rounded-[32px] border border-[#E8E4DE] bg-white p-8 sm:p-10 text-center shadow-[0_24px_60px_-20px_rgba(20,19,17,0.12)]">
        <span className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#D96B27]">
          <span className="w-2 h-2 rounded-full bg-[#D96B27]" />
          Kanso Private Share
        </span>
        <h1 className="mt-3 text-[26px] sm:text-[32px] font-bold tracking-[-0.025em]">
          {headline}
        </h1>
        <p className="mt-3 text-[14.5px] text-[#78736D] leading-relaxed">
          Please contact your Kanso advisor for an updated link, or explore our public architectural portfolio.
        </p>
        <Link
          href="/"
          className="mt-7 inline-flex items-center justify-center bg-[#141311] hover:bg-[#D96B27] text-white font-semibold text-[14px] px-7 py-3.5 rounded-full transition-colors"
        >
          Explore Residences
        </Link>
      </div>
    </div>
  );
}

async function TrackedPropertyContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const supabase = getSupabaseAdmin();

  const share = supabase
    ? (
        await supabase
          .from('property_shares')
          .select('*')
          .eq('token', token)
          .maybeSingle()
      ).data
    : demoGetShareByToken(token);

  if (!share) {
    return <InvalidShareNotice reason="missing" />;
  }

  if (share.revoked_at) {
    return <InvalidShareNotice reason="revoked" />;
  }

  if (new Date(share.expires_at).getTime() <= Date.now()) {
    return <InvalidShareNotice reason="expired" />;
  }

  const property = PROPERTIES.find((p) => p.id === share.property_id);
  if (!property) {
    notFound();
  }

  const agent = AGENTS.find((a) => a.id === share.agent_id) || AGENTS[0];
  const relatedProperties = PROPERTIES.filter((p) => p.id !== property.id).slice(0, 3);

  return (
    <PropertyDetailClient
      property={property}
      relatedProperties={relatedProperties}
      trackingToken={token}
      agentPhone={agent.phone}
      agentName={agent.name}
    />
  );
}

function TrackedPropertyFallback() {
  return (
    <div className="min-h-screen w-full bg-[#FBF9F6] p-2.5 sm:p-4 lg:p-5">
      <div className="w-full h-[76svh] min-h-[520px] rounded-[32px] sm:rounded-[40px] bg-[#EAE5DD] animate-pulse" />
    </div>
  );
}

export default function TrackedPropertyPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense fallback={<TrackedPropertyFallback />}>
      <TrackedPropertyContent params={params} />
    </Suspense>
  );
}
