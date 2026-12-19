import * as THREE from 'three';
import {
  buildRaceTrackSpec,
  computeEclipsePhaseInfo,
  computeVisibleContinents,
  describeGeoRegion,
  getRaceTrackMeta,
  loadRaceRecords,
  makeRecordKey,
  RaceTrackSpec,
  saveRaceRecord,
} from '../data/raceTracks';
import {
  RaceCameraMode,
  RaceDifficulty,
  RaceOpponentSnap,
  RacePhase,
  RaceSnapshot,
  RaceTrackId,
} from '../types/earth';
import {
  astro,
  DISK_RAD,
  formatSimUtc,
  haversineKm,
  lonLatToPlaneXY,
  morphNormal,
  morphPos,
  planeXYToLonLat,
  RAD_DEG,
  sphDir,
  utcYearStartMs,
} from './astronomy';
import { ISS_HEIGHT_UNITS } from './issOrbit';

interface SamplePoint {
  lon: number;
  lat: number;
  sDisk: number;
  progress: number;
  cumKm: number;
  seabedBlend: number;
}

interface RacerInternal {
  id: string;
  name: string;
  color: string;
  isPlayer: boolean;
  progress: number; // 0..1
  speedProgPerSec: number;
  laneOffset: number; // -1.2 .. +1.2 (normalized to road half-width)
  targetLaneOffset: number;
  basePaceMult: number;
  weaveFreq: number;
  weavePhase: number;
  mesh: THREE.Group;
  finishTimeSec: number | null;
}

interface GateVisual {
  group: THREE.Group;
  ringMat: THREE.MeshStandardMaterial;
  passed: boolean;
  progress: number;
}

export interface RaceStepResult {
  countdownChanged: boolean;
  checkpointJustPassed: boolean;
  justFinished: boolean;
}

export const MIN_RACE_ZOOM = 16;
export const DEFAULT_RACE_ZOOM = 54;
export const MAX_RACE_ZOOM = 1100;

export interface RaceSystem {
  group: THREE.Group;
  isActive: () => boolean;
  isPaused: () => boolean;
  isBoosting: () => boolean;
  getTrackId: () => RaceTrackId;
  getZoomDist: () => number;
  getPlayerLatLon: () => { lat: number; lon: number };
  getCelestialSyncTimeMs: () => { kind: 'analemma' | 'eclipse'; simTimeMs: number } | null;
  needsFlatOceans: () => boolean;
  needsReliefOceans: () => boolean;
  needsSeabedWaterFade: () => boolean;
  needsUndersideFlip: () => boolean;
  getSnapshot: () => RaceSnapshot;
  startRace: (trackId?: RaceTrackId, subRouteId?: string) => void;
  swapOrbitFast: (trackId: RaceTrackId, subRouteId?: string) => void;
  stopRace: () => void;
  restartRace: () => void;
  setSubRoute: (subRouteId: string) => void;
  setCameraMode: (mode: RaceCameraMode) => void;
  setZoomDist: (dist: number) => void;
  adjustZoom: (factor: number) => void;
  setDifficulty: (diff: RaceDifficulty) => void;
  setSteerAssist: (on: boolean) => void;
  setMuted: (muted: boolean) => void;
  setPaused: (paused: boolean) => void;
  setControlsInput: (steer: number, throttle: number, boost: boolean) => void;
  addLookOffset: (dYaw: number, dPitch: number) => void;
  resetLookOffset: () => void;
  snapCameraFromWorld: (
    camPosWorld: THREE.Vector3,
    lookPosWorld: THREE.Vector3,
    diskMatrixWorld: THREE.Matrix4
  ) => void;
  invalidateGeometry: () => void;
  step: (
    dt: number,
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    gK: number,
    gY: number,
    flatOceans: boolean,
    globeMode: boolean
  ) => RaceStepResult;
  getCameraTransform: (
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    gK: number,
    gY: number,
    flatOceans: boolean,
    outPos: THREE.Vector3,
    outLookAt: THREE.Vector3,
    outUp: THREE.Vector3,
    dt?: number,
    moonLocalPos?: THREE.Vector3
  ) => boolean;
  dispose: () => void;
}

// Pre-allocated math scratch objects to avoid per-frame GC allocations
const _pA = new THREE.Vector3();
const _pB = new THREE.Vector3();
const _pC = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _horizFwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _basisX = new THREE.Vector3();
const _lookFwd = new THREE.Vector3();
const _up = new THREE.Vector3();
const _basis = new THREE.Matrix4();
const _invDiskMat = new THREE.Matrix4();
const _sV1 = new THREE.Vector3();
const _sV2 = new THREE.Vector3();
const _sRes = new THREE.Vector3();
const _sPerp = new THREE.Vector3();

function wrapLon(lon: number): number {
  let x = lon;
  while (x > 180) x -= 360;
  while (x < -180) x += 360;
  return x;
}

function slerpGeo(
  lat1Deg: number,
  lon1Deg: number,
  lat2Deg: number,
  lon2Deg: number,
  t: number
): [number, number] {
  sphDir(lat1Deg, lon1Deg, _sV1);
  sphDir(lat2Deg, lon2Deg, _sV2);
  const dot = THREE.MathUtils.clamp(_sV1.dot(_sV2), -1, 1);
  const omega = Math.acos(dot);
  const sinO = Math.sin(omega);
  if (omega < 1e-4 || sinO < 1e-4) {
    _sRes.copy(_sV1).lerp(_sV2, t);
    if (_sRes.lengthSq() < 1e-8) {
      _sPerp.set(0, 1, 0).cross(_sV1).normalize();
      if (_sPerp.lengthSq() < 0.01) _sPerp.set(1, 0, 0).cross(_sV1).normalize();
      const ang = t * Math.PI;
      _sRes
        .copy(_sV1)
        .multiplyScalar(Math.cos(ang))
        .addScaledVector(_sPerp, Math.sin(ang))
        .normalize();
    } else {
      _sRes.normalize();
    }
  } else {
    const w1 = Math.sin((1 - t) * omega) / sinO;
    const w2 = Math.sin(t * omega) / sinO;
    _sRes
      .copy(_sV1)
      .multiplyScalar(w1)
      .addScaledVector(_sV2, w2)
      .normalize();
  }
  const lat = Math.asin(THREE.MathUtils.clamp(_sRes.y, -1, 1)) / RAD_DEG;
  const lon = Math.atan2(_sRes.x, _sRes.z) / RAD_DEG;
  return [lat, lon];
}

function createProceduralRoadTexture(
  kind: 'water' | 'river' | 'cable' | 'antarctica' | 'iss' | 'subsea' | 'bus' | 'sky',
  primaryHex: string,
  accentHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    if (kind === 'river') {
      // Sunlit downstream river current channel with golden-green riverbanks & fast whitewater center chevrons
      const grad = ctx.createLinearGradient(0, 0, 256, 0);
      grad.addColorStop(0, 'rgba(16, 185, 129, 0.25)');
      grad.addColorStop(0.12, 'rgba(14, 116, 144, 0.78)');
      grad.addColorStop(0.5, 'rgba(34, 211, 238, 0.94)');
      grad.addColorStop(0.88, 'rgba(14, 116, 144, 0.78)');
      grad.addColorStop(1, 'rgba(16, 185, 129, 0.25)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 512);

      // Luminous riverbanks
      ctx.fillStyle = accentHex;
      ctx.fillRect(4, 0, 7, 512);
      ctx.fillRect(245, 0, 7, 512);

      // Bright downstream flow chevrons (pointing toward downstream mouth)
      ctx.strokeStyle = 'rgba(240, 249, 255, 0.78)';
      ctx.lineWidth = 4.5;
      for (let y = 24; y < 512; y += 64) {
        ctx.beginPath();
        ctx.moveTo(56, y + 28);
        ctx.lineTo(128, y);
        ctx.lineTo(200, y + 28);
        ctx.stroke();
      }
      // Dashed fast-current centerline streamlines
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.56)';
      ctx.lineWidth = 3;
      for (const sx of [78, 128, 178]) {
        ctx.beginPath();
        ctx.setLineDash([22, 18]);
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, 512);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    } else if (kind === 'water') {
      // Flowing turquoise ocean current ribbon with directional whitecap chevrons
      const grad = ctx.createLinearGradient(0, 0, 256, 0);
      grad.addColorStop(0, 'rgba(14, 116, 144, 0.08)');
      grad.addColorStop(0.18, 'rgba(20, 184, 166, 0.68)');
      grad.addColorStop(0.5, 'rgba(45, 212, 191, 0.88)');
      grad.addColorStop(0.82, 'rgba(20, 184, 166, 0.68)');
      grad.addColorStop(1, 'rgba(14, 116, 144, 0.08)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 512);

      // Streamlines & foam waves
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
      ctx.lineWidth = 4;
      for (let y = 32; y < 512; y += 64) {
        ctx.beginPath();
        ctx.moveTo(48, y + 26);
        ctx.lineTo(128, y);
        ctx.lineTo(208, y + 26);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.42)';
      ctx.lineWidth = 3;
      for (const sx of [38, 86, 170, 218]) {
        ctx.beginPath();
        ctx.setLineDash([28, 22]);
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, 512);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    } else if (kind === 'subsea') {
      // Glowing purple-cyan abyssal sonar trench circuit ribbon
      ctx.fillStyle = 'rgba(17, 12, 42, 0.82)';
      ctx.fillRect(0, 0, 256, 512);
      ctx.fillStyle = primaryHex;
      ctx.fillRect(10, 0, 12, 512);
      ctx.fillRect(234, 0, 12, 512);
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 4;
      for (let y = 28; y < 512; y += 72) {
        ctx.beginPath();
        ctx.moveTo(52, y + 24);
        ctx.lineTo(128, y);
        ctx.lineTo(204, y + 24);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(167, 139, 250, 0.72)';
      for (let y = 12; y < 512; y += 64) {
        ctx.fillRect(122, y, 12, 26);
      }
    } else if (kind === 'cable') {
      // Glowing subsea telecom fiber highway
      ctx.fillStyle = 'rgba(7, 15, 30, 0.88)';
      ctx.fillRect(0, 0, 256, 512);
      ctx.fillStyle = primaryHex;
      ctx.fillRect(14, 0, 10, 512);
      ctx.fillRect(232, 0, 10, 512);
      // Center fiber pulse line
      ctx.fillStyle = accentHex;
      for (let y = 0; y < 512; y += 64) {
        ctx.fillRect(122, y + 8, 12, 34);
      }
      // Subtle transverse packet grid
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.lineWidth = 2;
      for (let y = 0; y < 512; y += 64) {
        ctx.beginPath();
        ctx.moveTo(28, y);
        ctx.lineTo(228, y);
        ctx.stroke();
      }
    } else if (kind === 'iss') {
      ctx.fillStyle = 'rgba(14, 165, 233, 0.22)';
      ctx.fillRect(0, 0, 256, 512);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
      ctx.fillRect(10, 0, 8, 512);
      ctx.fillRect(238, 0, 8, 512);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 4;
      for (let y = 24; y < 512; y += 85) {
        ctx.beginPath();
        ctx.moveTo(64, y + 24);
        ctx.lineTo(128, y);
        ctx.lineTo(192, y + 24);
        ctx.stroke();
      }
    } else if (kind === 'bus') {
      // Sunny coastal & solar-belt sightseeing avenue (coral shoulders, tropical teal lane, golden dashes)
      ctx.fillStyle = 'rgba(22, 24, 38, 0.86)';
      ctx.fillRect(0, 0, 256, 512);
      ctx.fillStyle = primaryHex;
      ctx.fillRect(8, 0, 16, 512);
      ctx.fillRect(232, 0, 16, 512);
      ctx.fillStyle = 'rgba(45, 212, 191, 0.45)';
      ctx.fillRect(26, 0, 10, 512);
      ctx.fillRect(220, 0, 10, 512);
      ctx.fillStyle = accentHex;
      for (let y = 10; y < 512; y += 64) {
        ctx.fillRect(121, y, 14, 34);
      }
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.48)';
      ctx.lineWidth = 3;
      for (let y = 32; y < 512; y += 128) {
        ctx.beginPath();
        ctx.moveTo(64, y + 20);
        ctx.lineTo(128, y);
        ctx.lineTo(192, y + 20);
        ctx.stroke();
      }
    } else if (kind === 'sky') {
      // Celestial Flight Skyway (Analemma amber & Eclipse corona violet-gold)
      ctx.fillStyle = 'rgba(15, 16, 36, 0.45)';
      ctx.fillRect(0, 0, 256, 512);
      ctx.fillStyle = primaryHex;
      ctx.fillRect(8, 0, 14, 512);
      ctx.fillRect(234, 0, 14, 512);
      ctx.fillStyle = accentHex;
      for (let y = 12; y < 512; y += 64) {
        ctx.fillRect(122, y, 12, 32);
      }
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)';
      ctx.lineWidth = 4;
      for (let y = 32; y < 512; y += 96) {
        ctx.beginPath();
        ctx.moveTo(52, y + 24);
        ctx.lineTo(128, y);
        ctx.lineTo(204, y + 24);
        ctx.stroke();
      }
    } else {
      // Antarctica high-visibility golden-amber & cyan alpine relief road
      ctx.fillStyle = 'rgba(15, 23, 42, 0.56)';
      ctx.fillRect(0, 0, 256, 512);
      ctx.fillStyle = primaryHex;
      ctx.fillRect(8, 0, 14, 512);
      ctx.fillRect(234, 0, 14, 512);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.82)';
      for (let y = 12; y < 512; y += 64) {
        ctx.fillRect(122, y, 12, 32);
      }
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.52)';
      ctx.lineWidth = 3;
      for (let y = 32; y < 512; y += 128) {
        ctx.beginPath();
        ctx.moveTo(56, y + 22);
        ctx.lineTo(128, y);
        ctx.lineTo(200, y + 22);
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

// Composite 5-9 part 3D vehicle builders (pointed along +Z, resting near y=0)
function buildVehicleMesh(
  trackId: RaceTrackId,
  colorHex: string,
  isPlayer: boolean
): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: isPlayer ? 0xf8fafc : colorHex,
    emissive: colorHex,
    emissiveIntensity: isPlayer ? 0.35 : 0.22,
    roughness: 0.32,
    metalness: 0.45,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.5,
    metalness: 0.65,
  });
  const glowMat = new THREE.MeshBasicMaterial({
    color: isPlayer ? 0xfbbf24 : colorHex,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    roughness: 0.15,
    metalness: 0.8,
  });

  if (trackId === 'yacht-current') {
    // Sleek Foiling Trimaran Racing Yacht
    const hullGeo = new THREE.ConeGeometry(0.65, 5.2, 6);
    hullGeo.rotateX(Math.PI / 2);
    hullGeo.scale(0.8, 0.55, 1);
    const hull = new THREE.Mesh(hullGeo, bodyMat);
    hull.position.set(0, 0.35, 0.3);
    g.add(hull);

    // Bowsprit forward
    const spritGeo = new THREE.CylinderGeometry(0.06, 0.1, 2.0, 5);
    spritGeo.rotateX(Math.PI / 2);
    const sprit = new THREE.Mesh(spritGeo, trimMat);
    sprit.position.set(0, 0.5, 3.2);
    g.add(sprit);

    // Port & Starboard Outriggers
    const amaGeo = new THREE.ConeGeometry(0.28, 3.4, 5);
    amaGeo.rotateX(Math.PI / 2);
    const leftAma = new THREE.Mesh(amaGeo, bodyMat);
    leftAma.position.set(-1.35, 0.28, -0.1);
    const rightAma = new THREE.Mesh(amaGeo, bodyMat);
    rightAma.position.set(1.35, 0.28, -0.1);
    g.add(leftAma, rightAma);

    // Crossbeams
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 0.22), trimMat);
    beam.position.set(0, 0.4, 0.2);
    g.add(beam);

    // Mast & Main Wing Sail
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.1, 6), trimMat);
    mast.position.set(0, 2.4, 0.2);
    g.add(mast);

    const sailShape = new THREE.Shape();
    sailShape.moveTo(0, 0);
    sailShape.lineTo(0, 3.6);
    sailShape.lineTo(-2.1, 0.2);
    sailShape.closePath();
    const sailGeo = new THREE.ShapeGeometry(sailShape);
    sailGeo.rotateY(-Math.PI / 2);
    const sailMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: colorHex,
      emissiveIntensity: isPlayer ? 0.5 : 0.35,
      side: THREE.DoubleSide,
      roughness: 0.3,
    });
    const sail = new THREE.Mesh(sailGeo, sailMat);
    sail.position.set(0, 0.65, 0.25);
    g.add(sail);
  } else if (trackId === 'river-current') {
    // Sleek River Expedition Hydrofoil / Jet-Boat (V-hull bow, glass explorer cabin, hydrofoil side fins, stern wake glow)
    const hullMat = new THREE.MeshStandardMaterial({
      color: isPlayer ? 0xfef3c7 : colorHex,
      emissive: colorHex,
      emissiveIntensity: isPlayer ? 0.34 : 0.24,
      roughness: 0.28,
      metalness: 0.35,
    });
    const deckHull = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.52, 3.3), hullMat);
    deckHull.position.set(0, 0.42, -0.2);
    g.add(deckHull);

    const bowGeo = new THREE.ConeGeometry(0.86, 1.85, 6);
    bowGeo.rotateX(Math.PI / 2);
    bowGeo.scale(0.92, 0.58, 1);
    const bow = new THREE.Mesh(bowGeo, hullMat);
    bow.position.set(0, 0.42, 2.15);
    g.add(bow);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.66, 1.75), canopyMat);
    cabin.position.set(0, 0.96, 0.12);
    g.add(cabin);

    const roofRack = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.12, 1.25), trimMat);
    roofRack.position.set(0, 1.34, -0.04);
    const bowLight = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.14), glowMat);
    bowLight.position.set(0, 1.38, 0.58);
    g.add(roofRack, bowLight);

    // Side hydrofoil wings + stern jet-nozzles
    const foilWings = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.1, 0.56), trimMat);
    foilWings.position.set(0, 0.22, -0.35);
    g.add(foilWings);

    const wakeMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    for (const wx of [-0.52, 0.52]) {
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.65, 8), trimMat);
      nozzle.rotation.x = Math.PI / 2;
      nozzle.position.set(wx, 0.36, -1.95);
      const wakeJet = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.15, 6), wakeMat);
      wakeJet.rotation.x = -Math.PI / 2;
      wakeJet.position.set(wx, 0.32, -2.65);
      g.add(nozzle, wakeJet);
    }
  } else if (trackId === 'iss-orbit') {
    // Sleek Orbital Spaceplane
    const fuseGeo = new THREE.ConeGeometry(0.65, 4.6, 8);
    fuseGeo.rotateX(Math.PI / 2);
    const fuse = new THREE.Mesh(fuseGeo, bodyMat);
    fuse.position.set(0, 0.6, 0);
    g.add(fuse);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 1.8), trimMat);
    wing.position.set(0, 0.55, -0.6);
    g.add(wing);

    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.35, 1.2), canopyMat);
    cockpit.position.set(0, 0.92, 0.6);
    g.add(cockpit);

    const finL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.7), bodyMat);
    finL.position.set(-1.3, 1.0, -1.3);
    const finR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.7), bodyMat);
    finR.position.set(1.3, 1.0, -1.3);
    g.add(finL, finR);

    const thruster = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), glowMat);
    thruster.position.set(0, 0.6, -2.35);
    g.add(thruster);
  } else if (trackId === 'telecom-cables') {
    // Cyber Fiber Light-Runner Pod
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.55, 3.8), bodyMat);
    chassis.position.set(0, 0.48, 0);
    g.add(chassis);

    const noseGeo = new THREE.ConeGeometry(0.65, 1.5, 6);
    noseGeo.rotateX(Math.PI / 2);
    const nose = new THREE.Mesh(noseGeo, bodyMat);
    nose.position.set(0, 0.48, 2.55);
    g.add(nose);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 1.5), canopyMat);
    canopy.position.set(0, 0.85, 0.35);
    g.add(canopy);

    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 3.4), glowMat);
    railL.position.set(-0.82, 0.42, 0);
    const railR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 3.4), glowMat);
    railR.position.set(0.82, 0.42, 0);
    g.add(railL, railR);

    const jet = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), glowMat);
    jet.position.set(0, 0.5, -2.05);
    g.add(jet);
  } else if (trackId === 'subsea-trenches') {
    // Deep-Sea Research Submarine (Hull, Conning Tower Sail, Dive Planes, Periscope & Twin Searchlights)
    const hullGeo = new THREE.CapsuleGeometry(0.68, 3.2, 6, 12);
    hullGeo.rotateX(Math.PI / 2);
    const hull = new THREE.Mesh(hullGeo, bodyMat);
    hull.position.set(0, 0.72, 0);
    g.add(hull);

    // Conning tower sail + viewport + periscope mast
    const sail = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.82, 1.35), bodyMat);
    sail.position.set(0, 1.48, 0.35);
    g.add(sail);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.45), canopyMat);
    visor.position.set(0, 1.56, 0.88);
    g.add(visor);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.65, 6), trimMat);
    mast.position.set(0, 2.08, 0.25);
    g.add(mast);

    // Forward & aft hydroplane wings
    const divePlanes = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 0.48), trimMat);
    divePlanes.position.set(0, 1.45, 0.45);
    g.add(divePlanes);

    const tailV = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.45, 0.62), trimMat);
    tailV.position.set(0, 0.78, -1.78);
    const tailH = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, 0.62), trimMat);
    tailH.position.set(0, 0.72, -1.78);
    g.add(tailV, tailH);

    // Propeller ring + glowing thrusters
    const propRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 6, 14), glowMat);
    propRing.position.set(0, 0.72, -2.22);
    g.add(propRing);

    // Bow sonar searchlight bar
    const lampBar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.2), glowMat);
    lampBar.position.set(0, 0.62, 2.15);
    g.add(lampBar);
  } else if (trackId === 'tropics-bus' || trackId === 'history-wonders' || trackId === 'pyramid-circuit') {
    // Open-Deck Double-Decker Sightseeing Tourist Bus
    const lowerBodyMat = new THREE.MeshStandardMaterial({
      color: isPlayer ? 0xf43f5e : colorHex,
      emissive: isPlayer ? 0xe11d48 : colorHex,
      emissiveIntensity: 0.28,
      roughness: 0.35,
      metalness: 0.25,
    });
    const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.96, 4.45), lowerBodyMat);
    lowerHull.position.set(0, 0.72, 0);
    g.add(lowerHull);

    // Panoramic lower window band & upper deck floor
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.34, 3.85), canopyMat);
    winBand.position.set(0, 0.94, 0.12);
    g.add(winBand);

    const deckFloor = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.14, 4.42), trimMat);
    deckFloor.position.set(0, 1.24, 0);
    g.add(deckFloor);

    // Upper open-deck safety railing & rear colorful sun awning
    const railSideGeo = new THREE.BoxGeometry(0.08, 0.46, 4.25);
    const railL = new THREE.Mesh(railSideGeo, bodyMat);
    railL.position.set(-0.88, 1.52, -0.02);
    const railR = new THREE.Mesh(railSideGeo, bodyMat);
    railR.position.set(0.88, 1.52, -0.02);
    const frontVisor = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.42, 0.12), canopyMat);
    frontVisor.position.set(0, 1.5, 2.12);
    const backRail = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.46, 0.12), bodyMat);
    backRail.position.set(0, 1.52, -2.14);
    g.add(railL, railR, frontVisor, backRail);

    // Funny striped sun-canopy over rear deck
    const canopyTop = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.08, 1.75), glowMat);
    canopyTop.position.set(0, 2.08, -1.25);
    const postGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.85, 6);
    const postL = new THREE.Mesh(postGeo, trimMat);
    postL.position.set(-0.84, 1.65, -2.02);
    const postR = new THREE.Mesh(postGeo, trimMat);
    postR.position.set(0.84, 1.65, -2.02);
    g.add(canopyTop, postL, postR);

    // Cheerful upper-deck tourist passengers (colorful shirts & hats)
    const passengerColors = [0xfde047, 0x38bdf8, 0x34d399, 0xfb923c];
    const headGeo = new THREE.SphereGeometry(0.16, 7, 7);
    for (let pi = 0; pi < 4; pi++) {
      const zOff = 1.45 - pi * 0.82;
      for (const sideX of [-0.46, 0.46]) {
        const pMat = new THREE.MeshBasicMaterial({
          color: passengerColors[(pi + (sideX > 0 ? 1 : 0)) % passengerColors.length],
        });
        const pax = new THREE.Mesh(headGeo, pMat);
        pax.position.set(sideX, 1.56, zOff);
        g.add(pax);
      }
    }

    // 6 Wheels (front, mid, rear axles)
    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const wz of [1.45, -0.35, -1.55]) {
      const wL = new THREE.Mesh(wheelGeo, trimMat);
      wL.position.set(-0.92, 0.32, wz);
      const wR = new THREE.Mesh(wheelGeo, trimMat);
      wR.position.set(0.92, 0.32, wz);
      g.add(wL, wR);
    }

    // Headlight & destination board
    const lamps = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 0.14), glowMat);
    lamps.position.set(0, 0.56, 2.26);
    g.add(lamps);
  } else if (trackId === 'analemma-africa') {
    // Explorer Twin-Propeller Airplane (Fuselage, Swept Wings, Twin Prop Nacelles, T-Tail & Nav Beacons)
    const fuseGeo = new THREE.CapsuleGeometry(0.48, 3.6, 6, 12);
    fuseGeo.rotateX(Math.PI / 2);
    const fuse = new THREE.Mesh(fuseGeo, bodyMat);
    fuse.position.set(0, 0.72, 0.1);
    g.add(fuse);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 1.35), canopyMat);
    canopy.position.set(0, 1.06, 0.85);
    g.add(canopy);

    const wings = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 1.05), bodyMat);
    wings.position.set(0, 0.76, 0.25);
    g.add(wings);

    // Twin engine pods & spinning discs
    const podGeo = new THREE.CylinderGeometry(0.2, 0.22, 0.95, 8);
    podGeo.rotateX(Math.PI / 2);
    const propGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.05, 10);
    propGeo.rotateX(Math.PI / 2);
    for (const sx of [-1.25, 1.25]) {
      const pod = new THREE.Mesh(podGeo, trimMat);
      pod.position.set(sx, 0.72, 0.75);
      const prop = new THREE.Mesh(propGeo, glowMat);
      prop.position.set(sx, 0.72, 1.26);
      g.add(pod, prop);
    }

    const tailV = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.15, 0.72), bodyMat);
    tailV.position.set(0, 1.35, -1.75);
    const tailH = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.58), trimMat);
    tailH.position.set(0, 1.85, -1.8);
    g.add(tailV, tailH);

    const noseBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), glowMat);
    noseBeacon.position.set(0, 0.72, 2.38);
    g.add(noseBeacon);
  } else if (trackId === 'emergency-flights') {
    // Long-Range Commercial Widebody Jetliner (Fuselage, Swept Airliner Wings, Twin Under-Wing Turbofans, Tall Tailfin)
    const fuseGeo = new THREE.CapsuleGeometry(0.56, 4.3, 8, 14);
    fuseGeo.rotateX(Math.PI / 2);
    const fuse = new THREE.Mesh(fuseGeo, bodyMat);
    fuse.position.set(0, 0.76, 0.15);
    g.add(fuse);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 0.92), canopyMat);
    visor.position.set(0, 1.05, 2.02);
    g.add(visor);

    // Swept Left & Right Airliner Wings
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.12, 1.15), bodyMat);
    wingL.position.set(-1.72, 0.66, 0.15);
    wingL.rotation.y = -0.34;
    const wingR = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.12, 1.15), bodyMat);
    wingR.position.set(1.72, 0.66, 0.15);
    wingR.rotation.y = 0.34;
    g.add(wingL, wingR);

    // Twin High-Bypass Turbofan Engine Pods under wings
    const fanGeo = new THREE.CylinderGeometry(0.28, 0.3, 1.18, 10);
    fanGeo.rotateX(Math.PI / 2);
    const intakeGeo = new THREE.RingGeometry(0.14, 0.27, 10);
    for (const sx of [-1.42, 1.42]) {
      const pod = new THREE.Mesh(fanGeo, trimMat);
      pod.position.set(sx, 0.38, 0.42);
      const intake = new THREE.Mesh(intakeGeo, glowMat);
      intake.position.set(sx, 0.38, 1.02);
      g.add(pod, intake);
    }

    // Tall Swept Vertical Tail Fin & Horizontal Stabilizers
    const tailV = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.48, 1.02), glowMat);
    tailV.position.set(0, 1.56, -1.96);
    tailV.rotation.x = -0.28;
    const tailH = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 0.68), bodyMat);
    tailH.position.set(0, 0.94, -2.14);
    g.add(tailV, tailH);

    // Wingtip Navigation Beacons
    const tipGeo = new THREE.SphereGeometry(0.16, 7, 7);
    const portLight = new THREE.Mesh(tipGeo, new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
    portLight.position.set(-3.1, 0.68, -0.34);
    const stbdLight = new THREE.Mesh(tipGeo, new THREE.MeshBasicMaterial({ color: 0x34d399 }));
    stbdLight.position.set(3.1, 0.68, -0.34);
    g.add(portLight, stbdLight);
  } else if (trackId === 'eclipse-chase') {
    // Supersonic Delta-Wing Eclipse Chaser Jet (Concorde-inspired needle nose, swept delta wing, twin afterburners)
    const fuseGeo = new THREE.ConeGeometry(0.46, 5.4, 8);
    fuseGeo.rotateX(Math.PI / 2);
    const fuse = new THREE.Mesh(fuseGeo, bodyMat);
    fuse.position.set(0, 0.72, 0.4);
    g.add(fuse);

    const deltaShape = new THREE.Shape();
    deltaShape.moveTo(0, 1.4);
    deltaShape.lineTo(2.45, -1.85);
    deltaShape.lineTo(0, -1.75);
    deltaShape.lineTo(-2.45, -1.85);
    deltaShape.closePath();
    const deltaGeo = new THREE.ShapeGeometry(deltaShape);
    deltaGeo.rotateX(-Math.PI / 2);
    const deltaWing = new THREE.Mesh(deltaGeo, trimMat);
    deltaWing.position.set(0, 0.64, 0.0);
    g.add(deltaWing);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 1.25), canopyMat);
    visor.position.set(0, 0.96, 1.1);
    g.add(visor);

    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.15, 0.95), glowMat);
    tailFin.position.set(0, 1.25, -1.7);
    g.add(tailFin);

    for (const ex of [-0.36, 0.36]) {
      const burner = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), glowMat);
      burner.position.set(ex, 0.66, -2.32);
      g.add(burner);
    }
  } else {
    // Antarctic Snowcat / Hover-Rover
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.72, 3.6), bodyMat);
    body.position.set(0, 0.62, 0);
    g.add(body);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.62, 1.75), canopyMat);
    cabin.position.set(0, 1.15, 0.42);
    g.add(cabin);

    // Twin heavy tracks / skis
    const skiGeo = new THREE.BoxGeometry(0.42, 0.32, 3.8);
    const skiL = new THREE.Mesh(skiGeo, trimMat);
    skiL.position.set(-0.98, 0.22, 0.1);
    const skiR = new THREE.Mesh(skiGeo, trimMat);
    skiR.position.set(0.98, 0.22, 0.1);
    g.add(skiL, skiR);

    // Headlight visor & rear thruster bar
    const lampBar = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.18, 0.16), glowMat);
    lampBar.position.set(0, 0.72, 1.85);
    const rearGlow = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 0.18), glowMat);
    rearGlow.position.set(0, 0.65, -1.85);
    g.add(lampBar, rearGlow);

    // Roof beacon
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.28, 8), glowMat);
    beacon.position.set(0, 1.58, -0.2);
    g.add(beacon);
  }

  return g;
}

class RaceAudioSynth {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public tone(freq: number, dur = 0.14, type: OscillatorType = 'triangle', gainPeak = 0.11) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      // Ignore audio failures
    }
  }

  public playCountdown(num: number) {
    if (num > 0) this.tone(440, 0.16, 'sine', 0.1);
    else {
      this.tone(660, 0.12, 'triangle', 0.12);
      setTimeout(() => this.tone(880, 0.25, 'triangle', 0.12), 70);
    }
  }

  public playCheckpoint() {
    this.tone(587.33, 0.11, 'triangle', 0.09);
    setTimeout(() => this.tone(880, 0.16, 'triangle', 0.09), 75);
  }

  public playFinish(isWin: boolean) {
    const notes = isWin ? [523.25, 659.25, 783.99, 1046.5] : [440, 523.25, 659.25];
    notes.forEach((f, idx) => {
      setTimeout(() => this.tone(f, 0.22, 'triangle', 0.1), idx * 90);
    });
  }
}

export function createRaceSystem(): RaceSystem {
  const group = new THREE.Group();
  group.visible = false;

  const audio = new RaceAudioSynth();

  let active = false;
  let phase: RacePhase = 'idle';
  let trackId: RaceTrackId = 'tropics-bus';
  let spec: RaceTrackSpec = buildRaceTrackSpec('tropics-bus');
  let cameraMode: RaceCameraMode = 'high10km';
  let zoomDist = DEFAULT_RACE_ZOOM;
  let difficulty: RaceDifficulty = 'standard';
  let steerAssist = true;
  let paused = false;

  let recordsByTrack: Record<string, number> = loadRaceRecords();

  let countdownTimer = 3.2;
  let countdownNum = 3;
  let elapsedSec = 0;
  let boostPct = 100;
  let boosting = false;
  let finishRank: number | null = null;
  let isNewRecord = false;
  let checkpointsPassed = 0;
  let lastPassedTitle: string | null = null;
  let lastPassedFact: string | null = null;

  let steerInput = 0; // -1..1
  let throttleInput = 0; // -1..1
  let boostInput = false;

  let samples: SamplePoint[] = [];
  let smoothedHeights: number[] = [];
  let roadMesh: THREE.Mesh | null = null;
  let roadGeo: THREE.BufferGeometry | null = null;
  let roadMat: THREE.MeshStandardMaterial | null = null;
  let roadTex: THREE.CanvasTexture | null = null;
  let riverDotsPoints: THREE.Points | null = null;
  let riverDotsGeo: THREE.BufferGeometry | null = null;
  let riverDotsMat: THREE.PointsMaterial | null = null;
  let riverDotsMeta: Array<{ baseProg: number; lane: number; speedMult: number }> = [];
  let riverFlowTime = 0;
  let gates: GateVisual[] = [];
  let racers: RacerInternal[] = [];

  let cachedGK = -1;
  let cachedGY = -1;
  let cachedUHS = -1;
  let cachedFlat = false;
  let geometryDirty = true;

  // Last sampled telemetry
  let playerLat = -64.8;
  let playerLon = -63.0;
  let playerAltM = 0;
  let playerIsSeabedSection = false;
  let playerSeabedRoadAltM: number | undefined = undefined;
  let playerHeadingDeg = 90;
  let playerSpeedKmh = 665;
  let playerAvgSpeedKmh = 0;
  let playerCurrentBoostPct = 0;
  let visibleContinents = computeVisibleContinents(-64.8, -63.0, 0, 1, false);

  // Smooth camera filter & look-around offset state
  let smoothCamInitialized = false;
  let lookYaw = 0;
  let lookPitch = 0;
  const smoothCamPos = new THREE.Vector3();
  const smoothCamLook = new THREE.Vector3();
  const smoothCamUp = new THREE.Vector3(0, 1, 0);

  function disposeVisuals() {
    if (roadMesh) {
      group.remove(roadMesh);
      roadMesh = null;
    }
    if (roadGeo) {
      roadGeo.dispose();
      roadGeo = null;
    }
    if (roadMat) {
      roadMat.dispose();
      roadMat = null;
    }
    if (roadTex) {
      roadTex.dispose();
      roadTex = null;
    }
    if (riverDotsPoints) {
      group.remove(riverDotsPoints);
      riverDotsPoints = null;
    }
    if (riverDotsGeo) {
      riverDotsGeo.dispose();
      riverDotsGeo = null;
    }
    if (riverDotsMat) {
      riverDotsMat.dispose();
      riverDotsMat = null;
    }
    riverDotsMeta = [];
    for (const g of gates) {
      group.remove(g.group);
      g.group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    }
    gates = [];
    for (const r of racers) {
      group.remove(r.mesh);
      r.mesh.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    }
    racers = [];
  }

  function buildTrackSamples(s: RaceTrackSpec) {
    const pts = s.waypoints;
    const rawCum: number[] = [0];
    let totalKm = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      totalKm += Math.max(
        1,
        haversineKm(pts[i][1], pts[i][0], pts[i + 1][1], pts[i + 1][0])
      );
      rawCum.push(totalKm);
    }

    const numSamples = 260;
    const out: SamplePoint[] = [];
    let segIdx = 0;
    for (let i = 0; i <= numSamples; i++) {
      const frac = i / numSamples;
      const targetKm = frac * totalKm;
      while (segIdx < rawCum.length - 2 && rawCum[segIdx + 1] < targetKm) {
        segIdx++;
      }
      const segStart = rawCum[segIdx];
      const segEnd = rawCum[segIdx + 1] ?? segStart + 1;
      const localT =
        segEnd > segStart
          ? THREE.MathUtils.clamp((targetKm - segStart) / (segEnd - segStart), 0, 1)
          : 0;
      const a = pts[segIdx];
      const b = pts[Math.min(pts.length - 1, segIdx + 1)];
      let lat = 0;
      let lon = 0;
      if (s.usePlanarDiskInterp) {
        const [ax, ay] = lonLatToPlaneXY(a[0], a[1]);
        const [bx, by] = lonLatToPlaneXY(b[0], b[1]);
        const [pLon, pLat] = planeXYToLonLat(
          ax + (bx - ax) * localT,
          ay + (by - ay) * localT
        );
        lon = pLon;
        lat = pLat;
      } else {
        [lat, lon] = slerpGeo(a[1], a[0], b[1], b[0], localT);
      }
      const bA = s.waypointSeabedBlend?.[segIdx] ?? 0;
      const bB = s.waypointSeabedBlend?.[Math.min(pts.length - 1, segIdx + 1)] ?? 0;
      out.push({
        lon,
        lat,
        sDisk: ((90 - lat) / 180) * DISK_RAD,
        progress: frac,
        cumKm: targetKm,
        seabedBlend: bA + (bB - bA) * localT,
      });
    }
    samples = out;
  }

  function samplePointAtProgress(prog: number): {
    lon: number;
    lat: number;
    sDisk: number;
  } {
    if (samples.length === 0) return { lon: 0, lat: 0, sDisk: DISK_RAD * 0.5 };
    const p = THREE.MathUtils.clamp(prog, 0, 1);
    const fIdx = p * (samples.length - 1);
    const i0 = Math.floor(fIdx);
    const i1 = Math.min(samples.length - 1, i0 + 1);
    const t = fIdx - i0;
    const a = samples[i0];
    const b = samples[i1];
    let dLon = b.lon - a.lon;
    if (dLon > 180) dLon -= 360;
    if (dLon < -180) dLon += 360;
    const lon = wrapLon(a.lon + dLon * t);
    const lat = a.lat + (b.lat - a.lat) * t;
    return { lon, lat, sDisk: ((90 - lat) / 180) * DISK_RAD };
  }

  function sampleSeabedBlendAtProgress(prog: number): number {
    if (samples.length === 0) return 0;
    const p = THREE.MathUtils.clamp(prog, 0, 1);
    const fIdx = p * (samples.length - 1);
    const i0 = Math.floor(fIdx);
    const i1 = Math.min(samples.length - 1, i0 + 1);
    const t = fIdx - i0;
    return samples[i0].seabedBlend + (samples[i1].seabedBlend - samples[i0].seabedBlend) * t;
  }

  function surfaceHeightRawUnits(
    lon: number,
    lat: number,
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    flatOceans: boolean,
    seabedBlend = 0
  ): number {
    if (spec.isOrbital) {
      return ISS_HEIGHT_UNITS;
    }
    if (spec.isWaterCurrent) {
      // Yachts glide strictly over flat sea level while surrounding islands/coasts keep full exaggeration
      return 0.72;
    }
    const rawM = sampleGroundM(lon, lat);
    if (spec.isUnderside) {
      // Submarine hovers smoothly along flipped seabed depths (negative local Y -> upward after 180° disk flip)
      const depthM = Math.min(-2400, Number.isFinite(rawM) ? rawM : -4200);
      return depthM * uHS - 5.2;
    }
    if (seabedBlend > 0.001) {
      // Seabed highway: Zealandia (+1,000 m) or 10 Wonders Atlantic (+10 m above seabed floor)
      const seabedOffsetM = spec.seabedOffsetM ?? 1000;
      const minFloor = seabedOffsetM <= 100 ? -6200 : -4500;
      const fallbackFloor = seabedOffsetM <= 100 ? -4200 : -3000;
      const seaFloorM = Math.max(
        minFloor,
        Math.min(-800, Number.isFinite(rawM) && rawM < -300 ? rawM : fallbackFloor)
      );
      const seabedRoadM = seaFloorM + seabedOffsetM;
      const groundCap = spec.allowMountainGround ? 4200 : 280;
      const groundRoadM = Math.max(0, Math.min(groundCap, rawM));
      const roadM = THREE.MathUtils.lerp(groundRoadM, seabedRoadM, seabedBlend);
      const clearance = THREE.MathUtils.lerp(1.35, seabedOffsetM <= 100 ? 0.32 : 0.45, seabedBlend);
      return roadM * uHS + clearance;
    }
    if (spec.isCableHighway) {
      const shelfM = Math.max(0, Math.min(280, rawM));
      return shelfM * uHS + 1.15;
    }
    if (spec.isBusTour) {
      const effBusM = Math.max(0, rawM);
      return effBusM * uHS + 1.85;
    }
    if (spec.isPlaneRace) {
      const effPlaneM = Math.max(0, rawM);
      if (spec.flyBelowRoad) {
        return effPlaneM * uHS + (spec.roadOffsetUnits ?? 26.0);
      }
      return effPlaneM * uHS + (spec.isEclipseChase ? 18.0 : 14.5);
    }
    if (spec.isRiverCurrent) {
      const effRiverM = Math.max(0, rawM);
      return effRiverM * uHS + 1.15;
    }
    const effM = flatOceans ? Math.max(0, rawM) : Math.max(-200, rawM);
    return effM * uHS + 1.35;
  }

  function rebuildSmoothedHeights(
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    flatOceans: boolean
  ) {
    const n = samples.length;
    if (n === 0) {
      smoothedHeights = [];
      return;
    }
    let arr = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      arr[i] = surfaceHeightRawUnits(
        samples[i].lon,
        samples[i].lat,
        sampleGroundM,
        uHS,
        flatOceans,
        samples[i].seabedBlend
      );
    }
    // Flat sea current or fixed-altitude orbit need zero terrain smoothing
    if (!spec.isWaterCurrent && !spec.isOrbital) {
      const passes = spec.isRiverCurrent ? 8 : 18;
      let tmp = new Float64Array(n);
      for (let p = 0; p < passes; p++) {
        for (let i = 0; i < n; i++) {
          const iPrev =
            i === 0 ? (spec.isClosedLoop ? n - 2 : 0) : i - 1;
          const iNext =
            i === n - 1 ? (spec.isClosedLoop ? 1 : n - 1) : i + 1;
          tmp[i] = arr[iPrev] * 0.25 + arr[i] * 0.5 + arr[iNext] * 0.25;
        }
        const swap = arr;
        arr = tmp;
        tmp = swap;
      }
    }
    smoothedHeights = Array.from(arr);
  }

  function smoothedHeightAtProgress(
    prog: number,
    lon: number,
    lat: number,
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    flatOceans: boolean
  ): number {
    if (spec.isWaterCurrent) return 0.72;
    if (spec.isOrbital) return ISS_HEIGHT_UNITS;
    const n = smoothedHeights.length;
    if (n < 2) {
      return surfaceHeightRawUnits(lon, lat, sampleGroundM, uHS, flatOceans);
    }
    const f = THREE.MathUtils.clamp(prog, 0, 1) * (n - 1);
    const i0 = Math.floor(f);
    const i1 = Math.min(n - 1, i0 + 1);
    return smoothedHeights[i0] + (smoothedHeights[i1] - smoothedHeights[i0]) * (f - i0);
  }

  function computeTrackUp(sDisk: number, lon: number, gK: number, out: THREE.Vector3) {
    morphNormal(sDisk, lon, gK, out).normalize();
    if (spec.isUnderside) {
      out.negate();
    }
  }

  function buildTrackAndRacers(nextTrackId: RaceTrackId, nextSubRouteId?: string) {
    disposeVisuals();
    trackId = nextTrackId;
    spec = buildRaceTrackSpec(trackId, nextSubRouteId);
    buildTrackSamples(spec);
    smoothedHeights = [];

    // Build ribbon geometry
    const vertCount = samples.length * 2;
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices: number[] = [];
    for (let i = 0; i < samples.length; i++) {
      const vCoord = (i / (samples.length - 1)) * 28;
      uvs[i * 4 + 0] = 0;
      uvs[i * 4 + 1] = vCoord;
      uvs[i * 4 + 2] = 1;
      uvs[i * 4 + 3] = vCoord;
      if (i < samples.length - 1) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, c, b, b, c, d);
      }
    }

    roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    roadGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    roadGeo.setIndex(indices);

    const texKind = spec.isRiverCurrent
      ? 'river'
      : spec.isWaterCurrent
        ? 'water'
        : spec.isUnderside || spec.hasSeabedRelief
          ? 'subsea'
          : spec.isCableHighway
            ? 'cable'
            : spec.isOrbital
              ? 'iss'
              : spec.isBusTour
                ? 'bus'
                : spec.isPlaneRace
                  ? 'sky'
                  : 'antarctica';
    roadTex = createProceduralRoadTexture(texKind, spec.roadColor, spec.accentColor);
    roadMat = new THREE.MeshStandardMaterial({
      map: roadTex,
      emissive: new THREE.Color(spec.roadColor),
      emissiveMap: roadTex,
      emissiveIntensity: spec.isRiverCurrent
        ? 0.72
        : spec.isWaterCurrent
          ? 0.55
          : spec.isUnderside || spec.hasSeabedRelief
            ? 0.92
            : 0.78,
      transparent: true,
      opacity: spec.isRiverCurrent
        ? 0.9
        : spec.isWaterCurrent
          ? 0.88
          : spec.flyBelowRoad
            ? 0.68
            : spec.isOrbital
              ? 0.75
              : 0.94,
      roughness: spec.isWaterCurrent || spec.isRiverCurrent ? 0.24 : 0.45,
      metalness: 0.15,
      side: THREE.DoubleSide,
      depthWrite:
        !spec.isWaterCurrent && !spec.isRiverCurrent && !spec.isOrbital && !spec.flyBelowRoad,
    });

    roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.frustumCulled = false;
    roadMesh.renderOrder = 3;
    group.add(roadMesh);

    if (spec.isRiverCurrent) {
      // Animated AC/DC-style downstream current dots gliding from source to mouth along the river channel
      const dotCount = 160;
      const dotPositions = new Float32Array(dotCount * 3);
      riverDotsMeta = [];
      for (let di = 0; di < dotCount; di++) {
        const lane = ((di % 5) - 2) * 0.24; // -0.48 .. +0.48 across center channel
        const centerSpeedBias = 1.18 - Math.abs(lane) * 0.45;
        riverDotsMeta.push({
          baseProg: di / dotCount,
          lane,
          speedMult: centerSpeedBias,
        });
      }
      riverDotsGeo = new THREE.BufferGeometry();
      riverDotsGeo.setAttribute('position', new THREE.BufferAttribute(dotPositions, 3));
      riverDotsMat = new THREE.PointsMaterial({
        color: 0xe0f2fe,
        size: 2.35,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      riverDotsPoints = new THREE.Points(riverDotsGeo, riverDotsMat);
      riverDotsPoints.frustumCulled = false;
      riverDotsPoints.renderOrder = 5;
      group.add(riverDotsPoints);
    }

    // Build checkpoint gates
    for (const cp of spec.checkpoints) {
      const gGroup = new THREE.Group();
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.85,
        roughness: 0.25,
        metalness: 0.4,
      });
      const halfW = spec.roadWidthUnits * 0.54;
      const pillarH =
        spec.isWaterCurrent || spec.isRiverCurrent ? 2.6 : spec.flyBelowRoad ? 8.8 : 4.2;

      const pillarGeo = new THREE.CylinderGeometry(0.24, 0.34, pillarH, 8);
      const pLeft = new THREE.Mesh(pillarGeo, ringMat);
      pLeft.position.set(-halfW, pillarH * 0.5, 0);
      const pRight = new THREE.Mesh(pillarGeo, ringMat);
      pRight.position.set(halfW, pillarH * 0.5, 0);
      gGroup.add(pLeft, pRight);

      const archGeo = new THREE.TorusGeometry(halfW, 0.22, 8, 20, Math.PI);
      const arch = new THREE.Mesh(archGeo, ringMat);
      arch.position.set(0, pillarH * 0.92, 0);
      gGroup.add(arch);

      group.add(gGroup);
      gates.push({
        group: gGroup,
        ringMat,
        passed: false,
        progress: cp.progress,
      });
    }

    // Build 4 racers (Player + 3 NPC rivals)
    const npcConfigs =
      nextTrackId === 'tropics-bus'
        ? [
            { id: 'npc-1', name: 'Double-Decker Duck', color: '#38bdf8', pace: 1.012, lane: -0.58, freq: 0.55 },
            { id: 'npc-2', name: 'No-Brakes Hop-On', color: '#34d399', pace: 0.985, lane: 0.56, freq: 0.68 },
            { id: 'npc-3', name: 'Selfie Express', color: '#a78bfa', pace: 0.958, lane: 0.04, freq: 0.44 },
          ]
        : nextTrackId === 'history-wonders'
          ? [
              { id: 'npc-1', name: 'Babylon Heritage', color: '#38bdf8', pace: 1.01, lane: -0.58, freq: 0.52 },
              { id: 'npc-2', name: 'Pyramids & Andes', color: '#34d399', pace: 0.986, lane: 0.56, freq: 0.64 },
              { id: 'npc-3', name: 'Abyssal Hopper', color: '#f472b6', pace: 0.96, lane: 0.04, freq: 0.46 },
            ]
          : nextTrackId === 'pyramid-circuit'
            ? [
                { id: 'npc-1', name: 'Yonaguni Explorer', color: '#38bdf8', pace: 1.01, lane: -0.58, freq: 0.54 },
                { id: 'npc-2', name: 'Khufu Express', color: '#fbbf24', pace: 0.986, lane: 0.56, freq: 0.62 },
                { id: 'npc-3', name: 'Quetzal Runner', color: '#34d399', pace: 0.96, lane: 0.04, freq: 0.48 },
              ]
          : nextTrackId === 'emergency-flights'
            ? [
                { id: 'npc-1', name: 'Emirates EK226', color: '#f43f5e', pace: 1.012, lane: -0.58, freq: 0.52 },
                { id: 'npc-2', name: 'Qantas QF28', color: '#fbbf24', pace: 0.986, lane: 0.56, freq: 0.64 },
                { id: 'npc-3', name: 'China Air CI008', color: '#38bdf8', pace: 0.96, lane: 0.04, freq: 0.46 },
              ]
          : nextTrackId === 'analemma-africa'
          ? [
              { id: 'npc-1', name: 'Solstice Baron', color: '#38bdf8', pace: 1.012, lane: -0.55, freq: 0.52 },
              { id: 'npc-2', name: 'Equinox Clipper', color: '#34d399', pace: 0.986, lane: 0.54, freq: 0.66 },
              { id: 'npc-3', name: 'Sahara Swallow', color: '#fb7185', pace: 0.958, lane: 0.05, freq: 0.48 },
            ]
          : nextTrackId === 'eclipse-chase'
            ? [
                { id: 'npc-1', name: 'Concorde 001', color: '#38bdf8', pace: 1.012, lane: -0.58, freq: 0.5 },
                { id: 'npc-2', name: 'Umbra Chaser', color: '#fde047', pace: 0.986, lane: 0.56, freq: 0.62 },
                { id: 'npc-3', name: 'Corona Express', color: '#f472b6', pace: 0.958, lane: 0.05, freq: 0.44 },
              ]
            : nextTrackId === 'river-current'
              ? [
                  { id: 'npc-1', name: 'Nile Felucca', color: '#38bdf8', pace: 1.014, lane: -0.45, freq: 0.48 },
                  { id: 'npc-2', name: 'Amazon Dolphin', color: '#f472b6', pace: 0.988, lane: 0.42, freq: 0.62 },
                  { id: 'npc-3', name: 'Murray Paddlewheel', color: '#34d399', pace: 0.958, lane: 0.04, freq: 0.4 },
                ]
              : [
                  { id: 'npc-1', name: 'Polar Arrow', color: '#38bdf8', pace: 1.015, lane: -0.58, freq: 0.55 },
                  { id: 'npc-2', name: 'Magellan AI', color: '#fb7185', pace: 0.985, lane: 0.55, freq: 0.72 },
                  { id: 'npc-3', name: 'Southern Wind', color: '#a78bfa', pace: 0.955, lane: 0.05, freq: 0.45 },
                ];

    const playerMesh = buildVehicleMesh(trackId, '#fbbf24', true);
    group.add(playerMesh);
    racers.push({
      id: 'player',
      name: 'You',
      color: '#fbbf24',
      isPlayer: true,
      progress: 0.002,
      speedProgPerSec: 0,
      laneOffset: 0,
      targetLaneOffset: 0,
      basePaceMult: 1,
      weaveFreq: 0,
      weavePhase: 0,
      mesh: playerMesh,
      finishTimeSec: null,
    });

    npcConfigs.forEach((cfg, idx) => {
      const m = buildVehicleMesh(trackId, cfg.color, false);
      group.add(m);
      racers.push({
        id: cfg.id,
        name: cfg.name,
        color: cfg.color,
        isPlayer: false,
        progress: 0.004 + idx * 0.002,
        speedProgPerSec: 0,
        laneOffset: cfg.lane,
        targetLaneOffset: cfg.lane,
        basePaceMult: cfg.pace,
        weaveFreq: cfg.freq,
        weavePhase: idx * 2.1,
        mesh: m,
        finishTimeSec: null,
      });
    });

    geometryDirty = true;
    smoothCamInitialized = false;
  }

  function resetRaceTimersAndPositions() {
    phase = 'countdown';
    countdownTimer = 3.2;
    countdownNum = 3;
    elapsedSec = 0;
    playerSpeedKmh = spec.isOrbital ? spec.refSpeedKmh : 0;
    playerAvgSpeedKmh = 0;
    playerCurrentBoostPct = 0;
    boostPct = 100;
    boosting = false;
    finishRank = null;
    isNewRecord = false;
    checkpointsPassed = 0;
    lastPassedTitle = null;
    lastPassedFact = null;
    paused = false;

    for (const g of gates) {
      g.passed = false;
      g.ringMat.color.setHex(0xfbbf24);
      g.ringMat.emissive.setHex(0xf59e0b);
    }

    racers.forEach((r, idx) => {
      r.progress = r.isPlayer ? 0.002 : 0.005 + idx * 0.0025;
      r.speedProgPerSec = 0;
      r.finishTimeSec = null;
      if (r.isPlayer) {
        r.laneOffset = 0;
        r.targetLaneOffset = 0;
      }
    });

    smoothCamInitialized = false;
    audio.playCountdown(3);
  }

  function updateRoadAndGatePositions(
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    gK: number,
    gY: number,
    flatOceans: boolean
  ) {
    if (!roadGeo || samples.length < 2) return;
    rebuildSmoothedHeights(sampleGroundM, uHS, flatOceans);

    const posAttr = roadGeo.attributes.position as THREE.BufferAttribute;
    const halfW = spec.roadWidthUnits * 0.5;

    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      const hCur = smoothedHeights[i] ?? 0;
      morphPos(s.sDisk, s.lon, hCur, gK, gY, _pA);

      const nextIdx = Math.min(samples.length - 1, i + 1);
      const prevIdx = Math.max(0, i - 1);
      const sNext = samples[nextIdx];
      const sPrev = samples[prevIdx];
      const hNext = smoothedHeights[nextIdx] ?? hCur;
      const hPrev = smoothedHeights[prevIdx] ?? hCur;

      morphPos(sNext.sDisk, sNext.lon, hNext, gK, gY, _pB);
      morphPos(sPrev.sDisk, sPrev.lon, hPrev, gK, gY, _pC);

      _fwd.copy(_pB).sub(_pC);
      if (_fwd.lengthSq() < 1e-6) _fwd.set(0, 0, 1);
      _fwd.normalize();

      computeTrackUp(s.sDisk, s.lon, gK, _up);
      _right.crossVectors(_fwd, _up);
      if (_right.lengthSq() < 1e-6) _right.set(1, 0, 0);
      _right.normalize();

      posAttr.setXYZ(
        i * 2,
        _pA.x - _right.x * halfW,
        _pA.y - _right.y * halfW,
        _pA.z - _right.z * halfW
      );
      posAttr.setXYZ(
        i * 2 + 1,
        _pA.x + _right.x * halfW,
        _pA.y + _right.y * halfW,
        _pA.z + _right.z * halfW
      );
    }
    posAttr.needsUpdate = true;
    roadGeo.computeVertexNormals();

    // Update checkpoint gates along the smoothed horizontal road
    for (const g of gates) {
      const pt = samplePointAtProgress(g.progress);
      const progA = Math.min(1, g.progress + 0.008);
      const progB = Math.max(0, g.progress - 0.008);
      const ptAhead = samplePointAtProgress(progA);
      const ptBehind = samplePointAtProgress(progB);
      const hC = smoothedHeightAtProgress(g.progress, pt.lon, pt.lat, sampleGroundM, uHS, flatOceans);
      const hA = smoothedHeightAtProgress(progA, ptAhead.lon, ptAhead.lat, sampleGroundM, uHS, flatOceans);
      const hB = smoothedHeightAtProgress(progB, ptBehind.lon, ptBehind.lat, sampleGroundM, uHS, flatOceans);

      morphPos(pt.sDisk, pt.lon, hC, gK, gY, _pA);
      morphPos(ptAhead.sDisk, ptAhead.lon, hA, gK, gY, _pB);
      morphPos(ptBehind.sDisk, ptBehind.lon, hB, gK, gY, _pC);

      _fwd.copy(_pB).sub(_pC);
      if (_fwd.lengthSq() < 1e-6) _fwd.set(0, 0, 1);
      _fwd.normalize();
      computeTrackUp(pt.sDisk, pt.lon, gK, _up);
      _right.crossVectors(_fwd, _up);
      if (_right.lengthSq() < 1e-6) _right.set(1, 0, 0);
      _right.normalize();
      _fwd.crossVectors(_up, _right).normalize();
      _basisX.copy(_right).negate();

      _basis.makeBasis(_basisX, _up, _fwd);
      const gateDrop = spec.flyBelowRoad ? (spec.belowRoadDropUnits ?? 9.5) : 0;
      g.group.position.copy(_pA).addScaledVector(_up, -gateDrop);
      g.group.quaternion.setFromRotationMatrix(_basis);
    }

    cachedGK = gK;
    cachedGY = gY;
    cachedUHS = uHS;
    cachedFlat = flatOceans;
    geometryDirty = false;
  }

  function placeRacerMesh(
    r: RacerInternal,
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    gK: number,
    gY: number,
    flatOceans: boolean,
    bankRad = 0
  ) {
    const pt = samplePointAtProgress(r.progress);
    const progA = Math.min(1, r.progress + 0.01);
    const progB = Math.max(0, r.progress - 0.006);
    const ptAhead = samplePointAtProgress(progA);
    const ptBehind = samplePointAtProgress(progB);
    const hC = smoothedHeightAtProgress(r.progress, pt.lon, pt.lat, sampleGroundM, uHS, flatOceans);
    const hA = smoothedHeightAtProgress(progA, ptAhead.lon, ptAhead.lat, sampleGroundM, uHS, flatOceans);
    const hB = smoothedHeightAtProgress(progB, ptBehind.lon, ptBehind.lat, sampleGroundM, uHS, flatOceans);

    morphPos(pt.sDisk, pt.lon, hC, gK, gY, _pA);
    morphPos(ptAhead.sDisk, ptAhead.lon, hA, gK, gY, _pB);
    morphPos(ptBehind.sDisk, ptBehind.lon, hB, gK, gY, _pC);

    _fwd.copy(_pB).sub(_pC);
    if (_fwd.lengthSq() < 1e-6) _fwd.set(0, 0, 1);
    _fwd.normalize();
    computeTrackUp(pt.sDisk, pt.lon, gK, _up);
    _right.crossVectors(_fwd, _up);
    if (_right.lengthSq() < 1e-6) _right.set(1, 0, 0);
    _right.normalize();
    // Horizon-locked forward vector orthogonal to _up so chassis stays horizontally level while surrounding relief moves
    _horizFwd.crossVectors(_up, _right).normalize();
    if (!spec.isWaterCurrent && !spec.isOrbital) {
      _horizFwd.lerp(_fwd, 0.14).normalize();
      _right.crossVectors(_horizFwd, _up).normalize();
      _horizFwd.crossVectors(_up, _right).normalize();
    }
    _basisX.copy(_right).negate();

    const latUnits = r.laneOffset * (spec.roadWidthUnits * 0.42);
    const planeDrop = spec.flyBelowRoad ? (spec.belowRoadDropUnits ?? 9.5) : 0;
    r.mesh.position
      .copy(_pA)
      .addScaledVector(_right, latUnits)
      .addScaledVector(_up, -planeDrop);

    _basis.makeBasis(_basisX, _up, _horizFwd);
    r.mesh.quaternion.setFromRotationMatrix(_basis);
    if (Math.abs(bankRad) > 0.001) {
      r.mesh.rotateZ(-bankRad);
    }

    if (r.isPlayer) {
      playerLat = pt.lat;
      playerLon = pt.lon;
      const rawGroundM = sampleGroundM(pt.lon, pt.lat);
      const sbBlend = sampleSeabedBlendAtProgress(r.progress);
      playerIsSeabedSection = sbBlend > 0.35;
      playerAltM = spec.isOrbital ? 408000 : Math.round(rawGroundM);
      if (playerIsSeabedSection) {
        const seabedOffsetM = spec.seabedOffsetM ?? 1000;
        const minFloor = seabedOffsetM <= 100 ? -6200 : -4500;
        const fallbackFloor = seabedOffsetM <= 100 ? -4200 : -3000;
        const seaFloorM = Math.max(
          minFloor,
          Math.min(-800, Number.isFinite(rawGroundM) && rawGroundM < -300 ? rawGroundM : fallbackFloor)
        );
        playerSeabedRoadAltM = Math.round(seaFloorM + seabedOffsetM);
      } else {
        playerSeabedRoadAltM = undefined;
      }
      // True compass heading
      const dLon = (ptAhead.lon - pt.lon) * RAD_DEG;
      const y = Math.sin(dLon) * Math.cos(ptAhead.lat * RAD_DEG);
      const x =
        Math.cos(pt.lat * RAD_DEG) * Math.sin(ptAhead.lat * RAD_DEG) -
        Math.sin(pt.lat * RAD_DEG) *
          Math.cos(ptAhead.lat * RAD_DEG) *
          Math.cos(dLon);
      playerHeadingDeg = ((Math.atan2(y, x) / RAD_DEG) + 360) % 360;
    }
  }

  return {
    group,

    isActive: () => active,

    needsFlatOceans: () => active && spec.isWaterCurrent === true,

    needsReliefOceans: () => active && spec.hasSeabedRelief === true,

    needsSeabedWaterFade: () =>
      active &&
      (spec.trackId === 'history-wonders' || spec.trackId === 'pyramid-circuit') &&
      playerIsSeabedSection,

    needsUndersideFlip: () => active && spec.isUnderside === true,

    startRace(nextTrackId, subRouteId) {
      const tId = nextTrackId ?? trackId;
      active = true;
      group.visible = true;
      cameraMode = 'high10km';
      zoomDist = DEFAULT_RACE_ZOOM;
      buildTrackAndRacers(tId, subRouteId);
      resetRaceTimersAndPositions();
    },

    swapOrbitFast(nextTrackId, subRouteId) {
      if (!active || phase === 'idle' || phase === 'finished') {
        active = true;
        group.visible = true;
        cameraMode = 'high10km';
        zoomDist = DEFAULT_RACE_ZOOM;
        buildTrackAndRacers(nextTrackId, subRouteId);
        resetRaceTimersAndPositions();
        return;
      }
      const prevProg = THREE.MathUtils.clamp(racers[0]?.progress ?? 0.002, 0.002, 0.96);
      const prevElapsed = elapsedSec;
      const prevBoost = boostPct;
      const prevPhase = phase;
      const prevCountdownNum = countdownNum;
      const prevCountdownTimer = countdownTimer;
      const prevPaused = paused;
      const prevCamMode = cameraMode;
      const prevZoom = zoomDist;
      const prevYaw = lookYaw;
      const prevPitch = lookPitch;
      const prevSpeedProg = racers[0]?.speedProgPerSec ?? 0;

      buildTrackAndRacers(nextTrackId, subRouteId);

      phase = prevPhase;
      countdownNum = prevCountdownNum;
      countdownTimer = prevCountdownTimer;
      elapsedSec = prevElapsed;
      boostPct = prevBoost;
      paused = prevPaused;
      cameraMode = prevCamMode;
      zoomDist = prevZoom;
      lookYaw = prevYaw;
      lookPitch = prevPitch;
      finishRank = null;
      isNewRecord = false;

      racers.forEach((r, idx) => {
        const offset = r.isPlayer ? 0 : (idx - 2) * 0.014;
        r.progress = THREE.MathUtils.clamp(prevProg + offset, 0.002, 0.985);
        r.speedProgPerSec = prevSpeedProg;
        r.finishTimeSec = null;
      });
      checkpointsPassed = 0;
      for (const g of gates) {
        if (g.progress <= prevProg) {
          g.passed = true;
          g.ringMat.color.setHex(0x34d399);
          g.ringMat.emissive.setHex(0x10b981);
          checkpointsPassed++;
        } else {
          g.passed = false;
          g.ringMat.color.setHex(0xfbbf24);
          g.ringMat.emissive.setHex(0xf59e0b);
        }
      }
      lastPassedTitle = spec.trackName;
      lastPassedFact = spec.dayRefLabel;
      smoothCamInitialized = false;
    },

    stopRace() {
      active = false;
      phase = 'idle';
      group.visible = false;
      smoothCamInitialized = false;
      steerInput = 0;
      throttleInput = 0;
      boostInput = false;
    },

    restartRace() {
      if (!active) {
        active = true;
        group.visible = true;
        buildTrackAndRacers(trackId, spec.subRouteId);
      }
      resetRaceTimersAndPositions();
    },

    setSubRoute(subRouteId) {
      buildTrackAndRacers(trackId, subRouteId);
      if (active) {
        resetRaceTimersAndPositions();
      }
    },

    setCameraMode(mode) {
      cameraMode = mode;
      if (mode === 'high10km') zoomDist = DEFAULT_RACE_ZOOM;
      else if (mode === 'chase15m') zoomDist = 26;
      else if (mode === 'spotter') zoomDist = 115;
      else if (mode === 'moon') zoomDist = 200;
      else if (mode === 'overhead') zoomDist = 300;
      else if (mode === 'cockpit') zoomDist = MIN_RACE_ZOOM;
      smoothCamInitialized = false;
    },

    setZoomDist(dist) {
      zoomDist = THREE.MathUtils.clamp(dist, MIN_RACE_ZOOM, MAX_RACE_ZOOM);
      if (cameraMode === 'cockpit' && zoomDist > 22) {
        cameraMode = 'chase15m';
      }
    },

    adjustZoom(factor) {
      const base =
        cameraMode === 'cockpit' ? 22 : zoomDist;
      const next = THREE.MathUtils.clamp(base * factor, MIN_RACE_ZOOM, MAX_RACE_ZOOM);
      zoomDist = next;
      if (cameraMode === 'cockpit' && factor > 1.01) {
        cameraMode = 'chase15m';
      }
    },

    setDifficulty(diff) {
      difficulty = diff;
    },

    setSteerAssist(on) {
      steerAssist = on;
    },

    setMuted(muted) {
      audio.muted = muted;
    },

    setPaused(p) {
      paused = p;
    },

    setControlsInput(steer, throttle, boost) {
      steerInput = THREE.MathUtils.clamp(steer, -1, 1);
      throttleInput = THREE.MathUtils.clamp(throttle, -1, 1);
      boostInput = boost;
    },

    addLookOffset(dYaw, dPitch) {
      lookYaw = THREE.MathUtils.clamp(lookYaw + dYaw, -2.2, 2.2);
      lookPitch = THREE.MathUtils.clamp(lookPitch + dPitch, -0.55, 0.75);
    },

    resetLookOffset() {
      lookYaw = 0;
      lookPitch = 0;
    },

    invalidateGeometry() {
      geometryDirty = true;
    },

    step(dt, sampleGroundM, uHS, gK, gY, flatOceans, globeMode) {
      const res: RaceStepResult = {
        countdownChanged: false,
        checkpointJustPassed: false,
        justFinished: false,
      };
      if (!active) return res;

      if (
        geometryDirty ||
        Math.abs(gK - cachedGK) > 1e-4 ||
        Math.abs(gY - cachedGY) > 0.05 ||
        Math.abs(uHS - cachedUHS) > 1e-6 ||
        flatOceans !== cachedFlat
      ) {
        updateRoadAndGatePositions(sampleGroundM, uHS, gK, gY, flatOceans);
      }

      // Scroll procedural road / water current texture smoothly
      if (roadTex && !paused) {
        const scrollRate = spec.isRiverCurrent
          ? 2.05
          : spec.isWaterCurrent
            ? 1.55
            : spec.isCableHighway
              ? 2.1
              : 1.1;
        roadTex.offset.y = (roadTex.offset.y - dt * scrollRate) % 1;
      }

      // Animate 3D downstream AC/DC river current stream dots (even during countdown/finish so river flow direction is always visible)
      if (spec.isRiverCurrent && riverDotsGeo && riverDotsMeta.length > 0) {
        if (!paused) {
          riverFlowTime += dt * 0.052;
        }
        const dotAttr = riverDotsGeo.attributes.position as THREE.BufferAttribute;
        const riverHalfW = spec.roadWidthUnits * 0.46;
        for (let di = 0; di < riverDotsMeta.length; di++) {
          const dm = riverDotsMeta[di];
          const p = (dm.baseProg + riverFlowTime * dm.speedMult) % 1;
          const pNext = Math.min(1, p + 0.008);
          const pt = samplePointAtProgress(p);
          const ptA = samplePointAtProgress(pNext);
          const hC = smoothedHeightAtProgress(p, pt.lon, pt.lat, sampleGroundM, uHS, flatOceans);
          const hA = smoothedHeightAtProgress(
            pNext,
            ptA.lon,
            ptA.lat,
            sampleGroundM,
            uHS,
            flatOceans
          );
          morphPos(pt.sDisk, pt.lon, hC, gK, gY, _pA);
          morphPos(ptA.sDisk, ptA.lon, hA, gK, gY, _pB);
          _fwd.copy(_pB).sub(_pA);
          if (_fwd.lengthSq() < 1e-6) _fwd.set(0, 0, 1);
          _fwd.normalize();
          computeTrackUp(pt.sDisk, pt.lon, gK, _up);
          _right.crossVectors(_fwd, _up);
          if (_right.lengthSq() < 1e-6) _right.set(1, 0, 0);
          _right.normalize();
          _pA.addScaledVector(_right, dm.lane * riverHalfW).addScaledVector(_up, 0.36);
          dotAttr.setXYZ(di, _pA.x, _pA.y, _pA.z);
        }
        dotAttr.needsUpdate = true;
      }

      if (paused) {
        for (const r of racers) {
          placeRacerMesh(r, sampleGroundM, uHS, gK, gY, flatOceans);
        }
        return res;
      }

      if (phase === 'countdown') {
        countdownTimer -= dt;
        const nextNum =
          countdownTimer > 2.2
            ? 3
            : countdownTimer > 1.2
              ? 2
              : countdownTimer > 0.2
                ? 1
                : 0;
        if (nextNum !== countdownNum) {
          countdownNum = nextNum;
          res.countdownChanged = true;
          audio.playCountdown(nextNum);
        }
        if (countdownTimer <= 0) {
          phase = 'racing';
          countdownNum = 0;
          res.countdownChanged = true;
        }
        for (const r of racers) {
          placeRacerMesh(r, sampleGroundM, uHS, gK, gY, flatOceans);
        }
        // Compute initial continent bearings along smoothed track
        const pt = samplePointAtProgress(0.002);
        const ptA = samplePointAtProgress(0.014);
        const hC = smoothedHeightAtProgress(0.002, pt.lon, pt.lat, sampleGroundM, uHS, flatOceans);
        const hA = smoothedHeightAtProgress(0.014, ptA.lon, ptA.lat, sampleGroundM, uHS, flatOceans);
        morphPos(pt.sDisk, pt.lon, hC, gK, gY, _pA);
        morphPos(ptA.sDisk, ptA.lon, hA, gK, gY, _pB);
        _fwd.copy(_pB).sub(_pA).normalize();
        visibleContinents = computeVisibleContinents(
          pt.lat,
          pt.lon,
          _fwd.x,
          _fwd.z,
          globeMode
        );
        return res;
      }

      const player = racers[0];
      if (!player) return res;

      if (phase === 'racing') {
        elapsedSec += dt;

        // Player longitudinal & lateral controls
        const diffSpeedMult =
          difficulty === 'chill' ? 0.96 : difficulty === 'turbo' ? 1.14 : 1.02;
        const baseProgPerSec = (1 / spec.targetTimeSec) * diffSpeedMult;

        // Smooth glide cruise when neutral (so geography exploration feels effortless), W accelerates, S brakes
        const throttleFactor =
          throttleInput > 0.1
            ? 1.16
            : throttleInput < -0.1
              ? 0.42
              : steerAssist
                ? 0.94
                : 0.72;

        if (boostInput && boostPct > 4) {
          boosting = true;
          boostPct = Math.max(0, boostPct - dt * 34);
        } else {
          boosting = false;
          boostPct = Math.min(100, boostPct + dt * 15);
        }
        const boostMult = boosting ? 1.38 : 1.0;

        // Steering across wide ribbon
        if (Math.abs(steerInput) > 0.05) {
          player.laneOffset = THREE.MathUtils.clamp(
            player.laneOffset + steerInput * dt * 1.9,
            -1.08,
            1.08
          );
        } else if (steerAssist) {
          // Gentle lane recentering when user isn't actively steering
          player.laneOffset *= Math.exp(-1.1 * dt);
        }

        const edgePenalty = Math.abs(player.laneOffset) > 0.94 ? (spec.isRiverCurrent ? 0.85 : 0.91) : 1.0;
        let riverCurrentMult = 1.0;
        if (spec.isRiverCurrent) {
          // Riding near the center channel rides the strongest downstream river current (+up to 28% with upper rapids)
          const centerAlign = Math.max(0, 1 - Math.abs(player.laneOffset) / 0.55);
          const rapidsBonus = player.progress < 0.32 ? 0.08 : 0.02;
          const currentDelta = centerAlign * 0.2 + (centerAlign > 0.25 ? rapidsBonus : 0);
          riverCurrentMult = 1 + currentDelta;
          playerCurrentBoostPct = Math.round(currentDelta * 100);
        } else {
          playerCurrentBoostPct = 0;
        }
        const targetSpeed =
          baseProgPerSec * throttleFactor * boostMult * edgePenalty * riverCurrentMult;
        player.speedProgPerSec = THREE.MathUtils.lerp(
          player.speedProgPerSec,
          targetSpeed,
          1 - Math.exp(-6.5 * dt)
        );
        player.progress = Math.min(1, player.progress + player.speedProgPerSec * dt);

        if (spec.isOrbital) {
          // ISS orbital speed in low Earth orbit is constant (~27,580 km/h, ~16.5 ground laps / 24h day)
          playerSpeedKmh = spec.refSpeedKmh;
        } else {
          playerSpeedKmh = Math.round(
            spec.refSpeedKmh * (player.speedProgPerSec * spec.targetTimeSec)
          );
        }
        const coveredFrac = Math.max(0, player.progress - 0.002);
        const avgProgPerSec =
          elapsedSec > 0.25 ? coveredFrac / elapsedSec : player.speedProgPerSec;
        playerAvgSpeedKmh = Math.round(
          spec.refSpeedKmh * (avgProgPerSec * spec.targetTimeSec)
        );

        // NPC racers AI with subtle rubber-banding so race stays exciting
        const npcDiffMult =
          difficulty === 'chill' ? 0.85 : difficulty === 'turbo' ? 1.08 : 0.97;
        for (let i = 1; i < racers.length; i++) {
          const npc = racers[i];
          if (npc.progress >= 1) {
            if (npc.finishTimeSec === null) npc.finishTimeSec = elapsedSec;
            continue;
          }
          const gap = player.progress - npc.progress;
          const rubberBand = THREE.MathUtils.clamp(1 + gap * 0.45, 0.88, 1.12);
          const npcSp =
            (1 / spec.targetTimeSec) * npcDiffMult * npc.basePaceMult * rubberBand;
          npc.speedProgPerSec = npcSp;
          npc.progress = Math.min(1, npc.progress + npcSp * dt);
          npc.laneOffset =
            Math.sin(elapsedSec * npc.weaveFreq + npc.weavePhase) * 0.62;
          if (npc.progress >= 1 && npc.finishTimeSec === null) {
            npc.finishTimeSec = elapsedSec;
          }
        }

        // Checkpoint detection
        for (let i = 0; i < gates.length; i++) {
          const g = gates[i];
          if (!g.passed && player.progress >= g.progress) {
            g.passed = true;
            g.ringMat.color.setHex(0x34d399);
            g.ringMat.emissive.setHex(0x10b981);
            checkpointsPassed++;
            const cp = spec.checkpoints[i];
            if (cp) {
              lastPassedTitle = cp.name;
              lastPassedFact = cp.fact;
            }
            boostPct = Math.min(100, boostPct + 18);
            res.checkpointJustPassed = true;
            audio.playCheckpoint();
          }
        }

        // Finish check
        if (player.progress >= 1) {
          player.finishTimeSec = elapsedSec;
          phase = 'finished';
          res.justFinished = true;
          const aheadCount = racers.filter(
            (r) =>
              !r.isPlayer &&
              r.finishTimeSec !== null &&
              r.finishTimeSec < elapsedSec
          ).length;
          finishRank = aheadCount + 1;

          const recKey = makeRecordKey(trackId, spec.subRouteId, difficulty);
          const prevBest = recordsByTrack[recKey];
          if (prevBest === undefined || elapsedSec < prevBest) {
            isNewRecord = true;
            recordsByTrack = saveRaceRecord(recKey, elapsedSec);
          }
          audio.playFinish(finishRank === 1);
        }
      } else if (phase === 'finished') {
        // Gentle victory coast
        for (let i = 1; i < racers.length; i++) {
          const npc = racers[i];
          if (npc.progress < 1) {
            npc.progress = Math.min(1, npc.progress + npc.speedProgPerSec * dt);
          }
        }
      }

      // Position 3D vehicle meshes
      for (const r of racers) {
        const bank = r.isPlayer ? -steerInput * 0.22 : 0;
        placeRacerMesh(r, sampleGroundM, uHS, gK, gY, flatOceans, bank);
      }

      // Refresh nearby visible continents relative to track forward direction
      const pt = samplePointAtProgress(player.progress);
      const progA = Math.min(1, player.progress + 0.012);
      const ptA = samplePointAtProgress(progA);
      const hC = smoothedHeightAtProgress(player.progress, pt.lon, pt.lat, sampleGroundM, uHS, flatOceans);
      const hA = smoothedHeightAtProgress(progA, ptA.lon, ptA.lat, sampleGroundM, uHS, flatOceans);
      morphPos(pt.sDisk, pt.lon, hC, gK, gY, _pA);
      morphPos(ptA.sDisk, ptA.lon, hA, gK, gY, _pB);
      _fwd.copy(_pB).sub(_pA);
      if (_fwd.lengthSq() > 1e-6) {
        _fwd.normalize();
        visibleContinents = computeVisibleContinents(
          pt.lat,
          pt.lon,
          _fwd.x,
          _fwd.z,
          globeMode
        );
      }

      return res;
    },

    isPaused() {
      return paused;
    },

    isBoosting() {
      return boosting;
    },

    getTrackId() {
      return trackId;
    },

    getZoomDist() {
      return zoomDist;
    },

    getPlayerLatLon() {
      return { lat: playerLat, lon: playerLon };
    },

    getCelestialSyncTimeMs() {
      if (!active) return null;
      const prog = THREE.MathUtils.clamp(racers[0]?.progress ?? 0, 0, 1);
      if (spec.trackId === 'analemma-africa' && spec.analemmaUtcHour !== undefined) {
        const todMs = Math.round(spec.analemmaUtcHour * 3600000);
        const yearStart = utcYearStartMs(2026);
        const dayIdx = 79 + prog * 365;
        return {
          kind: 'analemma',
          simTimeMs: yearStart + todMs + dayIdx * 864e5,
        };
      }
      if (spec.trackId === 'eclipse-chase' && spec.eclipseUtcMs !== undefined) {
        const beforeMin = spec.eclipseSpanBeforeMin ?? 135;
        const afterMin = spec.eclipseSpanAfterMin ?? 105;
        const offsetMin = -beforeMin + prog * (beforeMin + afterMin);
        return {
          kind: 'eclipse',
          simTimeMs: spec.eclipseUtcMs + offsetMin * 60000,
        };
      }
      return null;
    },

    snapCameraFromWorld(camPosWorld, lookPosWorld, diskMatrixWorld) {
      _invDiskMat.copy(diskMatrixWorld).invert();
      smoothCamPos.copy(camPosWorld).applyMatrix4(_invDiskMat);
      smoothCamLook.copy(lookPosWorld).applyMatrix4(_invDiskMat);
      smoothCamUp.set(0, 1, 0);
      smoothCamInitialized = true;
    },

    getCameraTransform(
      sampleGroundM,
      uHS,
      gK,
      gY,
      flatOceans,
      outPos,
      outLookAt,
      outUp,
      dt = 0.016,
      moonLocalPos
    ) {
      if (!active || racers.length === 0) return false;
      const player = racers[0];
      const pt = samplePointAtProgress(player.progress);
      const progA = Math.min(1, player.progress + 0.018);
      const ptAhead = samplePointAtProgress(progA);
      const hC = smoothedHeightAtProgress(player.progress, pt.lon, pt.lat, sampleGroundM, uHS, flatOceans);
      const hA = smoothedHeightAtProgress(progA, ptAhead.lon, ptAhead.lat, sampleGroundM, uHS, flatOceans);

      morphPos(pt.sDisk, pt.lon, hC, gK, gY, _pA);
      morphPos(ptAhead.sDisk, ptAhead.lon, hA, gK, gY, _pB);
      _fwd.copy(_pB).sub(_pA);
      if (_fwd.lengthSq() < 1e-6) _fwd.set(0, 0, 1);
      _fwd.normalize();
      computeTrackUp(pt.sDisk, pt.lon, gK, _up);
      _right.crossVectors(_fwd, _up);
      if (_right.lengthSq() < 1e-6) _right.set(1, 0, 0);
      _right.normalize();
      // Keep camera forward horizontally stabilized along the surface tangent so vehicle/road never bounce or tilt abruptly
      _horizFwd.crossVectors(_up, _right).normalize();

      const latUnits = player.laneOffset * (spec.roadWidthUnits * 0.42);
      const camDrop = spec.flyBelowRoad ? (spec.belowRoadDropUnits ?? 9.5) : 0;
      _pA.addScaledVector(_right, latUnits).addScaledVector(_up, -camDrop);

      const cosY = Math.cos(lookYaw);
      const sinY = Math.sin(lookYaw);
      const cosP = Math.cos(lookPitch);
      const sinP = Math.sin(lookPitch);
      _lookFwd
        .copy(_horizFwd)
        .multiplyScalar(cosY * cosP)
        .addScaledVector(_right, sinY * cosP)
        .addScaledVector(_up, sinP)
        .normalize();

      const skyBias = spec.isEclipseChase
        ? cameraMode === 'cockpit'
          ? 24
          : cameraMode === 'chase15m'
            ? 20
            : cameraMode === 'high10km'
              ? 16
              : 10
        : 0;

      if (cameraMode === 'cockpit') {
        // Open-deck front bus roof / bowsprit / plane nose / submarine periscope view
        const roofHeight = spec.isBusTour ? 2.65 : spec.flyBelowRoad ? 1.45 : 2.1;
        _pC
          .copy(_pA)
          .addScaledVector(_horizFwd, spec.isBusTour ? 1.4 : 2.4)
          .addScaledVector(_up, roofHeight);
        _pB
          .copy(_pC)
          .addScaledVector(_lookFwd, 65)
          .addScaledVector(_up, (spec.flyBelowRoad ? -4.2 : 0.5) + skyBias);
      } else if (cameraMode === 'moon' && moonLocalPos && moonLocalPos.lengthSq() > 1) {
        // Moon orbital camera looking from near the Moon across the Earth disk toward our racing vehicle
        _sRes.copy(_pA).sub(moonLocalPos);
        if (_sRes.lengthSq() < 1) _sRes.set(0, -1, 0);
        _sRes.normalize();
        const zoomStep = THREE.MathUtils.clamp((zoomDist - 120) * 0.35, -18, 80);
        _pC
          .copy(moonLocalPos)
          .addScaledVector(_sRes, 24 + zoomStep)
          .addScaledVector(_right, sinY * 32)
          .addScaledVector(_up, 12 + sinP * 24);
        _pB
          .copy(_pA)
          .addScaledVector(_horizFwd, 24);
      } else if (spec.flyBelowRoad && (cameraMode === 'high10km' || cameraMode === 'chase15m')) {
        // Fly BELOW the overhead flight-path road so the plane sits beneath the corridor and Earth is crystal-clear underneath!
        const zoomScale = zoomDist / DEFAULT_RACE_ZOOM;
        const closeFactor = cameraMode === 'chase15m' ? 0.65 : 1.0;
        const backDist = 34 * zoomScale * closeFactor * (boosting ? 1.06 : 1.0);
        // Stay cleanly below the overhead sky-road (at +camDrop) unless user zooms way out
        const rawUp = (cameraMode === 'chase15m' ? 2.4 : 3.4) * zoomScale;
        const highOverviewBlend = THREE.MathUtils.clamp((zoomDist - 110) / 140, 0, 1);
        const heightUp = THREE.MathUtils.lerp(
          Math.min(camDrop - 2.6, rawUp),
          zoomDist * 0.72,
          highOverviewBlend
        );
        const lookDownBias = THREE.MathUtils.lerp(-5.2, -2.0, highOverviewBlend);

        _pC
          .copy(_pA)
          .addScaledVector(_lookFwd, -backDist)
          .addScaledVector(_up, heightUp);
        _pB
          .copy(_pA)
          .addScaledVector(_lookFwd, 62)
          .addScaledVector(_up, lookDownBias + sinP * 16);
      } else if (cameraMode === 'high10km') {
        // Start height ~10 km equivalent: panoramic sightseeing view over continents & plane below
        const zoomScale = zoomDist / DEFAULT_RACE_ZOOM;
        const backDist = 48 * zoomScale * (boosting ? 1.06 : 1.0);
        const heightUp = (spec.isEclipseChase ? 24 : 31) * zoomScale;
        const lookAheadDist = 74;

        _pC
          .copy(_pA)
          .addScaledVector(_lookFwd, -backDist)
          .addScaledVector(_up, heightUp);
        _pB
          .copy(_pA)
          .addScaledVector(_lookFwd, lookAheadDist)
          .addScaledVector(_up, 1.5 + skyBias + sinP * 16);
      } else {
        // Smooth zoom-driven chase -> wide plane overview so player always knows where on the Earth Disk they are
        const overviewBlend = THREE.MathUtils.clamp(
          (zoomDist - 32) / 360,
          0,
          1
        );
        const backDist =
          THREE.MathUtils.lerp(zoomDist * 0.88, zoomDist * 0.44, overviewBlend) *
          (boosting ? 1.08 : 1.0);
        const heightUp = THREE.MathUtils.lerp(
          Math.max(11, zoomDist * 0.46),
          zoomDist * 0.92,
          overviewBlend
        );
        const lookAheadDist = THREE.MathUtils.lerp(56, 20, overviewBlend);
        const targetLift = THREE.MathUtils.lerp(1.4 + skyBias * (1 - overviewBlend), 0, overviewBlend);

        _pC
          .copy(_pA)
          .addScaledVector(_lookFwd, -backDist)
          .addScaledVector(_up, heightUp);
        _pB
          .copy(_pA)
          .addScaledVector(_lookFwd, lookAheadDist)
          .addScaledVector(_up, targetLift + sinP * 14);
      }

      if (!smoothCamInitialized) {
        smoothCamPos.copy(_pC);
        smoothCamLook.copy(_pB);
        smoothCamUp.copy(_up);
        smoothCamInitialized = true;
      } else {
        const clampedDt = THREE.MathUtils.clamp(dt, 0.001, 0.08);
        const posAlpha = 1 - Math.exp(-11 * clampedDt);
        const lookAlpha = 1 - Math.exp(-13 * clampedDt);
        smoothCamPos.lerp(_pC, posAlpha);
        smoothCamLook.lerp(_pB, lookAlpha);
        smoothCamUp.lerp(_up, posAlpha).normalize();
      }

      outPos.copy(smoothCamPos);
      outLookAt.copy(smoothCamLook);
      outUp.copy(smoothCamUp);
      return true;
    },

    getSnapshot() {
      const meta = getRaceTrackMeta(trackId);
      const player = racers[0];
      const playerProg = player?.progress ?? 0;

      // Sort standings
      const ranked = [...racers].sort((a, b) => {
        if (a.finishTimeSec !== null && b.finishTimeSec !== null) {
          return a.finishTimeSec - b.finishTimeSec;
        }
        if (a.finishTimeSec !== null) return -1;
        if (b.finishTimeSec !== null) return 1;
        return b.progress - a.progress;
      });
      const rankMap = new Map<string, number>();
      ranked.forEach((r, idx) => rankMap.set(r.id, idx + 1));
      const playerRank = rankMap.get('player') ?? 1;

      const opponents: RaceOpponentSnap[] = racers
        .filter((r) => !r.isPlayer)
        .map((r) => {
          const pt = samplePointAtProgress(r.progress);
          return {
            id: r.id,
            name: r.name,
            color: r.color,
            progress: r.progress,
            lat: pt.lat,
            lon: pt.lon,
            rank: rankMap.get(r.id) ?? 2,
          };
        });

      const nextCp =
        spec.checkpoints.find((c) => c.progress > playerProg) ??
        spec.checkpoints[spec.checkpoints.length - 1];
      const distToNextKm = nextCp
        ? Math.max(
            0,
            Math.round((nextCp.progress - playerProg) * spec.totalKm)
          )
        : 0;

      const recKey = makeRecordKey(trackId, spec.subRouteId, difficulty);
      const bestTimeSec = recordsByTrack[recKey] ?? null;

      const currentRegionLabel = describeGeoRegion(playerLat, playerLon);
      const firstCont = visibleContinents[0];
      const nearContList = firstCont
        ? `${firstCont.relativeDir}: ${firstCont.name} (${firstCont.distanceKm.toLocaleString('en-US')} km)`
        : currentRegionLabel;

      // Compute celestial Analemma / Solar Eclipse telemetry when racing sky corridors
      let eclipsePhaseFields: Partial<RaceSnapshot> = {};
      if (spec.trackId === 'eclipse-chase' && spec.eclipseUtcMs !== undefined) {
        const beforeMin = spec.eclipseSpanBeforeMin ?? 135;
        const afterMin = spec.eclipseSpanAfterMin ?? 105;
        const offsetMin = -beforeMin + playerProg * (beforeMin + afterMin);
        const syncMs = spec.eclipseUtcMs + offsetMin * 60000;
        const phaseInfo = computeEclipsePhaseInfo(offsetMin);
        const q = astro(syncMs);
        const fmt = formatSimUtc(syncMs);
        eclipsePhaseFields = {
          isPlaneRace: true,
          isEclipseChase: true,
          eclipseTitle: spec.eclipseTitle,
          eclipseDurationLabel: spec.eclipseDurationLabel,
          eclipsePhaseCode: phaseInfo.code,
          eclipsePhaseTitle: phaseInfo.title,
          eclipsePhaseDesc: phaseInfo.desc,
          eclipseOffsetMin: Math.round(offsetMin),
          eclipseUtcLabel: fmt.fullUtc,
          eclipseSunMoonSepDeg: Number((q.e / RAD_DEG).toFixed(2)),
          eclipseMoonIllumPct: Number((q.k * 100).toFixed(1)),
        };
      } else if (spec.trackId === 'analemma-africa' && spec.analemmaUtcHour !== undefined) {
        const todMs = Math.round(spec.analemmaUtcHour * 3600000);
        const yearStart = utcYearStartMs(2026);
        const dayIdx = 79 + playerProg * 365;
        const syncMs = yearStart + todMs + dayIdx * 864e5;
        const fmt = formatSimUtc(syncMs);
        eclipsePhaseFields = {
          isPlaneRace: true,
          isEclipseChase: false,
          analemmaUtcLabel: fmt.timeDisplay,
          analemmaDateLabel: fmt.dateDisplay,
        };
      }

      return {
        active,
        phase,
        trackId,
        trackName: spec.trackName,
        subRouteId: spec.subRouteId,
        subRoutes: meta.subRoutes,
        cameraMode,
        zoomDist: Math.round(zoomDist),
        isUnderside: Boolean(spec.isUnderside),
        difficulty,
        steerAssist,
        muted: audio.muted,
        paused,
        countdownNum,
        elapsedSec,
        targetTimeSec: spec.targetTimeSec,
        bestTimeSec,
        realRecordLabel: spec.realRecordLabel,
        dayRefLabel: spec.dayRefLabel,
        progress: playerProg,
        distanceTotalKm: spec.totalKm,
        distanceCoveredKm: Math.round(playerProg * spec.totalKm),
        speedKmh: playerSpeedKmh,
        avgSpeedKmh: playerAvgSpeedKmh,
        refSpeedKmh: spec.refSpeedKmh,
        boostPct: Math.round(boostPct),
        boosting,
        rank: playerRank,
        totalRacers: racers.length || 4,
        finishRank,
        isNewRecord,
        curLat: playerLat,
        curLon: playerLon,
        curAltM: playerAltM,
        isSeabedSection: playerIsSeabedSection || undefined,
        seabedRoadAltM: playerSeabedRoadAltM,
        headingDeg: Math.round(playerHeadingDeg),
        currentRegionLabel,
        nearbyContinentHint: nearContList,
        visibleContinents,
        nextCheckpointName: nextCp?.name ?? 'Finish Gate',
        nextCheckpointRegion: nextCp?.region ?? currentRegionLabel,
        nextCheckpointFact: nextCp?.fact ?? '',
        distanceToNextKm: distToNextKm,
        checkpointsPassed,
        totalCheckpoints: spec.checkpoints.length,
        lastPassedTitle,
        lastPassedFact,
        isPlaneRace: Boolean(spec.isPlaneRace),
        flyBelowRoad: Boolean(spec.flyBelowRoad),
        isRiverCurrent: Boolean(spec.isRiverCurrent),
        riverCurrentBoostPct: spec.isRiverCurrent ? playerCurrentBoostPct : undefined,
        ...eclipsePhaseFields,
        opponents,
        recordsByTrack: { ...recordsByTrack },
      };
    },

    dispose() {
      disposeVisuals();
    },
  };
}
