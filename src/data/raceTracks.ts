import { EARTH_RADIUS_KM, haversineKm, lonLatToPlaneXY, RAD_DEG } from '../engine/astronomy';
import { SUBSEA_CABLES } from './subseaCables';
import { WORLD_RECORD_YACHTS, computeYachtTotalKm } from './yachts';
import {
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
  isCableHighway?: boolean;
  isUnderside?: boolean;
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

export const RACE_TRACK_METAS: RaceTrackMeta[] = [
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

export function buildRaceTrackSpec(
  trackId: RaceTrackId,
  subRouteId?: string
): RaceTrackSpec {
  const meta = getRaceTrackMeta(trackId);
  const subId =
    subRouteId && meta.subRoutes.some((s) => s.id === subRouteId)
      ? subRouteId
      : meta.defaultSubRouteId;
  if (trackId === 'antarctica-circle') return buildAntarcticaSpec(subId);
  if (trackId === 'subsea-trenches') return buildTrenchesSpec(subId);
  if (trackId === 'telecom-cables') return buildCableSpec(subId);
  if (trackId === 'yacht-current') return buildYachtSpec(subId);
  return buildIssSpec(subId);
}

const CONTINENT_ANCHORS: Array<{
  name: string;
  lat: number;
  lon: number;
}> = [
  { name: 'South America', lat: -22, lon: -60 },
  { name: 'North America', lat: 42, lon: -98 },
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
  if (lat >= -56 && lat <= 13 && lon >= -82 && lon <= -34) return 'South America & Surroundings';
  if (lat > 13 && lat <= 75 && lon >= -168 && lon <= -52) return 'North & Central America';
  if (lat >= -36 && lat <= 37 && lon >= -18 && lon <= 52) return 'Africa & Coastal Seas';
  if (lat > 35 && lat <= 72 && lon >= -12 && lon <= 45) return 'Europe & Mediterranean';
  if (lat >= -45 && lat <= -10 && lon >= 110 && lon <= 180) return 'Australia & New Zealand';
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
