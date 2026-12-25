import { Suspense } from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { PROPERTIES, AGENTS } from '../../../data/realEstateData';
import { getAllAgents, getAllProperties, getPropertyById } from '../../../lib/propertiesServer';
import { getSupabaseAdmin } from '../../../lib/supabaseAdmin';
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
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const siteUrl = await getOrigin();
  const property = await getPropertyById(id);

  if (!property) {
    return {
      metadataBase: new URL(siteUrl),
      title: 'Residence Not Found | Kanso',
    };
  }

  const imageUrl = resolveOgImageUrl(property.image, siteUrl);
  const pageUrl = `${siteUrl}/properties/${property.id}`;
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

export function generateStaticParams() {
  return PROPERTIES.map((property) => ({
    id: property.id,
  }));
}

async function PropertyContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { id } = await params;
  const { t: rawToken } = await searchParams;
  const [property, { properties: allProperties }, { agents }] = await Promise.all([
    getPropertyById(id),
    getAllProperties(),
    getAllAgents(),
  ]);

  if (!property) {
    notFound();
  }

  let validToken: string | undefined;
  let agent = agents[0] || AGENTS[0];

  if (rawToken) {
    const supabase = getSupabaseAdmin();
    if (supabase) {
      const { data: share } = await supabase
        .from('property_shares')
        .select('token, agent_id, revoked_at, expires_at')
        .eq('token', rawToken)
        .maybeSingle();

      if (share && !share.revoked_at && new Date(share.expires_at).getTime() > Date.now()) {
        validToken = share.token;
        agent = agents.find((a) => a.id === share.agent_id) || agents[0] || AGENTS[0];
      }
    }
  }

  const relatedProperties = allProperties.filter((p) => p.id !== property.id).slice(0, 3);

  return (
    <PropertyDetailClient
      property={property}
      relatedProperties={relatedProperties}
      trackingToken={validToken}
      agentPhone={agent.phone}
      agentName={agent.name}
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
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  return (
    <Suspense fallback={<PropertyFallback />}>
      <PropertyContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
