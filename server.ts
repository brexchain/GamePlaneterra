import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const CACHE_TTL_MS = 45_000;
const UPSTREAM_TIMEOUT_MS = 4_500;
const MAX_CACHE_ENTRIES = 12;
const MAX_PLANES = 2_400;
const DEFAULT_DIST_NM = 250;

interface HubCoord {
  name: string;
  lat: number;
  lon: number;
}

interface RawAdsbAircraft {
  hex?: unknown;
  flight?: unknown;
  r?: unknown;
  t?: unknown;
  desc?: unknown;
  alt_baro?: unknown;
  gs?: unknown;
  track?: unknown;
  lat?: unknown;
  lon?: unknown;
  squawk?: unknown;
  type?: unknown;
}

interface NormalizedPlane {
  id: string;
  hex: string;
  callsign: string;
  reg: string;
  typeCode: string;
  desc: string;
  origin?: string;
  dest?: string;
  lat: number;
  lon: number;
  altFt: number;
  speedKt: number;
  headingDeg: number;
  squawk: string;
  source: 'global-live' | 'adsb.lol' | 'adsb.fi';
  isLive: true;
}

interface RadarPayload {
  source: string;
  hubsOk: number;
  hubsTotal: number;
  updatedAt: number;
  cached: boolean;
  planes: NormalizedPlane[];
}

interface CacheEntry {
  expiresAt: number;
  payload: RadarPayload;
}

const GLOBAL_HUBS: HubCoord[] = [
  { name: 'Vienna', lat: 48.21, lon: 16.37 },
  { name: 'London', lat: 51.47, lon: -0.45 },
  { name: 'New York', lat: 40.64, lon: -73.78 },
  { name: 'Los Angeles', lat: 33.94, lon: -118.41 },
  { name: 'Mexico City', lat: 19.44, lon: -99.07 },
  { name: 'Sao Paulo', lat: -23.43, lon: -46.47 },
  { name: 'Punta Arenas', lat: -53.00, lon: -70.85 },
  { name: 'Cape Town', lat: -33.97, lon: 18.60 },
  { name: 'Dubai', lat: 25.25, lon: 55.36 },
  { name: 'Singapore', lat: 1.36, lon: 103.99 },
  { name: 'Tokyo', lat: 35.55, lon: 139.78 },
  { name: 'Sydney', lat: -33.95, lon: 151.18 },
  { name: 'Anchorage', lat: 61.17, lon: -149.99 },
  { name: 'Reykjavik', lat: 63.99, lon: -22.61 },
  { name: 'Tromso', lat: 69.68, lon: 18.92 },
];

const GLOBAL_SECTORS: Array<{ name: string; bounds: string }> = [
  { name: 'arc', bounds: '90,62,-180,180' },
  { name: 'eu', bounds: '72,35,-15,45' },
  { name: 'na', bounds: '68,15,-170,-52' },
  { name: 'ea', bounds: '55,-12,92,155' },
  { name: 'me_in', bounds: '42,5,32,95' },
  { name: 'sa', bounds: '15,-58,-85,-32' },
  { name: 'af', bounds: '37,-36,-20,54' },
  { name: 'oc_pac', bounds: '35,-50,110,-120' },
  { name: 'atl', bounds: '68,-40,-60,0' },
  { name: 'sou', bounds: '-12,-90,-180,180' },
];

const IGNORED_TYPES = new Set(['TWR', 'GRND', 'VEH', 'BALL', 'SLEI', 'GLID', 'ULAC', 'DRON']);

const radarCache = new Map<string, CacheEntry>();

function cleanText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function normalizeAircraft(
  raw: RawAdsbAircraft,
  source: 'adsb.lol' | 'adsb.fi'
): NormalizedPlane | null {
  const lat = Number(raw.lat);
  const lon = Number(raw.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;

  const hex = cleanText(raw.hex, 12).toLowerCase();
  if (!hex) return null;

  const reg = cleanText(raw.r, 16);
  const typeCode = cleanText(raw.t, 12);
  if (reg.toUpperCase() === 'TWR' || typeCode.toUpperCase() === 'TWR') {
    return null;
  }

  let altFt = 0;
  let onGround = false;
  if (raw.alt_baro === 'ground') {
    onGround = true;
    altFt = 0;
  } else {
    const parsedAlt = Number(raw.alt_baro);
    altFt = Number.isFinite(parsedAlt) ? Math.max(0, Math.min(85_000, Math.round(parsedAlt))) : 0;
  }

  const parsedGs = Number(raw.gs);
  const speedKt = Number.isFinite(parsedGs) ? Math.max(0, Math.min(1_500, Math.round(parsedGs))) : 0;
  if (onGround && speedKt < 10) return null;

  const parsedTrack = Number(raw.track);
  const headingDeg = Number.isFinite(parsedTrack)
    ? ((parsedTrack % 360) + 360) % 360
    : 0;

  const callsign = cleanText(raw.flight, 16) || reg || hex.toUpperCase();
  const desc = cleanText(raw.desc, 48);
  const squawk = cleanText(raw.squawk, 8);

  return {
    id: `live:${hex}`,
    hex,
    callsign,
    reg,
    typeCode,
    desc,
    lat,
    lon,
    altFt,
    speedKt,
    headingDeg,
    squawk,
    source,
    isLive: true,
  };
}

async function fetchHubAircraft(hub: HubCoord): Promise<{
  ok: boolean;
  source: 'adsb.lol' | 'adsb.fi' | null;
  planes: NormalizedPlane[];
}> {
  const latStr = hub.lat.toFixed(2);
  const lonStr = hub.lon.toFixed(2);
  const urls: Array<{ source: 'adsb.lol' | 'adsb.fi'; url: string }> = [
    {
      source: 'adsb.lol',
      url: `https://api.adsb.lol/v2/lat/${latStr}/lon/${lonStr}/dist/${DEFAULT_DIST_NM}`,
    },
    {
      source: 'adsb.fi',
      url: `https://opendata.adsb.fi/api/v3/lat/${latStr}/lon/${lonStr}/dist/${DEFAULT_DIST_NM}`,
    },
  ];

  for (const target of urls) {
    try {
      const resp = await fetch(target.url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'User-Agent': 'EarthExplorerFlightRadar/1.0',
        },
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      });
      if (!resp.ok) continue;
      const body = (await resp.json()) as { ac?: unknown; aircraft?: unknown };
      const list = Array.isArray(body.ac)
        ? body.ac
        : Array.isArray(body.aircraft)
          ? body.aircraft
          : [];
      const planes: NormalizedPlane[] = [];
      for (const item of list) {
        if (item && typeof item === 'object') {
          const norm = normalizeAircraft(item as RawAdsbAircraft, target.source);
          if (norm) planes.push(norm);
        }
      }
      return { ok: true, source: target.source, planes };
    } catch {
      // Try next fallback provider for this hub
    }
  }

  return { ok: false, source: null, planes: [] };
}

function normalizeGlobalEntry(arr: unknown[]): NormalizedPlane | null {
  if (arr.length < 15) return null;
  const lat = Number(arr[1]);
  const lon = Number(arr[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;

  const onGround = Number(arr[14]) === 1;
  const altRaw = Number(arr[4]);
  const altFt = Number.isFinite(altRaw) ? Math.max(0, Math.min(60_000, Math.round(altRaw))) : 0;
  const speedRaw = Number(arr[5]);
  const speedKt = Number.isFinite(speedRaw) ? Math.max(0, Math.min(900, Math.round(speedRaw))) : 0;
  if (onGround || altFt < 100 || speedKt < 40) return null;

  const typeCode = cleanText(arr[8], 12).toUpperCase();
  if (IGNORED_TYPES.has(typeCode)) return null;

  const hex = cleanText(arr[0], 12).toLowerCase();
  if (!hex) return null;

  const trackRaw = Number(arr[3]);
  const headingDeg = Number.isFinite(trackRaw) ? ((trackRaw % 360) + 360) % 360 : 0;
  const reg = cleanText(arr[9], 16);
  const squawk = cleanText(arr[6], 8);
  const origin = cleanText(arr[11], 6).toUpperCase() || undefined;
  const dest = cleanText(arr[12], 6).toUpperCase() || undefined;
  const flightNo = cleanText(arr[13], 16);
  const callsignRaw = cleanText(arr[16], 16);
  const callsign = callsignRaw || flightNo || reg || hex.toUpperCase();

  return {
    id: `live:${hex}`,
    hex,
    callsign,
    reg,
    typeCode,
    desc: origin && dest ? `${origin} → ${dest}` : '',
    origin,
    dest,
    lat,
    lon,
    altFt,
    speedKt,
    headingDeg,
    squawk,
    source: 'global-live',
    isLive: true,
  };
}

async function fetchGlobalSector(bounds: string): Promise<NormalizedPlane[]> {
  const url =
    `https://data-cloud.flightradar24.com/zones/fcgi/feed.js` +
    `?faa=1&satellite=1&mlat=1&flarm=1&adsb=1&gnd=0&air=1&vehicles=0&estimated=0&maxage=14400&gliders=0&stats=0` +
    `&bounds=${encodeURIComponent(bounds)}`;
  const resp = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      'User-Agent': 'Mozilla/5.0 (compatible; EarthExplorerRadar/1.0)',
    },
    signal: AbortSignal.timeout(6_000),
  });
  if (!resp.ok) throw new Error(`sector HTTP ${resp.status}`);
  const data = (await resp.json()) as Record<string, unknown>;
  const planes: NormalizedPlane[] = [];
  for (const val of Object.values(data)) {
    if (!Array.isArray(val)) continue;
    const norm = normalizeGlobalEntry(val);
    if (norm) planes.push(norm);
  }
  return planes;
}

function setCache(key: string, payload: RadarPayload) {
  if (radarCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = radarCache.keys().next().value;
    if (oldestKey !== undefined) radarCache.delete(oldestKey);
  }
  radarCache.set(key, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    payload,
  });
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  app.get('/api/flight-radar', async (req: Request, res: Response) => {
    try {
      const rawLat = req.query.lat;
      const rawLon = req.query.lon;
      let focusHub: HubCoord | null = null;
      let cacheKey = 'global';

      if (rawLat !== undefined && rawLon !== undefined) {
        const lat = Number(rawLat);
        const lon = Number(rawLon);
        if (Number.isFinite(lat) && Number.isFinite(lon)) {
          const clampedLat = Math.max(-90, Math.min(90, lat));
          const clampedLon = Math.max(-180, Math.min(180, lon));
          focusHub = {
            name: 'Focus',
            lat: clampedLat,
            lon: clampedLon,
          };
          cacheKey = `global:${Math.round(clampedLat / 5) * 5}:${Math.round(clampedLon / 5) * 5}`;
        }
      }

      const cached = radarCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        res.setHeader('Cache-Control', 'public, max-age=15');
        res.json({ ...cached.payload, cached: true });
        return;
      }

      const dedup = new Map<string, NormalizedPlane>();
      let hubsOk = 0;
      let usedGlobal = false;
      let usedLol = false;
      let usedFi = false;

      // Primary: worldwide 10-sector real-time feed covering every continent, ocean, polar track & altitude band
      const sectorTargets = focusHub
        ? [
            {
              name: 'focus',
              bounds: [
                Math.min(90, focusHub.lat + 14).toFixed(2),
                Math.max(-90, focusHub.lat - 14).toFixed(2),
                Math.max(-180, focusHub.lon - 22).toFixed(2),
                Math.min(180, focusHub.lon + 22).toFixed(2),
              ].join(','),
            },
            ...GLOBAL_SECTORS,
          ]
        : GLOBAL_SECTORS;

      const sectorResults = await Promise.allSettled(
        sectorTargets.map((s) => fetchGlobalSector(s.bounds))
      );
      const sectorBuckets: NormalizedPlane[][] = [];
      for (const result of sectorResults) {
        if (result.status !== 'fulfilled' || result.value.length === 0) continue;
        hubsOk += 1;
        usedGlobal = true;
        // Sample across altitudes inside each region so climbouts, regional flights, and high cruisers all appear
        const bucket = result.value;
        const interleavedBucket: NormalizedPlane[] = [];
        const step = Math.max(1, Math.floor(bucket.length / 260));
        for (let offset = 0; offset < step; offset++) {
          for (let j = offset; j < bucket.length; j += step) {
            interleavedBucket.push(bucket[j]);
          }
        }
        sectorBuckets.push(interleavedBucket);
      }

      if (usedGlobal) {
        // Round-robin interleave across all sectors so no continent or ocean dominates the 2,400 plane budget
        const cursors = new Array<number>(sectorBuckets.length).fill(0);
        let addedInPass = true;
        while (dedup.size < MAX_PLANES && addedInPass) {
          addedInPass = false;
          for (let b = 0; b < sectorBuckets.length && dedup.size < MAX_PLANES; b++) {
            const list = sectorBuckets[b];
            while (cursors[b] < list.length) {
              const p = list[cursors[b]++];
              if (!dedup.has(p.hex)) {
                dedup.set(p.hex, p);
                addedInPass = true;
                break;
              }
            }
          }
        }
      }

      // Fallback to ADS-B hub circles only if the worldwide sector feed is unavailable or empty
      if (dedup.size < 40) {
        const hubs = focusHub ? [...GLOBAL_HUBS, focusHub] : GLOBAL_HUBS;
        const results = await Promise.allSettled(hubs.map((h) => fetchHubAircraft(h)));
        hubsOk = 0;
        for (const result of results) {
          if (result.status !== 'fulfilled' || !result.value.ok) continue;
          hubsOk += 1;
          if (result.value.source === 'adsb.lol') usedLol = true;
          if (result.value.source === 'adsb.fi') usedFi = true;
          for (const p of result.value.planes) {
            if (!dedup.has(p.hex)) {
              dedup.set(p.hex, p);
            } else if (!dedup.get(p.hex)?.desc && p.desc) {
              dedup.set(p.hex, p);
            }
          }
        }
      }

      const planes = Array.from(dedup.values()).slice(0, MAX_PLANES);

      const source = usedGlobal
        ? 'global ADS-B'
        : usedLol && usedFi
          ? 'adsb.lol + adsb.fi'
          : usedLol
            ? 'adsb.lol'
            : usedFi
              ? 'adsb.fi'
              : 'unavailable';

      const payload: RadarPayload = {
        source,
        hubsOk,
        hubsTotal: usedGlobal ? sectorTargets.length : (focusHub ? GLOBAL_HUBS.length + 1 : GLOBAL_HUBS.length),
        updatedAt: Date.now(),
        cached: false,
        planes,
      };

      if (hubsOk > 0) {
        setCache(cacheKey, payload);
      }

      res.setHeader('Cache-Control', 'public, max-age=15');
      res.json(payload);
    } catch {
      res.status(502).json({
        source: 'unavailable',
        hubsOk: 0,
        hubsTotal: GLOBAL_HUBS.length,
        updatedAt: Date.now(),
        cached: false,
        planes: [],
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexPath = path.join(distDir, 'index.html');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(indexPath);
      });
    }
  }

  app.listen(PORT, HOST, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err: unknown) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
