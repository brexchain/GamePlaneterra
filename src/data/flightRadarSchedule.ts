import type { FlightRadarPlane } from '../types/earth';
import { haversineKm, RAD_DEG } from '../engine/astronomy';

export interface RadarAirport {
  iata: string;
  city: string;
  lat: number;
  lon: number;
  weight: number;
  hub?: boolean;
}

export interface DailyScheduledFlight {
  id: string;
  hex: string;
  callsign: string;
  reg: string;
  typeCode: string;
  desc: string;
  origin: RadarAirport;
  dest: RadarAirport;
  depSecUtc: number;
  durSec: number;
  distKm: number;
  cruiseAltFt: number;
  cruiseSpeedKt: number;
}

export const RADAR_AIRPORTS: RadarAirport[] = [
  // Starter / featured cities
  { iata: 'VIE', city: 'Vienna', lat: 48.11, lon: 16.57, weight: 3.4, hub: true },
  { iata: 'PUQ', city: 'Punta Arenas', lat: -53.0, lon: -70.85, weight: 1.8, hub: true },
  { iata: 'GRU', city: 'Sao Paulo', lat: -23.43, lon: -46.47, weight: 3.6, hub: true },
  { iata: 'HND', city: 'Tokyo Haneda', lat: 35.55, lon: 139.78, weight: 4.5, hub: true },
  { iata: 'NRT', city: 'Tokyo Narita', lat: 35.76, lon: 140.39, weight: 3.5, hub: true },
  { iata: 'MEX', city: 'Mexico City', lat: 19.44, lon: -99.07, weight: 3.4, hub: true },
  { iata: 'CPT', city: 'Cape Town', lat: -33.97, lon: 18.6, weight: 2.5, hub: true },
  { iata: 'SIN', city: 'Singapore', lat: 1.36, lon: 103.99, weight: 4.4, hub: true },
  // Europe
  { iata: 'LHR', city: 'London', lat: 51.47, lon: -0.45, weight: 5.0, hub: true },
  { iata: 'CDG', city: 'Paris', lat: 49.01, lon: 2.55, weight: 4.5, hub: true },
  { iata: 'FRA', city: 'Frankfurt', lat: 50.03, lon: 8.57, weight: 4.4, hub: true },
  { iata: 'AMS', city: 'Amsterdam', lat: 52.31, lon: 4.76, weight: 4.1, hub: true },
  { iata: 'MAD', city: 'Madrid', lat: 40.49, lon: -3.57, weight: 3.6, hub: true },
  { iata: 'FCO', city: 'Rome', lat: 41.8, lon: 12.24, weight: 3.2 },
  { iata: 'ZRH', city: 'Zurich', lat: 47.46, lon: 8.55, weight: 2.8 },
  { iata: 'IST', city: 'Istanbul', lat: 41.28, lon: 28.75, weight: 4.5, hub: true },
  { iata: 'MUC', city: 'Munich', lat: 48.35, lon: 11.78, weight: 2.8 },
  { iata: 'LIS', city: 'Lisbon', lat: 38.77, lon: -9.13, weight: 2.4 },
  { iata: 'ATH', city: 'Athens', lat: 37.94, lon: 23.94, weight: 2.2 },
  { iata: 'ARN', city: 'Stockholm', lat: 59.65, lon: 17.92, weight: 2.1 },
  { iata: 'OSL', city: 'Oslo', lat: 60.19, lon: 11.1, weight: 2.0 },
  { iata: 'HEL', city: 'Helsinki', lat: 60.32, lon: 24.96, weight: 2.2 },
  { iata: 'KEF', city: 'Reykjavik', lat: 63.99, lon: -22.61, weight: 1.8, hub: true },
  { iata: 'SVO', city: 'Moscow', lat: 55.97, lon: 37.41, weight: 2.6 },
  // Middle East & Africa
  { iata: 'DXB', city: 'Dubai', lat: 25.25, lon: 55.36, weight: 4.8, hub: true },
  { iata: 'DOH', city: 'Doha', lat: 25.27, lon: 51.61, weight: 3.9, hub: true },
  { iata: 'AUH', city: 'Abu Dhabi', lat: 24.43, lon: 54.65, weight: 2.5 },
  { iata: 'CAI', city: 'Cairo', lat: 30.12, lon: 31.41, weight: 2.8 },
  { iata: 'JNB', city: 'Johannesburg', lat: -26.14, lon: 28.25, weight: 3.0, hub: true },
  { iata: 'NBO', city: 'Nairobi', lat: -1.32, lon: 36.93, weight: 2.2 },
  { iata: 'ADD', city: 'Addis Ababa', lat: 8.98, lon: 38.8, weight: 2.5 },
  { iata: 'LOS', city: 'Lagos', lat: 6.58, lon: 3.32, weight: 2.1 },
  { iata: 'CMN', city: 'Casablanca', lat: 33.37, lon: -7.59, weight: 2.0 },
  // North America
  { iata: 'JFK', city: 'New York', lat: 40.64, lon: -73.78, weight: 4.8, hub: true },
  { iata: 'ATL', city: 'Atlanta', lat: 33.64, lon: -84.43, weight: 4.5, hub: true },
  { iata: 'ORD', city: 'Chicago', lat: 41.97, lon: -87.91, weight: 4.2, hub: true },
  { iata: 'DFW', city: 'Dallas', lat: 32.9, lon: -97.04, weight: 4.0, hub: true },
  { iata: 'LAX', city: 'Los Angeles', lat: 33.94, lon: -118.41, weight: 4.6, hub: true },
  { iata: 'SFO', city: 'San Francisco', lat: 37.62, lon: -122.38, weight: 3.6 },
  { iata: 'SEA', city: 'Seattle', lat: 47.45, lon: -122.31, weight: 2.9 },
  { iata: 'MIA', city: 'Miami', lat: 25.79, lon: -80.29, weight: 3.7, hub: true },
  { iata: 'YYZ', city: 'Toronto', lat: 43.68, lon: -79.63, weight: 3.4 },
  { iata: 'YVR', city: 'Vancouver', lat: 49.19, lon: -123.18, weight: 2.4 },
  { iata: 'DEN', city: 'Denver', lat: 39.86, lon: -104.67, weight: 3.1 },
  { iata: 'ANC', city: 'Anchorage', lat: 61.17, lon: -149.99, weight: 2.1, hub: true },
  { iata: 'HNL', city: 'Honolulu', lat: 21.32, lon: -157.92, weight: 2.1 },
  // South America
  { iata: 'BOG', city: 'Bogota', lat: 4.7, lon: -74.15, weight: 2.8 },
  { iata: 'LIM', city: 'Lima', lat: -12.02, lon: -77.11, weight: 2.5 },
  { iata: 'SCL', city: 'Santiago', lat: -33.39, lon: -70.79, weight: 2.8, hub: true },
  { iata: 'EZE', city: 'Buenos Aires', lat: -34.82, lon: -58.54, weight: 2.9, hub: true },
  { iata: 'GIG', city: 'Rio de Janeiro', lat: -22.81, lon: -43.25, weight: 2.3 },
  { iata: 'PTY', city: 'Panama City', lat: 9.07, lon: -79.38, weight: 2.3 },
  // Asia & Oceania
  { iata: 'DEL', city: 'Delhi', lat: 28.56, lon: 77.1, weight: 4.1, hub: true },
  { iata: 'BOM', city: 'Mumbai', lat: 19.09, lon: 72.87, weight: 3.4 },
  { iata: 'BKK', city: 'Bangkok', lat: 13.69, lon: 100.75, weight: 3.7, hub: true },
  { iata: 'KUL', city: 'Kuala Lumpur', lat: 2.75, lon: 101.71, weight: 3.0 },
  { iata: 'HKG', city: 'Hong Kong', lat: 22.31, lon: 113.92, weight: 4.1, hub: true },
  { iata: 'ICN', city: 'Seoul', lat: 37.46, lon: 126.44, weight: 4.0, hub: true },
  { iata: 'PVG', city: 'Shanghai', lat: 31.14, lon: 121.81, weight: 4.0, hub: true },
  { iata: 'PEK', city: 'Beijing', lat: 40.08, lon: 116.58, weight: 3.8, hub: true },
  { iata: 'TPE', city: 'Taipei', lat: 25.08, lon: 121.23, weight: 2.8 },
  { iata: 'MNL', city: 'Manila', lat: 14.51, lon: 121.02, weight: 2.5 },
  { iata: 'CGK', city: 'Jakarta', lat: -6.13, lon: 106.66, weight: 2.7 },
  { iata: 'SYD', city: 'Sydney', lat: -33.95, lon: 151.18, weight: 3.6, hub: true },
  { iata: 'MEL', city: 'Melbourne', lat: -37.67, lon: 144.84, weight: 2.6 },
  { iata: 'PER', city: 'Perth', lat: -31.94, lon: 115.97, weight: 1.9 },
  { iata: 'AKL', city: 'Auckland', lat: -37.01, lon: 174.79, weight: 2.1 },
];

const AIRLINES: Array<{ prefix: string; regPrefix: string }> = [
  { prefix: 'AUA', regPrefix: 'OE-' },
  { prefix: 'DLH', regPrefix: 'D-' },
  { prefix: 'BAW', regPrefix: 'G-' },
  { prefix: 'AFR', regPrefix: 'F-' },
  { prefix: 'KLM', regPrefix: 'PH-' },
  { prefix: 'UAE', regPrefix: 'A6-' },
  { prefix: 'QTR', regPrefix: 'A7-' },
  { prefix: 'THY', regPrefix: 'TC-' },
  { prefix: 'SIA', regPrefix: '9V-' },
  { prefix: 'ANA', regPrefix: 'JA' },
  { prefix: 'JAL', regPrefix: 'JA' },
  { prefix: 'CPA', regPrefix: 'B-' },
  { prefix: 'KAL', regPrefix: 'HL' },
  { prefix: 'QFA', regPrefix: 'VH-' },
  { prefix: 'UAL', regPrefix: 'N' },
  { prefix: 'DAL', regPrefix: 'N' },
  { prefix: 'AAL', regPrefix: 'N' },
  { prefix: 'AMX', regPrefix: 'XA-' },
  { prefix: 'TAM', regPrefix: 'PT-' },
  { prefix: 'LAN', regPrefix: 'CC-' },
  { prefix: 'ARG', regPrefix: 'LV-' },
  { prefix: 'SAA', regPrefix: 'ZS-' },
  { prefix: 'ETH', regPrefix: 'ET-' },
  { prefix: 'AIC', regPrefix: 'VT-' },
  { prefix: 'SWR', regPrefix: 'HB-' },
  { prefix: 'IBE', regPrefix: 'EC-' },
];

const AIRCRAFT_TYPES: Array<{ code: string; desc: string; minKm: number; maxKm: number; spdKt: number; altFt: number }> = [
  { code: 'A320', desc: 'Airbus A320neo', minKm: 0, maxKm: 3600, spdKt: 455, altFt: 35000 },
  { code: 'B738', desc: 'Boeing 737-800', minKm: 0, maxKm: 4200, spdKt: 458, altFt: 36000 },
  { code: 'A321', desc: 'Airbus A321neo', minKm: 1200, maxKm: 6200, spdKt: 465, altFt: 37000 },
  { code: 'B789', desc: 'Boeing 787-9 Dreamliner', minKm: 3500, maxKm: 14500, spdKt: 492, altFt: 39000 },
  { code: 'A359', desc: 'Airbus A350-900', minKm: 4000, maxKm: 16500, spdKt: 495, altFt: 40000 },
  { code: 'B77W', desc: 'Boeing 777-300ER', minKm: 4500, maxKm: 14000, spdKt: 490, altFt: 37000 },
  { code: 'A388', desc: 'Airbus A380-800', minKm: 5500, maxKm: 15500, spdKt: 498, altFt: 39000 },
  { code: 'E195', desc: 'Embraer E195-E2', minKm: 0, maxKm: 2800, spdKt: 440, altFt: 33000 },
];

// Deterministic PRNG (Mulberry32) so 24h day schedule is consistent across reloads
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TOTAL_DAILY_FLIGHTS = 1400;
const DAY_SEC = 86400;

// Real commercial Trans-Polar & High-Arctic airline pairs whose spherical great circles cross >76°N–89.8°N
const POLAR_CORRIDORS: ReadonlyArray<[string, string, string, string]> = [
  ['JFK', 'HKG', 'CPA', 'B77W'],
  ['HKG', 'JFK', 'CPA', 'A359'],
  ['JFK', 'DEL', 'AIC', 'B77W'],
  ['DEL', 'JFK', 'UAL', 'B789'],
  ['ORD', 'DEL', 'AIC', 'B77W'],
  ['ORD', 'PEK', 'UAL', 'B77W'],
  ['ORD', 'HKG', 'CPA', 'A359'],
  ['YYZ', 'HKG', 'CPA', 'A359'],
  ['YYZ', 'DEL', 'AIC', 'B77W'],
  ['DXB', 'LAX', 'UAE', 'A388'],
  ['LAX', 'DXB', 'UAE', 'A388'],
  ['DXB', 'SFO', 'UAE', 'B77W'],
  ['DOH', 'LAX', 'QTR', 'A359'],
  ['DOH', 'SFO', 'QTR', 'A359'],
  ['DOH', 'SEA', 'QTR', 'B77W'],
  ['IST', 'SFO', 'THY', 'B789'],
  ['IST', 'LAX', 'THY', 'B77W'],
  ['LHR', 'SFO', 'BAW', 'A388'],
  ['FRA', 'SFO', 'DLH', 'B789'],
  ['CDG', 'SFO', 'AFR', 'A359'],
  ['AMS', 'SFO', 'KLM', 'B789'],
  ['JFK', 'SIN', 'SIA', 'A359'],
  ['SIN', 'JFK', 'SIA', 'A359'],
  ['ANC', 'FRA', 'DLH', 'B77W'],
  ['ANC', 'ICN', 'KAL', 'B77W'],
  ['ANC', 'NRT', 'ANA', 'B789'],
  ['PEK', 'JFK', 'UAL', 'B789'],
  ['PVG', 'ORD', 'UAL', 'B789'],
];

let cachedSchedule: DailyScheduledFlight[] | null = null;

function pickWeightedAirport(rng: () => number, exclude?: RadarAirport): RadarAirport {
  let total = 0;
  for (const ap of RADAR_AIRPORTS) {
    if (exclude && ap.iata === exclude.iata) continue;
    total += ap.weight;
  }
  let r = rng() * total;
  for (const ap of RADAR_AIRPORTS) {
    if (exclude && ap.iata === exclude.iata) continue;
    r -= ap.weight;
    if (r <= 0) return ap;
  }
  return RADAR_AIRPORTS[0];
}

function pickLocalDepartureUtcSec(rng: () => number, lonDeg: number): number {
  // Realistic local-time wave: strong departures 06:00–22:00 local, lighter red-eye band 22:00–06:00
  const isDayWave = rng() < 0.82;
  const localHour = isDayWave
    ? 6 + rng() * 16.5 + (rng() < 0.35 ? (rng() < 0.5 ? 2 : 12) * 0.25 : 0)
    : rng() * 6;
  const utcOffsetHours = lonDeg / 15;
  const utcHour = ((localHour - utcOffsetHours) % 24 + 24) % 24;
  return utcHour * 3600;
}

export function getDailyFlightSchedule(): DailyScheduledFlight[] {
  if (cachedSchedule) return cachedSchedule;
  const rng = mulberry32(20261224);
  const out: DailyScheduledFlight[] = [];

  const airportByIata = new Map(RADAR_AIRPORTS.map((a) => [a.iata, a]));
  const polarCount = 112; // Dedicated Trans-Polar Arctic corridor flights

  for (let i = 0; i < TOTAL_DAILY_FLIGHTS; i++) {
    let origin: RadarAirport;
    let dest: RadarAirport;
    let distKm: number;
    let forcedAirline: string | null = null;
    let forcedType: string | null = null;

    if (i < polarCount) {
      const corridor = POLAR_CORRIDORS[i % POLAR_CORRIDORS.length];
      origin = airportByIata.get(corridor[0]) ?? pickWeightedAirport(rng);
      dest = airportByIata.get(corridor[1]) ?? pickWeightedAirport(rng, origin);
      distKm = haversineKm(origin.lat, origin.lon, dest.lat, dest.lon);
      forcedAirline = corridor[2];
      forcedType = corridor[3];
    } else {
      origin = pickWeightedAirport(rng);
      dest = pickWeightedAirport(rng, origin);
      distKm = haversineKm(origin.lat, origin.lon, dest.lat, dest.lon);

      // Avoid unrealistically tiny or overly rare ultra-long pairs (>16,800 km)
      for (let attempt = 0; attempt < 5 && (distKm < 260 || distKm > 16800); attempt++) {
        dest = pickWeightedAirport(rng, origin);
        distKm = haversineKm(origin.lat, origin.lon, dest.lat, dest.lon);
      }
      if (distKm < 220) distKm = 450;
    }

    // Pick suitable aircraft for stage length
    const candidates = forcedType
      ? AIRCRAFT_TYPES.filter((t) => t.code === forcedType)
      : AIRCRAFT_TYPES.filter((t) => distKm >= t.minKm && distKm <= t.maxKm);
    const ac = candidates.length > 0
      ? candidates[Math.floor(rng() * candidates.length)]
      : AIRCRAFT_TYPES[3];

    const speedKt = Math.round(ac.spdKt + (rng() - 0.5) * 32);
    const speedKmh = speedKt * 1.852;
    const durSec = Math.max(2400, Math.round((distKm / speedKmh) * 3600 + 1800));
    const depSecUtc =
      i < polarCount
        ? ((i / polarCount) * DAY_SEC + rng() * 1200) % DAY_SEC
        : pickLocalDepartureUtcSec(rng, origin.lon);
    const airline =
      (forcedAirline && AIRLINES.find((a) => a.prefix === forcedAirline)) ||
      AIRLINES[Math.floor(rng() * AIRLINES.length)];
    const flNum = 100 + Math.floor(rng() * 980);
    const hexNum = (0x400000 + i * 7919) % 0xffffff;
    const hex = hexNum.toString(16).padStart(6, '0');
    const regSuffix = `${String.fromCharCode(65 + Math.floor(rng() * 26))}${String.fromCharCode(65 + Math.floor(rng() * 26))}${Math.floor(10 + rng() * 89)}`;
    const altStep = Math.floor((rng() - 0.5) * 4) * 1000;
    const cruiseAltFt = Math.max(28000, Math.min(43000, ac.altFt + altStep));

    out.push({
      id: `day24:${i}`,
      hex,
      callsign: `${airline.prefix}${flNum}`,
      reg: `${airline.regPrefix}${regSuffix}`,
      typeCode: ac.code,
      desc: ac.desc,
      origin,
      dest,
      depSecUtc,
      durSec,
      distKm,
      cruiseAltFt,
      cruiseSpeedKt: speedKt,
    });
  }

  cachedSchedule = out;
  return out;
}

export function getTotalDailyFlightCount(): number {
  return TOTAL_DAILY_FLIGHTS;
}

function greatCircleInterp(
  lat1Deg: number,
  lon1Deg: number,
  lat2Deg: number,
  lon2Deg: number,
  t: number
): [number, number] {
  const phi1 = lat1Deg * RAD_DEG;
  const lam1 = lon1Deg * RAD_DEG;
  const phi2 = lat2Deg * RAD_DEG;
  const lam2 = lon2Deg * RAD_DEG;

  const x1 = Math.cos(phi1) * Math.sin(lam1);
  const y1 = Math.sin(phi1);
  const z1 = Math.cos(phi1) * Math.cos(lam1);

  const x2 = Math.cos(phi2) * Math.sin(lam2);
  const y2 = Math.sin(phi2);
  const z2 = Math.cos(phi2) * Math.cos(lam2);

  const dot = Math.max(-1, Math.min(1, x1 * x2 + y1 * y2 + z1 * z2));
  const omega = Math.acos(dot);
  const sinO = Math.sin(omega);

  let x: number;
  let y: number;
  let z: number;
  if (omega < 1e-4 || sinO < 1e-4) {
    x = x1 + (x2 - x1) * t;
    y = y1 + (y2 - y1) * t;
    z = z1 + (z2 - z1) * t;
  } else {
    const w1 = Math.sin((1 - t) * omega) / sinO;
    const w2 = Math.sin(t * omega) / sinO;
    x = w1 * x1 + w2 * x2;
    y = w1 * y1 + w2 * y2;
    z = w1 * z1 + w2 * z2;
  }

  const len = Math.hypot(x, y, z) || 1;
  const lat = Math.asin(Math.max(-1, Math.min(1, y / len))) / RAD_DEG;
  const lon = Math.atan2(x / len, z / len) / RAD_DEG;
  return [lat, lon];
}

function bearingDeg(lat1Deg: number, lon1Deg: number, lat2Deg: number, lon2Deg: number): number {
  const phi1 = lat1Deg * RAD_DEG;
  const phi2 = lat2Deg * RAD_DEG;
  const dLam = (lon2Deg - lon1Deg) * RAD_DEG;
  const y = Math.sin(dLam) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLam);
  return ((Math.atan2(y, x) / RAD_DEG) + 360) % 360;
}

export function evaluateDailyFlights(simTimeMs: number, out: FlightRadarPlane[] = []): FlightRadarPlane[] {
  const schedule = getDailyFlightSchedule();
  const d = new Date(simTimeMs);
  const secOfDay =
    d.getUTCHours() * 3600 +
    d.getUTCMinutes() * 60 +
    d.getUTCSeconds() +
    d.getUTCMilliseconds() * 0.001;

  out.length = 0;

  for (let i = 0; i < schedule.length; i++) {
    const fl = schedule[i];
    // Wrap modulo 24h so multi-day flights and overnight flights remain seamless
    let elapsed = secOfDay - fl.depSecUtc;
    if (elapsed < 0) elapsed += DAY_SEC;
    if (elapsed > fl.durSec) continue;

    const p = elapsed / fl.durSec;
    const [lat, lon] = greatCircleInterp(fl.origin.lat, fl.origin.lon, fl.dest.lat, fl.dest.lon, p);
    const pBack = Math.max(0, p - 0.0012);
    const pAhead = Math.min(1, p + 0.0012);
    const [lat1, lon1] = greatCircleInterp(fl.origin.lat, fl.origin.lon, fl.dest.lat, fl.dest.lon, pBack);
    const [lat2, lon2] = greatCircleInterp(fl.origin.lat, fl.origin.lon, fl.dest.lat, fl.dest.lon, pAhead);
    const hdg = bearingDeg(lat1, lon1, lat2, lon2);

    // Smooth climb / cruise / descent altitude & speed profile
    let altFactor = 1;
    if (p < 0.08) altFactor = Math.max(0.06, p / 0.08);
    else if (p > 0.92) altFactor = Math.max(0.06, (1 - p) / 0.08);

    const altFt = Math.round(fl.cruiseAltFt * altFactor);
    const speedKt = Math.round(fl.cruiseSpeedKt * (0.48 + 0.52 * altFactor));

    out.push({
      id: fl.id,
      hex: fl.hex,
      callsign: fl.callsign,
      reg: fl.reg,
      typeCode: fl.typeCode,
      desc: fl.desc,
      origin: fl.origin.iata,
      dest: fl.dest.iata,
      originLat: fl.origin.lat,
      originLon: fl.origin.lon,
      destLat: fl.dest.lat,
      destLon: fl.dest.lon,
      progress: p,
      lat,
      lon,
      altFt,
      speedKt,
      headingDeg: hdg,
      squawk: '2000',
      source: 'day24',
      isLive: false,
    });
  }

  return out;
}
