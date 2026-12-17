export type ListingCategory = 'Buy' | 'Rent' | 'Sell';

export interface Property {
  id: string;
  title: string;
  location: string;
  price: string;
  priceValue: number;
  category: ListingCategory;
  type: 'Villa' | 'Penthouse' | 'Modern House' | 'Waterfront';
  beds: number;
  baths: number;
  sqft: number;
  image: string;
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
  image: string;
}

export const PROPERTIES: Property[] = [
  {
    id: 'pacific-cliff-pavilion',
    title: 'Pacific Cliff Pavilion',
    location: 'Malibu, CA',
    price: '$4,850,000',
    priceValue: 4850000,
    category: 'Buy',
    type: 'Villa',
    beds: 5,
    baths: 6,
    sqft: 5400,
    image: '/images/hero-villa.jpg',
    tag: 'Oceanfront',
    description:
      'Cantilevered board-formed concrete and floor-to-ceiling low-iron glass perched above the Pacific, featuring warm cedar soffits and a zero-edge horizon pool.',
    architect: 'Studio Kengo & Partners',
    yearBuilt: 2025,
  },
  {
    id: 'evergreen-ridge-house',
    title: 'Evergreen Ridge House',
    location: 'Pacific Palisades, CA',
    price: '$3,420,000',
    priceValue: 3420000,
    category: 'Buy',
    type: 'Modern House',
    beds: 4,
    baths: 4.5,
    sqft: 4180,
    image: '/images/bento-house.jpg',
    tag: 'Architectural',
    description:
      'Tucked into coastal pines, this minimalist hillside residence pairs dramatic floating rooflines with radiant limestone floors and seamless indoor-outdoor terraces.',
    architect: 'Olson & Vance',
    yearBuilt: 2024,
  },
  {
    id: 'solstice-glass-estate',
    title: 'Solstice Glass Estate',
    location: 'Beverly Hills, CA',
    price: '$6,200,000',
    priceValue: 6200000,
    category: 'Buy',
    type: 'Villa',
    beds: 6,
    baths: 7,
    sqft: 6900,
    image: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=85',
    tag: 'Private Pool',
    description:
      'Expansive modernist compound centered around a tranquil lap pool, complete with a subterranean wellness suite, wine gallery, and motorized glass walls.',
    architect: 'Marmol Collective',
    yearBuilt: 2025,
  },
  {
    id: 'nordic-courtyard-residence',
    title: 'Nordic Courtyard Residence',
    location: 'Aspen, CO',
    price: '$18,500 / mo',
    priceValue: 18500,
    category: 'Rent',
    type: 'Modern House',
    beds: 4,
    baths: 4,
    sqft: 3850,
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85',
    tag: 'Furnished Lease',
    description:
      'Warm white oak, architectural concrete, and an enclosed snow-melt courtyard create a calm alpine sanctuary minutes from the gondola.',
    architect: 'Nordic Form Studio',
    yearBuilt: 2024,
  },
  {
    id: 'bayshore-horizon-loft',
    title: 'Bayshore Horizon Penthouse',
    location: 'Miami, FL',
    price: '$24,000 / mo',
    priceValue: 24000,
    category: 'Rent',
    type: 'Penthouse',
    beds: 3,
    baths: 3.5,
    sqft: 3400,
    image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85',
    tag: 'Sky Terrace',
    description:
      'Full-floor waterfront penthouse with wrap-around travertine terrace, private elevator foyer, and panoramic Biscayne Bay views.',
    architect: 'Lissoni Atelier',
    yearBuilt: 2025,
  },
  {
    id: 'laguna-waterfront-atelier',
    title: 'Laguna Waterfront Atelier',
    location: 'Laguna Beach, CA',
    price: '$2,890,000',
    priceValue: 2890000,
    category: 'Sell',
    type: 'Waterfront',
    beds: 4,
    baths: 4,
    sqft: 3620,
    image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=85',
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
    label: 'Coastal & Alpine Markets',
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
    name: 'Elena Vance',
    role: 'Managing Partner · Coastal',
    region: 'Malibu & Pacific Palisades',
    volume: '$420M+',
    deals: 148,
    image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&crop=faces,top&w=800&h=680&q=85',
  },
  {
    id: 'marcus-chen',
    name: 'Marcus Chen',
    role: 'Principal Architectural Advisor',
    region: 'Beverly Hills & Bel Air',
    volume: '$380M+',
    deals: 112,
    image: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&crop=faces,top&w=800&h=680&q=85',
  },
  {
    id: 'julian-brooks',
    name: 'Julian Brooks',
    role: 'Director of Private Listings',
    region: 'Aspen & Miami',
    volume: '$295M+',
    deals: 94,
    image: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&crop=faces,top&w=800&h=680&q=85',
  },
];

