'use client';

import dynamic from 'next/dynamic';
import type { PropertyLocationMapProps } from './PropertyLocationMap';

const DynamicPropertyLocationMap = dynamic(() => import('./PropertyLocationMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[380px] sm:h-[430px] rounded-[24px] border border-[#E8E4DE] bg-[#EFECE7] animate-pulse flex items-center justify-center text-[13px] font-medium text-[#78736D]">
      Loading interactive map...
    </div>
  ),
});

export function PropertyLocationMapLoader(props: PropertyLocationMapProps) {
  return <DynamicPropertyLocationMap {...props} />;
}
