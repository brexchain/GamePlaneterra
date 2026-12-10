import { haversineKm } from '../engine/astronomy';
import { YachtRoute } from '../types/earth';

export const WORLD_RECORD_YACHTS: YachtRoute[] = [
  {
    id: 'jules-verne',
    code: 'USH → CGH → CLW → CHN → USH',
    name: 'Jules Verne Trophy (Crewed Nonstop RTW)',
    yachtName: 'IDEC Sport (31.5m Trimaran)',
    recordTime: '40d 23h 30m 30s',
    avgKnots: 26.8,
    color: '#2dd4bf',
    note:
      'All-time crewed nonstop circumnavigation record via the Three Great Capes (Good Hope, Leeuwin, Horn). Compare the Southern Ocean perimeter ring on the Flat Disk vs the Globe sphere.',
    ports: [
      { code: 'USH', name: 'Ushant Start', country: 'France', lon: -5.2, lat: 48.46 },
      { code: 'CAN', name: 'Canary Passage', country: 'North Atlantic', lon: -20.5, lat: 24.0 },
      { code: 'EQA', name: 'Atlantic Equator', country: 'Equatorial Atlantic', lon: -29.0, lat: 0.0 },
      { code: 'STH', name: 'South Atlantic Gyre', country: 'South Atlantic', lon: -24.0, lat: -28.0 },
      { code: 'CGH', name: 'Cape of Good Hope', country: 'South Africa', lon: 18.4, lat: -36.5 },
      { code: 'KER', name: 'Kerguelen Sea', country: 'Indian Ocean', lon: 69.0, lat: -47.5 },
      { code: 'CLW', name: 'Cape Leeuwin', country: 'Australia', lon: 114.8, lat: -37.2 },
      { code: 'TAS', name: 'South of Tasmania', country: 'Tasman Sea', lon: 147.0, lat: -46.0 },
      { code: 'NMO', name: 'Point Nemo', country: 'South Pacific', lon: -124.0, lat: -49.5 },
      { code: 'CHN', name: 'Cape Horn', country: 'Chile', lon: -67.3, lat: -56.5 },
      { code: 'BRA', name: 'South Atlantic Climb', country: 'Brazil Offshore', lon: -32.0, lat: -22.0 },
      { code: 'AZO', name: 'Azores High', country: 'North Atlantic', lon: -26.0, lat: 38.5 },
      { code: 'USH2', name: 'Ushant Finish', country: 'France', lon: -5.2, lat: 48.46 },
    ],
  },
  {
    id: 'vendee-solo',
    code: 'LSO → CGH → CLW → CHN → LSO',
    name: 'Vendée Globe Solo Nonstop RTW Record',
    yachtName: 'MACIF Santé Prévoyance (IMOCA 60)',
    recordTime: '64d 19h 22m',
    avgKnots: 17.9,
    color: '#38bdf8',
    note:
      'Fastest solo nonstop unassisted monohull voyage around the world (~27,600 nm), riding Southern Ocean Roaring Forties depressions.',
    ports: [
      { code: 'LSO', name: "Les Sables-d'Olonne", country: 'France', lon: -1.85, lat: 46.48 },
      { code: 'MDR', name: 'Madeira Strait', country: 'North Atlantic', lon: -17.5, lat: 32.5 },
      { code: 'DLD', name: 'Doldrums Crossing', country: 'Equatorial Atlantic', lon: -26.5, lat: 1.5 },
      { code: 'CGH', name: 'Cape Agulhas', country: 'South Africa', lon: 20.0, lat: -37.5 },
      { code: 'CRZ', name: 'Crozet Archipelago', country: 'Indian Ocean', lon: 51.5, lat: -45.2 },
      { code: 'CLW', name: 'Cape Leeuwin', country: 'Australia', lon: 115.0, lat: -38.5 },
      { code: 'NZS', name: 'Auckland Islands', country: 'New Zealand', lon: 166.2, lat: -51.2 },
      { code: 'SPC', name: 'South Pacific Gate', country: 'South Pacific', lon: -132.0, lat: -52.0 },
      { code: 'CHN', name: 'Cape Horn', country: 'Chile', lon: -67.3, lat: -56.4 },
      { code: 'FLK', name: 'Falklands East', country: 'South Atlantic', lon: -55.0, lat: -48.5 },
      { code: 'NAT', name: 'Mid-Atlantic Return', country: 'North Atlantic', lon: -32.0, lat: 24.0 },
      { code: 'LSO2', name: 'Les Sables Finish', country: 'France', lon: -1.85, lat: 46.48 },
    ],
  },
  {
    id: 'transatlantic-w2e',
    code: 'AMB → GRD → LIZ',
    name: 'Transatlantic West-to-East Record',
    yachtName: 'Banque Populaire V (40m Trimaran)',
    recordTime: '3d 15h 25m 48s',
    avgKnots: 32.9,
    color: '#fbbf24',
    note:
      'Fastest sail crossing from Ambrose Light (New York) to Lizard Point (UK), averaging nearly 33 knots ahead of a North Atlantic low.',
    ports: [
      { code: 'AMB', name: 'Ambrose Light (NY)', country: 'USA', lon: -73.75, lat: 40.45 },
      { code: 'GRD', name: 'Grand Banks South', country: 'North Atlantic', lon: -50.0, lat: 42.8 },
      { code: 'MAT', name: 'Mid-Atlantic Ridge', country: 'North Atlantic', lon: -30.0, lat: 47.6 },
      { code: 'LIZ', name: 'Lizard Point', country: 'UK', lon: -5.21, lat: 49.95 },
    ],
  },
  {
    id: 'transpac-la-hnl',
    code: 'LAX → PAC → HNL',
    name: 'Transpacific Record (LA → Honolulu)',
    yachtName: 'Comanche / Cheyenne',
    recordTime: '4d 20h 31m',
    avgKnots: 19.1,
    color: '#f472b6',
    note:
      'Classic downwind trade-wind sprint across 2,225 nautical miles of the North Pacific from Point Fermin to Diamond Head.',
    ports: [
      { code: 'LAX', name: 'Point Fermin (LA)', country: 'USA', lon: -118.29, lat: 33.7 },
      { code: 'PAC1', name: 'Pacific High Rim', country: 'North Pacific', lon: -132.5, lat: 28.4 },
      { code: 'PAC2', name: 'NE Trade Winds', country: 'North Pacific', lon: -146.0, lat: 24.1 },
      { code: 'HNL', name: 'Diamond Head (Honolulu)', country: 'Hawaii', lon: -157.81, lat: 21.25 },
    ],
  },
  {
    id: 'sydney-hobart',
    code: 'SYD → BAS → HBA',
    name: 'Rolex Sydney–Hobart Race Record',
    yachtName: 'LDV Comanche (100ft Maxi)',
    recordTime: '1d 09h 15m 24s',
    avgKnots: 18.9,
    color: '#fb7185',
    note:
      '628 nautical miles down the New South Wales shelf, across turbulent Bass Strait, and into Storm Bay & Hobart.',
    ports: [
      { code: 'SYD', name: 'Sydney Harbour', country: 'Australia', lon: 151.32, lat: -33.83 },
      { code: 'GAB', name: 'Gabo Island', country: 'Australia', lon: 150.1, lat: -37.6 },
      { code: 'BAS', name: 'Bass Strait East', country: 'Tasman Sea', lon: 149.1, lat: -40.2 },
      { code: 'TAS', name: 'Tasman Island', country: 'Tasmania', lon: 148.1, lat: -43.25 },
      { code: 'HBA', name: 'Hobart (Derwent)', country: 'Australia', lon: 147.36, lat: -42.9 },
    ],
  },
  {
    id: 'cape-to-rio',
    code: 'CPT → SAT → RIO',
    name: 'Cape2Rio South Atlantic Crossing',
    yachtName: 'Maserati Multi70 / Love Water',
    recordTime: '7d 20h 24m',
    avgKnots: 18.8,
    color: '#a78bfa',
    note:
      '3,300+ nautical mile South Atlantic trade-wind passage connecting Table Bay (Cape Town) with Guanabara Bay (Rio).',
    ports: [
      { code: 'CPT', name: 'Table Bay (Cape Town)', country: 'South Africa', lon: 18.36, lat: -33.88 },
      { code: 'TRD', name: 'SE Trade Corridor', country: 'South Atlantic', lon: 2.0, lat: -29.2 },
      { code: 'MAR', name: 'Mid-South Atlantic', country: 'South Atlantic', lon: -18.5, lat: -25.4 },
      { code: 'RIO', name: 'Guanabara Bay (Rio)', country: 'Brazil', lon: -43.1, lat: -22.96 },
    ],
  },
  {
    id: 'northwest-passage',
    code: 'NUK → BAF → BER',
    name: 'Arctic Northwest Passage Sail',
    yachtName: 'Balthazar / Polar Yacht Record',
    recordTime: '22d Polar Window',
    avgKnots: 9.8,
    color: '#67e8f9',
    note:
      'High-Arctic sea transit threading Baffin Bay, Parry Channel, Beaufort Sea, and Bering Strait near the Polar Center.',
    ports: [
      { code: 'NUK', name: 'Nuuk Fjord', country: 'Greenland', lon: -51.85, lat: 64.15 },
      { code: 'BAF', name: 'Baffin Bay North', country: 'Arctic', lon: -68.0, lat: 73.8 },
      { code: 'PRY', name: 'Parry Channel', country: 'Canadian Arctic', lon: -96.0, lat: 74.4 },
      { code: 'BFT', name: 'Beaufort Sea', country: 'Arctic', lon: -138.0, lat: 70.6 },
      { code: 'BER', name: 'Bering Strait', country: 'Pacific/Arctic', lon: -168.5, lat: 65.8 },
    ],
  },
];

export function computeYachtTotalKm(route: YachtRoute): number {
  let km = 0;
  for (let i = 0; i < route.ports.length - 1; i++) {
    const a = route.ports[i];
    const b = route.ports[i + 1];
    km += haversineKm(a.lat, a.lon, b.lat, b.lon);
  }
  return km;
}
