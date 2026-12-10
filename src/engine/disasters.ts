import * as THREE from 'three';
import { PACIFIC_RING_OF_FIRE_PATH } from '../data/disasters';
import { DisasterEvent, DisasterSnapshot } from '../types/earth';
import { DISK_RAD, morphNormal, morphPos, RAD_DEG } from './astronomy';
import { fetchLiveUsgsEarthquakes, getStaticVolcanoes } from './disasterData';

export interface DisasterSystem {
  group: THREE.Group;
  getSnapshot: () => DisasterSnapshot;
  getInteractiveMeshes: () => THREE.Object3D[];
  refreshLiveEarthquakes: (force?: boolean) => Promise<void>;
  setFilters: (opts: { ringOfFire?: boolean; earthquakes?: boolean; volcanoes?: boolean }) => void;
  selectEvent: (id: string | null) => DisasterEvent | null;
  setVisible: (visible: boolean) => void;
  step: (
    timeSec: number,
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    gK: number,
    gY: number
  ) => void;
  dispose: () => void;
}

function quakeColorForMag(mag: number): number {
  if (mag >= 7.0) return 0xf43f5e; // Vivid crimson
  if (mag >= 6.0) return 0xf97316; // Intense orange-red
  if (mag >= 5.2) return 0xf59e0b; // Amber-orange
  return 0xfacc15; // Bright seismic yellow
}

export function createDisasterSystem(onStateChange: () => void): DisasterSystem {
  const group = new THREE.Group();
  group.visible = false;

  const ringGroup = new THREE.Group();
  const eqGroup = new THREE.Group();
  const volGroup = new THREE.Group();
  group.add(ringGroup, eqGroup, volGroup);

  let status: DisasterSnapshot['status'] = 'idle';
  let lastUpdatedIso: string | null = null;
  let errorText: string | null = null;
  let showRingOfFire = true;
  let showEarthquakes = true;
  let showVolcanoes = true;
  let selectedId: string | null = null;
  let visible = false;

  let earthquakes: DisasterEvent[] = [];
  const volcanoes: DisasterEvent[] = getStaticVolcanoes();

  // Interpolate Pacific Ring of Fire dense samples along shortest-wrap lon
  const ringSamples: Array<{ lat: number; lon: number; sDisk: number }> = [];
  const subPerSeg = 14;
  for (let i = 0; i < PACIFIC_RING_OF_FIRE_PATH.length - 1; i++) {
    const [lon0, lat0] = PACIFIC_RING_OF_FIRE_PATH[i];
    const [rawLon1, lat1] = PACIFIC_RING_OF_FIRE_PATH[i + 1];
    const dLon = ((((rawLon1 - lon0) % 360) + 540) % 360) - 180;
    const count = i === PACIFIC_RING_OF_FIRE_PATH.length - 2 ? subPerSeg + 1 : subPerSeg;
    for (let s = 0; s < count; s++) {
      const u = s / subPerSeg;
      const lat = lat0 + (lat1 - lat0) * u;
      const lon = lon0 + dLon * u;
      const sDisk = ((90 - lat) / 180) * DISK_RAD;
      ringSamples.push({ lat, lon, sDisk });
    }
  }

  const ringPos = new Float32Array(ringSamples.length * 3);
  const ringGeo = new THREE.BufferGeometry();
  ringGeo.setAttribute('position', new THREE.BufferAttribute(ringPos, 3));
  const ringMat = new THREE.LineBasicMaterial({
    color: 0xff5a2a,
    transparent: true,
    opacity: 0.9,
  });
  const ringLine = new THREE.Line(ringGeo, ringMat);
  ringLine.frustumCulled = false;
  ringGroup.add(ringLine);

  const ringGlowPos = new Float32Array(ringSamples.length * 3);
  const ringGlowGeo = new THREE.BufferGeometry();
  ringGlowGeo.setAttribute('position', new THREE.BufferAttribute(ringGlowPos, 3));
  const ringGlowMat = new THREE.LineBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.45,
  });
  const ringGlowLine = new THREE.Line(ringGlowGeo, ringGlowMat);
  ringGlowLine.frustumCulled = false;
  ringGroup.add(ringGlowLine);

  // Shared Geometries for Earthquakes & Volcanoes (disposed on cleanup)
  const eqBeaconGeo = new THREE.OctahedronGeometry(4.2, 0);
  const eqRingGeo = new THREE.RingGeometry(4.6, 6.2, 24);
  eqRingGeo.rotateX(-Math.PI / 2);

  const volConeGeo = new THREE.ConeGeometry(4.4, 8.8, 7);
  volConeGeo.translate(0, 4.4, 0);
  const volCalderaGeo = new THREE.SphereGeometry(1.7, 10, 8);
  volCalderaGeo.translate(0, 8.9, 0);

  const selHaloGeo = new THREE.RingGeometry(8.5, 11.2, 32);
  selHaloGeo.rotateX(-Math.PI / 2);
  const selHaloMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.95,
    depthTest: false,
  });
  const selHalo = new THREE.Mesh(selHaloGeo, selHaloMat);
  selHalo.visible = false;
  selHalo.renderOrder = 12;
  group.add(selHalo);

  interface EqVisual {
    ev: DisasterEvent;
    root: THREE.Group;
    beacon: THREE.Mesh;
    shockRing: THREE.Mesh;
    shockMat: THREE.MeshBasicMaterial;
    beaconMat: THREE.MeshBasicMaterial;
    baseScale: number;
    phase: number;
  }

  interface VolVisual {
    ev: DisasterEvent;
    root: THREE.Group;
    cone: THREE.Mesh;
    caldera: THREE.Mesh;
    calderaMat: THREE.MeshBasicMaterial;
  }

  const eqVisuals: EqVisual[] = [];
  const volVisuals: VolVisual[] = [];
  let interactiveMeshes: THREE.Object3D[] = [];
  let lastMorphKey = '';

  const rebuildInteractiveList = () => {
    interactiveMeshes = [];
    if (showEarthquakes) {
      for (const q of eqVisuals) interactiveMeshes.push(q.beacon);
    }
    if (showVolcanoes) {
      for (const v of volVisuals) {
        interactiveMeshes.push(v.cone, v.caldera);
      }
    }
  };

  // Build static Volcano 3D symbols once
  const volConeMat = new THREE.MeshStandardMaterial({
    color: 0x3f2e26,
    emissive: 0x451a03,
    emissiveIntensity: 0.35,
    roughness: 0.85,
    metalness: 0.1,
  });
  for (const v of volcanoes) {
    const root = new THREE.Group();
    const cone = new THREE.Mesh(volConeGeo, volConeMat);
    cone.userData.disasterId = v.id;
    const calderaMat = new THREE.MeshBasicMaterial({
      color: v.ringOfFire ? 0xff4518 : 0xf97316,
    });
    const caldera = new THREE.Mesh(volCalderaGeo, calderaMat);
    caldera.userData.disasterId = v.id;
    root.add(cone, caldera);
    root.scale.setScalar(v.ringOfFire ? 1.05 : 0.9);
    volGroup.add(root);
    volVisuals.push({ ev: v, root, cone, caldera, calderaMat });
  }

  const rebuildEarthquakeMeshes = () => {
    for (const q of eqVisuals) {
      eqGroup.remove(q.root);
      q.beaconMat.dispose();
      q.shockMat.dispose();
    }
    eqVisuals.length = 0;

    for (let i = 0; i < earthquakes.length; i++) {
      const ev = earthquakes[i];
      const mag = ev.magnitude ?? 4.5;
      const colHex = quakeColorForMag(mag);
      const baseScale = THREE.MathUtils.clamp(0.55 + Math.max(0, mag - 4.3) * 0.48, 0.55, 2.25);

      const root = new THREE.Group();
      const beaconMat = new THREE.MeshBasicMaterial({ color: colHex });
      const beacon = new THREE.Mesh(eqBeaconGeo, beaconMat);
      beacon.position.y = 4.6;
      beacon.userData.disasterId = ev.id;

      const shockMat = new THREE.MeshBasicMaterial({
        color: colHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
      });
      const shockRing = new THREE.Mesh(eqRingGeo, shockMat);
      shockRing.position.y = 1.2;

      root.add(beacon, shockRing);
      root.scale.setScalar(baseScale);
      eqGroup.add(root);

      eqVisuals.push({
        ev,
        root,
        beacon,
        shockRing,
        shockMat,
        beaconMat,
        baseScale,
        phase: (i * 0.73) % (Math.PI * 2),
      });
    }

    lastMorphKey = '';
    rebuildInteractiveList();
  };

  rebuildInteractiveList();

  const _up = new THREE.Vector3(0, 1, 0);
  const _pos = new THREE.Vector3();
  const _norm = new THREE.Vector3();

  const updatePositions = (
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    gK: number,
    gY: number
  ) => {
    const key = `${uHS.toFixed(5)}|${gK.toFixed(6)}|${earthquakes.length}`;
    if (key === lastMorphKey) return;
    lastMorphKey = key;

    // Update Pacific Ring of Fire lines
    const rAttr = ringGeo.attributes.position as THREE.BufferAttribute;
    const gAttr = ringGlowGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < ringSamples.length; i++) {
      const sp = ringSamples[i];
      const rawG = sampleGroundM(sp.lon, sp.lat);
      const gM = Number.isFinite(rawG) ? Math.max(0, rawG) : 0;
      const h1 = gM * uHS + 2.8;
      const h2 = gM * uHS + 5.2;
      morphPos(sp.sDisk, sp.lon, h1, gK, gY, _pos);
      rAttr.setXYZ(i, _pos.x, _pos.y, _pos.z);
      morphPos(sp.sDisk, sp.lon, h2, gK, gY, _pos);
      gAttr.setXYZ(i, _pos.x, _pos.y, _pos.z);
    }
    rAttr.needsUpdate = true;
    gAttr.needsUpdate = true;
    ringGeo.computeBoundingSphere();
    ringGlowGeo.computeBoundingSphere();

    // Position Earthquakes
    for (const q of eqVisuals) {
      const rawG = sampleGroundM(q.ev.lon, q.ev.lat);
      const gM = Number.isFinite(rawG) ? Math.max(0, rawG) : 0;
      const sDisk = ((90 - q.ev.lat) / 180) * DISK_RAD;
      morphPos(sDisk, q.ev.lon, gM * uHS + 1.5, gK, gY, q.root.position);
      morphNormal(sDisk, q.ev.lon, gK, _norm);
      q.root.quaternion.setFromUnitVectors(_up, _norm);
    }

    // Position Volcanoes
    for (const v of volVisuals) {
      const rawG = sampleGroundM(v.ev.lon, v.ev.lat);
      const gM = Number.isFinite(rawG) ? Math.max(0, rawG) : 0;
      const sDisk = ((90 - v.ev.lat) / 180) * DISK_RAD;
      morphPos(sDisk, v.ev.lon, gM * uHS + 0.6, gK, gY, v.root.position);
      morphNormal(sDisk, v.ev.lon, gK, _norm);
      v.root.quaternion.setFromUnitVectors(_up, _norm);
    }

    void RAD_DEG;
  };

  let fetchInFlight = false;
  const refreshLiveEarthquakes = async (force = false) => {
    if (fetchInFlight) return;
    if (!force && status === 'live' && earthquakes.length > 0) return;
    fetchInFlight = true;
    status = 'loading';
    errorText = null;
    onStateChange();

    try {
      const list = await fetchLiveUsgsEarthquakes();
      earthquakes = list;
      status = 'live';
      lastUpdatedIso = new Date().toISOString();
      if (!selectedId && list.length > 0) {
        selectedId = list[0].id;
      }
      rebuildEarthquakeMeshes();
    } catch (err) {
      status = 'error';
      errorText = err instanceof Error ? err.message : 'Unable to reach USGS earthquake feed.';
    } finally {
      fetchInFlight = false;
      onStateChange();
    }
  };

  return {
    group,
    getSnapshot: () => ({
      status,
      lastUpdatedIso,
      errorText,
      showRingOfFire,
      showEarthquakes,
      showVolcanoes,
      selectedId,
      earthquakes,
      volcanoes,
    }),
    getInteractiveMeshes: () => (visible ? interactiveMeshes : []),
    refreshLiveEarthquakes,
    setFilters: (opts) => {
      if (opts.ringOfFire !== undefined) showRingOfFire = opts.ringOfFire;
      if (opts.earthquakes !== undefined) showEarthquakes = opts.earthquakes;
      if (opts.volcanoes !== undefined) showVolcanoes = opts.volcanoes;
      ringGroup.visible = showRingOfFire;
      eqGroup.visible = showEarthquakes;
      volGroup.visible = showVolcanoes;
      rebuildInteractiveList();
      onStateChange();
    },
    selectEvent: (id) => {
      selectedId = id;
      const found =
        earthquakes.find((e) => e.id === id) ?? volcanoes.find((v) => v.id === id) ?? null;
      onStateChange();
      return found;
    },
    setVisible: (v) => {
      visible = v;
      group.visible = v;
      ringGroup.visible = showRingOfFire;
      eqGroup.visible = showEarthquakes;
      volGroup.visible = showVolcanoes;
      if (v && status === 'idle') {
        void refreshLiveEarthquakes(false);
      }
    },
    step: (timeSec, sampleGroundM, uHS, gK, gY) => {
      if (!visible) return;
      updatePositions(sampleGroundM, uHS, gK, gY);

      for (const q of eqVisuals) {
        const wave = ((timeSec * 0.85 + q.phase) % 1);
        const ringScale = 0.85 + wave * 1.45;
        q.shockRing.scale.set(ringScale, 1, ringScale);
        q.shockMat.opacity = (1 - wave) * 0.88;
        q.beacon.rotation.y = timeSec * 1.1 + q.phase;
      }

      for (const v of volVisuals) {
        const glow = 0.65 + 0.35 * Math.sin(timeSec * 2.4 + v.ev.lon);
        v.caldera.scale.setScalar(0.85 + 0.25 * glow);
      }

      const sel =
        earthquakes.find((e) => e.id === selectedId) ??
        volcanoes.find((v) => v.id === selectedId) ??
        null;
      if (sel) {
        selHalo.visible = true;
        const rawG = sampleGroundM(sel.lon, sel.lat);
        const gM = Number.isFinite(rawG) ? Math.max(0, rawG) : 0;
        const sDisk = ((90 - sel.lat) / 180) * DISK_RAD;
        morphPos(sDisk, sel.lon, gM * uHS + 2.2, gK, gY, selHalo.position);
        morphNormal(sDisk, sel.lon, gK, _norm);
        selHalo.quaternion.setFromUnitVectors(_up, _norm);
        const pulse = 1.0 + 0.22 * Math.sin(timeSec * 4.0);
        selHalo.scale.set(pulse, 1, pulse);
      } else {
        selHalo.visible = false;
      }
    },
    dispose: () => {
      ringGeo.dispose();
      ringMat.dispose();
      ringGlowGeo.dispose();
      ringGlowMat.dispose();
      eqBeaconGeo.dispose();
      eqRingGeo.dispose();
      volConeGeo.dispose();
      volCalderaGeo.dispose();
      volConeMat.dispose();
      selHaloGeo.dispose();
      selHaloMat.dispose();
      for (const q of eqVisuals) {
        q.beaconMat.dispose();
        q.shockMat.dispose();
      }
      for (const v of volVisuals) {
        v.calderaMat.dispose();
      }
    },
  };
}
