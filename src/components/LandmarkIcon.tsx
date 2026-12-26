'use client';

import {
  ShoppingBag,
  TrainFront,
  Bus,
  TramFront,
  Hospital,
  GraduationCap,
  Plane,
  Store,
  Trees,
} from 'lucide-react';
import type { LandmarkCategory } from '../data/realEstateData';

export function LandmarkIcon({
  category,
  className = 'w-4 h-4',
}: {
  category: LandmarkCategory;
  className?: string;
}) {
  switch (category) {
    case 'market':
      return <ShoppingBag className={className} />;
    case 'railway':
      return <TrainFront className={className} />;
    case 'bus':
      return <Bus className={className} />;
    case 'metro':
      return <TramFront className={className} />;
    case 'hospital':
      return <Hospital className={className} />;
    case 'school':
      return <GraduationCap className={className} />;
    case 'airport':
      return <Plane className={className} />;
    case 'mall':
      return <Store className={className} />;
    case 'park':
      return <Trees className={className} />;
    default:
      return <ShoppingBag className={className} />;
  }
}
