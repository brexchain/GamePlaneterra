import * as THREE from 'three';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { SUBSEA_CABLES } from '../data/subseaCables';
import { SubseaCableRoute, SubseaCableSnapshot } from '../types/earth';
import { morphPos, RAD_DEG, sphDir } from './astronomy';

interface CableSample {
  lat: number;
  lon: number;
  sDisk: number;
}

interface BuiltCable {
  route: SubseaCableRoute;
  samples: CableSample[];
  localPts: Float32Array;
  line: Line2;
  mat: LineMaterial;
  geo: LineGeometry;
}

interface PulseRunner {
  cableIdx: number;
  phase: number;
  speed: number;
}

export interface SubseaCableSystem {
  group: THREE.Group;
  getSnapshot: () => SubseaCableSnapshot;
  setOptions: (opts: Partial<Omit<SubseaCableSnapshot, 'activeCount'>>) => void;
  setVisible: (visible: boolean) => void;
  setResolution: (w: number, h: number) => void;
  invalidateArcs: () => void;
  pickCableAtRay: (
    rayWorld: THREE.Ray,
    diskMatrixWorld: THREE.Matrix4,
    maxDistUnits: number
  ) => SubseaCableRoute | null;
  step: (
    dt: number,
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    gK: number,
    gY: number,
    gm: number,
    underside: boolean
  ) => void;
  dispose: () => void;
}

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _vr = new THREE.Vector3();
const _vp = new THREE.Vector3();
const _posA = new THREE.Vector3();
const _posB = new THREE.Vector3();
const _invMat = new THREE.Matrix4();
const _rayLocal = new THREE.Ray();
const _segA = new THREE.Vector3();
const _segB = new THREE.Vector3();
const _cRay = new THREE.Vector3();
const _cSeg = new THREE.Vector3();

function slerpLonLat(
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
    _vr.copy(_v1).lerp(_v2, t).normalize();
  } else {
    const w1 = Math.sin((1 - t) * omega) / sinO;
    const w2 = Math.sin(t * omega) / sinO;
    _vr.copy(_v1).multiplyScalar(w1).addScaledVector(_v2, w2).normalize();
  }
  const lat = Math.asin(THREE.MathUtils.clamp(_vr.y, -1, 1)) / RAD_DEG;
  const lon = Math.atan2(_vr.x, _vr.z) / RAD_DEG;
  return [lon, lat];
}

function makeLandingDotTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 64, 64);
    ctx.beginPath();
    ctx.arc(32, 32, 16, 0, Math.PI * 2);
    ctx.fillStyle = '#05070a';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeSubtlePulseTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 28);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, 'rgba(226, 232, 240, 0.85)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSubseaCableSystem(): SubseaCableSystem {
  const group = new THREE.Group();
  group.visible = false;

  const state: Omit<SubseaCableSnapshot, 'activeCount'> = {
    enabled: false,
    showPulses: false,
    showStations: true,
    showTransatlantic: true,
    showTranspacific: true,
    showEurasiaAfrica: true,
    showAmericasPolar: true,
    seabedMode: true,
    selectedCableId: null,
  };

  let resW = typeof window !== 'undefined' ? window.innerWidth : 1280;
  let resH = typeof window !== 'undefined' ? window.innerHeight : 720;

  const builtCables: BuiltCable[] = [];
  const stationGeoPoints: Array<{ lat: number; lon: number; sDisk: number }> = [];
  const stationKeys = new Set<string>();

  for (const route of SUBSEA_CABLES) {
    const samples: CableSample[] = [];
    for (let i = 0; i < route.waypoints.length - 1; i++) {
      const [lonA, latA] = route.waypoints[i];
      const [lonB, latB] = route.waypoints[i + 1];
      const dAng = Math.hypot(
        latB - latA,
        (((lonB - lonA + 540) % 360) - 180) * Math.cos(((latA + latB) * 0.5) * RAD_DEG)
      );
      // High-resolution sampling (~0.45 deg) so black cable lines follow ridges & trenches cleanly
      const steps = Math.max(24, Math.min(120, Math.ceil(dAng / 0.45)));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const [lon, lat] = slerpLonLat(lonA, latA, lonB, latB, t);
        samples.push({ lat, lon, sDisk: ((90 - lat) / 180) * 1000 });
      }
    }
    const [lastLon, lastLat] = route.waypoints[route.waypoints.length - 1];
    samples.push({ lat: lastLat, lon: lastLon, sDisk: ((90 - lastLat) / 180) * 1000 });

    // Record terminal landing hubs
    const first = route.waypoints[0];
    const last = route.waypoints[route.waypoints.length - 1];
    for (const [lon, lat] of [first, last]) {
      const k = `${lon.toFixed(1)},${lat.toFixed(1)}`;
      if (!stationKeys.has(k)) {
        stationKeys.add(k);
        stationGeoPoints.push({ lat, lon, sDisk: ((90 - lat) / 180) * 1000 });
      }
    }

    const geo = new LineGeometry();
    const initPos = new Float32Array(samples.length * 3);
    geo.setPositions(initPos);

    const mat = new LineMaterial({
      color: 0x000000,
      linewidth: 2.0,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    });
    mat.resolution.set(resW, resH);

    const line = new Line2(geo, mat);
    line.frustumCulled = false;
    line.renderOrder = 3;
    group.add(line);

    builtCables.push({ route, samples, localPts: new Float32Array(samples.length * 3), line, mat, geo });
  }

  // Optional subtle data pulses along fiber trunks (off by default for clean black lines)
  const PULSES_PER_CABLE = 5;
  const pulses: PulseRunner[] = [];
  for (let c = 0; c < builtCables.length; c++) {
    for (let k = 0; k < PULSES_PER_CABLE; k++) {
      pulses.push({
        cableIdx: c,
        phase: k / PULSES_PER_CABLE + ((c * 0.13) % 1),
        speed: 0.045 + (c % 5) * 0.008,
      });
    }
  }

  const pulsePosArr = new Float32Array(pulses.length * 3);
  const pulseGeo = new THREE.BufferGeometry();
  const pulsePosAttr = new THREE.BufferAttribute(pulsePosArr, 3);
  pulseGeo.setAttribute('position', pulsePosAttr);

  const pulseTex = makeSubtlePulseTexture();
  const pulseMat = new THREE.PointsMaterial({
    size: 7.5,
    color: 0xf8fafc,
    map: pulseTex,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const pulsePoints = new THREE.Points(pulseGeo, pulseMat);
  pulsePoints.frustumCulled = false;
  pulsePoints.renderOrder = 4;
  group.add(pulsePoints);

  // Minimal black coastal landing station dots
  const stPosArr = new Float32Array(stationGeoPoints.length * 3);
  const stationGeo = new THREE.BufferGeometry();
  const stationPosAttr = new THREE.BufferAttribute(stPosArr, 3);
  stationGeo.setAttribute('position', stationPosAttr);
  const stationTex = makeLandingDotTexture();
  const stationMat = new THREE.PointsMaterial({
    size: 7.5,
    color: 0xffffff,
    map: stationTex,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const stationPoints = new THREE.Points(stationGeo, stationMat);
  stationPoints.frustumCulled = false;
  stationPoints.renderOrder = 4;
  group.add(stationPoints);

  let dirty = true;
  let lastGK = -1;
  let lastHS = -1;
  let lastUnder = false;
  let lastSeabed = state.seabedMode;

  const isRegionVisible = (r: SubseaCableRoute['region']): boolean => {
    if (r === 'transatlantic') return state.showTransatlantic;
    if (r === 'transpacific') return state.showTranspacific;
    if (r === 'eurasia-africa') return state.showEurasiaAfrica;
    return state.showAmericasPolar;
  };

  const countActiveCables = (): number => {
    let n = 0;
    for (const c of builtCables) {
      if (isRegionVisible(c.route.region)) n++;
    }
    return n;
  };

  // Sample exact sea-depths relief height so cables drape cleanly along the bottom side of the disk
  // (or seabed floor when viewed from top/globe) without clipping into trench walls or ridge peaks
  const sampleCableElevation = (
    lon: number,
    lat: number,
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    underside: boolean
  ): number => {
    const h0 = sampleGroundM(lon, lat);
    const d = 0.28;
    const h1 = sampleGroundM(lon + d, lat);
    const h2 = sampleGroundM(lon - d, lat);
    const h3 = sampleGroundM(lon, Math.min(89.5, lat + d));
    const h4 = sampleGroundM(lon, Math.max(-89.5, lat - d));

    if (underside) {
      // Bottom side of the disk: lower h values protrude toward the underside camera (-Y local)
      const outerH = Math.min(h0, h1, h2, h3, h4);
      return outerH * uHS - 0.85;
    }
    if (state.seabedMode) {
      const outerH = Math.max(h0, h1, h2, h3, h4);
      return outerH * uHS + 0.85;
    }
    return h0 < 0 ? 1.45 : Math.max(h0, h1, h2, h3, h4) * uHS + 0.95;
  };

  return {
    group,
    getSnapshot: () => ({
      ...state,
      activeCount: countActiveCables(),
    }),
    setOptions: (opts) => {
      Object.assign(state, opts);
      dirty = true;
    },
    setVisible: (visible) => {
      state.enabled = visible;
      group.visible = visible;
      if (visible) dirty = true;
    },
    setResolution: (w, h) => {
      resW = Math.max(1, w);
      resH = Math.max(1, h);
      for (const c of builtCables) {
        c.mat.resolution.set(resW, resH);
      }
    },
    invalidateArcs: () => {
      dirty = true;
    },
    pickCableAtRay: (rayWorld, diskMatrixWorld, maxDistUnits) => {
      if (!group.visible) return null;
      _invMat.copy(diskMatrixWorld).invert();
      _rayLocal.copy(rayWorld).applyMatrix4(_invMat);
      const maxSq = maxDistUnits * maxDistUnits;
      let bestCable: SubseaCableRoute | null = null;
      let bestSq = maxSq;

      for (const c of builtCables) {
        if (!c.line.visible) continue;
        const pts = c.localPts;
        const count = c.samples.length;
        for (let i = 0; i < count - 1; i++) {
          const i0 = i * 3;
          const i1 = (i + 1) * 3;
          _segA.set(pts[i0], pts[i0 + 1], pts[i0 + 2]);
          _segB.set(pts[i1], pts[i1 + 1], pts[i1 + 2]);
          const distSq = _rayLocal.distanceSqToSegment(_segA, _segB, _cRay, _cSeg);
          if (distSq < bestSq) {
            bestSq = distSq;
            bestCable = c.route;
          }
        }
      }
      return bestCable;
    },
    step: (dt, sampleGroundM, uHS, gK, gY, _gm, underside) => {
      if (!group.visible) return;

      if (
        dirty ||
        Math.abs(gK - lastGK) > 1e-6 ||
        Math.abs(uHS - lastHS) > 1e-6 ||
        underside !== lastUnder ||
        state.seabedMode !== lastSeabed
      ) {
        dirty = false;
        lastGK = gK;
        lastHS = uHS;
        lastUnder = underside;
        lastSeabed = state.seabedMode;

        const hasSel = state.selectedCableId !== null;
        for (const c of builtCables) {
          const regionOn = isRegionVisible(c.route.region);
          c.line.visible = regionOn;
          const isSel = c.route.id === state.selectedCableId;
          c.mat.color.setHex(0x000000);
          c.mat.linewidth = isSel ? 3.5 : 1.95;
          c.mat.opacity = !hasSel || isSel ? 0.95 : 0.34;

          const flat = c.localPts;
          for (let i = 0; i < c.samples.length; i++) {
            const s = c.samples[i];
            const hh = sampleCableElevation(s.lon, s.lat, sampleGroundM, uHS, underside);
            morphPos(s.sDisk, s.lon, hh, gK, gY, _vp);
            flat[i * 3] = _vp.x;
            flat[i * 3 + 1] = _vp.y;
            flat[i * 3 + 2] = _vp.z;
          }
          c.geo.setPositions(flat);
        }

        // Update Landing Station coordinates
        for (let i = 0; i < stationGeoPoints.length; i++) {
          const st = stationGeoPoints[i];
          const hh = sampleCableElevation(st.lon, st.lat, sampleGroundM, uHS, underside) + (underside ? -0.35 : 0.35);
          morphPos(st.sDisk, st.lon, hh, gK, gY, _vp);
          stPosArr[i * 3] = _vp.x;
          stPosArr[i * 3 + 1] = _vp.y;
          stPosArr[i * 3 + 2] = _vp.z;
        }
        stationPosAttr.needsUpdate = true;
      }

      stationPoints.visible = state.showStations;
      pulsePoints.visible = state.showPulses;

      if (state.showPulses) {
        for (let i = 0; i < pulses.length; i++) {
          const pr = pulses[i];
          const cable = builtCables[pr.cableIdx];
          if (!cable.line.visible) {
            pulsePosArr[i * 3] = 0;
            pulsePosArr[i * 3 + 1] = -99999;
            pulsePosArr[i * 3 + 2] = 0;
            continue;
          }
          pr.phase = (pr.phase + dt * pr.speed) % 1;
          const n = cable.samples.length;
          const fIdx = pr.phase * (n - 1);
          const idx0 = Math.min(n - 2, Math.floor(fIdx));
          const frac = fIdx - idx0;
          const s0 = cable.samples[idx0];
          const s1 = cable.samples[idx0 + 1];
          const h0 = sampleCableElevation(s0.lon, s0.lat, sampleGroundM, uHS, underside);
          const h1 = sampleCableElevation(s1.lon, s1.lat, sampleGroundM, uHS, underside);
          morphPos(s0.sDisk, s0.lon, h0, gK, gY, _posA);
          morphPos(s1.sDisk, s1.lon, h1, gK, gY, _posB);
          _vp.copy(_posA).lerp(_posB, frac);
          pulsePosArr[i * 3] = _vp.x;
          pulsePosArr[i * 3 + 1] = _vp.y;
          pulsePosArr[i * 3 + 2] = _vp.z;
        }
        pulsePosAttr.needsUpdate = true;
      }
    },
    dispose: () => {
      for (const c of builtCables) {
        c.geo.dispose();
        c.mat.dispose();
      }
      pulseGeo.dispose();
      pulseMat.dispose();
      pulseTex.dispose();
      stationGeo.dispose();
      stationMat.dispose();
      stationTex.dispose();
    },
  };
}
