import * as THREE from 'three';
import { CernMagneticMode, MagneticFlowMode, MagneticPresetId } from '../types/earth';
import { KOBAYASHI_N1_RING_R, KOBAYASHI_OUTER_RING_R } from '../data/kobayashiLands';
import { DISK_RAD } from './astronomy';

const A1 = DISK_RAD;
const A2 = 60;
const REQ = DISK_RAD / 2;
const MK = 28;
const CURVE_SAMPLES = 256;

interface TracedCurve {
  pts: Array<[number, number, number, number]>;
  closed: boolean;
  pole: 1 | -1; // +1 = North pole (Blue, +dir), -1 = South pole (Red, -dir)
}

interface MagneticBundle {
  dotGeo: THREE.BufferGeometry;
  lineGeo: THREE.BufferGeometry;
  tex: THREE.DataTexture;
  auxTex: THREE.DataTexture; // R = opposite-pole intersection [0..1], G = curve pole [+1|-1]
}

function packCurvesToMagneticBundle(
  curves: TracedCurve[],
  dotSpacing: number,
  minDots: number,
  maxDots: number,
  worldSpeed: number,
  intersectRadius = 22
): MagneticBundle {
  const validCurves: Array<{
    pts: Array<[number, number, number, number]>;
    S: number[];
    totalS: number;
    closed: boolean;
    pole: 1 | -1;
  }> = [];

  const lnb: number[] = [];
  for (const c of curves) {
    if (c.pts.length < 2) continue;
    const S: number[] = [0];
    for (let i = 1; i < c.pts.length; i++) {
      const ds = Math.hypot(
        c.pts[i][0] - c.pts[i - 1][0],
        c.pts[i][1] - c.pts[i - 1][1],
        c.pts[i][2] - c.pts[i - 1][2]
      );
      S.push(S[i - 1] + (Number.isFinite(ds) ? ds : 0));
    }
    const totalS = S[S.length - 1];
    if (!Number.isFinite(totalS) || totalS < 1e-3) continue;
    validCurves.push({ pts: c.pts, S, totalS, closed: c.closed, pole: c.pole });
    for (const v of c.pts) {
      if (Number.isFinite(v[3])) lnb.push(Math.log(Math.max(v[3], 1e-12)));
    }
  }

  lnb.sort((a, b) => a - b);
  const lo = lnb[Math.floor(lnb.length * 0.05)] ?? 0;
  const hi = lnb[Math.floor(lnb.length * 0.95)] ?? 1;
  const spanB = hi - lo || 1;

  const numCurves = Math.max(1, validCurves.length);
  const texData = new Float32Array(CURVE_SAMPLES * numCurves * 4);
  const auxData = new Float32Array(CURVE_SAMPLES * numCurves * 4);

  // Pass 1: Resample all curves uniformly by arc length into texData
  for (let row = 0; row < validCurves.length; row++) {
    const { pts, S, totalS, pole } = validCurves[row];
    const rowBase = row * CURVE_SAMPLES * 4;
    let segIdx = 0;

    for (let k = 0; k < CURVE_SAMPLES; k++) {
      const targetS = (k / (CURVE_SAMPLES - 1)) * totalS;
      while (segIdx < S.length - 2 && S[segIdx + 1] < targetS) {
        segIdx++;
      }
      const s0 = S[segIdx];
      const s1 = S[segIdx + 1];
      const f = s1 > s0 ? (targetS - s0) / (s1 - s0) : 0;
      const p0 = pts[segIdx];
      const p1 = pts[segIdx + 1];

      const x = p0[0] + (p1[0] - p0[0]) * f;
      const y = p0[1] + (p1[1] - p0[1]) * f;
      const z = p0[2] + (p1[2] - p0[2]) * f;
      const bVal = p0[3] + (p1[3] - p0[3]) * f;
      const bn = Math.max(0, Math.min(1, (Math.log(Math.max(bVal, 1e-12)) - lo) / spanB));

      const o = rowBase + k * 4;
      texData[o] = Number.isFinite(x) ? x : 0;
      texData[o + 1] = Number.isFinite(y) ? y : 0;
      texData[o + 2] = Number.isFinite(z) ? z : 0;
      texData[o + 3] = Number.isFinite(bn) ? bn : 0.5;

      auxData[o] = 0;
      auxData[o + 1] = pole;
      auxData[o + 2] = 0;
      auxData[o + 3] = 1;
    }
  }

  // Pass 2: Spatial voxel hash separately for North (+1) & South (-1) samples to find true geometric crossings
  const cellSize = Math.max(2.5, intersectRadius);
  const invCell = 1 / cellSize;
  const hashCoord = (x: number, y: number, z: number): number => {
    const ix = Math.max(-500, Math.min(500, Math.floor(x * invCell))) + 512;
    const iy = Math.max(-500, Math.min(500, Math.floor(y * invCell))) + 512;
    const iz = Math.max(-500, Math.min(500, Math.floor(z * invCell))) + 512;
    return (ix * 1024 + iy) * 1024 + iz;
  };

  const northGrid = new Map<number, number[]>();
  const southGrid = new Map<number, number[]>();
  const gridSampleStride = validCurves.length > 360 ? 2 : 1;

  for (let row = 0; row < validCurves.length; row++) {
    const pole = validCurves[row].pole;
    const grid = pole > 0 ? northGrid : southGrid;
    const rowBase = row * CURVE_SAMPLES * 4;
    for (let k = 0; k < CURVE_SAMPLES; k += gridSampleStride) {
      const o = rowBase + k * 4;
      const key = hashCoord(texData[o], texData[o + 1], texData[o + 2]);
      let bucket = grid.get(key);
      if (!bucket) {
        bucket = [];
        grid.set(key, bucket);
      }
      bucket.push(row * CURVE_SAMPLES + k);
    }
  }

  const thresh2 = intersectRadius * intersectRadius;
  const pos: number[] = [];
  const aSeedT: number[] = [];
  const aRow: number[] = [];
  const aClosed: number[] = [];
  const aSpeed: number[] = [];
  const aStream: number[] = [];
  const aDetail: number[] = [];
  const aIsNode: number[] = [];

  // Deduplicated Ferrocell white intersection node centers
  const nodeGrid = new Map<number, Array<[number, number, number]>>();
  const dedupDist = intersectRadius * 0.92;
  const dedupDist2 = dedupDist * dedupDist;

  for (let row = 0; row < validCurves.length; row++) {
    const pole = validCurves[row].pole;
    const oppGrid = pole > 0 ? southGrid : northGrid;
    const rowBase = row * CURVE_SAMPLES * 4;
    const rowBestOppX = new Float32Array(CURVE_SAMPLES);
    const rowBestOppY = new Float32Array(CURVE_SAMPLES);
    const rowBestOppZ = new Float32Array(CURVE_SAMPLES);

    for (let k = 0; k < CURVE_SAMPLES; k++) {
      const o = rowBase + k * 4;
      const x = texData[o];
      const y = texData[o + 1];
      const z = texData[o + 2];

      const ix = Math.max(-500, Math.min(500, Math.floor(x * invCell))) + 512;
      const iy = Math.max(-500, Math.min(500, Math.floor(y * invCell))) + 512;
      const iz = Math.max(-500, Math.min(500, Math.floor(z * invCell))) + 512;

      let minD2 = thresh2;
      let bestOx = x;
      let bestOy = y;
      let bestOz = z;

      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          for (let dz = -1; dz <= 1; dz++) {
            const nKey = ((ix + dx) * 1024 + (iy + dy)) * 1024 + (iz + dz);
            const bucket = oppGrid.get(nKey);
            if (!bucket) continue;
            for (let bIdx = 0; bIdx < bucket.length; bIdx++) {
              const packed = bucket[bIdx];
              const oo = packed * 4;
              const ox = texData[oo];
              const oy = texData[oo + 1];
              const oz = texData[oo + 2];
              const ddx = x - ox;
              const ddy = y - oy;
              const ddz = z - oz;
              const d2 = ddx * ddx + ddy * ddy + ddz * ddz;
              if (d2 < minD2) {
                minD2 = d2;
                bestOx = ox;
                bestOy = oy;
                bestOz = oz;
              }
            }
          }
        }
      }

      const dist = Math.sqrt(minD2);
      const rawScore = Math.max(0, Math.min(1, (intersectRadius - dist) / (intersectRadius * 0.78)));
      const score = rawScore * rawScore * (3 - 2 * rawScore);
      auxData[o] = score;
      rowBestOppX[k] = bestOx;
      rowBestOppY[k] = bestOy;
      rowBestOppZ[k] = bestOz;
    }

    // Emit crisp stationary White Ferrocell intersection nodes at local crossing peaks on North lines
    if (pole > 0) {
      const rowV = (row + 0.5) / numCurves;
      for (let k = 2; k < CURVE_SAMPLES - 2; k++) {
        const o = rowBase + k * 4;
        const sCur = auxData[o];
        if (sCur < 0.34) continue;
        const sPrev = auxData[rowBase + (k - 1) * 4];
        const sNext = auxData[rowBase + (k + 1) * 4];
        if (sCur < sPrev || sCur < sNext) continue;

        const mx = 0.5 * (texData[o] + rowBestOppX[k]);
        const my = 0.5 * (texData[o + 1] + rowBestOppY[k]);
        const mz = 0.5 * (texData[o + 2] + rowBestOppZ[k]);
        if (!Number.isFinite(mx) || !Number.isFinite(my) || !Number.isFinite(mz)) continue;

        const ix = Math.max(-500, Math.min(500, Math.floor(mx * invCell))) + 512;
        const iy = Math.max(-500, Math.min(500, Math.floor(my * invCell))) + 512;
        const iz = Math.max(-500, Math.min(500, Math.floor(mz * invCell))) + 512;
        let duplicate = false;
        for (let dx = -1; dx <= 1 && !duplicate; dx++) {
          for (let dy = -1; dy <= 1 && !duplicate; dy++) {
            for (let dz = -1; dz <= 1 && !duplicate; dz++) {
              const list = nodeGrid.get(((ix + dx) * 1024 + (iy + dy)) * 1024 + (iz + dz));
              if (!list) continue;
              for (let j = 0; j < list.length; j++) {
                const pt = list[j];
                const ddx = mx - pt[0];
                const ddy = my - pt[1];
                const ddz = mz - pt[2];
                if (ddx * ddx + ddy * ddy + ddz * ddz < dedupDist2) {
                  duplicate = true;
                  break;
                }
              }
            }
          }
        }
        if (duplicate) continue;

        const key = (ix * 1024 + iy) * 1024 + iz;
        let list = nodeGrid.get(key);
        if (!list) {
          list = [];
          nodeGrid.set(key, list);
        }
        list.push([mx, my, mz]);

        pos.push(mx, my, mz);
        aSeedT.push(k / (CURVE_SAMPLES - 1));
        aRow.push(rowV);
        aClosed.push(1.0);
        aSpeed.push(sCur);
        aStream.push(0.0);
        aDetail.push(0.0);
        aIsNode.push(1.0);
      }
    }
  }

  // Screen-space expanded ribbon triangles for crisp customizable line thickness
  const linePos: number[] = [];
  const lineOtherPos: number[] = [];
  const lineSide: number[] = [];
  const lineEnd: number[] = [];
  const lineS: number[] = [];
  const lineB: number[] = [];
  const linePol: number[] = [];
  const lineIntersect: number[] = [];
  const lineIdx: number[] = [];
  let lineVertCount = 0;

  const highCurveStride = validCurves.length > 380 ? 3 : 2;

  for (let row = 0; row < validCurves.length; row++) {
    const { pts, S, totalS, closed, pole } = validCurves[row];
    const rowBase = row * CURVE_SAMPLES * 4;

    const sampleAuxIntersect = (tNorm: number): number => {
      const s = Math.max(0, Math.min(1, tNorm)) * (CURVE_SAMPLES - 1);
      const i0 = Math.floor(s);
      const i1 = Math.min(CURVE_SAMPLES - 1, i0 + 1);
      const f = s - i0;
      const a0 = auxData[rowBase + i0 * 4];
      const a1 = auxData[rowBase + i1 * 4];
      return a0 + (a1 - a0) * f;
    };

    // Build screen-space quad strips per segment (stride keeps high curve counts silky smooth)
    const stride = pts.length > 180 ? highCurveStride : 1;
    let prevPt = pts[0];
    let prevS = S[0];
    let prevB = Math.max(0, Math.min(1, (Math.log(Math.max(prevPt[3], 1e-12)) - lo) / spanB));
    let prevIntersect = sampleAuxIntersect(0);

    for (let i = stride; i < pts.length; i += stride) {
      const pt = pts[i];
      const tNorm = S[i] / totalS;
      const bn = Math.max(0, Math.min(1, (Math.log(Math.max(pt[3], 1e-12)) - lo) / spanB));
      const curIntersect = sampleAuxIntersect(tNorm);

      const ax = prevPt[0];
      const ay = prevPt[1];
      const az = prevPt[2];
      const bx = pt[0];
      const by = pt[1];
      const bz = pt[2];

      if (
        Number.isFinite(ax) &&
        Number.isFinite(ay) &&
        Number.isFinite(az) &&
        Number.isFinite(bx) &&
        Number.isFinite(by) &&
        Number.isFinite(bz)
      ) {
        const base = lineVertCount;
        // v0: start, -side
        linePos.push(ax, ay, az);
        lineOtherPos.push(bx, by, bz);
        lineSide.push(-1);
        lineEnd.push(0);
        lineS.push(prevS);
        lineB.push(prevB);
        linePol.push(pole);
        lineIntersect.push(prevIntersect);

        // v1: start, +side
        linePos.push(ax, ay, az);
        lineOtherPos.push(bx, by, bz);
        lineSide.push(1);
        lineEnd.push(0);
        lineS.push(prevS);
        lineB.push(prevB);
        linePol.push(pole);
        lineIntersect.push(prevIntersect);

        // v2: end, -side
        linePos.push(bx, by, bz);
        lineOtherPos.push(ax, ay, az);
        lineSide.push(-1);
        lineEnd.push(1);
        lineS.push(S[i]);
        lineB.push(bn);
        linePol.push(pole);
        lineIntersect.push(curIntersect);

        // v3: end, +side
        linePos.push(bx, by, bz);
        lineOtherPos.push(ax, ay, az);
        lineSide.push(1);
        lineEnd.push(1);
        lineS.push(S[i]);
        lineB.push(bn);
        linePol.push(pole);
        lineIntersect.push(curIntersect);

        lineIdx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        lineVertCount += 4;
      }

      prevPt = pt;
      prevS = S[i];
      prevB = bn;
      prevIntersect = curIntersect;
    }

    const rowV = (row + 0.5) / numCurves;
    const rawDots = Math.max(minDots, Math.min(maxDots, Math.round(totalS / dotSpacing)));
    const numDots = Math.max(4, Math.round(rawDots / 2) * 2);
    const speedNorm = Math.max(0.18, Math.min(2.6, worldSpeed / Math.max(totalS, 24)));
    const stagger = ((row * 0.37) % 1) / numDots;

    for (let d = 0; d < numDots; d++) {
      const t = (d / numDots + stagger) % 1;
      const sIdx = Math.min(CURVE_SAMPLES - 1, Math.floor(t * (CURVE_SAMPLES - 1)));
      const o = rowBase + sIdx * 4;
      pos.push(texData[o], texData[o + 1], texData[o + 2]);
      aSeedT.push(t);
      aRow.push(rowV);
      aClosed.push(closed ? 1.0 : 0.0);
      aSpeed.push(speedNorm);
      // Every dot on a North curve (+1) flows one direction (Blue); every dot on a South curve (-1) flows opposite (Red)
      aStream.push(pole);
      // 0 = always visible core dot; 1 = extra dense dot revealed progressively at zoom out or Magnetic Only
      aDetail.push(d % 2 === 1 ? 1.0 : 0.0);
      aIsNode.push(0.0);
    }
  }

  const tex = new THREE.DataTexture(
    texData,
    CURVE_SAMPLES,
    numCurves,
    THREE.RGBAFormat,
    THREE.FloatType
  );
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;

  const auxTex = new THREE.DataTexture(
    auxData,
    CURVE_SAMPLES,
    numCurves,
    THREE.RGBAFormat,
    THREE.FloatType
  );
  auxTex.minFilter = THREE.NearestFilter;
  auxTex.magFilter = THREE.NearestFilter;
  auxTex.wrapS = THREE.ClampToEdgeWrapping;
  auxTex.wrapT = THREE.ClampToEdgeWrapping;
  auxTex.needsUpdate = true;

  const dotGeo = new THREE.BufferGeometry();
  dotGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  dotGeo.setAttribute('aSeedT', new THREE.Float32BufferAttribute(aSeedT, 1));
  dotGeo.setAttribute('aRow', new THREE.Float32BufferAttribute(aRow, 1));
  dotGeo.setAttribute('aClosed', new THREE.Float32BufferAttribute(aClosed, 1));
  dotGeo.setAttribute('aSpeed', new THREE.Float32BufferAttribute(aSpeed, 1));
  dotGeo.setAttribute('aStream', new THREE.Float32BufferAttribute(aStream, 1));
  dotGeo.setAttribute('aDetail', new THREE.Float32BufferAttribute(aDetail, 1));
  dotGeo.setAttribute('aIsNode', new THREE.Float32BufferAttribute(aIsNode, 1));

  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3));
  lineGeo.setAttribute('aOtherPos', new THREE.Float32BufferAttribute(lineOtherPos, 3));
  lineGeo.setAttribute('aSide', new THREE.Float32BufferAttribute(lineSide, 1));
  lineGeo.setAttribute('aEnd', new THREE.Float32BufferAttribute(lineEnd, 1));
  lineGeo.setAttribute('aS', new THREE.Float32BufferAttribute(lineS, 1));
  lineGeo.setAttribute('aB', new THREE.Float32BufferAttribute(lineB, 1));
  lineGeo.setAttribute('aPol', new THREE.Float32BufferAttribute(linePol, 1));
  lineGeo.setAttribute('aIntersect', new THREE.Float32BufferAttribute(lineIntersect, 1));
  lineGeo.setIndex(new THREE.Uint32BufferAttribute(lineIdx, 1));

  return { dotGeo, lineGeo, tex, auxTex };
}

function loopB(a: number, n: number, r: number, y: number): [number, number] {
  let bx = 0;
  let by = 0;
  const dl = (2 * Math.PI * a) / n;
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) / n) * 2 * Math.PI;
    const c = Math.cos(t);
    const sn = Math.sin(t);
    const rx = r - a * c;
    const rz = -a * sn;
    const d2 = rx * rx + y * y + rz * rz + 1e-9;
    const f = dl / (d2 * Math.sqrt(d2));
    bx += -c * y * f;
    by += (c * rx + sn * rz) * f;
  }
  return [bx, by];
}

const KQ = -loopB(A1, 480, REQ, 0)[1] / loopB(A2, 160, REQ, 0)[1];

function fieldVecTwoRing(r: number, y: number): [number, number] {
  const p = loopB(A1, 480, r, y);
  const q = loopB(A2, 160, r, y);
  return [p[0] + KQ * q[0], p[1] + KQ * q[1]];
}

const K_KOBAYASHI_OUTER =
  -(loopB(A1, 320, KOBAYASHI_N1_RING_R, 0)[1] + KQ * loopB(A2, 120, KOBAYASHI_N1_RING_R, 0)[1]) /
  loopB(KOBAYASHI_OUTER_RING_R, 360, KOBAYASHI_N1_RING_R, 0)[1];

function fieldVecKobayashiOuterRing(r: number, y: number): [number, number] {
  const pCore = loopB(A2, 120, r, y);
  const pAnt = loopB(A1, 320, r, y);
  const pOuter = loopB(KOBAYASHI_OUTER_RING_R, 360, r, y);
  return [
    pAnt[0] + KQ * pCore[0] + K_KOBAYASHI_OUTER * pOuter[0],
    pAnt[1] + KQ * pCore[1] + K_KOBAYASHI_OUTER * pOuter[1],
  ];
}

function fieldVecEquatorRing(r: number, y: number): [number, number] {
  return loopB(REQ, 320, r, y);
}

/* ---------- "The Big Apple" Plane of Inertia (Bloch Wall Toroid) ---------- */
const APPLE_OUTER_R = 1140;
const APPLE_CORE_R = 36;
const APPLE_INERTIA_RING_R = 480;
const K_APPLE_CORE =
  -loopB(APPLE_OUTER_R, 420, APPLE_INERTIA_RING_R, 0)[1] /
  loopB(APPLE_CORE_R, 140, APPLE_INERTIA_RING_R, 0)[1];

function fieldVecPlaneOfInertia(r: number, y: number): [number, number] {
  const outer = loopB(APPLE_OUTER_R, 420, r, y);
  const core = loopB(APPLE_CORE_R, 140, r, y);
  // Subtle equatorial waist compression so y = 0 (Flat Earth disk) forms a sharp Bloch Plane of Inertia
  const waist = loopB(APPLE_INERTIA_RING_R, 240, r, y);
  return [
    outer[0] + K_APPLE_CORE * core[0] - 0.14 * waist[0],
    outer[1] + K_APPLE_CORE * core[1] - 0.14 * waist[1],
  ];
}

/* ---------- Dual Cell Ferrocell (Symmetric Figure-8 Null Cells) ---------- */
const FERRO_INNER_R = 210;
const FERRO_MID_R = 540;
const FERRO_RIM_R = 990;

function fieldVecDoubleTorusCell(r: number, y: number): [number, number] {
  const cCore = loopB(48, 120, r, y);
  const cInner = loopB(FERRO_INNER_R, 180, r, y);
  const cMid = loopB(FERRO_MID_R, 220, r, y);
  const cRim = loopB(FERRO_RIM_R, 280, r, y);
  return [
    -2.2 * cCore[0] + 1.35 * cInner[0] - 1.15 * cMid[0] + 0.95 * cRim[0],
    -2.2 * cCore[1] + 1.35 * cInner[1] - 1.15 * cMid[1] + 0.95 * cRim[1],
  ];
}

const geoSeries = (d0: number, d1: number, n: number) =>
  Array.from({ length: n }, (_, i) => d0 * Math.pow(d1 / d0, n > 1 ? i / (n - 1) : 0));

function traceAxisymmetricPolyline(
  vecFn: (r: number, y: number) => [number, number],
  r0: number,
  y0: number,
  dir: number,
  nearestRadius: (r: number, y: number) => number,
  maxRadiusBound = 2300,
  stepClamp: [number, number] = [1.5, 16]
): { pts: Array<[number, number, number]>; closed: boolean } {
  const stepFn = (r: number, y: number): [number, number, number] => {
    const b = vecFn(r, y);
    const m = Math.hypot(b[0], b[1]) || 1e-12;
    return [(dir * b[0]) / m, (dir * b[1]) / m, m];
  };

  let r = r0;
  let y = y0;
  let closed = false;
  const pts: Array<[number, number, number]> = [];
  for (let n = 0; n < 2200; n++) {
    const h = Math.max(stepClamp[0], Math.min(stepClamp[1], 0.1 * nearestRadius(r, y)));
    const k1 = stepFn(r, y);
    const k2 = stepFn(r + (h / 2) * k1[0], y + (h / 2) * k1[1]);
    const k3 = stepFn(r + (h / 2) * k2[0], y + (h / 2) * k2[1]);
    const k4 = stepFn(r + h * k3[0], y + h * k3[1]);
    r += (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
    y += (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    pts.push([r, y, k1[2]]);
    if (r * r + y * y > maxRadiusBound * maxRadiusBound) break;
    if (n > 25 && Math.hypot(r - r0, y - y0) < h * 1.1) {
      closed = true;
      break;
    }
  }
  return { pts, closed };
}

function buildAxisymmetricMagneticBundle(
  vecFn: (r: number, y: number) => [number, number],
  seeds: Array<[number, number]>,
  nearestRadius: (r: number, y: number) => number,
  azimuthCount = MK,
  maxRadiusBound = 2300,
  stepClamp: [number, number] = [1.5, 16],
  dotSpacing = 6.2,
  worldSpeed = 190,
  chiralTwistRad = 0.28,
  intersectRadius = 22
): MagneticBundle {
  const radialPolys: Array<{ pts: Array<[number, number, number]>; closed: boolean }> = [];
  for (const [r0, y0] of seeds) {
    const fw = traceAxisymmetricPolyline(vecFn, r0, y0, 1, nearestRadius, maxRadiusBound, stepClamp);
    const bw = fw.closed
      ? { pts: [] }
      : traceAxisymmetricPolyline(vecFn, r0, y0, -1, nearestRadius, maxRadiusBound, stepClamp);
    const b0 = vecFn(r0, y0);
    const seed: [number, number, number] = [r0, y0, Math.hypot(b0[0], b0[1]) || 1e-12];
    const pts = [...bw.pts.reverse(), seed, ...fw.pts];
    if (fw.closed) pts.push(seed);
    radialPolys.push({ pts, closed: fw.closed });
  }

  const curves: TracedCurve[] = [];
  for (const q of radialPolys) {
    for (let m = 0; m < azimuthCount; m++) {
      const pole: 1 | -1 = m % 2 === 0 ? 1 : -1;
      const basePh = (m / azimuthCount) * 2 * Math.PI;
      const pts3d: Array<[number, number, number, number]> = q.pts.map((p) => {
        const r = p[0];
        const y = p[1];
        const rNorm = Math.min(1.8, Math.hypot(r, y) / DISK_RAD);
        const yAtten = 1 / (1 + Math.abs(y) / 680);
        // Alternating chiral Ferrocell twist: North (+1) spirals clockwise, South (-1) counter-clockwise
        const ph = basePh + pole * chiralTwistRad * rNorm * yAtten;
        return [r * Math.cos(ph), y, r * Math.sin(ph), p[2]];
      });
      curves.push({ pts: pts3d, closed: q.closed, pole });
    }
  }

  return packCurvesToMagneticBundle(curves, dotSpacing, 28, 220, worldSpeed, intersectRadius);
}

/* ---------- 4-Magnet 90° Dielectric Funnel ("Trichter") Model ---------- */
const R_NP_FUNNEL = 165;
const R_ANT_FUNNEL = 925;
const A_AXIS_CORE = 56;
const A_NP_COIL = 52;
const A_ANT_COIL = 95;

interface CoilSeg {
  x: number;
  y: number;
  z: number;
  lx: number;
  ly: number;
  lz: number;
}

function makeCoilSegments(cx: number, cy: number, cz: number, radius: number, current: number, n: number): CoilSeg[] {
  const segs: CoilSeg[] = [];
  const dl = (2 * Math.PI * radius) / n;
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) / n) * 2 * Math.PI;
    const c = Math.cos(t);
    const s = Math.sin(t);
    segs.push({
      x: cx + radius * c,
      y: cy,
      z: cz + radius * s,
      lx: s * dl * current,
      ly: 0,
      lz: -c * dl * current,
    });
  }
  return segs;
}

function evalCoilSegments(segs: CoilSeg[], x: number, y: number, z: number, soft2 = 2.5): [number, number, number] {
  let bx = 0;
  let by = 0;
  let bz = 0;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    const rx = x - s.x;
    const ry = y - s.y;
    const rz = z - s.z;
    const d2 = rx * rx + ry * ry + rz * rz + soft2;
    const inv = 1 / (d2 * Math.sqrt(d2));
    bx += (s.ly * rz - s.lz * ry) * inv;
    by += (s.lz * rx - s.lx * rz) * inv;
    bz += (s.lx * ry - s.ly * rx) * inv;
  }
  return [bx, by, bz];
}

function buildFourPoleCoilSet(): CoilSeg[] {
  const makeCoils = (wAxis: number, wNP: number, wAnt: number): CoilSeg[] => {
    const segs: CoilSeg[] = [];
    if (wAxis !== 0) segs.push(...makeCoilSegments(0, 0, 0, A_AXIS_CORE, wAxis, 64));
    for (let k = 0; k < 4; k++) {
      const th = (k * Math.PI) / 2;
      const sx = Math.sin(th);
      const cz = Math.cos(th);
      if (wNP !== 0) segs.push(...makeCoilSegments(R_NP_FUNNEL * sx, 0, R_NP_FUNNEL * cz, A_NP_COIL, wNP, 28));
      if (wAnt !== 0) segs.push(...makeCoilSegments(R_ANT_FUNNEL * sx, 0, R_ANT_FUNNEL * cz, A_ANT_COIL, wAnt, 32));
    }
    return segs;
  };

  const wAxis = -3.0;
  const wAnt = 0.75;
  const byBase = evalCoilSegments(makeCoils(wAxis, 0, wAnt), 0, 0, REQ)[1];
  const byNPUnit = evalCoilSegments(makeCoils(0, 1, 0), 0, 0, REQ)[1];
  const wNP = -byBase / (byNPUnit || 1);
  return makeCoils(wAxis, wNP, wAnt);
}

const FOUR_POLE_COILS = buildFourPoleCoilSet();

function fieldVecFourPole3D(x: number, y: number, z: number): [number, number, number] {
  return evalCoilSegments(FOUR_POLE_COILS, x, y, z, 2.5);
}

/* ---------- Birkeland Vortex Helix Global Field ---------- */
const BIRKELAND_COILS: CoilSeg[] = [
  ...makeCoilSegments(0, 0, 0, A2, -2.1, 72),
  ...makeCoilSegments(0, 0, 0, REQ, 0.85, 96),
  ...makeCoilSegments(0, 0, 0, A1, 1.35, 110),
];

function fieldVecBirkelandHelix3D(
  x: number,
  y: number,
  z: number,
  twistSign = 1
): [number, number, number] {
  const b = evalCoilSegments(BIRKELAND_COILS, x, y, z, 4.0);
  const r2 = x * x + z * z;
  const rr = Math.sqrt(r2);
  // Opposing helical twist per pole (North +1 right-handed, South -1 left-handed) braids & crosses at nodal cascades
  const swirl = (0.0034 * Math.exp(-Math.abs(y) / 520)) / Math.pow(r2 + 2500, 0.86);
  const radialFlip = rr < REQ ? 1 : -0.72;
  return [b[0] - z * swirl * radialFlip * twistSign, b[1], b[2] + x * swirl * radialFlip * twistSign];
}

function trace3DStreamlineBundle(
  evalFn: (x: number, y: number, z: number, pole: 1 | -1) => [number, number, number],
  seeds: Array<{ pos: [number, number, number]; pole: 1 | -1 }>,
  nearestDistFn: (x: number, y: number, z: number) => number,
  maxRadiusBound: number,
  stepClamp: [number, number],
  dotSpacing = 6.2,
  worldSpeed = 190,
  intersectRadius = 22
): MagneticBundle {
  const traceOne = (x0: number, y0: number, z0: number, dir: number, pole: 1 | -1) => {
    const stepFn = (x: number, y: number, z: number): [number, number, number, number] => {
      const b = evalFn(x, y, z, pole);
      const m = Math.hypot(b[0], b[1], b[2]) || 1e-12;
      return [(dir * b[0]) / m, (dir * b[1]) / m, (dir * b[2]) / m, m];
    };

    let x = x0;
    let y = y0;
    let z = z0;
    let closed = false;
    const pts: Array<[number, number, number, number]> = [];

    for (let n = 0; n < 1200; n++) {
      const minD = nearestDistFn(x, y, z);
      const h = Math.max(stepClamp[0], Math.min(stepClamp[1], 0.09 * minD + stepClamp[0] * 0.65));
      const k1 = stepFn(x, y, z);
      const k2 = stepFn(x + 0.5 * h * k1[0], y + 0.5 * h * k1[1], z + 0.5 * h * k1[2]);
      const k3 = stepFn(x + 0.5 * h * k2[0], y + 0.5 * h * k2[1], z + 0.5 * h * k2[2]);
      const k4 = stepFn(x + h * k3[0], y + h * k3[1], z + h * k3[2]);

      x += (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
      y += (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      z += (h / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);
      pts.push([x, y, z, k1[3]]);

      if (x * x + y * y + z * z > maxRadiusBound * maxRadiusBound) break;
      if (n > 20 && Math.hypot(x - x0, y - y0, z - z0) < h * 1.35) {
        closed = true;
        break;
      }
    }
    return { pts, closed };
  };

  const curves: TracedCurve[] = [];
  for (const { pos: [x0, y0, z0], pole } of seeds) {
    const fw = traceOne(x0, y0, z0, 1, pole);
    const bw = fw.closed ? { pts: [] } : traceOne(x0, y0, z0, -1, pole);
    const b0 = evalFn(x0, y0, z0, pole);
    const seed: [number, number, number, number] = [x0, y0, z0, Math.hypot(b0[0], b0[1], b0[2]) || 1e-12];
    const pts = [...bw.pts.reverse(), seed, ...fw.pts];
    if (fw.closed) pts.push(seed);
    curves.push({ pts, closed: fw.closed, pole });
  }

  return packCurvesToMagneticBundle(curves, dotSpacing, 28, 220, worldSpeed, intersectRadius);
}

function buildFourPoleDielectricBundle(): MagneticBundle {
  const seeds: Array<{ pos: [number, number, number]; pole: 1 | -1 }> = [];
  let seq = 0;

  for (const rAxis of [3.5, 11, 20, 31, 44]) {
    const count = rAxis < 10 ? 6 : 12;
    for (let i = 0; i < count; i++) {
      const th = (i / count) * Math.PI * 2;
      seeds.push({
        pos: [rAxis * Math.sin(th), 0, rAxis * Math.cos(th)],
        pole: i % 2 === 0 ? 1 : -1,
      });
    }
  }

  for (let k = 0; k < 4; k++) {
    const th0 = (k * Math.PI) / 2;
    const sx = Math.sin(th0);
    const cz = Math.cos(th0);

    const npX = R_NP_FUNNEL * sx;
    const npZ = R_NP_FUNNEL * cz;
    for (const dr of [-34, -18, 0, 18, 34]) {
      seeds.push({
        pos: [(R_NP_FUNNEL + dr) * sx, 0, (R_NP_FUNNEL + dr) * cz],
        pole: seq++ % 2 === 0 ? 1 : -1,
      });
    }
    for (const side of [-1, 1]) {
      for (const off of [16, 32]) {
        seeds.push({
          pos: [npX + Math.cos(th0) * side * off, 0, npZ - Math.sin(th0) * side * off],
          pole: side > 0 ? 1 : -1,
        });
      }
    }

    const antX = R_ANT_FUNNEL * sx;
    const antZ = R_ANT_FUNNEL * cz;
    for (const dr of [-64, -36, -16, 0, 16, 36, 64]) {
      seeds.push({
        pos: [(R_ANT_FUNNEL + dr) * sx, 0, (R_ANT_FUNNEL + dr) * cz],
        pole: seq++ % 2 === 0 ? 1 : -1,
      });
    }
    for (const side of [-1, 1]) {
      for (const off of [28, 54]) {
        seeds.push({
          pos: [antX + Math.cos(th0) * side * off, 0, antZ - Math.sin(th0) * side * off],
          pole: side > 0 ? 1 : -1,
        });
      }
    }

    for (const rMid of [260, 340, 430, 520, 620, 730]) {
      seeds.push({
        pos: [rMid * sx, 0, rMid * cz],
        pole: seq++ % 2 === 0 ? 1 : -1,
      });
    }
  }

  return trace3DStreamlineBundle(
    (x, y, z, pole) => {
      const b = fieldVecFourPole3D(x, y, z);
      // Subtle opposing dielectric funnel curl so North (+1) and South (-1) tubes weave and cross at null zones
      const rr = Math.hypot(x, z) + 1e-4;
      const swirl = (0.00055 * pole) / (rr * 0.04 + 1.0);
      return [b[0] - z * swirl, b[1], b[2] + x * swirl];
    },
    seeds,
    (x, y, z) => {
      const rr = Math.hypot(x, z);
      return Math.min(Math.hypot(x, y, z), Math.abs(rr - R_ANT_FUNNEL), Math.abs(rr - R_NP_FUNNEL));
    },
    2350,
    [2.2, 11.5],
    6.0,
    190,
    24
  );
}

function buildBirkelandHelixBundle(): MagneticBundle {
  const seeds: Array<{ pos: [number, number, number]; pole: 1 | -1 }> = [];
  const azCount = 20;
  for (const rRing of [14, 28, 52, 95, 165, 270, 410, 580, 790, 1140]) {
    const n = rRing < 50 ? 14 : azCount;
    for (let i = 0; i < n; i++) {
      const pole: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const th = (i / n) * Math.PI * 2 + (rRing > 250 ? 0.12 : 0);
      seeds.push({
        pos: [rRing * Math.sin(th), 0, rRing * Math.cos(th)],
        pole,
      });
    }
  }
  return trace3DStreamlineBundle(
    (x, y, z, pole) => fieldVecBirkelandHelix3D(x, y, z, pole),
    seeds,
    (x, y, z) => {
      const rr = Math.hypot(x, z);
      return Math.min(Math.hypot(rr - A2, y), Math.hypot(rr - REQ, y), Math.hypot(rr - A1, y));
    },
    2450,
    [2.4, 13.5],
    5.6,
    195,
    24
  );
}

/* ---------- CERN Large Hadron Collider (LHC) Localized Magnetic Engine ---------- */
const CERN_R_OUTER = 46;
const CERN_R_INNER = 19;
const CERN_R_NULL = 32;
const CERN_AXIS_R = 5.5;
const CERN_QUAD_R = 39;

const CERN_S_GENEVA = ((90 - 46.233) / 180) * DISK_RAD;
const CERN_LON_RAD = (6.0557 * Math.PI) / 180;
const CERN_NP_LOCAL_X = -CERN_S_GENEVA * Math.sin(CERN_LON_RAD);
const CERN_NP_LOCAL_Z = -CERN_S_GENEVA * Math.cos(CERN_LON_RAD);
const CERN_NP_DIST = Math.hypot(CERN_NP_LOCAL_X, CERN_NP_LOCAL_Z);
const CERN_DIR_U_X = CERN_NP_LOCAL_X / CERN_NP_DIST;
const CERN_DIR_U_Z = CERN_NP_LOCAL_Z / CERN_NP_DIST;
const CERN_PERP_W_X = -CERN_DIR_U_Z;
const CERN_PERP_W_Z = CERN_DIR_U_X;

const CERN_KQ = -loopB(CERN_R_OUTER, 220, CERN_R_NULL, 0)[1] / loopB(CERN_R_INNER, 120, CERN_R_NULL, 0)[1];

function buildCernOneRingCoupledCoils(): CoilSeg[] {
  const segs: CoilSeg[] = [];
  segs.push(...makeCoilSegments(0, 0, 0, CERN_R_OUTER, 1.0, 96));
  segs.push(...makeCoilSegments(CERN_NP_LOCAL_X, 0, CERN_NP_LOCAL_Z, A2, -1.65, 96));
  return segs;
}

const CERN_ONE_RING_COILS = buildCernOneRingCoupledCoils();

function findCernNorthPoleNullDistance(): number {
  let bestD = 96;
  let bestMag = Infinity;
  for (let i = 0; i <= 320; i++) {
    const d = 54 + (116 * i) / 320;
    const b = evalCoilSegments(CERN_ONE_RING_COILS, d * CERN_DIR_U_X, 0, d * CERN_DIR_U_Z, 0.35);
    const mag = Math.hypot(b[0], b[1], b[2]);
    if (mag < bestMag) {
      bestMag = mag;
      bestD = d;
    }
  }
  let lo = bestD - 1.5;
  let hi = bestD + 1.5;
  for (let step = 0; step < 18; step++) {
    const m1 = lo + (hi - lo) / 3;
    const m2 = hi - (hi - lo) / 3;
    const b1 = evalCoilSegments(CERN_ONE_RING_COILS, m1 * CERN_DIR_U_X, 0, m1 * CERN_DIR_U_Z, 0.35);
    const b2 = evalCoilSegments(CERN_ONE_RING_COILS, m2 * CERN_DIR_U_X, 0, m2 * CERN_DIR_U_Z, 0.35);
    if (Math.hypot(b1[0], b1[1], b1[2]) < Math.hypot(b2[0], b2[1], b2[2])) {
      hi = m2;
    } else {
      lo = m1;
    }
  }
  return 0.5 * (lo + hi);
}

const CERN_NULL_DIST_UNITS = findCernNorthPoleNullDistance();
const CERN_NULL_X = CERN_NULL_DIST_UNITS * CERN_DIR_U_X;
const CERN_NULL_Z = CERN_NULL_DIST_UNITS * CERN_DIR_U_Z;
const CERN_VORTEX_OFFSET = 28;
const CERN_NULL_DIST_KM = Math.round(CERN_NULL_DIST_UNITS * ((Math.PI * 6371) / DISK_RAD));

function evalCernOneRingField(
  x: number,
  y: number,
  z: number,
  twistEnabled: boolean
): [number, number, number] {
  const b = evalCoilSegments(CERN_ONE_RING_COILS, x, y, z, 0.45);
  if (!twistEnabled) return b;

  const dxNull = x - CERN_NULL_X;
  const dzNull = z - CERN_NULL_Z;
  const distNull2 = dxNull * dxNull + y * y + dzNull * dzNull;
  const nullGuard = distNull2 / (distNull2 + 42);

  const v1x = CERN_NULL_X + CERN_VORTEX_OFFSET * CERN_PERP_W_X;
  const v1z = CERN_NULL_Z + CERN_VORTEX_OFFSET * CERN_PERP_W_Z;
  const v2x = CERN_NULL_X - CERN_VORTEX_OFFSET * CERN_PERP_W_X;
  const v2z = CERN_NULL_Z - CERN_VORTEX_OFFSET * CERN_PERP_W_Z;

  const r1x = x - v1x;
  const r1z = z - v1z;
  const d1_2 = r1x * r1x + y * y + r1z * r1z;
  const w1 = (0.0022 * nullGuard) / Math.pow(d1_2 + 180, 1.15);

  const r2x = x - v2x;
  const r2z = z - v2z;
  const d2_2 = r2x * r2x + y * y + r2z * r2z;
  const w2 = (0.0022 * nullGuard) / Math.pow(d2_2 + 180, 1.15);

  const rC2 = x * x + y * y + z * z;
  const wC = (0.0014 * nullGuard) / Math.pow(rC2 + 320, 1.1);
  const rNx = x - CERN_NP_LOCAL_X;
  const rNz = z - CERN_NP_LOCAL_Z;
  const rN2 = rNx * rNx + y * y + rNz * rNz;
  const wN = (0.0019 * nullGuard) / Math.pow(rN2 + 480, 1.1);

  const swirlX = -r1z * w1 + r2z * w2 - z * wC + rNz * wN;
  const swirlZ = r1x * w1 - r2x * w2 + x * wC - rNx * wN;
  const swirlY = 0.22 * y * (w1 - w2);

  return [b[0] + swirlX, b[1] + swirlY, b[2] + swirlZ];
}

function cernFieldTwoNested(r: number, y: number): [number, number] {
  const p = loopB(CERN_R_OUTER, 200, r, y);
  const q = loopB(CERN_R_INNER, 120, r, y);
  return [p[0] + CERN_KQ * q[0], p[1] + CERN_KQ * q[1]];
}

function buildCernFourPoleCoils(): CoilSeg[] {
  const segs: CoilSeg[] = [];
  segs.push(...makeCoilSegments(0, 0, 0, CERN_AXIS_R, -2.4, 36));
  for (let k = 0; k < 4; k++) {
    const th = (k * Math.PI) / 2;
    segs.push(
      ...makeCoilSegments(CERN_QUAD_R * Math.sin(th), 0, CERN_QUAD_R * Math.cos(th), 9.5, 0.85, 24)
    );
  }
  segs.push(...makeCoilSegments(0, 0, 0, CERN_R_OUTER, 0.35, 64));
  return segs;
}

const CERN_FOUR_POLE_COILS = buildCernFourPoleCoils();

function buildCernMagneticBundle(mode: CernMagneticMode, twistEnabled: boolean): MagneticBundle {
  if (mode === 'oneRing') {
    const seeds: Array<{ pos: [number, number, number]; pole: 1 | -1 }> = [];
    let seq = 0;
    for (const rC of [5, 14, 24, 36]) {
      const count = rC < 10 ? 6 : 10;
      for (let i = 0; i < count; i++) {
        const th = (i / count) * Math.PI * 2;
        seeds.push({
          pos: [rC * Math.sin(th), 0, rC * Math.cos(th)],
          pole: i % 2 === 0 ? 1 : -1,
        });
      }
    }
    for (const rOut of [56, 72]) {
      for (let i = 0; i < 8; i++) {
        const th = (i / 8) * Math.PI * 2;
        seeds.push({
          pos: [rOut * Math.sin(th), 0, rOut * Math.cos(th)],
          pole: i % 2 === 0 ? 1 : -1,
        });
      }
    }
    for (const d of [58, 72, 84, CERN_NULL_DIST_UNITS - 8, CERN_NULL_DIST_UNITS + 8, 126, 152, 174]) {
      const bx = d * CERN_DIR_U_X;
      const bz = d * CERN_DIR_U_Z;
      seeds.push({ pos: [bx, 0, bz], pole: seq++ % 2 === 0 ? 1 : -1 });
      for (const latOff of [-38, -22, -10, 10, 22, 38]) {
        seeds.push({
          pos: [bx + latOff * CERN_PERP_W_X, 0, bz + latOff * CERN_PERP_W_Z],
          pole: latOff > 0 ? 1 : -1,
        });
      }
    }
    for (const side of [-1, 1]) {
      const vx = CERN_NULL_X + side * CERN_VORTEX_OFFSET * CERN_PERP_W_X;
      const vz = CERN_NULL_Z + side * CERN_VORTEX_OFFSET * CERN_PERP_W_Z;
      const pole: 1 | -1 = side > 0 ? 1 : -1;
      seeds.push(
        { pos: [vx, 5, vz], pole },
        { pos: [vx, -5, vz], pole },
        { pos: [vx + side * 12 * CERN_PERP_W_X, 0, vz + side * 12 * CERN_PERP_W_Z], pole }
      );
    }
    for (const rNP of [16, 38, 76]) {
      const count = rNP < 20 ? 6 : 10;
      for (let i = 0; i < count; i++) {
        const th = (i / count) * Math.PI * 2;
        seeds.push({
          pos: [CERN_NP_LOCAL_X + rNP * Math.sin(th), 0, CERN_NP_LOCAL_Z + rNP * Math.cos(th)],
          pole: i % 2 === 0 ? 1 : -1,
        });
      }
    }

    return trace3DStreamlineBundle(
      (x, y, z) => evalCernOneRingField(x, y, z, twistEnabled),
      seeds,
      (x, y, z) => {
        const rC = Math.hypot(Math.hypot(x, z) - CERN_R_OUTER, y);
        const rN = Math.hypot(Math.hypot(x - CERN_NP_LOCAL_X, z - CERN_NP_LOCAL_Z) - A2, y);
        const rNull = Math.hypot(x - CERN_NULL_X, y, z - CERN_NULL_Z);
        return Math.min(rC, rN, rNull * 0.75 + 2.0);
      },
      390,
      [0.8, 4.2],
      3.5,
      54,
      5.5
    );
  }

  if (mode === 'twoNested') {
    const seeds: Array<[number, number]> = [
      [2.5, 0],
      [6.5, 0],
      [11, 0],
      [15, 0],
      [23, 0],
      [28, 0],
      [36, 0],
      [41, 0],
      [52, 0],
      [60, 0],
      [72, 0],
    ];
    return buildAxisymmetricMagneticBundle(
      cernFieldTwoNested,
      seeds,
      (r, y) => Math.min(Math.hypot(r - CERN_R_OUTER, y), Math.hypot(r - CERN_R_INNER, y)),
      26,
      145,
      [0.32, 2.0],
      3.2,
      46,
      0.32,
      4.5
    );
  }

  const seeds: Array<{ pos: [number, number, number]; pole: 1 | -1 }> = [];
  let seq = 0;
  for (const rAxis of [1.8, 3.8, 7.5]) {
    for (let i = 0; i < 8; i++) {
      const th = (i / 8) * Math.PI * 2;
      seeds.push({
        pos: [rAxis * Math.sin(th), 0, rAxis * Math.cos(th)],
        pole: i % 2 === 0 ? 1 : -1,
      });
    }
  }
  for (let k = 0; k < 4; k++) {
    const th0 = (k * Math.PI) / 2;
    const sx = Math.sin(th0);
    const cz = Math.cos(th0);
    for (const rPt of [14, 22, 30, 39, 44, 53]) {
      seeds.push({
        pos: [rPt * sx, 0, rPt * cz],
        pole: seq++ % 2 === 0 ? 1 : -1,
      });
    }
    const qx = CERN_QUAD_R * sx;
    const qz = CERN_QUAD_R * cz;
    for (const side of [-1, 1]) {
      seeds.push({
        pos: [qx + Math.cos(th0) * side * 6.5, 0, qz - Math.sin(th0) * side * 6.5],
        pole: side > 0 ? 1 : -1,
      });
    }
  }

  return trace3DStreamlineBundle(
    (x, y, z) => evalCoilSegments(CERN_FOUR_POLE_COILS, x, y, z, 0.35),
    seeds,
    (x, y, z) => {
      const rr = Math.hypot(x, z);
      return Math.min(Math.hypot(x, y, z), Math.abs(rr - CERN_QUAD_R), Math.abs(rr - CERN_R_OUTER));
    },
    130,
    [0.35, 1.8],
    3.1,
    42,
    4.5
  );
}

export interface MagneticSystem {
  fieldDots: THREE.Points;
  fieldLines: THREE.Mesh;
  ringGroup: THREE.Group;
  cernGroup: THREE.Group;
  uniforms: {
    uTime: { value: number };
    uDir: { value: number };
    uFlowMode: { value: number };
    uIsolated: { value: number };
    uPixelRatio: { value: number };
    uCamDist: { value: number };
    uDotScale: { value: number };
    uLineWidth: { value: number };
    uResolution: { value: THREE.Vector2 };
  };
  setDotsVisible: (visible: boolean) => void;
  setLinesVisible: (visible: boolean) => void;
  setPreset: (preset: MagneticPresetId) => void;
  getPreset: () => MagneticPresetId;
  setFlowMode: (mode: MagneticFlowMode) => void;
  getFlowMode: () => MagneticFlowMode;
  setDotScale: (scale: number) => void;
  getDotScale: () => number;
  setLineWidth: (width: number) => void;
  getLineWidth: () => number;
  setCernActive: (active: boolean) => void;
  setCernMode: (mode: CernMagneticMode) => void;
  getCernMode: () => CernMagneticMode;
  setCernVortexTwist: (enabled: boolean) => void;
  getCernVortexTwist: () => boolean;
  getCernNullDistanceKm: () => number;
  dispose: () => void;
}

export function createMagneticSystem(): MagneticSystem {
  const uniforms = {
    uTime: { value: 0 },
    uDir: { value: 1 },
    uFlowMode: { value: 0 }, // 0 = DC Counter-Toroidal flow, 1 = AC Up/Down oscillation
    uIsolated: { value: 0 },
    uPixelRatio: { value: 1 },
    uCamDist: { value: 1900 },
    uDotScale: { value: 1.0 },
    uLineWidth: { value: 1.0 },
    uResolution: { value: new THREE.Vector2(1280, 720) },
  };

  // Screen-space expanded ribbon filament shader: North lines Blue (+dir), South lines Red (-dir), White at intersections
  const lineMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uDir: uniforms.uDir,
      uIsolated: uniforms.uIsolated,
      uPixelRatio: uniforms.uPixelRatio,
      uCamDist: uniforms.uCamDist,
      uLineWidth: uniforms.uLineWidth,
      uResolution: uniforms.uResolution,
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    vertexShader: `
      uniform float uPixelRatio, uCamDist, uLineWidth, uIsolated;
      uniform vec2 uResolution;
      attribute vec3 aOtherPos;
      attribute float aSide;
      attribute float aEnd;
      attribute float aS;
      attribute float aB;
      attribute float aPol;
      attribute float aIntersect;
      varying float vS, vB, vPol, vSide, vIntersect, vIssAtten;
      void main() {
        vS = aS;
        vB = aB;
        vPol = aPol;
        vSide = aSide;
        vIntersect = aIntersect;

        // Keep lines sharp near ground and gracefully thinned across ISS orbital heights (~180..1500)
        // to avoid sub-pixel ribbon overlaps merging into a white blur.
        float issBand = smoothstep(140.0, 560.0, uCamDist);
        float farTorus = smoothstep(1450.0, 3600.0, uCamDist);
        float widthScale = mix(1.0, 0.56, issBand) + 0.34 * farTorus;
        vIssAtten = issBand * (1.0 - 0.35 * farTorus);

        vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec4 clipOther = projectionMatrix * modelViewMatrix * vec4(aOtherPos, 1.0);

        float wA = abs(clip.w) > 1e-4 ? clip.w : 1e-4;
        float wB = abs(clipOther.w) > 1e-4 ? clipOther.w : 1e-4;
        vec2 ndcA = clip.xy / wA;
        vec2 ndcB = clipOther.xy / wB;

        float aspect = uResolution.x / max(uResolution.y, 1.0);
        vec2 delta = (aEnd > 0.5 ? (ndcA - ndcB) : (ndcB - ndcA)) * vec2(aspect, 1.0);
        float len = length(delta);
        vec2 dir = len > 1e-5 ? delta / len : vec2(1.0, 0.0);
        vec2 perp = vec2(-dir.y, dir.x);

        float pxWidth = max(0.55, mix(0.85, 1.72, aB) * uLineWidth * widthScale * (uIsolated > 0.5 ? 1.15 : 1.0) * (1.0 + 0.14 * aIntersect));
        vec2 pxScale = (pxWidth * uPixelRatio) / max(uResolution, vec2(1.0));
        clip.xy += vec2(perp.x / max(aspect, 0.1), perp.y) * aSide * pxScale * clip.w;
        gl_Position = clip;
      }
    `,
    fragmentShader: `
      uniform float uTime, uDir, uIsolated;
      varying float vS, vB, vPol, vSide, vIntersect, vIssAtten;
      void main() {
        float p = vPol * uDir;
        float pulse = 0.56 + 0.44 * sin(vS * 0.018 - uTime * 2.8 * p);
        vec3 northBlue = vec3(0.16, 0.66, 1.00);
        vec3 southRed = vec3(0.98, 0.24, 0.28);
        vec3 polColor = p >= 0.0 ? northBlue : southRed;
        polColor = mix(polColor, vec3(0.92, 0.96, 1.0), clamp(vIntersect * 0.68 * (1.0 - 0.35 * vIssAtten), 0.0, 0.72));
        float edgeAA = 1.0 - smoothstep(0.28, 0.96, abs(vSide));
        float baseAlpha = mix(0.22, 0.60, vB) * (0.58 + 0.42 * pulse) * edgeAA;
        float issFade = mix(1.0, 0.52, vIssAtten);
        float alpha = clamp(baseAlpha * (uIsolated > 0.5 ? 1.18 : 0.80) * issFade * (1.0 + 0.22 * vIntersect), 0.0, 0.88);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(polColor, alpha);
      }
    `,
  });

  const makeDotMaterial = (initialTex: THREE.DataTexture, initialAuxTex: THREE.DataTexture) =>
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: uniforms.uTime,
        uDir: uniforms.uDir,
        uFlowMode: uniforms.uFlowMode,
        uIsolated: uniforms.uIsolated,
        uPixelRatio: uniforms.uPixelRatio,
        uCamDist: uniforms.uCamDist,
        uDotScale: uniforms.uDotScale,
        uCurveTex: { value: initialTex },
        uAuxTex: { value: initialAuxTex },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        uniform sampler2D uCurveTex;
        uniform sampler2D uAuxTex;
        uniform float uTime, uDir, uFlowMode, uIsolated, uPixelRatio, uCamDist, uDotScale;
        attribute float aSeedT;
        attribute float aRow;
        attribute float aClosed;
        attribute float aSpeed;
        attribute float aStream;
        attribute float aDetail;
        attribute float aIsNode;
        varying float vB, vPol, vEdgeFade, vPulse, vIntersect, vDetailGain, vZoomOut, vIsNode;

        vec4 sampleTex(sampler2D texSampler, float t, float rowV) {
          float s = clamp(t, 0.0, 1.0) * 255.0;
          float i0 = floor(s);
          float i1 = min(255.0, i0 + 1.0);
          float f = s - i0;
          vec4 p0 = texture2D(texSampler, vec2((i0 + 0.5) / 256.0, rowV));
          vec4 p1 = texture2D(texSampler, vec2((i1 + 0.5) / 256.0, rowV));
          return mix(p0, p1, f);
        }

        void main() {
          // Keep dots fine and compact at <=20,000 km (<=1000 units), scaling up cleanly at 30,000+ km (1500+ units)
          float zoomOutT = smoothstep(1050.0, 1750.0, uCamDist);
          float farOrbitT = smoothstep(1750.0, 3600.0, uCamDist);
          float detailT = smoothstep(780.0, 1450.0, uCamDist);
          vZoomOut = zoomOutT;
          vIsNode = aIsNode;

          if (aIsNode > 0.5) {
            // Stationary luminous White Ferrocell node where alternating North & South lines intersect
            vDetailGain = 1.0;
            vPol = 0.0;
            vB = clamp(0.65 + 0.35 * aSpeed, 0.5, 1.0);
            vEdgeFade = 1.0;
            vIntersect = 1.0;
            vPulse = 0.84 + 0.16 * sin(uTime * 3.1 + aSeedT * 12.566);

            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            float zoomSizeScale = 1.0 + 1.55 * zoomOutT + 1.1 * farOrbitT;
            float sizeBase = 2350.0 * (uIsolated > 0.5 ? 1.18 : 1.0) * zoomSizeScale * uDotScale;
            float minPx = max(1.3, (1.5 + 3.1 * zoomOutT + 1.8 * farOrbitT) * uDotScale);
            float maxPx = max(minPx + 0.6, (uIsolated > 0.5 ? 8.8 : 6.4) * (1.0 + 0.95 * zoomOutT + 0.35 * farOrbitT) * uDotScale);
            gl_PointSize = clamp((sizeBase * uPixelRatio) / max(-mvPosition.z, 120.0), minPx, maxPx);
            gl_Position = projectionMatrix * mvPosition;
            return;
          }

          float detailGain = (aDetail > 0.5 && uIsolated < 0.5) ? detailT : 1.0;
          if (detailGain < 0.03) {
            gl_PointSize = 0.0;
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          vDetailGain = detailGain;

          float dirStream = uDir * aStream;
          float t;
          float polSign;
          if (uFlowMode < 0.5) {
            float phaseShift = uTime * 0.24 * aSpeed;
            t = fract(aSeedT + phaseShift * dirStream);
            polSign = dirStream;
            vPulse = 0.78 + 0.22 * sin(t * 18.84955 - uTime * 3.4 * dirStream);
          } else {
            float omega = 2.6;
            float osc = sin(uTime * omega);
            float vel = cos(uTime * omega);
            float amp = clamp(0.16 * aSpeed, 0.06, 0.26);
            t = fract(aSeedT + amp * osc * dirStream);
            polSign = dirStream * vel;
            vPulse = 0.68 + 0.32 * abs(vel);
          }

          vec4 cur = sampleTex(uCurveTex, t, aRow);
          vec4 aux = sampleTex(uAuxTex, t, aRow);
          vIntersect = clamp(aux.r, 0.0, 1.0);
          vPol = clamp(polSign, -1.0, 1.0);
          vB = cur.a;
          vEdgeFade = aClosed > 0.5 ? 1.0 : smoothstep(0.0, 0.07, t) * (1.0 - smoothstep(0.93, 1.0, t));

          vec4 mvPosition = modelViewMatrix * vec4(cur.xyz, 1.0);
          float zoomSizeScale = 1.0 + 1.65 * zoomOutT + 1.15 * farOrbitT;
          float sizeBase = mix(1300.0, 2350.0, cur.a)
            * (uIsolated > 0.5 ? 1.15 : 1.0)
            * (1.0 + 0.42 * vIntersect)
            * zoomSizeScale
            * uDotScale;
          float minPx = max(0.75, (1.0 + 2.7 * zoomOutT + 1.7 * farOrbitT) * uDotScale);
          float maxPx = max(minPx + 0.5, (uIsolated > 0.5 ? 7.0 : 4.6) * (1.0 + 1.05 * zoomOutT + 0.35 * farOrbitT) * (1.0 + 0.32 * vIntersect) * uDotScale);
          gl_PointSize = clamp((sizeBase * uPixelRatio) / max(-mvPosition.z, 120.0), minPx, maxPx);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uIsolated;
        varying float vB, vPol, vEdgeFade, vPulse, vIntersect, vDetailGain, vZoomOut, vIsNode;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float r = length(c) * 2.0;
          if (r > 1.0) discard;

          float core = exp(-r * r * 4.6);
          float halo = smoothstep(1.0, 0.12, r) * 0.56;
          float shape = max(core, halo);

          vec3 polColor;
          if (vIsNode > 0.5) {
            polColor = vec3(1.0, 0.99, 1.0);
          } else {
            vec3 northBlue = vec3(0.18, 0.72, 1.00);
            vec3 southRed = vec3(1.00, 0.24, 0.30);
            polColor = vPol >= 0.0 ? northBlue : southRed;
            // Dots turn pure bright White right where North & South pole curves intersect
            polColor = mix(polColor, vec3(1.0), clamp(vIntersect * 0.96 + core * 0.25, 0.0, 1.0));
          }

          float alpha = shape * vEdgeFade * vDetailGain * mix(0.46, 0.98, vB) * vPulse * (uIsolated > 0.5 ? 1.0 : 0.90) * (1.0 + 0.16 * vZoomOut);
          if (vIsNode > 0.5) alpha = clamp(alpha * 1.15, 0.0, 1.0);
          alpha = clamp(alpha, 0.0, 1.0);
          if (alpha < 0.02) discard;
          gl_FragColor = vec4(polColor, alpha);
        }
      `,
    });

  const cachedBundles: Partial<Record<MagneticPresetId, MagneticBundle>> = {};
  const cachedCernBundles: Record<string, MagneticBundle> = {};
  const ringGeometries: THREE.BufferGeometry[] = [];
  const ringMaterials: THREE.Material[] = [];

  const ringGroup = new THREE.Group();
  const ringSubGroups: Record<MagneticPresetId, THREE.Group> = {
    twoRing: new THREE.Group(),
    equatorRing: new THREE.Group(),
    fourPoleDielectric: new THREE.Group(),
    planeOfInertia: new THREE.Group(),
    birkelandHelix: new THREE.Group(),
    doubleTorusCell: new THREE.Group(),
    kobayashiOuterRing: new THREE.Group(),
  };
  Object.values(ringSubGroups).forEach((g) => ringGroup.add(g));

  const addTorusTo = (
    target: THREE.Group,
    r: number,
    tube: number,
    color: number,
    opacity: number,
    x = 0,
    y = 0,
    z = 0
  ) => {
    const g = new THREE.TorusGeometry(r, tube, 12, 192);
    const m = new THREE.MeshBasicMaterial({
      color,
      transparent: opacity < 1,
      opacity,
    });
    ringGeometries.push(g);
    ringMaterials.push(m);
    const mesh = new THREE.Mesh(g, m);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(x, y, z);
    target.add(mesh);
  };

  // Preset 1: 2 coaxial ring magnets
  addTorusTo(ringSubGroups.twoRing, A1 + 3, 4.2, 0xf87171, 0.92);
  addTorusTo(ringSubGroups.twoRing, A2, 2.4, 0x38bdf8, 0.95);
  addTorusTo(ringSubGroups.twoRing, REQ, 0.9, 0xe2e8f0, 0.55);

  // Preset 2: Single Equatorial ring magnet
  addTorusTo(ringSubGroups.equatorRing, REQ, 3.8, 0x38bdf8, 0.95, 0, 2, 0);
  addTorusTo(ringSubGroups.equatorRing, REQ, 3.8, 0xf87171, 0.95, 0, -2, 0);

  // Preset 3: 4×90° Dielectric Funnel
  addTorusTo(ringSubGroups.fourPoleDielectric, A_AXIS_CORE, 2.8, 0xf8fafc, 0.92, 0, 2, 0);
  addTorusTo(ringSubGroups.fourPoleDielectric, 14, 1.8, 0x38bdf8, 0.95, 0, 0, 0);
  addTorusTo(ringSubGroups.fourPoleDielectric, REQ, 1.2, 0xe2e8f0, 0.5, 0, 0, 0);
  for (let k = 0; k < 4; k++) {
    const th = (k * Math.PI) / 2;
    const sx = Math.sin(th);
    const cz = Math.cos(th);
    addTorusTo(ringSubGroups.fourPoleDielectric, 34, 2.2, 0x38bdf8, 0.94, R_NP_FUNNEL * sx, 2, R_NP_FUNNEL * cz);
    addTorusTo(ringSubGroups.fourPoleDielectric, 22, 1.6, 0xf87171, 0.85, R_NP_FUNNEL * sx, -2, R_NP_FUNNEL * cz);
    addTorusTo(ringSubGroups.fourPoleDielectric, 64, 3.4, 0xf87171, 0.94, R_ANT_FUNNEL * sx, 2, R_ANT_FUNNEL * cz);
    addTorusTo(ringSubGroups.fourPoleDielectric, 44, 2.4, 0x38bdf8, 0.9, R_ANT_FUNNEL * sx, -2, R_ANT_FUNNEL * cz);
  }

  // Preset 4: "The Big Apple" Plane of Inertia (Flat Earth Disk = equatorial Bloch wall at y = 0)
  addTorusTo(ringSubGroups.planeOfInertia, APPLE_CORE_R, 2.8, 0x38bdf8, 0.96, 0, 0, 0);
  addTorusTo(ringSubGroups.planeOfInertia, APPLE_INERTIA_RING_R, 1.4, 0xf8fafc, 0.72, 0, 0, 0);
  addTorusTo(ringSubGroups.planeOfInertia, A1, 2.2, 0xfef08a, 0.6, 0, 0, 0);
  addTorusTo(ringSubGroups.planeOfInertia, APPLE_OUTER_R, 4.6, 0xf87171, 0.9, 0, 0, 0);
  const blochPlaneGeo = new THREE.RingGeometry(APPLE_CORE_R + 6, APPLE_OUTER_R - 8, 128);
  const blochPlaneMat = new THREE.MeshBasicMaterial({
    color: 0xe2e8f0,
    transparent: true,
    opacity: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  ringGeometries.push(blochPlaneGeo);
  ringMaterials.push(blochPlaneMat);
  const blochPlane = new THREE.Mesh(blochPlaneGeo, blochPlaneMat);
  blochPlane.rotation.x = Math.PI / 2;
  ringSubGroups.planeOfInertia.add(blochPlane);

  // Preset 5: Birkeland Vortex Helix
  addTorusTo(ringSubGroups.birkelandHelix, A2, 2.6, 0x38bdf8, 0.96);
  addTorusTo(ringSubGroups.birkelandHelix, REQ, 2.0, 0x22d3ee, 0.85);
  addTorusTo(ringSubGroups.birkelandHelix, A1, 3.8, 0xf87171, 0.9);

  // Preset 6: Dual Cell Ferrocell 8-Lobe
  addTorusTo(ringSubGroups.doubleTorusCell, 48, 2.4, 0x38bdf8, 0.96);
  addTorusTo(ringSubGroups.doubleTorusCell, FERRO_INNER_R, 2.6, 0xf87171, 0.92);
  addTorusTo(ringSubGroups.doubleTorusCell, FERRO_MID_R, 3.0, 0x38bdf8, 0.9);
  addTorusTo(ringSubGroups.doubleTorusCell, FERRO_RIM_R, 3.8, 0xf87171, 0.92);

  // Preset 7: Kobayashi Outer 32-Lands Ring (Antarctic ring fields reaching outward to r = 2320)
  addTorusTo(ringSubGroups.kobayashiOuterRing, A2, 2.4, 0x38bdf8, 0.96);
  addTorusTo(ringSubGroups.kobayashiOuterRing, REQ, 1.0, 0xe2e8f0, 0.52);
  addTorusTo(ringSubGroups.kobayashiOuterRing, A1 + 4, 4.4, 0x2dd4bf, 0.94);
  addTorusTo(ringSubGroups.kobayashiOuterRing, KOBAYASHI_N1_RING_R, 1.5, 0xa78bfa, 0.65);
  addTorusTo(ringSubGroups.kobayashiOuterRing, KOBAYASHI_OUTER_RING_R + 4, 6.0, 0xfacc15, 0.94);

  const getBundleForPreset = (preset: MagneticPresetId): MagneticBundle => {
    const existing = cachedBundles[preset];
    if (existing) return existing;

    let built: MagneticBundle;
    if (preset === 'twoRing') {
      const seeds: Array<[number, number]> = [
        [7, 0],
        [18, 0],
        [32, 0],
        [45, 0],
        ...geoSeries(14, 420, 9).map((d): [number, number] => [A2 + d, 0]),
        ...geoSeries(26, 460, 12).map((d): [number, number] => [A1 - d, 0]),
        ...geoSeries(28, 900, 12).map((d): [number, number] => [A1 + d, 0]),
      ];
      built = buildAxisymmetricMagneticBundle(
        fieldVecTwoRing,
        seeds,
        (r, y) => Math.min(Math.hypot(r - A1, y), Math.hypot(r - A2, y)),
        30,
        2350,
        [1.5, 16],
        6.2,
        190,
        0.26,
        24
      );
    } else if (preset === 'equatorRing') {
      const seeds: Array<[number, number]> = [
        [18, 0],
        [48, 0],
        [90, 0],
        [145, 0],
        [210, 0],
        [285, 0],
        [360, 0],
        [415, 0],
        [458, 0],
        [542, 0],
        [588, 0],
        [660, 0],
        [755, 0],
        [875, 0],
        [1025, 0],
        [1210, 0],
      ];
      built = buildAxisymmetricMagneticBundle(
        fieldVecEquatorRing,
        seeds,
        (r, y) => Math.hypot(r - REQ, y),
        30,
        2350,
        [1.5, 16],
        6.2,
        190,
        0.28,
        24
      );
    } else if (preset === 'planeOfInertia') {
      // Big Apple hyperboloid-torus silhouette centered right on Flat Disk y = 0 Plane of Inertia
      const seeds: Array<[number, number]> = [
        [6, 0],
        [14, 0],
        [24, 0],
        ...geoSeries(14, 410, 9).map((d): [number, number] => [APPLE_CORE_R + d, 0]),
        ...geoSeries(26, 610, 12).map((d): [number, number] => [APPLE_OUTER_R - d, 0]),
        ...geoSeries(34, 980, 10).map((d): [number, number] => [APPLE_OUTER_R + d, 0]),
        // Diagonal waist flare seeds emphasizing the apple core pinch at y = 0
        [185, 85],
        [185, -85],
        [360, 160],
        [360, -160],
      ];
      built = buildAxisymmetricMagneticBundle(
        fieldVecPlaneOfInertia,
        seeds,
        (r, y) =>
          Math.min(
            Math.hypot(r - APPLE_OUTER_R, y),
            Math.hypot(r - APPLE_CORE_R, y),
            Math.hypot(r - APPLE_INERTIA_RING_R, y)
          ),
        32,
        2900,
        [1.8, 18],
        6.0,
        215,
        0.34,
        24
      );
    } else if (preset === 'doubleTorusCell') {
      const seeds: Array<[number, number]> = [
        [12, 0],
        [28, 0],
        [70, 0],
        [115, 0],
        [160, 0],
        [250, 0],
        [315, 0],
        [390, 0],
        [465, 0],
        [590, 0],
        [680, 0],
        [785, 0],
        [890, 0],
        [1055, 0],
        [1190, 0],
        [1360, 0],
      ];
      built = buildAxisymmetricMagneticBundle(
        fieldVecDoubleTorusCell,
        seeds,
        (r, y) =>
          Math.min(
            Math.hypot(r - 48, y),
            Math.hypot(r - FERRO_INNER_R, y),
            Math.hypot(r - FERRO_MID_R, y),
            Math.hypot(r - FERRO_RIM_R, y)
          ),
        36,
        2500,
        [1.6, 15],
        5.5,
        195,
        0.58,
        24
      );
    } else if (preset === 'birkelandHelix') {
      built = buildBirkelandHelixBundle();
    } else if (preset === 'kobayashiOuterRing') {
      const seeds: Array<[number, number]> = [
        [10, 0],
        [28, 0],
        [110, 0],
        [240, 0],
        [430, 0],
        [620, 0],
        [840, 0],
        [940, 0],
        // Outward-reaching Antarctic ring lines arching across the 32 lands (r = 1000..2320)
        ...geoSeries(65, 1180, 9).map((d): [number, number] => [A1 + d, 0]),
        // Outer Kobayashi containment ring external return arches (r > 2320)
        [KOBAYASHI_OUTER_RING_R - 140, 0],
        [KOBAYASHI_OUTER_RING_R + 95, 0],
        [KOBAYASHI_OUTER_RING_R + 240, 0],
        [KOBAYASHI_OUTER_RING_R + 440, 0],
      ];
      built = buildAxisymmetricMagneticBundle(
        fieldVecKobayashiOuterRing,
        seeds,
        (r, y) =>
          Math.min(
            Math.hypot(r - A2, y),
            Math.hypot(r - A1, y),
            Math.hypot(r - KOBAYASHI_OUTER_RING_R, y)
          ),
        28,
        3400,
        [2.4, 22],
        7.8,
        220,
        0.24,
        28
      );
    } else {
      built = buildFourPoleDielectricBundle();
    }

    cachedBundles[preset] = built;
    return built;
  };

  const makeEmptyBundle = (): MagneticBundle => {
    const tex = new THREE.DataTexture(new Float32Array([0, 0, 0, 0]), 1, 1, THREE.RGBAFormat, THREE.FloatType);
    tex.needsUpdate = true;
    const auxTex = new THREE.DataTexture(new Float32Array([0, 0, 0, 0]), 1, 1, THREE.RGBAFormat, THREE.FloatType);
    auxTex.needsUpdate = true;
    const dotGeo = new THREE.BufferGeometry();
    dotGeo.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
    return { dotGeo, lineGeo, tex, auxTex };
  };

  let currentPreset: MagneticPresetId = 'twoRing';
  let currentFlowMode: MagneticFlowMode = 'dc';
  let globalBundleReady = false;
  const placeholderGlobalBundle = makeEmptyBundle();
  const globalDotMaterial = makeDotMaterial(placeholderGlobalBundle.tex, placeholderGlobalBundle.auxTex);
  const fieldDots = new THREE.Points(placeholderGlobalBundle.dotGeo, globalDotMaterial);
  fieldDots.frustumCulled = false;
  fieldDots.visible = false;

  const fieldLines = new THREE.Mesh(placeholderGlobalBundle.lineGeo, lineMaterial);
  fieldLines.frustumCulled = false;
  fieldLines.visible = false;

  const ensureGlobalBundle = () => {
    if (globalBundleReady) return;
    globalBundleReady = true;
    const bundle = getBundleForPreset(currentPreset);
    fieldDots.geometry = bundle.dotGeo;
    fieldLines.geometry = bundle.lineGeo;
    globalDotMaterial.uniforms.uCurveTex.value = bundle.tex;
    globalDotMaterial.uniforms.uAuxTex.value = bundle.auxTex;
  };

  const syncRingVisibility = (preset: MagneticPresetId) => {
    (Object.keys(ringSubGroups) as MagneticPresetId[]).forEach((k) => {
      ringSubGroups[k].visible = k === preset;
    });
  };
  syncRingVisibility('twoRing');

  // CERN LHC Local Magnetic Rig (Geneva)
  const cernGroup = new THREE.Group();
  cernGroup.visible = false;

  const cernRingSubGroups: Record<CernMagneticMode, THREE.Group> = {
    oneRing: new THREE.Group(),
    twoNested: new THREE.Group(),
    fourPole: new THREE.Group(),
  };
  Object.values(cernRingSubGroups).forEach((g) => cernGroup.add(g));

  const poleCylGeo = new THREE.CylinderGeometry(1.1, 1.1, 68, 16);
  const poleCylMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.65,
  });
  ringGeometries.push(poleCylGeo);
  ringMaterials.push(poleCylMat);
  const cernNorthAxis = new THREE.Mesh(poleCylGeo, poleCylMat);
  cernGroup.add(cernNorthAxis);

  addTorusTo(cernRingSubGroups.oneRing, CERN_R_OUTER, 1.35, 0xf87171, 0.94, 0, 0, 0);
  addTorusTo(cernRingSubGroups.oneRing, CERN_AXIS_R, 0.9, 0x38bdf8, 0.95, 0, 0.5, 0);
  addTorusTo(cernRingSubGroups.oneRing, A2, 1.6, 0x38bdf8, 0.85, CERN_NP_LOCAL_X, 0.4, CERN_NP_LOCAL_Z);
  const nullSphereGeo = new THREE.SphereGeometry(2.6, 18, 14);
  const nullSphereMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.96 });
  ringGeometries.push(nullSphereGeo);
  ringMaterials.push(nullSphereMat);
  const nullMarker = new THREE.Mesh(nullSphereGeo, nullSphereMat);
  nullMarker.position.set(CERN_NULL_X, 1.0, CERN_NULL_Z);
  cernRingSubGroups.oneRing.add(nullMarker);
  addTorusTo(cernRingSubGroups.oneRing, 8.5, 0.75, 0xfbbf24, 0.92, CERN_NULL_X, 1.0, CERN_NULL_Z);

  const cernVortexMarkers = new THREE.Group();
  for (const side of [-1, 1]) {
    const vx = CERN_NULL_X + side * CERN_VORTEX_OFFSET * CERN_PERP_W_X;
    const vz = CERN_NULL_Z + side * CERN_VORTEX_OFFSET * CERN_PERP_W_Z;
    addTorusTo(cernVortexMarkers, 10.5, 0.55, side > 0 ? 0x22d3ee : 0xc084fc, 0.85, vx, 0.8, vz);
  }
  cernRingSubGroups.oneRing.add(cernVortexMarkers);

  addTorusTo(cernRingSubGroups.twoNested, CERN_R_OUTER, 1.35, 0xf87171, 0.94, 0, 0, 0);
  addTorusTo(cernRingSubGroups.twoNested, CERN_R_INNER, 1.05, 0x38bdf8, 0.95, 0, 0, 0);
  addTorusTo(cernRingSubGroups.twoNested, CERN_R_NULL, 0.45, 0xe2e8f0, 0.6, 0, 0, 0);
  addTorusTo(cernRingSubGroups.twoNested, CERN_AXIS_R, 0.85, 0x38bdf8, 0.95, 0, 0.5, 0);

  addTorusTo(cernRingSubGroups.fourPole, CERN_R_OUTER, 1.05, 0xe2e8f0, 0.62, 0, 0, 0);
  addTorusTo(cernRingSubGroups.fourPole, CERN_AXIS_R, 1.15, 0x38bdf8, 0.98, 0, 0.5, 0);
  addTorusTo(cernRingSubGroups.fourPole, 11, 0.55, 0x93c5fd, 0.8, 0, 0, 0);
  for (let k = 0; k < 4; k++) {
    const th = (k * Math.PI) / 2;
    const fx = CERN_QUAD_R * Math.sin(th);
    const fz = CERN_QUAD_R * Math.cos(th);
    addTorusTo(cernRingSubGroups.fourPole, 9.5, 0.95, 0xf87171, 0.94, fx, 0.6, fz);
    addTorusTo(cernRingSubGroups.fourPole, 6.0, 0.75, 0x38bdf8, 0.92, fx, -0.6, fz);
  }

  let currentCernMode: CernMagneticMode = 'oneRing';
  let currentCernTwist = true;
  let cernBundleReady = false;

  const getCernBundle = (m: CernMagneticMode, twist: boolean): MagneticBundle => {
    const key = m === 'oneRing' ? `${m}_${twist ? 'twist' : 'pure'}` : m;
    const cached = cachedCernBundles[key];
    if (cached) return cached;
    const built = buildCernMagneticBundle(m, twist);
    cachedCernBundles[key] = built;
    return built;
  };

  const placeholderCernBundle = makeEmptyBundle();
  const cernDotMaterial = makeDotMaterial(placeholderCernBundle.tex, placeholderCernBundle.auxTex);
  const cernFieldDots = new THREE.Points(placeholderCernBundle.dotGeo, cernDotMaterial);
  cernFieldDots.frustumCulled = false;

  const cernFieldLines = new THREE.Mesh(placeholderCernBundle.lineGeo, lineMaterial);
  cernFieldLines.frustumCulled = false;
  cernFieldLines.visible = false;
  cernGroup.add(cernFieldDots, cernFieldLines);

  const ensureCernBundle = () => {
    if (cernBundleReady) return;
    cernBundleReady = true;
    const bundle = getCernBundle(currentCernMode, currentCernTwist);
    cernFieldDots.geometry = bundle.dotGeo;
    cernFieldLines.geometry = bundle.lineGeo;
    cernDotMaterial.uniforms.uCurveTex.value = bundle.tex;
    cernDotMaterial.uniforms.uAuxTex.value = bundle.auxTex;
  };

  const syncCernRings = (m: CernMagneticMode, twist: boolean) => {
    (Object.keys(cernRingSubGroups) as CernMagneticMode[]).forEach((k) => {
      cernRingSubGroups[k].visible = k === m;
    });
    cernVortexMarkers.visible = m === 'oneRing' && twist;
  };
  syncCernRings(currentCernMode, currentCernTwist);

  return {
    fieldDots,
    fieldLines,
    ringGroup,
    cernGroup,
    uniforms,
    setDotsVisible: (visible: boolean) => {
      if (visible) {
        ensureGlobalBundle();
        if (cernGroup.visible) ensureCernBundle();
      }
      fieldDots.visible = visible;
      cernFieldDots.visible = visible;
    },
    setLinesVisible: (visible: boolean) => {
      if (visible) {
        ensureGlobalBundle();
        if (cernGroup.visible) ensureCernBundle();
      }
      fieldLines.visible = visible;
      cernFieldLines.visible = visible;
    },
    setPreset: (preset: MagneticPresetId) => {
      if (preset === currentPreset) return;
      currentPreset = preset;
      syncRingVisibility(preset);
      if (globalBundleReady || fieldDots.visible || fieldLines.visible) {
        globalBundleReady = true;
        const bundle = getBundleForPreset(preset);
        fieldDots.geometry = bundle.dotGeo;
        fieldLines.geometry = bundle.lineGeo;
        globalDotMaterial.uniforms.uCurveTex.value = bundle.tex;
        globalDotMaterial.uniforms.uAuxTex.value = bundle.auxTex;
      }
    },
    getPreset: () => currentPreset,
    setFlowMode: (mode: MagneticFlowMode) => {
      currentFlowMode = mode;
      uniforms.uFlowMode.value = mode === 'ac' ? 1 : 0;
    },
    getFlowMode: () => currentFlowMode,
    setDotScale: (scale: number) => {
      uniforms.uDotScale.value = THREE.MathUtils.clamp(scale, 0.3, 2.5);
    },
    getDotScale: () => uniforms.uDotScale.value,
    setLineWidth: (width: number) => {
      uniforms.uLineWidth.value = THREE.MathUtils.clamp(width, 0.4, 3.5);
    },
    getLineWidth: () => uniforms.uLineWidth.value,
    setCernActive: (active: boolean) => {
      if (active) ensureCernBundle();
      cernGroup.visible = active;
    },
    setCernMode: (m: CernMagneticMode) => {
      if (m === currentCernMode) return;
      currentCernMode = m;
      syncCernRings(m, currentCernTwist);
      if (cernBundleReady || cernGroup.visible) {
        cernBundleReady = true;
        const bundle = getCernBundle(m, currentCernTwist);
        cernFieldDots.geometry = bundle.dotGeo;
        cernFieldLines.geometry = bundle.lineGeo;
        cernDotMaterial.uniforms.uCurveTex.value = bundle.tex;
        cernDotMaterial.uniforms.uAuxTex.value = bundle.auxTex;
      }
    },
    getCernMode: () => currentCernMode,
    setCernVortexTwist: (enabled: boolean) => {
      if (enabled === currentCernTwist) return;
      currentCernTwist = enabled;
      if (currentCernMode === 'oneRing' && (cernBundleReady || cernGroup.visible)) {
        cernBundleReady = true;
        const bundle = getCernBundle('oneRing', enabled);
        cernFieldDots.geometry = bundle.dotGeo;
        cernFieldLines.geometry = bundle.lineGeo;
        cernDotMaterial.uniforms.uCurveTex.value = bundle.tex;
        cernDotMaterial.uniforms.uAuxTex.value = bundle.auxTex;
      }
      syncCernRings(currentCernMode, enabled);
    },
    getCernVortexTwist: () => currentCernTwist,
    getCernNullDistanceKm: () => CERN_NULL_DIST_KM,
    dispose: () => {
      for (const b of [placeholderGlobalBundle, placeholderCernBundle]) {
        b.dotGeo.dispose();
        b.lineGeo.dispose();
        b.tex.dispose();
        b.auxTex.dispose();
      }
      (Object.values(cachedBundles) as MagneticBundle[]).forEach((b) => {
        b.dotGeo.dispose();
        b.lineGeo.dispose();
        b.tex.dispose();
        b.auxTex.dispose();
      });
      Object.values(cachedCernBundles).forEach((b) => {
        b.dotGeo.dispose();
        b.lineGeo.dispose();
        b.tex.dispose();
        b.auxTex.dispose();
      });
      globalDotMaterial.dispose();
      cernDotMaterial.dispose();
      lineMaterial.dispose();
      ringGeometries.forEach((g) => g.dispose());
      ringMaterials.forEach((m) => m.dispose());
    },
  };
}
