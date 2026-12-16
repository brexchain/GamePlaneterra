import { KOBAYASHI_INNER_ICE_R, KOBAYASHI_OUTER_RING_R } from '../data/kobayashiLands';

export const DEFAULT_DOME_HEIGHT = 2200;
export const DEFAULT_DOME_CONVEXITY = 2.2;
export const MIN_DOME_HEIGHT = 900;
export const MAX_DOME_HEIGHT = 3000;
export const MIN_DOME_CONVEXITY = 1.2;
export const MAX_DOME_CONVEXITY = 3.6;

export const DOME_MAX_BOUNCES = 4;
export const DOME_RAY_AZIMUTHS = 18;
export const DOME_RAY_ELEV_COUNT = 5;
export const DOME_TOTAL_RAYS = DOME_RAY_AZIMUTHS * DOME_RAY_ELEV_COUNT; // 90 rays
export const DOME_MAX_SEGMENTS = DOME_TOTAL_RAYS * (DOME_MAX_BOUNCES + 1); // 450 segments max
export const DOME_MAX_DOME_HITS = DOME_TOTAL_RAYS * DOME_MAX_BOUNCES; // 360 specular nodes max

const LAUNCH_ELEV_DEG = [12, 42, 66, 75, 82] as const;

/**
 * Dome ceiling profile over flat plane radius r in [0, R]:
 *   y_dome(r) = H * (1 - (r / R)^p)
 */
export function domeHeightAtRadius(
  r: number,
  heightH = DEFAULT_DOME_HEIGHT,
  convexityP = DEFAULT_DOME_CONVEXITY,
  domeR = KOBAYASHI_OUTER_RING_R
): number {
  if (r >= domeR) return 0;
  const rn = Math.max(0, r / domeR);
  return heightH * (1 - Math.pow(rn, convexityP));
}

/**
 * Computes inward unit normal n of dome surface F(x,y,z) = y - H*(1 - (r/R)^p) = 0
 * pointing into the interior volume (y < y_dome).
 */
function domeInwardNormal(
  x: number,
  z: number,
  heightH: number,
  convexityP: number,
  domeR: number,
  out: [number, number, number]
): void {
  const r = Math.hypot(x, z);
  if (r < 1e-4) {
    out[0] = 0;
    out[1] = -1;
    out[2] = 0;
    return;
  }
  const rn = Math.min(1, r / domeR);
  const k = (heightH * convexityP * Math.pow(rn, convexityP - 1)) / (domeR * r);
  const gx = k * x;
  const gy = 1;
  const gz = k * z;
  const invLen = 1 / Math.hypot(gx, gy, gz);
  out[0] = -gx * invLen;
  out[1] = -gy * invLen;
  out[2] = -gz * invLen;
}

export interface DomeRayStepResult {
  hitType: 'dome' | 'ground';
  t: number;
  x: number;
  y: number;
  z: number;
}

function intersectDomeOrGround(
  px: number,
  py: number,
  pz: number,
  dx: number,
  dy: number,
  dz: number,
  heightH: number,
  convexityP: number,
  domeR: number
): DomeRayStepResult {
  const tGround = dy < -1e-5 ? Math.max(0.5, -py / dy) : 1e9;
  const a = dx * dx + dz * dz;
  const b = 2 * (px * dx + pz * dz);
  const c = px * px + pz * pz - domeR * domeR;
  let tRim = 6500;
  if (a > 1e-8) {
    const disc = Math.max(0, b * b - 4 * a * c);
    tRim = Math.max(0.5, (-b + Math.sqrt(disc)) / (2 * a));
  }
  const tLimit = Math.min(tGround, tRim, 6500);

  const fAt = (t: number): number => {
    const qx = px + t * dx;
    const qy = py + t * dy;
    const qz = pz + t * dz;
    const r = Math.hypot(qx, qz);
    return qy - domeHeightAtRadius(r, heightH, convexityP, domeR);
  };

  const steps = 28;
  const tStart = 0.6;
  let prevT = tStart;
  let prevF = fAt(tStart);
  if (prevF >= 0 && tStart < tLimit) {
    // Already at or slightly above surface (e.g. near rim), nudge inward or bisect
    prevF = -0.01;
  }

  for (let i = 1; i <= steps; i++) {
    const curT = tStart + ((tLimit - tStart) * i) / steps;
    const curF = fAt(curT);
    if (curF >= 0) {
      let lo = prevT;
      let hi = curT;
      for (let it = 0; it < 12; it++) {
        const mid = 0.5 * (lo + hi);
        if (fAt(mid) >= 0) hi = mid;
        else lo = mid;
      }
      const hitT = 0.5 * (lo + hi);
      return {
        hitType: 'dome',
        t: hitT,
        x: px + hitT * dx,
        y: Math.max(0.2, py + hitT * dy),
        z: pz + hitT * dz,
      };
    }
    prevT = curT;
    prevF = curF;
  }

  // Ground absorption at y = 0 (or rim grounding)
  const gx = px + tLimit * dx;
  const gz = pz + tLimit * dz;
  const rG = Math.hypot(gx, gz);
  if (rG > domeR) {
    const sc = (domeR - 2) / rG;
    return {
      hitType: 'ground',
      t: tLimit,
      x: gx * sc,
      y: 0,
      z: gz * sc,
    };
  }
  return {
    hitType: 'ground',
    t: tLimit,
    x: gx,
    y: 0,
    z: gz,
  };
}

export interface DomeFocusStats {
  hotX: number;
  hotY: number;
  hotZ: number;
  focusRadiusUnits: number;
  focusHeightUnits: number;
  dominantBounce: number;
  multiBounceRays: number;
  groundAbsorptions: number;
  totalDomeBounces: number;
}

export interface DomeTraceVisualResult extends DomeFocusStats {
  segmentCount: number;
  domeHitCount: number;
  groundHitCount: number;
}

// Colors per bounce order (RGB 0..1)
const BOUNCE_COLORS: ReadonlyArray<readonly [number, number, number]> = [
  [0.99, 0.86, 0.25], // Bounce 0 (Incident Sun -> Dome 1): Warm Sun Gold
  [0.98, 0.57, 0.16], // Bounce 1 (Dome 1 -> Next): Amber Orange
  [0.22, 0.85, 0.98], // Bounce 2 (Dome 2 -> Next): Electric Cyan
  [0.72, 0.54, 0.99], // Bounce 3+: Violet Ice
];

function trace2DCausticFocus(
  sunX: number,
  sunY: number,
  sunZ: number,
  heightH: number,
  convexityP: number,
  domeR = KOBAYASHI_OUTER_RING_R
): {
  focusR: number;
  focusY: number;
  dominantBounce: number;
} {
  const sHLen = Math.hypot(sunX, sunZ) || 1;
  const awayX = -sunX / sHLen;
  const awayZ = -sunZ / sHLen;
  const rSunSigned = -sHLen; // Sun sits on negative s axis relative to awayX/awayZ

  const nBuf: [number, number, number] = [0, -1, 0];

  interface Seg2D {
    s0: number;
    y0: number;
    s1: number;
    y1: number;
    bounce: number;
    elevIdx: number;
  }
  const segs: Seg2D[] = [];

  // Sweep full 2D meridian from 4 deg (anti-solar horizon) up over zenith to 146 deg (Sun-side dome shoulder)
  const numElevs = 56;
  for (let ei = 0; ei < numElevs; ei++) {
    const elevDeg = 4 + (ei / (numElevs - 1)) * 142;
    const rad = (elevDeg * Math.PI) / 180;
    let px = rSunSigned * awayX;
    let py = sunY;
    let pz = rSunSigned * awayZ;
    let dx = Math.cos(rad) * awayX;
    let dy = Math.sin(rad);
    let dz = Math.cos(rad) * awayZ;

    for (let b = 0; b < DOME_MAX_BOUNCES; b++) {
      const hit = intersectDomeOrGround(px, py, pz, dx, dy, dz, heightH, convexityP, domeR);
      const s0 = px * awayX + pz * awayZ;
      const s1 = hit.x * awayX + hit.z * awayZ;
      if (b >= 1) {
        segs.push({ s0, y0: py, s1, y1: hit.y, bounce: b, elevIdx: ei });
      }
      if (hit.hitType === 'ground') break;
      domeInwardNormal(hit.x, hit.z, heightH, convexityP, domeR, nBuf);
      const dot = dx * nBuf[0] + dy * nBuf[1] + dz * nBuf[2];
      dx = dx - 2 * dot * nBuf[0];
      dy = dy - 2 * dot * nBuf[1];
      dz = dz - 2 * dot * nBuf[2];
      const inv = 1 / (Math.hypot(dx, dy, dz) || 1);
      dx *= inv;
      dy *= inv;
      dz *= inv;
      px = hit.x + nBuf[0] * 0.4;
      py = Math.max(0.3, hit.y + nBuf[1] * 0.4);
      pz = hit.z + nBuf[2] * 0.4;
    }
  }

  // Compute adjacent-ray caustic intersections (true geometric envelope!)
  let bestScore = -1;
  let bestS = 1490;
  let bestY = 48;
  let bestBounce = 2;

  const points: Array<{ s: number; y: number; weight: number; bounce: number }> = [];

  for (let i = 0; i < segs.length; i++) {
    const a = segs[i];
    for (let j = i + 1; j < segs.length; j++) {
      const b = segs[j];
      if (Math.abs(a.elevIdx - b.elevIdx) > 4) continue;
      if (a.bounce !== b.bounce) continue;

      const dax = a.s1 - a.s0;
      const day = a.y1 - a.y0;
      const dbx = b.s1 - b.s0;
      const dby = b.y1 - b.y0;
      const denom = dax * dby - day * dbx;
      if (Math.abs(denom) < 1e-4) continue;

      const t = ((b.s0 - a.s0) * dby - (b.y0 - a.y0) * dbx) / denom;
      const u = ((b.s0 - a.s0) * day - (b.y0 - a.y0) * dax) / denom;
      if (t < 0.04 || t > 0.98 || u < 0.04 || u > 0.98) continue;

      const ix = a.s0 + t * dax;
      const iy = a.y0 + t * day;
      if (ix < 180 || ix > domeR - 35 || iy < 8 || iy > heightH * 0.62) continue;

      // Prefer outer-world cold caustic crossings beyond Antarctica (s > KOBAYASHI_INNER_ICE_R) and low-to-mid sky
      const outerBoost = ix >= KOBAYASHI_INNER_ICE_R * 0.95 ? 4.0 : 0.45;
      const lowAltBoost = iy <= 420 ? 1.8 : 0.65;
      const bounceBoost = a.bounce >= 2 ? 2.4 : 1.0;
      const w = outerBoost * lowAltBoost * bounceBoost;
      points.push({ s: ix, y: iy, weight: w, bounce: a.bounce });
    }
  }

  if (points.length > 0) {
    // Kernel density estimator over caustic intersections
    const sigma = 140;
    const inv2Sig2 = 1 / (2 * sigma * sigma);
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      let density = 0;
      let sumS = 0;
      let sumY = 0;
      let sumW = 0;
      for (let k = 0; k < points.length; k++) {
        const q = points[k];
        const d2 = (p.s - q.s) * (p.s - q.s) + (p.y - q.y) * (p.y - q.y);
        const kern = q.weight * Math.exp(-d2 * inv2Sig2);
        density += kern;
        sumS += q.s * kern;
        sumY += q.y * kern;
        sumW += kern;
      }
      if (density > bestScore && sumW > 0) {
        bestScore = density;
        bestS = sumS / sumW;
        bestY = sumY / sumW;
        bestBounce = p.bounce;
      }
    }
  } else {
    // Smooth geometric fallback weighted by ground hits of reflected rays in outer hemisphere
    let sumS = 0;
    let sumY = 0;
    let cnt = 0;
    for (const s of segs) {
      if (s.s1 > 200) {
        sumS += s.s1;
        sumY += Math.max(24, s.y1 + 26);
        cnt++;
      }
    }
    if (cnt > 0) {
      bestS = Math.min(domeR - 90, Math.max(520, sumS / cnt));
      bestY = Math.min(heightH * 0.4, sumY / cnt);
      bestBounce = 1;
    }
  }

  return {
    focusR: Math.max(220, Math.min(domeR - 80, bestS)),
    focusY: Math.max(24, Math.min(heightH * 0.65, bestY)),
    dominantBounce: bestBounce,
  };
}

// Small memo cache so telemetry + UI queries share zero-overhead exact dome focus
const FOCUS_CACHE = new Map<string, DomeFocusStats>();

export function solveDomeCausticFocus(
  sunX: number,
  sunY: number,
  sunZ: number,
  heightH = DEFAULT_DOME_HEIGHT,
  convexityP = DEFAULT_DOME_CONVEXITY,
  domeR = KOBAYASHI_OUTER_RING_R
): DomeFocusStats {
  const key = `${Math.round(sunX * 2)}_${Math.round(sunZ * 2)}_${Math.round(heightH)}_${Math.round(convexityP * 100)}`;
  const cached = FOCUS_CACHE.get(key);
  if (cached) return cached;

  const sHLen = Math.hypot(sunX, sunZ) || 1;
  const awayX = -sunX / sHLen;
  const awayZ = -sunZ / sHLen;

  const caustic2D = trace2DCausticFocus(sunX, sunY, sunZ, heightH, convexityP, domeR);
  const perpX = -awayZ;
  const perpZ = awayX;

  // Quick 3D bounce counter for stats
  const nBuf: [number, number, number] = [0, -1, 0];
  let multiBounceRays = 0;
  let groundAbsorptions = 0;
  let totalDomeBounces = 0;

  for (let ai = 0; ai < DOME_RAY_AZIMUTHS; ai++) {
    const azAng = (ai / DOME_RAY_AZIMUTHS) * Math.PI * 2;
    const dirHx = Math.cos(azAng) * awayX + Math.sin(azAng) * perpX;
    const dirHz = Math.cos(azAng) * awayZ + Math.sin(azAng) * perpZ;
    for (let ei = 0; ei < DOME_RAY_ELEV_COUNT; ei++) {
      const elRad = (LAUNCH_ELEV_DEG[ei] * Math.PI) / 180;
      let px = sunX;
      let py = sunY;
      let pz = sunZ;
      let dx = Math.cos(elRad) * dirHx;
      let dy = Math.sin(elRad);
      let dz = Math.cos(elRad) * dirHz;
      let bounces = 0;
      for (let b = 0; b < DOME_MAX_BOUNCES; b++) {
        const hit = intersectDomeOrGround(px, py, pz, dx, dy, dz, heightH, convexityP, domeR);
        if (hit.hitType === 'ground') {
          groundAbsorptions++;
          break;
        }
        bounces++;
        totalDomeBounces++;
        domeInwardNormal(hit.x, hit.z, heightH, convexityP, domeR, nBuf);
        const dot = dx * nBuf[0] + dy * nBuf[1] + dz * nBuf[2];
        dx = dx - 2 * dot * nBuf[0];
        dy = dy - 2 * dot * nBuf[1];
        dz = dz - 2 * dot * nBuf[2];
        const inv = 1 / (Math.hypot(dx, dy, dz) || 1);
        dx *= inv;
        dy *= inv;
        dz *= inv;
        px = hit.x + nBuf[0] * 0.4;
        py = Math.max(0.3, hit.y + nBuf[1] * 0.4);
        pz = hit.z + nBuf[2] * 0.4;
        if (b === DOME_MAX_BOUNCES - 1) {
          // Final drop toward ground absorption
          const lastHit = intersectDomeOrGround(px, py, pz, dx, dy, dz, heightH, convexityP, domeR);
          if (lastHit.hitType === 'ground') groundAbsorptions++;
        }
      }
      if (bounces >= 2) multiBounceRays++;
    }
  }

  const res: DomeFocusStats = {
    hotX: awayX * caustic2D.focusR,
    hotY: caustic2D.focusY,
    hotZ: awayZ * caustic2D.focusR,
    focusRadiusUnits: caustic2D.focusR,
    focusHeightUnits: caustic2D.focusY,
    dominantBounce: caustic2D.dominantBounce,
    multiBounceRays,
    groundAbsorptions,
    totalDomeBounces,
  };

  if (FOCUS_CACHE.size > 160) FOCUS_CACHE.clear();
  FOCUS_CACHE.set(key, res);
  return res;
}

/**
 * Populates zero-GC Three.js Float32Arrays for all 3D multi-bounce dome rays,
 * dome reflection nodes, and ground absorption points.
 */
export function traceDomeMultiBounceVisuals(
  sunX: number,
  sunY: number,
  sunZ: number,
  heightH: number,
  convexityP: number,
  segPosOut: Float32Array,
  segColOut: Float32Array,
  domeHitPosOut: Float32Array,
  domeHitColOut: Float32Array,
  groundHitPosOut: Float32Array,
  domeR = KOBAYASHI_OUTER_RING_R
): DomeTraceVisualResult {
  const sHLen = Math.hypot(sunX, sunZ) || 1;
  const awayX = -sunX / sHLen;
  const awayZ = -sunZ / sHLen;
  const perpX = -awayZ;
  const perpZ = awayX;

  const nBuf: [number, number, number] = [0, -1, 0];
  let segmentCount = 0;
  let domeHitCount = 0;
  let groundHitCount = 0;
  let multiBounceRays = 0;
  let totalDomeBounces = 0;

  for (let ai = 0; ai < DOME_RAY_AZIMUTHS; ai++) {
    // Concentrate slightly more rays toward the anti-solar side while keeping full 360° dome coverage
    const u = ai / DOME_RAY_AZIMUTHS;
    const azAng = u * Math.PI * 2;
    const dirHx = Math.cos(azAng) * awayX + Math.sin(azAng) * perpX;
    const dirHz = Math.cos(azAng) * awayZ + Math.sin(azAng) * perpZ;

    for (let ei = 0; ei < DOME_RAY_ELEV_COUNT; ei++) {
      const elRad = (LAUNCH_ELEV_DEG[ei] * Math.PI) / 180;
      let px = sunX;
      let py = sunY;
      let pz = sunZ;
      let dx = Math.cos(elRad) * dirHx;
      let dy = Math.sin(elRad);
      let dz = Math.cos(elRad) * dirHz;

      let rayDomeBounces = 0;
      for (let b = 0; b <= DOME_MAX_BOUNCES; b++) {
        if (segmentCount >= DOME_MAX_SEGMENTS) break;

        // If we exceeded max dome bounces, force final ray straight down onto ground if it's still bouncing
        const hit =
          b === DOME_MAX_BOUNCES
            ? intersectDomeOrGround(
                px,
                py,
                pz,
                dx,
                dy < -0.05 ? dy : -0.35,
                dz,
                heightH,
                convexityP,
                domeR
              )
            : intersectDomeOrGround(px, py, pz, dx, dy, dz, heightH, convexityP, domeR);

        const c = BOUNCE_COLORS[Math.min(b, BOUNCE_COLORS.length - 1)];
        const sBase = segmentCount * 6;
        segPosOut[sBase] = px;
        segPosOut[sBase + 1] = py;
        segPosOut[sBase + 2] = pz;
        segPosOut[sBase + 3] = hit.x;
        segPosOut[sBase + 4] = hit.y;
        segPosOut[sBase + 5] = hit.z;

        segColOut[sBase] = c[0];
        segColOut[sBase + 1] = c[1];
        segColOut[sBase + 2] = c[2];
        segColOut[sBase + 3] = c[0];
        segColOut[sBase + 4] = c[1];
        segColOut[sBase + 5] = c[2];
        segmentCount++;

        if (hit.hitType === 'ground') {
          if (groundHitCount < DOME_TOTAL_RAYS) {
            const gBase = groundHitCount * 3;
            groundHitPosOut[gBase] = hit.x;
            groundHitPosOut[gBase + 1] = 1.6;
            groundHitPosOut[gBase + 2] = hit.z;
            groundHitCount++;
          }
          break;
        }

        rayDomeBounces++;
        totalDomeBounces++;

        if (domeHitCount < DOME_MAX_DOME_HITS) {
          const dBase = domeHitCount * 3;
          domeHitPosOut[dBase] = hit.x;
          domeHitPosOut[dBase + 1] = hit.y;
          domeHitPosOut[dBase + 2] = hit.z;
          const nextC = BOUNCE_COLORS[Math.min(b + 1, BOUNCE_COLORS.length - 1)];
          domeHitColOut[dBase] = nextC[0];
          domeHitColOut[dBase + 1] = nextC[1];
          domeHitColOut[dBase + 2] = nextC[2];
          domeHitCount++;
        }

        domeInwardNormal(hit.x, hit.z, heightH, convexityP, domeR, nBuf);
        const dot = dx * nBuf[0] + dy * nBuf[1] + dz * nBuf[2];
        dx = dx - 2 * dot * nBuf[0];
        dy = dy - 2 * dot * nBuf[1];
        dz = dz - 2 * dot * nBuf[2];
        const inv = 1 / (Math.hypot(dx, dy, dz) || 1);
        dx *= inv;
        dy *= inv;
        dz *= inv;
        px = hit.x + nBuf[0] * 0.4;
        py = Math.max(0.3, hit.y + nBuf[1] * 0.4);
        pz = hit.z + nBuf[2] * 0.4;
      }

      if (rayDomeBounces >= 2) multiBounceRays++;
    }
  }

  const focusStats = solveDomeCausticFocus(sunX, sunY, sunZ, heightH, convexityP, domeR);

  return {
    ...focusStats,
    multiBounceRays,
    groundAbsorptions: groundHitCount,
    totalDomeBounces,
    segmentCount,
    domeHitCount,
    groundHitCount,
  };
}
