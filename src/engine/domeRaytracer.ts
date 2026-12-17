import { KOBAYASHI_INNER_ICE_R, KOBAYASHI_OUTER_RING_R } from '../data/kobayashiLands';

export type FirmamentShapeMode = 'waterSphere' | 'upperCap';

export const DEFAULT_FIRMAMENT_SHAPE: FirmamentShapeMode = 'waterSphere';
export const DEFAULT_DOME_HEIGHT = 1150; // Optimal aqueous sphere height for Union Glacier South-Midnight 2nd Sun alignment
export const DEFAULT_DOME_CONVEXITY = 2.75; // Superellipsoid exponent focusing caustic at r ~ 40,867 km (194.8 deg S)
export const DEFAULT_FIRMAMENT_WATER_IOR = 1.333; // Pure liquid water refractive index (critical angle 48.6 deg)
export const DEFAULT_FIRMAMENT_SHELL_THICKNESS = 180; // Radial thickness of spherical water shell

export const MIN_DOME_HEIGHT = 900;
export const MAX_DOME_HEIGHT = 3200;
export const MIN_DOME_CONVEXITY = 1.2;
export const MAX_DOME_CONVEXITY = 3.6;
export const MIN_WATER_IOR = 1.0;
export const MAX_WATER_IOR = 1.55;
export const MIN_SHELL_THICKNESS = 40;
export const MAX_SHELL_THICKNESS = 420;

export const DOME_MAX_BOUNCES = 4;
export const SHELL_MAX_BOUNCES = 5;
export const DOME_RAY_AZIMUTHS = 18;
export const DOME_RAY_ELEV_COUNT = 5;
export const DOME_TOTAL_RAYS = DOME_RAY_AZIMUTHS * DOME_RAY_ELEV_COUNT; // 90 cavity rays
export const SHELL_RAY_AZIMUTHS = 12;
export const SHELL_RAY_ELEV_COUNT = 4;
export const DOME_MAX_SEGMENTS = 780;
export const DOME_MAX_DOME_HITS = 640;

const LAUNCH_ELEV_DEG = [12, 42, 66, 75, 82] as const;
const SHELL_LAUNCH_ELEV_DEG = [10, 32, 54, 74] as const;

export interface FirmamentOpticalConfig {
  shape: FirmamentShapeMode;
  heightH: number;
  convexityP: number;
  waterIor: number;
  shellThickness: number;
  domeR?: number;
}

/**
 * Signed/half-height profile of the inner Firmament surface at horizontal radius r:
 * - 'waterSphere': superellipsoid (r/R)^p + |y/H|^p = 1  ->  y = +-H * (1 - (r/R)^p)^(1/p)
 *   At H = R and p = 2.0, this is an exact Euclidean sphere x^2 + y^2 + z^2 = R^2.
 * - 'upperCap': upper dome profile y(r) = H * (1 - (r/R)^p)
 */
export function domeHeightAtRadius(
  r: number,
  heightH = DEFAULT_DOME_HEIGHT,
  convexityP = DEFAULT_DOME_CONVEXITY,
  domeR = KOBAYASHI_OUTER_RING_R,
  shape: FirmamentShapeMode = DEFAULT_FIRMAMENT_SHAPE
): number {
  if (r >= domeR) return 0;
  const rn = Math.max(0, r / domeR);
  const core = Math.max(0, 1 - Math.pow(rn, convexityP));
  if (shape === 'waterSphere') {
    return heightH * Math.pow(core, 1 / convexityP);
  }
  return heightH * core;
}

/**
 * Projects any unit direction or spherical angle (phi elevation, azimuth) onto the closed
 * inner or outer firmament superellipsoid surface at scale (R, H).
 */
export function projectDirToFirmamentSurface(
  ux: number,
  uy: number,
  uz: number,
  heightH = DEFAULT_DOME_HEIGHT,
  convexityP = DEFAULT_DOME_CONVEXITY,
  domeR = KOBAYASHI_OUTER_RING_R
): [number, number, number] {
  const hr = Math.hypot(ux, uz);
  const ay = Math.abs(uy);
  const termR = hr > 1e-6 ? Math.pow(hr / domeR, convexityP) : 0;
  const termY = ay > 1e-6 ? Math.pow(ay / heightH, convexityP) : 0;
  const denom = Math.pow(termR + termY, 1 / convexityP) || 1;
  const s = 1 / denom;
  return [ux * s, uy * s, uz * s];
}

/**
 * Implicit surface residual for inner or outer shell:
 * Positive = outside surface; Negative = inside enclosed volume.
 */
function shellImplicitF(
  x: number,
  y: number,
  z: number,
  heightH: number,
  convexityP: number,
  domeR: number,
  shape: FirmamentShapeMode
): number {
  const r = Math.hypot(x, z);
  if (shape === 'waterSphere') {
    const rn = r / domeR;
    const yn = Math.abs(y) / heightH;
    return Math.pow(rn, convexityP) + Math.pow(yn, convexityP) - 1;
  }
  return y - domeHeightAtRadius(r, heightH, convexityP, domeR, 'upperCap');
}

/**
 * Computes unit INWARD normal pointing toward the cavity origin (0,0,0) for waterSphere,
 * or pointing downward/inward into the cavity for upperCap.
 */
function firmamentInwardNormal(
  x: number,
  y: number,
  z: number,
  heightH: number,
  convexityP: number,
  domeR: number,
  shape: FirmamentShapeMode,
  out: [number, number, number]
): void {
  const r = Math.hypot(x, z);
  if (shape === 'waterSphere') {
    const kR =
      r > 1e-4 ? (convexityP * Math.pow(r / domeR, convexityP - 1)) / (domeR * r) : 0;
    const ay = Math.abs(y);
    const sgnY = y >= 0 ? 1 : -1;
    const kY =
      ay > 1e-4
        ? (sgnY * convexityP * Math.pow(ay / heightH, convexityP - 1)) / heightH
        : 0;
    const gx = kR * x;
    const gy = kY;
    const gz = kR * z;
    const len = Math.hypot(gx, gy, gz);
    if (len < 1e-7) {
      out[0] = 0;
      out[1] = y >= 0 ? -1 : 1;
      out[2] = 0;
      return;
    }
    const inv = 1 / len;
    out[0] = -gx * inv;
    out[1] = -gy * inv;
    out[2] = -gz * inv;
    return;
  }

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

/**
 * Exact unpolarized Fresnel reflectance R = 0.5 * (Rs + Rp) for interface n1 -> n2.
 * Returns { R, totalInternalReflection, refrDir }.
 */
function fresnelSnell(
  dx: number,
  dy: number,
  dz: number,
  nx: number,
  ny: number,
  nz: number,
  n1: number,
  n2: number
): {
  R: number;
  tir: boolean;
  rx: number;
  ry: number;
  rz: number;
  tx: number;
  ty: number;
  tz: number;
  cosI: number;
} {
  // Ensure normal faces against incoming ray (n dot d < 0)
  let fnx = nx;
  let fny = ny;
  let fnz = nz;
  let cosI = -(dx * fnx + dy * fny + dz * fnz);
  if (cosI < 0) {
    fnx = -fnx;
    fny = -fny;
    fnz = -fnz;
    cosI = -cosI;
  }
  cosI = Math.min(1, Math.max(0, cosI));

  // Pure specular reflection vector
  const rxRaw = dx + 2 * cosI * fnx;
  const ryRaw = dy + 2 * cosI * fny;
  const rzRaw = dz + 2 * cosI * fnz;
  const invR = 1 / (Math.hypot(rxRaw, ryRaw, rzRaw) || 1);
  const rx = rxRaw * invR;
  const ry = ryRaw * invR;
  const rz = rzRaw * invR;

  if (Math.abs(n1 - n2) < 1e-4) {
    return { R: 0.02, tir: false, rx, ry, rz, tx: dx, ty: dy, tz: dz, cosI };
  }

  const eta = n1 / n2;
  const sin2T = eta * eta * Math.max(0, 1 - cosI * cosI);
  if (sin2T >= 1.0) {
    // 100% Total Internal Reflection (exceeded critical angle arcsin(n2/n1))
    return { R: 1.0, tir: true, rx, ry, rz, tx: rx, ty: ry, tz: rz, cosI };
  }

  const cosT = Math.sqrt(1 - sin2T);
  const rsNum = n1 * cosI - n2 * cosT;
  const rsDen = n1 * cosI + n2 * cosT;
  const rpNum = n1 * cosT - n2 * cosI;
  const rpDen = n1 * cosT + n2 * cosI;
  const rs = rsDen !== 0 ? rsNum / rsDen : 1;
  const rp = rpDen !== 0 ? rpNum / rpDen : 1;
  const R = Math.min(1, Math.max(0, 0.5 * (rs * rs + rp * rp)));

  const k = eta * cosI - cosT;
  const txRaw = eta * dx + k * fnx;
  const tyRaw = eta * dy + k * fny;
  const tzRaw = eta * dz + k * fnz;
  const invT = 1 / (Math.hypot(txRaw, tyRaw, tzRaw) || 1);

  return {
    R,
    tir: false,
    rx,
    ry,
    rz,
    tx: txRaw * invT,
    ty: tyRaw * invT,
    tz: tzRaw * invT,
    cosI,
  };
}

export interface DomeRayStepResult {
  hitType: 'dome' | 'ground';
  t: number;
  x: number;
  y: number;
  z: number;
}

function intersectInnerCavity(
  px: number,
  py: number,
  pz: number,
  dx: number,
  dy: number,
  dz: number,
  heightH: number,
  convexityP: number,
  domeR: number,
  shape: FirmamentShapeMode
): DomeRayStepResult {
  // Ground plane absorption inside upper hemisphere y = 0 when heading downward
  const tGround = py > 0.25 && dy < -1e-5 ? Math.max(0.5, -py / dy) : 1e9;
  const maxBox = Math.max(domeR, heightH) * 2.4;
  const tLimit = Math.min(tGround, maxBox);

  const steps = 32;
  const tStart = 0.7;
  let prevT = tStart;
  let prevF = shellImplicitF(
    px + tStart * dx,
    py + tStart * dy,
    pz + tStart * dz,
    heightH,
    convexityP,
    domeR,
    shape
  );
  if (prevF >= 0 && tStart < tLimit) prevF = -0.01;

  for (let i = 1; i <= steps; i++) {
    const curT = tStart + ((tLimit - tStart) * i) / steps;
    const curF = shellImplicitF(
      px + curT * dx,
      py + curT * dy,
      pz + curT * dz,
      heightH,
      convexityP,
      domeR,
      shape
    );
    if (curF >= 0) {
      let lo = prevT;
      let hi = curT;
      for (let it = 0; it < 12; it++) {
        const mid = 0.5 * (lo + hi);
        const fMid = shellImplicitF(
          px + mid * dx,
          py + mid * dy,
          pz + mid * dz,
          heightH,
          convexityP,
          domeR,
          shape
        );
        if (fMid >= 0) hi = mid;
        else lo = mid;
      }
      const hitT = 0.5 * (lo + hi);
      const hx = px + hitT * dx;
      const hy = py + hitT * dy;
      const hz = pz + hitT * dz;
      return {
        hitType: 'dome',
        t: hitT,
        x: hx,
        y: shape === 'upperCap' ? Math.max(0.2, hy) : hy,
        z: hz,
      };
    }
    prevT = curT;
    prevF = curF;
  }

  const gx = px + tLimit * dx;
  const gz = pz + tLimit * dz;
  const rG = Math.hypot(gx, gz);
  if (rG > domeR) {
    const sc = (domeR - 2) / rG;
    return { hitType: 'ground', t: tLimit, x: gx * sc, y: 0, z: gz * sc };
  }
  return { hitType: 'ground', t: tLimit, x: gx, y: 0, z: gz };
}

/**
 * Intersects a ray travelling INSIDE the aqueous shell (between S_in and S_out)
 * with either the outer water-void wall S_out (F_out >= 0) or back into the inner wall S_in (F_in <= 0).
 */
function intersectInsideWaterShell(
  px: number,
  py: number,
  pz: number,
  dx: number,
  dy: number,
  dz: number,
  heightH: number,
  convexityP: number,
  domeR: number,
  shellThickness: number,
  shape: FirmamentShapeMode
): { hitWall: 'outer' | 'inner'; t: number; x: number; y: number; z: number } {
  const rOut = domeR + shellThickness;
  const hOut = heightH + shellThickness;
  const tLimit = Math.max(rOut, hOut) * 2.2;
  const steps = 36;
  const tStart = 1.2;
  let prevT = tStart;

  for (let i = 1; i <= steps; i++) {
    const curT = tStart + ((tLimit - tStart) * i) / steps;
    const qx = px + curT * dx;
    const qy = py + curT * dy;
    const qz = pz + curT * dz;

    const fOut = shellImplicitF(qx, qy, qz, hOut, convexityP, rOut, shape);
    if (fOut >= 0) {
      let lo = prevT;
      let hi = curT;
      for (let it = 0; it < 11; it++) {
        const mid = 0.5 * (lo + hi);
        if (
          shellImplicitF(
            px + mid * dx,
            py + mid * dy,
            pz + mid * dz,
            hOut,
            convexityP,
            rOut,
            shape
          ) >= 0
        ) {
          hi = mid;
        } else {
          lo = mid;
        }
      }
      const hitT = 0.5 * (lo + hi);
      return {
        hitWall: 'outer',
        t: hitT,
        x: px + hitT * dx,
        y: py + hitT * dy,
        z: pz + hitT * dz,
      };
    }

    const fIn = shellImplicitF(qx, qy, qz, heightH, convexityP, domeR, shape);
    if (fIn <= 0 && i >= 2) {
      let lo = prevT;
      let hi = curT;
      for (let it = 0; it < 11; it++) {
        const mid = 0.5 * (lo + hi);
        if (
          shellImplicitF(
            px + mid * dx,
            py + mid * dy,
            pz + mid * dz,
            heightH,
            convexityP,
            domeR,
            shape
          ) <= 0
        ) {
          hi = mid;
        } else {
          lo = mid;
        }
      }
      const hitT = 0.5 * (lo + hi);
      return {
        hitWall: 'inner',
        t: hitT,
        x: px + hitT * dx,
        y: py + hitT * dy,
        z: pz + hitT * dz,
      };
    }
    prevT = curT;
  }

  return {
    hitWall: 'outer',
    t: tLimit * 0.5,
    x: px + tLimit * 0.5 * dx,
    y: py + tLimit * 0.5 * dy,
    z: pz + tLimit * 0.5 * dz,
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
  tirBounceCount: number;
  refractedRayCount: number;
  criticalAngleDeg: number;
  avgFresnelPct: number;
}

export interface DomeTraceVisualResult extends DomeFocusStats {
  segmentCount: number;
  domeHitCount: number;
  groundHitCount: number;
}

// Colors per optical branch/order (RGB 0..1)
const CAVITY_BOUNCE_COLORS: ReadonlyArray<readonly [number, number, number]> = [
  [0.99, 0.86, 0.25], // Bounce 0 (Incident Sun -> Inner Water Wall): Warm Sun Gold
  [0.98, 0.57, 0.16], // Bounce 1 (Fresnel Reflected): Amber Orange
  [0.24, 0.82, 0.98], // Bounce 2 (2nd Cavity Bounce): Electric Cyan
  [0.72, 0.54, 0.99], // Bounce 3+: Violet Ice
];
const WATER_REFRACT_COLOR: readonly [number, number, number] = [0.06, 0.92, 0.96]; // Snell entry inside water shell
const WATER_TIR_COLOR: readonly [number, number, number] = [0.20, 0.95, 0.65]; // Total Internal Reflection inside water
const WATER_REEMERGE_COLOR: readonly [number, number, number] = [0.45, 0.98, 0.99]; // Caustic exit back into cavity

function trace2DCausticFocus(
  sunX: number,
  sunY: number,
  sunZ: number,
  heightH: number,
  convexityP: number,
  domeR = KOBAYASHI_OUTER_RING_R,
  shape: FirmamentShapeMode = DEFAULT_FIRMAMENT_SHAPE,
  waterIor = DEFAULT_FIRMAMENT_WATER_IOR,
  shellThickness = DEFAULT_FIRMAMENT_SHELL_THICKNESS
): {
  focusR: number;
  focusY: number;
  dominantBounce: number;
  tirHits: number;
  avgFresnelPct: number;
} {
  const sHLen = Math.hypot(sunX, sunZ) || 1;
  const awayX = -sunX / sHLen;
  const awayZ = -sunZ / sHLen;
  const rSunSigned = -sHLen;
  const nBuf: [number, number, number] = [0, -1, 0];

  interface Seg2D {
    s0: number;
    y0: number;
    s1: number;
    y1: number;
    bounce: number;
    elevIdx: number;
    weight: number;
  }
  const segs: Seg2D[] = [];
  let tirHits = 0;
  let fresnelSum = 0;
  let fresnelSamples = 0;

  const numElevs = 52;
  for (let ei = 0; ei < numElevs; ei++) {
    const elevDeg = 4 + (ei / (numElevs - 1)) * 142;
    const rad = (elevDeg * Math.PI) / 180;
    let px = rSunSigned * awayX;
    let py = sunY;
    let pz = rSunSigned * awayZ;
    let dx = Math.cos(rad) * awayX;
    let dy = Math.sin(rad);
    let dz = Math.cos(rad) * awayZ;

    // Also store first hit to trace the Snell+TIR water-shell branch!
    let shellEntry: {
      x: number;
      y: number;
      z: number;
      tx: number;
      ty: number;
      tz: number;
      transWeight: number;
    } | null = null;

    let rayWeight = 1.0;
    for (let b = 0; b < DOME_MAX_BOUNCES; b++) {
      const hit = intersectInnerCavity(px, py, pz, dx, dy, dz, heightH, convexityP, domeR, shape);
      const s0 = px * awayX + pz * awayZ;
      const s1 = hit.x * awayX + hit.z * awayZ;
      if (b >= 1) {
        segs.push({ s0, y0: py, s1, y1: hit.y, bounce: b, elevIdx: ei, weight: rayWeight });
      }
      if (hit.hitType === 'ground') break;

      firmamentInwardNormal(hit.x, hit.y, hit.z, heightH, convexityP, domeR, shape, nBuf);
      const opt = fresnelSnell(dx, dy, dz, nBuf[0], nBuf[1], nBuf[2], 1.0, waterIor);
      fresnelSum += opt.R;
      fresnelSamples++;

      if (b === 0 && waterIor > 1.02) {
        shellEntry = {
          x: hit.x - nBuf[0] * 1.4,
          y: hit.y - nBuf[1] * 1.4,
          z: hit.z - nBuf[2] * 1.4,
          tx: opt.tx,
          ty: opt.ty,
          tz: opt.tz,
          transWeight: Math.max(0.15, 1.0 - opt.R),
        };
      }

      // Boost grazing Fresnel weighting on dry mirror vs water
      const bounceGain = waterIor <= 1.02 ? 0.92 : 0.25 + 0.75 * opt.R;
      rayWeight *= bounceGain;
      dx = opt.rx;
      dy = opt.ry;
      dz = opt.rz;
      px = hit.x + nBuf[0] * 0.8;
      py = shape === 'upperCap' ? Math.max(0.3, hit.y + nBuf[1] * 0.8) : hit.y + nBuf[1] * 0.8;
      pz = hit.z + nBuf[2] * 0.8;
    }

    // Trace the Snell-refracted & TIR branch inside the spherical aqueous layer
    if (shellEntry && waterIor > 1.02) {
      let sx = shellEntry.x;
      let sy = shellEntry.y;
      let sz = shellEntry.z;
      let sdx = shellEntry.tx;
      let sdy = shellEntry.ty;
      let sdz = shellEntry.tz;
      const rOut = domeR + shellThickness;
      const hOut = heightH + shellThickness;

      for (let sb = 0; sb < SHELL_MAX_BOUNCES; sb++) {
        const sHit = intersectInsideWaterShell(
          sx,
          sy,
          sz,
          sdx,
          sdy,
          sdz,
          heightH,
          convexityP,
          domeR,
          shellThickness,
          shape
        );
        if (sHit.hitWall === 'outer') {
          firmamentInwardNormal(sHit.x, sHit.y, sHit.z, hOut, convexityP, rOut, shape, nBuf);
          const optOut = fresnelSnell(
            sdx,
            sdy,
            sdz,
            -nBuf[0],
            -nBuf[1],
            -nBuf[2],
            waterIor,
            1.0
          );
          if (optOut.tir) {
            tirHits++;
            sdx = optOut.rx;
            sdy = optOut.ry;
            sdz = optOut.rz;
            sx = sHit.x + nBuf[0] * 1.2;
            sy = sHit.y + nBuf[1] * 1.2;
            sz = sHit.z + nBuf[2] * 1.2;
            continue;
          } else {
            // Partially reflected back inward via Fresnel
            sdx = optOut.rx;
            sdy = optOut.ry;
            sdz = optOut.rz;
            sx = sHit.x + nBuf[0] * 1.2;
            sy = sHit.y + nBuf[1] * 1.2;
            sz = sHit.z + nBuf[2] * 1.2;
            if (optOut.R < 0.08) break;
          }
        } else {
          // Re-entered inner firmament wall (water -> air cavity!)
          firmamentInwardNormal(sHit.x, sHit.y, sHit.z, heightH, convexityP, domeR, shape, nBuf);
          const optIn = fresnelSnell(
            sdx,
            sdy,
            sdz,
            nBuf[0],
            nBuf[1],
            nBuf[2],
            waterIor,
            1.0
          );
          if (!optIn.tir) {
            const exHit = intersectInnerCavity(
              sHit.x + nBuf[0] * 1.4,
              sHit.y + nBuf[1] * 1.4,
              sHit.z + nBuf[2] * 1.4,
              optIn.tx,
              optIn.ty,
              optIn.tz,
              heightH,
              convexityP,
              domeR,
              shape
            );
            const es0 = sHit.x * awayX + sHit.z * awayZ;
            const es1 = exHit.x * awayX + exHit.z * awayZ;
            segs.push({
              s0: es0,
              y0: sHit.y,
              s1: es1,
              y1: exHit.y,
              bounce: 2,
              elevIdx: ei,
              weight: shellEntry.transWeight * 1.4,
            });
          }
          break;
        }
      }
    }
  }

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
      if (ix < 180 || ix > domeR - 35 || iy < 8 || iy > heightH * 0.65) continue;

      const outerBoost = ix >= KOBAYASHI_INNER_ICE_R * 0.95 ? 4.0 : 0.45;
      const lowAltBoost = iy <= 460 ? 1.8 : 0.65;
      const bounceBoost = a.bounce >= 2 ? 2.4 : 1.0;
      const w = outerBoost * lowAltBoost * bounceBoost * (a.weight + b.weight) * 0.5;
      points.push({ s: ix, y: iy, weight: w, bounce: a.bounce });
    }
  }

  if (points.length > 0) {
    const sigma = 145;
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
    let sumS = 0;
    let sumY = 0;
    let cnt = 0;
    for (const s of segs) {
      if (s.s1 > 200 && s.y1 >= 0) {
        sumS += s.s1;
        sumY += Math.max(24, s.y1 + 26);
        cnt++;
      }
    }
    if (cnt > 0) {
      bestS = Math.min(domeR - 90, Math.max(520, sumS / cnt));
      bestY = Math.min(heightH * 0.42, sumY / cnt);
      bestBounce = 1;
    }
  }

  return {
    focusR: Math.max(220, Math.min(domeR - 80, bestS)),
    focusY: Math.max(26, Math.min(heightH * 0.65, bestY)),
    dominantBounce: bestBounce,
    tirHits,
    avgFresnelPct: fresnelSamples > 0 ? Math.round((fresnelSum / fresnelSamples) * 100) : 100,
  };
}

const FOCUS_CACHE = new Map<string, DomeFocusStats>();

export function solveDomeCausticFocus(
  sunX: number,
  sunY: number,
  sunZ: number,
  heightH = DEFAULT_DOME_HEIGHT,
  convexityP = DEFAULT_DOME_CONVEXITY,
  domeR = KOBAYASHI_OUTER_RING_R,
  shape: FirmamentShapeMode = DEFAULT_FIRMAMENT_SHAPE,
  waterIor = DEFAULT_FIRMAMENT_WATER_IOR,
  shellThickness = DEFAULT_FIRMAMENT_SHELL_THICKNESS
): DomeFocusStats {
  const key = `${shape}_${Math.round(sunX * 2)}_${Math.round(sunZ * 2)}_${Math.round(heightH)}_${Math.round(convexityP * 100)}_${Math.round(waterIor * 1000)}_${Math.round(shellThickness)}`;
  const cached = FOCUS_CACHE.get(key);
  if (cached) return cached;

  const sHLen = Math.hypot(sunX, sunZ) || 1;
  const awayX = -sunX / sHLen;
  const awayZ = -sunZ / sHLen;
  const perpX = -awayZ;
  const perpZ = awayX;

  const caustic2D = trace2DCausticFocus(
    sunX,
    sunY,
    sunZ,
    heightH,
    convexityP,
    domeR,
    shape,
    waterIor,
    shellThickness
  );

  const nBuf: [number, number, number] = [0, -1, 0];
  let multiBounceRays = 0;
  let groundAbsorptions = 0;
  let totalDomeBounces = 0;
  let tirBounceCount = 0;
  let refractedRayCount = 0;
  const rOut = domeR + shellThickness;
  const hOut = heightH + shellThickness;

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
        const hit = intersectInnerCavity(px, py, pz, dx, dy, dz, heightH, convexityP, domeR, shape);
        if (hit.hitType === 'ground') {
          groundAbsorptions++;
          break;
        }
        bounces++;
        totalDomeBounces++;
        firmamentInwardNormal(hit.x, hit.y, hit.z, heightH, convexityP, domeR, shape, nBuf);
        const opt = fresnelSnell(dx, dy, dz, nBuf[0], nBuf[1], nBuf[2], 1.0, waterIor);
        dx = opt.rx;
        dy = opt.ry;
        dz = opt.rz;
        px = hit.x + nBuf[0] * 0.8;
        py = shape === 'upperCap' ? Math.max(0.3, hit.y + nBuf[1] * 0.8) : hit.y + nBuf[1] * 0.8;
        pz = hit.z + nBuf[2] * 0.8;
        if (b === DOME_MAX_BOUNCES - 1) {
          const lastHit = intersectInnerCavity(
            px,
            py,
            pz,
            dx,
            dy < -0.05 ? dy : -0.35,
            dz,
            heightH,
            convexityP,
            domeR,
            shape
          );
          if (lastHit.hitType === 'ground') groundAbsorptions++;
        }
      }
      if (bounces >= 2) multiBounceRays++;
    }
  }

  // Count aqueous Snell+TIR shell rays
  if (waterIor > 1.02) {
    for (let ai = 0; ai < SHELL_RAY_AZIMUTHS; ai++) {
      const azAng = (ai / SHELL_RAY_AZIMUTHS) * Math.PI * 2;
      const dirHx = Math.cos(azAng) * awayX + Math.sin(azAng) * perpX;
      const dirHz = Math.cos(azAng) * awayZ + Math.sin(azAng) * perpZ;
      for (let ei = 0; ei < SHELL_RAY_ELEV_COUNT; ei++) {
        const elRad = (SHELL_LAUNCH_ELEV_DEG[ei] * Math.PI) / 180;
        const dx = Math.cos(elRad) * dirHx;
        const dy = Math.sin(elRad);
        const dz = Math.cos(elRad) * dirHz;
        const hit = intersectInnerCavity(sunX, sunY, sunZ, dx, dy, dz, heightH, convexityP, domeR, shape);
        if (hit.hitType !== 'dome') continue;
        firmamentInwardNormal(hit.x, hit.y, hit.z, heightH, convexityP, domeR, shape, nBuf);
        const opt = fresnelSnell(dx, dy, dz, nBuf[0], nBuf[1], nBuf[2], 1.0, waterIor);
        refractedRayCount++;
        let sx = hit.x - nBuf[0] * 1.4;
        let sy = hit.y - nBuf[1] * 1.4;
        let sz = hit.z - nBuf[2] * 1.4;
        let sdx = opt.tx;
        let sdy = opt.ty;
        let sdz = opt.tz;
        for (let sb = 0; sb < SHELL_MAX_BOUNCES; sb++) {
          const sHit = intersectInsideWaterShell(
            sx,
            sy,
            sz,
            sdx,
            sdy,
            sdz,
            heightH,
            convexityP,
            domeR,
            shellThickness,
            shape
          );
          if (sHit.hitWall === 'outer') {
            firmamentInwardNormal(sHit.x, sHit.y, sHit.z, hOut, convexityP, rOut, shape, nBuf);
            const optOut = fresnelSnell(
              sdx,
              sdy,
              sdz,
              -nBuf[0],
              -nBuf[1],
              -nBuf[2],
              waterIor,
              1.0
            );
            if (optOut.tir) tirBounceCount++;
            sdx = optOut.rx;
            sdy = optOut.ry;
            sdz = optOut.rz;
            sx = sHit.x + nBuf[0] * 1.2;
            sy = sHit.y + nBuf[1] * 1.2;
            sz = sHit.z + nBuf[2] * 1.2;
            if (!optOut.tir && optOut.R < 0.08) break;
          } else {
            break;
          }
        }
      }
    }
  }

  const criticalAngleDeg =
    waterIor > 1.001
      ? Number(((Math.asin(Math.min(1, 1 / waterIor)) * 180) / Math.PI).toFixed(1))
      : 90;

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
    tirBounceCount,
    refractedRayCount,
    criticalAngleDeg,
    avgFresnelPct: caustic2D.avgFresnelPct,
  };

  if (FOCUS_CACHE.size > 160) FOCUS_CACHE.clear();
  FOCUS_CACHE.set(key, res);
  return res;
}

/**
 * Populates zero-GC Three.js Float32Arrays for BOTH:
 * 1) Multi-bounce Fresnel specular reflections inside the cavity (until ground absorption)
 * 2) Snell-refracted & Total Internal Reflection (TIR) rays inside the aqueous firmament shell
 *    traveling around both the upper and lower water hemisphere!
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
  domeR = KOBAYASHI_OUTER_RING_R,
  shape: FirmamentShapeMode = DEFAULT_FIRMAMENT_SHAPE,
  waterIor = DEFAULT_FIRMAMENT_WATER_IOR,
  shellThickness = DEFAULT_FIRMAMENT_SHELL_THICKNESS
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
  let tirBounceCount = 0;
  let refractedRayCount = 0;

  const pushSeg = (
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    c: readonly [number, number, number]
  ) => {
    if (segmentCount >= DOME_MAX_SEGMENTS) return;
    const b = segmentCount * 6;
    segPosOut[b] = x0;
    segPosOut[b + 1] = y0;
    segPosOut[b + 2] = z0;
    segPosOut[b + 3] = x1;
    segPosOut[b + 4] = y1;
    segPosOut[b + 5] = z1;
    segColOut[b] = c[0];
    segColOut[b + 1] = c[1];
    segColOut[b + 2] = c[2];
    segColOut[b + 3] = c[0];
    segColOut[b + 4] = c[1];
    segColOut[b + 5] = c[2];
    segmentCount++;
  };

  const pushHitNode = (
    x: number,
    y: number,
    z: number,
    c: readonly [number, number, number]
  ) => {
    if (domeHitCount >= DOME_MAX_DOME_HITS) return;
    const dBase = domeHitCount * 3;
    domeHitPosOut[dBase] = x;
    domeHitPosOut[dBase + 1] = y;
    domeHitPosOut[dBase + 2] = z;
    domeHitColOut[dBase] = c[0];
    domeHitColOut[dBase + 1] = c[1];
    domeHitColOut[dBase + 2] = c[2];
    domeHitCount++;
  };

  // 1. Trace Cavity Fresnel Reflection Chains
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

      let rayDomeBounces = 0;
      for (let b = 0; b <= DOME_MAX_BOUNCES; b++) {
        if (segmentCount >= DOME_MAX_SEGMENTS) break;

        const hit =
          b === DOME_MAX_BOUNCES
            ? intersectInnerCavity(
                px,
                py,
                pz,
                dx,
                dy < -0.05 ? dy : -0.35,
                dz,
                heightH,
                convexityP,
                domeR,
                shape
              )
            : intersectInnerCavity(px, py, pz, dx, dy, dz, heightH, convexityP, domeR, shape);

        const c = CAVITY_BOUNCE_COLORS[Math.min(b, CAVITY_BOUNCE_COLORS.length - 1)];
        pushSeg(px, py, pz, hit.x, hit.y, hit.z, c);

        if (hit.hitType === 'ground') {
          if (groundHitCount < DOME_TOTAL_RAYS) {
            const gBase = groundHitCount * 3;
            groundHitPosOut[gBase] = hit.x;
            groundHitPosOut[gBase + 1] = 1.8;
            groundHitPosOut[gBase + 2] = hit.z;
            groundHitCount++;
          }
          break;
        }

        rayDomeBounces++;
        totalDomeBounces++;

        const nextC = CAVITY_BOUNCE_COLORS[Math.min(b + 1, CAVITY_BOUNCE_COLORS.length - 1)];
        pushHitNode(hit.x, hit.y, hit.z, nextC);

        firmamentInwardNormal(hit.x, hit.y, hit.z, heightH, convexityP, domeR, shape, nBuf);
        const opt = fresnelSnell(dx, dy, dz, nBuf[0], nBuf[1], nBuf[2], 1.0, waterIor);
        dx = opt.rx;
        dy = opt.ry;
        dz = opt.rz;
        px = hit.x + nBuf[0] * 0.8;
        py = shape === 'upperCap' ? Math.max(0.3, hit.y + nBuf[1] * 0.8) : hit.y + nBuf[1] * 0.8;
        pz = hit.z + nBuf[2] * 0.8;
      }

      if (rayDomeBounces >= 2) multiBounceRays++;
    }
  }

  // 1b. Dense Anti-Solar Caustic Convergence Bundle (shows multiple reflected Sun beams crossing to form the Apparent 2nd Sun hotspot)
  const causticFanOffsetsDeg = [-3.5, 0, 3.5];
  const causticFanCount = 14;
  for (const offDeg of causticFanOffsetsDeg) {
    const radAz = (offDeg * Math.PI) / 180;
    const dirHx = Math.cos(radAz) * awayX + Math.sin(radAz) * perpX;
    const dirHz = Math.cos(radAz) * awayZ + Math.sin(radAz) * perpZ;
    for (let ci = 0; ci < causticFanCount; ci++) {
      if (segmentCount >= DOME_MAX_SEGMENTS) break;
      const elevDeg = 4 + (ci / (causticFanCount - 1)) * 58;
      const elRad = (elevDeg * Math.PI) / 180;
      let px = sunX;
      let py = sunY;
      let pz = sunZ;
      let dx = Math.cos(elRad) * dirHx;
      let dy = Math.sin(elRad);
      let dz = Math.cos(elRad) * dirHz;

      for (let b = 0; b < 3; b++) {
        if (segmentCount >= DOME_MAX_SEGMENTS) break;
        const hit = intersectInnerCavity(px, py, pz, dx, dy, dz, heightH, convexityP, domeR, shape);
        if (b >= 1 || offDeg === 0) {
          const c = CAVITY_BOUNCE_COLORS[Math.min(b, CAVITY_BOUNCE_COLORS.length - 1)];
          pushSeg(px, py, pz, hit.x, hit.y, hit.z, c);
        }
        if (hit.hitType === 'ground') break;
        const nextC = CAVITY_BOUNCE_COLORS[Math.min(b + 1, CAVITY_BOUNCE_COLORS.length - 1)];
        pushHitNode(hit.x, hit.y, hit.z, nextC);
        firmamentInwardNormal(hit.x, hit.y, hit.z, heightH, convexityP, domeR, shape, nBuf);
        const opt = fresnelSnell(dx, dy, dz, nBuf[0], nBuf[1], nBuf[2], 1.0, waterIor);
        dx = opt.rx;
        dy = opt.ry;
        dz = opt.rz;
        px = hit.x + nBuf[0] * 0.8;
        py = shape === 'upperCap' ? Math.max(0.3, hit.y + nBuf[1] * 0.8) : hit.y + nBuf[1] * 0.8;
        pz = hit.z + nBuf[2] * 0.8;
      }
    }
  }

  // 2. Trace Snell-Refracted & Total Internal Reflection (TIR) Whispering-Gallery Rays inside the Water Shell
  if (waterIor > 1.02) {
    const rOut = domeR + shellThickness;
    const hOut = heightH + shellThickness;

    for (let ai = 0; ai < SHELL_RAY_AZIMUTHS; ai++) {
      const azAng = (ai / SHELL_RAY_AZIMUTHS) * Math.PI * 2;
      const dirHx = Math.cos(azAng) * awayX + Math.sin(azAng) * perpX;
      const dirHz = Math.cos(azAng) * awayZ + Math.sin(azAng) * perpZ;

      for (let ei = 0; ei < SHELL_RAY_ELEV_COUNT; ei++) {
        if (segmentCount >= DOME_MAX_SEGMENTS) break;
        const elRad = (SHELL_LAUNCH_ELEV_DEG[ei] * Math.PI) / 180;
        const dx = Math.cos(elRad) * dirHx;
        const dy = Math.sin(elRad);
        const dz = Math.cos(elRad) * dirHz;

        const hit = intersectInnerCavity(sunX, sunY, sunZ, dx, dy, dz, heightH, convexityP, domeR, shape);
        if (hit.hitType !== 'dome') continue;

        firmamentInwardNormal(hit.x, hit.y, hit.z, heightH, convexityP, domeR, shape, nBuf);
        const opt = fresnelSnell(dx, dy, dz, nBuf[0], nBuf[1], nBuf[2], 1.0, waterIor);
        refractedRayCount++;

        let sx = hit.x - nBuf[0] * 1.4;
        let sy = hit.y - nBuf[1] * 1.4;
        let sz = hit.z - nBuf[2] * 1.4;
        let sdx = opt.tx;
        let sdy = opt.ty;
        let sdz = opt.tz;

        for (let sb = 0; sb < SHELL_MAX_BOUNCES; sb++) {
          if (segmentCount >= DOME_MAX_SEGMENTS) break;
          const sHit = intersectInsideWaterShell(
            sx,
            sy,
            sz,
            sdx,
            sdy,
            sdz,
            heightH,
            convexityP,
            domeR,
            shellThickness,
            shape
          );

          pushSeg(
            sx,
            sy,
            sz,
            sHit.x,
            sHit.y,
            sHit.z,
            sb === 0 ? WATER_REFRACT_COLOR : WATER_TIR_COLOR
          );

          if (sHit.hitWall === 'outer') {
            firmamentInwardNormal(sHit.x, sHit.y, sHit.z, hOut, convexityP, rOut, shape, nBuf);
            const optOut = fresnelSnell(
              sdx,
              sdy,
              sdz,
              -nBuf[0],
              -nBuf[1],
              -nBuf[2],
              waterIor,
              1.0
            );
            if (optOut.tir) {
              tirBounceCount++;
              pushHitNode(sHit.x, sHit.y, sHit.z, WATER_TIR_COLOR);
            } else {
              pushHitNode(sHit.x, sHit.y, sHit.z, WATER_REFRACT_COLOR);
            }
            sdx = optOut.rx;
            sdy = optOut.ry;
            sdz = optOut.rz;
            sx = sHit.x + nBuf[0] * 1.2;
            sy = sHit.y + nBuf[1] * 1.2;
            sz = sHit.z + nBuf[2] * 1.2;
            if (!optOut.tir && optOut.R < 0.08) break;
          } else {
            // Re-emerge into interior air cavity through inner wall
            firmamentInwardNormal(sHit.x, sHit.y, sHit.z, heightH, convexityP, domeR, shape, nBuf);
            const optIn = fresnelSnell(
              sdx,
              sdy,
              sdz,
              nBuf[0],
              nBuf[1],
              nBuf[2],
              waterIor,
              1.0
            );
            if (!optIn.tir) {
              const exHit = intersectInnerCavity(
                sHit.x + nBuf[0] * 1.4,
                sHit.y + nBuf[1] * 1.4,
                sHit.z + nBuf[2] * 1.4,
                optIn.tx,
                optIn.ty,
                optIn.tz,
                heightH,
                convexityP,
                domeR,
                shape
              );
              pushSeg(sHit.x, sHit.y, sHit.z, exHit.x, exHit.y, exHit.z, WATER_REEMERGE_COLOR);
              if (exHit.hitType === 'ground' && groundHitCount < DOME_TOTAL_RAYS) {
                const gBase = groundHitCount * 3;
                groundHitPosOut[gBase] = exHit.x;
                groundHitPosOut[gBase + 1] = 1.8;
                groundHitPosOut[gBase + 2] = exHit.z;
                groundHitCount++;
              }
            }
            break;
          }
        }
      }
    }
  }

  const focusStats = solveDomeCausticFocus(
    sunX,
    sunY,
    sunZ,
    heightH,
    convexityP,
    domeR,
    shape,
    waterIor,
    shellThickness
  );

  return {
    ...focusStats,
    multiBounceRays,
    groundAbsorptions: groundHitCount,
    totalDomeBounces,
    tirBounceCount,
    refractedRayCount,
    segmentCount,
    domeHitCount,
    groundHitCount,
  };
}
