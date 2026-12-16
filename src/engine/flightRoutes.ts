import * as THREE from 'three';
import { COMMERCIAL_FLIGHTS } from '../data/flights';
import { FlightRoute, FlightSnapshot } from '../types/earth';
import { haversineKm, lonLatToPlaneXY, morphNormal, morphPos, RAD_DEG, sphDir } from './astronomy';

interface LegSample {
  lat: number;
  lon: number;
  sDisk: number;
  cumKm: number;
  legIdx: number;
  legT: number;
}

interface BuiltRouteData {
  route: FlightRoute;
  samples: LegSample[];
  totalKm: number;
  legCumKm: number[];
  line: THREE.Line;
  chordLine: THREE.Line | null;
  planeGroup: THREE.Group;
  stopBeacons: THREE.Group[];
}

export interface FlightStopAnchor {
  key: string;
  iata: string;
  city: string;
  lat: number;
  lon: number;
  pos: THREE.Vector3;
}

export interface FlightSystem {
  group: THREE.Group;
  getStateSnapshot: (sampleGroundM: (lon: number, lat: number) => number) => FlightSnapshot;
  getActiveStopAnchors: () => FlightStopAnchor[];
  selectRoute: (routeId: string) => void;
  setPlaying: (playing: boolean) => void;
  setSpeedMult: (speedMult: number) => void;
  setProgress: (t: number) => void;
  setExaggeratedAlt: (exag: boolean) => void;
  setCockpitView: (on: boolean) => void;
  step: (
    dt: number,
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    gK: number,
    gY: number,
    gm: number
  ) => void;
  getActiveCockpitTransform: (
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    gK: number,
    gY: number,
    outPos: THREE.Vector3,
    outFwd: THREE.Vector3,
    outUp: THREE.Vector3
  ) => void;
  invalidateArcs: () => void;
  setVisible: (visible: boolean) => void;
  dispose: () => void;
}

const _slerpRes = new THREE.Vector3();
const _slerpPerp = new THREE.Vector3();
const _slerpV1 = new THREE.Vector3();
const _slerpV2 = new THREE.Vector3();

function slerpLonLat(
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

function evalSwirlRouteLonLat(
  lat1Deg: number,
  lon1Deg: number,
  lat2Deg: number,
  lon2Deg: number,
  legT: number
): [number, number] {
  const [baseLat, baseLon] = slerpLonLat(lat1Deg, lon1Deg, lat2Deg, lon2Deg, legT);

  // Smooth helical SID departure climb (legT in [0, 0.16]) and STAR approach spiral ([0.84, 1])
  // so planes spiral gently upward/downward instead of diving/climbing vertically at 90 degrees.
  let offsetEastKm = 0;
  let offsetNorthKm = 0;
  const climbSpan = 0.16;
  const maxSwirlRadiusKm = 135;

  if (legT > 0 && legT < climbSpan) {
    const u = legT / climbSpan;
    const env = Math.sin(u * Math.PI);
    const theta = u * Math.PI * 2.5;
    const r = maxSwirlRadiusKm * env;
    offsetEastKm = r * Math.sin(theta);
    offsetNorthKm = r * Math.cos(theta);
  } else if (legT > 1 - climbSpan && legT < 1) {
    const v = (legT - (1 - climbSpan)) / climbSpan;
    const env = Math.sin(v * Math.PI);
    const theta = -v * Math.PI * 2.5;
    const r = maxSwirlRadiusKm * env;
    offsetEastKm = r * Math.sin(theta);
    offsetNorthKm = r * Math.cos(theta);
  }

  if (offsetEastKm === 0 && offsetNorthKm === 0) {
    return [baseLat, baseLon];
  }

  const dLat = offsetNorthKm / 111.32;
  const cosLat = Math.max(0.18, Math.cos(baseLat * RAD_DEG));
  const dLon = offsetEastKm / (111.32 * cosLat);
  const lat = THREE.MathUtils.clamp(baseLat + dLat, -89.4, 89.4);
  const lon = ((((baseLon + dLon) + 180) % 360) + 360) % 360 - 180;
  return [lat, lon];
}

function smoothstep01(x: number): number {
  const c = THREE.MathUtils.clamp(x, 0, 1);
  return c * c * (3 - 2 * c);
}

export function createJetMesh(colorHex: string, isPrimary: boolean): THREE.Group {
  const g = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({
    color: isPrimary ? 0xf8fafc : colorHex,
    emissive: colorHex,
    emissiveIntensity: isPrimary ? 0.55 : 0.35,
    roughness: 0.3,
    metalness: 0.45,
  });
  const accentMat = new THREE.MeshBasicMaterial({
    color: colorHex,
  });

  // Fuselage pointing forward along +Z
  const bodyGeo = new THREE.ConeGeometry(1.15, 7.2, 8);
  bodyGeo.rotateX(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, mainMat);
  g.add(body);

  // Swept delta wing
  const wingShape = new THREE.BufferGeometry();
  const wVerts = new Float32Array([
    0, 0, 1.5,
    -5.4, 0, -2.1,
    0, 0, -1.5,
    0, 0, 1.5,
    0, 0, -1.5,
    5.4, 0, -2.1,
  ]);
  wingShape.setAttribute('position', new THREE.BufferAttribute(wVerts, 3));
  wingShape.computeVertexNormals();
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: colorHex,
    emissiveIntensity: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.35,
  });
  const wings = new THREE.Mesh(wingShape, wingMat);
  g.add(wings);

  // Vertical tail stabilizer
  const tailGeo = new THREE.BufferGeometry();
  const tVerts = new Float32Array([
    0, 0, -1.6,
    0, 2.2, -3.2,
    0, 0, -3.4,
  ]);
  tailGeo.setAttribute('position', new THREE.BufferAttribute(tVerts, 3));
  tailGeo.computeVertexNormals();
  const tail = new THREE.Mesh(tailGeo, accentMat);
  g.add(tail);

  const scale = isPrimary ? 1.55 : 1.05;
  g.scale.setScalar(scale);
  return g;
}

function createAirportMarker(
  runwayGeo: THREE.BufferGeometry,
  crossGeo: THREE.BufferGeometry,
  towerGeo: THREE.BufferGeometry,
  beaconGeo: THREE.BufferGeometry,
  colorHex: string
): THREE.Group {
  const g = new THREE.Group();
  const padMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const stripeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex) });
  const towerMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

  // Main tarmac strip + crossed taxiway
  const rwy = new THREE.Mesh(runwayGeo, padMat);
  rwy.position.y = 0.14;
  g.add(rwy);

  const stripe = new THREE.Mesh(crossGeo, stripeMat);
  stripe.position.y = 0.24;
  stripe.rotation.y = Math.PI * 0.34;
  g.add(stripe);

  // Slender control tower spire + glowing beacon tip (no bulky sphere!)
  const tower = new THREE.Mesh(towerGeo, towerMat);
  tower.position.set(1.3, 1.35, -0.7);
  g.add(tower);

  const cab = new THREE.Mesh(beaconGeo, stripeMat);
  cab.position.set(1.3, 2.7, -0.7);
  g.add(cab);

  return g;
}

export function createFlightSystem(initialSampleGroundM: (lon: number, lat: number) => number): FlightSystem {
  const group = new THREE.Group();
  const routes: BuiltRouteData[] = [];

  let activeRouteId = COMMERCIAL_FLIGHTS[0].id;
  let playing = true;
  let speedMult = 1000;
  let progress = 0.18;
  let cockpitView = false;
  let exaggeratedAlt = true;
  let visible = true;

  // Crisp low-profile airport marker shared geometries (replaces bulky spheres)
  const runwayGeo = new THREE.BoxGeometry(1.1, 0.28, 4.4);
  const crossGeo = new THREE.BoxGeometry(0.7, 0.22, 3.2);
  const towerGeo = new THREE.CylinderGeometry(0.22, 0.38, 2.6, 6);
  const beaconGeo = new THREE.CylinderGeometry(0.55, 0.36, 0.55, 6);
  const _upRef = new THREE.Vector3(0, 1, 0);
  const _tmpNormal = new THREE.Vector3();

  for (let rIdx = 0; rIdx < COMMERCIAL_FLIGHTS.length; rIdx++) {
    const route = COMMERCIAL_FLIGHTS[rIdx];
    const samples: LegSample[] = [];
    const legCumKm: number[] = [0];
    let cumKm = 0;

    const stepsPerLeg = 96;
    for (let i = 0; i < route.stops.length - 1; i++) {
      const a = route.stops[i];
      const b = route.stops[i + 1];
      const segKm = haversineKm(a.lat, a.lon, b.lat, b.lon);
      for (let s = 0; s < (i === route.stops.length - 2 ? stepsPerLeg + 1 : stepsPerLeg); s++) {
        const legT = s / stepsPerLeg;
        const [lat, lon] = evalSwirlRouteLonLat(a.lat, a.lon, b.lat, b.lon, legT);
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

    const linePos = new Float32Array(samples.length * 3);
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(route.color),
      transparent: true,
      opacity: rIdx === 0 ? 0.94 : 0.42,
    });
    const line = new THREE.Line(lineGeo, lineMat);
    line.frustumCulled = false;
    group.add(line);

    // Flat-disk straight chord overlay (shown gently for the active route on Flat Disk)
    const chordSteps = (route.stops.length - 1) * 20 + 1;
    const chordPos = new Float32Array(chordSteps * 3);
    const chordGeo = new THREE.BufferGeometry();
    chordGeo.setAttribute('position', new THREE.BufferAttribute(chordPos, 3));
    const chordMat = new THREE.LineDashedMaterial({
      color: 0xffffff,
      dashSize: 12,
      gapSize: 8,
      transparent: true,
      opacity: 0.48,
    });
    const chordLine = new THREE.Line(chordGeo, chordMat);
    chordLine.frustumCulled = false;
    group.add(chordLine);

    const stopBeacons: THREE.Group[] = [];
    for (let s = 0; s < route.stops.length; s++) {
      const m = createAirportMarker(runwayGeo, crossGeo, towerGeo, beaconGeo, route.color);
      group.add(m);
      stopBeacons.push(m);
    }

    const planeGroup = createJetMesh(route.color, rIdx === 0);
    group.add(planeGroup);

    routes.push({
      route,
      samples,
      totalKm: cumKm,
      legCumKm,
      line,
      chordLine,
      planeGroup,
      stopBeacons,
    });
  }

  const evalHeightUnits = (
    route: FlightRoute,
    lon: number,
    lat: number,
    legT: number,
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    exag: boolean
  ): { hUnits: number; altM: number } => {
    const rawG = sampleGroundM(lon, lat);
    const gM = Number.isFinite(rawG) ? Math.max(0, rawG) : 0;
    const gUnits = gM * uHS;
    const climbEnv = smoothstep01(legT / 0.16);
    const descEnv = smoothstep01((1 - legT) / 0.16);
    const env = Math.min(climbEnv, descEnv);

    // Accurate reported troposphere altitude (~10,800–12,500 m, climbing from runway altitude)
    const realAltM = gM + 120 + Math.max(0, route.cruiseAltM - gM - 120) * env;

    // Decouple aircraft visual altitude from 500x mountain exaggeration so planes never shoot 290 units (~5800 km) straight up.
    if (!exag) {
      const trueTropoUnits = (route.cruiseAltM / 1000) * 1.15;
      const hUnits = Math.max(gUnits + 1.8, 1.4 + trueTropoUnits * env + gUnits * 0.25 * (1 - env));
      return {
        hUnits,
        altM: Math.round(realAltM),
      };
    }

    const sinArc = Math.max(0, Math.sin(legT * Math.PI));
    const exagArcUnits = 2.0 + 36.0 * Math.pow(sinArc, 0.72) + (route.cruiseAltM / 1000) * 0.5 * env;
    const hUnits = Math.max(gUnits + 3.0, gUnits * (1 - env * 0.55) + exagArcUnits);
    return {
      hUnits,
      altM: Math.round(realAltM),
    };
  };

  const sampleRouteAtProgress = (
    b: BuiltRouteData,
    tNorm: number,
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    gK: number,
    gY: number,
    outPos = new THREE.Vector3(),
    outUp = new THREE.Vector3()
  ) => {
    const t = ((tNorm % 1) + 1) % 1;
    const targetKm = t * b.totalKm;
    let legIdx = 0;
    while (legIdx < b.route.stops.length - 2 && b.legCumKm[legIdx + 1] < targetKm) {
      legIdx++;
    }
    const legStart = b.legCumKm[legIdx];
    const legSpan = Math.max(1, b.legCumKm[legIdx + 1] - legStart);
    const legT = THREE.MathUtils.clamp((targetKm - legStart) / legSpan, 0, 1);

    const sA = b.route.stops[legIdx];
    const sB = b.route.stops[legIdx + 1];
    const [lat, lon] = evalSwirlRouteLonLat(sA.lat, sA.lon, sB.lat, sB.lon, legT);
    const sDisk = ((90 - lat) / 180) * 1000;
    const { hUnits, altM } = evalHeightUnits(b.route, lon, lat, legT, sampleGroundM, uHS, exaggeratedAlt);

    morphPos(sDisk, lon, hUnits, gK, gY, outPos);
    morphNormal(sDisk, lon, gK, outUp);

    return { lat, lon, altM, legIdx, legT, legSpanKm: legSpan, sA, sB };
  };

  const tmpPosPrev = new THREE.Vector3();
  const tmpPosA = new THREE.Vector3();
  const tmpPosB = new THREE.Vector3();
  const tmpUp = new THREE.Vector3();
  const tmpFwdPrev = new THREE.Vector3();
  const tmpFwd = new THREE.Vector3();
  const tmpRight = new THREE.Vector3();
  const tmpTurnDelta = new THREE.Vector3();
  const tmpTarget = new THREE.Vector3();

  let lastRebuildKey = '';

  const updateArcGeometries = (
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    gK: number,
    gY: number,
    gm: number
  ) => {
    const key = `${activeRouteId}|${uHS.toFixed(5)}|${gK.toFixed(6)}|${exaggeratedAlt ? 1 : 0}|${gm < 0.08 ? 1 : 0}`;
    if (key === lastRebuildKey) return;
    lastRebuildKey = key;

    for (const b of routes) {
      const isAct = b.route.id === activeRouteId;
      (b.line.material as THREE.LineBasicMaterial).opacity = isAct ? 0.95 : 0.35;

      const attr = b.line.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < b.samples.length; i++) {
        const sp = b.samples[i];
        const { hUnits } = evalHeightUnits(
          b.route,
          sp.lon,
          sp.lat,
          sp.legT,
          sampleGroundM,
          uHS,
          exaggeratedAlt
        );
        morphPos(sp.sDisk, sp.lon, hUnits, gK, gY, tmpPosA);
        attr.setXYZ(i, tmpPosA.x, tmpPosA.y, tmpPosA.z);
      }
      attr.needsUpdate = true;
      b.line.geometry.computeBoundingSphere();

      for (let s = 0; s < b.route.stops.length; s++) {
        const stop = b.route.stops[s];
        const rawG = sampleGroundM(stop.lon, stop.lat);
        const gM = Number.isFinite(rawG) ? Math.max(0, rawG) : 0;
        const sDisk = ((90 - stop.lat) / 180) * 1000;
        morphPos(sDisk, stop.lon, gM * uHS + 0.55, gK, gY, tmpPosA);
        morphNormal(sDisk, stop.lon, gK, _tmpNormal);
        const beacon = b.stopBeacons[s];
        beacon.position.copy(tmpPosA);
        beacon.quaternion.setFromUnitVectors(_upRef, _tmpNormal);
        beacon.scale.setScalar(isAct ? 1.45 : 0.85);
      }

      if (b.chordLine) {
        b.chordLine.visible = isAct && gm < 0.08;
        if (b.chordLine.visible) {
          const cAttr = b.chordLine.geometry.attributes.position as THREE.BufferAttribute;
          let idx = 0;
          for (let i = 0; i < b.route.stops.length - 1; i++) {
            const stA = b.route.stops[i];
            const stB = b.route.stops[i + 1];
            const [ax, ay] = lonLatToPlaneXY(stA.lon, stA.lat);
            const [bx, by] = lonLatToPlaneXY(stB.lon, stB.lat);
            for (let s = 0; s < (i === b.route.stops.length - 2 ? 21 : 20); s++) {
              const lt = s / 20;
              const px = ax + (bx - ax) * lt;
              const py = ay + (by - ay) * lt;
              const r = Math.min(1, Math.hypot(px, py) / 1000);
              const cLat = 90 - 180 * r;
              const cLon = Math.atan2(px, -py) / RAD_DEG;
              const rawG = sampleGroundM(cLon, cLat);
              const gM = Number.isFinite(rawG) ? Math.max(0, rawG) : 0;
              const sinLt = Math.max(0, Math.sin(lt * Math.PI));
              const hU = Math.max(gM * uHS + 2.2, exaggeratedAlt ? 34 * Math.pow(sinLt, 0.75) + 6 : 8);
              cAttr.setXYZ(idx++, px, hU, -py);
            }
          }
          cAttr.needsUpdate = true;
          b.chordLine.geometry.computeBoundingSphere();
          b.chordLine.computeLineDistances();
        }
      }

      b.planeGroup.scale.setScalar(isAct ? 1.65 : 0.95);
    }
  };

  const step = (
    dt: number,
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    gK: number,
    gY: number,
    gm: number
  ) => {
    if (!visible) return;
    updateArcGeometries(sampleGroundM, uHS, gK, gY, gm);

    const active = routes.find((r) => r.route.id === activeRouteId) ?? routes[0];
    if (playing) {
      const deltaKm = (active.route.cruiseKmh / 3600) * speedMult * dt;
      progress = (progress + deltaKm / Math.max(1, active.totalKm)) % 1;
    }

    for (let i = 0; i < routes.length; i++) {
      const b = routes[i];
      const t = b.route.id === activeRouteId ? progress : (progress + i * 0.137) % 1;
      sampleRouteAtProgress(b, (t - 0.0018 + 1) % 1, sampleGroundM, uHS, gK, gY, tmpPosPrev);
      sampleRouteAtProgress(b, t, sampleGroundM, uHS, gK, gY, tmpPosA, tmpUp);
      sampleRouteAtProgress(b, (t + 0.0018) % 1, sampleGroundM, uHS, gK, gY, tmpPosB);

      tmpFwdPrev.copy(tmpPosA).sub(tmpPosPrev);
      if (tmpFwdPrev.lengthSq() < 1e-6) tmpFwdPrev.set(0, 0, 1);
      else tmpFwdPrev.normalize();

      tmpFwd.copy(tmpPosB).sub(tmpPosA);
      if (tmpFwd.lengthSq() < 1e-6) tmpFwd.set(0, 0, 1);
      else tmpFwd.normalize();

      tmpRight.crossVectors(tmpUp, tmpFwd).normalize();
      tmpTurnDelta.copy(tmpFwd).sub(tmpFwdPrev);
      const bankAngle = THREE.MathUtils.clamp(-tmpTurnDelta.dot(tmpRight) * 3.8, -0.45, 0.45);

      b.planeGroup.position.copy(tmpPosA);
      tmpTarget.copy(tmpPosA).add(tmpFwd);
      b.planeGroup.up.copy(tmpUp);
      b.planeGroup.lookAt(tmpTarget);
      b.planeGroup.rotateZ(bankAngle);
    }
  };

  updateArcGeometries(initialSampleGroundM, 500 / 20015, 0, 0, 0);

  return {
    group,
    getStateSnapshot: (sampleGroundM) => {
      const b = routes.find((r) => r.route.id === activeRouteId) ?? routes[0];
      const cur = sampleRouteAtProgress(b, progress, sampleGroundM, 1, 0, 0);
      const next = sampleRouteAtProgress(b, (progress + 0.002) % 1, sampleGroundM, 1, 0, 0);
      const dLon = (next.lon - cur.lon) * RAD_DEG;
      const lat1 = cur.lat * RAD_DEG;
      const lat2 = next.lat * RAD_DEG;
      const y = Math.sin(dLon) * Math.cos(lat2);
      const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
      const headingDeg = ((Math.atan2(y, x) / RAD_DEG) + 360) % 360;

      return {
        activeRouteId: b.route.id,
        playing,
        speedMult,
        progress,
        cockpitView,
        exaggeratedAlt,
        curLat: cur.lat,
        curLon: cur.lon,
        curAltM: cur.altM,
        curSpeedKmh: playing ? b.route.cruiseKmh : 0,
        headingDeg: Math.round(headingDeg),
        legIndex: cur.legIdx,
        legLabel: `${cur.sA.iata} → ${cur.sB.iata}`,
        totalKm: Math.round(b.totalKm),
        flownKm: Math.round(progress * b.totalKm),
      };
    },
    getActiveStopAnchors: () => {
      const b = routes.find((r) => r.route.id === activeRouteId) ?? routes[0];
      return b.route.stops.map((st, idx) => ({
        key: `${b.route.id}:${st.iata}`,
        iata: st.iata,
        city: st.city,
        lat: st.lat,
        lon: st.lon,
        pos: b.stopBeacons[idx].position,
      }));
    },
    selectRoute: (id) => {
      if (COMMERCIAL_FLIGHTS.some((f) => f.id === id)) {
        activeRouteId = id;
        progress = 0.02;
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
    setExaggeratedAlt: (ex) => {
      exaggeratedAlt = ex;
      lastRebuildKey = '';
    },
    setCockpitView: (on) => {
      cockpitView = on;
    },
    step,
    getActiveCockpitTransform: (sampleGroundM, uHS, gK, gY, outPos, outFwd, outUp) => {
      const b = routes.find((r) => r.route.id === activeRouteId) ?? routes[0];
      sampleRouteAtProgress(b, progress, sampleGroundM, uHS, gK, gY, outPos, outUp);
      sampleRouteAtProgress(b, (progress + 0.0025) % 1, sampleGroundM, uHS, gK, gY, tmpPosB);
      outFwd.copy(tmpPosB).sub(outPos);
      if (outFwd.lengthSq() < 1e-6) outFwd.set(0, 0, 1);
      else outFwd.normalize();
    },
    invalidateArcs: () => {
      lastRebuildKey = '';
    },
    setVisible: (v) => {
      visible = v;
      group.visible = v;
    },
    dispose: () => {
      runwayGeo.dispose();
      crossGeo.dispose();
      towerGeo.dispose();
      beaconGeo.dispose();
      for (const b of routes) {
        b.line.geometry.dispose();
        (b.line.material as THREE.Material).dispose();
        if (b.chordLine) {
          b.chordLine.geometry.dispose();
          (b.chordLine.material as THREE.Material).dispose();
        }
        for (const grp of b.stopBeacons) {
          grp.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              (obj.material as THREE.Material).dispose();
            }
          });
        }
        b.planeGroup.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            (obj.material as THREE.Material).dispose();
          }
        });
      }
    },
  };
}
