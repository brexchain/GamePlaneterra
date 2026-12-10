export type WorldRecordCategory = 'sailing' | 'aviation' | 'extremes' | 'endurance';

export interface WorldRecordEntry {
  id: string;
  category: WorldRecordCategory;
  title: string;
  holder: string;
  metric: string;
  year: string;
  locationLabel: string;
  summary: string;
  actionKind: 'yacht' | 'flight' | 'place' | 'preset';
  actionId: string;
  actionLabel: string;
}

export const WORLD_RECORDS: WorldRecordEntry[] = [
  {
    id: 'rec-jules-verne',
    category: 'sailing',
    title: 'Fastest Nonstop Round-the-World Sail',
    holder: 'IDEC Sport (Francis Joyon & Crew)',
    metric: '40d 23h 30m 30s',
    year: '2017',
    locationLabel: 'Ushant → Three Capes → Ushant',
    summary:
      'Averaged 26.85 knots over 26,412 nm nonstop around the Southern Ocean perimeter.',
    actionKind: 'yacht',
    actionId: 'jules-verne',
    actionLabel: 'Sail Bow View',
  },
  {
    id: 'rec-vendee-solo',
    category: 'sailing',
    title: 'Fastest Solo Nonstop Monohull RTW',
    holder: 'MACIF Santé Prévoyance (Charlie Dalin)',
    metric: '64d 19h 22m',
    year: '2025',
    locationLabel: "Les Sables-d'Olonne Circuit",
    summary:
      'Shattered the solo unassisted monohull Vendée Globe record by more than 9 days.',
    actionKind: 'yacht',
    actionId: 'vendee-solo',
    actionLabel: 'Sail Route',
  },
  {
    id: 'rec-transatlantic-sail',
    category: 'sailing',
    title: 'Fastest Transatlantic Sail Crossing',
    holder: 'Banque Populaire V (Pascal Bidégorry)',
    metric: '3d 15h 25m 48s',
    year: '2009',
    locationLabel: 'Ambrose Light (NY) → Lizard Point (UK)',
    summary:
      'Averaged 32.94 knots across 2,880 nm riding a fast-moving North Atlantic depression.',
    actionKind: 'yacht',
    actionId: 'transatlantic-w2e',
    actionLabel: 'Sail Bow View',
  },
  {
    id: 'rec-sydney-hobart',
    category: 'sailing',
    title: 'Sydney–Hobart Race Monohull Record',
    holder: 'LDV Comanche (100ft Supermaxi)',
    metric: '1d 09h 15m 24s',
    year: '2017',
    locationLabel: 'Sydney → Bass Strait → Hobart',
    summary:
      '628 nm coastal & Bass Strait sprint holding sustained 20+ knot averages.',
    actionKind: 'yacht',
    actionId: 'sydney-hobart',
    actionLabel: 'Sail Route',
  },
  {
    id: 'rec-nz-eu-corridor',
    category: 'aviation',
    title: 'Antipodal Commercial Hub Corridor',
    holder: 'Auckland → Singapore → Dubai → London',
    metric: '19,450+ km Corridor',
    year: 'Active',
    locationLabel: 'Southern Rim → Northern Hub',
    summary:
      'Compare Flat Disk radial inward alignment vs spherical great-circle tracks in Cockpit View.',
    actionKind: 'flight',
    actionId: 'nz-europe-dxb',
    actionLabel: 'Fly Cockpit',
  },
  {
    id: 'rec-syd-lax-lhr',
    category: 'aviation',
    title: 'Pacific–Transatlantic Chord Corridor',
    holder: 'Sydney → Honolulu → Los Angeles → London',
    metric: '21,100+ km',
    year: 'Active',
    locationLabel: 'Pacific Crossing → Europe',
    summary:
      'Honolulu → LA → London aligns almost straight across the Northern Hemisphere on the Disk.',
    actionKind: 'flight',
    actionId: 'syd-lax-lhr',
    actionLabel: 'Fly Cockpit',
  },
  {
    id: 'rec-syd-jnb-eze',
    category: 'aviation',
    title: 'Southern Ocean Multi-Continent Hop',
    holder: 'Sydney → Perth → Johannesburg → São Paulo → EZE',
    metric: '20,600+ km',
    year: 'Active',
    locationLabel: 'Australia → Africa → South America',
    summary:
      'High-latitude southern hemisphere comparison across Indian & South Atlantic basins.',
    actionKind: 'flight',
    actionId: 'syd-jnb-gru-eze',
    actionLabel: 'Fly Route',
  },
  {
    id: 'rec-everest-summit',
    category: 'extremes',
    title: 'Highest Peak Above Sea Level',
    holder: 'Mount Everest (Sagarmatha / Chomolungma)',
    metric: '8,848.86 m',
    year: 'Surveyed 2020',
    locationLabel: '27.99°N, 86.93°E · Himalaya',
    summary:
      'Highest continental crest on Earth; view with Eye of Sight & 3D vertical relief.',
    actionKind: 'place',
    actionId: 'pk:Everest',
    actionLabel: 'Fly To Peak',
  },
  {
    id: 'rec-challenger-deep',
    category: 'extremes',
    title: 'Deepest Ocean Abyss on Earth',
    holder: 'Challenger Deep · Mariana Trench',
    metric: '−10,935 m',
    year: 'Multibeam',
    locationLabel: '11.37°N, 142.20°E · Western Pacific',
    summary:
      'Inspect on the inverted bathymetry underside or 3D Glober Sea Depths mode.',
    actionKind: 'place',
    actionId: 'tr:Challenger Deep · Mariana Trench',
    actionLabel: 'Dive Abyss',
  },
  {
    id: 'rec-cape-to-rio',
    category: 'endurance',
    title: 'Cape Town → Rio Ocean Sprint',
    holder: 'Maserati Multi70',
    metric: '7d 20h 24m',
    year: '2023',
    locationLabel: '3,300 nm South Atlantic',
    summary:
      'Relentless SE Trade-wind multihull dash linking Africa and South America.',
    actionKind: 'yacht',
    actionId: 'cape-to-rio',
    actionLabel: 'Sail Bow View',
  },
  {
    id: 'rec-nw-passage',
    category: 'endurance',
    title: 'Arctic Northwest Passage Sail',
    holder: 'High-Arctic Polar Transits',
    metric: '74°N Polar Sea Window',
    year: 'Summer Ice Window',
    locationLabel: 'Greenland → Beaufort → Bering',
    summary:
      'Navigates near the North Polar Center beneath the Arctic Aurora Oval.',
    actionKind: 'yacht',
    actionId: 'northwest-passage',
    actionLabel: 'Sail Arctic',
  },
];
