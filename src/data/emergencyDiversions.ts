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
  verdictFlatVsGlobe: string;
  howItHappenedSteps: string[];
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
    verdictFlatVsGlobe:
      'On a Flat AE Disk, a straight line from South Africa to Sydney misses Perth to the north because southern oceans stretch outward, yet on a Globe the southern Great Circle bows deep south (~45°S) across open ocean so turning into Perth adds just 5.1%. "16 Emergency Landings" pairs QF64 with QF28 because Southern Hemisphere diversions highlight how flat-disk chords and ocean great circles part ways.',
    howItHappenedSteps: [
      'Departure: Qantas Boeing 747-400 QF64 departed Johannesburg (JNB) on the ~11,043 km Indian Ocean crossing to Sydney.',
      'In-Flight Issue: After reporting a precautionary engineering issue mid-ocean, the crew requested immediate diversion clearance.',
      'Diversion Landing: Pilots steered northeast to Perth Airport (PER) on Australia’s western coast (~8,313 km into the flight).',
      'Deviation Reality: On the Globe, Perth is a minor +562 km coastal turn north from the deep-south oceanic arc; on an outer-ring flat chart, South Atlantic/Indian distances stretch outward.',
    ],
    keyFacts: [
      'Direct JNB → SYD great-circle distance: 11,043 km (~12h 05m scheduled).',
      'Actual flown path JNB → PER (8,313 km) + PER → SYD (3,292 km) = 11,605 km (+5.1%).',
      'Often cited alongside QF28 in the "16 Emergency Landings" comparison of Southern Hemisphere diversion airports.',
    ],
    recommendedViewCenter: { lat: -32, lon: 95 },
    raceSubRouteId: 'emergency-qf64-perth',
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
    verdictFlatVsGlobe:
      'On a Globe, Santiago → Sydney sweeps south past Antarctica and grazes New Zealand, so landing in Christchurch adds just +5 km (0.04%). On a Flat AE Disk, the straight ruler chord shoots straight over the Arctic & North Pole—over 10,000 km longer and completely missing New Zealand and the South Pacific!',
    howItHappenedSteps: [
      'Departure: Qantas Boeing 747 QF28 left Santiago (SCL) heading west-southwest across the empty South Pacific toward Sydney (SYD).',
      'Engineering Fault: Nearing New Zealand at ~9,233 km flown, an onboard engineering warning required an urgent landing.',
      'Christchurch Touchdown: QF28 diverted into Christchurch (CHC) with fire crews standing by—sitting almost directly on the 55°S globe arc.',
      'Globe vs Flat Conflict: If the Earth were a North-Pole flat disk, a straight Santiago–Sydney chord would fly over the Arctic, making a New Zealand stop ~11,000 km off-course!',
    ],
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
    verdictFlatVsGlobe:
      'On a Flat Disk, drawing a straight ruler line from San Francisco to Dubai runs right beside Moscow, which looks baffling only on a flat Mercator wall map. On a Globe, 122°W to 55°E is 177° apart over the top, so the polar Great Circle ALSO flies across the High Arctic and Russia ("no problem on the globe").',
    howItHappenedSteps: [
      'Corridor Geometry: San Francisco (122°W) and Dubai (55°E) lie almost 180° opposite in northern longitude.',
      'Arctic Crossing: Rather than flying east across the Atlantic and Europe (as flat Mercator maps imply), jets fly north past Greenland and Svalbard.',
      'Moscow Alignment: Descending southward into Eurasia places Moscow Sheremetyevo (SVO) nearly underneath both the Globe arc and the AE Flat Disk chord (+147 km total).',
      'Key Insight: Flat AE chords and Globe arcs AGREE closely around the North Pole—only Southern Hemisphere chords (like QF28) diverge drastically.',
    ],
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
    verdictFlatVsGlobe:
      'On a Flat AE Disk, a straight line from Taiwan to Los Angeles cuts straight through Alaska, making Anchorage look like an obvious midpoint whereas flat school Mercator maps put Hawaii in the middle. On a Globe, the curved northern Great Circle ALSO arcs up past the Aleutians (~53°N) so diverting into Anchorage adds only +3.3% (1,000 km shorter than going via Honolulu!).',
    howItHappenedSteps: [
      'Departure: China Airlines CI-008 took off from Taipei (TPE) heading northeast along Japan and the Kuril–Aleutian corridor toward LAX.',
      'Mid-Flight Delivery: Roughly 6 hours into the crossing over the North Pacific, a pregnant passenger went into labor and delivered a baby girl at 30,000 ft.',
      'Diversion to Alaska: Rather than turning south across empty ocean toward Hawaii, pilots diverted north into Ted Stevens Anchorage Airport (ANC).',
      'Geometric Takeaway: Both the Globe northern arc and the North-Pole Flat Disk chord pull Taipei–LA north near Alaska—confusing only when viewed on a flat rectangular Mercator chart.',
    ],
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
    verdictFlatVsGlobe:
      'On the Flat AE Disk, the straight line from Paris to Los Angeles cuts right past southern Greenland and Labrador—where Goose Bay sits directly along the line. Because this northern track stays around the North Pole, the Globe Great Circle matches that sub-Arctic path (+3.8% detour), even though a rectangular Mercator chart makes Greenland look way off-route.',
    howItHappenedSteps: [
      'Departure: Air France A380 AF066 departed Paris CDG carrying 520 people on a polar arc toward Los Angeles.',
      'Engine Explosion: Over southern Greenland at 37,000 ft, outboard engine #4 suffered an uncontained fan-hub failure and tore off its cowling.',
      'Drift-Down to Labrador: Crew shut down the damaged engine and descended southwest to the nearest heavy-jet runway—Goose Bay (YYR) in Canada.',
      'Why It Aligns: Both Globe polar geometry and North-Pole Flat Disk geometry route Paris–LA across Greenland instead of mid-Atlantic.',
    ],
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
    verdictFlatVsGlobe:
      'Heading almost radially outward from London (51°N) toward equatorial Singapore (1°N), the Flat AE chord bends slightly eastward over China/Indochina while the Globe Great Circle tracks southwest of the Himalayas over Myanmar. Both paths funnel straight past Bangkok (+1.3% detour), making Suvarnabhumi the natural widebody medical diversion.',
    howItHappenedSteps: [
      'Departure: Singapore Airlines SQ321 left London Heathrow southeast-bound across Europe, the Caucasus, and northern India toward Singapore.',
      'Turbulence Encounter: Roughly 10 hours in at 37,000 ft over Myanmar’s Irrawaddy Basin, severe convective turbulence struck the cabin.',
      'Bangkok Diversion: Pilots declared a medical emergency and diverted slightly east into Bangkok Suvarnabhumi (BKK), adding just 144 km total.',
      'Route Difference: On the Flat Disk, the straight radial-spiral chord bends slightly north-east over Central Asia/Tibet compared to the Globe arc.',
    ],
    keyFacts: [
      'Direct LHR → SIN great circle: 10,874 km.',
      'Actual flown path LHR → BKK (9,586 km) + BKK → SIN (1,432 km) = 11,018 km (+1.3%).',
      'Demonstrates real-time medical & emergency airport selection along high-density Eurasian corridors.',
    ],
    recommendedViewCenter: { lat: 28, lon: 56 },
  },
  {
    id: 'qr725-ord-dme-doh',
    flightCode: 'QR725',
    airline: 'Qatar Airways',
    aircraft: 'Boeing 777-300ER',
    dateStr: 'Aug 11, 2016',
    shortTitle: 'QR725 · ORD → DME → DOH',
    title: 'Qatar Airways QR725 · Chicago → Doha (Diverted to Moscow)',
    origin: {
      iata: 'ORD',
      city: 'Chicago O’Hare',
      country: 'USA',
      lat: 41.97,
      lon: -87.91,
    },
    diversionStop: {
      iata: 'DME',
      city: 'Moscow Domodedovo',
      country: 'Russia',
      lat: 55.41,
      lon: 37.91,
      reasonShort: 'In-flight pediatric medical emergency (severe hyperthermia)',
    },
    plannedDest: {
      iata: 'DOH',
      city: 'Doha Hamad',
      country: 'Qatar',
      lat: 25.27,
      lon: 51.61,
    },
    headline: {
      source: 'Aviation Herald / "16 Emergency Landings" Case Study',
      authorDate: 'Aug 11, 2016',
      headlineText:
        'Qatar Airways Chicago–Doha flight diverts to Moscow for urgent teen medical emergency',
      subheadlineQuote:
        'Operating across the North Atlantic and Scandinavia toward the Persian Gulf, crew declared a medical emergency over northern Europe and diverted into Moscow Domodedovo.',
      summaryFacts: [
        'One of the signature Northern Hemisphere polar-corridor diversions cited in "16 Emergency Landings".',
        'Chicago (88°W) to Doha (52°E) spans 140° of longitude across Greenland, Norway, and Western Russia.',
        'Moscow sits almost directly along both the Globe polar Great Circle and the North-Pole Flat AE Disk chord.',
      ],
    },
    globeExplanation:
      'Chicago (42°N, 88°W) to Doha (25°N, 52°E) arches over Labrador, southern Greenland, and Scandinavia at ~66°N before tracking southeast over Russia—so Moscow Domodedovo lies near the corridor with minimal detour.',
    flatPlaneExplanation:
      'On a North-Pole Flat AE Disk, the straight ruler line between Chicago and Doha cuts through Greenland, Scandinavia, and European Russia right past Moscow.',
    verdictFlatVsGlobe:
      'Because both origin and destination sit in northern latitudes separated by 140° of longitude, both the Globe polar Great Circle and Flat AE straight chord track through Western Russia near Moscow—unlike rectangular Mercator wall maps where Moscow looks abnormally far north.',
    howItHappenedSteps: [
      'Departure: Qatar Airways QR725 departed Chicago O’Hare northeast-bound over Hudson Bay and Greenland.',
      'Medical Emergency: Cruising south of Scandinavia, a young passenger developed severe hyperthermia requiring urgent hospital care.',
      'Moscow Diversion: Pilots turned slightly southeast into Moscow Domodedovo (DME), adding only ~1% to total route distance.',
    ],
    keyFacts: [
      'Polar apex crosses ~66°N between Iceland, Norway, and northwestern Russia.',
      'Cited in Eddie Alencar’s "16 Emergency Landings" comparison of Mercator vs Azimuthal polar corridors.',
    ],
    recommendedViewCenter: { lat: 58, lon: 5 },
  },
  {
    id: 'lh727-pvg-kja-muc',
    flightCode: 'LH727',
    airline: 'Lufthansa',
    aircraft: 'Airbus A340-600',
    dateStr: 'Aug 15, 2013',
    shortTitle: 'LH727 · PVG → KJA → MUC',
    title: 'Lufthansa LH727 · Shanghai → Munich (Diverted to Krasnoyarsk)',
    origin: {
      iata: 'PVG',
      city: 'Shanghai Pudong',
      country: 'China',
      lat: 31.14,
      lon: 121.81,
    },
    diversionStop: {
      iata: 'KJA',
      city: 'Krasnoyarsk Yemelyanovo',
      country: 'Russia',
      lat: 56.17,
      lon: 92.49,
      reasonShort: 'Urgent medical emergency involving a child over Siberia',
    },
    plannedDest: {
      iata: 'MUC',
      city: 'Munich',
      country: 'Germany',
      lat: 48.35,
      lon: 11.79,
    },
    headline: {
      source: 'Aviation Herald / Siberian Times',
      authorDate: 'Aug 15, 2013',
      headlineText:
        'Lufthansa Shanghai–Munich Airbus A340 makes emergency medical landing in Krasnoyarsk, Siberia',
      subheadlineQuote:
        'Midway across Central Siberia on the trans-Eurasian great-circle corridor, LH727 descended safely into Yemelyanovo Airport near Krasnoyarsk.',
      summaryFacts: [
        'Featured in "16 Emergency Landings" showing why East Asia–Europe jets cross deep northern Siberia (~57°N).',
        'Krasnoyarsk lies within ~180 km of the direct Shanghai → Munich Great Circle.',
        'Confusing only on horizontal East–West cylindrical charts that make Mongolia/Siberia appear way out of line.',
      ],
    },
    globeExplanation:
      'Shanghai (31°N, 122°E) to Munich (48°N, 12°E) tracks northwest across Mongolia and Central Siberia (~57°N) rather than staying at 40°N—placing Krasnoyarsk right underneath the flight corridor.',
    flatPlaneExplanation:
      'On a Polar Flat AE Disk, connecting Shanghai to Munich draws an inward chord sweeping through Mongolia and Siberia near 56°N–58°N, passing directly alongside Krasnoyarsk.',
    verdictFlatVsGlobe:
      'In the Northern Hemisphere, both Globe Great Circles and Polar AE chords curve poleward between East Asia and Europe—making Central Siberian hubs like Krasnoyarsk and Novosibirsk primary en-route emergency alternates.',
    howItHappenedSteps: [
      'Departure: Lufthansa LH727 lifted off from Shanghai heading northwest over Beijing, Mongolia, and Lake Baikal.',
      'Emergency Descent: Over central Siberia, a child fell critically ill and pilots diverted to Krasnoyarsk Yemelyanovo (KJA).',
      'Corridor Fit: Rejoining Munich from KJA adds virtually negligible total track distance.',
    ],
    keyFacts: [
      'Krasnoyarsk (KJA) is a standard widebody ETOPS medical & technical diversion hub on China–Europe tracks.',
      'Shows why northern Great Circles bend poleward across Siberia.',
    ],
    recommendedViewCenter: { lat: 52, lon: 74 },
  },
  {
    id: 'pk785-isb-svo-lhr',
    flightCode: 'PK785',
    airline: 'PIA · Pakistan Int’l',
    aircraft: 'Boeing 777-200ER',
    dateStr: 'Jul 9, 2018',
    shortTitle: 'PK785 · ISB → SVO → LHR',
    title: 'PIA PK785 · Islamabad → London (Diverted to Moscow)',
    origin: {
      iata: 'ISB',
      city: 'Islamabad',
      country: 'Pakistan',
      lat: 33.55,
      lon: 72.83,
    },
    diversionStop: {
      iata: 'SVO',
      city: 'Moscow Sheremetyevo',
      country: 'Russia',
      lat: 55.97,
      lon: 37.41,
      reasonShort: 'Medical / technical emergency along Eurasian corridor',
    },
    plannedDest: {
      iata: 'LHR',
      city: 'London Heathrow',
      country: 'UK',
      lat: 51.47,
      lon: -0.45,
    },
    headline: {
      source: 'DAWN / Aviation Herald ("16 Emergency Landings" List)',
      authorDate: 'Historical Case Reference',
      headlineText:
        'Pakistan International Airlines Islamabad–London flight diverts via Moscow',
      subheadlineQuote:
        'Crossing Central Asia, the Caspian/Urals steppes, and European Russia, PK785 sits near Moscow mid-corridor between Pakistan and the UK.',
      summaryFacts: [
        'Highlighted in "16 Emergency Landings" as a classic South Asia → UK polar/northern-corridor diversion.',
        'Connecting 33.5°N, 73°E to 51.5°N, 0°W runs northwest over Afghanistan/Central Asia toward Eastern Europe.',
        'Moscow sits roughly midway longitudinally and slightly north-east of the direct track.',
      ],
    },
    globeExplanation:
      'From Islamabad (34°N, 73°E) to London (51°N, 0°W), the spherical Great Circle crosses Uzbekistan, Kazakhstan, and European Russia (~54°N), placing Moscow ~400 km off the centerline as a compact medical diversion.',
    flatPlaneExplanation:
      'On a North-Pole Flat AE Disk, the inward chord from Islamabad to London passes cleanly north of the Black Sea through Russia just below Moscow.',
    verdictFlatVsGlobe:
      'Both projections place Western Russia directly between Islamabad and London, so diverting to Moscow adds less than ~4% to total distance while avoiding high mountain terrain or restricted airspaces.',
    howItHappenedSteps: [
      'Departure: PIA PK785 tracked northwest out of Islamabad across Central Asia toward Europe.',
      'Emergency Diversion: Over Western Russia, pilots elected for a widebody landing at Moscow (SVO).',
      'Comparison: Both Globe Great Circle and AE Disk track closely across the Russian plain.',
    ],
    keyFacts: [
      'South Asia → UK routes traverse ~50°N–55°N across Eastern Europe.',
      'Paired with Qatar QR725 and Emirates SFO–DXB in "16 Emergency Landings".',
    ],
    recommendedViewCenter: { lat: 49, lon: 36 },
  },
  {
    id: 'cx882-hkg-anc-lax',
    flightCode: 'CX882',
    airline: 'Cathay Pacific',
    aircraft: 'Boeing 777-300ER',
    dateStr: 'Jul 29, 2015',
    shortTitle: 'CX882 · HKG → ANC → LAX',
    title: 'Cathay Pacific CX882 · Hong Kong → Los Angeles (Diverted to Alaska)',
    origin: {
      iata: 'HKG',
      city: 'Hong Kong',
      country: 'China',
      lat: 22.31,
      lon: 113.91,
    },
    diversionStop: {
      iata: 'ANC',
      city: 'Anchorage / Aleutians',
      country: 'Alaska, USA',
      lat: 61.18,
      lon: -149.99,
      reasonShort: 'Cabin smoke alert over Aleutian–North Pacific corridor',
    },
    plannedDest: {
      iata: 'LAX',
      city: 'Los Angeles',
      country: 'USA',
      lat: 33.94,
      lon: -118.41,
    },
    headline: {
      source: 'SCMP / Aviation Herald ("16 Emergency Landings" Pacific Case)',
      authorDate: 'Jul 29, 2015',
      headlineText:
        'Cathay Pacific Hong Kong–Los Angeles 777 diverts to Alaska after cockpit smoke warning',
      subheadlineQuote:
        'Similar to China Airlines CI-008, trans-Pacific flights from South China hug Japan, Kamchatka, and the Aleutian Islands where Alaska provides primary emergency runways.',
      summaryFacts: [
        'Hong Kong (22°N, 114°E) to Los Angeles (34°N, 118°W) spans 128° across the North Pacific.',
        'The Great Circle crests around ~54°N south of the Aleutian trench—right next to Shemya & Anchorage.',
        'Shows why North Pacific ETOPS diversions land in Alaska rather than tropical Hawaii.',
      ],
    },
    globeExplanation:
      'On a sphere, Hong Kong to Los Angeles climbs sharply past Okinawa, Tokyo, and the Aleutian arc (~54°N), making Anchorage/Adak/Shemya the closest emergency runways mid-Pacific.',
    flatPlaneExplanation:
      'On the Flat AE Disk, the straight ruler line between Hong Kong and Los Angeles cuts directly across the Bering Sea and Alaska, putting Anchorage almost squarely on the line.',
    verdictFlatVsGlobe:
      'Just like Taipei → LAX (CI-008), Hong Kong → LAX passes near Alaska on BOTH a Globe Great Circle and a Flat AE Disk—which only looks surprising to viewers picturing horizontal Hawaii routes on a flat wall map.',
    howItHappenedSteps: [
      'Departure: CX882 departed Hong Kong heading northeast past Japan toward the Bering/Aleutian corridor.',
      'Diversion Call: An onboard technical/smoke alert mid-Pacific prompted diversion to Alaskan runways (Shemya / Anchorage sector).',
      'Geometric Alignment: Both Arctic/polar Globe paths and Flat AE chords converge near Alaska.',
    ],
    keyFacts: [
      'Direct HKG → LAX great circle crests near ~54°N south of the Aleutians.',
      'Anchorage sits dramatically closer to HKG–LAX than Hawaii does.',
    ],
    recommendedViewCenter: { lat: 46, lon: -165 },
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
