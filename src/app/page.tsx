import { Suspense } from 'react';
import { HomeClient } from '../components/HomeClient';
import { getAllAgents, getAllProperties } from '../lib/propertiesServer';
import { AGENTS, PROPERTIES } from '../data/realEstateData';

async function LiveHomeContent() {
  const [{ properties }, { agents }] = await Promise.all([
    getAllProperties(),
    getAllAgents(),
  ]);
  return <HomeClient initialProperties={properties} initialAgents={agents} />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeClient initialProperties={PROPERTIES} initialAgents={AGENTS} />}>
      <LiveHomeContent />
    </Suspense>
  );
}
