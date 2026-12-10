import * as THREE from 'three';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { IssSnapshot } from '../types/earth';
import {
  astro,
  DISK_RAD,
  M_PER_UNIT,
  morphNormal,
  morphPos,
  normLon,
  RAD_DEG,
  sphDir,
} from './astronomy';

export const ISS_TRAIL_COLORS: ReadonlyArray<{ hex: string; label: string }> = [
  { hex: '#22d3ee', label: 'Cyan' },
  { hex: '#fbbf24', label: 'Gold' },
  { hex: '#34d399', label: 'Emerald' },
  { hex: '#fb7185', label: 'Rose' },
  { hex: '#a78bfa', label: 'Violet' },
  { hex: '#f8fafc', label: 'White' },
];

const ISS_INCLINATION_RAD = 51.64 * RAD_DEG;
const ISS_PERIOD_SEC = 5560.8; // 92.68 min real orbital period
const ISS_ALT_KM = 408;
const ISS_SPEED_KMH = 27580;
export const ISS_HEIGHT_UNITS = (ISS_ALT_KM * 1000) / M_PER_UNIT; // ~20.38 units above surface
const EARTH_ROT_DPS = 360 / 86164.0905;
const NODAL_PREC_DPS = -5.0 / 86400;

const MAX_TRAIL_POINTS = 10000; // ~36+ full orbits covering the entire Disk & Globe
const CHUNK_VERTS = 260;

interface GeoSample {
  lat: number;
  lon: number;
}

interface TrailChunk {
  line: Line2;
  geo: LineGeometry;
  startIdx: number;
  endIdx: number;
}

export interface IssSystem {
  group: THREE.Group;
  getSnapshot: (simTimeMs: number) => IssSnapshot;
  setActive: (active: boolean) => void;
  setPlaying: (playing: boolean) => void;
  setCockpitView: (on: boolean) => void;
  setSpeedMult: (speedMult: number) => void;
  setTrailEnabled: (enabled: boolean) => void;
  setTrailColor: (hex: string) => void;
  setTrailThickness: (px: number) => void;
  setShowFutureArc: (show: boolean) => void;
  clearTrail: () => void;
  setResolution: (w: number, h: number) => void;
  invalidateMorph: () => void;
  step: (dt: number, simTimeMs: number, gK: number, gY: number) => void;
  getCupolaTransform: (
    gK: number,
    gY: number,
    outPos: THREE.Vector3,
    outFwd: THREE.Vector3,
    outUp: THREE.Vector3
  ) => void;
  dispose: () => void;
}

const _p0 = new THREE.Vector3();
const _p1 = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _up = new THREE.Vector3();
const _rt = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _sunVec = new THREE.Vector3();
const _issDir = new THREE.Vector3();

function evalIssAtMissionSec(missionSec: number): { lat: number; lon: number } {
  const u0 = 0.72; // Start ascending over Mediterranean / Europe
  const raan0Deg = -22;
  const u = (missionSec / ISS_PERIOD_SEC) * Math.PI * 2 + u0;
  const sinU = Math.sin(u);
  const cosU = Math.cos(u);
  const sinLat = Math.sin(ISS_INCLINATION_RAD) * sinU;
  const lat = Math.asin(THREE.MathUtils.clamp(sinLat, -1, 1)) / RAD_DEG;
  const lonInertialDeg = Math.atan2(Math.cos(ISS_INCLINATION_RAD) * sinU, cosU) / RAD_DEG;
  const lon = normLon(lonInertialDeg + raan0Deg + (-EARTH_ROT_DPS + NODAL_PREC_DPS) * missionSec);
  return { lat, lon };
}

function createIssModel(): THREE.Group {
  const root = new THREE.Group();

  const trussMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    metalness: 0.78,
    roughness: 0.28,
  });
  const moduleMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    metalness: 0.55,
    roughness: 0.34,
  });
  const solarMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0x92400e,
    emissiveIntensity: 0.25,
    metalness: 0.75,
    roughness: 0.22,
  });
  const radiatorMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.14,
    metalness: 0.2,
    roughness: 0.45,
  });
  const cupolaMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.55,
    metalness: 0.85,
    roughness: 0.15,
  });

  // 1. Integrated Truss Backbone (along X = port/starboard)
  const truss = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.48, 0.52), trussMat);
  root.add(truss);

  // 2. Pressurized Habitat & Lab Spine (along Z = forward/aft)
  const coreGeo = new THREE.CylinderGeometry(0.45, 0.45, 5.4, 12);
  coreGeo.rotateX(Math.PI / 2);
  const core = new THREE.Mesh(coreGeo, moduleMat);
  root.add(core);

  // 3 & 4. Columbus & Kibo Lateral Research Modules
  const latGeo = new THREE.CylinderGeometry(0.35, 0.35, 3.2, 10);
  latGeo.rotateZ(Math.PI / 2);
  const lateralLabs = new THREE.Mesh(latGeo, moduleMat);
  lateralLabs.position.set(0, 0.05, 1.35);
  root.add(lateralLabs);

  // 5. Nadir Cupola Observation Dome
  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.36, 0.42, 12), cupolaMat);
  cupola.position.set(0, -0.5, 0.45);
  root.add(cupola);

  // 6..9. 4 Pairs of Double-Sided Golden Solar Array Wings
  const wingX = [-4.9, -3.55, 3.55, 4.9];
  const wingGeo = new THREE.BoxGeometry(1.12, 0.07, 4.6);
  for (const x of wingX) {
    const fwdWing = new THREE.Mesh(wingGeo, solarMat);
    fwdWing.position.set(x, 0.12, 2.75);
    root.add(fwdWing);

    const aftWing = new THREE.Mesh(wingGeo, solarMat);
    aftWing.position.set(x, 0.12, -2.75);
    root.add(aftWing);
  }

  // 10 & 11. Twin Central Thermal Radiator Fins
  const radGeo = new THREE.BoxGeometry(0.55, 0.06, 2.4);
  for (const x of [-1.45, 1.45]) {
    const rad = new THREE.Mesh(radGeo, radiatorMat);
    rad.position.set(x, 0.25, -1.6);
    root.add(rad);
  }

  // Scale so the ISS is clearly recognizable from orbit views
  root.scale.setScalar(1.35);
  return root;
}

export function createIssSystem(): IssSystem {
  const group = new THREE.Group();
  group.visible = false;

  let active = false;
  let playing = true;
  let cockpitView = false;
  let speedMult = 180; // 180x default so orbital progression is smoothly visible immediately; slider ranges 1x..3600x
  let trailEnabled = true;
  let trailColor = ISS_TRAIL_COLORS[0].hex;
  let trailThickness = 2.6;
  let showFutureArc = true;

  let missionSec = 0;
  let curPos = evalIssAtMissionSec(0);
  let curHeadingDeg = 52;

  let resW = typeof window !== 'undefined' ? window.innerWidth : 1280;
  let resH = typeof window !== 'undefined' ? window.innerHeight : 720;

  const model = createIssModel();
  group.add(model);

  // Subtle nadir radar beacon ring around ISS
  const beaconMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(trailColor),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const beaconGeo = new THREE.RingGeometry(4.2, 5.4, 28);
  beaconGeo.rotateX(Math.PI / 2);
  const beacon = new THREE.Mesh(beaconGeo, beaconMat);
  model.add(beacon);

  // Rolling ground-track trail history
  let trailSamples: GeoSample[] = [{ lat: curPos.lat, lon: curPos.lon }];
  let lastLoggedSec = 0;
  let chunks: TrailChunk[] = [];
  let morphDirty = true;
  let lastGK = -1;
  let lastGY = -1;

  const trailMat = new LineMaterial({
    color: new THREE.Color(trailColor).getHex(),
    linewidth: trailThickness,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  trailMat.resolution.set(resW, resH);

  // Predicted next-orbit path (dashed forward arc)
  const futureGeo = new LineGeometry();
  futureGeo.setPositions(new Float32Array(180 * 3));
  const futureMat = new LineMaterial({
    color: 0xfbbf24,
    linewidth: 1.7,
    dashed: true,
    dashScale: 1,
    dashSize: 10,
    gapSize: 7,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  futureMat.resolution.set(resW, resH);
  const futureLine = new Line2(futureGeo, futureMat);
  futureLine.frustumCulled = false;
  group.add(futureLine);

  const disposeChunks = () => {
    for (const ch of chunks) {
      group.remove(ch.line);
      ch.geo.dispose();
    }
    chunks = [];
  };

  const buildChunkPositions = (
    startIdx: number,
    endIdx: number,
    gK: number,
    gY: number
  ): Float32Array => {
    const count = endIdx - startIdx;
    const arr = new Float32Array(Math.max(2, count) * 3);
    for (let i = 0; i < count; i++) {
      const sample = trailSamples[startIdx + i];
      const sDisk = ((90 - sample.lat) / 180) * DISK_RAD;
      morphPos(sDisk, sample.lon, ISS_HEIGHT_UNITS, gK, gY, _p0);
      arr[i * 3] = _p0.x;
      arr[i * 3 + 1] = _p0.y;
      arr[i * 3 + 2] = _p0.z;
    }
    if (count === 1) {
      arr[3] = arr[0];
      arr[4] = arr[1];
      arr[5] = arr[2];
    }
    return arr;
  };

  const rebuildAllChunks = (gK: number, gY: number) => {
    disposeChunks();
    if (trailSamples.length < 2) return;
    let start = 0;
    while (start < trailSamples.length - 1) {
      const end = Math.min(trailSamples.length, start + CHUNK_VERTS);
      const geo = new LineGeometry();
      geo.setPositions(buildChunkPositions(start, end, gK, gY));
      const line = new Line2(geo, trailMat);
      line.frustumCulled = false;
      line.visible = trailEnabled;
      group.add(line);
      chunks.push({ line, geo, startIdx: start, endIdx: end });
      if (end >= trailSamples.length) break;
      start = end - 1; // 1-vertex overlap keeps chunks seamless
    }
  };

  const syncTailChunk = (gK: number, gY: number) => {
    if (trailSamples.length < 2) return;
    const last = chunks[chunks.length - 1];
    if (!last) {
      rebuildAllChunks(gK, gY);
      return;
    }
    if (trailSamples.length - last.startIdx <= CHUNK_VERTS) {
      last.endIdx = trailSamples.length;
      last.geo.setPositions(buildChunkPositions(last.startIdx, last.endIdx, gK, gY));
    } else {
      const nextStart = last.endIdx - 1;
      const geo = new LineGeometry();
      geo.setPositions(buildChunkPositions(nextStart, trailSamples.length, gK, gY));
      const line = new Line2(geo, trailMat);
      line.frustumCulled = false;
      line.visible = trailEnabled;
      group.add(line);
      chunks.push({ line, geo, startIdx: nextStart, endIdx: trailSamples.length });
    }
  };

  const updateFutureArc = (gK: number, gY: number) => {
    if (!showFutureArc) {
      futureLine.visible = false;
      return;
    }
    futureLine.visible = true;
    const N = 160;
    const arr = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const tSec = missionSec + (i / (N - 1)) * ISS_PERIOD_SEC;
      const pos = evalIssAtMissionSec(tSec);
      const sDisk = ((90 - pos.lat) / 180) * DISK_RAD;
      morphPos(sDisk, pos.lon, ISS_HEIGHT_UNITS, gK, gY, _p0);
      arr[i * 3] = _p0.x;
      arr[i * 3 + 1] = _p0.y;
      arr[i * 3 + 2] = _p0.z;
    }
    futureGeo.setPositions(arr);
    futureLine.computeLineDistances();
  };

  const computeIssBasis = (
    gK: number,
    gY: number,
    outPos: THREE.Vector3,
    outFwd: THREE.Vector3,
    outUp: THREE.Vector3
  ) => {
    const pNow = evalIssAtMissionSec(missionSec);
    const pAhead = evalIssAtMissionSec(missionSec + 8);
    const s0 = ((90 - pNow.lat) / 180) * DISK_RAD;
    const s1 = ((90 - pAhead.lat) / 180) * DISK_RAD;
    morphPos(s0, pNow.lon, ISS_HEIGHT_UNITS, gK, gY, outPos);
    morphPos(s1, pAhead.lon, ISS_HEIGHT_UNITS, gK, gY, _p1);
    morphNormal(s0, pNow.lon, gK, outUp);
    outFwd.copy(_p1).sub(outPos);
    if (outFwd.lengthSq() < 1e-8) {
      outFwd.set(1, 0, 0);
    } else {
      outFwd.normalize();
    }
    // Orthonormalize forward against surface normal
    _rt.crossVectors(outFwd, outUp).normalize();
    outFwd.crossVectors(outUp, _rt).normalize();
  };

  return {
    group,
    getSnapshot: (simTimeMs) => {
      const a = astro(simTimeMs);
      sphDir(a.sLat, a.sLon, _sunVec);
      sphDir(curPos.lat, curPos.lon, _issDir);
      // ISS at 408 km stays sunlit slightly beyond terminator (~ -19.5° solar depression)
      const isDaylit = _sunVec.dot(_issDir) > -0.34;
      return {
        active,
        playing,
        cockpitView,
        speedMult,
        trailEnabled,
        trailColor,
        trailThickness,
        showFutureArc,
        curLat: curPos.lat,
        curLon: curPos.lon,
        altKm: ISS_ALT_KM,
        speedKmh: ISS_SPEED_KMH,
        headingDeg: curHeadingDeg,
        orbitCount: Math.floor(missionSec / ISS_PERIOD_SEC) + 1,
        trailPoints: trailSamples.length,
        isDaylit,
      };
    },
    setActive: (on) => {
      active = on;
      group.visible = on;
      if (on) morphDirty = true;
    },
    setPlaying: (p) => {
      playing = p;
    },
    setCockpitView: (on) => {
      cockpitView = on;
      if (on && !active) {
        active = true;
        group.visible = true;
        morphDirty = true;
      }
    },
    setSpeedMult: (sp) => {
      speedMult = THREE.MathUtils.clamp(sp, 1, 3600);
    },
    setTrailEnabled: (en) => {
      trailEnabled = en;
      for (const ch of chunks) ch.line.visible = en;
    },
    setTrailColor: (hex) => {
      trailColor = hex;
      trailMat.color.set(hex);
      beaconMat.color.set(hex);
    },
    setTrailThickness: (px) => {
      trailThickness = THREE.MathUtils.clamp(px, 1, 7);
      trailMat.linewidth = trailThickness;
      futureMat.linewidth = Math.max(1.4, trailThickness * 0.65);
    },
    setShowFutureArc: (show) => {
      showFutureArc = show;
      futureLine.visible = show;
    },
    clearTrail: () => {
      trailSamples = [{ lat: curPos.lat, lon: curPos.lon }];
      lastLoggedSec = missionSec;
      disposeChunks();
    },
    setResolution: (w, h) => {
      resW = Math.max(1, w);
      resH = Math.max(1, h);
      trailMat.resolution.set(resW, resH);
      futureMat.resolution.set(resW, resH);
    },
    invalidateMorph: () => {
      morphDirty = true;
    },
    step: (dt, _simTimeMs, gK, gY) => {
      if (!active) return;

      if (playing) {
        const deltaSec = dt * speedMult;
        const nextSec = missionSec + deltaSec;
        // Sample intermediate trail points if high speed skips across > 22s per frame
        const stepSampleSec = 20;
        while (lastLoggedSec + stepSampleSec <= nextSec) {
          lastLoggedSec += stepSampleSec;
          const gp = evalIssAtMissionSec(lastLoggedSec);
          trailSamples.push(gp);
        }
        missionSec = nextSec;
        curPos = evalIssAtMissionSec(missionSec);

        // Trim oldest samples when exceeding buffer cap
        if (trailSamples.length > MAX_TRAIL_POINTS) {
          trailSamples = trailSamples.slice(trailSamples.length - MAX_TRAIL_POINTS);
          morphDirty = true;
        } else {
          syncTailChunk(gK, gY);
        }
      }

      if (morphDirty || Math.abs(gK - lastGK) > 1e-6 || Math.abs(gY - lastGY) > 1e-6) {
        lastGK = gK;
        lastGY = gY;
        morphDirty = false;
        rebuildAllChunks(gK, gY);
      }

      // Compute heading & model transform
      const pNext = evalIssAtMissionSec(missionSec + 6);
      const dLat = pNext.lat - curPos.lat;
      const dLon = (((pNext.lon - curPos.lon + 540) % 360) - 180) * Math.cos(curPos.lat * RAD_DEG);
      curHeadingDeg = (((Math.atan2(dLon, dLat) / RAD_DEG) % 360) + 360) % 360;

      computeIssBasis(gK, gY, _p0, _fwd, _up);
      _rt.crossVectors(_fwd, _up).normalize();
      _mat4.makeBasis(_rt, _up, _fwd);
      model.position.copy(_p0);
      model.quaternion.setFromRotationMatrix(_mat4);
      model.visible = !cockpitView;

      updateFutureArc(gK, gY);
    },
    getCupolaTransform: (gK, gY, outPos, outFwd, outUp) => {
      computeIssBasis(gK, gY, outPos, outFwd, outUp);
    },
    dispose: () => {
      disposeChunks();
      trailMat.dispose();
      futureGeo.dispose();
      futureMat.dispose();
      beaconGeo.dispose();
      beaconMat.dispose();
      model.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj !== beacon) {
          obj.geometry.dispose();
          (obj.material as THREE.Material).dispose();
        }
      });
    },
  };
}
