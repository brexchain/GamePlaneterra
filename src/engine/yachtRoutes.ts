import * as THREE from 'three';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { WORLD_RECORD_YACHTS } from '../data/yachts';
import { YachtRoute, YachtSnapshot } from '../types/earth';
import { haversineKm, morphNormal, morphPos, RAD_DEG, sphDir } from './astronomy';

interface YachtSample {
  lat: number;
  lon: number;
  sDisk: number;
  cumKm: number;
  legIdx: number;
  legT: number;
}

interface BuiltYachtData {
  route: YachtRoute;
  samples: YachtSample[];
  totalKm: number;
  legCumKm: number[];
  line: Line2;
  lineGeo: LineGeometry;
  lineMat: LineMaterial;
  ptsArr: Float32Array;
  yachtGroup: THREE.Group;
  portBuoys: THREE.Group[];
}

export interface YachtPortAnchor {
  key: string;
  code: string;
  name: string;
  lat: number;
  lon: number;
  pos: THREE.Vector3;
}

export interface YachtSystem {
  group: THREE.Group;
  getStateSnapshot: () => YachtSnapshot;
  getActivePortAnchors: () => YachtPortAnchor[];
  selectRoute: (routeId: string) => void;
  setPlaying: (playing: boolean) => void;
  setSpeedMult: (speedMult: number) => void;
  setProgress: (t: number) => void;
  setBowView: (on: boolean) => void;
  step: (
    dt: number,
    timeSec: number,
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    gK: number,
    gY: number,
    flatOceans: boolean
  ) => void;
  getActiveBowTransform: (
    timeSec: number,
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    gK: number,
    gY: number,
    flatOceans: boolean,
    outPos: THREE.Vector3,
    outFwd: THREE.Vector3,
    outUp: THREE.Vector3
  ) => void;
  invalidateTracks: () => void;
  setVisible: (visible: boolean) => void;
  setResolution: (w: number, h: number) => void;
  dispose: () => void;
}

const _slerpRes = new THREE.Vector3();
const _slerpPerp = new THREE.Vector3();
const _slerpV1 = new THREE.Vector3();
const _slerpV2 = new THREE.Vector3();

function slerpSeaLonLat(
  lat1Deg: number,
  lon1Deg: number,
  lat2Deg: number,
  lon2Deg: number,
  t: number
): [number, number] {
  sphDir(lat1Deg, lon1Deg, _slerpV1);
  sphDir(lat2Deg, lon2Deg, _slerpV2);
  const dot = THREE.MathUtils.clamp(_slerpV1.dot(_slerpV2), -1, 1);
  const omega = Math.acos(dot);
  const sinO = Math.sin(omega);
  if (omega < 1e-4 || sinO < 1e-4) {
    _slerpRes.copy(_slerpV1).lerp(_slerpV2, t);
    if (_slerpRes.lengthSq() < 1e-8) {
      if (Math.abs(_slerpV1.y) < 0.9) {
        _slerpPerp.set(0, 1, 0).cross(_slerpV1).normalize();
      } else {
        _slerpPerp.set(1, 0, 0).cross(_slerpV1).normalize();
      }
      const ang = t * Math.PI;
      _slerpRes.copy(_slerpV1).multiplyScalar(Math.cos(ang)).addScaledVector(_slerpPerp, Math.sin(ang)).normalize();
    } else {
      _slerpRes.normalize();
    }
  } else {
    const w1 = Math.sin((1 - t) * omega) / sinO;
    const w2 = Math.sin(t * omega) / sinO;
    _slerpRes.copy(_slerpV1).multiplyScalar(w1).addScaledVector(_slerpV2, w2).normalize();
  }
  const lat = Math.asin(THREE.MathUtils.clamp(_slerpRes.y, -1, 1)) / RAD_DEG;
  const lon = Math.atan2(_slerpRes.x, _slerpRes.z) / RAD_DEG;
  return [lat, lon];
}

function createTrimaranYachtMesh(colorHex: string, isPrimary: boolean): THREE.Group {
  const g = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: colorHex,
    emissiveIntensity: 0.25,
    roughness: 0.3,
    metalness: 0.4,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.45,
    metalness: 0.6,
  });
  const sailMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: colorHex,
    emissiveIntensity: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.3,
  });
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.65,
  });

  // Main sleek trimaran hull pointing forward along +Z, sharp bowsprit extending to Z = +6.4
  const hullGeo = new THREE.ConeGeometry(0.95, 7.6, 6);
  hullGeo.rotateX(Math.PI / 2);
  hullGeo.scale(0.82, 0.55, 1);
  const mainHull = new THREE.Mesh(hullGeo, hullMat);
  mainHull.position.set(0, 0.38, 0.5);
  g.add(mainHull);

  // Extended carbon bowsprit at front (+Z) so front-of-boat animations look past the bowsprit!
  const spritGeo = new THREE.CylinderGeometry(0.08, 0.14, 3.2, 6);
  spritGeo.rotateX(Math.PI / 2);
  const sprit = new THREE.Mesh(spritGeo, carbonMat);
  sprit.position.set(0, 0.62, 4.9);
  g.add(sprit);

  // Port & Starboard Ama outriggers + crossbeams
  const amaGeo = new THREE.ConeGeometry(0.45, 5.2, 6);
  amaGeo.rotateX(Math.PI / 2);
  amaGeo.scale(0.7, 0.5, 1);
  const leftAma = new THREE.Mesh(amaGeo, hullMat);
  leftAma.position.set(-2.2, 0.28, -0.2);
  const rightAma = new THREE.Mesh(amaGeo.clone(), hullMat);
  rightAma.position.set(2.2, 0.28, -0.2);
  g.add(leftAma, rightAma);

  const beamGeo = new THREE.BoxGeometry(4.5, 0.16, 0.28);
  const fwdBeam = new THREE.Mesh(beamGeo, carbonMat);
  fwdBeam.position.set(0, 0.52, 1.1);
  const aftBeam = new THREE.Mesh(beamGeo.clone(), carbonMat);
  aftBeam.position.set(0, 0.52, -1.4);
  g.add(fwdBeam, aftBeam);

  // Tall carbon mast
  const mastGeo = new THREE.CylinderGeometry(0.11, 0.16, 7.6, 6);
  const mast = new THREE.Mesh(mastGeo, carbonMat);
  mast.position.set(0, 4.2, 0.4);
  g.add(mast);

  // Billowing Mainsail & Fore-Jib triangles
  const mainSailGeo = new THREE.BufferGeometry();
  mainSailGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([
        0, 1.1, 0.4,
        0, 7.8, 0.2,
        0.45, 1.3, -2.9,
      ]),
      3
    )
  );
  mainSailGeo.computeVertexNormals();
  const mainSail = new THREE.Mesh(mainSailGeo, sailMat);
  g.add(mainSail);

  const jibGeo = new THREE.BufferGeometry();
  jibGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([
        0, 0.72, 6.1,
        0, 7.1, 0.45,
        -0.35, 1.1, 0.85,
      ]),
      3
    )
  );
  jibGeo.computeVertexNormals();
  const jib = new THREE.Mesh(jibGeo, sailMat);
  g.add(jib);

  // White V-shaped ocean stern wake ribbon
  const wakeGeo = new THREE.BufferGeometry();
  wakeGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([
        0, 0.12, -2.2,
        -2.6, 0.12, -9.8,
        0, 0.12, -8.5,
        0, 0.12, -2.2,
        0, 0.12, -8.5,
        2.6, 0.12, -9.8,
      ]),
      3
    )
  );
  wakeGeo.computeVertexNormals();
  const wake = new THREE.Mesh(wakeGeo, wakeMat);
  g.add(wake);

  g.scale.setScalar(isPrimary ? 1.55 : 1.0);
  return g;
}

function createPortBuoyMarker(
  ringGeo: THREE.BufferGeometry,
  spireGeo: THREE.BufferGeometry,
  colorHex: string
): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex) });
  const topMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const ring = new THREE.Mesh(ringGeo, mat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.2;
  const spire = new THREE.Mesh(spireGeo, topMat);
  spire.position.y = 1.1;
  g.add(ring, spire);
  return g;
}

export function createYachtSystem(initialSampleGroundM: (lon: number, lat: number) => number): YachtSystem {
  const group = new THREE.Group();
  group.visible = false;
  const routes: BuiltYachtData[] = [];

  let activeRouteId = WORLD_RECORD_YACHTS[0].id;
  let playing = true;
  let speedMult = 1500;
  let progress = 0.08;
  let bowView = false;
  let visible = false;
  let resW = typeof window !== 'undefined' ? window.innerWidth : 1280;
  let resH = typeof window !== 'undefined' ? window.innerHeight : 720;

  const buoyRingGeo = new THREE.RingGeometry(1.1, 2.0, 12);
  const buoySpireGeo = new THREE.ConeGeometry(0.65, 2.0, 5);
  const _upRef = new THREE.Vector3(0, 1, 0);
  const _tmpNormal = new THREE.Vector3();

  for (let rIdx = 0; rIdx < WORLD_RECORD_YACHTS.length; rIdx++) {
    const route = WORLD_RECORD_YACHTS[rIdx];
    const samples: YachtSample[] = [];
    const legCumKm: number[] = [0];
    let cumKm = 0;

    const stepsPerLeg = 72;
    for (let i = 0; i < route.ports.length - 1; i++) {
      const a = route.ports[i];
      const b = route.ports[i + 1];
      const segKm = haversineKm(a.lat, a.lon, b.lat, b.lon);
      for (let s = 0; s < (i === route.ports.length - 2 ? stepsPerLeg + 1 : stepsPerLeg); s++) {
        const legT = s / stepsPerLeg;
        const [lat, lon] = slerpSeaLonLat(a.lat, a.lon, b.lat, b.lon, legT);
        const sDisk = ((90 - lat) / 180) * 1000;
        samples.push({
          lat,
          lon,
          sDisk,
          cumKm: cumKm + segKm * legT,
          legIdx: i,
          legT,
        });
      }
      cumKm += segKm;
      legCumKm.push(cumKm);
    }

    const ptsArr = new Float32Array(samples.length * 3);
    const lineGeo = new LineGeometry();
    lineGeo.setPositions(ptsArr);
    const lineMat = new LineMaterial({
      color: 0x000000,
      linewidth: rIdx === 0 ? 2.6 : 1.45,
      transparent: true,
      opacity: rIdx === 0 ? 0.94 : 0.34,
      depthWrite: false,
    });
    lineMat.resolution.set(resW, resH);
    const line = new Line2(lineGeo, lineMat);
    line.frustumCulled = false;
    line.renderOrder = 4;
    group.add(line);

    const portBuoys: THREE.Group[] = [];
    for (let p = 0; p < route.ports.length; p++) {
      const buoy = createPortBuoyMarker(buoyRingGeo, buoySpireGeo, route.color);
      group.add(buoy);
      portBuoys.push(buoy);
    }

    const yachtGroup = createTrimaranYachtMesh(route.color, rIdx === 0);
    group.add(yachtGroup);

    routes.push({
      route,
      samples,
      totalKm: cumKm,
      legCumKm,
      line,
      lineGeo,
      lineMat,
      ptsArr,
      yachtGroup,
      portBuoys,
    });
  }

  const seaSurfaceUnits = (
    lon: number,
    lat: number,
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    flatOceans: boolean
  ) => {
    const rawG = sampleGroundM(lon, lat);
    const gM = Number.isFinite(rawG) ? rawG : 0;
    const baseM = flatOceans ? Math.max(gM, 0) : Math.max(gM, 0);
    return baseM * uHS + 1.15;
  };

  const sampleRouteAtProgress = (
    b: BuiltYachtData,
    tNorm: number,
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    gK: number,
    gY: number,
    flatOceans: boolean,
    outPos = new THREE.Vector3(),
    outUp = new THREE.Vector3()
  ) => {
    const t = ((tNorm % 1) + 1) % 1;
    const targetKm = t * b.totalKm;
    let legIdx = 0;
    while (legIdx < b.route.ports.length - 2 && b.legCumKm[legIdx + 1] < targetKm) {
      legIdx++;
    }
    const legStart = b.legCumKm[legIdx];
    const legSpan = Math.max(1, b.legCumKm[legIdx + 1] - legStart);
    const legT = THREE.MathUtils.clamp((targetKm - legStart) / legSpan, 0, 1);

    const pA = b.route.ports[legIdx];
    const pB = b.route.ports[legIdx + 1];
    const [lat, lon] = slerpSeaLonLat(pA.lat, pA.lon, pB.lat, pB.lon, legT);
    const sDisk = ((90 - lat) / 180) * 1000;
    const hUnits = seaSurfaceUnits(lon, lat, sampleGroundM, uHS, flatOceans);

    morphPos(sDisk, lon, hUnits, gK, gY, outPos);
    morphNormal(sDisk, lon, gK, outUp);

    return { lat, lon, legIdx, legT, pA, pB };
  };

  const tmpPosA = new THREE.Vector3();
  const tmpPosB = new THREE.Vector3();
  const tmpUp = new THREE.Vector3();
  const tmpFwd = new THREE.Vector3();
  const tmpTarget = new THREE.Vector3();

  let lastRebuildKey = '';

  const updateTracks = (
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    gK: number,
    gY: number,
    flatOceans: boolean
  ) => {
    const key = `${activeRouteId}|${uHS.toFixed(5)}|${gK.toFixed(6)}|${flatOceans ? 1 : 0}`;
    if (key === lastRebuildKey) return;
    lastRebuildKey = key;

    for (const b of routes) {
      const isAct = b.route.id === activeRouteId;
      b.lineMat.linewidth = isAct ? 2.6 : 1.45;
      b.lineMat.opacity = isAct ? 0.94 : 0.34;

      for (let i = 0; i < b.samples.length; i++) {
        const sp = b.samples[i];
        const hU = seaSurfaceUnits(sp.lon, sp.lat, sampleGroundM, uHS, flatOceans);
        morphPos(sp.sDisk, sp.lon, hU, gK, gY, tmpPosA);
        b.ptsArr[i * 3] = tmpPosA.x;
        b.ptsArr[i * 3 + 1] = tmpPosA.y;
        b.ptsArr[i * 3 + 2] = tmpPosA.z;
      }
      b.lineGeo.setPositions(b.ptsArr);
      b.line.computeLineDistances();
      b.lineGeo.computeBoundingSphere();

      for (let p = 0; p < b.route.ports.length; p++) {
        const port = b.route.ports[p];
        const sDisk = ((90 - port.lat) / 180) * 1000;
        const hU = seaSurfaceUnits(port.lon, port.lat, sampleGroundM, uHS, flatOceans);
        morphPos(sDisk, port.lon, hU, gK, gY, tmpPosA);
        morphNormal(sDisk, port.lon, gK, _tmpNormal);
        b.portBuoys[p].position.copy(tmpPosA);
        b.portBuoys[p].quaternion.setFromUnitVectors(_upRef, _tmpNormal);
        b.portBuoys[p].scale.setScalar(isAct ? 1.35 : 0.78);
      }

      b.yachtGroup.scale.setScalar(isAct ? 1.65 : 0.95);
    }
  };

  const step = (
    dt: number,
    timeSec: number,
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    gK: number,
    gY: number,
    flatOceans: boolean
  ) => {
    if (!visible) return;
    updateTracks(sampleGroundM, uHS, gK, gY, flatOceans);

    const active = routes.find((r) => r.route.id === activeRouteId) ?? routes[0];
    if (playing) {
      const kmPerHour = active.route.avgKnots * 1.852;
      const deltaKm = (kmPerHour / 3600) * speedMult * dt;
      progress = (progress + deltaKm / Math.max(1, active.totalKm)) % 1;
    }

    for (let i = 0; i < routes.length; i++) {
      const b = routes[i];
      const t = b.route.id === activeRouteId ? progress : (progress + i * 0.19) % 1;
      sampleRouteAtProgress(b, t, sampleGroundM, uHS, gK, gY, flatOceans, tmpPosA, tmpUp);
      sampleRouteAtProgress(b, (t + 0.0022) % 1, sampleGroundM, uHS, gK, gY, flatOceans, tmpPosB);

      tmpFwd.copy(tmpPosB).sub(tmpPosA);
      if (tmpFwd.lengthSq() < 1e-6) tmpFwd.set(0, 0, 1);
      else tmpFwd.normalize();

      const wavePitch = Math.sin(timeSec * 2.1 + i * 1.7) * 0.05;
      const waveRoll = Math.sin(timeSec * 1.45 + i * 2.3) * 0.08;

      b.yachtGroup.position.copy(tmpPosA);
      tmpTarget.copy(tmpPosA).add(tmpFwd);
      b.yachtGroup.up.copy(tmpUp);
      b.yachtGroup.lookAt(tmpTarget);
      b.yachtGroup.rotateX(wavePitch);
      b.yachtGroup.rotateZ(waveRoll);
    }
  };

  updateTracks(initialSampleGroundM, 101 / 20015, 0, 0, false);

  return {
    group,
    getStateSnapshot: () => {
      const b = routes.find((r) => r.route.id === activeRouteId) ?? routes[0];
      const cur = sampleRouteAtProgress(b, progress, initialSampleGroundM, 1, 0, 0, false);
      const next = sampleRouteAtProgress(b, (progress + 0.002) % 1, initialSampleGroundM, 1, 0, 0, false);
      const dLon = (next.lon - cur.lon) * RAD_DEG;
      const lat1 = cur.lat * RAD_DEG;
      const lat2 = next.lat * RAD_DEG;
      const y = Math.sin(dLon) * Math.cos(lat2);
      const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
      const headingDeg = ((Math.atan2(y, x) / RAD_DEG) + 360) % 360;
      const totalNm = Math.round(b.totalKm / 1.852);

      return {
        activeRouteId: b.route.id,
        playing,
        speedMult,
        progress,
        bowView,
        curLat: cur.lat,
        curLon: cur.lon,
        curKnots: playing ? b.route.avgKnots : 0,
        headingDeg: Math.round(headingDeg),
        legIndex: cur.legIdx,
        legLabel: `${cur.pA.code} → ${cur.pB.code}`,
        totalNm,
        sailedNm: Math.round(progress * totalNm),
      };
    },
    getActivePortAnchors: () => {
      const b = routes.find((r) => r.route.id === activeRouteId) ?? routes[0];
      return b.route.ports.map((pt) => ({
        key: `${b.route.id}:${pt.code}`,
        code: pt.code,
        name: pt.name,
        lat: pt.lat,
        lon: pt.lon,
        pos: b.portBuoys[b.route.ports.indexOf(pt)].position,
      }));
    },
    selectRoute: (id) => {
      if (WORLD_RECORD_YACHTS.some((r) => r.id === id)) {
        activeRouteId = id;
        progress = 0.03;
        lastRebuildKey = '';
      }
    },
    setPlaying: (p) => {
      playing = p;
    },
    setSpeedMult: (s) => {
      speedMult = s;
    },
    setProgress: (t) => {
      progress = THREE.MathUtils.clamp(t, 0, 0.9999);
    },
    setBowView: (on) => {
      bowView = on;
    },
    step,
    getActiveBowTransform: (timeSec, sampleGroundM, uHS, gK, gY, flatOceans, outPos, outFwd, outUp) => {
      const b = routes.find((r) => r.route.id === activeRouteId) ?? routes[0];
      sampleRouteAtProgress(b, progress, sampleGroundM, uHS, gK, gY, flatOceans, outPos, outUp);
      sampleRouteAtProgress(b, (progress + 0.0025) % 1, sampleGroundM, uHS, gK, gY, flatOceans, tmpPosB);
      outFwd.copy(tmpPosB).sub(outPos);
      if (outFwd.lengthSq() < 1e-6) outFwd.set(0, 0, 1);
      else outFwd.normalize();

      // Apply subtle front-of-boat wave pitch along outFwd
      const wavePitch = Math.sin(timeSec * 2.1) * 0.025;
      outFwd.addScaledVector(outUp, wavePitch).normalize();
    },
    invalidateTracks: () => {
      lastRebuildKey = '';
    },
    setVisible: (v) => {
      visible = v;
      group.visible = v;
    },
    setResolution: (w, h) => {
      resW = Math.max(1, w);
      resH = Math.max(1, h);
      for (const b of routes) {
        b.lineMat.resolution.set(resW, resH);
      }
    },
    dispose: () => {
      buoyRingGeo.dispose();
      buoySpireGeo.dispose();
      for (const b of routes) {
        b.lineGeo.dispose();
        b.lineMat.dispose();
        for (const buoy of b.portBuoys) {
          buoy.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              (obj.material as THREE.Material).dispose();
            }
          });
        }
        b.yachtGroup.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            (obj.material as THREE.Material).dispose();
          }
        });
      }
    },
  };
}
