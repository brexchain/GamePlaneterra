import { haversineKm } from '../engine/astronomy';
import { FlightRoute } from '../types/earth';

export const COMMERCIAL_FLIGHTS: FlightRoute[] = [
  {
    id: 'nz-europe-dxb',
    code: 'AKL → SIN → DXB → LHR',
    name: 'New Zealand → Europe (Hub Corridor)',
    aircraft: 'Boeing 777-300ER',
    cruiseKmh: 910,
    cruiseAltM: 11300,
    color: '#38bdf8',
    flatNote:
      'On the Flat Disk, routing Auckland → Singapore → Dubai → London aligns nearly monotonically inward toward Europe & the Northern Hub.',
    stops: [
      { iata: 'AKL', city: 'Auckland', country: 'New Zealand', lon: 174.79, lat: -37.01 },
      { iata: 'SIN', city: 'Singapore', country: 'Singapore', lon: 103.99, lat: 1.36 },
      { iata: 'DXB', city: 'Dubai', country: 'UAE', lon: 55.36, lat: 25.25 },
      { iata: 'LHR', city: 'London', country: 'UK', lon: -0.45, lat: 51.47 },
    ],
  },
  {
    id: 'aus-arg-pacific',
    code: 'SYD → AKL → SCL → EZE',
    name: 'Australia → Argentina (Southern Ocean)',
    aircraft: 'Boeing 787-9 Dreamliner',
    cruiseKmh: 905,
    cruiseAltM: 11900,
    color: '#f59e0b',
    flatNote:
      'Crossing the Southern rim: compare great-circle Antarctica-skirting on the Globe vs wide perimeter sweep on the Flat Disk.',
    stops: [
      { iata: 'SYD', city: 'Sydney', country: 'Australia', lon: 151.18, lat: -33.95 },
      { iata: 'AKL', city: 'Auckland', country: 'New Zealand', lon: 174.79, lat: -37.01 },
      { iata: 'SCL', city: 'Santiago', country: 'Chile', lon: -70.79, lat: -33.39 },
      { iata: 'EZE', city: 'Buenos Aires', country: 'Argentina', lon: -58.54, lat: -34.82 },
    ],
  },
  {
    id: 'per-sin-lhr',
    code: 'PER → SIN → LHR',
    name: 'Western Australia → London Kangaroo',
    aircraft: 'Boeing 787-9 / A380',
    cruiseKmh: 900,
    cruiseAltM: 11600,
    color: '#2dd4bf',
    flatNote:
      'Crosses the Maritime Continent, Bay of Bengal, and Anatolian corridor; tight inward radial course on the Flat Disk.',
    stops: [
      { iata: 'PER', city: 'Perth', country: 'Australia', lon: 115.97, lat: -31.94 },
      { iata: 'SIN', city: 'Singapore', country: 'Singapore', lon: 103.99, lat: 1.36 },
      { iata: 'LHR', city: 'London', country: 'UK', lon: -0.45, lat: 51.47 },
    ],
  },
  {
    id: 'syd-jnb-gru-eze',
    code: 'SYD → PER → JNB → GRU → EZE',
    name: 'Australia → South Africa → Argentina',
    aircraft: 'Airbus A350-900',
    cruiseKmh: 910,
    cruiseAltM: 11800,
    color: '#fb7185',
    flatNote:
      'Indian & South Atlantic hop linking three southern continents; observe divergence between flat disk spacing and spherical surface.',
    stops: [
      { iata: 'SYD', city: 'Sydney', country: 'Australia', lon: 151.18, lat: -33.95 },
      { iata: 'PER', city: 'Perth', country: 'Australia', lon: 115.97, lat: -31.94 },
      { iata: 'JNB', city: 'Johannesburg', country: 'South Africa', lon: 28.25, lat: -26.14 },
      { iata: 'GRU', city: 'São Paulo', country: 'Brazil', lon: -46.47, lat: -23.43 },
      { iata: 'EZE', city: 'Buenos Aires', country: 'Argentina', lon: -58.54, lat: -34.82 },
    ],
  },
  {
    id: 'akl-doh-fra',
    code: 'AKL → DOH → FRA',
    name: 'New Zealand → Central Europe (Gulf)',
    aircraft: 'Airbus A350-1000',
    cruiseKmh: 915,
    cruiseAltM: 11600,
    color: '#a78bfa',
    flatNote:
      'One of the longest commercial corridors: northwest sweep over Australia, the Arabian Sea, and the Alps into Frankfurt.',
    stops: [
      { iata: 'AKL', city: 'Auckland', country: 'New Zealand', lon: 174.79, lat: -37.01 },
      { iata: 'DOH', city: 'Doha', country: 'Qatar', lon: 51.61, lat: 25.27 },
      { iata: 'FRA', city: 'Frankfurt', country: 'Germany', lon: 8.56, lat: 50.03 },
    ],
  },
  {
    id: 'syd-lax-lhr',
    code: 'SYD → HNL → LAX → LHR',
    name: 'Australia → US West Coast → Europe',
    aircraft: 'Airbus A380-800',
    cruiseKmh: 920,
    cruiseAltM: 11300,
    color: '#60a5fa',
    flatNote:
      'Notice how Honolulu → Los Angeles → London forms an almost straight flat-disk chord across the Northern Hemisphere.',
    stops: [
      { iata: 'SYD', city: 'Sydney', country: 'Australia', lon: 151.18, lat: -33.95 },
      { iata: 'HNL', city: 'Honolulu', country: 'Hawaii, USA', lon: -157.92, lat: 21.32 },
      { iata: 'LAX', city: 'Los Angeles', country: 'USA', lon: -118.41, lat: 33.94 },
      { iata: 'LHR', city: 'London', country: 'UK', lon: -0.45, lat: 51.47 },
    ],
  },
  {
    id: 'eze-akl-syd-nrt',
    code: 'EZE → AKL → SYD → NRT',
    name: 'Argentina → Oceania → Tokyo',
    aircraft: 'Boeing 777-200LR',
    cruiseKmh: 900,
    cruiseAltM: 11800,
    color: '#34d399',
    flatNote:
      'Trans-Pacific southern arc climbing up the Western Pacific Rim through New Zealand and Australia into Japan.',
    stops: [
      { iata: 'EZE', city: 'Buenos Aires', country: 'Argentina', lon: -58.54, lat: -34.82 },
      { iata: 'AKL', city: 'Auckland', country: 'New Zealand', lon: 174.79, lat: -37.01 },
      { iata: 'SYD', city: 'Sydney', country: 'Australia', lon: 151.18, lat: -33.95 },
      { iata: 'NRT', city: 'Tokyo', country: 'Japan', lon: 140.39, lat: 35.77 },
    ],
  },
  {
    id: 'akl-scl-mad',
    code: 'AKL → SCL → MAD',
    name: 'New Zealand → Chile → Spain',
    aircraft: 'Boeing 787-9 Dreamliner',
    cruiseKmh: 905,
    cruiseAltM: 11600,
    color: '#f472b6',
    flatNote:
      'Opposite-side Earth transit passing over Easter Island longitudes and crossing the Andes into Madrid.',
    stops: [
      { iata: 'AKL', city: 'Auckland', country: 'New Zealand', lon: 174.79, lat: -37.01 },
      { iata: 'SCL', city: 'Santiago', country: 'Chile', lon: -70.79, lat: -33.39 },
      { iata: 'MAD', city: 'Madrid', country: 'Spain', lon: -3.57, lat: 40.47 },
    ],
  },
  {
    id: 'cpt-jnb-per-sin',
    code: 'CPT → JNB → PER → SIN',
    name: 'South Africa → Perth → Singapore',
    aircraft: 'Airbus A350-900',
    cruiseKmh: 895,
    cruiseAltM: 11500,
    color: '#fbbf24',
    flatNote:
      'High-latitude Indian Ocean crossing from Africa to Western Australia and up into Equatorial Southeast Asia.',
    stops: [
      { iata: 'CPT', city: 'Cape Town', country: 'South Africa', lon: 18.6, lat: -33.97 },
      { iata: 'JNB', city: 'Johannesburg', country: 'South Africa', lon: 28.25, lat: -26.14 },
      { iata: 'PER', city: 'Perth', country: 'Australia', lon: 115.97, lat: -31.94 },
      { iata: 'SIN', city: 'Singapore', country: 'Singapore', lon: 103.99, lat: 1.36 },
    ],
  },
  {
    id: 'sin-fra-jfk',
    code: 'SIN → FRA → JFK',
    name: 'Singapore → Frankfurt → New York',
    aircraft: 'Boeing 777-300ER',
    cruiseKmh: 910,
    cruiseAltM: 11300,
    color: '#22d3ee',
    flatNote:
      'Classic Eurasian–Transatlantic corridor skirting Central Asia and North Atlantic Iceland track into JFK.',
    stops: [
      { iata: 'SIN', city: 'Singapore', country: 'Singapore', lon: 103.99, lat: 1.36 },
      { iata: 'FRA', city: 'Frankfurt', country: 'Germany', lon: 8.56, lat: 50.03 },
      { iata: 'JFK', city: 'New York', country: 'USA', lon: -73.78, lat: 40.64 },
    ],
  },
];

export function computeRouteTotalKm(route: FlightRoute): number {
  let km = 0;
  for (let i = 0; i < route.stops.length - 1; i++) {
    const a = route.stops[i];
    const b = route.stops[i + 1];
    km += haversineKm(a.lat, a.lon, b.lat, b.lon);
  }
  return km;
}
