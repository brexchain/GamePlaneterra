import {
  astro,
  EARTH_RADIUS_KM,
  haversineKm,
  lonLatToPlaneXY,
  planeXYToLonLat,
  RAD_DEG,
  utcYearStartMs,
} from '../engine/astronomy';
import { ECLIPSES } from './eclipses';
import { slerpLonLat } from './emergencyDiversions';
import { SUBSEA_CABLES } from './subseaCables';
import { WORLD_RECORD_YACHTS, computeYachtTotalKm } from './yachts';
import {
  EclipsePhaseCode,
  RaceContinentBearing,
  RaceDifficulty,
  RaceSubRouteOption,
  RaceTrackId,
} from '../types/earth';

export interface RaceCheckpointDef {
  id: string;
  name: string;
  region: string;
  fact: string;
  progress: number; // 0..1 along route
  lat: number;
  lon: number;
}

export interface RaceTrackSpec {
  trackId: RaceTrackId;
  trackName: string;
  subRouteId: string;
  subRouteLabel: string;
  realRecordLabel: string;
  dayRefLabel: string;
  targetTimeSec: number;
  refSpeedKmh: number;
  roadColor: string;
  accentColor: string;
  roadWidthUnits: number;
  waypoints: Array<[number, number]>; // [lon, lat]
  checkpoints: RaceCheckpointDef[];
  totalKm: number;
  isClosedLoop: boolean;
  isOrbital?: boolean;
  isWaterCurrent?: boolean;
  isRiverCurrent?: boolean;
  isCableHighway?: boolean;
  isUnderside?: boolean;
  isBusTour?: boolean;
  isPlaneRace?: boolean;
  flyBelowRoad?: boolean;
  roadOffsetUnits?: number;
  belowRoadDropUnits?: number;
  usePlanarDiskInterp?: boolean;
  hasSeabedRelief?: boolean;
  seabedOffsetM?: number;
  allowMountainGround?: boolean;
  waypointSeabedBlend?: number[];
  analemmaUtcHour?: number;
  isEclipseChase?: boolean;
  eclipseUtcMs?: number;
  eclipseTitle?: string;
  eclipseDurationLabel?: string;
  eclipseSpanBeforeMin?: number;
  eclipseSpanAfterMin?: number;
}

export interface RaceTrackMeta {
  id: RaceTrackId;
  title: string;
  shortLabel: string;
  subtitle: string;
  surfaceNote: string;
  defaultSubRouteId: string;
  subRoutes: RaceSubRouteOption[];
}

const RECORDS_STORAGE_KEY = 'earth_disk_race_records_v1';

export function loadRaceRecords(): Record<string, number> {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(RECORDS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 5) {
        out[k] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function saveRaceRecord(key: string, timeSec: number): Record<string, number> {
  const cur = loadRaceRecords();
  if (!cur[key] || timeSec < cur[key]) {
    cur[key] = Number(timeSec.toFixed(2));
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(cur));
      }
    } catch {
      // Ignore storage quota errors
    }
  }
  return cur;
}

export function makeRecordKey(
  trackId: RaceTrackId,
  subRouteId: string,
  difficulty: RaceDifficulty
): string {
  return `${trackId}::${subRouteId}::${difficulty}`;
}

function wrapLon(lon: number): number {
  let x = lon;
  while (x > 180) x -= 360;
  while (x < -180) x += 360;
  return x;
}

function interpolateLonLat(
  lonA: number,
  latA: number,
  lonB: number,
  latB: number,
  t: number
): [number, number] {
  let dLon = lonB - lonA;
  if (dLon > 180) dLon -= 360;
  if (dLon < -180) dLon += 360;
  return [wrapLon(lonA + dLon * t), latA + (latB - latA) * t];
}

function interpolatePlanarDiskLonLat(
  lonA: number,
  latA: number,
  lonB: number,
  latB: number,
  t: number
): [number, number] {
  const [xA, yA] = lonLatToPlaneXY(lonA, latA);
  const [xB, yB] = lonLatToPlaneXY(lonB, latB);
  return planeXYToLonLat(xA + (xB - xA) * t, yA + (yB - yA) * t);
}

function computePolylineKm(pts: Array<[number, number]>): number {
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    total += haversineKm(pts[i][1], pts[i][0], pts[i + 1][1], pts[i + 1][0]);
  }
  return Math.max(100, Math.round(total));
}

function progressAlongPolyline(
  pts: Array<[number, number]>,
  idx: number
): number {
  if (pts.length < 2) return 0;
  let total = 0;
  const cum: number[] = [0];
  for (let i = 0; i < pts.length - 1; i++) {
    total += Math.max(
      1,
      haversineKm(pts[i][1], pts[i][0], pts[i + 1][1], pts[i + 1][0])
    );
    cum.push(total);
  }
  return (cum[Math.min(idx, cum.length - 1)] || 0) / Math.max(1, total);
}

const ANTARCTICA_CIRCLE_STATIONS: Array<{
  id: string;
  lon: number;
  lat: number;
  name: string;
  region: string;
  fact: string;
}> = [
  {
    id: 'drake-start',
    lon: -63,
    lat: -64.8,
    name: 'Drake Passage Gate',
    region: 'Antarctic Peninsula',
    fact: 'Across the Drake Passage to the North sits Cape Horn, South America’s dramatic southern tip.',
  },
  {
    id: 'weddell-shelf',
    lon: -32,
    lat: -67.0,
    name: 'Weddell Sea Ice Shelf',
    region: 'West / East Antarctica Divide',
    fact: 'Shackleton’s ship Endurance drifted here in 1915; the wide South Atlantic stretches directly North.',
  },
  {
    id: 'queen-maud',
    lon: 18,
    lat: -67.2,
    name: 'Queen Maud Escarpment',
    region: 'South of Africa',
    fact: 'Look North across the Southern Ocean: Cape Agulhas & Table Mountain (South Africa) lie at ~18°E!',
  },
  {
    id: 'kerguelen-ridge',
    lon: 68,
    lat: -66.6,
    name: 'Amery & Kerguelen Ridge',
    region: 'Indian Ocean Sector',
    fact: 'Subantarctic currents meet the Indian Ocean here, pointing North toward Madagascar, India & Sri Lanka.',
  },
  {
    id: 'wilkes-land',
    lon: 118,
    lat: -66.4,
    name: 'Wilkes Land Plateau Rim',
    region: 'South of Australia',
    fact: 'Gaze across the sea to the North: Western & Southern Australia face this East Antarctic ice wall!',
  },
  {
    id: 'adelie-coast',
    lon: 146,
    lat: -66.5,
    name: 'Adélie Coast & Hobart Sector',
    region: 'South of Tasmania',
    fact: 'Home to fierce katabatic winds roaring off Antarctica; Tasmania & Sydney lie directly North.',
  },
  {
    id: 'ross-sea',
    lon: 175,
    lat: -67.3,
    name: 'Ross Sea & Transantarctic Rim',
    region: 'South of New Zealand',
    fact: 'Gateway to Mount Erebus volcano & the Transantarctic Mountains; New Zealand sits North across the swell.',
  },
  {
    id: 'amundsen-nemo',
    lon: -115,
    lat: -66.8,
    name: 'Amundsen Sea & Nemo Reach',
    region: 'South Pacific Sector',
    fact: 'To the North lies Point Nemo — the oceanic pole farthest from any land — and the wide South Pacific.',
  },
];

function buildAntarcticaSpec(subRouteId: string): RaceTrackSpec {
  const coastal = subRouteId === 'antarctica-coast';
  const baseLat = coastal ? -65.2 : -66.5;
  const startLon = -63;
  const stepCount = 96;
  const waypoints: Array<[number, number]> = [];
  for (let i = 0; i <= stepCount; i++) {
    const t = i / stepCount;
    const lon = wrapLon(startLon + t * 360);
    const wave =
      Math.sin(t * Math.PI * 4) * 0.55 + Math.cos(t * Math.PI * 6) * 0.35;
    const lat = baseLat + (coastal ? Math.abs(wave) * 0.3 : wave);
    waypoints.push([lon, lat]);
  }

  const checkpoints: RaceCheckpointDef[] = ANTARCTICA_CIRCLE_STATIONS.map(
    (st, idx) => {
      const progress = idx / ANTARCTICA_CIRCLE_STATIONS.length;
      const lon = wrapLon(startLon + progress * 360);
      const wave =
        Math.sin(progress * Math.PI * 4) * 0.55 +
        Math.cos(progress * Math.PI * 6) * 0.35;
      return {
        id: st.id,
        name: st.name,
        region: st.region,
        fact: st.fact,
        progress: idx === 0 ? 0.08 : progress,
        lon,
        lat: baseLat + (coastal ? Math.abs(wave) * 0.3 : wave),
      };
    }
  ).sort((a, b) => a.progress - b.progress);

  // Add Finish gate at 0.99
  checkpoints.push({
    id: 'drake-finish',
    name: 'Drake Passage Finish',
    region: 'Antarctic Circle Loop Complete',
    fact: 'You completed a full Antarctic Circle circumnavigation around the Earth Disk!',
    progress: 0.985,
    lon: startLon,
    lat: baseLat + 0.35,
  });

  // Exact Earth circumference along baseLat: 2 * pi * R_earth * cos(|lat|)
  const circleCircumferenceKm = Math.round(
    2 * Math.PI * EARTH_RADIUS_KM * Math.cos(Math.abs(baseLat) * RAD_DEG)
  );
  // 1 Earth revolution = 24 hours -> speed to complete 1 Antarctic Circle turn in 1 day
  const oneDayTurnSpeedKmh = Math.round(circleCircumferenceKm / 24);
  return {
    trackId: 'antarctica-circle',
    trackName: coastal
      ? 'Antarctic Coastal Sightseer'
      : 'Antarctic Circle Relief Run',
    subRouteId,
    subRouteLabel: coastal
      ? 'Outer Ice Rim (-65.2°)'
      : 'Antarctic Circle (-66.5°)',
    realRecordLabel: `1 Day (24h) = 1 Rev · ${oneDayTurnSpeedKmh} km/h avg`,
    dayRefLabel: `60s Day = 1 Rev (${oneDayTurnSpeedKmh} km/h)`,
    targetTimeSec: 60,
    refSpeedKmh: oneDayTurnSpeedKmh,
    roadColor: '#f59e0b',
    accentColor: '#38bdf8',
    roadWidthUnits: 5.8,
    waypoints,
    checkpoints,
    totalKm: circleCircumferenceKm,
    isClosedLoop: true,
  };
}

function findCable(id: string) {
  return SUBSEA_CABLES.find((c) => c.id === id) ?? SUBSEA_CABLES[0];
}

interface ContinentStationDef {
  lon: number;
  lat: number;
  name: string;
  region: string;
  fact: string;
  depthMode?: 'seabed' | 'ground';
}

const AUSTRALIA_STATIONS: ContinentStationDef[] = [
  {
    lon: 151.35,
    lat: -33.85,
    name: 'Sydney & Tasman Gate',
    region: 'New South Wales',
    fact: 'Starting off Sydney Harbour — to the east across the Tasman Sea lies New Zealand!',
  },
  {
    lon: 153.6,
    lat: -26.5,
    name: 'Coral Sea & Fraser Coast',
    region: 'Queensland',
    fact: 'K’gari (Fraser Island) is the world’s largest sand island along Australia’s subtropical east coast.',
  },
  {
    lon: 146.9,
    lat: -16.8,
    name: 'Great Barrier Reef',
    region: 'Tropical Coral Sea',
    fact: 'Earth’s largest living coral reef system stretches over 2,300 km along Queensland!',
  },
  {
    lon: 142.5,
    lat: -10.4,
    name: 'Cape York & Torres Strait',
    region: 'Northern Tip of Australia',
    fact: 'Only ~150 km across the shallow Torres Strait sits Papua New Guinea to the north.',
  },
  {
    lon: 138.0,
    lat: -13.6,
    name: 'Gulf of Carpentaria',
    region: 'Northern Tropics',
    fact: 'Famous for sweeping Morning Glory roll clouds formed over this vast shallow tropical gulf.',
  },
  {
    lon: 130.7,
    lat: -12.3,
    name: 'Darwin & Timor Sea',
    region: 'Northern Territory',
    fact: 'Australia’s tropical northern capital faces the Indonesian archipelago across the Timor Sea.',
  },
  {
    lon: 122.0,
    lat: -17.9,
    name: 'Broome & Kimberley Shelf',
    region: 'NW Australia',
    fact: 'Macro-tidal turquoise coast bordering the ancient red ironstones of the Kimberley plateau.',
  },
  {
    lon: 113.9,
    lat: -21.9,
    name: 'Ningaloo Reef & NW Cape',
    region: 'Indian Ocean Coast',
    fact: 'Western Australia’s Ningaloo fringing reef meets deep Indian Ocean currents just offshore.',
  },
  {
    lon: 115.5,
    lat: -32.0,
    name: 'Perth & Rottnest Channel',
    region: 'Western Australia',
    fact: 'Australia’s sunlit Indian Ocean metropolis, linked by subsea fiber cables to Singapore & Europe.',
  },
  {
    lon: 115.05,
    lat: -34.45,
    name: 'Cape Leeuwin',
    region: 'SW Corner of Australia',
    fact: 'Where the Indian Ocean and Southern Ocean meet in the Roaring Forties swells.',
  },
  {
    lon: 129.0,
    lat: -32.0,
    name: 'Great Australian Bight',
    region: 'Nullarbor Limestone Cliffs',
    fact: 'Continuous 100 m limestone sea cliffs border the treeless Nullarbor Plain to the north.',
  },
  {
    lon: 138.3,
    lat: -35.2,
    name: 'Adelaide & Kangaroo Island',
    region: 'South Australia',
    fact: 'Gulf St Vincent & Spencer Gulf frame South Australia’s coastal plains and Flinders Ranges.',
  },
  {
    lon: 144.8,
    lat: -38.7,
    name: 'Bass Strait & Melbourne Reach',
    region: 'Victoria',
    fact: 'Shallow shelf sea separating mainland Australia from mountainous Tasmania.',
  },
  {
    lon: 147.4,
    lat: -43.4,
    name: 'South East Cape (Tasmania)',
    region: 'Tasmania · Roaring 40s',
    fact: 'Looking south across the Southern Ocean sits East Antarctica’s Adélie Coast (~2,600 km)!',
  },
  {
    lon: 151.35,
    lat: -33.85,
    name: 'Sydney Harbour Finish',
    region: 'Australia Circumnavigated',
    fact: 'Full continental loop complete around all of mainland Australia & Tasmania!',
  },
];

const CONTINENT_CIRCLE_DEFS: Array<{
  id: string;
  continentName: string;
  label: string;
  subtitle: string;
  roadColor: string;
  accentColor: string;
  targetSec: number;
  closedLoop?: boolean;
  hasSeabedRelief?: boolean;
  stations: ContinentStationDef[];
}> = [
  {
    id: 'australia-circle',
    continentName: 'Australia',
    label: 'Australia · Full Island Continent Loop',
    subtitle: 'Great Barrier Reef · Darwin · Perth · Bight · Tasmania',
    roadColor: '#f59e0b',
    accentColor: '#38bdf8',
    targetSec: 60,
    stations: AUSTRALIA_STATIONS,
  },
  {
    id: 'new-zealand-circle',
    continentName: 'New Zealand · Zealandia & Australia',
    label: 'Zealandia Seabed (-3,000 m) → NZ Circle → Australia',
    subtitle: '+1 km Ocean Road over Zealandia Relief · Circle NZ · Cross Tasman · Ground-Level Australia',
    roadColor: '#22d3ee',
    accentColor: '#fde047',
    targetSec: 64,
    closedLoop: false,
    hasSeabedRelief: true,
    stations: [
      {
        lon: 179.4,
        lat: -36.5,
        name: 'Hikurangi Trench & Zealandia Rim (-3,000 m)',
        region: 'Zealandia Deep Seabed · +1 km Road',
        fact: 'Starting at ~3,000 m seabed depth elevated +1 km above the floor so you see both the sunken Zealandia relief below & North Island rising above!',
        depthMode: 'seabed',
      },
      {
        lon: 179.0,
        lat: -42.6,
        name: 'Chatham Rise & Eastern Zealandia Shelf',
        region: 'Submerged Zealandia Plateau',
        fact: '94% of the Zealandia continent lies submerged 1,000–3,500 m underwater — follow its glowing submarine ridge east of New Zealand.',
        depthMode: 'seabed',
      },
      {
        lon: 173.4,
        lat: -47.2,
        name: 'Bounty Trough & Campbell Plateau East',
        region: 'Deep Southern Zealandia (-2,800 m)',
        fact: 'Looking west across the ocean slope rise Otago’s hills & Stewart Island above sea level.',
        depthMode: 'seabed',
      },
      {
        lon: 165.8,
        lat: -48.1,
        name: 'Solander Trough & Stewart Deep',
        region: '48°S Sub-Antarctic Seabed',
        fact: 'Deep oceanic floor south of Rakiura (Stewart Island) where Tasman swells meet the Southern Ocean.',
        depthMode: 'seabed',
      },
      {
        lon: 164.5,
        lat: -44.2,
        name: 'Fiordland Dropoff & Puysegur Trench',
        region: 'SW South Island Relief (-3,400 m)',
        fact: 'Glacial Milford Sound & Aoraki / Mount Cook (3,724 m) tower over the steep Puysegur subduction trench just offshore!',
        depthMode: 'seabed',
      },
      {
        lon: 168.4,
        lat: -39.5,
        name: 'Challenger Plateau & Taranaki Deep',
        region: 'NW Zealandia Shelf',
        fact: 'Broad submerged shelf facing volcanic Mount Taranaki & Cook Strait dividing North and South Islands.',
        depthMode: 'seabed',
      },
      {
        lon: 171.8,
        lat: -33.1,
        name: 'Three Kings Ridge (North of Cape Reinga)',
        region: 'Northern NZ Seabed Circle',
        fact: 'NZ seabed circumnavigation complete! Watch Tasman & Pacific waters swirl off Cape Reinga before heading west.',
        depthMode: 'seabed',
      },
      {
        lon: 163.2,
        lat: -34.1,
        name: 'Lord Howe Rise & Tasman Abyssal Plain',
        region: 'Tasman Seafloor Corridor (-4,000 m)',
        fact: 'Cruising +1 km above the deep Tasman Seafloor along ancient continental rift valleys toward Australia.',
        depthMode: 'seabed',
      },
      {
        lon: 155.2,
        lat: -34.0,
        name: 'Australian Continental Slope Rise',
        region: 'Ascending to Ground Level',
        fact: 'Climbing smoothly out of the 3,500 m Tasman basin up Sydney’s continental shelf toward ground level!',
        depthMode: 'seabed',
      },
      ...AUSTRALIA_STATIONS.map((st, idx) =>
        idx === 0
          ? {
              ...st,
              name: 'Sydney Harbour · Ground Transition',
              fact: 'Onto ground level in Sydney! Now make the full coastal circle around mainland Australia & Tasmania.',
              depthMode: 'ground' as const,
            }
          : { ...st, depthMode: 'ground' as const }
      ),
    ],
  },
  {
    id: 'greenland-circle',
    continentName: 'Greenland',
    label: 'Greenland · High Arctic Ice-Cap Perimeter',
    subtitle: 'Nuuk · Disko Bay · Thule · Cape Morris Jesup · Scoresby Sund · Cape Farewell',
    roadColor: '#38bdf8',
    accentColor: '#f8fafc',
    targetSec: 56,
    stations: [
      {
        lon: -52.0,
        lat: 64.1,
        name: 'Nuuk & Davis Strait',
        region: 'SW Greenland',
        fact: 'World’s northernmost capital — across Davis Strait to the west sits Baffin Island, Canada.',
      },
      {
        lon: -51.4,
        lat: 69.2,
        name: 'Ilulissat Icefjord (Disko Bay)',
        region: 'West Greenland',
        fact: 'Sermeq Kujalleq glacier calves towering Arctic icebergs directly into Disko Bay.',
      },
      {
        lon: -56.5,
        lat: 72.9,
        name: 'Upernavik & Baffin Bay',
        region: 'NW Archipelago',
        fact: 'Thousands of rocky skerries guarding the edge of Earth’s second-largest ice sheet.',
      },
      {
        lon: -69.2,
        lat: 76.5,
        name: 'Thule / Pituffik Shelf',
        region: 'High Arctic Northwest',
        fact: 'Facing Ellesmere Island across Smith Sound under 24-hour summer Arctic twilight.',
      },
      {
        lon: -65.0,
        lat: 81.4,
        name: 'Nares Strait & Lincoln Sea',
        region: '81°N High Polar',
        fact: 'Narrow Arctic channel separating Canada’s Nunavut islands from northern Greenland.',
      },
      {
        lon: -33.4,
        lat: 83.65,
        name: 'Cape Morris Jesup (83.6°N)',
        region: 'Northernmost Land on Earth',
        fact: 'Only ~710 km from the Geographic North Pole at the center of our Earth Disk!',
      },
      {
        lon: -17.5,
        lat: 79.0,
        name: 'Northeast Greenland Fjordlands',
        region: 'World’s Largest National Park',
        fact: 'Frozen sea ice & jagged alpine fjords bordering the Greenland Sea & Svalbard to the east.',
      },
      {
        lon: -21.5,
        lat: 70.4,
        name: 'Scoresby Sund (Kangertittivaq)',
        region: 'East Greenland',
        fact: 'Earth’s longest and deepest fjord system — stretching over 350 km inland!',
      },
      {
        lon: -37.2,
        lat: 65.5,
        name: 'Tasiilaq & Denmark Strait',
        region: 'SE Greenland Coast',
        fact: 'Across the iceberg-studded Denmark Strait to the southeast lies volcanic Iceland.',
      },
      {
        lon: -43.9,
        lat: 59.75,
        name: 'Cape Farewell (Uummannarsuaq)',
        region: 'Southern Tip of Greenland',
        fact: 'Granite spire where icy East Greenland currents meet the warm North Atlantic!',
      },
      {
        lon: -52.0,
        lat: 64.1,
        name: 'Nuuk Polar Loop Finish',
        region: 'Greenland Circumnavigated',
        fact: 'Complete Arctic circumnavigation around all 2.16 million km² of Greenland!',
      },
    ],
  },
  {
    id: 'africa-circle',
    continentName: 'Africa',
    label: 'Africa · Full Continental Coast Circuit',
    subtitle: 'Gibraltar · Dakar · Cape of Good Hope · Mombasa · Suez · Alexandria',
    roadColor: '#fb923c',
    accentColor: '#fde047',
    targetSec: 62,
    stations: [
      {
        lon: -5.6,
        lat: 35.8,
        name: 'Tangier & Strait of Gibraltar',
        region: 'NW Africa Gateway',
        fact: 'Only 14 km across the strait stands Europe (Spain), linking Atlantic & Mediterranean!',
      },
      {
        lon: -17.55,
        lat: 14.7,
        name: 'Dakar & Cap-Vert',
        region: 'Westernmost Africa',
        fact: 'Mainland Africa’s westernmost point reaching toward Cabo Verde & South America.',
      },
      {
        lon: 3.4,
        lat: 6.3,
        name: 'Gulf of Guinea & Lagos',
        region: 'Equatorial West Coast',
        fact: 'Dense Atlantic fiber cables & Equatorial currents trace the inner curve of West Africa.',
      },
      {
        lon: 18.4,
        lat: -34.35,
        name: 'Cape of Good Hope & Agulhas',
        region: 'South Africa',
        fact: 'Where the cold Benguela Atlantic current meets the warm Agulhas Indian Ocean flow.',
      },
      {
        lon: 31.1,
        lat: -29.85,
        name: 'Durban & Mozambique Channel',
        region: 'SE Africa · Madagascar Gap',
        fact: 'Separates mainland Africa from Madagascar — world’s 4th-largest island to the east.',
      },
      {
        lon: 39.8,
        lat: -4.0,
        name: 'Mombasa & Swahili Coast',
        region: 'East Africa',
        fact: 'Equatorial Indian Ocean trade-wind coast facing Mount Kilimanjaro inland.',
      },
      {
        lon: 51.4,
        lat: 11.9,
        name: 'Cape Guardafui (Horn of Africa)',
        region: 'Somali Peninsula',
        fact: 'Easternmost headland of Africa guarding the Gulf of Aden toward Arabia & India.',
      },
      {
        lon: 32.5,
        lat: 30.2,
        name: 'Red Sea & Suez Canal Corridor',
        region: 'Egypt · Africa–Asia Hinge',
        fact: 'The 193 km maritime & telecom bottleneck connecting the Indian Ocean to the Mediterranean.',
      },
      {
        lon: 10.4,
        lat: 36.9,
        name: 'Carthage / Tunis & Sicily Narrows',
        region: 'Central Mediterranean',
        fact: 'Ancient Mediterranean crossroads linking North Africa to Sicily & Europe.',
      },
      {
        lon: -5.6,
        lat: 35.8,
        name: 'Gibraltar Loop Finish',
        region: 'Africa Circumnavigated',
        fact: 'You rounded all ~26,000 km of Africa’s Atlantic, Southern, Indian & Mediterranean coasts!',
      },
    ],
  },
  {
    id: 'south-america-circle',
    continentName: 'South America',
    label: 'South America · Panama to Cape Horn Circuit',
    subtitle: 'Caribbean · Amazon Delta · Rio · Cape Horn · Andes Pacific Trench',
    roadColor: '#a855f7',
    accentColor: '#38bdf8',
    targetSec: 62,
    stations: [
      {
        lon: -75.6,
        lat: 10.5,
        name: 'Cartagena & Caribbean Shelf',
        region: 'Northern Colombia',
        fact: 'Tropical Caribbean gateway where the Andes mountains plunge toward the sea.',
      },
      {
        lon: -49.5,
        lat: 0.2,
        name: 'Amazon River Delta',
        region: 'Equatorial Brazil',
        fact: 'Earth’s largest river discharges 20% of all global river freshwater into the Atlantic!',
      },
      {
        lon: -34.8,
        lat: -8.0,
        name: 'Recife & Cape São Roque',
        region: 'Easternmost South America',
        fact: 'Closest mainland point of the Americas to Africa (~2,850 km across the South Atlantic).',
      },
      {
        lon: -43.1,
        lat: -23.0,
        name: 'Rio de Janeiro & Guanabara',
        region: 'SE Brazil',
        fact: 'Granite peaks like Sugarloaf frame South America’s most iconic Atlantic harbor.',
      },
      {
        lon: -56.5,
        lat: -35.2,
        name: 'Río de la Plata Estuary',
        region: 'Uruguay / Argentina',
        fact: 'Wide freshwater funnel draining the Paraná & Uruguay basins into the South Atlantic.',
      },
      {
        lon: -67.3,
        lat: -56.0,
        name: 'Cape Horn & Drake Passage',
        region: 'Southernmost Headland',
        fact: 'Look South across the tempestuous Drake Passage — Antarctica lies just ~850 km away!',
      },
      {
        lon: -71.8,
        lat: -33.0,
        name: 'Valparaíso & Atacama Trench Rim',
        region: 'Central Chile',
        fact: 'High Andean snowpeaks tower directly beside the 8,065 m Peru–Chile ocean trench!',
      },
      {
        lon: -77.2,
        lat: -12.0,
        name: 'Callao / Lima & Humboldt Current',
        region: 'Peru Pacific Coast',
        fact: 'Upwelling cold waters fuel one of the richest marine ecosystems on Earth.',
      },
      {
        lon: -79.7,
        lat: 8.8,
        name: 'Panama Canal Pacific Approach',
        region: 'Central American Isthmus',
        fact: 'Crossing north past Panama brings you back to the Caribbean finish gate!',
      },
      {
        lon: -75.6,
        lat: 10.5,
        name: 'Cartagena Finish',
        region: 'South America Complete',
        fact: 'Circumnavigated the entire South American continent & Cape Horn!',
      },
    ],
  },
  {
    id: 'europe-circle',
    continentName: 'Europe',
    label: 'Europe · Iberia, North Cape & Mediterranean Rim',
    subtitle: 'Lisbon · Channel · Norway Fjords · North Cape · Baltic · Venice · Gibraltar',
    roadColor: '#ec4899',
    accentColor: '#fde68a',
    targetSec: 58,
    stations: [
      {
        lon: -9.5,
        lat: 38.7,
        name: 'Cabo da Roca / Lisbon',
        region: 'Westernmost Continental Europe',
        fact: 'Atlantic gateway of Iberia launching subsea fiber links to the Americas & Africa.',
      },
      {
        lon: -4.8,
        lat: 48.4,
        name: 'Ushant & English Channel',
        region: 'Western Approaches',
        fact: 'Busiest maritime & transatlantic telegraph corridor in world history!',
      },
      {
        lon: 5.0,
        lat: 60.4,
        name: 'Bergen & Norwegian Fjords',
        region: 'North Sea / Norway',
        fact: 'Deep glacial fjords carved along the Scandinavian peninsula.',
      },
      {
        lon: 25.8,
        lat: 71.2,
        name: 'Nordkapp (North Cape 71.2°N)',
        region: 'Arctic Europe',
        fact: 'Soaring 307 m cliff above the Barents Sea — Midnight Sun gateway toward Svalbard.',
      },
      {
        lon: 24.9,
        lat: 60.1,
        name: 'Baltic Loop & Gulf of Finland',
        region: 'Northern Europe',
        fact: 'Brackish inland sea fringed by Denmark, Sweden, Finland, Baltics, Poland & Germany.',
      },
      {
        lon: 12.5,
        lat: 45.4,
        name: 'Adriatic & Venice Lagoon',
        region: 'Southern Europe',
        fact: 'Nestled below the Dolomites & Alps at the northern tip of the Adriatic Sea.',
      },
      {
        lon: 28.9,
        lat: 41.0,
        name: 'Bosporus & Aegean Gateway',
        region: 'SE Europe / Mediterranean',
        fact: 'Historic sea strait dividing Europe & Asia between the Black Sea & Aegean.',
      },
      {
        lon: -5.4,
        lat: 36.1,
        name: 'Strait of Gibraltar',
        region: 'Atlantic Return Gate',
        fact: 'Passing between Spain and Morocco to round Iberia back toward Lisbon!',
      },
      {
        lon: -9.5,
        lat: 38.7,
        name: 'Lisbon Finish',
        region: 'European Perimeter Complete',
        fact: 'From Arctic North Cape fjords to the sunlit Mediterranean & Atlantic!',
      },
    ],
  },
  {
    id: 'asia-circle',
    continentName: 'Asia',
    label: 'Asia · Arabia & India to Japan, Kamchatka & Arctic',
    subtitle: 'Suez · Mumbai · Singapore · Tokyo · Kamchatka · Cape Chelyuskin · Caspian',
    roadColor: '#f43f5e',
    accentColor: '#fde047',
    targetSec: 66,
    stations: [
      {
        lon: 32.6,
        lat: 29.9,
        name: 'Suez & Sinai Red Sea Gate',
        region: 'SW Asia Gateway',
        fact: 'Hinge connecting Asia and Africa between the Mediterranean and the Indian Ocean.',
      },
      {
        lon: 43.4,
        lat: 12.6,
        name: 'Bab-el-Mandeb & Aden',
        region: 'Arabian Peninsula South',
        fact: 'Narrow Red Sea bottleneck carrying both global tanker traffic and Europe–Asia fiber trunks.',
      },
      {
        lon: 59.8,
        lat: 22.5,
        name: 'Muscat & Arabian Sea Shelf',
        region: 'Oman Rim',
        fact: 'Al Hajar mountain ridges drop sharply into the deep Gulf of Oman.',
      },
      {
        lon: 72.8,
        lat: 18.9,
        name: 'Mumbai & Western Ghats',
        region: 'Western India',
        fact: 'Major Indian Ocean landing hub backed by the lush Western Ghats escarpment.',
      },
      {
        lon: 77.5,
        lat: 8.1,
        name: 'Kanyakumari (Cape Comorin)',
        region: 'Southern Tip of India',
        fact: 'Where the Arabian Sea, Indian Ocean, and Bay of Bengal converge off Sri Lanka.',
      },
      {
        lon: 89.0,
        lat: 21.8,
        name: 'Sundarbans & Ganges Delta',
        region: 'Bay of Bengal',
        fact: 'Earth’s largest river delta fed directly by Himalayan glaciers — Mount Everest lies 650 km north!',
      },
      {
        lon: 103.8,
        lat: 1.3,
        name: 'Singapore & Malacca Strait',
        region: 'SE Asia Equatorial Tip',
        fact: 'Mainland Asia’s southernmost corridor nearly brushes the Equator at 1.3°N.',
      },
      {
        lon: 114.2,
        lat: 22.3,
        name: 'Hong Kong & Pearl River',
        region: 'South China Coast',
        fact: 'Steep granite peaks frame one of the Pacific Rim’s deepest natural harbors.',
      },
      {
        lon: 121.8,
        lat: 31.2,
        name: 'Shanghai & Yangtze Estuary',
        region: 'East China Sea',
        fact: 'Outflow of Asia’s longest river (6,300 km) crossing from the Tibetan Plateau.',
      },
      {
        lon: 139.8,
        lat: 35.5,
        name: 'Tokyo Bay & Honshu Pacific Rim',
        region: 'Japan Trench Horizon',
        fact: 'Mount Fuji’s volcanic cone rises just west of the 8,000 m+ Izu–Japan subduction trenches.',
      },
      {
        lon: 160.0,
        lat: 53.0,
        name: 'Kamchatka Volcano Chain',
        region: 'NW Pacific Ring of Fire',
        fact: 'Klyuchevskaya Sopka leads over 150 volcanoes along the Kuril–Kamchatka deep trench.',
      },
      {
        lon: 170.5,
        lat: 65.8,
        name: 'Chukchi Peninsula & Bering Gate',
        region: 'NE Tip of Asia',
        fact: 'Look east across the 85 km Bering Strait — Alaska & North America stand right in view!',
      },
      {
        lon: 138.0,
        lat: 73.0,
        name: 'Laptev Sea & Lena Delta',
        region: 'Arctic Siberia',
        fact: 'Vast tundra river delta opening onto the Siberian Arctic continental shelf.',
      },
      {
        lon: 104.3,
        lat: 77.7,
        name: 'Cape Chelyuskin (77.7°N)',
        region: 'Northernmost Mainland Eurasia',
        fact: 'Northernmost point on continental Asia, closer to the North Pole center than to Tokyo!',
      },
      {
        lon: 64.0,
        lat: 70.0,
        name: 'Kara Gate & Polar Urals',
        region: 'Asia–Europe Divide',
        fact: 'Tracing southward down the Ural–Caspian boundary dividing Europe & Asia.',
      },
      {
        lon: 51.5,
        lat: 45.5,
        name: 'Caspian Sea & Caucasus Gate',
        region: 'Eurasian Steppe Basin',
        fact: 'Earth’s largest inland salt lake lies 28 m below sea level along Asia’s western border.',
      },
      {
        lon: 35.8,
        lat: 34.5,
        name: 'Anatolia & Levantine Coast',
        region: 'Eastern Mediterranean',
        fact: 'Returning south along the Levant back to the Sinai Peninsula & Suez Canal.',
      },
      {
        lon: 32.6,
        lat: 29.9,
        name: 'Suez Loop Finish',
        region: 'Asia Circumnavigated',
        fact: 'Full continental loop around all 44.5 million km² of Asia — from 1°N Singapore to 78°N Arctic!',
      },
    ],
  },
  {
    id: 'north-america-circle',
    continentName: 'North America',
    label: 'North America · Panama, Arctic NW Passage & Pacific',
    subtitle: 'Panama · Gulf · New York · Newfoundland · NW Passage · Alaska · Baja',
    roadColor: '#38bdf8',
    accentColor: '#fbbf24',
    targetSec: 64,
    stations: [
      {
        lon: -79.9,
        lat: 9.4,
        name: 'Colón & Panama Caribbean Gate',
        region: 'Central America Isthmus',
        fact: 'Atlantic entrance of the Panama Canal linking the Caribbean to the Pacific Ocean.',
      },
      {
        lon: -86.8,
        lat: 21.1,
        name: 'Yucatán Channel & Cancún',
        region: 'Gulf of Mexico Rim',
        fact: 'Site of the buried Chicxulub crater rim between Mexico and Cuba.',
      },
      {
        lon: -90.0,
        lat: 29.0,
        name: 'Mississippi Delta & New Orleans',
        region: 'North Gulf Coast',
        fact: 'Draining 31 US states & Canadian provinces into the warm Loop Current.',
      },
      {
        lon: -80.1,
        lat: 25.7,
        name: 'Miami & Florida Straits',
        region: 'Gulf Stream Jet',
        fact: 'Warm Gulf Stream waters race north here toward Europe at over 8 km/h!',
      },
      {
        lon: -74.0,
        lat: 40.6,
        name: 'New York Harbor & Atlantic Bight',
        region: 'US East Coast',
        fact: 'Historic Atlantic gateway & densest North Atlantic subsea cable landing corridor.',
      },
      {
        lon: -52.7,
        lat: 47.6,
        name: 'St. John’s & Grand Banks',
        region: 'Newfoundland',
        fact: 'Easternmost North America headland where Labrador icebergs meet the Gulf Stream.',
      },
      {
        lon: -64.5,
        lat: 60.4,
        name: 'Hudson Strait & Labrador Sea',
        region: 'Sub-Arctic Canada',
        fact: 'Look northeast across Davis Strait toward Greenland’s granite fjords!',
      },
      {
        lon: -94.8,
        lat: 74.7,
        name: 'Parry Channel · Northwest Passage',
        region: '74.7°N Canadian High Arctic',
        fact: 'Thread through the polar Arctic archipelago above continental Canada.',
      },
      {
        lon: -133.0,
        lat: 69.5,
        name: 'Beaufort Sea & Mackenzie Delta',
        region: 'Western Arctic',
        fact: 'North America’s largest Arctic river delta bordering permanent polar sea ice.',
      },
      {
        lon: -156.8,
        lat: 71.3,
        name: 'Point Barrow (Utqiaġvik)',
        region: 'Northernmost US · 71.3°N',
        fact: 'Watch the Sun skim the horizon during 80+ days of polar Midnight Sun!',
      },
      {
        lon: -166.5,
        lat: 65.6,
        name: 'Bering Strait (Alaska Gate)',
        region: 'North America–Asia Strait',
        fact: 'Across the narrow strait west stands Siberia — rounding Alaska into the North Pacific!',
      },
      {
        lon: -150.0,
        lat: 59.8,
        name: 'Kenai Fjords & Gulf of Alaska',
        region: 'Aleutian Subduction Arc',
        fact: 'Glacier-carved peaks drop directly into the storm-fed Gulf of Alaska.',
      },
      {
        lon: -123.2,
        lat: 49.2,
        name: 'Vancouver Island & Cascadia',
        region: 'Pacific Northwest',
        fact: 'Coastal temperate rainforests bordered by snow-capped Cascade volcanoes.',
      },
      {
        lon: -122.5,
        lat: 37.8,
        name: 'San Francisco Golden Gate',
        region: 'California Coast',
        fact: 'San Andreas fault corridor where Pacific plates grind northwest toward Alaska.',
      },
      {
        lon: -110.0,
        lat: 22.9,
        name: 'Cabo San Lucas (Baja Tip)',
        region: 'Baja California, Mexico',
        fact: 'Dramatic desert granite peninsula separating the Gulf of California from the Pacific.',
      },
      {
        lon: -79.5,
        lat: 8.9,
        name: 'Panama Pacific Approach',
        region: 'Isthmus Finish',
        fact: 'Crossing north past the Panama Canal locks closes the full North American perimeter!',
      },
      {
        lon: -79.9,
        lat: 9.4,
        name: 'Colón Caribbean Finish',
        region: 'North America Complete',
        fact: 'You circled the entire North American continent from Panama to 75°N Arctic & back!',
      },
    ],
  },
];

export interface ContinentRaceChoice {
  id: string;
  trackId: RaceTrackId;
  subRouteId: string;
  continentName: string;
  title: string;
  subtitle: string;
  lengthKm: number;
  highlightNote: string;
  accentColor: string;
  hasSeabedRelief?: boolean;
}

export const CONTINENT_RACE_CHOICES: ContinentRaceChoice[] = [
  ...CONTINENT_CIRCLE_DEFS.map((d) => {
    const km = computePolylineKm(d.stations.map((s) => [s.lon, s.lat]));
    return {
      id: d.id,
      trackId: 'continent-circle' as RaceTrackId,
      subRouteId: d.id,
      continentName: d.continentName,
      title: d.label,
      subtitle: d.subtitle,
      lengthKm: km,
      highlightNote: d.hasSeabedRelief
        ? 'Starts -3,000 m Zealandia Seabed (+1 km elev) · Australia Ground'
        : `${d.targetSec}s · ${Math.round(km / 24).toLocaleString('en-US')} km/h (24h)`,
      accentColor: d.roadColor,
      hasSeabedRelief: d.hasSeabedRelief,
    };
  }),
  {
    id: 'antarctica-665',
    trackId: 'antarctica-circle',
    subRouteId: 'antarctica-665',
    continentName: 'Antarctica',
    title: 'Antarctica · Southern Ice Wall Circuit (-66.5°S)',
    subtitle: 'Full polar perimeter loop · Weddell Sea · Ross Ice Shelf · Adélie Coast',
    lengthKm: 15962,
    highlightNote: '60s · 665 km/h (24h) · Outer Ice Rim',
    accentColor: '#f472b6',
  },
];

function buildContinentCircleSpec(subRouteId: string): RaceTrackSpec {
  const def =
    CONTINENT_CIRCLE_DEFS.find((d) => d.id === subRouteId) ??
    CONTINENT_CIRCLE_DEFS[0];

  const waypoints: Array<[number, number]> = [];
  const waypointSeabedBlend: number[] = [];
  for (let i = 0; i < def.stations.length - 1; i++) {
    const a = def.stations[i];
    const b = def.stations[i + 1];
    const aSea = a.depthMode === 'seabed' ? 1 : 0;
    const bSea = b.depthMode === 'seabed' ? 1 : 0;
    const distSeg = haversineKm(a.lat, a.lon, b.lat, b.lon);
    const sub = Math.max(6, Math.min(18, Math.round(distSeg / 180)));
    for (let s = 0; s < sub; s++) {
      const f = s / sub;
      waypoints.push(interpolateLonLat(a.lon, a.lat, b.lon, b.lat, f));
      waypointSeabedBlend.push(aSea + (bSea - aSea) * f);
    }
  }
  const last = def.stations[def.stations.length - 1];
  waypoints.push([last.lon, last.lat]);
  waypointSeabedBlend.push(last.depthMode === 'seabed' ? 1 : 0);

  const totalKm = computePolylineKm(waypoints);
  const cumAtStation: number[] = [0];
  let accKm = 0;
  for (let i = 0; i < def.stations.length - 1; i++) {
    accKm += Math.max(
      1,
      haversineKm(
        def.stations[i].lat,
        def.stations[i].lon,
        def.stations[i + 1].lat,
        def.stations[i + 1].lon
      )
    );
    cumAtStation.push(accKm);
  }

  const checkpoints: RaceCheckpointDef[] = def.stations
    .slice(1)
    .map((st, idx) => {
      const stIdx = idx + 1;
      const frac = cumAtStation[stIdx] / Math.max(1, accKm);
      return {
        id: `${def.id}-cp-${idx}`,
        name: st.name,
        region: st.region,
        fact: st.fact,
        progress:
          stIdx === def.stations.length - 1
            ? 0.985
            : Math.max(0.05, Math.min(0.95, frac)),
        lon: st.lon,
        lat: st.lat,
      };
    });

  const dayRefSpeedKmh = Math.round(totalKm / 24);
  return {
    trackId: 'continent-circle',
    trackName: def.hasSeabedRelief
      ? 'Zealandia Seabed → Aus'
      : `Circle ${def.continentName}`,
    subRouteId: def.id,
    subRouteLabel: def.label,
    realRecordLabel: def.hasSeabedRelief
      ? `-3,000 m Zealandia (+1 km elev) → Australia Ground (${totalKm.toLocaleString('en-US')} km)`
      : `Perimeter ${totalKm.toLocaleString('en-US')} km · ${dayRefSpeedKmh.toLocaleString('en-US')} km/h (24h)`,
    dayRefLabel: def.hasSeabedRelief
      ? 'NZ Seabed Relief (-3,000 m +1 km) → Australia Ground Loop'
      : `${totalKm.toLocaleString('en-US')} km Loop · 1 Day = ${dayRefSpeedKmh.toLocaleString('en-US')} km/h`,
    targetTimeSec: def.targetSec,
    refSpeedKmh: dayRefSpeedKmh,
    roadColor: def.roadColor,
    accentColor: def.accentColor,
    roadWidthUnits: 5.4,
    waypoints,
    checkpoints,
    totalKm,
    isClosedLoop: def.closedLoop ?? true,
    isCableHighway: true,
    hasSeabedRelief: def.hasSeabedRelief,
    waypointSeabedBlend: def.hasSeabedRelief ? waypointSeabedBlend : undefined,
  };
}

const CABLE_SUB_DEFS: Array<{
  id: string;
  label: string;
  subtitle: string;
  cableIds: string[];
  recordLabel: string;
  targetSec: number;
  facts: string[];
}> = [
  {
    id: 'seamewe-6',
    label: 'SEA-ME-WE 6 · Marseille → Singapore',
    subtitle: 'Europe · Suez · India · SE Asia (21,700 km)',
    cableIds: ['seamewe-6'],
    recordLabel: '58s Fiber Target · 126 Tbps',
    targetSec: 58,
    facts: [
      'Marseille is Europe’s main fiber gateway linking Mediterranean & African trunks.',
      'Fiber crosses the Suez–Red Sea bottleneck carrying traffic between Europe & Asia.',
      'Djibouti links East Africa, the Gulf, and the Indian Ocean cables.',
      'Mumbai lands dozens of intercontinental cables serving South Asia.',
      'Colombo anchors Indian Ocean routing south of India.',
      'Singapore is Asia-Pacific’s top subsea internet exchange hub!',
    ],
  },
  {
    id: 'grace-ellalink',
    label: 'Atlantic Backbone · NY → UK → Lisbon → Brazil',
    subtitle: 'North & South Atlantic Fiber Corridor',
    cableIds: ['grace-hopper', 'ellalink'],
    recordLabel: '56s Fiber Target · 352 Tbps',
    targetSec: 56,
    facts: [
      'New York’s Bellport station launches ultra-low-latency transatlantic fiber.',
      'Mid-Atlantic Ridge crossings span volcanic abyssal plains 4,000m deep.',
      'Bude (Cornwall, UK) & Bilbao connect Europe to North America.',
      'Sines, Portugal launches EllaLink — bypassing the US to link Europe & South America directly.',
      'Fortaleza, Brazil receives cables fanning across South America.',
    ],
  },
  {
    id: 'southern-cross',
    label: 'Southern Cross NEXT · Sydney → Honolulu → LA',
    subtitle: 'Transpacific Island-Hopping Trunk (15,840 km)',
    cableIds: ['southern-cross'],
    recordLabel: '57s Fiber Target · 72 Tbps',
    targetSec: 57,
    facts: [
      'Sydney connects Australia to Fiji, New Zealand & North America.',
      'Auckland routes South Pacific fiber across the Kermadec trench zone.',
      'Suva, Fiji acts as the central crossroads for Polynesian island nations.',
      'Honolulu links Central Pacific repeaters every ~70 km.',
      'Los Angeles terminates the fastest Oceania–Americas lightwave link!',
    ],
  },
  {
    id: 'indigo',
    label: 'INDIGO Highway · Singapore → Perth → Sydney',
    subtitle: 'SE Asia to Australia Coastal & Bass Strait Trunk',
    cableIds: ['indigo'],
    recordLabel: '52s Fiber Target · 36 Tbps',
    targetSec: 52,
    facts: [
      'Leaves Singapore through the busy Sunda Strait shipping corridor.',
      'Jakarta connects Indonesia’s 17,000-island archipelago to global fiber.',
      'Lands in Perth on Australia’s Indian Ocean coast before rounding the Great Australian Bight.',
      'Crosses southern Australia to Sydney on the Tasman Sea!',
    ],
  },
  {
    id: 'aus-nz-cable-ring',
    label: 'Oceania Coastal Cable · Perth → Sydney → Auckland',
    subtitle: 'Australia Bight · Tasmania · Tasman Sea · New Zealand Fiber Arc',
    cableIds: ['indigo', 'hawaiki'],
    recordLabel: '54s Oceania Fiber Loop · 103 Tbps',
    targetSec: 54,
    facts: [
      'Links Singapore & SE Asia across the Sunda shelf toward Western Australia.',
      'Follows Australia’s Great Australian Bight & Bass Strait subsea fiber trench.',
      'Crosses the Tasman Sea from Sydney to New Zealand’s North Island!',
      'Links Auckland & Mangawhai northward across Polynesia toward Hawaii & Oregon.',
    ],
  },
  {
    id: 'greenland-north-atlantic-cables',
    label: 'Arctic & North Atlantic Cables · Svalbard → Iceland → UK → NY',
    subtitle: 'High-Latitude Polar Fiber Corridors & North Atlantic Trunk',
    cableIds: ['svalbard', 'farice-danice', 'aec-1'],
    recordLabel: '54s Polar Fiber Corridor · 104 Tbps',
    targetSec: 54,
    facts: [
      'Leaves Svalbard’s 78°N Arctic satellite downlink station south to Norway.',
      'Links Reykjavik (Iceland) & Tórshavn across volcanic North Atlantic ridges toward Greenland.',
      'Crosses Scotland & Ireland into the North Atlantic abyssal plain.',
      'Lands in Halifax (Nova Scotia) & New York across the Grand Banks!',
    ],
  },
];

function buildCableSpec(subRouteId: string): RaceTrackSpec {
  const def =
    CABLE_SUB_DEFS.find((d) => d.id === subRouteId) ?? CABLE_SUB_DEFS[0];
  const rawPts: Array<[number, number]> = [];
  const hubLabels: string[] = [];

  for (const cid of def.cableIds) {
    const c = findCable(cid);
    c.waypoints.forEach((pt, idx) => {
      if (rawPts.length > 0 && idx === 0) {
        // Connect cable branches smoothly
        rawPts.push(pt);
      } else {
        rawPts.push(pt);
      }
    });
    hubLabels.push(...c.hubs);
  }

  // Densify segments slightly so curves follow Earth cleanly
  const waypoints: Array<[number, number]> = [];
  for (let i = 0; i < rawPts.length - 1; i++) {
    const [lonA, latA] = rawPts[i];
    const [lonB, latB] = rawPts[i + 1];
    const sub = 6;
    for (let s = 0; s < sub; s++) {
      waypoints.push(interpolateLonLat(lonA, latA, lonB, latB, s / sub));
    }
  }
  if (rawPts.length > 0) waypoints.push(rawPts[rawPts.length - 1]);

  const hubs = hubLabels.slice(0, Math.max(2, def.facts.length));
  const checkpoints: RaceCheckpointDef[] = hubs.map((hubName, idx) => {
    const frac = idx === 0 ? 0.08 : idx / (hubs.length - 1);
    const ptIdx = Math.min(
      waypoints.length - 1,
      Math.round(frac * (waypoints.length - 1))
    );
    const [lon, lat] = waypoints[ptIdx] ?? [0, 0];
    return {
      id: `cable-cp-${idx}`,
      name: hubName,
      region: 'Subsea Landing Station',
      fact:
        def.facts[idx] ??
        `${hubName} routes terabits of light pulses across continents beneath the ocean.`,
      progress: idx === hubs.length - 1 ? 0.985 : frac,
      lon,
      lat,
    };
  });

  const primaryCable = findCable(def.cableIds[0]);
  const totalKm = computePolylineKm(waypoints);
  const cableDayRefSpeedKmh = Math.round(totalKm / 24);
  return {
    trackId: 'telecom-cables',
    trackName: 'Subsea Telecom Fiber Road',
    subRouteId: def.id,
    subRouteLabel: def.label,
    realRecordLabel: def.recordLabel,
    dayRefLabel: `24h Sweep · ${totalKm.toLocaleString('en-US')} km`,
    targetTimeSec: def.targetSec,
    refSpeedKmh: cableDayRefSpeedKmh,
    roadColor: primaryCable.color || '#22d3ee',
    accentColor: '#fbbf24',
    roadWidthUnits: 5.0,
    waypoints,
    checkpoints,
    totalKm,
    isClosedLoop: false,
    isCableHighway: true,
  };
}

const YACHT_FACTS: Record<string, string[]> = {
  'jules-verne': [
    'Starting off Ushant, Brittany — the official start/finish line of the Jules Verne Trophy!',
    'Riding NE Trade Winds past the Canary Islands toward the Equator.',
    'Crossing the Atlantic Equator — welcome to the Southern Hemisphere!',
    'Skirting the South Atlantic High pressure gyre.',
    'Passing Cape of Good Hope — Africa’s dramatic SW headland!',
    'Blasting through the Furious Fifties past the remote Kerguelen Islands.',
    'Rounding Cape Leeuwin — Australia’s SW corner into the Great Australian Bight!',
    'Sailing south of Tasmania — entering the immense South Pacific.',
    'Passing Point Nemo — farthest spot from any landmass on Earth (2,688 km to land)!',
    'Rounding Cape Horn — the legendary southern tip of South America!',
    'Climbing north along Brazil’s Atlantic shelf.',
    'Threading the Azores High back toward Europe.',
    'Finish at Ushant! IDEC Sport holds the real crewed record: 40d 23h!',
  ],
};

function buildYachtSpec(subRouteId: string): RaceTrackSpec {
  const route =
    WORLD_RECORD_YACHTS.find((y) => y.id === subRouteId) ?? WORLD_RECORD_YACHTS[0];

  const waypoints: Array<[number, number]> = [];
  for (let i = 0; i < route.ports.length - 1; i++) {
    const a = route.ports[i];
    const b = route.ports[i + 1];
    const sub = 10;
    for (let s = 0; s < sub; s++) {
      waypoints.push(interpolateLonLat(a.lon, a.lat, b.lon, b.lat, s / sub));
    }
  }
  const last = route.ports[route.ports.length - 1];
  waypoints.push([last.lon, last.lat]);

  const rawWaypointsCount = route.ports.length;
  const customFacts = YACHT_FACTS[route.id];
  const checkpoints: RaceCheckpointDef[] = route.ports
    .slice(1)
    .map((p, i) => {
      const idxInFull = i + 1;
      const frac = idxInFull / (rawWaypointsCount - 1);
      return {
        id: `yacht-cp-${p.code}-${i}`,
        name: p.name,
        region: p.country,
        fact:
          customFacts?.[idxInFull] ??
          `Ocean Current Gate ${p.name} (${p.country}) — ${route.yachtName} record pace ${route.avgKnots} kt.`,
        progress: i === rawWaypointsCount - 2 ? 0.985 : Math.max(0.06, frac),
        lon: p.lon,
        lat: p.lat,
      };
    });

  const totalKm = Math.round(computeYachtTotalKm(route));
  const yachtAvgKmh = Math.round(route.avgKnots * 1.852);
  return {
    trackId: 'yacht-current',
    trackName: 'Yacht Ocean Current Sprint',
    subRouteId: route.id,
    subRouteLabel: route.name,
    realRecordLabel: `WR: ${route.recordTime} · ${route.avgKnots} kt`,
    dayRefLabel: `${totalKm.toLocaleString('en-US')} km · WR Avg ${route.avgKnots} kt`,
    targetTimeSec: 60,
    refSpeedKmh: yachtAvgKmh,
    roadColor: '#2dd4bf',
    accentColor: '#bae6fd',
    roadWidthUnits: 6.4,
    waypoints,
    checkpoints,
    totalKm,
    isClosedLoop: route.id === 'jules-verne' || route.id === 'vendee-solo',
    isWaterCurrent: true,
  };
}

const ISS_SUB_DEFS: Array<{
  id: string;
  label: string;
  subtitle: string;
  lonOffset: number;
  stations: Array<{
    name: string;
    region: string;
    fact: string;
  }>;
}> = [
  {
    id: 'iss-eurasia-pacific',
    label: 'Orbit 1 · Europe → Himalayas → Pacific → Americas',
    subtitle: '51.64° Inclined Orbital Pass · 408 km Altitude',
    lonOffset: -10,
    stations: [
      {
        name: 'Mediterranean Pass',
        region: 'Europe / North Africa',
        fact: 'From 408 km up, Italy’s boot, Greece, and the Sahara desert appear in a single glance!',
      },
      {
        name: 'Himalayan Ridge Pass',
        region: 'Asia',
        fact: 'Climbing northeast over Central Asia & the Tibetan Plateau at 27,580 km/h!',
      },
      {
        name: 'Japan & Kuroshio Entry',
        region: 'East Asia / Pacific',
        fact: 'Entering the vast Pacific Ocean basin at peak 51.6° northern orbital apex.',
      },
      {
        name: 'Polynesia & Equator Crossing',
        region: 'Central Pacific',
        fact: 'Crossing the Equator southward — sunrise or sunset occurs every 45 minutes on ISS!',
      },
      {
        name: 'Southern Andes Approach',
        region: 'South America',
        fact: 'Skimming the South Pacific toward Chile & Argentina near the 51.6° southern apex.',
      },
      {
        name: 'Atlantic Sunrise Return',
        region: 'Atlantic Ocean',
        fact: 'Racing across the South Atlantic back toward Europe to complete the orbital sprint!',
      },
    ],
  },
  {
    id: 'iss-americas-africa',
    label: 'Orbit 2 · Americas → Africa → Australia',
    subtitle: '51.64° Shifted Pass · Australia & Southern Continents',
    lonOffset: -115,
    stations: [
      {
        name: 'Rocky Mountains Entry',
        region: 'North America',
        fact: 'Soaring southeast across North America’s Great Plains & Gulf Coast.',
      },
      {
        name: 'Amazon & Equatorial Crossing',
        region: 'South America',
        fact: 'Dropping across Central America toward the Amazon Basin & Atlantic.',
      },
      {
        name: 'Cape & Southern Ocean Arc',
        region: 'South of Africa',
        fact: 'Reaching 51.6°S in the Roaring Forties south of Africa.',
      },
      {
        name: 'Australian Outback Pass',
        region: 'Oceania / Australia',
        fact: 'Red desert sands of Australia glow vividly from low Earth orbit!',
      },
      {
        name: 'North Pacific Horizon',
        region: 'North Pacific',
        fact: 'Skimming past Japan & the Aleutian arc toward Alaska & Canada.',
      },
    ],
  },
];

function buildIssSpec(subRouteId: string): RaceTrackSpec {
  const def = ISS_SUB_DEFS.find((d) => d.id === subRouteId) ?? ISS_SUB_DEFS[0];
  const steps = 96;
  const waypoints: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * Math.PI * 2;
    const lat = 51.64 * Math.sin(theta);
    const lon = wrapLon(def.lonOffset + (i / steps) * 360);
    waypoints.push([lon, lat]);
  }

  const checkpoints: RaceCheckpointDef[] = def.stations.map((st, idx) => {
    const frac =
      idx === def.stations.length - 1
        ? 0.985
        : Math.max(0.08, (idx + 0.5) / def.stations.length);
    const wIdx = Math.min(
      waypoints.length - 1,
      Math.round(frac * (waypoints.length - 1))
    );
    const [lon, lat] = waypoints[wIdx];
    return {
      id: `iss-cp-${idx}`,
      name: st.name,
      region: st.region,
      fact: st.fact,
      progress: frac,
      lon,
      lat,
    };
  });

  const issSpeedKmh = 27580;
  const issOrbitKm = 40075;
  const lapsPerDay = ((issSpeedKmh * 24) / issOrbitKm).toFixed(1);
  return {
    trackId: 'iss-orbit',
    trackName: 'ISS 51.6° Orbital Sprint',
    subRouteId: def.id,
    subRouteLabel: def.label,
    realRecordLabel: `${issSpeedKmh.toLocaleString('en-US')} km/h · ~${lapsPerDay}×/24h`,
    dayRefLabel: `1 Day (24h) = ~${lapsPerDay}× Orbit · 27,580 km/h`,
    targetTimeSec: 60,
    refSpeedKmh: issSpeedKmh,
    roadColor: '#38bdf8',
    accentColor: '#e0f2fe',
    roadWidthUnits: 4.5,
    waypoints,
    checkpoints,
    totalKm: issOrbitKm,
    isClosedLoop: true,
    isOrbital: true,
  };
}

const SEVEN_DEEPEST_TRENCHES: Array<{
  id: string;
  name: string;
  region: string;
  depthM: number;
  lon: number;
  lat: number;
  fact: string;
}> = [
  {
    id: 'kuril-kamchatka',
    name: '1 · Kuril–Kamchatka Trench',
    region: 'NW Pacific (-10,542 m)',
    depthM: -10542,
    lon: 152.0,
    lat: 45.0,
    fact: 'Subduction megatrench along Kamchatka & the Kuril Islands plunging 10,542 m below the Pacific!',
  },
  {
    id: 'japan-trench',
    name: '2 · Japan Trench',
    region: 'East of Honshu (-8,412 m)',
    depthM: -8412,
    lon: 142.8,
    lat: 36.0,
    fact: 'Where the Pacific Plate dives beneath Honshu — #7 deepest ocean trench at 8,412 m.',
  },
  {
    id: 'izu-ogasawara',
    name: '3 · Izu–Ogasawara Trench',
    region: 'Bonin Arc (-9,780 m)',
    depthM: -9780,
    lon: 142.8,
    lat: 29.5,
    fact: 'Stretching south of Tokyo Bay down to 9,780 m depth connecting toward the Mariana arc.',
  },
  {
    id: 'challenger-deep',
    name: '4 · Challenger Deep (Mariana)',
    region: 'Deepest Spot on Earth (-10,935 m)',
    depthM: -10935,
    lon: 142.2,
    lat: 11.37,
    fact: 'Earth’s deepest known abyss! Pressure reaches ~1,086 bar — over 1,000× sea-level atmosphere.',
  },
  {
    id: 'emden-deep',
    name: '5 · Emden Deep (Philippine)',
    region: 'Philippine Sea (-10,540 m)',
    depthM: -10540,
    lon: 126.6,
    lat: 10.4,
    fact: 'Explored in 1927 & 2021, this hadal canyon plunges 10,540 m just east of Mindanao.',
  },
  {
    id: 'horizon-deep',
    name: '6 · Horizon Deep (Tonga Trench)',
    region: 'SW Pacific (-10,882 m)',
    depthM: -10882,
    lon: -174.72,
    lat: -23.26,
    fact: 'Deepest point in the Southern Hemisphere (10,882 m) & fastest-subducting trench on Earth!',
  },
  {
    id: 'kermadec-trench',
    name: '7 · Kermadec Trench',
    region: 'North of New Zealand (-10,047 m)',
    depthM: -10047,
    lon: -177.3,
    lat: -31.9,
    fact: 'Over 1,000 km long running from Tonga down toward New Zealand — completing the 7-Trench Grand Slam!',
  },
];

function buildTrenchesSpec(subRouteId: string): RaceTrackSpec {
  const closedLoop = subRouteId !== 'hadal-sprint';
  const baseNodes: Array<[number, number]> = SEVEN_DEEPEST_TRENCHES.map((t) => [
    t.lon,
    t.lat,
  ]);
  // Insert smooth mid-Pacific abyssal waypoints so loop avoids cutting across land when returning from Kermadec to Kuril
  const rawPts: Array<[number, number]> = closedLoop
    ? [
        baseNodes[0],
        baseNodes[1],
        baseNodes[2],
        baseNodes[3],
        baseNodes[4],
        [148.0, -3.5], // Bismarck / Solomon sea passage
        [168.0, -14.5], // Coral / Fiji basin
        baseNodes[5],
        baseNodes[6],
        [-162.0, -16.0], // Central South Pacific abyss
        [-158.0, 14.0], // Hawaii abyssal plain
        [-175.0, 42.0], // Emperor Seamount passage
        baseNodes[0],
      ]
    : [
        baseNodes[0],
        baseNodes[1],
        baseNodes[2],
        baseNodes[3],
        baseNodes[4],
        [148.0, -3.5],
        [168.0, -14.5],
        baseNodes[5],
        baseNodes[6],
      ];

  const waypoints: Array<[number, number]> = [];
  for (let i = 0; i < rawPts.length - 1; i++) {
    const [lonA, latA] = rawPts[i];
    const [lonB, latB] = rawPts[i + 1];
    const sub = 8;
    for (let s = 0; s < sub; s++) {
      waypoints.push(interpolateLonLat(lonA, latA, lonB, latB, s / sub));
    }
  }
  waypoints.push(rawPts[rawPts.length - 1]);

  // Match each of the 7 deepest trenches to its exact progress fraction along the dense polyline
  const cumKm: number[] = [0];
  let totalKmAccum = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    totalKmAccum += Math.max(
      1,
      haversineKm(waypoints[i][1], waypoints[i][0], waypoints[i + 1][1], waypoints[i + 1][0])
    );
    cumKm.push(totalKmAccum);
  }

  const checkpoints: RaceCheckpointDef[] = SEVEN_DEEPEST_TRENCHES.map((tr, idx) => {
    let bestIdx = 0;
    let bestDist = Infinity;
    // Limit search window smoothly in waypoint order
    const startScan = idx === 0 ? 0 : 0;
    const endScan =
      closedLoop && idx === 0
        ? Math.floor(waypoints.length * 0.2)
        : closedLoop
          ? Math.floor(waypoints.length * 0.85)
          : waypoints.length - 1;
    for (let j = startScan; j <= endScan; j++) {
      const d = haversineKm(tr.lat, tr.lon, waypoints[j][1], waypoints[j][0]);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = j;
      }
    }
    const rawProg = (cumKm[bestIdx] || 0) / Math.max(1, totalKmAccum);
    const prog =
      idx === 0
        ? 0.04
        : !closedLoop && idx === SEVEN_DEEPEST_TRENCHES.length - 1
          ? 0.985
          : Math.max(0.06, Math.min(0.92, rawProg));

    return {
      id: tr.id,
      name: tr.name,
      region: tr.region,
      fact: tr.fact,
      progress: prog,
      lon: tr.lon,
      lat: tr.lat,
    };
  }).sort((a, b) => a.progress - b.progress);

  if (closedLoop) {
    checkpoints.push({
      id: 'trench-loop-finish',
      name: 'Kuril Abyss Finish',
      region: 'All 7 Deepest Trenches Discovered',
      fact: 'Complete! You piloted a submarine across every major hadal trench from -8,412 m to Challenger Deep (-10,935 m)!',
      progress: 0.985,
      lon: SEVEN_DEEPEST_TRENCHES[0].lon,
      lat: SEVEN_DEEPEST_TRENCHES[0].lat,
    });
  }

  const totalKm = computePolylineKm(waypoints);
  const subRefSpeedKmh = Math.round(totalKm / 24);
  return {
    trackId: 'subsea-trenches',
    trackName: closedLoop
      ? 'Submarine 7-Trench Seabed Circuit'
      : 'Submarine 7-Trench Direct Express',
    subRouteId: closedLoop ? 'pacific-7-trenches' : 'hadal-sprint',
    subRouteLabel: closedLoop
      ? 'Pacific 7-Trench Closed Loop'
      : 'Kuril → Mariana → Tonga → Kermadec',
    realRecordLabel: 'Max Depth -10,935 m · 60s Game',
    dayRefLabel: `24h Abyss Tour · ${subRefSpeedKmh.toLocaleString('en-US')} km/h`,
    targetTimeSec: closedLoop ? 60 : 54,
    refSpeedKmh: subRefSpeedKmh,
    roadColor: '#a855f7',
    accentColor: '#38bdf8',
    roadWidthUnits: 6.2,
    waypoints,
    checkpoints,
    totalKm,
    isClosedLoop: closedLoop,
    isUnderside: true,
  };
}

const TROPICS_BUS_STATIONS: Record<
  string,
  Array<{ lon: number; lat: number; name: string; region: string; fact: string }>
> = {
  'equator-tour': [
    {
      lon: -78.5,
      lat: 0.0,
      name: 'Quito · Mitad del Mundo',
      region: 'Andes Equator Monument (0.0°)',
      fact: 'Hop on board! Even on the Equator at 2,850 m altitude, Andean snowpeaks Cayambe & Chimborazo gleam nearby!',
    },
    {
      lon: -90.5,
      lat: 0.0,
      name: 'Galápagos Marine Sanctuary',
      region: 'Equatorial Pacific Islands',
      fact: 'Only place on Earth where wild penguins swim across the 0° Equator thanks to the chilly Humboldt Current!',
    },
    {
      lon: -172.0,
      lat: 0.2,
      name: 'Gilbert & Phoenix Reefs (Kiribati)',
      region: 'Central Pacific Date Line',
      fact: 'Look sharp on the upper deck: Kiribati spans all 4 Earth hemispheres right across the Equator!',
    },
    {
      lon: 118.0,
      lat: 0.0,
      name: 'Pontianak & Borneo Rainforests',
      region: 'Kalimantan · Indonesian Archipelago',
      fact: 'Tour guide trivia: Pontianak’s Equator Monument stands where shadows vanish at equinox high noon!',
    },
    {
      lon: 103.8,
      lat: 0.9,
      name: 'Singapore & Sumatra Strait',
      region: 'Maritime SE Asia Hub',
      fact: 'Bus snacks ahead! Hundreds of ships & subsea cables squeeze through the Malacca & Karimata straits.',
    },
    {
      lon: 73.5,
      lat: 0.5,
      name: 'Maldives Atoll Express',
      region: 'Equatorial Indian Ocean',
      fact: 'Waves lap just below our bumper — average elevation here is ~1.5 meters above flat sea level!',
    },
    {
      lon: 37.3,
      lat: 0.0,
      name: 'Mount Kenya Snowline',
      region: 'East African Rift Valley',
      fact: 'Glaciers sitting right ON the Equator! Peak altitude hits 5,199 m above the East African savannah.',
    },
    {
      lon: 9.4,
      lat: 0.2,
      name: 'Libreville & Congo Basin Rim',
      region: 'Gulf of Guinea Coast',
      fact: 'Next to the world’s second-largest rainforest; São Tomé volcanic domes glimmer offshore!',
    },
    {
      lon: -49.2,
      lat: 0.0,
      name: 'Macapá · Amazon River Mouth',
      region: 'Marco Zero (Brazil)',
      fact: 'Brazil’s Zerão stadium sits split right on 0.00° — one goal in the North Hemisphere, one in the South!',
    },
    {
      lon: -78.5,
      lat: 0.0,
      name: 'Quito Equator Finish',
      region: 'Full 40,075 km Zero-Latitude Loop!',
      fact: 'Hold your sunhats! You toured the entire 40,075 km Equator in 1 minute on an open-deck bus!',
    },
  ],
  'cancer-tour': [
    {
      lon: -109.9,
      lat: 23.44,
      name: 'Cabo San Lucas · Baja Tip',
      region: 'Tropic of Cancer (23.44°N)',
      fact: 'All aboard the Tropic of Cancer Express! Where the Sea of Cortez meets the open Pacific.',
    },
    {
      lon: -82.4,
      lat: 23.1,
      name: 'Havana & Florida Straits',
      region: 'Caribbean Sea (23.4°N)',
      fact: 'Warm Gulf Stream water sweeps past Cuba and the Bahamas toward the North Atlantic.',
    },
    {
      lon: -14.0,
      lat: 23.44,
      name: 'Western Sahara Erg Dunes',
      region: 'Atlantic Sahara Coast',
      fact: 'Passengers on the left: the vast Sahara Desert meets golden Atlantic coastal cliffs!',
    },
    {
      lon: 35.5,
      lat: 23.44,
      name: 'Red Sea & Aswan Sun Line',
      region: 'Nile Valley Crossing',
      fact: '2,250 years ago, Eratosthenes saw the June solstice Sun shine straight down a Syene well right near 23.4°N!',
    },
    {
      lon: 58.6,
      lat: 23.5,
      name: 'Muscat & Hajar Peaks',
      region: 'Oman · Arabian Sea',
      fact: 'Where desert ophiolite mountains plunge straight into emerald Gulf of Oman waters.',
    },
    {
      lon: 72.6,
      lat: 23.44,
      name: 'Modhera Sun Line (Gujarat)',
      region: 'Western India · 23.44°N',
      fact: 'Tropic milestones across India mark the exact northernmost latitude where the overhead Sun shines on June 21.',
    },
    {
      lon: 90.4,
      lat: 23.7,
      name: 'Dhaka & Sundarbans Delta',
      region: 'Ganges–Brahmaputra Delta',
      fact: 'Look down from the open deck: the largest river delta & mangrove forest on Earth!',
    },
    {
      lon: 121.4,
      lat: 23.48,
      name: 'Chiayi · Taiwan Tropic Tower',
      region: 'East Asian Pacific Rim',
      fact: 'Taiwan built its iconic Tropic of Cancer Sundial Monument right along this coastal climb!',
    },
    {
      lon: -158.0,
      lat: 22.8,
      name: 'Hawaiian Volcanic Chain',
      region: 'Central Pacific Crossing',
      fact: 'Honolulu & Kauai glow across the central Pacific — keep cameras ready on the top deck!',
    },
    {
      lon: -109.9,
      lat: 23.44,
      name: 'Baja Tropic Loop Finish',
      region: 'Tropic of Cancer Complete',
      fact: 'June Solstice Sun highway conquered! 36,788 km around 23.44°N on an open-deck bus!',
    },
  ],
  'capricorn-tour': [
    {
      lon: -70.4,
      lat: -23.44,
      name: 'Antofagasta · La Portada Arch',
      region: 'Tropic of Capricorn (23.44°S)',
      fact: 'Welcome to the Atacama coast! Towering Andes peaks sit directly beside the deep Atacama trench.',
    },
    {
      lon: -46.6,
      lat: -23.55,
      name: 'São Paulo & Atlantic Escarpment',
      region: 'Southern Brazil (23.4°S)',
      fact: 'South America’s largest megacity sits almost squarely on the Tropic of Capricorn!',
    },
    {
      lon: 14.5,
      lat: -23.44,
      name: 'Namib Sand Sea & Walvis Bay',
      region: 'Namibia Atlantic Coast',
      fact: 'Towering apricot sand dunes spill straight into icy Benguela waves along the Skeleton Coast.',
    },
    {
      lon: 35.4,
      lat: -23.8,
      name: 'Limpopo & Inhambane Coast',
      region: 'Mozambique Channel',
      fact: 'Warm Indian Ocean currents flow south between Mozambique and Madagascar.',
    },
    {
      lon: 43.7,
      lat: -23.35,
      name: 'Toliara Coral Reefs',
      region: 'SW Madagascar',
      fact: 'Home to spiny baobab forests and one of the Indian Ocean’s longest barrier reefs.',
    },
    {
      lon: 133.8,
      lat: -23.7,
      name: 'Alice Springs & Uluru Desert',
      region: 'Red Centre of Australia',
      fact: 'No seatbelts needed for views of the rusty MacDonnell Ranges & Outback monoliths!',
    },
    {
      lon: 150.5,
      lat: -23.38,
      name: 'Rockhampton · Beef & Reef Spire',
      region: 'Queensland · Southern Barrier Reef',
      fact: 'Known as Australia’s Tropic of Capricorn capital overlooking Keppel Bay & the Coral Sea!',
    },
    {
      lon: -175.2,
      lat: -21.2,
      name: 'Tonga & Kermadec Horizon',
      region: 'Polynesian South Pacific',
      fact: 'Passing right over the 10 km-deep Tonga abyss before steaming east back toward Chile!',
    },
    {
      lon: -70.4,
      lat: -23.44,
      name: 'Atacama Capricorn Finish',
      region: 'Tropic of Capricorn Complete',
      fact: 'December Solstice Belt toured! You rode 36,788 km around 23.44°S across Chile, Namibia, Madagascar & Australia!',
    },
  ],
  'triple-belt-grand': [
    {
      lon: -78.5,
      lat: 0.0,
      name: 'Quito · Equator Launchpad',
      region: '0° Equator Departure',
      fact: 'All-in-one Tour! We weave from Equator (0°) → Tropic of Cancer (23.4°N) → Equator → Capricorn (23.4°S)!',
    },
    {
      lon: -82.4,
      lat: 23.2,
      name: 'Havana · Tropic of Cancer Gate',
      region: '23.44°N North Turn',
      fact: 'Swinging up to 23.4°N over Cuba before gliding across the warm Atlantic.',
    },
    {
      lon: 32.9,
      lat: 23.5,
      name: 'Aswan · Sahara Sun Line',
      region: '23.44°N Egypt / Red Sea',
      fact: 'Cruising past the Nile, Sahara dunes, and Red Sea coral reefs at sightseeing altitude!',
    },
    {
      lon: 103.8,
      lat: 0.8,
      name: 'Singapore · Equator Re-Crossing',
      region: '0° SE Asia Crossroads',
      fact: 'Diving south through India & Sri Lanka back down onto the 0° Equator over Singapore & Borneo!',
    },
    {
      lon: 133.9,
      lat: -23.5,
      name: 'Australia Red Centre (Capricorn)',
      region: '23.44°S Outback Turn',
      fact: 'Heading across Indonesia’s islands straight onto the sunlit Tropic of Capricorn in central Australia!',
    },
    {
      lon: 43.7,
      lat: -23.35,
      name: 'Madagascar & Mozambique Loop',
      region: '23.44°S Indian Ocean',
      fact: 'Cruising west across the Indian Ocean past Madagascar and southern Africa’s Namib dunes!',
    },
    {
      lon: -46.6,
      lat: -23.4,
      name: 'São Paulo · Atlantic Return',
      region: '23.44°S South America',
      fact: 'Landing in Brazil on Capricorn before climbing past the Amazon back to Quito!',
    },
    {
      lon: -78.5,
      lat: 0.0,
      name: 'Quito · Triple-Belt Grand Finish',
      region: 'Equator + Both Tropics Complete',
      fact: 'Tour Bus Legend! You visited 0° Equator AND both Tropics (23.44°N & 23.44°S) in one joyful lap!',
    },
  ],
};

function buildTropicsBusSpec(subRouteId: string): RaceTrackSpec {
  const isGrand = subRouteId === 'triple-belt-grand';
  const isCancer = subRouteId === 'cancer-tour';
  const isCapricorn = subRouteId === 'capricorn-tour';
  const resolvedId = isGrand
    ? 'triple-belt-grand'
    : isCancer
      ? 'cancer-tour'
      : isCapricorn
        ? 'capricorn-tour'
        : 'equator-tour';

  const stations = TROPICS_BUS_STATIONS[resolvedId];
  const waypoints: Array<[number, number]> = [];
  const stepCount = 120;

  if (isGrand) {
    // Smooth figure-8 / tropical wave connecting Quito (0) -> Havana (23.4N) -> Aswan (23.4N) -> Singapore (0) -> Australia (-23.4S) -> Namibia (-23.4S) -> Brazil (-23.4S) -> Quito (0)
    for (let i = 0; i < stations.length - 1; i++) {
      const a = stations[i];
      const b = stations[i + 1];
      const dist = haversineKm(a.lat, a.lon, b.lat, b.lon);
      const sub = Math.max(8, Math.min(20, Math.round(dist / 350)));
      for (let s = 0; s < sub; s++) {
        waypoints.push(interpolateLonLat(a.lon, a.lat, b.lon, b.lat, s / sub));
      }
    }
    const last = stations[stations.length - 1];
    waypoints.push([last.lon, last.lat]);
  } else {
    const baseLat = isCancer ? 23.44 : isCapricorn ? -23.44 : 0.0;
    const startLon = isCancer ? -109.9 : isCapricorn ? -70.4 : -78.5;
    // Direction: Cancer & Capricorn go Eastward across continents smoothly; Equator goes West->East (or circular) hitting waypoints cleanly
    for (let i = 0; i <= stepCount; i++) {
      const t = i / stepCount;
      const lon = wrapLon(startLon + t * 360);
      // Slight gentle scenic meander (+/- 0.35 deg) so tourist buses trace coastlines without jumping
      const wave = Math.sin(t * Math.PI * 6) * 0.25;
      waypoints.push([lon, baseLat + wave]);
    }
  }

  const totalKm = computePolylineKm(waypoints);
  const cumKm: number[] = [0];
  let accKm = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    accKm += Math.max(
      1,
      haversineKm(waypoints[i][1], waypoints[i][0], waypoints[i + 1][1], waypoints[i + 1][0])
    );
    cumKm.push(accKm);
  }

  const checkpoints: RaceCheckpointDef[] = stations
    .slice(1)
    .map((st, idx) => {
      let prog = (idx + 1) / (stations.length - 1);
      if (isGrand) {
        let bestIdx = 0;
        let bestDist = Infinity;
        const limit =
          idx === stations.length - 2
            ? waypoints.length - 1
            : Math.floor(waypoints.length * 0.92);
        const startScan = idx === 0 ? 1 : Math.floor((idx / stations.length) * waypoints.length * 0.7);
        for (let j = startScan; j <= limit; j++) {
          const d = haversineKm(st.lat, st.lon, waypoints[j][1], waypoints[j][0]);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = j;
          }
        }
        prog =
          idx === stations.length - 2
            ? 0.985
            : Math.max(0.06, Math.min(0.93, (cumKm[bestIdx] || 0) / Math.max(1, accKm)));
      } else {
        prog =
          idx === stations.length - 2
            ? 0.985
            : Math.max(0.07, Math.min(0.93, (idx + 1) / (stations.length - 1)));
      }
      return {
        id: `${resolvedId}-cp-${idx}`,
        name: st.name,
        region: st.region,
        fact: st.fact,
        progress: prog,
        lon: st.lon,
        lat: st.lat,
      };
    })
    .sort((a, b) => a.progress - b.progress);

  const dayRefSpeedKmh = Math.round(totalKm / 24);
  const titleMap: Record<string, string> = {
    'equator-tour': 'Equator (0°) Open-Deck Bus Tour',
    'cancer-tour': 'Tropic of Cancer (23.4°N) Bus Tour',
    'capricorn-tour': 'Tropic of Capricorn (23.4°S) Bus Tour',
    'triple-belt-grand': 'Equator + Both Tropics Bus Tour',
  };
  const labelMap: Record<string, string> = {
    'equator-tour': 'Equator 0° Sightseer',
    'cancer-tour': 'Tropic of Cancer +23.4°',
    'capricorn-tour': 'Tropic of Capricorn −23.4°',
    'triple-belt-grand': '0° + 23.4°N + 23.4°S Grand Loop',
  };

  return {
    trackId: 'tropics-bus',
    trackName: titleMap[resolvedId],
    subRouteId: resolvedId,
    subRouteLabel: labelMap[resolvedId],
    realRecordLabel: `24h Solar Belt · ${dayRefSpeedKmh.toLocaleString('en-US')} km/h`,
    dayRefLabel: `${totalKm.toLocaleString('en-US')} km Tour · 1 Day = ${dayRefSpeedKmh.toLocaleString('en-US')} km/h`,
    targetTimeSec: 60,
    refSpeedKmh: dayRefSpeedKmh,
    roadColor: '#fb7185',
    accentColor: '#fde047',
    roadWidthUnits: 6.0,
    waypoints,
    checkpoints,
    totalKm,
    isClosedLoop: true,
    isBusTour: true,
  };
}

const HISTORY_WONDERS_STATIONS: ContinentStationDef[] = [
  {
    lon: 44.42,
    lat: 32.54,
    name: '1. Hanging Gardens of Babylon',
    region: 'Mesopotamia · Euphrates Valley, Iraq',
    fact: 'Ancient terraced wonder rising above the Euphrates floodplains, irrigated by stepped water-lifting channels.',
    depthMode: 'ground',
  },
  {
    lon: 38.92,
    lat: 37.22,
    name: '2. Göbekli Tepe Megaliths',
    region: 'Upper Mesopotamia · Southeastern Anatolia',
    fact: 'Built ~9600 BCE — 6,000 years older than Stonehenge — with carved T-shaped limestone pillars of early hunter-gatherers.',
    depthMode: 'ground',
  },
  {
    lon: 35.44,
    lat: 30.33,
    name: '3. Petra Rose-Red Canyon',
    region: 'Arabian Desert Rim · Jordan',
    fact: 'Nabataean caravan capital carved directly into sandstone cliffs with ingenious flash-flood dams & cisterns.',
    depthMode: 'ground',
  },
  {
    lon: 31.13,
    lat: 29.98,
    name: '4. Great Pyramids of Giza & Sphinx',
    region: 'Nile Delta · Egypt',
    fact: 'Khufu’s Great Pyramid stood as the tallest human structure on Earth for over 3,800 years, aligned closely with true North.',
    depthMode: 'ground',
  },
  {
    lon: 32.65,
    lat: 25.72,
    name: '5. Luxor · Karnak & Valley of Kings',
    region: 'Upper Nile · Egypt',
    fact: 'Monumental hypostyle halls & solar axis temples aligned with the winter solstice sunrise.',
    depthMode: 'ground',
  },
  {
    lon: 39.04,
    lat: 12.03,
    name: '6. Rock-Hewn Churches of Lalibela',
    region: 'Ethiopian Highlands · 2,500 m',
    fact: 'Eleven monolithic churches chiseled downward from single blocks of volcanic basalt in the 12th–13th centuries.',
    depthMode: 'ground',
  },
  {
    lon: 18.0,
    lat: 12.8,
    name: 'Sahara & Lake Chad Ancient Corridor',
    region: 'Central Sahel',
    fact: 'Rock art across the central Sahara preserves rivers, hippos & savannahs from the Green Sahara humid period.',
    depthMode: 'ground',
  },
  {
    lon: -4.55,
    lat: 13.9,
    name: '7. Great Mosque of Djenné & Timbuktu',
    region: 'Niger River Inland Delta · West Africa',
    fact: 'World’s largest mud-brick monument & historic trans-Saharan scholarship crossroads.',
    depthMode: 'ground',
  },
  {
    lon: -17.45,
    lat: 14.69,
    name: 'Dakar Shelf Descent → Atlantic Seabed',
    region: 'West African Continental Margin',
    fact: 'Tour bus seals cabins & descends off the West African shelf onto the abyssal plain just 10 meters above the seabed!',
    depthMode: 'ground',
  },
  {
    lon: -25.2,
    lat: 15.1,
    name: 'Cape Verde Abyssal Plain (10 m AGL)',
    region: 'Eastern Atlantic Seabed · ~4,800 m depth',
    fact: 'Rolling along the ocean floor just 10 m above basaltic abyssal sediment beneath Atlantic volcanic seamounts.',
    depthMode: 'seabed',
  },
  {
    lon: -45.0,
    lat: 16.5,
    name: 'Mid-Atlantic Ridge Tectonic Rift',
    region: 'Atlantic Spreading Zone · 10 m above seabed',
    fact: 'Crossing Earth’s longest mountain range underwater where North America & Africa slowly spread apart.',
    depthMode: 'seabed',
  },
  {
    lon: -61.8,
    lat: 16.0,
    name: 'Lesser Antilles Trench Margin',
    region: 'West Atlantic Subduction Floor · 10 m AGL',
    fact: 'Cruising 10 m above the deep Puerto Rico–Antilles seafloor relief before climbing into the Caribbean basin.',
    depthMode: 'seabed',
  },
  {
    lon: -78.5,
    lat: 19.2,
    name: 'Cayman Trough Seabed Highway',
    region: 'Western Caribbean Abyss · 10 m above floor',
    fact: 'Passing the deepest trench of the Caribbean Sea right before ascending onto the limestone shelf of Yucatán.',
    depthMode: 'seabed',
  },
  {
    lon: -86.9,
    lat: 20.6,
    name: 'Yucatán Coastal Ascent',
    region: 'Riviera Maya Shelf · Mexico',
    fact: 'Emerging back onto dry limestone terrain toward the Mayan astronomy observatories!',
    depthMode: 'ground',
  },
  {
    lon: -88.57,
    lat: 20.68,
    name: '8. Chichén Itzá (El Castillo)',
    region: 'Yucatán · Mexico',
    fact: 'At the March & September equinoxes, sunlight casts an undulating serpent shadow down the pyramid balustrade.',
    depthMode: 'ground',
  },
  {
    lon: -98.84,
    lat: 19.69,
    name: '9. Teotihuacán · Sun & Moon Pyramids',
    region: 'Basin of Mexico · 2,300 m',
    fact: 'Ancient metropolis along the Avenue of the Dead whose Pyramids of the Sun and Moon mirror surrounding mountain peaks.',
    depthMode: 'ground',
  },
  {
    lon: -89.5,
    lat: 6.0,
    name: 'Eastern Pacific Rim Flight Line',
    region: 'Galápagos & Panama Basin Coastline',
    fact: 'Skimming south along the Americas toward the coastal deserts and high Andes of Peru.',
    depthMode: 'ground',
  },
  {
    lon: -75.13,
    lat: -14.74,
    name: 'Nazca Desert Geoglyphs',
    region: 'Southern Coastal Peru',
    fact: 'Colossal hummingbirds, spiders & geometric lines etched into iron-oxide desert pavement ~500 BCE–500 CE.',
    depthMode: 'ground',
  },
  {
    lon: -72.55,
    lat: -13.16,
    name: '10. Machu Picchu Citadel Finish',
    region: 'Andes · Cusco Region, Peru (2,430 m)',
    fact: 'Inca mountain citadel with Intihuatana solar stone, earthquake-proof dry stone walls & dramatic cloud-forest cliffs!',
    depthMode: 'ground',
  },
];

function buildHistoryWondersSpec(subRouteId: string): RaceTrackSpec {
  const isExpress = subRouteId === '10-wonders-90s';
  const targetSec = isExpress ? 90 : 180;
  const waypoints: Array<[number, number]> = [];
  const waypointSeabedBlend: number[] = [];

  for (let i = 0; i < HISTORY_WONDERS_STATIONS.length - 1; i++) {
    const a = HISTORY_WONDERS_STATIONS[i];
    const b = HISTORY_WONDERS_STATIONS[i + 1];
    const segKm = haversineKm(a.lat, a.lon, b.lat, b.lon);
    const steps = Math.max(8, Math.round(segKm / 180));
    const aSea = a.depthMode === 'seabed' ? 1 : 0;
    const bSea = b.depthMode === 'seabed' ? 1 : 0;
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const [lon, lat] = interpolateLonLat(a.lon, a.lat, b.lon, b.lat, t);
      waypoints.push([lon, lat]);
      const smoothT = t * t * (3 - 2 * t);
      waypointSeabedBlend.push(aSea + (bSea - aSea) * smoothT);
    }
  }
  const lastSt = HISTORY_WONDERS_STATIONS[HISTORY_WONDERS_STATIONS.length - 1];
  waypoints.push([lastSt.lon, lastSt.lat]);
  waypointSeabedBlend.push(lastSt.depthMode === 'seabed' ? 1 : 0);

  const cumKm: number[] = [0];
  let totalKmFloat = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    totalKmFloat += Math.max(
      1,
      haversineKm(waypoints[i][1], waypoints[i][0], waypoints[i + 1][1], waypoints[i + 1][0])
    );
    cumKm.push(totalKmFloat);
  }
  const totalKm = Math.max(1000, Math.round(totalKmFloat));

  const checkpoints: RaceCheckpointDef[] = HISTORY_WONDERS_STATIONS.map((st, idx) => {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let j = 0; j < waypoints.length; j++) {
      const d = haversineKm(st.lat, st.lon, waypoints[j][1], waypoints[j][0]);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = j;
      }
    }
    const rawProg = cumKm[bestIdx] / Math.max(1, totalKmFloat);
    return {
      id: `wonder-${idx + 1}`,
      name: st.name,
      region: st.region,
      fact: st.fact,
      progress:
        idx === 0
          ? 0.02
          : idx === HISTORY_WONDERS_STATIONS.length - 1
            ? 0.992
            : Math.min(0.985, Math.max(0.03, rawProg)),
      lat: st.lat,
      lon: st.lon,
    };
  });

  const oneDaySpeedKmh = Math.round(totalKm / 24);
  return {
    trackId: 'history-wonders',
    trackName: isExpress
      ? '10 Wonders History Bus Express (90s)'
      : '10 Wonders World History Bus Tour (3 Min)',
    subRouteId,
    subRouteLabel: isExpress
      ? 'Express Heritage Run (90s)'
      : 'Full 10 Wonders + 10m Atlantic Seabed (3 Min)',
    realRecordLabel: `${totalKm.toLocaleString('en-US')} km Heritage Arc · +10 m Seabed Floor`,
    dayRefLabel: `${targetSec}s Tour · 10 m Above Atlantic Seabed`,
    targetTimeSec: targetSec,
    refSpeedKmh: oneDaySpeedKmh,
    roadColor: '#f59e0b',
    accentColor: '#22d3ee',
    roadWidthUnits: 6.2,
    waypoints,
    checkpoints,
    totalKm,
    isClosedLoop: false,
    isBusTour: true,
    hasSeabedRelief: true,
    seabedOffsetM: 10,
    allowMountainGround: true,
    waypointSeabedBlend,
  };
}

interface PyramidRouteStation {
  lon: number;
  lat: number;
  name: string;
  region: string;
  fact: string;
  depthMode: 'ground' | 'seabed';
}

const PYRAMID_GLOBAL_STATIONS: PyramidRouteStation[] = [
  {
    lon: 123.01,
    lat: 24.43,
    name: '1. Yonaguni Underwater Pyramid (Japan)',
    region: 'Ryukyu Seabed · −25 m Depth',
    fact: 'Start on the ocean floor! A 27 m terraced rectilinear underwater monolith submerged off Yonaguni Island since the Ice Age.',
    depthMode: 'seabed',
  },
  {
    lon: 120.5,
    lat: 33.8,
    name: 'Yellow Sea Coastal Shelf Ascent',
    region: 'East China Shelf → Hebei Coast',
    fact: 'Climbing out of the East China Sea toward northern China’s mountain ridges & ancient fortifications.',
    depthMode: 'ground',
  },
  {
    lon: 116.57,
    lat: 40.43,
    name: '2. Over the Great Wall of China',
    region: 'Badaling / Yan Mountains · China',
    fact: 'Soaring across the Great Wall of China (~21,196 km total frontier ramparts) connecting toward Qin Shi Huang’s pyramids!',
    depthMode: 'ground',
  },
  {
    lon: 109.25,
    lat: 34.38,
    name: '3. Xi’an Great White & Qin Pyramids',
    region: 'Shaanxi Wei River Plain · China',
    fact: '38+ monumental earthen pyramids rise across Shaanxi—including Emperor Qin Shi Huang’s 76 m (orig. 115 m) mausoleum built over 38 years.',
    depthMode: 'ground',
  },
  {
    lon: 102.89,
    lat: 24.52,
    name: 'Lake Fuxian Underwater Pyramid',
    region: 'Yunnan Deep Rift Lake · China',
    fact: 'Below Lake Fuxian sit 8 sunken stone structures, including a 19 m 5-tier stepped underwater pyramid mapped by sonar.',
    depthMode: 'ground',
  },
  {
    lon: 46.1,
    lat: 30.96,
    name: '4. Great Ziggurat of Ur',
    region: 'Mesopotamia · Southern Iraq',
    fact: 'Built c. 2100 BCE by King Ur-Nammu across ~20 years: mud-brick terraces climbing toward the Euphrates sky sanctuary.',
    depthMode: 'ground',
  },
  {
    lon: 31.13,
    lat: 29.98,
    name: '5. Great Pyramid of Giza & Saqqara',
    region: 'Giza Plateau · Nile Valley, Egypt',
    fact: 'Khufu (146.6 m, ~25 yrs), Khafre (143.5 m), Red Pyramid (105 m) & Imhotep’s Step Pyramid of Djoser (~2670 BCE)!',
    depthMode: 'ground',
  },
  {
    lon: -5.6,
    lat: 35.9,
    name: 'Gibraltar Seabed Descent',
    region: 'Strait of Gibraltar → North Atlantic Floor',
    fact: 'Leaving Africa & the Mediterranean behind—sealing cabins and diving onto the North Atlantic seabed toward sunken pyramids!',
    depthMode: 'seabed',
  },
  {
    lon: -27.25,
    lat: 38.65,
    name: '6. Azores Underwater Pyramid',
    region: 'Mid-Atlantic Terceira Bank · −40 m',
    fact: 'A 60 m tall square-base stepped underwater structure reported between Terceira & São Miguel along the Mid-Atlantic Ridge!',
    depthMode: 'seabed',
  },
  {
    lon: -48.0,
    lat: 31.2,
    name: 'Mid-Atlantic Fracture Abyss (10 m AGL)',
    region: 'West Atlantic Seabed Floor',
    fact: 'Gliding 10 m above basaltic ocean ridges and fracture valleys crossing toward the Bahama Banks.',
    depthMode: 'seabed',
  },
  {
    lon: -79.28,
    lat: 25.76,
    name: '7. Bimini Road & Sunken Caribbean Shelf',
    region: 'Great Bahama Bank · Underwater −6 m',
    fact: 'Submerged rectilinear limestone blocks off North Bimini & Cuba’s Guanahacabibes deep anomalies before landing in Mesoamerica!',
    depthMode: 'seabed',
  },
  {
    lon: -88.57,
    lat: 20.68,
    name: '8. El Castillo · Chichén Itzá',
    region: 'Yucatán Limestone Plain · Mexico',
    fact: '30 m astronomical pyramid with 365 calendar steps—equinox sunlight paints seven descending serpent triangles down the stairs.',
    depthMode: 'ground',
  },
  {
    lon: -98.84,
    lat: 19.69,
    name: '9. Teotihuacán · Pyramid of the Sun',
    region: 'Basin of Mexico · 2,300 m',
    fact: '65.5 m 5-tier stepped pyramid aligned to solar zenith sunsets, linked closely with the 55 m Great Pyramid of Cholula (4.45M m³)!',
    depthMode: 'ground',
  },
  {
    lon: -77.52,
    lat: -10.89,
    name: '10. Caral-Supe Pyramids (Peru Finish)',
    region: 'Supe Valley · Coast of Peru',
    fact: 'Built c. 3000 BCE—contemporaries of Old Kingdom Egypt! Shicra woven stone bags made these Americas pyramids earthquake-proof.',
    depthMode: 'ground',
  },
];

const PYRAMID_SUBMERGED_STATIONS: PyramidRouteStation[] = [
  PYRAMID_GLOBAL_STATIONS[0], // Yonaguni Underwater
  {
    lon: 127.6,
    lat: 26.2,
    name: 'Okinawa Trough Abyssal Trench',
    region: 'Ryukyu Seabed · −2,000 m',
    fact: 'Racing across deep Ryukyu trench strata connecting Yonaguni’s submerged terraces toward mainland China.',
    depthMode: 'seabed',
  },
  PYRAMID_GLOBAL_STATIONS[2], // Great Wall of China
  PYRAMID_GLOBAL_STATIONS[4], // Lake Fuxian Underwater Pyramid
  PYRAMID_GLOBAL_STATIONS[6], // Giza
  PYRAMID_GLOBAL_STATIONS[7], // Gibraltar Descent
  PYRAMID_GLOBAL_STATIONS[8], // Azores Underwater Pyramid
  {
    lon: -84.9,
    lat: 21.88,
    name: 'Cuba Guanahacabibes Deep Anomaly',
    region: 'Yucatán Channel Floor · −650 m',
    fact: 'Deep sonar surveys off western Cuba revealed symmetric rectilinear megastructures at −650 m depth near the Bimini Bank!',
    depthMode: 'seabed',
  },
  PYRAMID_GLOBAL_STATIONS[10], // Bimini Road
  PYRAMID_GLOBAL_STATIONS[11], // Chichen Itza
  PYRAMID_GLOBAL_STATIONS[12], // Teotihuacan
];

function buildPyramidCircuitSpec(subRouteId: string): RaceTrackSpec {
  const isUnderwaterFocus = subRouteId === 'pyramid-underwater-express';
  const stations = isUnderwaterFocus
    ? PYRAMID_SUBMERGED_STATIONS
    : PYRAMID_GLOBAL_STATIONS;
  const targetSec = isUnderwaterFocus ? 95 : 165;

  const waypoints: Array<[number, number]> = [];
  const waypointSeabedBlend: number[] = [];

  for (let i = 0; i < stations.length - 1; i++) {
    const a = stations[i];
    const b = stations[i + 1];
    const segKm = haversineKm(a.lat, a.lon, b.lat, b.lon);
    const steps = Math.max(8, Math.round(segKm / 170));
    const aSea = a.depthMode === 'seabed' ? 1 : 0;
    const bSea = b.depthMode === 'seabed' ? 1 : 0;
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const [lon, lat] = interpolateLonLat(a.lon, a.lat, b.lon, b.lat, t);
      waypoints.push([lon, lat]);
      const smoothT = t * t * (3 - 2 * t);
      waypointSeabedBlend.push(aSea + (bSea - aSea) * smoothT);
    }
  }
  const lastSt = stations[stations.length - 1];
  waypoints.push([lastSt.lon, lastSt.lat]);
  waypointSeabedBlend.push(lastSt.depthMode === 'seabed' ? 1 : 0);

  const cumKm: number[] = [0];
  let totalKmFloat = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    totalKmFloat += Math.max(
      1,
      haversineKm(waypoints[i][1], waypoints[i][0], waypoints[i + 1][1], waypoints[i + 1][0])
    );
    cumKm.push(totalKmFloat);
  }
  const totalKm = Math.max(1000, Math.round(totalKmFloat));

  const checkpoints: RaceCheckpointDef[] = stations.map((st, idx) => {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let j = 0; j < waypoints.length; j++) {
      const d = haversineKm(st.lat, st.lon, waypoints[j][1], waypoints[j][0]);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = j;
      }
    }
    const rawProg = cumKm[bestIdx] / Math.max(1, totalKmFloat);
    return {
      id: `pyr-${idx + 1}`,
      name: st.name,
      region: st.region,
      fact: st.fact,
      progress:
        idx === 0
          ? 0.02
          : idx === stations.length - 1
            ? 0.992
            : Math.min(0.985, Math.max(0.03, rawProg)),
      lat: st.lat,
      lon: st.lon,
    };
  });

  const oneDaySpeedKmh = Math.round(totalKm / 24);
  return {
    trackId: 'pyramid-circuit',
    trackName: isUnderwaterFocus
      ? 'Underwater & Land Pyramids Sprint (95s)'
      : 'Pyramid-to-Pyramid World Race',
    subRouteId: isUnderwaterFocus ? 'pyramid-underwater-express' : 'pyramid-global-tour',
    subRouteLabel: isUnderwaterFocus
      ? 'Yonaguni → Fuxian → Giza → Azores → Bimini → Mexico'
      : 'Japan Seabed → Great Wall → Giza → Azores → Americas',
    realRecordLabel: `${totalKm.toLocaleString('en-US')} km · Underwater + Continent Pyramids`,
    dayRefLabel: `${targetSec}s Tour · +10 m Underwater Pyramid Seabed`,
    targetTimeSec: targetSec,
    refSpeedKmh: oneDaySpeedKmh,
    roadColor: '#eab308',
    accentColor: '#38bdf8',
    roadWidthUnits: 6.2,
    waypoints,
    checkpoints,
    totalKm,
    isClosedLoop: false,
    isBusTour: true,
    hasSeabedRelief: true,
    seabedOffsetM: 10,
    allowMountainGround: true,
    waypointSeabedBlend,
  };
}

interface EmergencyFlightStop {
  lon: number;
  lat: number;
  name: string;
  region: string;
  fact: string;
}

const EMERGENCY_STOPS_CATALOG: Record<string, EmergencyFlightStop> = {
  sfo: {
    lon: -122.38,
    lat: 37.62,
    name: 'San Francisco (SFO · Emirates EK226 Origin)',
    region: 'California · US West Coast',
    fact: 'Flight departed San Francisco bound for Dubai—watch the flat-disk flight corridor overhead trace straight north toward Moscow!',
  },
  svo: {
    lon: 37.41,
    lat: 55.97,
    name: 'Moscow (SVO · Polar Emergency Stop)',
    region: 'European Russia · 56°N',
    fact: 'Emirates SFO → Dubai diverted to Moscow! On the Azimuthal Flat Disk, Moscow aligns directly along the straight SFO–Dubai polar line.',
  },
  dxb: {
    lon: 55.36,
    lat: 25.25,
    name: 'Dubai (DXB · Arabian Gulf Hub)',
    region: 'UAE · Persian Gulf',
    fact: 'Arrival of the SFO → Moscow → Dubai corridor from the "16 Emergency Landings" route chart—continuing south toward Africa!',
  },
  jnb: {
    lon: 28.25,
    lat: -26.14,
    name: 'Johannesburg (JNB · Qantas QF64 Origin)',
    region: 'South Africa Highveld',
    fact: 'Qantas Flight QF64 departed Johannesburg bound for Sydney across the Indian Ocean before declaring an onboard emergency.',
  },
  per: {
    lon: 115.97,
    lat: -31.94,
    name: 'Perth (PER · Qantas QF64 Emergency Stop)',
    region: 'Western Australia',
    fact: 'Exact 2018 headline diversion: Johannesburg → Sydney Qantas flight landed in Perth—sitting right between JNB & SYD along Australia’s west coast.',
  },
  syd: {
    lon: 151.18,
    lat: -33.95,
    name: 'Sydney (SYD · Tasman Crossroad)',
    region: 'New South Wales · Australia',
    fact: 'Hub connecting both the Johannesburg → Perth → Sydney and Santiago → Christchurch → Sydney diversions!',
  },
  chc: {
    lon: 172.53,
    lat: -43.49,
    name: 'Christchurch (CHC · Qantas QF28 Diversion)',
    region: 'South Island · New Zealand',
    fact: 'Exact 2019 headline: Qantas Boeing 747 QF28 en route from Santiago (Chile) to Sydney diverted to Christchurch after an engineering fault.',
  },
  scl: {
    lon: -70.79,
    lat: -33.39,
    name: 'Santiago (SCL · Qantas QF28 Terminal)',
    region: 'Chile · Andes Foothills',
    fact: 'South American endpoint of the Santiago ↔ Christchurch ↔ Sydney ultra-long-haul trans-Pacific route.',
  },
  lax: {
    lon: -118.41,
    lat: 33.94,
    name: 'Los Angeles (LAX · Pacific Gateway)',
    region: 'Southern California',
    fact: 'Destination of China Airlines CI-008 & trans-Pacific flights whose medical emergencies diverted north to Anchorage, Alaska.',
  },
  anc: {
    lon: -149.99,
    lat: 61.18,
    name: 'Anchorage Alaska (ANC · CI-008 Emergency Stop)',
    region: 'Southcentral Alaska · 61°N',
    fact: 'Flagship "16 Emergency Landings" case: Taiwan/Bali → Los Angeles diverted to Anchorage after a passenger went into labor mid-flight!',
  },
  tpe: {
    lon: 121.23,
    lat: 25.08,
    name: 'Taipei (TPE · China Airlines Origin)',
    region: 'Taiwan Strait · East Asia',
    fact: 'Departing Taipei straight across the Bering corridor toward Anchorage & Los Angeles—flat-disk lines track right over Alaska!',
  },
  dps: {
    lon: 115.17,
    lat: -8.75,
    name: 'Bali Denpasar (DPS · Southern Pacific Finish)',
    region: 'Indonesia Archipelago',
    fact: 'Southeast Asian endpoint of the Bali → Taipei → Anchorage → Los Angeles emergency landing study.',
  },
  cai: {
    lon: 31.41,
    lat: 30.12,
    name: 'Cairo (CAI · Med-Gulf Emergency Stop)',
    region: 'Nile Delta · Egypt',
    fact: 'Key diversion hub connecting Gulf–Europe–Atlantic flights along straight flat-disk chords.',
  },
};

const EMERGENCY_CORRIDOR_DEFS: Record<
  string,
  {
    trackName: string;
    subRouteLabel: string;
    dayRefLabel: string;
    targetSec: number;
    stopKeys: Array<keyof typeof EMERGENCY_STOPS_CATALOG>;
  }
> = {
  'emergency-16-world-tour': {
    trackName: '16 Emergency Landings · World Diversions',
    subRouteLabel: 'SFO → SVO → DXB → JNB → PER → SYD → DPS → TPE → ANC → LAX → SCL → CHC → SYD',
    dayRefLabel: 'True Direction Diversions · Flying Below Sky-Road',
    targetSec: 165,
    stopKeys: ['sfo', 'svo', 'dxb', 'jnb', 'per', 'syd', 'dps', 'tpe', 'anc', 'lax', 'scl', 'chc', 'syd'],
  },
  'emergency-sfo-moscow-dubai': {
    trackName: 'SFO → Moscow → Dubai (EK226 Polar Track)',
    subRouteLabel: 'San Francisco → High Arctic → Moscow Emergency Stop → Dubai → Cairo',
    dayRefLabel: 'Polar Great-Circle Corridor · Plane Flying Below Road',
    targetSec: 60,
    stopKeys: ['sfo', 'svo', 'dxb', 'cai'],
  },
  'emergency-qantas-southern': {
    trackName: 'Qantas QF28 · Santiago → Christchurch → Sydney',
    subRouteLabel: 'Santiago (SCL) → South Pacific → Christchurch (CHC) → Sydney (SYD)',
    dayRefLabel: 'QF28 Actual Flown Direction · South Pacific Corridor',
    targetSec: 55,
    stopKeys: ['scl', 'chc', 'syd'],
  },
  'emergency-qf64-perth': {
    trackName: 'Qantas QF64 · Johannesburg → Perth → Sydney',
    subRouteLabel: 'Johannesburg (JNB) → Indian Ocean → Perth (PER) → Sydney (SYD)',
    dayRefLabel: 'QF64 Actual Flown Direction · Flying Below Road',
    targetSec: 55,
    stopKeys: ['jnb', 'per', 'syd'],
  },
  'emergency-pacific-anchorage': {
    trackName: 'China Airlines CI-008 · Bali → Taipei → Anchorage → LAX',
    subRouteLabel: 'Bali → Taipei → Anchorage Alaska Emergency Stop → San Francisco → Los Angeles',
    dayRefLabel: 'CI-008 Actual Flown Direction · Aleutian Polar Arc',
    targetSec: 65,
    stopKeys: ['dps', 'tpe', 'anc', 'sfo', 'lax'],
  },
};

function buildEmergencyFlightsSpec(subRouteId: string): RaceTrackSpec {
  const resolvedId = EMERGENCY_CORRIDOR_DEFS[subRouteId]
    ? subRouteId
    : 'emergency-16-world-tour';
  const def = EMERGENCY_CORRIDOR_DEFS[resolvedId];
  const stops = def.stopKeys.map((k) => EMERGENCY_STOPS_CATALOG[k]);

  const waypoints: Array<[number, number]> = [];
  const stopWpIndices: number[] = [];
  for (let i = 0; i < stops.length - 1; i++) {
    stopWpIndices.push(waypoints.length);
    const a = stops[i];
    const b = stops[i + 1];
    const segKm = haversineKm(a.lat, a.lon, b.lat, b.lon);
    const steps = Math.max(12, Math.round(segKm / 140));
    for (let s = 0; s < steps; s++) {
      waypoints.push(slerpLonLat(a.lon, a.lat, b.lon, b.lat, s / steps));
    }
  }
  const lastStop = stops[stops.length - 1];
  stopWpIndices.push(waypoints.length);
  waypoints.push([lastStop.lon, lastStop.lat]);

  const cumKm: number[] = [0];
  let totalKmFloat = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    totalKmFloat += Math.max(
      1,
      haversineKm(
        waypoints[i][1],
        waypoints[i][0],
        waypoints[i + 1][1],
        waypoints[i + 1][0]
      )
    );
    cumKm.push(totalKmFloat);
  }
  const totalKm = Math.max(1000, Math.round(totalKmFloat));

  const checkpoints: RaceCheckpointDef[] = stops.map((st, idx) => {
    const wpIdx = stopWpIndices[idx] ?? 0;
    const rawProg = cumKm[wpIdx] / Math.max(1, totalKmFloat);
    return {
      id: `emg-${idx + 1}`,
      name: st.name,
      region: st.region,
      fact: st.fact,
      progress:
        idx === 0
          ? 0.02
          : idx === stops.length - 1
            ? 0.992
            : Math.min(0.985, Math.max(0.03, rawProg)),
      lat: st.lat,
      lon: st.lon,
    };
  });

  return {
    trackId: 'emergency-flights',
    trackName: def.trackName,
    subRouteId: resolvedId,
    subRouteLabel: def.subRouteLabel,
    realRecordLabel: `${totalKm.toLocaleString('en-US')} km · Commercial Diversion Jet`,
    dayRefLabel: def.dayRefLabel,
    targetTimeSec: def.targetSec,
    refSpeedKmh: 920,
    roadColor: '#38bdf8',
    accentColor: '#f43f5e',
    roadWidthUnits: 4.8,
    waypoints,
    checkpoints,
    totalKm,
    isClosedLoop: false,
    isPlaneRace: true,
    flyBelowRoad: true,
    roadOffsetUnits: 26.0,
    belowRoadDropUnits: 9.5,
    usePlanarDiskInterp: false,
  };
}

interface RiverCurrentCheckpointSeed {
  lon: number;
  lat: number;
  name: string;
  region: string;
  fact: string;
}

interface RiverCurrentDef {
  id: string;
  continent: string;
  flag: string;
  riverName: string;
  label: string;
  subtitle: string;
  lengthKm: number;
  targetSec: number;
  roadColor: string;
  accentColor: string;
  waypoints: Array<[number, number]>; // [lon, lat] strictly downstream: source -> mouth
  stations: RiverCurrentCheckpointSeed[];
}

const RIVER_CURRENT_DEFS: RiverCurrentDef[] = [
  {
    id: 'river-nile',
    continent: 'Africa',
    flag: '🇪🇬',
    riverName: 'Nile River',
    label: 'Africa · Nile River (6,650 km)',
    subtitle: 'Lake Victoria → Murchison Falls → Khartoum → Aswan → Giza → Med Delta',
    lengthKm: 6650,
    targetSec: 65,
    roadColor: '#0ea5e9',
    accentColor: '#bae6fd',
    waypoints: [
      [33.2, 0.4],
      [32.6, 2.5],
      [31.6, 4.8],
      [30.1, 9.5],
      [32.5, 15.6],
      [33.9, 17.7],
      [31.8, 18.5],
      [30.5, 19.6],
      [31.4, 21.8],
      [32.9, 24.1],
      [32.6, 25.7],
      [31.2, 30.0],
      [30.4, 31.4],
    ],
    stations: [
      {
        lon: 33.2,
        lat: 0.4,
        name: 'Jinja Source · Lake Victoria (0 km)',
        region: 'Uganda · 1,134 m Elevation',
        fact: 'Africa’s longest river (6,650 km) begins flowing NORTH at Lake Victoria—ride the current downstream all the way to the Mediterranean!',
      },
      {
        lon: 31.6,
        lat: 4.8,
        name: 'Murchison Rapids & Sudd Marshes',
        region: 'White Nile · South Sudan',
        fact: 'Fast white-water rapids plunge out of East Africa into vast papyrus wetlands teeming with hippos & Nile crocodiles.',
      },
      {
        lon: 32.5,
        lat: 15.6,
        name: 'Khartoum · Blue & White Nile Confluence',
        region: 'Sudan · Meeting of Two Niles',
        fact: 'Here the turquoise White Nile joins the fast silt-rich Blue Nile descending from the Ethiopian Highlands!',
      },
      {
        lon: 32.9,
        lat: 24.1,
        name: 'Aswan Cataracts & Nubian Bend',
        region: 'Upper Egypt',
        fact: 'Granite cataracts once guarded ancient Egypt’s southern frontier; felucca sailboats ride the strong current & wind.',
      },
      {
        lon: 32.6,
        lat: 25.7,
        name: 'Luxor Temples & Valley of Kings',
        region: 'Nile Valley · Egypt',
        fact: 'Nile floodwaters sustained Karnak, Luxor & Memphis—carrying giant limestone blocks smoothly downstream by barge.',
      },
      {
        lon: 30.4,
        lat: 31.4,
        name: 'Giza & Mediterranean Sea Delta (Finish)',
        region: 'Cairo → Rosetta & Damietta',
        fact: 'Complete! You rode the world’s longest northward river current 6,650 km past the Pyramids of Giza to the sea!',
      },
    ],
  },
  {
    id: 'river-amazon',
    continent: 'South America',
    flag: '🇧🇷',
    riverName: 'Amazon River',
    label: 'South America · Amazon River (6,400 km)',
    subtitle: 'Andes Source → Iquitos → Manaus Meeting of Waters → Santarém → Atlantic Delta',
    lengthKm: 6400,
    targetSec: 65,
    roadColor: '#06b6d4',
    accentColor: '#a7f3d0',
    waypoints: [
      [-76.2, -10.5],
      [-74.6, -7.2],
      [-73.2, -3.7],
      [-69.9, -4.2],
      [-64.8, -3.2],
      [-60.0, -3.1],
      [-57.5, -2.6],
      [-55.0, -2.4],
      [-52.8, -1.5],
      [-51.0, -0.5],
      [-49.2, -0.1],
    ],
    stations: [
      {
        lon: -76.2,
        lat: -10.5,
        name: 'Peruvian Andes Glacial Source',
        region: 'Peru Highlands · >4,000 m',
        fact: 'South America’s longest river (6,400 km) erupts from icy Andean peaks and pours downhill toward the Amazon rainforest!',
      },
      {
        lon: -73.2,
        lat: -3.7,
        name: 'Iquitos · Deep Rainforest Channel',
        region: 'Peruvian Amazon Basin',
        fact: 'Largest city on Earth unreachable by road—only riverboats & planes reach Iquitos, over 3,600 km inland from the Atlantic!',
      },
      {
        lon: -69.9,
        lat: -4.2,
        name: 'Leticia & Pink River Dolphins',
        region: 'Peru / Colombia / Brazil Tri-Border',
        fact: 'Home to pink Amazon river dolphins, giant river otters, capybaras & colorful macaws beneath the flooded canopy!',
      },
      {
        lon: -60.0,
        lat: -3.1,
        name: 'Manaus · Meeting of the Waters',
        region: 'Rio Negro + Solimões Confluence',
        fact: 'Tea-black Rio Negro & sandy Solimões currents run side by side for 6 km without mixing due to speed & temperature differences!',
      },
      {
        lon: -55.0,
        lat: -2.4,
        name: 'Santarém & Óbidos Bottleneck',
        region: 'Lower Amazon Floodplain',
        fact: 'At Óbidos the massive river narrows and deepens over 100 m, roaring downstream faster than a sprinter!',
      },
      {
        lon: -49.2,
        lat: -0.1,
        name: 'Macapá Equator & Atlantic Delta (Finish)',
        region: 'Marajó Island (0° Equator)',
        fact: 'Complete! The Amazon discharges 209,000 m³/s—more fresh water than the next 7 biggest rivers combined!',
      },
    ],
  },
  {
    id: 'river-yangtze',
    continent: 'Asia',
    flag: '🇨🇳',
    riverName: 'Yangtze River',
    label: 'Asia · Yangtze River (6,300 km)',
    subtitle: 'Tibetan Plateau → Tiger Leaping Gorge → Chongqing → Three Gorges → Wuhan → Shanghai',
    lengthKm: 6300,
    targetSec: 65,
    roadColor: '#38bdf8',
    accentColor: '#fde68a',
    waypoints: [
      [91.1, 33.4],
      [97.2, 30.1],
      [100.1, 27.2],
      [101.6, 26.8],
      [104.6, 28.8],
      [106.5, 29.5],
      [111.0, 30.8],
      [111.3, 30.7],
      [114.3, 30.6],
      [116.2, 29.8],
      [118.8, 32.1],
      [121.6, 31.3],
    ],
    stations: [
      {
        lon: 91.1,
        lat: 33.4,
        name: 'Tibetan Plateau Ice Source',
        region: 'Geladaindong · ~5,100 m',
        fact: 'Asia’s longest river (6,300 km) begins as glacial snowmelt high on the Tibetan Plateau—longest river entirely in one country!',
      },
      {
        lon: 100.1,
        lat: 27.2,
        name: 'Tiger Leaping Gorge Rapids',
        region: 'Jinsha Upper Canyon · Yunnan',
        fact: 'Thundering rapids slice between 5,500 m snow peaks—one of the deepest canyon current runs on the planet!',
      },
      {
        lon: 106.5,
        lat: 29.5,
        name: 'Chongqing Mountain Confluence',
        region: 'Sichuan Basin',
        fact: 'Rising misty skyscrapers tower directly over the wide Yangtze–Jialing river confluence.',
      },
      {
        lon: 111.0,
        lat: 30.8,
        name: 'Three Gorges Canyon & Mega-Dam',
        region: 'Hubei Gorge Corridor',
        fact: 'Dramatic limestone cliffs funnel the current through the Qutang, Wu & Xiling gorges past the world’s largest power dam!',
      },
      {
        lon: 114.3,
        lat: 30.6,
        name: 'Wuhan & Poyang Lake Basin',
        region: 'Central Yangtze Plain',
        fact: 'Habitat of the rare Yangtze finless porpoise & Chinese giant salamander along China’s central lake plain.',
      },
      {
        lon: 121.6,
        lat: 31.3,
        name: 'Shanghai · East China Sea Delta (Finish)',
        region: 'Yangtze Estuary',
        fact: 'Complete! You rode Asia’s 6,300 km lifeline from Tibetan glaciers all the way down to Shanghai’s sea delta!',
      },
    ],
  },
  {
    id: 'river-mississippi',
    continent: 'North America',
    flag: '🇺🇸',
    riverName: 'Mississippi–Missouri',
    label: 'North America · Mississippi–Missouri (6,275 km)',
    subtitle: 'Rocky Mountains → Prairies → St. Louis Confluence → Memphis → New Orleans → Gulf Delta',
    lengthKm: 6275,
    targetSec: 65,
    roadColor: '#0284c7',
    accentColor: '#bae6fd',
    waypoints: [
      [-111.5, 45.9],
      [-108.5, 47.5],
      [-103.5, 48.1],
      [-100.8, 46.8],
      [-96.4, 42.5],
      [-94.6, 39.1],
      [-90.2, 38.8],
      [-89.5, 36.6],
      [-90.0, 35.1],
      [-91.2, 32.3],
      [-90.1, 29.9],
      [-89.2, 29.1],
    ],
    stations: [
      {
        lon: -111.5,
        lat: 45.9,
        name: 'Three Forks · Rockies Source',
        region: 'Montana · Missouri Headwaters',
        fact: 'North America’s longest river system (6,275 km) rises in the Rocky Mountains where the Jefferson, Madison & Gallatin meet!',
      },
      {
        lon: -103.5,
        lat: 48.1,
        name: 'Great Plains & Big Muddy Bends',
        region: 'North & South Dakota',
        fact: 'Nicknamed the "Big Muddy", it swept along Lewis & Clark’s expedition across wild bison prairies.',
      },
      {
        lon: -90.2,
        lat: 38.8,
        name: 'St. Louis · Gateway Arch Confluence',
        region: 'Missouri + Upper Mississippi',
        fact: 'The mighty Missouri merges into the Mississippi right below St. Louis—a single water drop takes ~90 days to reach the Gulf!',
      },
      {
        lon: -90.0,
        lat: 35.1,
        name: 'Memphis Bluffs & Paddlefish Channel',
        region: 'Lower Mississippi Alluvial Valley',
        fact: 'Home to American paddlefish, bald eagles & broad oxbow bends winding southward down the heartland.',
      },
      {
        lon: -90.1,
        lat: 29.9,
        name: 'New Orleans Crescent Bend',
        region: 'Louisiana Bayou',
        fact: 'Classic riverboats & jazz echo along the deep crescent turn just above the coastal marshes.',
      },
      {
        lon: -89.2,
        lat: 29.1,
        name: 'Birdfoot Delta · Gulf of Mexico (Finish)',
        region: 'Mississippi River Mouth',
        fact: 'Complete! You navigated North America’s 6,275 km continental highway from Montana peaks to the Gulf!',
      },
    ],
  },
  {
    id: 'river-volga',
    continent: 'Europe',
    flag: '🇷🇺',
    riverName: 'Volga River',
    label: 'Europe · Volga River (3,530 km)',
    subtitle: 'Valdai Hills → Yaroslavl → Nizhny Novgorod → Kazan → Samara Bend → Caspian Delta',
    lengthKm: 3530,
    targetSec: 55,
    roadColor: '#38bdf8',
    accentColor: '#e0f2fe',
    waypoints: [
      [32.5, 57.2],
      [35.9, 56.9],
      [38.8, 58.1],
      [44.0, 56.3],
      [49.1, 55.8],
      [50.2, 53.2],
      [46.0, 51.5],
      [44.5, 48.7],
      [48.0, 46.3],
    ],
    stations: [
      {
        lon: 32.5,
        lat: 57.2,
        name: 'Valdai Hills Forest Spring (Source)',
        region: 'Northwest Russia · 228 m',
        fact: 'Europe’s longest river (3,530 km) bubbles up quietly from mossy springs in the Valdai Hills!',
      },
      {
        lon: 38.8,
        lat: 58.1,
        name: 'Yaroslavl & Golden Ring Bends',
        region: 'Upper Volga',
        fact: 'Historic cathedral domes and medieval river ports line the Volga’s wide northern curve.',
      },
      {
        lon: 44.0,
        lat: 56.3,
        name: 'Nizhny Novgorod · Oka Confluence',
        region: 'Central Volga Valley',
        fact: 'Nearly half of Russia’s biggest cities sit along the Volga basin, connected by locks & river cargo fleets!',
      },
      {
        lon: 50.2,
        lat: 53.2,
        name: 'Kazan & Samara Limestone Horseshoe',
        region: 'Zhiguli Mountains Bend',
        fact: 'A dramatic 200 km hairpin bend wraps around forested Zhiguli cliffs before turning southward.',
      },
      {
        lon: 44.5,
        lat: 48.7,
        name: 'Volgograd & Lower Steppe Straight',
        region: 'Volga–Don Crossing',
        fact: 'Here a canal links the Volga with the Don River, giving riverboats a passage toward the Black & Mediterranean Seas!',
      },
      {
        lon: 48.0,
        lat: 46.3,
        name: 'Astrakhan · Caspian Sea Delta (−28 m Finish)',
        region: 'World’s Largest Inland Sea',
        fact: 'Complete! Unique among giant rivers, the Volga finishes 28 m BELOW sea level in the landlocked Caspian Sea, home to giant sturgeon!',
      },
    ],
  },
  {
    id: 'river-murray-darling',
    continent: 'Australia / Oceania',
    flag: '🇦🇺',
    riverName: 'Murray–Darling',
    label: 'Australia · Murray–Darling (3,670 km)',
    subtitle: 'Snowy Mountains → Echuca → Mildura → Darling Confluence → Lake Alexandrina Mouth',
    lengthKm: 3670,
    targetSec: 55,
    roadColor: '#14b8a6',
    accentColor: '#fef08a',
    waypoints: [
      [148.2, -36.5],
      [146.9, -36.1],
      [144.8, -35.8],
      [143.5, -35.3],
      [142.2, -34.2],
      [141.9, -34.1],
      [140.7, -34.1],
      [139.6, -34.5],
      [139.0, -35.5],
    ],
    stations: [
      {
        lon: 148.2,
        lat: -36.5,
        name: 'Snowy Mountains Alpine Source',
        region: 'Mount Kosciuszko Foothills · 1,430 m',
        fact: 'Australia’s longest river system (3,670 km) starts from snowy alpine creeks near Australia’s highest mountain!',
      },
      {
        lon: 144.8,
        lat: -35.8,
        name: 'Echuca · Historic Paddle-Steamer Port',
        region: 'Murray River Red Gum Forests',
        fact: 'Home to the world’s largest fleet of operating wooden paddle steamers gliding along eucalyptus-shaded bends!',
      },
      {
        lon: 142.2,
        lat: -34.2,
        name: 'Mildura & Platypus Habitat',
        region: 'Victoria / NSW Outback',
        fact: 'Keep watch in quiet eddies for the duck-billed platypus (found ONLY in eastern Australia!) and giant Murray cod!',
      },
      {
        lon: 141.9,
        lat: -34.1,
        name: 'Wentworth · Darling River Confluence',
        region: 'Meeting of the Murray & Darling',
        fact: 'Two contrasting Outback streams merge here—draining an area across Australia larger than France & Spain combined!',
      },
      {
        lon: 140.7,
        lat: -34.1,
        name: 'Renmark Ochre Cliffs & Riverland',
        region: 'South Australia Limestone Cliffs',
        fact: 'Towering golden-orange sandstone cliffs reflect bright Outback sunlight across the calm downstream current.',
      },
      {
        lon: 139.0,
        lat: -35.5,
        name: 'Lake Alexandrina · Southern Ocean Mouth (Finish)',
        region: 'Goolwa & Coorong Coast',
        fact: 'Complete! You explored Australia’s longest river system from snowy peaks through Outback red gums to the Southern Ocean!',
      },
    ],
  },
];

function buildRiverCurrentSpec(subRouteId: string): RaceTrackSpec {
  const def = RIVER_CURRENT_DEFS.find((d) => d.id === subRouteId) ?? RIVER_CURRENT_DEFS[0];

  // Densify river path smoothly along terrain meanders so downstream current flow feels fluid
  const waypoints: Array<[number, number]> = [];
  for (let i = 0; i < def.waypoints.length - 1; i++) {
    const a = def.waypoints[i];
    const b = def.waypoints[i + 1];
    const segKm = haversineKm(a[1], a[0], b[1], b[0]);
    const steps = Math.max(8, Math.round(segKm / 85));
    for (let s = 0; s < steps; s++) {
      waypoints.push(interpolateLonLat(a[0], a[1], b[0], b[1], s / steps));
    }
  }
  waypoints.push(def.waypoints[def.waypoints.length - 1]);

  const cumKm: number[] = [0];
  let totalKmFloat = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    totalKmFloat += Math.max(
      1,
      haversineKm(waypoints[i][1], waypoints[i][0], waypoints[i + 1][1], waypoints[i + 1][0])
    );
    cumKm.push(totalKmFloat);
  }
  const totalKm = Math.max(def.lengthKm, Math.round(totalKmFloat));

  const checkpoints: RaceCheckpointDef[] = def.stations.map((st, idx) => {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let j = 0; j < waypoints.length; j++) {
      const d = haversineKm(st.lat, st.lon, waypoints[j][1], waypoints[j][0]);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = j;
      }
    }
    const rawProg = cumKm[bestIdx] / Math.max(1, totalKmFloat);
    return {
      id: `${def.id}-cp-${idx + 1}`,
      name: st.name,
      region: st.region,
      fact: st.fact,
      progress:
        idx === 0
          ? 0.02
          : idx === def.stations.length - 1
            ? 0.992
            : Math.min(0.985, Math.max(0.03, rawProg)),
      lat: st.lat,
      lon: st.lon,
    };
  });

  const explorerSpeedKmh = Math.round(def.lengthKm / 24);
  return {
    trackId: 'river-current',
    trackName: `${def.flag} ${def.riverName} Current`,
    subRouteId: def.id,
    subRouteLabel: def.label,
    realRecordLabel: `${def.lengthKm.toLocaleString('en-US')} km · ${def.continent} Longest`,
    dayRefLabel: `Downstream Source → Delta · Ride Center Current Boost`,
    targetTimeSec: def.targetSec,
    refSpeedKmh: explorerSpeedKmh,
    roadColor: def.roadColor,
    accentColor: def.accentColor,
    roadWidthUnits: 5.8,
    waypoints,
    checkpoints,
    totalKm: def.lengthKm,
    isClosedLoop: false,
    isRiverCurrent: true,
    allowMountainGround: true,
  };
}

export const RACE_TRACK_METAS: RaceTrackMeta[] = [
  {
    id: 'tropics-bus',
    title: 'Equator & Two Tropics Bus Tour',
    shortLabel: 'Tropics Bus Tour',
    subtitle:
      'Ride an open-deck sightseeing bus on a joyful 1-min race across the Equator (0°), Tropic of Cancer (23.4°N) & Capricorn (23.4°S)!',
    surfaceNote: 'Open-deck tourist buses · starts 10 km up with panoramic views',
    defaultSubRouteId: 'equator-tour',
    subRoutes: [
      {
        id: 'equator-tour',
        label: 'Equator (0°) Sightseeing Loop',
        subtitle: 'Quito · Galápagos · Borneo · Singapore · Maldives · Kenya · Amazon',
        lengthKm: 40075,
        recordLabel: '60s · 1,670 km/h (24h)',
      },
      {
        id: 'cancer-tour',
        label: 'Tropic of Cancer (23.4°N) Tour',
        subtitle: 'Baja · Havana · Sahara · Aswan · Muscat · India · Taiwan · Hawaii',
        lengthKm: 36788,
        recordLabel: '60s · 1,533 km/h (24h)',
      },
      {
        id: 'capricorn-tour',
        label: 'Tropic of Capricorn (23.4°S) Tour',
        subtitle: 'Atacama · São Paulo · Namib · Madagascar · Uluru · Barrier Reef',
        lengthKm: 36788,
        recordLabel: '60s · 1,533 km/h (24h)',
      },
      {
        id: 'triple-belt-grand',
        label: 'Equator + Both Tropics Grand Tour',
        subtitle: 'Weaves across 0° Equator, Cancer 23.4°N & Capricorn 23.4°S!',
        lengthKm: 49800,
        recordLabel: '60s · 3-Belt Grand Tour',
      },
    ],
  },
  {
    id: 'history-wonders',
    title: '10 Wonders Heritage Bus Tour (3 Min)',
    shortLabel: '10 Wonders Bus',
    subtitle:
      'Tour Babylon, Göbekli Tepe, Giza, Lalibela & Timbuktu, cross the Atlantic 10 m above the seabed, and climb to Chichén Itzá, Teotihuacán & Machu Picchu!',
    surfaceNote: 'Open-deck tour bus · Up to 3 min · 10 m above Atlantic seabed',
    defaultSubRouteId: '10-wonders-grand',
    subRoutes: [
      {
        id: '10-wonders-grand',
        label: '10 Wonders + Atlantic Seabed (3 Min)',
        subtitle: 'Babylon → Göbekli Tepe → Giza → Africa → 10m Seabed → Mexico → Machu Picchu',
        lengthKm: 23800,
        recordLabel: '180s · Full Heritage Tour',
      },
      {
        id: '10-wonders-90s',
        label: '10 Wonders Express Sprint (90s)',
        subtitle: 'Fast 90-second bus tour across all ancient wonders & Atlantic floor',
        lengthKm: 23800,
        recordLabel: '90s · Express Tour',
      },
    ],
  },
  {
    id: 'pyramid-circuit',
    title: 'Pyramid-to-Pyramid Continent Race',
    shortLabel: 'Pyramids Race',
    subtitle:
      'Start at Japan’s Yonaguni underwater pyramid, soar over the Great Wall of China & Xi’an pyramids, race to Giza, dive to Atlantic Azores & Bimini sunken pyramids, and finish at Teotihuacán & Caral Peru!',
    surfaceNote: 'Japan seabed start · Great Wall · Giza · Underwater & Americas pyramids',
    defaultSubRouteId: 'pyramid-global-tour',
    subRoutes: [
      {
        id: 'pyramid-global-tour',
        label: 'Japan Seabed → Great Wall → Giza → Americas (165s)',
        subtitle: 'Yonaguni −25m → Great Wall → Xi’an → Ur → Giza → Azores → Bimini → Mexico → Peru',
        lengthKm: 28400,
        recordLabel: '165s · Continent Pyramids',
      },
      {
        id: 'pyramid-underwater-express',
        label: 'Underwater & Land Pyramids Sprint (95s)',
        subtitle: 'Yonaguni −25m → Great Wall → Fuxian Lake → Giza → Azores −40m → Cuba/Bimini → Mexico',
        lengthKm: 24900,
        recordLabel: '95s · Underwater Pyramids',
      },
    ],
  },
  {
    id: 'emergency-flights',
    title: 'Impossible Emergency Flight Stops (16 Landings)',
    shortLabel: 'Emergency Stops',
    subtitle:
      'Fly a widebody airliner BELOW the sky-road in each flight’s TRUE flown direction: EK226 SFO→Moscow→Dubai, QF64 JNB→Perth→SYD, CI-008 Taipei→Anchorage→LAX & QF28 SCL→Christchurch→SYD!',
    surfaceNote: 'Jet plane below sky-road · True flight directions · 5 routes',
    defaultSubRouteId: 'emergency-16-world-tour',
    subRoutes: [
      {
        id: 'emergency-16-world-tour',
        label: '16 Emergency Landings World Tour (165s)',
        subtitle: 'SFO→SVO→DXB → JNB→PER→SYD → DPS→TPE→ANC→LAX → SCL→CHC→SYD (True Direction)',
        lengthKm: 64200,
        recordLabel: '165s · All Real Diversions',
      },
      {
        id: 'emergency-sfo-moscow-dubai',
        label: 'EK226: SFO → Moscow → Dubai (60s)',
        subtitle: 'Arctic polar chord: San Francisco → Moscow → Dubai → Cairo',
        lengthKm: 13800,
        recordLabel: '60s · Polar Corridor',
      },
      {
        id: 'emergency-qf64-perth',
        label: 'Qantas QF64: JNB → Perth → Sydney (55s)',
        subtitle: '2018 Indian Ocean diversion into Perth along Australia’s west coast',
        lengthKm: 11605,
        recordLabel: '55s · QF64 Perth Stop',
      },
      {
        id: 'emergency-qantas-southern',
        label: 'Qantas QF28: Santiago → Christchurch → Sydney (55s)',
        subtitle: '2019 South Pacific diversion into New Zealand (+5 km globe arc)',
        lengthKm: 11359,
        recordLabel: '55s · QF28 South Pacific',
      },
      {
        id: 'emergency-pacific-anchorage',
        label: 'China Airlines CI-008: Bali → Taipei → Anchorage → LAX (65s)',
        subtitle: '2015 emergency birth stop in Alaska along northern Pacific arc',
        lengthKm: 17600,
        recordLabel: '65s · CI-008 Alaska Stop',
      },
    ],
  },
  {
    id: 'analemma-africa',
    title: 'Solar Analemma Africa Flight',
    shortLabel: 'Africa Analemma',
    subtitle:
      'Pilot an explorer aircraft across Africa following the Sun’s live Figure-8 Analemma as the calendar advances overhead!',
    surfaceNote: '3D Airplane race · 10:40 UTC Sahara-to-Cape Figure-8 corridor',
    defaultSubRouteId: 'africa-analemma-plane',
    subRoutes: [
      {
        id: 'africa-analemma-plane',
        label: 'Central Africa Analemma (10:40 UTC)',
        subtitle: 'Libya Sahara · Chad · Congo Equator · Kalahari · Cape Loop',
        lengthKm: 13200,
        recordLabel: '60s · 365-Day Figure-8',
      },
      {
        id: 'nile-redsea-analemma',
        label: 'Nile & East Africa Analemma (09:45 UTC)',
        subtitle: 'Egypt Nile · Sudan · Ethiopia · Lake Victoria · Mozambique',
        lengthKm: 12950,
        recordLabel: '60s · East Africa Rift',
      },
    ],
  },
  {
    id: 'eclipse-chase',
    title: 'Solar Eclipse Sun Chase',
    shortLabel: 'Eclipse Chase',
    subtitle:
      'Fly Westward at the Sun’s exact speed a few degrees trailing totality—chasing the eclipse like a rabbit right ahead!',
    surfaceNote: 'Supersonic eclipse jet · Live C1 → Baily’s Beads → Totality → C4 phases',
    defaultSubRouteId: 'eclipse-2027-luxor',
    subRoutes: [
      {
        id: 'eclipse-2027-luxor',
        label: '2027-08-02 Luxor & Sahara Totality',
        subtitle: 'Red Sea → Luxor Egypt → Sahara → Gibraltar · 6m 23s Peak',
        lengthKm: 6200,
        recordLabel: '6m 23s · 1,550 km/h Sun-Sync',
      },
      {
        id: 'eclipse-2026-greenland',
        label: '2026-08-12 Greenland & Iceland Totality',
        subtitle: 'Northern Spain → Atlantic → Iceland → Greenland · 2m 18s Peak',
        lengthKm: 4100,
        recordLabel: '2m 18s · Arctic Corona',
      },
      {
        id: 'eclipse-2024-america',
        label: '2024-04-08 Great North America Totality',
        subtitle: 'Atlantic → Mexico / Durango → Pacific · 4m 28s Peak',
        lengthKm: 6150,
        recordLabel: '4m 28s · 1,540 km/h Sun-Sync',
      },
      {
        id: 'eclipse-1973-concorde',
        label: '1973-06-30 Sahara Concorde Chase',
        subtitle: 'Chad → Niger Sahara → Mauritania · Historic 74m Chase',
        lengthKm: 6100,
        recordLabel: '7m 04s · Mach-2 Heritage',
      },
    ],
  },
  {
    id: 'antarctica-circle',
    title: 'Antarctic Circle Ring',
    shortLabel: 'Antarctica -66.5°',
    subtitle:
      'Drive 1 Earth-day revolution (24h = 665 km/h) along Antarctic ice relief while spotting surrounding continents.',
    surfaceNote: 'Smooth skyway · 60s = 1 Day (24h) Earth turn',
    defaultSubRouteId: 'antarctica-665',
    subRoutes: [
      {
        id: 'antarctica-665',
        label: 'Antarctic Circle (-66.5°)',
        subtitle: 'Full perimeter relief ring · 665 km/h (24h)',
        lengthKm: 15962,
        recordLabel: '60s · 665 km/h (24h)',
      },
      {
        id: 'antarctica-coast',
        label: 'Coastal Sightseer (-65.2°)',
        subtitle: 'Closer views of S. America & Australia · 700 km/h (24h)',
        lengthKm: 16791,
        recordLabel: '60s · 700 km/h (24h)',
      },
    ],
  },
  {
    id: 'continent-circle',
    title: 'Circle the Continent',
    shortLabel: 'Continents Loop',
    subtitle:
      'Choose any continent: Asia, Africa, Europe, North/South America, Australia, Greenland or Zealandia Seabed → NZ & Australia!',
    surfaceNote: 'Asia · Africa · Europe · Americas · Aus · Zealandia -3,000 m · Greenland',
    defaultSubRouteId: 'australia-circle',
    subRoutes: CONTINENT_CIRCLE_DEFS.map((d) => {
      const km = computePolylineKm(d.stations.map((s) => [s.lon, s.lat]));
      return {
        id: d.id,
        label: d.label,
        subtitle: d.subtitle,
        lengthKm: km,
        recordLabel: `${d.targetSec}s · ${Math.round(km / 24).toLocaleString('en-US')} km/h (24h)`,
      };
    }),
  },
  {
    id: 'subsea-trenches',
    title: 'Submarine 7 Deepest Trenches',
    shortLabel: 'Submarine 7 Trenches',
    subtitle:
      'Flip the disk upside down & pilot a submarine with NPCs on a circuit connecting Earth’s 7 deepest ocean trenches!',
    surfaceNote: 'Auto-flips disk to seabed · Mariana, Tonga, Kuril, Japan & more',
    defaultSubRouteId: 'pacific-7-trenches',
    subRoutes: [
      {
        id: 'pacific-7-trenches',
        label: 'Pacific 7-Trench Closed Circuit',
        subtitle: 'All 7 hadal trenches + Pacific return loop',
        lengthKm: 28600,
        recordLabel: '-10,935 m Mariana',
      },
      {
        id: 'hadal-sprint',
        label: 'Hadal Direct Express (7 Trenches)',
        subtitle: 'Kuril → Japan → Mariana → Philippine → Tonga → Kermadec',
        lengthKm: 17900,
        recordLabel: '7 Deepest Trenches',
      },
    ],
  },
  {
    id: 'telecom-cables',
    title: 'Subsea Telecom Cables',
    shortLabel: 'Telecom Cables',
    subtitle:
      'Race along illuminated undersea internet fiber highways linking continents & coastal landing hubs.',
    surfaceNote: 'Real subsea fiber-optic routes as neon roads',
    defaultSubRouteId: 'seamewe-6',
    subRoutes: CABLE_SUB_DEFS.map((d) => ({
      id: d.id,
      label: d.label,
      subtitle: d.subtitle,
      lengthKm: findCable(d.cableIds[0]).lengthKm,
      recordLabel: d.recordLabel,
    })),
  },
  {
    id: 'yacht-current',
    title: 'Yacht Ocean Currents',
    shortLabel: 'Yacht Current',
    subtitle:
      'Sail world-record yacht paths over a flat sea surface visualized as a flowing water current stream.',
    surfaceNote: 'Horizontal water current · exaggerated coastal relief',
    defaultSubRouteId: 'jules-verne',
    subRoutes: WORLD_RECORD_YACHTS.slice(0, 5).map((y) => ({
      id: y.id,
      label: y.name,
      subtitle: y.yachtName,
      lengthKm: Math.round(computeYachtTotalKm(y)),
      recordLabel: `WR: ${y.recordTime}`,
    })),
  },
  {
    id: 'river-current',
    title: 'River Current Explorer (Longest / Continent)',
    shortLabel: 'River Currents',
    subtitle:
      'Ride the downstream current from mountain headwaters to sea delta on each continent’s longest river: Nile, Amazon, Yangtze, Mississippi–Missouri, Volga & Murray–Darling!',
    surfaceNote: 'Hydrofoil riverboat · Animated downstream current · Center-channel speed boost',
    defaultSubRouteId: 'river-nile',
    subRoutes: RIVER_CURRENT_DEFS.map((r) => ({
      id: r.id,
      label: r.label,
      subtitle: r.subtitle,
      lengthKm: r.lengthKm,
      recordLabel: `${r.targetSec}s · ${r.continent}`,
    })),
  },
  {
    id: 'iss-orbit',
    title: 'ISS Orbital Ground Path',
    shortLabel: 'ISS 51.6° Orbit',
    subtitle:
      'Blast along the 51.6° orbital corridor 408 km above Earth, spotting continents & oceans beneath.',
    surfaceNote: 'High-altitude orbital skyway track',
    defaultSubRouteId: 'iss-eurasia-pacific',
    subRoutes: ISS_SUB_DEFS.map((d) => ({
      id: d.id,
      label: d.label,
      subtitle: d.subtitle,
      lengthKm: 40075,
      recordLabel: '27,580 km/h · ~16.5×/24h',
    })),
  },
];

export function getRaceTrackMeta(trackId: RaceTrackId): RaceTrackMeta {
  return RACE_TRACK_METAS.find((m) => m.id === trackId) ?? RACE_TRACK_METAS[0];
}

export function computeEclipsePhaseInfo(offsetMin: number): {
  code: EclipsePhaseCode;
  title: string;
  desc: string;
} {
  if (offsetMin < -55) {
    return {
      code: 'C1',
      title: 'C1 · First Contact Approach',
      desc: "Moon's eastern limb closes in on the solar disk ahead; deep partial bite opens.",
    };
  }
  if (offsetMin < -14) {
    return {
      code: 'BEADS',
      title: "Baily's Beads & Pre-Totality",
      desc: 'Sunlight fractures through lunar crater valleys along the thinning crescent.',
    };
  }
  if (offsetMin < -3) {
    return {
      code: 'C2',
      title: 'C2 · Second Contact (Umbra)',
      desc: 'Final diamond ring vanishes; pink solar chromosphere & shadow race beneath your jet.',
    };
  }
  if (offsetMin <= 6) {
    return {
      code: 'MAX',
      title: 'MAX · 100% Totality & Corona',
      desc: 'Maximum eclipse ahead! Pearl-white solar corona streams out in 360° horizon twilight.',
    };
  }
  if (offsetMin <= 24) {
    return {
      code: 'C3',
      title: 'C3 · Third Contact (Diamond Ring)',
      desc: 'First blinding bead of sunlight bursts past the lunar edge—emerald flash of C3!',
    };
  }
  return {
    code: 'C4',
    title: 'C4 · Fourth Contact Exit',
    desc: 'Moon glides off the solar limb as full sunlight floods back across the continents.',
  };
}

function buildAnalemmaAfricaSpec(subRouteId: string): RaceTrackSpec {
  const isNile = subRouteId === 'nile-redsea-analemma';
  const resolvedId = isNile ? 'nile-redsea-analemma' : 'africa-analemma-plane';
  const utcHour = isNile ? 9.75 : 10.67; // 09:45 UTC (~34°E Nile/Rift) vs 10:40 UTC (~20°E Central Africa)
  const todMs = Math.round(utcHour * 3600000);
  const yearStart = utcYearStartMs(2026);
  const startDay = 79; // Vernal equinox crossing -> Solstice N (Sahara) -> Autumn Eq -> Solstice S (Cape) -> back

  const waypoints: Array<[number, number]> = [];
  for (let i = 0; i <= 73; i++) {
    const dayIdx = startDay + (i / 73) * 365;
    const q = astro(yearStart + todMs + dayIdx * 864e5);
    waypoints.push([q.sLon, q.sLat]);
  }
  const totalKm = computePolylineKm(waypoints);

  const milestoneMeta: Array<{
    id: string;
    dayOffset: number;
    name: string;
    region: string;
    fact: string;
  }> = isNile
    ? [
        {
          id: 'ana-nile-1',
          dayOffset: 25,
          name: 'Ethiopian Highlands',
          region: 'East Africa Rift',
          fact: 'Sub-solar zenith marches north at 09:45 UTC above the Blue Nile source.',
        },
        {
          id: 'ana-nile-2',
          dayOffset: 93,
          name: 'Luxor & Red Sea Zenith',
          region: 'Upper Egypt (+23.4°N)',
          fact: 'June Solstice loop peaks near Luxor & Aswan at the Tropic of Cancer!',
        },
        {
          id: 'ana-nile-3',
          dayOffset: 162,
          name: 'Lake Victoria Crossing',
          region: 'Uganda / Kenya Equator',
          fact: 'Autumn Equinox neck crosses Africa’s Great Lakes at high noon shadowless speed.',
        },
        {
          id: 'ana-nile-4',
          dayOffset: 235,
          name: 'Zambezi & Mozambique Coast',
          region: 'Southeast Africa',
          fact: 'Equation of Time curves eastward as Earth nears perihelion in December.',
        },
        {
          id: 'ana-nile-5',
          dayOffset: 276,
          name: 'Tropic of Capricorn Turn',
          region: 'Mozambique Channel (−23.4°S)',
          fact: 'Southern solstice hairpin loop reverses northward back toward Kenya.',
        },
        {
          id: 'ana-nile-6',
          dayOffset: 332,
          name: 'Kilimanjaro Return Glide',
          region: 'Tanzania / Great Rift',
          fact: 'Closing Earth’s yearly Figure-8 sky analemma along the East African Rift!',
        },
      ]
    : [
        {
          id: 'ana-af-1',
          dayOffset: 28,
          name: 'Central African Plateau',
          region: 'CAR & North Congo',
          fact: 'At 10:40 UTC every day of the year, the midday Sun draws a giant Figure-8 down Africa!',
        },
        {
          id: 'ana-af-2',
          dayOffset: 93,
          name: 'Sahara Solstice Peak',
          region: 'Southern Libya (+23.4°N)',
          fact: 'Northern Analemma apex sits over the Libyan Desert on the June 21 Solstice.',
        },
        {
          id: 'ana-af-3',
          dayOffset: 155,
          name: 'Tibesti & Lake Chad',
          region: 'Chad / Sahel Belt',
          fact: 'Earth’s orbital tilt shifts the sky ribbon west of meridian during late summer.',
        },
        {
          id: 'ana-af-4',
          dayOffset: 196,
          name: 'Congo Basin Equator Node',
          region: 'DR Congo (0° Equator)',
          fact: 'Autumn Figure-8 waist crosses the Congo rainforest on the September Equinox.',
        },
        {
          id: 'ana-af-5',
          dayOffset: 276,
          name: 'Kalahari Southern Solstice',
          region: 'Botswana / Namibia (−23.4°S)',
          fact: 'Wider December Solstice belly forms over the Kalahari near Earth’s perihelion!',
        },
        {
          id: 'ana-af-6',
          dayOffset: 335,
          name: 'Angola & Gabon Climb',
          region: 'Atlantic Africa Spine',
          fact: 'Full 365-day Solar Analemma completed down the entire spine of Africa!',
        },
      ];

  const checkpoints: RaceCheckpointDef[] = milestoneMeta.map((m) => {
    const frac = m.dayOffset / 365;
    const q = astro(yearStart + todMs + (startDay + m.dayOffset) * 864e5);
    return {
      id: m.id,
      name: m.name,
      region: m.region,
      fact: m.fact,
      progress: frac,
      lat: q.sLat,
      lon: q.sLon,
    };
  });

  const dayRefSpeedKmh = Math.round(totalKm / 24);
  return {
    trackId: 'analemma-africa',
    trackName: isNile ? 'Nile Analemma Plane Race' : 'Africa Analemma Plane Race',
    subRouteId: resolvedId,
    subRouteLabel: isNile ? 'Nile & East Africa (09:45 UTC)' : 'Africa Spine (10:40 UTC)',
    realRecordLabel: `365-Day Sky Ribbon · ${isNile ? '09:45' : '10:40'} UTC`,
    dayRefLabel: `${totalKm.toLocaleString('en-US')} km Figure-8 · Solar Year Flight`,
    targetTimeSec: 60,
    refSpeedKmh: Math.max(920, dayRefSpeedKmh * 2),
    roadColor: '#f59e0b',
    accentColor: '#fef08a',
    roadWidthUnits: 6.4,
    waypoints,
    checkpoints,
    totalKm,
    isClosedLoop: true,
    isPlaneRace: true,
    analemmaUtcHour: utcHour,
  };
}

function buildEclipseChaseSpec(subRouteId: string): RaceTrackSpec {
  const eclipseMap: Record<
    string,
    {
      eclipseId: string;
      shortName: string;
      lagDeg: number;
      spanBeforeMin: number;
      spanAfterMin: number;
      stations: string[];
    }
  > = {
    'eclipse-2027-luxor': {
      eclipseId: 'solar-2027-08-02',
      shortName: '2027 Luxor Eclipse Chase',
      lagDeg: 26,
      spanBeforeMin: 135,
      spanAfterMin: 105,
      stations: [
        'Arabian Sea Approach (C1)',
        "Red Sea Crescent (Baily's Beads)",
        'Luxor Nile Corridor (C2)',
        'Sahara Totality Peak (6m 23s)',
        'Libya–Tunisia Diamond Ring (C3)',
        'Gibraltar Atlantic Exit (C4)',
      ],
    },
    'eclipse-2026-greenland': {
      eclipseId: 'solar-2026-08-12',
      shortName: '2026 Arctic Eclipse Chase',
      lagDeg: 26,
      spanBeforeMin: 130,
      spanAfterMin: 100,
      stations: [
        'North Atlantic Ignition (C1)',
        "Ireland–Faroes Crescent (Beads)",
        'Iceland West Fjords (C2)',
        'East Greenland Corona Peak (2m 18s)',
        'Baffin Bay Diamond Ring (C3)',
        'Cantabria Horizon Exit (C4)',
      ],
    },
    'eclipse-2024-america': {
      eclipseId: 'solar-2024-04-08',
      shortName: '2024 America Eclipse Chase',
      lagDeg: 26,
      spanBeforeMin: 135,
      spanAfterMin: 105,
      stations: [
        'Bahamas & Gulf Approach (C1)',
        "Texas Rim Crescent (Beads)",
        'Rio Grande Umbra Entry (C2)',
        'Durango / Nazas Corona (4m 28s)',
        'Baja California Diamond Ring (C3)',
        'Eastern Pacific Sunset Exit (C4)',
      ],
    },
    'eclipse-1973-concorde': {
      eclipseId: 'solar-1973-06-30',
      shortName: '1973 Sahara Concorde Chase',
      lagDeg: 25,
      spanBeforeMin: 135,
      spanAfterMin: 105,
      stations: [
        'Ethiopian Sky Rendezvous (C1)',
        "Lake Chad Crescent (Beads)",
        'Niger Aïr Mountains (C2)',
        'Concorde 001 Corona Match (7m 04s)',
        'Mauritania Diamond Ring (C3)',
        'Cape Verde Atlantic Exit (C4)',
      ],
    },
  };

  const resolvedId = eclipseMap[subRouteId] ? subRouteId : 'eclipse-2027-luxor';
  const cfg = eclipseMap[resolvedId];
  const entry = ECLIPSES.find((e) => e.id === cfg.eclipseId) ?? ECLIPSES[0];
  const tPeak = Date.parse(entry.utcIso);
  const totalSpanMin = cfg.spanBeforeMin + cfg.spanAfterMin;

  const waypoints: Array<[number, number]> = [];
  const numPts = 48;
  for (let i = 0; i <= numPts; i++) {
    const frac = i / numPts;
    const t = tPeak + (-cfg.spanBeforeMin + frac * totalSpanMin) * 60000;
    const q = astro(t);
    const chaseLon = wrapLon(q.sLon + cfg.lagDeg);
    const chaseLat = Math.max(-72, Math.min(72, q.sLat * 0.72 + entry.lat * 0.28));
    waypoints.push([chaseLon, chaseLat]);
  }
  const totalKm = computePolylineKm(waypoints);
  const syncSpeedKmh = Math.round(totalKm / (totalSpanMin / 60));

  const cpFracs = [0.1, 0.28, 0.48, 0.57, 0.74, 0.92];
  const checkpoints: RaceCheckpointDef[] = cpFracs.map((frac, idx) => {
    const offsetMin = -cfg.spanBeforeMin + frac * totalSpanMin;
    const t = tPeak + offsetMin * 60000;
    const q = astro(t);
    const phaseInfo = computeEclipsePhaseInfo(offsetMin);
    return {
      id: `ecl-cp-${idx + 1}`,
      name: cfg.stations[idx] || phaseInfo.title,
      region: entry.region,
      fact: phaseInfo.desc,
      progress: frac,
      lat: Math.max(-72, Math.min(72, q.sLat * 0.72 + entry.lat * 0.28)),
      lon: wrapLon(q.sLon + cfg.lagDeg),
    };
  });

  return {
    trackId: 'eclipse-chase',
    trackName: cfg.shortName,
    subRouteId: resolvedId,
    subRouteLabel: entry.dateLabel,
    realRecordLabel: `${entry.duration} · ${syncSpeedKmh.toLocaleString('en-US')} km/h Sun-Sync`,
    dayRefLabel: `Chasing Sun ${cfg.lagDeg}° Behind · Matched Solar Speed (${syncSpeedKmh.toLocaleString('en-US')} km/h)`,
    targetTimeSec: 60,
    refSpeedKmh: syncSpeedKmh,
    roadColor: '#a855f7',
    accentColor: '#fde047',
    roadWidthUnits: 6.2,
    waypoints,
    checkpoints,
    totalKm,
    isClosedLoop: false,
    isPlaneRace: true,
    isEclipseChase: true,
    eclipseUtcMs: tPeak,
    eclipseTitle: entry.title,
    eclipseDurationLabel: entry.duration,
    eclipseSpanBeforeMin: cfg.spanBeforeMin,
    eclipseSpanAfterMin: cfg.spanAfterMin,
  };
}

export function buildRaceTrackSpec(
  trackId: RaceTrackId,
  subRouteId?: string
): RaceTrackSpec {
  const meta = getRaceTrackMeta(trackId);
  const subId =
    subRouteId && meta.subRoutes.some((s) => s.id === subRouteId)
      ? subRouteId
      : meta.defaultSubRouteId;
  if (trackId === 'tropics-bus') return buildTropicsBusSpec(subId);
  if (trackId === 'history-wonders') return buildHistoryWondersSpec(subId);
  if (trackId === 'pyramid-circuit') return buildPyramidCircuitSpec(subId);
  if (trackId === 'emergency-flights') return buildEmergencyFlightsSpec(subId);
  if (trackId === 'analemma-africa') return buildAnalemmaAfricaSpec(subId);
  if (trackId === 'eclipse-chase') return buildEclipseChaseSpec(subId);
  if (trackId === 'antarctica-circle') return buildAntarcticaSpec(subId);
  if (trackId === 'continent-circle') return buildContinentCircleSpec(subId);
  if (trackId === 'subsea-trenches') return buildTrenchesSpec(subId);
  if (trackId === 'telecom-cables') return buildCableSpec(subId);
  if (trackId === 'yacht-current') return buildYachtSpec(subId);
  if (trackId === 'river-current') return buildRiverCurrentSpec(subId);
  return buildIssSpec(subId);
}

const CONTINENT_ANCHORS: Array<{
  name: string;
  lat: number;
  lon: number;
}> = [
  { name: 'South America', lat: -22, lon: -60 },
  { name: 'North America', lat: 42, lon: -98 },
  { name: 'Greenland', lat: 72, lon: -42 },
  { name: 'Africa', lat: 4, lon: 21 },
  { name: 'Europe', lat: 49, lon: 14 },
  { name: 'Asia', lat: 36, lon: 92 },
  { name: 'Australia', lat: -25, lon: 134 },
  { name: 'New Zealand', lat: -41, lon: 173 },
  { name: 'Antarctica', lat: -78, lon: 45 },
  { name: 'Pacific Ocean', lat: -10, lon: -145 },
  { name: 'Atlantic Ocean', lat: -15, lon: -22 },
  { name: 'Indian Ocean', lat: -22, lon: 76 },
];

export function describeGeoRegion(lat: number, lon: number): string {
  if (lat <= -60) {
    if (lon >= -75 && lon < -15) return 'Antarctic Peninsula & Weddell Sector';
    if (lon >= -15 && lon < 60) return 'Queen Maud Land (South of Africa)';
    if (lon >= 60 && lon < 145) return 'East Antarctica (South of Indian Ocean & Australia)';
    return 'Ross & Amundsen Sector (South of Pacific & NZ)';
  }
  if (lat >= 59 && lat <= 84 && lon >= -74 && lon <= -11) return 'Greenland & High Arctic Seas';
  if (lat >= -48 && lat <= -33 && lon >= 165 && lon <= 180) return 'New Zealand & Tasman Sea';
  if (lat >= -45 && lat <= -10 && lon >= 110 && lon < 165) return 'Australia & Surrounding Seas';
  if (lat >= -56 && lat <= 13 && lon >= -82 && lon <= -34) return 'South America & Surroundings';
  if (lat > 13 && lat <= 75 && lon >= -168 && lon <= -52) return 'North & Central America';
  if (lat >= -36 && lat <= 37 && lon >= -18 && lon <= 52) return 'Africa & Coastal Seas';
  if (lat > 35 && lat <= 73 && lon >= -12 && lon <= 45) return 'Europe & Mediterranean';
  if (lat > 5 && lat <= 78 && lon > 45 && lon <= 170) return 'Asia & Indo-Pacific Rim';
  if (lon > -70 && lon < 20) return 'Atlantic Ocean';
  if (lon >= 20 && lon <= 120 && lat < 25) return 'Indian Ocean';
  return 'Pacific Ocean';
}

function relativeDirectionLabel(angleDiffDeg: number): string {
  let a = ((angleDiffDeg % 360) + 360) % 360;
  if (a > 180) a -= 360;
  if (Math.abs(a) <= 28) return 'Ahead';
  if (a > 28 && a <= 68) return 'Ahead-Right';
  if (a > 68 && a <= 115) return 'Right';
  if (a < -28 && a >= -68) return 'Ahead-Left';
  if (a < -68 && a >= -115) return 'Left';
  return 'Behind';
}

export function computeVisibleContinents(
  lat: number,
  lon: number,
  fwdPlaneX: number,
  fwdPlaneZ: number,
  globeMode: boolean
): RaceContinentBearing[] {
  const [px, pzDisk] = lonLatToPlaneXY(lon, lat);
  // Note: in EarthEngine 3D disk local coords: x = px, z = -py_plane
  const pLocalX = px;
  const pLocalZ = -pzDisk;
  const fwdAngle = Math.atan2(fwdPlaneX, fwdPlaneZ);

  const results: Array<{
    name: string;
    relativeDir: string;
    distanceKm: number;
    priority: number;
  }> = [];

  for (const anchor of CONTINENT_ANCHORS) {
    const distKm = Math.round(haversineKm(lat, lon, anchor.lat, anchor.lon));
    if (distKm < 350) continue;

    let bearingAngleDeg = 0;
    if (!globeMode) {
      const [ax, ay] = lonLatToPlaneXY(anchor.lon, anchor.lat);
      const aLocalX = ax;
      const aLocalZ = -ay;
      const targetAngle = Math.atan2(aLocalX - pLocalX, aLocalZ - pLocalZ);
      // Cross product sign to determine left vs right relative to forward vector in X-Z plane (Y up)
      // Forward = (fwdPlaneX, fwdPlaneZ). Right = (-fwdPlaneZ, fwdPlaneX)
      const dx = aLocalX - pLocalX;
      const dz = aLocalZ - pLocalZ;
      const rightX = -fwdPlaneZ;
      const rightZ = fwdPlaneX;
      const dotF = dx * fwdPlaneX + dz * fwdPlaneZ;
      const dotR = dx * rightX + dz * rightZ;
      bearingAngleDeg = Math.atan2(dotR, dotF) / RAD_DEG;
      void targetAngle;
      void fwdAngle;
    } else {
      // Standard spherical forward azimuth vs player heading
      const y =
        Math.sin((anchor.lon - lon) * RAD_DEG) *
        Math.cos(anchor.lat * RAD_DEG);
      const x =
        Math.cos(lat * RAD_DEG) * Math.sin(anchor.lat * RAD_DEG) -
        Math.sin(lat * RAD_DEG) *
          Math.cos(anchor.lat * RAD_DEG) *
          Math.cos((anchor.lon - lon) * RAD_DEG);
      const trueAz = Math.atan2(y, x) / RAD_DEG;
      const playerHeadingDeg = Math.atan2(fwdPlaneX, -fwdPlaneZ) / RAD_DEG;
      bearingAngleDeg = trueAz - playerHeadingDeg;
    }

    const dir = relativeDirectionLabel(bearingAngleDeg);
    if (dir === 'Behind') continue;
    const isContinent =
      !anchor.name.includes('Ocean') && anchor.name !== 'Antarctica';
    results.push({
      name: anchor.name,
      relativeDir: dir,
      distanceKm: distKm,
      priority: (isContinent ? 0 : 4000) + distKm,
    });
  }

  results.sort((a, b) => a.priority - b.priority);
  return results.slice(0, 3).map(({ name, relativeDir, distanceKm }) => ({
    name,
    relativeDir,
    distanceKm,
  }));
}
