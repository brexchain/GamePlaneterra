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
const MAX_PLANES = 1_500;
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
  lat: number;
  lon: number;
  altFt: number;
  speedKt: number;
  headingDeg: number;
  squawk: string;
  source: 'adsb.lol' | 'adsb.fi';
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
];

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

      const hubs = focusHub ? [...GLOBAL_HUBS, focusHub] : GLOBAL_HUBS;
      const results = await Promise.allSettled(hubs.map((h) => fetchHubAircraft(h)));

      const dedup = new Map<string, NormalizedPlane>();
      let hubsOk = 0;
      let usedLol = false;
      let usedFi = false;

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

      const allPlanes = Array.from(dedup.values());
      // Prioritize airborne aircraft with valid speed/altitude when capping payload
      allPlanes.sort((a, b) => (b.altFt > 0 ? 1 : 0) - (a.altFt > 0 ? 1 : 0) || b.altFt - a.altFt);
      const planes = allPlanes.slice(0, MAX_PLANES);

      const source =
        usedLol && usedFi
          ? 'adsb.lol + adsb.fi'
          : usedLol
            ? 'adsb.lol'
            : usedFi
              ? 'adsb.fi'
              : 'unavailable';

      const payload: RadarPayload = {
        source,
        hubsOk,
        hubsTotal: hubs.length,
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
