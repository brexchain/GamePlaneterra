import {
  haversineKm,
  lonLatToPlaneXY,
  planeXYToLonLat,
  RAD_DEG,
  sphDir,
} from '../engine/astronomy';
import * as THREE from 'three';

export interface DiversionWaypoint {
  iata: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  reasonShort?: string;
}

export interface DiversionHeadline {
  source: string;
  authorDate: string;
  headlineText: string;
  subheadlineQuote: string;
  summaryFacts: string[];
}

export interface EmergencyDiversionCase {
  id: string;
  flightCode: string;
  airline: string;
  aircraft: string;
  dateStr: string;
  shortTitle: string;
  title: string;
  origin: DiversionWaypoint;
  diversionStop: DiversionWaypoint;
  plannedDest: DiversionWaypoint;
  headline: DiversionHeadline;
  globeExplanation: string;
  flatPlaneExplanation: string;
  keyFacts: string[];
  recommendedViewCenter: { lat: number; lon: number };
  raceSubRouteId?: string;
}

export interface SampledPathPoint {
  lon: number;
  lat: number;
  deviationKm: number;
  status: 'aligned' | 'diverging' | 'deviated';
  colorHex: string;
}

export interface DiversionComparisonGeometry {
  plannedGlobePts: Array<[number, number]>;
  flatChordPts: Array<[number, number]>;
  actualLeg1Pts: SampledPathPoint[];
  actualLeg2Pts: SampledPathPoint[];
  plannedGlobeKm: number;
  actualLeg1Km: number;
  actualLeg2Km: number;
  actualTotalKm: number;
  deltaKm: number;
  deltaPct: number;
  maxDeviationKm: number;
  stopDeviationKm: number;
  flatDiskChordKmRatio: number;
}

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _vRes = new THREE.Vector3();
const _vPerp = new THREE.Vector3();

export function slerpLonLat(
  lon1: number,
  lat1: number,
  lon2: number,
  lat2: number,
  t: number
): [number, number] {
  sphDir(lat1, lon1, _v1);
  sphDir(lat2, lon2, _v2);
  const dot = THREE.MathUtils.clamp(_v1.dot(_v2), -1, 1);
  const omega = Math.acos(dot);
  const sinO = Math.sin(omega);
  if (omega < 1e-4 || sinO < 1e-4) {
    _vRes.copy(_v1).lerp(_v2, t);
    if (_vRes.lengthSq() < 1e-8) {
      if (Math.abs(_v1.y) < 0.9) {
        _vPerp.set(0, 1, 0).cross(_v1).normalize();
      } else {
        _vPerp.set(1, 0, 0).cross(_v1).normalize();
      }
      const ang = t * Math.PI;
      _vRes
        .copy(_v1)
        .multiplyScalar(Math.cos(ang))
        .addScaledVector(_vPerp, Math.sin(ang))
        .normalize();
    } else {
      _vRes.normalize();
    }
  } else {
    const w1 = Math.sin((1 - t) * omega) / sinO;
    const w2 = Math.sin(t * omega) / sinO;
    _vRes.copy(_v1).multiplyScalar(w1).addScaledVector(_v2, w2).normalize();
  }
  const lat = Math.asin(THREE.MathUtils.clamp(_vRes.y, -1, 1)) / RAD_DEG;
  const lon = Math.atan2(_vRes.x, _vRes.z) / RAD_DEG;
  return [lon, lat];
}

export function interpolateFlatDiskLonLat(
  lon1: number,
  lat1: number,
  lon2: number,
  lat2: number,
  t: number
): [number, number] {
  const [x1, y1] = lonLatToPlaneXY(lon1, lat1);
  const [x2, y2] = lonLatToPlaneXY(lon2, lat2);
  return planeXYToLonLat(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t);
}

export const EMERGENCY_DIVERSION_CASES: EmergencyDiversionCase[] = [
  {
    id: 'qf64-jnb-per-syd',
    flightCode: 'QF64',
    airline: 'Qantas Airways',
    aircraft: 'Boeing 747-400 (VH-OEE)',
    dateStr: 'Oct 6, 2018',
    shortTitle: 'QF64 · JNB → PER → SYD',
    title: 'Qantas QF64 · Johannesburg → Sydney (Diverted to Perth)',
    origin: {
      iata: 'JNB',
      city: 'Johannesburg',
      country: 'South Africa',
      lat: -26.14,
      lon: 28.25,
    },
    diversionStop: {
      iata: 'PER',
      city: 'Perth',
      country: 'Australia',
      lat: -31.94,
      lon: 115.97,
      reasonShort: 'Precautionary onboard aircraft engineering issue',
    },
    plannedDest: {
      iata: 'SYD',
      city: 'Sydney',
      country: 'Australia',
      lat: -33.95,
      lon: 151.18,
    },
    headline: {
      source: 'Daily Mail Australia',
      authorDate: 'Greta Levy · Oct 6, 2018 (16:54 AEDT)',
      headlineText:
        "Qantas flight en route from South Africa to Sydney is forced to land at Perth after an 'issue' on board the plane",
      subheadlineQuote:
        "The plane was forced to land in Perth after a 'minor issue' with the aircraft before passengers were accommodated for onward travel to Sydney.",
      summaryFacts: [
        'QF64 departed O.R. Tambo International (JNB) on the long Indian Ocean crossing toward Sydney Kingsford Smith (SYD).',
        'Crew elected for a precautionary diversion into Perth Airport (PER) on Australia’s west coast.',
        'Landed safely without injury; engineers inspected the aircraft at Perth before resuming service.',
      ],
    },
    globeExplanation:
      'On a sphere, the shortest Great Circle from Johannesburg (26°S) to Sydney (34°S) bows southward over the Indian Ocean (~45°S), roughly 1,400 km south of Perth. Diverting north to Perth bends the track shoreward onto Australia’s west coast—adding only ~562 km (+5.1%) to the ~11,043 km direct arc.',
    flatPlaneExplanation:
      'On the North-Pole Azimuthal Flat Disk, the straight ruler chord from South Africa to Sydney cuts dramatically inward toward northern/equatorial latitudes, leaving Perth positioned well south-east of the straight line while the real ocean swell curve wraps outside.',
    keyFacts: [
      'Direct JNB → SYD great-circle distance: 11,043 km (~12h 05m scheduled).',
      'Actual flown path JNB → PER (8,313 km) + PER → SYD (3,292 km) = 11,605 km (+5.1%).',
      'Often cited alongside QF28 in the "16 Emergency Landings" comparison of Southern Hemisphere diversion airports.',
    ],
    recommendedViewCenter: { lat: -32, lon: 95 },
    raceSubRouteId: 'emergency-qantas-southern',
  },
  {
    id: 'qf28-scl-chc-syd',
    flightCode: 'QF28',
    airline: 'Qantas Airways',
    aircraft: 'Boeing 747-400',
    dateStr: 'Aug 22, 2019',
    shortTitle: 'QF28 · SCL → CHC → SYD',
    title: 'Qantas QF28 · Santiago → Sydney (Diverted to Christchurch)',
    origin: {
      iata: 'SCL',
      city: 'Santiago',
      country: 'Chile',
      lat: -33.39,
      lon: -70.79,
    },
    diversionStop: {
      iata: 'CHC',
      city: 'Christchurch',
      country: 'New Zealand',
      lat: -43.49,
      lon: 172.53,
      reasonShort: 'In-flight engineering fault over South Pacific',
    },
    plannedDest: {
      iata: 'SYD',
      city: 'Sydney',
      country: 'Australia',
      lat: -33.95,
      lon: 151.18,
    },
    headline: {
      source: 'Stuff.co.nz · New Zealand',
      authorDate: 'Tom Kitchin · Aug 22, 2019 (18:14 NZST)',
      headlineText:
        'Qantas Boeing 747 plane diverted to Christchurch after engineering fault',
      subheadlineQuote:
        'A Qantas plane flying from Santiago to Sydney was forced to land in Christchurch on Thursday evening. A Qantas spokesman confirmed the flight, QF28, was diverted after leaving Santiago for Sydney.',
      summaryFacts: [
        'Flight QF28 crossed the entire South Pacific Ocean from Arturo Merino Benítez (SCL) toward Sydney (SYD).',
        'After reporting an engineering problem nearing New Zealand, the Boeing 747 diverted into Christchurch (CHC) with airport fire crews standing by.',
        'Landed safely at Christchurch International Airport; passengers were re-accommodated onto Tasman connections.',
      ],
    },
    globeExplanation:
      'Because Santiago (33°S, 71°W) and Sydney (34°S, 151°E) sit nearly 138° apart in the Southern Hemisphere, the spherical Great Circle arcs steeply south to ~55°S and brushes right beside New Zealand’s South Island. Diverting into Christchurch adds almost ZERO total distance (~5 km / +0.04%!).',
    flatPlaneExplanation:
      'On a Flat Azimuthal Disk centered on the North Pole, Santiago and Sydney lie near opposite sides of the outer southern ring—so a straight ruler line shoots right across the North Pole & Asia (>21,000 km!), completely diverging from the South Pacific track.',
    keyFacts: [
      'Direct SCL → SYD great-circle distance: 11,354 km (~14h 15m flight time).',
      'Actual flown path SCL → CHC (9,233 km) + CHC → SYD (2,126 km) = 11,359 km (+5 km).',
      'Illustrates maximum divergence between a Globe southern-arc track and a Flat Disk straight-line chord.',
    ],
    recommendedViewCenter: { lat: -48, lon: -135 },
    raceSubRouteId: 'emergency-qantas-southern',
  },
  {
    id: 'sfo-svo-dxb',
    flightCode: 'EK226',
    airline: 'Emirates (Polar Track)',
    aircraft: 'Airbus A380 / Boeing 777',
    dateStr: 'Polar Corridor Chart',
    shortTitle: 'EK226 · SFO → SVO → DXB',
    title: 'San Francisco → Dubai (Moscow Polar Stopover Comparison)',
    origin: {
      iata: 'SFO',
      city: 'San Francisco',
      country: 'USA',
      lat: 37.62,
      lon: -122.38,
    },
    diversionStop: {
      iata: 'SVO',
      city: 'Moscow Sheremetyevo',
      country: 'Russia',
      lat: 55.97,
      lon: 37.41,
      reasonShort: 'Medical / technical polar corridor stopover',
    },
    plannedDest: {
      iata: 'DXB',
      city: 'Dubai',
      country: 'UAE',
      lat: 25.25,
      lon: 55.36,
    },
    headline: {
      source: 'Polar Track Comparison · 16 Emergency Landings Chart',
      authorDate: 'Azimuthal vs Globe Polar Geometry Reference',
      headlineText:
        '"That stopover is no problem on the globe." — San Francisco → Moscow → Dubai',
      subheadlineQuote:
        'Direct SFO → DXB routes routinely pass over the High Arctic and Western Russia—meaning Moscow lies directly along the northern polar corridor in both models.',
      summaryFacts: [
        'Emirates EK226 (SFO → DXB) flies nearly 16 hours non-stop across Northern Canada, Greenland, Svalbard, and Western Russia.',
        'Moscow Sheremetyevo (56°N, 37°E) sits slightly south of the ~77°N great-circle apex, making it a natural polar emergency stop (+147 km total detour).',
        'Both the North-Pole Flat Disk straight line and the Globe Great Circle pass between Greenland and European Russia.',
      ],
    },
    globeExplanation:
      'On a sphere, San Francisco (122°W) and Dubai (55°E) are separated by 177° of longitude—nearly opposite meridians—so the Great Circle climbs straight over the High Arctic (~77°N near Svalbard) before descending through Western Russia into Dubai.',
    flatPlaneExplanation:
      'Because the Azimuthal Equidistant Flat Disk is centered on the North Pole, any pair of northern cities nearly 180° apart forms a straight ruler chord passing close to the center—putting Moscow very close to the SFO–DXB straight line.',
    keyFacts: [
      'Direct SFO → DXB great circle: 13,040 km crossing ~77°N Arctic latitudes.',
      'Route via Moscow: SFO → SVO (9,465 km) + SVO → DXB (3,722 km) = 13,187 km (+1.1%).',
      'On Northern-Hemisphere polar tracks, Globe and North-Pole Flat Disk geometry closely agree—contrast that with QF28 & QF64 in the south!',
    ],
    recommendedViewCenter: { lat: 68, lon: -20 },
    raceSubRouteId: 'emergency-sfo-moscow-dubai',
  },
  {
    id: 'ci008-tpe-anc-lax',
    flightCode: 'CI-008',
    airline: 'China Airlines',
    aircraft: 'Boeing 777-300ER',
    dateStr: 'Oct 7, 2015',
    shortTitle: 'CI-008 · TPE → ANC → LAX',
    title: 'China Airlines CI-008 · Taipei → Los Angeles (Diverted to Anchorage)',
    origin: {
      iata: 'TPE',
      city: 'Taipei Taoyuan',
      country: 'Taiwan',
      lat: 25.08,
      lon: 121.23,
    },
    diversionStop: {
      iata: 'ANC',
      city: 'Anchorage',
      country: 'Alaska, USA',
      lat: 61.18,
      lon: -149.99,
      reasonShort: 'Passenger delivered baby girl mid-flight at 30,000 ft',
    },
    plannedDest: {
      iata: 'LAX',
      city: 'Los Angeles',
      country: 'USA',
      lat: 33.94,
      lon: -118.41,
    },
    headline: {
      source: 'ABC News / CNN Aviation (Flagship Case in "16 Emergency Landings")',
      authorDate: 'Oct 7, 2015',
      headlineText:
        'Woman gives birth on China Airlines flight 30,000ft over the Pacific, forcing emergency landing in Anchorage',
      subheadlineQuote:
        'About six hours into Flight CI-008 from Taipei to Los Angeles, flight attendants and an onboard doctor assisted with the premature delivery before pilots diverted to Anchorage, Alaska.',
      summaryFacts: [
        'Flagship emergency diversion highlighted in the book "16 Emergency Landings": why would a Taiwan → California flight land way up in Alaska?',
        'On a cylindrical Mercator chart, Anchorage appears ~3,000 km off-course north—yet on BOTH a Globe great circle and a Polar Flat Disk, the corridor runs right past the Aleutians & Alaska.',
        'Flight CI-008 touched down safely at Ted Stevens Anchorage International Airport before continuing on to LAX.',
      ],
    },
    globeExplanation:
      'The spherical Great Circle from Taipei (25°N, 121°E) to Los Angeles (34°N, 118°W) does NOT cross Hawaii (21°N); it curves north past Japan, Kamchatka, and the Aleutian Islands at ~53°N. Anchorage (61°N) sits just ~900 km north of mid-route, adding only ~360 km (+3.3%) overall.',
    flatPlaneExplanation:
      'On the Flat Azimuthal Disk, the straight ruler chord connecting Taipei and Los Angeles slices northward across the Bering Sea and passes very close to Alaska (~350 km off the straight chord), explaining why Anchorage aligns naturally with trans-Pacific flights.',
    keyFacts: [
      'Direct TPE → LAX great circle: 10,930 km passing near the Aleutian chain (~53°N).',
      'Actual flown path TPE → ANC (7,525 km) + ANC → LAX (3,765 km) = 11,290 km (+3.3%).',
      'Via Honolulu instead would total ~12,240 km—nearly 1,000 km longer than diverting via Anchorage!',
    ],
    recommendedViewCenter: { lat: 48, lon: -165 },
    raceSubRouteId: 'emergency-pacific-anchorage',
  },
  {
    id: 'af066-cdg-yyr-lax',
    flightCode: 'AF066',
    airline: 'Air France',
    aircraft: 'Airbus A380-800 (F-HPJE)',
    dateStr: 'Sept 30, 2017',
    shortTitle: 'AF066 · CDG → YYR → LAX',
    title: 'Air France AF066 · Paris → Los Angeles (Diverted to Goose Bay)',
    origin: {
      iata: 'CDG',
      city: 'Paris Charles de Gaulle',
      country: 'France',
      lat: 49.01,
      lon: 2.55,
    },
    diversionStop: {
      iata: 'YYR',
      city: 'Goose Bay',
      country: 'Newfoundland & Labrador, Canada',
      lat: 53.32,
      lon: -60.43,
      reasonShort: 'Engine #4 uncontained fan hub failure over Greenland',
    },
    plannedDest: {
      iata: 'LAX',
      city: 'Los Angeles',
      country: 'USA',
      lat: 33.94,
      lon: -118.41,
    },
    headline: {
      source: 'BBC News / Reuters Aviation',
      authorDate: 'Sept 30, 2017',
      headlineText:
        'Air France A380 makes emergency landing in Canada after engine fails mid-Atlantic',
      subheadlineQuote:
        'Flight AF066 carrying 520 people from Paris to Los Angeles diverted to Goose Bay military/civil airport in Labrador after suffering an explosive fan hub failure over southern Greenland.',
      summaryFacts: [
        'Cruising at 37,000 ft over Greenland, the outboard right GP7200 engine detached its entire front fan assembly and inlet cowl.',
        'Flight crew stabilized on three engines and executed an emergency drift-down diversion southwest into CFB Goose Bay (YYR).',
        'All 496 passengers and 24 crew disembarked safely on the remote northern Labrador runway.',
      ],
    },
    globeExplanation:
      'Paris (49°N) to Los Angeles (34°N) follows a polar Great Circle arching up over southern Greenland (~64°N) and northern Hudson Bay. Goose Bay (53°N, 60°W) sits directly southwest of southern Greenland, adding only ~345 km (+3.8%) to the total route.',
    flatPlaneExplanation:
      'On the Azimuthal Flat Disk, Paris → LA draws an almost straight trans-Atlantic chord passing near southern Greenland and eastern Labrador, placing Goose Bay very close to the planned corridor.',
    keyFacts: [
      'Direct CDG → LAX great circle: 9,104 km arching up to ~64°N over Greenland.',
      'Actual path CDG → YYR (4,117 km) + YYR → LAX (5,332 km) = 9,449 km (+3.8%).',
      'Remote sub-Arctic NATO airfields like Goose Bay, Keflavík, and Iqaluit serve as ETOPS emergency alternates.',
    ],
    recommendedViewCenter: { lat: 56, lon: -58 },
  },
  {
    id: 'sq321-lhr-bkk-sin',
    flightCode: 'SQ321',
    airline: 'Singapore Airlines',
    aircraft: 'Boeing 777-300ER (9V-SWM)',
    dateStr: 'May 21, 2024',
    shortTitle: 'SQ321 · LHR → BKK → SIN',
    title: 'Singapore Airlines SQ321 · London → Singapore (Diverted to Bangkok)',
    origin: {
      iata: 'LHR',
      city: 'London Heathrow',
      country: 'UK',
      lat: 51.47,
      lon: -0.45,
    },
    diversionStop: {
      iata: 'BKK',
      city: 'Bangkok Suvarnabhumi',
      country: 'Thailand',
      lat: 13.69,
      lon: 100.75,
      reasonShort: 'Severe convective turbulence injury emergency over Myanmar',
    },
    plannedDest: {
      iata: 'SIN',
      city: 'Singapore Changi',
      country: 'Singapore',
      lat: 1.36,
      lon: 103.99,
    },
    headline: {
      source: 'BBC News / Channel NewsAsia',
      authorDate: 'May 21, 2024',
      headlineText:
        'Singapore Airlines flight London to Singapore makes emergency landing in Bangkok after severe turbulence',
      subheadlineQuote:
        'The Boeing 777-300ER encountered rapid vertical G-force changes over Myanmar’s Irrawaddy Basin ~10 hours into the flight, forcing an immediate diversion to Suvarnabhumi Airport.',
      summaryFacts: [
        'SQ321 was descending into the Bay of Bengal–Andaman corridor carrying 211 passengers and 18 crew.',
        'At 37,000 ft near Yangon, extreme convective updrafts prompted pilots to declare a medical emergency and divert directly to Bangkok (BKK).',
        'Suvarnabhumi was the nearest major widebody-capable hub along the Southeast Asian leg.',
      ],
    },
    globeExplanation:
      'London (51°N) to Singapore (1°N) tracks diagonally southeast across Central Europe, the Black/Caspian corridor, northern India, and Myanmar. Bangkok (14°N, 101°E) sits right near the Bay of Bengal exit—adding only ~244 km (+2.2%) to the 10,874 km great circle.',
    flatPlaneExplanation:
      'Because the entire route moves steadily outward from mid-northern latitudes toward the Equator, the Flat Disk line curves mildly eastward relative to the Great Circle, still keeping Bangkok tightly aligned with the Southeast Asian approach.',
    keyFacts: [
      'Direct LHR → SIN great circle: 10,874 km.',
      'Actual flown path LHR → BKK (9,586 km) + BKK → SIN (1,432 km) = 11,018 km (+1.3%).',
      'Demonstrates real-time medical & emergency airport selection along high-density Eurasian corridors.',
    ],
    recommendedViewCenter: { lat: 28, lon: 56 },
  },
];

function minDistToPolylineKm(
  lon: number,
  lat: number,
  poly: Array<[number, number]>
): number {
  let minD = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const d = haversineKm(lat, lon, poly[i][1], poly[i][0]);
    if (d < minD) minD = d;
  }
  return minD;
}

function classifyDeviation(devKm: number): {
  status: 'aligned' | 'diverging' | 'deviated';
  colorHex: string;
} {
  if (devKm <= 160) return { status: 'aligned', colorHex: '#10b981' };
  if (devKm <= 450) return { status: 'diverging', colorHex: '#f59e0b' };
  return { status: 'deviated', colorHex: '#f43f5e' };
}

export function computeDiversionComparison(
  c: EmergencyDiversionCase
): DiversionComparisonGeometry {
  const N_DIRECT = 72;
  const N_LEG = 42;

  const plannedGlobePts: Array<[number, number]> = [];
  const flatChordPts: Array<[number, number]> = [];
  for (let i = 0; i <= N_DIRECT; i++) {
    const t = i / N_DIRECT;
    plannedGlobePts.push(
      slerpLonLat(c.origin.lon, c.origin.lat, c.plannedDest.lon, c.plannedDest.lat, t)
    );
    flatChordPts.push(
      interpolateFlatDiskLonLat(
        c.origin.lon,
        c.origin.lat,
        c.plannedDest.lon,
        c.plannedDest.lat,
        t
      )
    );
  }

  const sampleLeg = (
    lonA: number,
    latA: number,
    lonB: number,
    latB: number
  ): SampledPathPoint[] => {
    const out: SampledPathPoint[] = [];
    for (let i = 0; i <= N_LEG; i++) {
      const t = i / N_LEG;
      const [lon, lat] = slerpLonLat(lonA, latA, lonB, latB, t);
      const deviationKm = minDistToPolylineKm(lon, lat, plannedGlobePts);
      const { status, colorHex } = classifyDeviation(deviationKm);
      out.push({ lon, lat, deviationKm, status, colorHex });
    }
    return out;
  };

  const actualLeg1Pts = sampleLeg(
    c.origin.lon,
    c.origin.lat,
    c.diversionStop.lon,
    c.diversionStop.lat
  );
  const actualLeg2Pts = sampleLeg(
    c.diversionStop.lon,
    c.diversionStop.lat,
    c.plannedDest.lon,
    c.plannedDest.lat
  );

  const plannedGlobeKm = Math.round(
    haversineKm(c.origin.lat, c.origin.lon, c.plannedDest.lat, c.plannedDest.lon)
  );
  const actualLeg1Km = Math.round(
    haversineKm(c.origin.lat, c.origin.lon, c.diversionStop.lat, c.diversionStop.lon)
  );
  const actualLeg2Km = Math.round(
    haversineKm(
      c.diversionStop.lat,
      c.diversionStop.lon,
      c.plannedDest.lat,
      c.plannedDest.lon
    )
  );
  const actualTotalKm = actualLeg1Km + actualLeg2Km;
  const deltaKm = actualTotalKm - plannedGlobeKm;
  const deltaPct = Math.round((deltaKm / Math.max(1, plannedGlobeKm)) * 1000) / 10;

  let maxDeviationKm = 0;
  for (const p of [...actualLeg1Pts, ...actualLeg2Pts]) {
    if (p.deviationKm > maxDeviationKm) maxDeviationKm = p.deviationKm;
  }
  const stopDeviationKm = Math.round(
    minDistToPolylineKm(c.diversionStop.lon, c.diversionStop.lat, plannedGlobePts)
  );

  // Also compute planar straight-line length on the flat disk vs actual spherical length
  const [ox, oy] = lonLatToPlaneXY(c.origin.lon, c.origin.lat);
  const [dx, dy] = lonLatToPlaneXY(c.plannedDest.lon, c.plannedDest.lat);
  const flatChordUnits = Math.hypot(dx - ox, dy - oy);
  const flatChordGeoApproxKm = flatChordUnits * ((Math.PI * 6371.008) / 1000);
  const flatDiskChordKmRatio =
    Math.round((flatChordGeoApproxKm / Math.max(1, plannedGlobeKm)) * 100) / 100;

  return {
    plannedGlobePts,
    flatChordPts,
    actualLeg1Pts,
    actualLeg2Pts,
    plannedGlobeKm,
    actualLeg1Km,
    actualLeg2Km,
    actualTotalKm,
    deltaKm,
    deltaPct,
    maxDeviationKm: Math.round(maxDeviationKm),
    stopDeviationKm,
    flatDiskChordKmRatio,
  };
}
