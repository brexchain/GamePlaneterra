import * as THREE from 'three';
import {
  astro,
  AstroSnapshot,
  azAlt,
  DISK_RAD,
  EARTH_RADIUS_KM,
  lonLatToPlaneXY,
  normLon,
  phaseName,
  RAD_DEG,
} from './astronomy';
import { PolarVortexStatus } from '../types/earth';

export interface LunarLandmark {
  id: string;
  name: string;
  lonDeg: number; // Selenographic (-90 W left .. +90 E right)
  latDeg: number; // Selenographic (-90 S .. +90 N)
  kind: 'crater' | 'mare';
  radiusDeg: number;
  summary: string;
}

export const LUNAR_LANDMARKS: LunarLandmark[] = [
  {
    id: 'tycho',
    name: 'Tycho Brahe',
    lonDeg: -11.2,
    latDeg: -43.3,
    kind: 'crater',
    radiusDeg: 3.4,
    summary: 'Bright 85 km ray crater in the southern highlands with dramatic 1,500 km ejecta rays.',
  },
  {
    id: 'plato',
    name: 'Plato',
    lonDeg: -9.3,
    latDeg: 51.6,
    kind: 'crater',
    radiusDeg: 3.8,
    summary: 'Dark lava-flooded 101 km crater on the northern rim of Mare Imbrium.',
  },
  {
    id: 'copernicus',
    name: 'Copernicus',
    lonDeg: -20.0,
    latDeg: 9.7,
    kind: 'crater',
    radiusDeg: 3.2,
    summary: 'Prominent bright-rayed 93 km crater south of Mare Imbrium.',
  },
  {
    id: 'aristarchus',
    name: 'Aristarchus',
    lonDeg: -47.4,
    latDeg: 23.7,
    kind: 'crater',
    radiusDeg: 2.2,
    summary: 'Brightest highland feature on the lunar nearside, in Oceanus Procellarum.',
  },
  {
    id: 'kepler',
    name: 'Kepler',
    lonDeg: -38.0,
    latDeg: 8.1,
    kind: 'crater',
    radiusDeg: 2.0,
    summary: 'Bright ejecta-ray crater between Copernicus and Aristarchus.',
  },
  {
    id: 'mare-imbrium',
    name: 'Mare Imbrium',
    lonDeg: -15.6,
    latDeg: 32.8,
    kind: 'mare',
    radiusDeg: 18,
    summary: 'Vast northern basalt plain bordered on the north by Plato Crater.',
  },
  {
    id: 'mare-serenitatis',
    name: 'Mare Serenitatis',
    lonDeg: 17.5,
    latDeg: 28.0,
    kind: 'mare',
    radiusDeg: 13,
    summary: 'Sea of Serenity in the northeastern lunar nearside.',
  },
  {
    id: 'mare-tranquillitatis',
    name: 'Mare Tranquillitatis',
    lonDeg: 31.4,
    latDeg: 8.5,
    kind: 'mare',
    radiusDeg: 14,
    summary: 'Sea of Tranquility (Apollo 11 landing basin).',
  },
  {
    id: 'mare-crisium',
    name: 'Mare Crisium',
    lonDeg: 59.1,
    latDeg: 17.0,
    kind: 'mare',
    radiusDeg: 9.5,
    summary: 'Distinct isolated dark oval near the eastern lunar limb.',
  },
  {
    id: 'oceanus-procellarum',
    name: 'Oceanus Procellarum',
    lonDeg: -43.0,
    latDeg: 16.0,
    kind: 'mare',
    radiusDeg: 24,
    summary: 'Largest dark basaltic sea spanning the western lunar nearside.',
  },
];

export interface LunarEclipseState {
  kind: 'none' | 'penumbral' | 'partial' | 'total';
  active: boolean;
  intensity: number; // 0..1
  umbraOffsetX: number; // Moon-radius units (-X west, +X east on face)
  umbraOffsetY: number; // Moon-radius units (-Y south, +Y north on face)
  antiSepDeg: number;
  dLonDeg: number;
  dLatDeg: number;
  label: string;
}

/**
 * Computes real astronomical Earth umbral/penumbral shadow alignment for any UTC timestamp.
 * Calibrated against real total lunar eclipses (e.g. 2019-01-21 Vienna, 2018-07-27, 2025-03-14, 2026-03-03).
 */
export function computeLunarEclipseState(
  simTimeMs: number,
  aInput?: AstroSnapshot
): LunarEclipseState {
  const a = aInput ?? astro(simTimeMs);
  const dLonDeg = (((a.elongDeg - 180) % 360) + 540) % 360 - 180;
  const dLatDeg = a.mLat + a.sLat;
  const antiSepDeg = Math.hypot(dLonDeg, dLatDeg);

  // Moon angular radius ~0.27 deg -> offset in Moon-radius units.
  // Celestial East (+dLon) is Oceanus Procellarum (-X on naked-eye face), so ingress begins on left (-X)
  // before rotating by the observer's parallactic angle q.
  const umbraOffsetX = THREE.MathUtils.clamp(dLonDeg / 0.27, -12, 12);
  const umbraOffsetY = THREE.MathUtils.clamp(-dLatDeg / 0.27, -12, 12);

  if (antiSepDeg > 1.58) {
    return {
      kind: 'none',
      active: false,
      intensity: 0,
      umbraOffsetX,
      umbraOffsetY,
      antiSepDeg,
      dLonDeg,
      dLatDeg,
      label: phaseName(a.k, a.waxing),
    };
  }

  if (antiSepDeg <= 0.68) {
    return {
      kind: 'total',
      active: true,
      intensity: 1,
      umbraOffsetX,
      umbraOffsetY,
      antiSepDeg,
      dLonDeg,
      dLatDeg,
      label: 'Total Blood Moon Eclipse',
    };
  }

  if (antiSepDeg <= 1.24) {
    const t = THREE.MathUtils.clamp((1.24 - antiSepDeg) / (1.24 - 0.68), 0.15, 0.96);
    return {
      kind: 'partial',
      active: true,
      intensity: t,
      umbraOffsetX,
      umbraOffsetY,
      antiSepDeg,
      dLonDeg,
      dLatDeg,
      label: 'Partial Lunar Eclipse',
    };
  }

  const pt = THREE.MathUtils.clamp((1.58 - antiSepDeg) / (1.58 - 1.24), 0.05, 0.35);
  return {
    kind: 'penumbral',
    active: true,
    intensity: pt,
    umbraOffsetX,
    umbraOffsetY,
    antiSepDeg,
    dLonDeg,
    dLatDeg,
    label: 'Penumbral Lunar Eclipse',
  };
}

/**
 * Exact astronomical parallactic angle q (degrees clockwise of Lunar North
 * relative to the NPC observer's local horizon zenith).
 */
export function computeLunarParallacticAngleDeg(
  obsLatDeg: number,
  obsLonDeg: number,
  moonDecDeg: number,
  moonSubLonDeg: number
): number {
  const phi = obsLatDeg * RAD_DEG;
  const dec = moonDecDeg * RAD_DEG;
  const H = (obsLonDeg - moonSubLonDeg) * RAD_DEG;
  const denom = Math.tan(phi) * Math.cos(dec) - Math.sin(dec) * Math.cos(H);
  const sinH = Math.sin(H);
  if (Math.abs(denom) < 1e-6 && Math.abs(sinH) < 1e-6) return 0;
  return Math.atan2(sinH, denom) / RAD_DEG;
}

export interface PolarVortexAlignment {
  status: PolarVortexStatus;
  poleMissKm: number;
  dLonDeg: number;
  latSumDeg: number;
  crossU: number; // 0..1 fraction from Sun -> Moon closest to North Pole
  pinchIntensity: number; // 0..1
}

const KM_PER_DISK_UNIT = (Math.PI * EARTH_RADIUS_KM) / DISK_RAD;

/**
 * Computes flat-disk Azimuthal Equidistant alignment of the Sun -> Moon ray relative to the North Pole center.
 * Classifies Blood Moon polar pinch crossings (<= 1.58 deg nodal balance) vs 180-deg clear passes (e.g. 2018-09-25 157 km)
 * vs 0-deg direct solar occultations (e.g. 2021-06-10 Vienna).
 */
export function computePolarVortexAlignment(
  simTimeMs: number,
  aInput?: AstroSnapshot,
  eclInput?: LunarEclipseState
): PolarVortexAlignment {
  const a = aInput ?? astro(simTimeMs);
  const ecl = eclInput ?? computeLunarEclipseState(simTimeMs, a);
  const [sx, sy] = lonLatToPlaneXY(a.sLon, a.sLat);
  const [mx, my] = lonLatToPlaneXY(a.mLon, a.mLat);
  const dx = mx - sx;
  const dy = my - sy;
  const len2 = dx * dx + dy * dy;
  const crossU = len2 > 1e-5 ? THREE.MathUtils.clamp(-(sx * dx + sy * dy) / len2, 0, 1) : 0.5;
  const cx = sx + crossU * dx;
  const cy = sy + crossU * dy;
  const poleMissKm = Math.hypot(cx, cy) * KM_PER_DISK_UNIT;

  const dLonDeg = normLon(a.mLon - a.sLon);
  const latSumDeg = a.sLat + a.mLat;
  const sunMoonSepDeg = a.e / RAD_DEG;

  let status: PolarVortexStatus = 'normal';
  if (sunMoonSepDeg <= 2.4) {
    status = 'direct-occultation';
  } else if (ecl.active) {
    status = 'polar-pinch';
  } else if (Math.abs(Math.abs(dLonDeg) - 180) <= 14) {
    status = 'clear-pass';
  }

  return {
    status,
    poleMissKm,
    dLonDeg,
    latSumDeg,
    crossU,
    pinchIntensity: ecl.active ? ecl.intensity : 0,
  };
}

export interface SolarEclipseState {
  active: boolean;
  obscurationPct: number;
  moonOffsetX: number; // Sun-radius units (+right East horizon, -left West)
  moonOffsetY: number; // Sun-radius units (+up Alt, -down Alt)
  moonRelRadius: number;
  sepDeg: number;
  sunAltDeg: number;
  sunAzDeg: number;
}

/**
 * Computes topocentric apparent position of the dark New Moon relative to the Sun in the observer's sky.
 * Includes Moon horizontal parallax (~0.95 deg * cos(alt)) so partial notches like Vienna 2021-06-10 align to the horizon.
 */
export function computeSolarEclipseState(
  simTimeMs: number,
  obsLat: number,
  obsLon: number,
  aInput?: AstroSnapshot
): SolarEclipseState {
  const a = aInput ?? astro(simTimeMs);
  const sunSky = azAlt(obsLat, obsLon, a.sLat, a.sLon);
  const moonSky = azAlt(obsLat, obsLon, a.mLat, a.mLon);

  const rightDeg = normLon(moonSky.az - sunSky.az) * Math.cos(sunSky.alt * RAD_DEG);
  const daysJ2000 = (simTimeMs - Date.UTC(2000, 0, 1, 12)) / 864e5;
  const meanAnomalyRad = (134.963 + 13.064993 * daysJ2000) * RAD_DEG;
  const parDeg = 0.951 + 0.052 * Math.cos(meanAnomalyRad);
  const parallaxAltDeg = -parDeg * Math.cos(Math.max(0, sunSky.alt) * RAD_DEG);
  const upDeg = moonSky.alt - sunSky.alt + parallaxAltDeg;

  const rSunDeg = 0.266;
  const rMoonDeg = 0.258;
  const sepDeg = Math.hypot(rightDeg, upDeg);

  let obscurationPct = 0;
  if (sepDeg < rSunDeg + rMoonDeg) {
    if (sepDeg <= Math.abs(rSunDeg - rMoonDeg)) {
      obscurationPct = Math.min(100, ((rMoonDeg * rMoonDeg) / (rSunDeg * rSunDeg)) * 100);
    } else {
      const r1 = rSunDeg;
      const r2 = rMoonDeg;
      const d = sepDeg;
      const a1 =
        r1 * r1 * Math.acos(THREE.MathUtils.clamp((d * d + r1 * r1 - r2 * r2) / (2 * d * r1), -1, 1));
      const a2 =
        r2 * r2 * Math.acos(THREE.MathUtils.clamp((d * d + r2 * r2 - r1 * r1) / (2 * d * r2), -1, 1));
      const a3 =
        0.5 * Math.sqrt(Math.max(0, (-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2)));
      obscurationPct = THREE.MathUtils.clamp(((a1 + a2 - a3) / (Math.PI * r1 * r1)) * 100, 0, 100);
    }
  }

  return {
    active: obscurationPct > 0.1,
    obscurationPct,
    moonOffsetX: THREE.MathUtils.clamp(rightDeg / rSunDeg, -8, 8),
    moonOffsetY: THREE.MathUtils.clamp(upDeg / rSunDeg, -8, 8),
    moonRelRadius: rMoonDeg / rSunDeg,
    sepDeg,
    sunAltDeg: sunSky.alt,
    sunAzDeg: sunSky.az,
  };
}

// Deterministic hash noise for crisp lunar highlands & crater field
function hash2(x: number, y: number): number {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return h - Math.floor(h);
}

function valueNoise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x: number, y: number): number {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    v += amp * valueNoise(x * freq, y * freq);
    freq *= 2.05;
    amp *= 0.5;
  }
  return v;
}

/**
 * Generates an equirectangular Lunar Surface Canvas calibrated to Three.js SphereGeometry UVs
 * so lon = 0 deg faces +Z (u = 0.25), East (+90 deg) is +X (u = 0.50), North (+90 deg) is +Y (v = 1.0).
 * Includes authentic maria, Tycho Brahe + radial rays, Plato dark floor, Copernicus, Kepler, Aristarchus.
 */
export function buildLunarSurfaceCanvas(w = 1024, h = 512): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  if (!ctx) return cv;

  const img = ctx.createImageData(w, h);
  const data = img.data;

  // Major maria lobes (lonDeg, latDeg, radLon, radLat, darkness, rotRad)
  const maria: Array<[number, number, number, number, number, number]> = [
    [-44, 18, 22, 26, 0.44, -0.25], // Oceanus Procellarum N
    [-38, -4, 18, 17, 0.36, 0.15],  // Oceanus Procellarum S
    [-16, 33, 18, 15, 0.46, 0.1],   // Mare Imbrium
    [18, 28, 14, 12, 0.45, -0.15],  // Mare Serenitatis
    [32, 9, 16, 12, 0.46, 0.2],     // Mare Tranquillitatis
    [51, -8, 10, 12, 0.43, -0.1],   // Mare Fecunditatis
    [35, -15, 8.5, 8, 0.39, 0.0],   // Mare Nectaris
    [59, 17, 7.8, 7.2, 0.48, 0.1],  // Mare Crisium (distinct oval!)
    [-17, -21, 13, 10, 0.39, 0.2],  // Mare Nubium
    [-39, -24, 9, 8.5, 0.42, 0.0],  // Mare Humorum
    [3, 56, 28, 5.5, 0.38, -0.05],  // Mare Frigoris (belt north of Plato)
    [6, 15, 9, 8, 0.37, 0.0],       // Mare Vaporum / Sinus Medii
    [2, -5, 11, 7, 0.31, 0.2],      // Sinus Medii
    [-25, 44, 6.5, 4.5, 0.41, -0.3], // Sinus Iridum
    [-55, -20, 8, 9, 0.34, 0.1],    // Mare Cognitum / Oceanus rim
  ];

  // Small dark craters including Plato (-9.3, +51.6)
  const darkCraters: Array<[number, number, number, number]> = [
    [-9.3, 51.6, 3.6, 0.46],  // Plato Crater (dark flat floor)
    [55.0, 29.0, 2.2, 0.28],  // Cleomedes / Macrobius
    [-46.0, 48.0, 2.4, 0.30], // Pythagoras / dark NW rim
    [22.0, 46.0, 2.2, 0.30],  // Lacus Mortis / Aristoteles shadow
    [-56.0, -52.0, 2.8, 0.32], // Schickard
    [-3.0, -14.0, 2.5, 0.22], // Ptolemaeus/Alphonsus
  ];

  // Bright ray craters: Tycho Brahe, Copernicus, Kepler, Aristarchus, Proclus
  const brightCraters: Array<[number, number, number, number, number]> = [
    [-11.2, -43.3, 3.2, 34, 0.42], // Tycho Brahe (long rays!)
    [-20.0, 9.7, 3.0, 19, 0.32],   // Copernicus
    [-38.0, 8.1, 1.9, 12, 0.26],   // Kepler
    [-47.4, 23.7, 2.1, 10, 0.38],  // Aristarchus
    [46.9, 16.1, 1.4, 7, 0.25],    // Proclus (bright edge by Crisium)
    [-2.5, 40.5, 2.0, 7, 0.20],    // Aristillus
  ];

  const lonDelta = (a: number, b: number) => {
    let d = a - b;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    return d;
  };

  // Pre-seed deterministic small micro-craters across nearside
  const microCraters: Array<[number, number, number, number]> = [];
  for (let i = 0; i < 160; i++) {
    const lon = -95 + hash2(i, 1.3) * 190;
    const lat = -82 + hash2(i, 7.9) * 164;
    const rad = 1.1 + hash2(i, 13.7) * 3.8;
    const bright = hash2(i, 21.1) > 0.4 ? 1 : -1;
    microCraters.push([lon, lat, rad, bright]);
  }

  for (let py = 0; py < h; py++) {
    const latDeg = 90 - (py / (h - 1)) * 180;
    const cosLat = Math.max(0.22, Math.cos(latDeg * RAD_DEG));
    for (let px = 0; px < w; px++) {
      const u = px / w;
      // u = 0.25 -> lon = 0; u = 0.5 -> +90 E; u = 0 -> -90 W
      let lonDeg = (u - 0.25) * 360;
      if (lonDeg > 180) lonDeg -= 360;
      if (lonDeg < -180) lonDeg += 360;

      // Base warm highland regolith noise
      const n1 = fbm(u * 14 + 3.1, (py / h) * 7 + 1.4);
      const n2 = fbm(u * 38 + 11.7, (py / h) * 19 + 6.2);
      let albedo = 0.72 + (n1 - 0.5) * 0.24 + (n2 - 0.5) * 0.14;

      // Maria darkening (organic irregular edges from noise perturbation)
      const edgeWarp = (n1 - 0.5) * 7.5 + (n2 - 0.5) * 3.5;
      for (let m = 0; m < maria.length; m++) {
        const [mLon, mLat, rLon, rLat, dark, rot] = maria[m];
        const dl = lonDelta(lonDeg, mLon) * cosLat;
        const da = latDeg - mLat;
        const c = Math.cos(rot);
        const s = Math.sin(rot);
        const rx = (dl * c - da * s) / rLon;
        const ry = (dl * s + da * c) / rLat;
        const dist = Math.hypot(rx, ry) + edgeWarp * 0.032;
        if (dist < 1.25) {
          const factor = 1 - THREE.MathUtils.smoothstep(dist, 0.45, 1.22);
          albedo -= dark * factor;
        }
      }

      // Micro-crater texture
      for (let c = 0; c < microCraters.length; c++) {
        const [cLon, cLat, cRad, bright] = microCraters[c];
        const dl = lonDelta(lonDeg, cLon) * cosLat;
        const da = latDeg - cLat;
        if (Math.abs(dl) > cRad * 1.4 || Math.abs(da) > cRad * 1.4) continue;
        const d = Math.hypot(dl, da) / cRad;
        if (d < 1.35) {
          const rim = Math.exp(-Math.pow((d - 0.88) / 0.16, 2));
          const bowl = d < 0.78 ? (1 - d / 0.78) * 0.08 : 0;
          albedo += rim * (bright > 0 ? 0.10 : 0.05) - bowl;
        }
      }

      // Dark craters (Plato!)
      for (let dc = 0; dc < darkCraters.length; dc++) {
        const [cLon, cLat, cRad, dark] = darkCraters[dc];
        const dl = lonDelta(lonDeg, cLon) * cosLat;
        const da = latDeg - cLat;
        if (Math.abs(dl) > cRad * 1.8 || Math.abs(da) > cRad * 1.8) continue;
        const d = Math.hypot(dl, da) / cRad;
        if (d < 0.86) {
          albedo -= dark * (1 - THREE.MathUtils.smoothstep(d, 0.65, 0.86));
        } else if (d < 1.25) {
          const rim = Math.exp(-Math.pow((d - 0.96) / 0.13, 2));
          albedo += rim * 0.22;
        }
      }

      // Bright ray craters (Tycho Brahe, Copernicus, Kepler, Aristarchus)
      for (let bc = 0; bc < brightCraters.length; bc++) {
        const [cLon, cLat, cRad, rayLen, strength] = brightCraters[bc];
        const dl = lonDelta(lonDeg, cLon) * cosLat;
        const da = latDeg - cLat;
        if (Math.abs(dl) > rayLen * 1.2 || Math.abs(da) > rayLen * 1.2) continue;
        const distDeg = Math.hypot(dl, da);
        const d = distDeg / cRad;
        if (d < 1.55) {
          const rim = Math.exp(-Math.pow((d - 0.82) / 0.24, 2));
          const centralPeak = d < 0.25 ? 0.16 * (1 - d / 0.25) : 0;
          const halo = Math.exp(-d * 0.85) * strength * 0.72;
          albedo += rim * 0.24 + centralPeak + halo;
        }
        if (distDeg > cRad * 0.75 && distDeg < rayLen) {
          const ang = Math.atan2(da, dl);
          // Multi-spoke radial ejecta streaks
          const spokes =
            0.5 +
            0.5 *
              Math.sin(ang * (bc === 0 ? 11.0 : 9.0) + bc * 1.7 + n1 * 0.9) *
              Math.cos(ang * 5.0 - bc * 0.8);
          const streak = Math.pow(Math.max(0, spokes), 2.2);
          const radialFade = Math.pow(1 - distDeg / rayLen, 1.35);
          albedo += streak * radialFade * strength * 0.75;
        }
      }

      albedo = THREE.MathUtils.clamp(albedo, 0.2, 1.0);
      // Warm basalt-to-ivory regolith hue
      const idx = (py * w + px) * 4;
      const rCol = Math.min(255, Math.round(albedo * 250));
      const gCol = Math.min(255, Math.round(albedo * 240));
      const bCol = Math.min(255, Math.round(albedo * 212));
      data[idx] = rCol;
      data[idx + 1] = gCol;
      data[idx + 2] = bCol;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return cv;
}

let cachedMoonTexCanvas: HTMLCanvasElement | null = null;
let cachedMoonTex: THREE.CanvasTexture | null = null;
let cachedMoonTexFullReady = false;
let cachedMoonTexScheduled = false;

function buildPlaceholderLunarCanvas(): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 32;
  const ctx = cv.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#c8bfaa';
    ctx.fillRect(0, 0, 64, 32);
    // Soft maria silhouette so the Moon already looks natural before the detailed map arrives
    ctx.fillStyle = 'rgba(110,104,96,0.42)';
    ctx.beginPath();
    ctx.ellipse(12, 14, 7, 6, -0.2, 0, Math.PI * 2);
    ctx.ellipse(22, 11, 5, 4, 0.1, 0, Math.PI * 2);
    ctx.ellipse(26, 17, 4, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return cv;
}

function upgradeLunarSurfaceCanvasSync(): HTMLCanvasElement {
  if (!cachedMoonTexFullReady) {
    cachedMoonTexCanvas = buildLunarSurfaceCanvas(512, 256);
    cachedMoonTexFullReady = true;
    cachedDiscBitmap = null;
    if (cachedMoonTex) {
      cachedMoonTex.image = cachedMoonTexCanvas;
      cachedMoonTex.needsUpdate = true;
    }
  }
  return cachedMoonTexCanvas!;
}

export function getLunarSurfaceTexture(): {
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
} {
  if (!cachedMoonTexCanvas) {
    cachedMoonTexCanvas = buildPlaceholderLunarCanvas();
  }
  if (!cachedMoonTex) {
    cachedMoonTex = new THREE.CanvasTexture(cachedMoonTexCanvas);
    cachedMoonTex.wrapS = THREE.RepeatWrapping;
    cachedMoonTex.wrapT = THREE.ClampToEdgeWrapping;
    cachedMoonTex.colorSpace = THREE.SRGBColorSpace;
    cachedMoonTex.needsUpdate = true;
  }
  if (!cachedMoonTexFullReady && !cachedMoonTexScheduled) {
    cachedMoonTexScheduled = true;
    setTimeout(() => {
      upgradeLunarSurfaceCanvasSync();
    }, 120);
  }
  return { canvas: cachedMoonTexCanvas, texture: cachedMoonTex };
}

let cachedDiscBitmap: HTMLCanvasElement | null = null;

function getOrthographicLunarDiscCanvas(size = 240): HTMLCanvasElement {
  const equirect = upgradeLunarSurfaceCanvasSync();
  if (cachedDiscBitmap && cachedDiscBitmap.width === size) {
    return cachedDiscBitmap;
  }
  const eqCtx = equirect.getContext('2d');
  const out = document.createElement('canvas');
  out.width = size;
  out.height = size;
  const ctx = out.getContext('2d');
  if (!ctx || !eqCtx) return out;

  const eqData = eqCtx.getImageData(0, 0, equirect.width, equirect.height).data;
  const eqW = equirect.width;
  const eqH = equirect.height;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const cx = size / 2;
  const cy = size / 2;
  const R = size * 0.46;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const nx = (px - cx) / R;
      const ny = -(py - cy) / R;
      const r2 = nx * nx + ny * ny;
      if (r2 > 1) continue;
      const nz = Math.sqrt(Math.max(0, 1 - r2));
      const latDeg = Math.asin(THREE.MathUtils.clamp(ny, -1, 1)) / RAD_DEG;
      const lonDeg = Math.atan2(nx, nz) / RAD_DEG;
      const u = (((lonDeg + 90) / 360) % 1 + 1) % 1;
      const v = (90 - latDeg) / 180;
      const sx = Math.max(0, Math.min(eqW - 1, Math.round(u * (eqW - 1))));
      const sy = Math.max(0, Math.min(eqH - 1, Math.round(v * (eqH - 1))));
      const sIdx = (sy * eqW + sx) * 4;
      const idx = (py * size + px) * 4;
      d[idx] = eqData[sIdx];
      d[idx + 1] = eqData[sIdx + 1];
      d[idx + 2] = eqData[sIdx + 2];
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  cachedDiscBitmap = out;
  return out;
}

/**
 * Renders a crisp real-time NPC-oriented Lunar Eyepiece canvas showing:
 * - Current lunar phase (golden-yellow sunlight)
 * - Earth umbral copper-red Blood Moon shadow during eclipses
 * - Parallactic rotation matching the NPC observer's latitude, longitude & sky azimuth
 * - Labeled markers for Tycho Brahe, Plato, Copernicus, Mare Crisium & Mare Imbrium
 */
export function renderLunarEyepieceCanvas(
  cv: HTMLCanvasElement,
  simTimeMs: number,
  obsLat: number,
  obsLon: number,
  showFeaturePins = true
) {
  const ctx = cv.getContext('2d');
  if (!ctx) return;

  const S = cv.width;
  const cx = S / 2;
  const cy = S / 2;
  const R = S * 0.42;

  const a = astro(simTimeMs);
  const ecl = computeLunarEclipseState(simTimeMs, a);
  const parDeg = computeLunarParallacticAngleDeg(obsLat, obsLon, a.mLat, a.mLon);
  const parRad = parDeg * RAD_DEG;

  ctx.clearRect(0, 0, S, S);
  ctx.fillStyle = '#030816';
  ctx.fillRect(0, 0, S, S);

  // Outer glow (golden-yellow at full/gibbous, copper-crimson during Blood Moon totality)
  const glowColor =
    ecl.active && ecl.intensity > 0.35
      ? `rgba(234, 88, 12, ${(0.28 + 0.25 * ecl.intensity).toFixed(2)})`
      : `rgba(253, 224, 71, ${(0.12 + 0.22 * a.k).toFixed(2)})`;
  const glow = ctx.createRadialGradient(cx, cy, R * 0.85, cx, cy, R * 1.2);
  glow.addColorStop(0, glowColor);
  glow.addColorStop(1, 'rgba(3, 8, 22, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 1.2, 0, Math.PI * 2);
  ctx.fill();

  const disc = getOrthographicLunarDiscCanvas(240);
  const discCtx = disc.getContext('2d');
  if (!discCtx) return;
  const discPixels = discCtx.getImageData(0, 0, disc.width, disc.height).data;
  const DS = disc.width;
  const dCx = DS / 2;
  const dCy = DS / 2;
  const dR = DS * 0.46;

  // Phase light vector in NPC screen frame (same parallactic rotation applied to lunar texture)
  const dirSign = a.waxing ? 1 : -1;
  const lx = dirSign * Math.sin(a.e);
  const lz = -Math.cos(a.e);

  const img = ctx.createImageData(S, S);
  const out = img.data;
  const cosP = Math.cos(parRad);
  const sinP = Math.sin(parRad);

  for (let py = 0; py < S; py++) {
    for (let px = 0; px < S; px++) {
      const sxNorm = (px - cx) / R;
      const syNorm = -(py - cy) / R;
      const r2 = sxNorm * sxNorm + syNorm * syNorm;
      const idx = (py * S + px) * 4;
      if (r2 > 1) {
        out[idx + 3] = 0;
        continue;
      }
      const nz = Math.sqrt(Math.max(0, 1 - r2));

      // Rotate screen (sxNorm, syNorm) inversely by parallactic angle into selenographic face coords
      const selX = sxNorm * cosP - syNorm * sinP;
      const selY = sxNorm * sinP + syNorm * cosP;

      const dpx = Math.max(0, Math.min(DS - 1, Math.round(dCx + selX * dR)));
      const dpy = Math.max(0, Math.min(DS - 1, Math.round(dCy - selY * dR)));
      const sIdx = (dpy * DS + dpx) * 4;

      const texR = discPixels[sIdx] / 255;
      const texG = discPixels[sIdx + 1] / 255;
      const texB = discPixels[sIdx + 2] / 255;

      // Phase illumination in selenographic frame
      const dotL = Math.max(0, selX * lx + nz * lz);
      const litMask = THREE.MathUtils.smoothstep(dotL, -0.02, 0.22);
      const fullLift = Math.pow(Math.max(0.01, dotL), 0.44);
      const phaseBright = litMask * (0.62 + 0.55 * fullLift);

      // Golden sunlight reflection (warm yellow-gold Moon) vs Earthshine
      let r = texR * (0.09 + 1.02 * phaseBright);
      let g = texG * (0.10 + 0.91 * phaseBright);
      let b = texB * (0.15 + 0.62 * phaseBright);

      // Earth umbral Blood Moon shadow overlay during lunar eclipse
      if (ecl.active && litMask > 0.02) {
        const uDist = Math.hypot(selX - ecl.umbraOffsetX, selY - ecl.umbraOffsetY);
        const umbraMask = 1 - THREE.MathUtils.smoothstep(uDist, 2.55, 3.35);
        const penumbraMask = 1 - THREE.MathUtils.smoothstep(uDist, 3.2, 4.7);
        if (umbraMask > 0.005 || penumbraMask > 0.005) {
          const coreDark = THREE.MathUtils.clamp(uDist / 2.95, 0.28, 1.0);
          const bloodR = texR * (0.62 + 0.56 * coreDark);
          const bloodG = texG * (0.11 + 0.20 * coreDark * coreDark);
          const bloodB = texB * (0.04 + 0.06 * coreDark);
          r = THREE.MathUtils.lerp(r, r * 0.72, penumbraMask * 0.55);
          g = THREE.MathUtils.lerp(g, g * 0.62, penumbraMask * 0.55);
          b = THREE.MathUtils.lerp(b, b * 0.50, penumbraMask * 0.55);
          const umbraBlend = umbraMask * Math.min(1, 0.65 + 0.35 * ecl.intensity);
          r = THREE.MathUtils.lerp(r, bloodR, umbraBlend);
          g = THREE.MathUtils.lerp(g, bloodG, umbraBlend);
          b = THREE.MathUtils.lerp(b, bloodB, umbraBlend);
        }
      }

      out[idx] = Math.min(255, Math.round(r * 255));
      out[idx + 1] = Math.min(255, Math.round(g * 255));
      out[idx + 2] = Math.min(255, Math.round(b * 255));
      out[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Subtle rim stroke
  ctx.strokeStyle =
    ecl.active && ecl.intensity > 0.5
      ? 'rgba(251, 146, 60, 0.55)'
      : 'rgba(253, 224, 71, 0.38)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();

  if (showFeaturePins) {
    // Project signature landmarks using the exact parallactic rotation so user sees Tycho & Plato turn!
    const pins: Array<{ id: string; short: string; color: string }> = [
      { id: 'tycho', short: 'Tycho', color: '#fde047' },
      { id: 'plato', short: 'Plato', color: '#7dd3fc' },
      { id: 'copernicus', short: 'Copernicus', color: '#fcd34d' },
      { id: 'mare-crisium', short: 'Crisium', color: '#cbd5e1' },
    ];
    for (const pin of pins) {
      const lm = LUNAR_LANDMARKS.find((l) => l.id === pin.id);
      if (!lm) continue;
      const latR = lm.latDeg * RAD_DEG;
      const lonR = lm.lonDeg * RAD_DEG;
      const selX = Math.cos(latR) * Math.sin(lonR);
      const selY = Math.sin(latR);
      // Forward parallactic rotation from selenographic to NPC screen
      const sx = selX * cosP + selY * sinP;
      const sy = -selX * sinP + selY * cosP;
      const px = cx + sx * R;
      const py = cy - sy * R;

      ctx.strokeStyle = pin.color;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = 'bold 9px ui-monospace, SFMono-Regular, monospace';
      const tw = ctx.measureText(pin.short).width + 5;
      const lx = Math.min(S - tw - 2, Math.max(2, px + 5));
      const ly = Math.max(10, Math.min(S - 4, py + 3));
      ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
      ctx.fillRect(lx - 1, ly - 8, tw, 10);
      ctx.fillStyle = pin.color;
      ctx.fillText(pin.short, lx + 1, ly);
    }
  }
}

export interface SkyEyepieceOptions {
  simTimeMs: number;
  obsLat: number;
  obsLon: number;
  target: 'moon' | 'sun';
  irFilter: boolean;
  showFeaturePins?: boolean;
}

/**
 * Dual Moon / Solar Eyepiece renderer supporting optional Nikon P900 Infrared (IR) filter mode
 * and topocentric solar occultations (e.g. 2021-06-10 Vienna Devil's Horns notch).
 */
export function renderSkyEyepieceCanvas(cv: HTMLCanvasElement, opts: SkyEyepieceOptions) {
  if (opts.target === 'moon' && !opts.irFilter) {
    renderLunarEyepieceCanvas(
      cv,
      opts.simTimeMs,
      opts.obsLat,
      opts.obsLon,
      opts.showFeaturePins ?? true
    );
    return;
  }

  const ctx = cv.getContext('2d');
  if (!ctx) return;
  const S = cv.width;
  const cx = S / 2;
  const cy = S / 2;
  const R = S * 0.41;

  if (opts.target === 'moon') {
    // Render normal lunar image then apply high-contrast IR monochrome/warm passband tint
    renderLunarEyepieceCanvas(
      cv,
      opts.simTimeMs,
      opts.obsLat,
      opts.obsLon,
      opts.showFeaturePins ?? true
    );
    if (opts.irFilter) {
      const img = ctx.getImageData(0, 0, S, S);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
        const c = Math.pow(lum, 0.85);
        d[i] = Math.min(255, Math.round(c * 255));
        d[i + 1] = Math.min(255, Math.round(c * 95));
        d[i + 2] = Math.min(255, Math.round(c * 98));
      }
      ctx.putImageData(img, 0, 0);
    }
    return;
  }

  // Solar eyepiece (visible filter or Nikon P900 720nm/850nm IR crimson passband)
  const a = astro(opts.simTimeMs);
  const sol = computeSolarEclipseState(opts.simTimeMs, opts.obsLat, opts.obsLon, a);
  const ir = opts.irFilter;

  ctx.clearRect(0, 0, S, S);
  ctx.fillStyle = ir ? '#140306' : '#030816';
  ctx.fillRect(0, 0, S, S);

  // Solar atmospheric halo / IR cloud scatter glow
  const halo = ctx.createRadialGradient(cx, cy, R * 0.78, cx, cy, R * 1.32);
  if (ir) {
    halo.addColorStop(0, 'rgba(239, 35, 60, 0.62)');
    halo.addColorStop(0.55, 'rgba(153, 27, 27, 0.28)');
    halo.addColorStop(1, 'rgba(20, 3, 6, 0)');
  } else {
    halo.addColorStop(0, 'rgba(253, 224, 71, 0.48)');
    halo.addColorStop(0.6, 'rgba(245, 158, 11, 0.16)');
    halo.addColorStop(1, 'rgba(3, 8, 22, 0)');
  }
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 1.32, 0, Math.PI * 2);
  ctx.fill();

  // Solar photosphere disc with realistic limb darkening
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();

  const discGrad = ctx.createRadialGradient(cx, cy, R * 0.08, cx, cy, R);
  if (ir) {
    discGrad.addColorStop(0, '#fff7f7');
    discGrad.addColorStop(0.62, '#ffe4e6');
    discGrad.addColorStop(0.88, '#fb7185');
    discGrad.addColorStop(1, '#be123c');
  } else {
    discGrad.addColorStop(0, '#fffef0');
    discGrad.addColorStop(0.66, '#fde68a');
    discGrad.addColorStop(0.9, '#f59e0b');
    discGrad.addColorStop(1, '#b45309');
  }
  ctx.fillStyle = discGrad;
  ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

  // Subtle limb darkening texture & tiny sunspot group
  ctx.fillStyle = ir ? 'rgba(136, 19, 55, 0.55)' : 'rgba(120, 53, 15, 0.55)';
  ctx.beginPath();
  ctx.arc(cx - R * 0.26, cy + R * 0.14, 1.9, 0, Math.PI * 2);
  ctx.arc(cx - R * 0.21, cy + R * 0.16, 1.2, 0, Math.PI * 2);
  ctx.fill();

  // Opaque dark New Moon occultation notch (stays pitch-black even through IR filter!)
  const mx = cx + sol.moonOffsetX * R;
  const my = cy - sol.moonOffsetY * R;
  const mr = R * sol.moonRelRadius;
  if (Math.hypot(sol.moonOffsetX, sol.moonOffsetY) < 2.2) {
    ctx.fillStyle = ir ? '#120205' : '#020617';
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Subtle reticle ring around Sun
  ctx.strokeStyle = ir ? 'rgba(251, 113, 133, 0.45)' : 'rgba(253, 224, 71, 0.45)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();

  if (ir) {
    ctx.font = 'bold 9px ui-monospace, SFMono-Regular, monospace';
    ctx.fillStyle = 'rgba(254, 205, 211, 0.85)';
    ctx.fillText('IR >720nm', 7, 13);
  }
}
