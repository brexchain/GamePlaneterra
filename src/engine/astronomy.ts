import * as THREE from 'three';
import {
  DEFAULT_DOME_CONVEXITY,
  DEFAULT_DOME_HEIGHT,
  solveDomeCausticFocus,
} from './domeRaytracer';

export const RAD_DEG = Math.PI / 180;
export const TILE_Z = 4;
export const MERC_W = 256 * Math.pow(2, TILE_Z);
export const PLANE_W = 2000;
export const DISK_RAD = 1000;
export const EARTH_RADIUS_M = 6371008;
export const EARTH_RADIUS_KM = 6371.008;
export const M_PER_UNIT = (Math.PI * EARTH_RADIUS_M) / DISK_RAD;

export const HSUN = 240;
export const HMOON = 200;

export const NPC_MOON_AGL_M = Math.round(HMOON * M_PER_UNIT); // ~4,003 km (exact Moon orbit height)
export const NPC_SUN_AGL_M = Math.round(HSUN * M_PER_UNIT); // ~4,804 km (exact Sun orbit height)
export const NPC_MAX_AGL_M = 6_000_000; // 6,000 km (above Sun & Moon dome)

export function aglToSliderValue(aglM: number): number {
  const a = Math.max(0, Math.min(NPC_MAX_AGL_M, aglM));
  if (a <= 12000) return Math.round(Math.sqrt(a / 12000) * 350);
  if (a <= 400000) {
    const t = (Math.log(a) - Math.log(12000)) / (Math.log(400000) - Math.log(12000));
    return Math.round(350 + t * 300);
  }
  const t = (Math.log(a) - Math.log(400000)) / (Math.log(NPC_MAX_AGL_M) - Math.log(400000));
  return Math.round(650 + t * 350);
}

export function sliderValueToAgl(val: number): number {
  const v = Math.max(0, Math.min(1000, val));
  if (v <= 350) {
    const t = v / 350;
    return Math.round(12000 * t * t);
  }
  if (v <= 650) {
    const t = (v - 350) / 300;
    const raw = Math.exp(Math.log(12000) + t * (Math.log(400000) - Math.log(12000)));
    return raw >= 100000 ? Math.round(raw / 1000) * 1000 : Math.round(raw / 100) * 100;
  }
  const t = (v - 650) / 350;
  const raw = Math.exp(Math.log(400000) + t * (Math.log(NPC_MAX_AGL_M) - Math.log(400000)));
  return Math.round(raw / 1000) * 1000;
}

export function formatAglDistance(aglM: number): string {
  if (aglM >= 10000) return `${Math.round(aglM / 1000).toLocaleString('en-US')} km`;
  if (aglM >= 1000) {
    const km = aglM / 1000;
    return `${km % 1 === 0 ? km.toFixed(0) : km.toFixed(1)} km`;
  }
  return `${Math.round(aglM).toLocaleString('en-US')} m`;
}

export const SUN_DIST = 7.474e6;
export const SUN_RADIUS = 34759;
export const MOON_DIST = 19205;
export const MOON_RADIUS = 86.8;

export const SYNODIC_MONTH_DAYS = 29.530588853;

export interface AstroSnapshot {
  sLat: number;
  sLon: number;
  mLat: number;
  mLon: number;
  e: number;
  waxing: boolean;
  k: number;
  elongDeg: number;
  lunarAgeDays: number;
}

export function normLon(a: number): number {
  return (((a % 360) + 540) % 360) - 180;
}

export function astro(tMs: number): AstroSnapshot {
  const d = (tMs - Date.UTC(2000, 0, 1, 12)) / 864e5;
  const gmst = 280.46061837 + 360.98564736629 * d;
  const eps = (23.439 - 4e-7 * d) * RAD_DEG;

  const eq = (l: number, b: number) => {
    const x = Math.cos(b) * Math.cos(l);
    const y = Math.cos(b) * Math.sin(l) * Math.cos(eps) - Math.sin(b) * Math.sin(eps);
    const z = Math.cos(b) * Math.sin(l) * Math.sin(eps) + Math.sin(b) * Math.cos(eps);
    return { ra: Math.atan2(y, x) / RAD_DEG, dec: Math.asin(z) / RAD_DEG };
  };

  const g = (357.528 + 0.9856003 * d) * RAD_DEG;
  const lam = (280.46 + 0.9856474 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD_DEG;
  const S = eq(lam, 0);

  const M = (134.963 + 13.064993 * d) * RAD_DEG;
  const F = (93.272 + 13.22935 * d) * RAD_DEG;
  const D = (297.850192 + 12.190749 * d) * RAD_DEG;
  const ml =
    (218.316 +
      13.176396 * d +
      6.289 * Math.sin(M) +
      1.274 * Math.sin(2 * D - M) +
      0.658 * Math.sin(2 * D) +
      0.214 * Math.sin(2 * M) -
      0.186 * Math.sin(g) -
      0.059 * Math.sin(2 * D - 2 * M)) *
    RAD_DEG;
  const mb =
    (5.128 * Math.sin(F) +
      0.281 * Math.sin(M + F) +
      0.278 * Math.sin(M - F) +
      0.173 * Math.sin(2 * D - F) +
      0.055 * Math.sin(2 * D - M + F) +
      0.046 * Math.sin(2 * D - M - F)) *
    RAD_DEG;
  const Mo = eq(ml, mb);
  const e = Math.acos(Math.max(-1, Math.min(1, Math.cos(mb) * Math.cos(ml - lam))));
  const elongDeg = ((((ml - lam) / RAD_DEG) % 360) + 360) % 360;

  return {
    sLat: S.dec,
    sLon: normLon(S.ra - gmst),
    mLat: Mo.dec,
    mLon: normLon(Mo.ra - gmst),
    e,
    waxing: Math.sin(ml - lam) > 0,
    k: (1 - Math.cos(e)) / 2,
    elongDeg,
    lunarAgeDays: (elongDeg / 360) * SYNODIC_MONTH_DAYS,
  };
}

export function findLunarPhaseTime(refMs: number, targetElongDeg: number): number {
  let t = refMs;
  for (let i = 0; i < 8; i++) {
    const cur = astro(t).elongDeg;
    const diff = (((targetElongDeg - cur) % 360) + 540) % 360 - 180;
    t += (diff / 12.190749) * 864e5;
  }
  return t;
}

export function azAlt(
  lat: number,
  lon: number,
  dec: number,
  subLon: number
): { alt: number; az: number } {
  const f = lat * RAD_DEG;
  const d = dec * RAD_DEG;
  const H = (lon - subLon) * RAD_DEG;
  const sinAlt = Math.max(-1, Math.min(1, Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H)));
  const alt = Math.asin(sinAlt);
  const az = Math.atan2(
    -Math.sin(H) * Math.cos(d),
    Math.sin(d) * Math.cos(f) - Math.cos(d) * Math.sin(f) * Math.cos(H)
  );
  return { alt: alt / RAD_DEG, az: ((az / RAD_DEG) + 360) % 360 };
}

export function phaseName(k: number, waxing: boolean): string {
  if (k < 0.03) return 'New moon';
  if (k > 0.97) return 'Full moon';
  if (k < 0.47) return waxing ? 'Waxing crescent' : 'Waning crescent';
  if (k < 0.53) return waxing ? 'First quarter' : 'Last quarter';
  return waxing ? 'Waxing gibbous' : 'Waning gibbous';
}

export function lonLatToPlaneXY(lon: number, lat: number): [number, number] {
  const r = ((90 - lat) / 180) * DISK_RAD;
  return [r * Math.sin(lon * RAD_DEG), -r * Math.cos(lon * RAD_DEG)];
}

export function planeXYToLonLat(px: number, py: number): [number, number] {
  const r = Math.hypot(px, py);
  const lat = 90 - (r / DISK_RAD) * 180;
  const lon = r < 1e-5 ? 0 : Math.atan2(px, -py) / RAD_DEG;
  return [lon, Math.max(-89.95, Math.min(89.95, lat))];
}

export function gpos(lon: number, lat: number, h: number, out = new THREE.Vector3()): THREE.Vector3 {
  const r = ((90 - lat) / 180) * DISK_RAD;
  return out.set(r * Math.sin(lon * RAD_DEG), h, r * Math.cos(lon * RAD_DEG));
}

export function sphDir(lat: number, lon: number, out = new THREE.Vector3()): THREE.Vector3 {
  const c = Math.cos(lat * RAD_DEG);
  return out.set(
    c * Math.sin(lon * RAD_DEG),
    Math.sin(lat * RAD_DEG),
    c * Math.cos(lon * RAD_DEG)
  );
}

export function morphPos(
  s: number,
  lon: number,
  hh: number,
  gK: number,
  gY: number,
  out = new THREE.Vector3()
): THREE.Vector3 {
  const safeH = Number.isFinite(hh) ? hh : 0;
  const safeS = Number.isFinite(s) ? s : 0;
  const hx = Math.sin(lon * RAD_DEG);
  const hz = Math.cos(lon * RAD_DEG);
  const th = gK * safeS;
  const horiz = gK < 1e-5 ? safeS : Math.sin(th) / gK;
  const vert = gK < 1e-5 ? 0 : (Math.cos(th) - 1) / gK;
  return out.set(
    horiz * hx + Math.sin(th) * hx * safeH,
    vert + gY + Math.cos(th) * safeH,
    horiz * hz + Math.sin(th) * hz * safeH
  );
}

export function morphNormal(
  s: number,
  lon: number,
  gK: number,
  out = new THREE.Vector3()
): THREE.Vector3 {
  const hx = Math.sin(lon * RAD_DEG);
  const hz = Math.cos(lon * RAD_DEG);
  const th = gK * s;
  return out.set(Math.sin(th) * hx, Math.cos(th), Math.sin(th) * hz).normalize();
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = (lat2 - lat1) * RAD_DEG;
  const dLon = (lon2 - lon1) * RAD_DEG;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * RAD_DEG) * Math.cos(lat2 * RAD_DEG) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

export const DEFAULT_WIREFRAME_COLOR = '#ffffff';

export const WIREFRAME_COLOR_SWATCHES: ReadonlyArray<{ hex: string; label: string }> = [
  { hex: '#ffffff', label: 'White' },
  { hex: '#d99b43', label: 'Gold' },
  { hex: '#38bdf8', label: 'Cyan' },
  { hex: '#34d399', label: 'Emerald' },
];

export const MIN_WARP_SPS = 3600; // 1 hour / sec
export const MAX_WARP_SPS = 31557600000; // 1,000 years / sec (365.25d * 86400s * 1000)
const WARP_LOG_SPAN = Math.log(MAX_WARP_SPS / MIN_WARP_SPS);

export function warpSpeedFromRatio(ratio01: number): number {
  const t = Math.max(0, Math.min(1, ratio01));
  return Math.round(MIN_WARP_SPS * Math.exp(t * WARP_LOG_SPAN));
}

export function ratioFromWarpSpeed(speedMag: number): number {
  const clamped = Math.max(MIN_WARP_SPS, Math.min(MAX_WARP_SPS, Math.abs(speedMag) || MIN_WARP_SPS));
  return Math.log(clamped / MIN_WARP_SPS) / WARP_LOG_SPAN;
}

export const OMEGA_MOON_REL_DEG_PER_DAY = 360.98564736629 - 13.176396;
export const LUNAR_DAY_MS = 864e5 * (360 / OMEGA_MOON_REL_DEG_PER_DAY);

export function formatTimeSpeedLabel(
  sps: number,
  dir: 1 | -1 = 1,
  anaMode: boolean | 'sun' | 'moon' = false
): string {
  if (anaMode === 'moon') return dir < 0 ? '◀ −24h50m (Moon)' : '▶ +24h50m (Moon)';
  if (anaMode) return dir < 0 ? '◀ −1d/step (Ana)' : '▶ +1d/step (Ana)';
  if (sps === 0) return 'Paused';
  const abs = Math.abs(sps);
  const arrow = dir < 0 ? '◀ −' : '▶ ';
  if (abs < 60) return `${arrow}${Math.round(abs)}×`;
  if (abs < 3600) return `${arrow}${(abs / 60).toFixed(abs < 600 ? 1 : 0)}m/s`;
  if (abs < 86400) {
    const h = abs / 3600;
    return `${arrow}${h >= 10 ? Math.round(h) : h.toFixed(1)}h/s`;
  }
  if (abs < 2592000) {
    const d = abs / 86400;
    return `${arrow}${d >= 10 ? Math.round(d) : d.toFixed(1)}d/s`;
  }
  if (abs < 31557600) {
    const mo = abs / 2592000;
    return `${arrow}${mo >= 10 ? Math.round(mo) : mo.toFixed(1)}mo/s`;
  }
  const y = abs / 31557600;
  return `${arrow}${y >= 10 ? Math.round(y).toLocaleString('en-US') : y.toFixed(1)}y/s`;
}

export function utcYearStartMs(year: number): number {
  const d = new Date(0);
  d.setUTCFullYear(year, 0, 1);
  d.setUTCHours(0, 0, 0, 0);
  return d.getTime();
}

export function formatSimUtc(ms: number): {
  year: number;
  dateDisplay: string;
  timeDisplay: string;
  inputDateValue: string;
  fullUtc: string;
} {
  const safeMs = Math.max(-7.5e15, Math.min(7.5e15, Number.isFinite(ms) ? ms : Date.now()));
  const dt = new Date(safeMs);
  const year = dt.getUTCFullYear();
  const mo = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dy = String(dt.getUTCDate()).padStart(2, '0');
  const hh = String(dt.getUTCHours()).padStart(2, '0');
  const mm = String(dt.getUTCMinutes()).padStart(2, '0');
  const absYr = Math.abs(year);
  const yearLabel =
    year < 0
      ? `${absYr.toLocaleString('en-US')} BCE`
      : year >= 10000
        ? `${year.toLocaleString('en-US')}`
        : String(year).padStart(4, '0');
  const dateDisplay = `${yearLabel}-${mo}-${dy}`;
  const timeDisplay = `${hh}:${mm} UTC`;
  const clampedInputYear = Math.max(1800, Math.min(2200, year));
  const inputDateValue = `${String(clampedInputYear).padStart(4, '0')}-${mo}-${dy}`;
  return {
    year,
    dateDisplay,
    timeDisplay,
    inputDateValue,
    fullUtc: `${dateDisplay} ${timeDisplay}`,
  };
}

export interface VitaminDInfo {
  obsShadowRatio: number;
  vitDActive: boolean;
  vitDRatePct: number;
  vitDWindowLabel: string;
}

/**
 * Shadow rule for UVB / Vitamin D synthesis:
 * When the Sun altitude is >= 45 deg, the ground shadow length (1 / tan(alt))
 * is shorter than or equal to the Lighthouse NPC height (ratio <= 1.0),
 * enabling skin UVB Vitamin D synthesis.
 */
export function computeVitaminDInfo(obsSunAltDeg: number): VitaminDInfo {
  if (!Number.isFinite(obsSunAltDeg) || obsSunAltDeg <= 0.1) {
    return {
      obsShadowRatio: 99,
      vitDActive: false,
      vitDRatePct: 0,
      vitDWindowLabel: 'Night · No Sunlight',
    };
  }
  const rad = Math.min(89.6, obsSunAltDeg) * RAD_DEG;
  const ratio = Math.min(99, 1 / Math.max(0.01, Math.tan(rad)));
  if (ratio <= 1.0001 || obsSunAltDeg >= 45) {
    const pct = Math.round(15 + 85 * Math.min(1, Math.max(0, (obsSunAltDeg - 45) / 45)));
    return {
      obsShadowRatio: Number(ratio.toFixed(2)),
      vitDActive: true,
      vitDRatePct: pct,
      vitDWindowLabel: `Vit-D Active (${pct}%) · Shadow ${ratio.toFixed(2)}× ≤ NPC`,
    };
  }
  return {
    obsShadowRatio: Number(ratio.toFixed(2)),
    vitDActive: false,
    vitDRatePct: 0,
    vitDWindowLabel: `No Vit-D · Shadow ${ratio.toFixed(1)}× > NPC`,
  };
}

function normLonWrap(lon: number): number {
  let x = lon;
  while (x > 180) x -= 360;
  while (x < -180) x += 360;
  return x;
}

/**
 * Finds the exact UTC timestamp of local solar noon (minimum |sLon - obsLon|)
 * on either the current date or the observer's summer solstice peak date.
 */
export function findLocalSolarNoonMs(
  obsLatDeg: number,
  obsLonDeg: number,
  simTimeMs: number,
  summerPeak = false
): number {
  const baseDate = new Date(simTimeMs);
  let targetDayMs = Date.UTC(
    baseDate.getUTCFullYear(),
    baseDate.getUTCMonth(),
    baseDate.getUTCDate(),
    0,
    0,
    0,
    0
  );
  if (summerPeak) {
    const ev = computeAnalemmaTropicEvents(baseDate.getUTCFullYear());
    const solMs = obsLatDeg >= 0 ? ev.cancerMs : ev.capricornMs;
    const sd = new Date(solMs);
    targetDayMs = Date.UTC(sd.getUTCFullYear(), sd.getUTCMonth(), sd.getUTCDate(), 0, 0, 0, 0);
  }
  const approxNoonOffsetHrs = 12 - obsLonDeg / 15;
  const centerMs = targetDayMs + approxNoonOffsetHrs * 3600000;
  let bestT = centerMs;
  let bestDiff = 999;
  for (let m = -90; m <= 90; m += 2) {
    const t = centerMs + m * 60000;
    const diff = Math.abs(normLonWrap(astro(t).sLon - obsLonDeg));
    if (diff < bestDiff) {
      bestDiff = diff;
      bestT = t;
    }
  }
  for (let s = -120; s <= 120; s += 5) {
    const t = bestT + s * 1000;
    const diff = Math.abs(normLonWrap(astro(t).sLon - obsLonDeg));
    if (diff < bestDiff) {
      bestDiff = diff;
      bestT = t;
    }
  }
  return bestT;
}

export interface AnalemmaTropicEvents {
  year: number;
  vernalMs: number;
  cancerMs: number;
  autumnMs: number;
  capricornMs: number;
  vernalLabel: string;
  cancerLabel: string;
  autumnLabel: string;
  capricornLabel: string;
}

const TROPIC_EVENT_CACHE = new Map<number, AnalemmaTropicEvents>();
const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function fmtShortDate(ms: number): string {
  const d = new Date(ms);
  return `${MONTH_ABBR[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2, '0')}`;
}

export function computeAnalemmaTropicEvents(year: number): AnalemmaTropicEvents {
  const cached = TROPIC_EVENT_CACHE.get(year);
  if (cached) return cached;

  const yStart = utcYearStartMs(year);
  const refineExtremum = (approxMs: number, findMax: boolean) => {
    let bestT = approxMs;
    let bestV = findMax ? -999 : 999;
    for (let h = -72; h <= 72; h += 2) {
      const t = approxMs + h * 3600000;
      const lat = astro(t).sLat;
      if ((findMax && lat > bestV) || (!findMax && lat < bestV)) {
        bestV = lat;
        bestT = t;
      }
    }
    return bestT;
  };
  const refineZero = (approxMs: number) => {
    let lo = approxMs - 48 * 3600000;
    let hi = approxMs + 48 * 3600000;
    const loLat = astro(lo).sLat;
    for (let i = 0; i < 18; i++) {
      const mid = 0.5 * (lo + hi);
      const midLat = astro(mid).sLat;
      if ((loLat <= 0 && midLat <= 0) || (loLat >= 0 && midLat >= 0)) lo = mid;
      else hi = mid;
    }
    return 0.5 * (lo + hi);
  };

  const vernalMs = refineZero(yStart + 79 * 864e5);
  const cancerMs = refineExtremum(yStart + 171 * 864e5, true);
  const autumnMs = refineZero(yStart + 265 * 864e5);
  const capricornMs = refineExtremum(yStart + 355 * 864e5, false);

  const out: AnalemmaTropicEvents = {
    year,
    vernalMs,
    cancerMs,
    autumnMs,
    capricornMs,
    vernalLabel: fmtShortDate(vernalMs),
    cancerLabel: fmtShortDate(cancerMs),
    autumnLabel: fmtShortDate(autumnMs),
    capricornLabel: fmtShortDate(capricornMs),
  };
  if (TROPIC_EVENT_CACHE.size > 40) TROPIC_EVENT_CACHE.clear();
  TROPIC_EVENT_CACHE.set(year, out);
  return out;
}

export interface AnalemmaTropicState {
  phaseLabel: string;
  flashKind: 'cancer' | 'equinox' | 'capricorn' | null;
  flashDateLabel: string | null;
  events: AnalemmaTropicEvents;
}

export function computeAnalemmaTropicState(
  simTimeMs: number,
  sLatDeg: number
): AnalemmaTropicState {
  const year = new Date(simTimeMs).getUTCFullYear();
  const ev = computeAnalemmaTropicEvents(year);
  const nextLat = astro(simTimeMs + 432e5).sLat;
  const headingNorth = nextLat >= sLatDeg;

  const cancerDistDays = Math.abs(simTimeMs - ev.cancerMs) / 864e5;
  const capricornDistDays = Math.abs(simTimeMs - ev.capricornMs) / 864e5;
  const vernalDistDays = Math.abs(simTimeMs - ev.vernalMs) / 864e5;
  const autumnDistDays = Math.abs(simTimeMs - ev.autumnMs) / 864e5;

  if (cancerDistDays <= 3.5 || sLatDeg >= 23.22) {
    return {
      phaseLabel: `Tropic of Cancer Turn · ${ev.cancerLabel}`,
      flashKind: 'cancer',
      flashDateLabel: `${ev.cancerLabel}, ${year} · Tropic of Cancer Turn (+23.4°N)`,
      events: ev,
    };
  }
  if (capricornDistDays <= 3.5 || sLatDeg <= -23.22) {
    return {
      phaseLabel: `Tropic of Capricorn Turn · ${ev.capricornLabel}`,
      flashKind: 'capricorn',
      flashDateLabel: `${ev.capricornLabel}, ${year} · Tropic of Capricorn Turn (−23.4°S)`,
      events: ev,
    };
  }
  if (vernalDistDays <= 3.0 || (Math.abs(sLatDeg) <= 1.2 && headingNorth)) {
    return {
      phaseLabel: `Equinox Equator Crossing · ${ev.vernalLabel}`,
      flashKind: 'equinox',
      flashDateLabel: `${ev.vernalLabel}, ${year} · Equator Equinox Crossing (0° ↑ North)`,
      events: ev,
    };
  }
  if (autumnDistDays <= 3.0 || (Math.abs(sLatDeg) <= 1.2 && !headingNorth)) {
    return {
      phaseLabel: `Equinox Equator Crossing · ${ev.autumnLabel}`,
      flashKind: 'equinox',
      flashDateLabel: `${ev.autumnLabel}, ${year} · Equator Equinox Crossing (0° ↓ South)`,
      events: ev,
    };
  }
  return {
    phaseLabel: headingNorth
      ? `Northbound → Cancer (${sLatDeg.toFixed(1)}°)`
      : `Southbound → Capricorn (${sLatDeg.toFixed(1)}°)`,
    flashKind: null,
    flashDateLabel: null,
    events: ev,
  };
}

export const UNION_GLACIER_LAT = -79.77;
export const UNION_GLACIER_LON = -83.27;
export const TFE_EVENT_UTC_MS = Date.UTC(2024, 11, 14, 6, 0, 0); // Dec 14, 2024 06:00 UTC (Southern Midnight Sun)

export interface FlatDiskSightline {
  azDeg: number;
  elevDeg: number;
  bendDeltaAzDeg: number;
  horizDistUnits: number;
  flatDistKm: number;
}

export function computeFlatDiskSightline(
  obsLat: number,
  obsLon: number,
  targetX: number,
  targetY: number,
  targetZ: number,
  observedAzDeg?: number
): FlatDiskSightline {
  const obsPos = gpos(obsLon, obsLat, 0);
  const r = Math.hypot(obsPos.x, obsPos.z) || 1;
  const nX = -obsPos.x / r;
  const nZ = -obsPos.z / r;
  const eX = obsPos.z / r;
  const eZ = -obsPos.x / r;
  const dx = targetX - obsPos.x;
  const dy = targetY - obsPos.y;
  const dz = targetZ - obsPos.z;
  const nComp = dx * nX + dz * nZ;
  const eComp = dx * eX + dz * eZ;
  const horizDistUnits = Math.hypot(dx, dz);
  const azDeg = ((Math.atan2(eComp, nComp) / RAD_DEG) + 360) % 360;
  const elevDeg = Math.atan2(dy, horizDistUnits) / RAD_DEG;
  const bendDeltaAzDeg =
    observedAzDeg !== undefined ? normLon(observedAzDeg - azDeg) : 0;
  const flatDistKm = Math.round((horizDistUnits * M_PER_UNIT) / 1000);
  return { azDeg, elevDeg, bendDeltaAzDeg, horizDistUnits, flatDistKm };
}

export interface TfeUnionTelemetry {
  obsSunAz: number;
  obsSunAlt: number;
  flatSunAz: number;
  flatSunAlt: number;
  flatDistKm: number;
  cuspAz: number;
  cuspAlt: number;
  outerHotspotAz: number;
  outerHotspotAlt: number;
  outerHotspotDistKm: number;
  outerHotspotLocalX: number;
  outerHotspotLocalY: number;
  outerHotspotLocalZ: number;
  domeCausticRadiusKm: number;
  domeDominantBounce: number;
  domeMultiBounceRays: number;
  obsShadowAz: number;
  realShadowAz: number;
  secondSunShadowAz: number;
  bendDeltaAzDeg: number;
  localSolarTimeLabel: string;
  phaseLabel: string;
  cuspLocalX: number;
  cuspLocalY: number;
  cuspLocalZ: number;
}

export function computeTfeUnionTelemetry(
  simTimeMs: number,
  a = astro(simTimeMs),
  domeHeight = DEFAULT_DOME_HEIGHT,
  domeConvexity = DEFAULT_DOME_CONVEXITY
): TfeUnionTelemetry {
  const obsSun = azAlt(UNION_GLACIER_LAT, UNION_GLACIER_LON, a.sLat, a.sLon);
  const sun3d = gpos(a.sLon, a.sLat, HSUN);
  const flatSun = computeFlatDiskSightline(
    UNION_GLACIER_LAT,
    UNION_GLACIER_LON,
    sun3d.x,
    sun3d.y,
    sun3d.z,
    obsSun.az
  );

  const sunHLen = Math.hypot(sun3d.x, sun3d.z) || 1;
  const cuspLocalX = (-sun3d.x / sunHLen) * (DISK_RAD * 0.5);
  const cuspLocalY = HSUN * 0.88;
  const cuspLocalZ = (-sun3d.z / sunHLen) * (DISK_RAD * 0.5);
  const cuspSight = computeFlatDiskSightline(
    UNION_GLACIER_LAT,
    UNION_GLACIER_LON,
    cuspLocalX,
    cuspLocalY,
    cuspLocalZ,
    obsSun.az
  );

  const domeFocus = solveDomeCausticFocus(
    sun3d.x,
    sun3d.y,
    sun3d.z,
    domeHeight,
    domeConvexity
  );
  const outerHotX = domeFocus.hotX;
  const outerHotY = Math.min(260, Math.max(26, domeFocus.hotY));
  const outerHotZ = domeFocus.hotZ;
  const outerHotSight = computeFlatDiskSightline(
    UNION_GLACIER_LAT,
    UNION_GLACIER_LON,
    outerHotX,
    outerHotY,
    outerHotZ,
    obsSun.az
  );

  const obsShadowAz = (obsSun.az + 180) % 360;
  const realShadowAz = (flatSun.azDeg + 180) % 360;
  const secondSunShadowAz = (outerHotSight.azDeg + 180) % 360;
  const domeCausticRadiusKm = Math.round((domeFocus.focusRadiusUnits * M_PER_UNIT) / 1000);

  const localMs = simTimeMs + (UNION_GLACIER_LON / 15) * 3600 * 1000;
  const ld = new Date(localMs);
  const hh = ld.getUTCHours();
  const mm = ld.getUTCMinutes();
  const localSolarTimeLabel = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} Solar`;

  const phaseLabel =
    hh >= 22 || hh < 3
      ? 'Solar Midnight · Due South Low'
      : hh >= 3 && hh < 9
        ? 'Morning Arc · Sweeping East'
        : hh >= 9 && hh < 15
          ? 'Solar Noon · Due North Peak'
          : 'Evening Arc · Sweeping West';

  return {
    obsSunAz: obsSun.az,
    obsSunAlt: obsSun.alt,
    flatSunAz: flatSun.azDeg,
    flatSunAlt: flatSun.elevDeg,
    flatDistKm: flatSun.flatDistKm,
    cuspAz: cuspSight.azDeg,
    cuspAlt: cuspSight.elevDeg,
    outerHotspotAz: outerHotSight.azDeg,
    outerHotspotAlt: outerHotSight.elevDeg,
    outerHotspotDistKm: outerHotSight.flatDistKm,
    outerHotspotLocalX: outerHotX,
    outerHotspotLocalY: outerHotY,
    outerHotspotLocalZ: outerHotZ,
    domeCausticRadiusKm,
    domeDominantBounce: domeFocus.dominantBounce,
    domeMultiBounceRays: domeFocus.multiBounceRays,
    obsShadowAz,
    realShadowAz,
    secondSunShadowAz,
    bendDeltaAzDeg: flatSun.bendDeltaAzDeg,
    localSolarTimeLabel,
    phaseLabel,
    cuspLocalX,
    cuspLocalY,
    cuspLocalZ,
  };
}



