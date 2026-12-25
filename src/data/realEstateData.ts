export type ListingCategory = 'Buy' | 'Rent' | 'Sell';

export interface Property {
  id: string;
  title: string;
  location: string;
  price: string;
  priceValue: number;
  category: ListingCategory;
  type: 'Villa' | 'Penthouse' | 'Modern House' | 'Waterfront';
  configuration: string;
  beds: number;
  baths: number;
  sqft: number;
  image: string;
  gallery: string[];
  floorPlanSpecs: {
    level: string;
    dimensions: string;
    highlights: string;
  }[];
  floorPlanUrls?: string[];
  brochureUrl?: string | null;
  reraId?: string | null;
  possessionStatus?: string;
  listingStatus?: 'available' | 'sold' | 'draft';
  isFeatured?: boolean;
  tag: string;
  description: string;
  architect: string;
  yearBuilt: number;
}

export interface AgentProfile {
  id: string;
  name: string;
  role: string;
  region: string;
  volume: string;
  deals: number;
  phone: string;
  image: string;
  bio?: string;
}

export const PROPERTIES: Property[] = [
  {
    id: 'pacific-cliff-pavilion',
    title: 'Alibaug Cliff Pavilion',
    location: 'Alibaug, Maharashtra',
    price: '₹14.5 Cr',
    priceValue: 145000000,
    category: 'Buy',
    type: 'Villa',
    configuration: '5 BHK Coastal Villa',
    beds: 5,
    baths: 6,
    sqft: 5400,
    image: '/images/hero-villa.jpg',
    gallery: [
      '/images/hero-villa.jpg',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85',
    ],
    floorPlanSpecs: [
      {
        level: 'Main Pavilion Level',
        dimensions: '3,400 sq. ft.',
        highlights: 'Arabian Sea great room, chef gallery kitchen, cantilevered teak deck & infinity pool',
      },
      {
        level: 'Upper Primary Wing',
        dimensions: '2,000 sq. ft.',
        highlights: 'Primary suite with private horizon terrace, dual dressing rooms & 3 guest suites',
      },
    ],
    tag: 'Oceanfront',
    description:
      'Cantilevered board-formed concrete and floor-to-ceiling low-iron glass perched above the Konkan coast, featuring warm Burma teak soffits and a zero-edge horizon pool.',
    architect: 'Studio Kengo & Partners',
    yearBuilt: 2025,
  },
  {
    id: 'evergreen-ridge-house',
    title: 'Sahyadri Ridge House',
    location: 'Lonavala, Maharashtra',
    price: '₹8.2 Cr',
    priceValue: 82000000,
    category: 'Buy',
    type: 'Modern House',
    configuration: '4 BHK Hillside Residence',
    beds: 4,
    baths: 4.5,
    sqft: 4180,
    image: '/images/bento-house.jpg',
    gallery: [
      '/images/bento-house.jpg',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85',
      '/images/hero-villa.jpg',
    ],
    floorPlanSpecs: [
      {
        level: 'Garden & Courtyard Level',
        dimensions: '2,380 sq. ft.',
        highlights: 'Double-height living hall, Kota stone dining terrace, glass library & rain courtyard',
      },
      {
        level: 'Ridge Bedroom Level',
        dimensions: '1,800 sq. ft.',
        highlights: 'Corner primary suite, 3 en-suite bedrooms & private mist-view sky lounge',
      },
    ],
    tag: 'Architectural',
    description:
      'Tucked into the Sahyadri greens, this minimalist hillside residence pairs dramatic floating rooflines with honed limestone floors and seamless monsoon-ready verandahs.',
    architect: 'Olson & Vance',
    yearBuilt: 2024,
  },
  {
    id: 'solstice-glass-estate',
    title: 'Jubilee Glass Estate',
    location: 'Jubilee Hills, Hyderabad',
    price: '₹19.8 Cr',
    priceValue: 198000000,
    category: 'Buy',
    type: 'Villa',
    configuration: '6 BHK Modernist Compound',
    beds: 6,
    baths: 7,
    sqft: 6900,
    image: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=85',
    gallery: [
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=85',
      '/images/hero-villa.jpg',
    ],
    floorPlanSpecs: [
      {
        level: 'Pool & Entertainment Level',
        dimensions: '3,800 sq. ft.',
        highlights: 'Motorized glass walls, 75-ft lap pool, private lounge & wellness spa suite',
      },
      {
        level: 'Upper Private Quarters',
        dimensions: '3,100 sq. ft.',
        highlights: 'Dual primary suites, private study & wrap-around travertine balcony',
      },
    ],
    tag: 'Private Pool',
    description:
      'Expansive modernist compound centered around a tranquil lap pool, complete with a subterranean wellness suite, art gallery, and motorized glass walls.',
    architect: 'Marmol Collective',
    yearBuilt: 2025,
  },
  {
    id: 'nordic-courtyard-residence',
    title: 'Assagao Courtyard Villa',
    location: 'Assagao, Goa',
    price: '₹3.2 Lakhs / mo',
    priceValue: 320000,
    category: 'Rent',
    type: 'Modern House',
    configuration: '4 BHK Courtyard Sanctuary',
    beds: 4,
    baths: 4,
    sqft: 3850,
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85',
    gallery: [
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85',
      '/images/bento-house.jpg',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85',
    ],
    floorPlanSpecs: [
      {
        level: 'Laterite Courtyard Level',
        dimensions: '2,250 sq. ft.',
        highlights: 'White-oak hearth room, shaded pool verandah & enclosed tropical courtyard',
      },
      {
        level: 'Upper Suite Level',
        dimensions: '1,600 sq. ft.',
        highlights: 'Canopy-view primary suite & 3 en-suite guest rooms',
      },
    ],
    tag: 'Furnished Lease',
    description:
      'Warm white oak, architectural concrete, and an enclosed frangipani courtyard create a calm Goan sanctuary minutes from Vagator.',
    architect: 'Nordic Form Studio',
    yearBuilt: 2024,
  },
  {
    id: 'bayshore-horizon-loft',
    title: 'Worli Seaface Penthouse',
    location: 'Worli, Mumbai',
    price: '₹5.5 Lakhs / mo',
    priceValue: 550000,
    category: 'Rent',
    type: 'Penthouse',
    configuration: '3 BHK Sky Penthouse',
    beds: 3,
    baths: 3.5,
    sqft: 3400,
    image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85',
    gallery: [
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=85',
    ],
    floorPlanSpecs: [
      {
        level: 'Full-Floor Sky Residence',
        dimensions: '3,400 sq. ft.',
        highlights: 'Private lift lobby, 270° Sea Link travertine terrace & show kitchen',
      },
    ],
    tag: 'Sky Terrace',
    description:
      'Full-floor waterfront penthouse with wrap-around travertine terrace, private elevator foyer, and panoramic Bandra-Worli Sea Link views.',
    architect: 'Lissoni Atelier',
    yearBuilt: 2025,
  },
  {
    id: 'laguna-waterfront-atelier',
    title: 'ECR Waterfront Atelier',
    location: 'ECR, Chennai',
    price: '₹6.8 Cr',
    priceValue: 68000000,
    category: 'Sell',
    type: 'Waterfront',
    configuration: '4 BHK Waterfront Atelier',
    beds: 4,
    baths: 4,
    sqft: 3620,
    image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=85',
    gallery: [
      'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=85',
      '/images/hero-villa.jpg',
      '/images/bento-house.jpg',
    ],
    floorPlanSpecs: [
      {
        level: 'Coastal Gallery Level',
        dimensions: '2,120 sq. ft.',
        highlights: 'Bay-facing studio living area, architectural concrete stair & reflection deck',
      },
      {
        level: 'Upper Cove Level',
        dimensions: '1,500 sq. ft.',
        highlights: '3 sea-breeze suites & private sunrise roof deck',
      },
    ],
    tag: 'Recent Valuation',
    description:
      'Represented with transparent market analytics and private twilight showings—achieving 104% of asking price within 11 days.',
    architect: 'West Coast Modern',
    yearBuilt: 2023,
  },
];

export const STATS = [
  {
    value: 420,
    suffix: '',
    label: 'Architectural Homes Sold',
  },
  {
    value: 38,
    suffix: '',
    label: 'Indian Luxury Micro-Markets',
  },
  {
    value: 98,
    suffix: '%',
    label: 'Client Referral Rate',
  },
  {
    value: 11,
    suffix: 'd',
    label: 'Avg. Time to Offer',
  },
];

export const AGENTS: AgentProfile[] = [
  {
    id: 'elena-vance',
    name: 'Aarav Deshmukh',
    role: 'Managing Partner · Coastal',
    region: 'Mumbai & Alibaug',
    volume: '₹3,400 Cr+',
    deals: 148,
    phone: '+919820100148',
    image: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&crop=faces,top&w=800&h=680&q=85',
  },
  {
    id: 'marcus-chen',
    name: 'Meera Nair',
    role: 'Principal Architectural Advisor',
    region: 'Hyderabad & Bengaluru',
    volume: '₹2,900 Cr+',
    deals: 112,
    phone: '+919820100112',
    image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&crop=faces,top&w=800&h=680&q=85',
  },
  {
    id: 'julian-brooks',
    name: 'Kabir Malhotra',
    role: 'Director of Private Listings',
    region: 'Goa & Chennai',
    volume: '₹2,150 Cr+',
    deals: 94,
    phone: '+919820100194',
    image: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&crop=faces,top&w=800&h=680&q=85',
  },
];
