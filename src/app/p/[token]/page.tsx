import { Suspense } from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSupabaseAdmin } from '../../../lib/supabaseAdmin';
import { AGENTS } from '../../../data/realEstateData';
import { getAllAgents, getAllProperties, getPropertyById } from '../../../lib/propertiesServer';
import { resolveOgImageUrl } from '../../../lib/ogImage';
import { PropertyDetailClient } from '../../../components/PropertyDetailClient';

async function getOrigin(): Promise<string> {
  if (process.env.SITE_URL) {
    return process.env.SITE_URL.replace(/\/$/, '');
  }
  const h = await headers();
  const host = h.get('x-forwarded-host') || h.get('host');
  const proto = h.get('x-forwarded-proto') || (host?.includes('localhost') ? 'http' : 'https');
  return host ? `${proto}://${host}` : 'https://sowebuild-real-estate.vercel.app';
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const siteUrl = await getOrigin();
  const supabase = getSupabaseAdmin();

  if (!supabase) {
    return {
      metadataBase: new URL(siteUrl),
      title: 'Kanso Architectural Residence',
      description: 'View complete property details, images and floor plans.',
    };
  }

  const { data: share } = await supabase
    .from('property_shares')
    .select('property_id')
    .eq('token', token)
    .maybeSingle();

  const property = share?.property_id ? await getPropertyById(share.property_id) : null;
  if (!property) {
    return {
      metadataBase: new URL(siteUrl),
      title: 'Shared Residence | Kanso',
      description: 'Architectural property details and private viewing.',
    };
  }

  const imageUrl = resolveOgImageUrl(property.image, siteUrl);
  const pageUrl = `${siteUrl}/p/${token}`;
  const shortDesc = `${property.configuration} | ${property.sqft.toLocaleString('en-IN')} sq. ft. | ${property.location}`;

  return {
    metadataBase: new URL(siteUrl),
    title: `${property.title} - ${property.price} | Kanso`,
    description: `${shortDesc}. ${property.description}`,
    openGraph: {
      type: 'website',
      url: pageUrl,
      siteName: 'Kanso',
      title: `${property.title} (${property.price})`,
      description: shortDesc,
      images: [
        {
          url: imageUrl,
          secureUrl: imageUrl,
          type: 'image/jpeg',
          width: 1200,
          height: 630,
          alt: property.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${property.title} (${property.price})`,
      description: shortDesc,
      images: [imageUrl],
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

  if (!supabase) {
    return <InvalidShareNotice reason="unconfigured" />;
  }

  const { data: share } = await supabase
    .from('property_shares')
    .select('*')
    .eq('token', token)
    .maybeSingle();

  if (!share) {
    return <InvalidShareNotice reason="missing" />;
  }

  if (share.revoked_at) {
    return <InvalidShareNotice reason="revoked" />;
  }

  if (new Date(share.expires_at).getTime() <= Date.now()) {
    return <InvalidShareNotice reason="expired" />;
  }

  const [property, { properties: allProperties }, { agents }] = await Promise.all([
    getPropertyById(share.property_id),
    getAllProperties(),
    getAllAgents(),
  ]);
  if (!property) {
    notFound();
  }

  const agent = agents.find((a) => a.id === share.agent_id) || agents[0] || AGENTS[0];
  const relatedProperties = allProperties.filter((p) => p.id !== property.id).slice(0, 3);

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
