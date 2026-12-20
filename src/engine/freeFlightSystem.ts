import * as THREE from 'three';
import {
  AIRCRAFT_BY_ID,
  FREE_FLIGHT_BADGES,
  FREE_FLIGHT_QUESTS,
  QUEST_BY_ID,
  getNextUndiscoveredQuest,
} from '../data/flightCatalog';
import {
  FreeFlightAircraftId,
  FreeFlightBadgeId,
  FreeFlightCameraMode,
  FreeFlightProgress,
  FreeFlightSnapshot,
} from '../types/earth';
import { AircraftRig, buildAircraftRig } from './aircraftMeshes';
import {
  DISK_RAD,
  RAD_DEG,
  haversineKm,
} from './astronomy';

/** Exact 3D flat-disk coordinates matching EarthEngine morphPos / gpos (z = +r cos lon). */
function diskGeoToXZ(lon: number, lat: number): [number, number] {
  const r = ((90 - lat) / 180) * DISK_RAD;
  return [r * Math.sin(lon * RAD_DEG), r * Math.cos(lon * RAD_DEG)];
}

function diskXZToGeo(px: number, pz: number): [number, number] {
  const r = Math.hypot(px, pz);
  const lat = 90 - (r / DISK_RAD) * 180;
  const lon = r < 1e-5 ? 0 : Math.atan2(px, pz) / RAD_DEG;
  return [lon, Math.max(-89.95, Math.min(89.95, lat))];
}
import { FlightAudioEngine } from './flightAudio';
import {
  loadFreeFlightProgress,
  recordAircraftUsed,
  recordBellyCamUsed,
  recordFlightTelemetryMilestones,
  recordLandmarkDiscovery,
  saveFreeFlightProgress,
} from './flightProgress';

const TRAIL_POINTS = 48;

export interface FreeFlightInputState {
  steer: number; // -1 left .. +1 right
  pitch: number; // -1 descend .. +1 climb
  throttleDelta: number; // -1 brake .. +1 accelerate
  boost: boolean;
}

export interface FreeFlightSystem {
  group: THREE.Group;
  isActive: () => boolean;
  start: (opts?: { lat?: number; lon?: number; headingDeg?: number; aircraftId?: FreeFlightAircraftId }) => void;
  stop: () => void;
  setPaused: (paused: boolean) => void;
  togglePause: () => boolean;
  isPaused: () => boolean;
  getAircraftLocalPos: (out: THREE.Vector3) => THREE.Vector3;
  setAircraft: (id: FreeFlightAircraftId) => void;
  setCameraMode: (mode: FreeFlightCameraMode) => void;
  cycleCameraMode: () => FreeFlightCameraMode;
  setQuest: (questId: string) => void;
  advanceNextQuest: () => void;
  setMuted: (muted: boolean) => void;
  setThrottle: (t01: number) => void;
  setSpeedScale: (mult: number) => void;
  setGeoOptions: (opts: {
    showBorders?: boolean;
    showRivers?: boolean;
    showCityBars?: boolean;
    showGeoLabels?: boolean;
  }) => void;
  setInput: (input: Partial<FreeFlightInputState>) => void;
  launchNearQuest: (questId: string) => void;
  launchNearPoint: (lat: number, lon: number) => void;
  addLookOffset: (dYaw: number, dPitch: number) => void;
  adjustZoom: (factor: number) => void;
  resetLook: () => void;
  clearLastDiscovery: () => void;
  resetProgress: () => void;
  getProgress: () => FreeFlightProgress;
  getSnapshot: () => FreeFlightSnapshot;
  step: (
    dt: number,
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number
  ) => void;
  getCameraTransform: (
    outPos: THREE.Vector3,
    outLook: THREE.Vector3,
    outUp: THREE.Vector3
  ) => { fov: number };
  dispose: () => void;
}

function normalizeDeg(d: number): number {
  return ((d % 360) + 360) % 360;
}

function computeBearingDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const [x1, z1] = diskGeoToXZ(lon1, lat1);
  const [x2, z2] = diskGeoToXZ(lon2, lat2);
  const dx = x2 - x1;
  const dz = z2 - z1;
  return normalizeDeg(Math.atan2(dx, -dz) / RAD_DEG);
}

/**
 * Convert altitude (meters above datum) into Three.js vertical world units on the disk.
 * Gently exaggerates low altitudes so kids can clearly see peaks & coastlines beneath them.
 */
function altToSceneY(altM: number, groundM: number, uHS: number): number {
  const groundY = Math.max(0, groundM * uHS);
  const aglM = Math.max(0, altM - Math.max(0, groundM));
  // Smooth nonlinear scale: keeps Heli/Cessna low & intimate while Shuttle climbs high into orbit
  const unitHeight = Math.min(260, (aglM / 1000) * 1.4 + Math.pow(aglM / 1000, 0.72) * 1.85);
  return groundY + Math.max(2.2, unitHeight);
}

export function createFreeFlightSystem(onNotify?: () => void): FreeFlightSystem {
  const group = new THREE.Group();
  group.name = 'GTAiroplane6Group';
  group.visible = false;

  const progress = loadFreeFlightProgress();
  const audio = new FlightAudioEngine();
  audio.setMuted(progress.muted);

  const aircraftHolder = new THREE.Group();
  group.add(aircraftHolder);

  const rigs = new Map<FreeFlightAircraftId, AircraftRig>();
  const getOrCreateRig = (id: FreeFlightAircraftId): AircraftRig => {
    const existing = rigs.get(id);
    if (existing) return existing;
    const built = buildAircraftRig(id);
    rigs.set(id, built);
    aircraftHolder.add(built.root);
    return built;
  };

  let active = false;
  let paused = false;
  let aircraftId: FreeFlightAircraftId = progress.selectedAircraftId;
  let cameraMode: FreeFlightCameraMode = 'chase';
  let activeQuestId = QUEST_BY_ID[progress.activeQuestId] ? progress.activeQuestId : 'union-glacier';

  // Plane-of-Inertia spatial position (x, z in disk units where radius <= DISK_RAD)
  let posX = 0;
  let posZ = 220;
  let curLat = 30;
  let curLon = 31;
  let headingDeg = 0; // 0° points toward -Z
  let bankDeg = 0;
  let pitchDeg = 0;
  let altM = AIRCRAFT_BY_ID[aircraftId].defaultAltM;
  let targetAltM: number | null = null;
  let groundAltM = 0;
  let speedKmh = AIRCRAFT_BY_ID[aircraftId].cruiseSpeedKmh;
  let speedScale = 1;
  let throttle = 0.65;
  let sceneY = 22;
  let showBorders = true;
  let showRivers = true;
  let showCityBars = true;
  let showGeoLabels = true;
  let lookYaw = 0;
  let lookPitch = 0;
  let zoomFactor = 1;

  const input: FreeFlightInputState = {
    steer: 0,
    pitch: 0,
    throttleDelta: 0,
    boost: false,
  };

  let discoveryNonce = 0;
  let lastDiscovery: FreeFlightSnapshot['lastDiscovery'] = null;
  let discoveryCooldown = 0;
  let milestoneAcc = 0;

  // 3D Quest Beacon (light column + rotating ring + ground target ring)
  const beaconGroup = new THREE.Group();
  beaconGroup.name = 'QuestBeacon';
  const beamGeo = new THREE.CylinderGeometry(3.2, 6.5, 220, 16, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.position.y = 110;
  beaconGroup.add(beamMesh);

  const ringGeo = new THREE.TorusGeometry(13, 1.15, 10, 36);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.9,
  });
  const ringTop = new THREE.Mesh(ringGeo, ringMat);
  ringTop.rotation.x = Math.PI / 2;
  ringTop.position.y = 26;
  beaconGroup.add(ringTop);

  const groundRingGeo = new THREE.RingGeometry(18, 23, 40);
  const groundRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const groundRing = new THREE.Mesh(groundRingGeo, groundRingMat);
  groundRing.rotation.x = -Math.PI / 2;
  groundRing.position.y = 1.6;
  beaconGroup.add(groundRing);

  group.add(beaconGroup);

  // Dynamic contrail / exhaust ribbon
  const trailPositions = new Float32Array(TRAIL_POINTS * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  const trailMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.6,
  });
  const trailLine = new THREE.Line(trailGeo, trailMat);
  trailLine.frustumCulled = false;
  group.add(trailLine);
  let trailAcc = 0;

  const syncVisibleRig = () => {
    const activeRig = getOrCreateRig(aircraftId);
    for (const [id, rig] of rigs.entries()) {
      rig.root.visible = id === aircraftId;
    }
    const spec = AIRCRAFT_BY_ID[aircraftId];
    trailMat.color.set(spec.accentHex);
    return activeRig;
  };

  const resetTrail = (x: number, y: number, z: number) => {
    for (let i = 0; i < TRAIL_POINTS; i++) {
      trailPositions[i * 3] = x;
      trailPositions[i * 3 + 1] = y;
      trailPositions[i * 3 + 2] = z;
    }
    trailGeo.attributes.position.needsUpdate = true;
  };

  const syncBeaconPosition = (timeSec: number, uHS: number) => {
    const quest = QUEST_BY_ID[activeQuestId] ?? FREE_FLIGHT_QUESTS[0];
    const [bx, bz] = diskGeoToXZ(quest.lon, quest.lat);
    beaconGroup.position.set(bx, Math.max(0.5, uHS * 1000 * 0.05), bz);
    ringTop.position.y = 22 + Math.sin(timeSec * 2.4) * 5;
    ringTop.rotation.z = timeSec * 1.4;
    const pulse = 1 + Math.sin(timeSec * 3.1) * 0.14;
    groundRing.scale.setScalar(pulse);
    beamMat.opacity = 0.18 + Math.sin(timeSec * 2.2) * 0.06;
  };

  const placeAtGeo = (lat: number, lon: number, hDeg?: number) => {
    const [x, z] = diskGeoToXZ(lon, lat);
    posX = x;
    posZ = z;
    curLat = lat;
    curLon = lon;
    if (typeof hDeg === 'number' && Number.isFinite(hDeg)) {
      headingDeg = normalizeDeg(hDeg);
    }
    const quest = QUEST_BY_ID[activeQuestId] ?? FREE_FLIGHT_QUESTS[0];
    if (hDeg === undefined) {
      headingDeg = computeBearingDeg(curLat, curLon, quest.lat, quest.lon);
    }
    aircraftHolder.position.set(posX, sceneY, posZ);
    resetTrail(posX, sceneY, posZ);
  };

  // Smooth camera state
  const camPosSmoothed = new THREE.Vector3(0, 40, 260);
  const camLookSmoothed = new THREE.Vector3(0, 22, 220);
  let camSnapNeeded = true;
  let elapsedSec = 0;

  syncVisibleRig();

  const applyDiscovery = (questId: string) => {
    const quest = QUEST_BY_ID[questId];
    if (!quest) return;
    const res = recordLandmarkDiscovery(progress, quest);
    discoveryNonce += 1;
    lastDiscovery = {
      landmarkId: quest.id,
      nonce: discoveryNonce,
      isNew: res.isNew,
      xpGained: res.xpGained,
      newlyUnlockedBadges: res.newlyUnlockedBadges,
    };
    audio.playDiscoveryChime();
    discoveryCooldown = 8;
    onNotify?.();
  };

  return {
    group,
    isActive: () => active,
    start(opts) {
      active = true;
      paused = false;
      group.visible = true;
      if (opts?.aircraftId) {
        aircraftId = opts.aircraftId;
        recordAircraftUsed(progress, aircraftId);
      }
      const spec = AIRCRAFT_BY_ID[aircraftId];
      syncVisibleRig();
      altM = Math.max(spec.minAltM, spec.defaultAltM);
      targetAltM = null;
      speedKmh = spec.cruiseSpeedKmh;
      throttle = spec.hoverCapable ? 0.55 : 0.65;
      bankDeg = 0;
      pitchDeg = 0;
      lookYaw = 0;
      lookPitch = 0;
      zoomFactor = 1;
      const startLat = opts?.lat ?? curLat;
      const startLon = opts?.lon ?? curLon;
      sceneY = altToSceneY(altM, groundAltM, 0.004);
      placeAtGeo(startLat, startLon, opts?.headingDeg);
      camSnapNeeded = true;
      audio.setActive(true, aircraftId);
      onNotify?.();
    },
    stop() {
      if (!active) return;
      active = false;
      paused = false;
      group.visible = false;
      input.steer = 0;
      input.pitch = 0;
      input.throttleDelta = 0;
      input.boost = false;
      audio.setActive(false);
      onNotify?.();
    },
    setPaused(nextPaused) {
      if (!active || paused === nextPaused) return;
      paused = nextPaused;
      if (paused) {
        aircraftHolder.visible = true;
        audio.setActive(false);
      } else {
        camSnapNeeded = true;
        audio.setActive(true, aircraftId);
      }
      onNotify?.();
    },
    togglePause() {
      const next = !paused;
      this.setPaused(next);
      return next;
    },
    isPaused: () => paused,
    getAircraftLocalPos(out) {
      return out.set(posX, sceneY, posZ);
    },
    setAircraft(id) {
      if (id === aircraftId) return;
      const prevSpec = AIRCRAFT_BY_ID[aircraftId];
      const normSpeed =
        prevSpec.maxSpeedKmh > prevSpec.minSpeedKmh
          ? THREE.MathUtils.clamp(
              (speedKmh - prevSpec.minSpeedKmh) / (prevSpec.maxSpeedKmh - prevSpec.minSpeedKmh),
              0,
              1
            )
          : 0.5;
      aircraftId = id;
      const newSpec = AIRCRAFT_BY_ID[id];
      speedKmh = THREE.MathUtils.lerp(newSpec.minSpeedKmh, newSpec.maxSpeedKmh, Math.max(0.35, normSpeed));
      // Smoothly fly to the new aircraft's signature view altitude (e.g. Cessna low, Shuttle orbital)
      targetAltM = THREE.MathUtils.clamp(
        Math.max(Math.max(0, groundAltM) + newSpec.minAltM, newSpec.defaultAltM),
        newSpec.minAltM,
        newSpec.maxAltM
      );
      syncVisibleRig();
      const newlyUnlocked = recordAircraftUsed(progress, id);
      if (newlyUnlocked.length > 0) {
        discoveryNonce += 1;
        lastDiscovery = {
          landmarkId: activeQuestId,
          nonce: discoveryNonce,
          isNew: false,
          xpGained: 0,
          newlyUnlockedBadges: newlyUnlocked,
        };
        audio.playDiscoveryChime();
      }
      audio.setAircraft(id);
      onNotify?.();
    },
    setCameraMode(mode) {
      cameraMode = mode;
      if (mode === 'belly') {
        const newlyUnlocked = recordBellyCamUsed(progress);
        if (newlyUnlocked.length > 0) {
          discoveryNonce += 1;
          lastDiscovery = {
            landmarkId: activeQuestId,
            nonce: discoveryNonce,
            isNew: false,
            xpGained: 0,
            newlyUnlockedBadges: newlyUnlocked,
          };
          audio.playDiscoveryChime();
        }
      }
      onNotify?.();
    },
    cycleCameraMode() {
      const order: FreeFlightCameraMode[] = ['chase', 'cockpit', 'belly', 'overhead'];
      const next = order[(order.indexOf(cameraMode) + 1) % order.length];
      this.setCameraMode(next);
      return next;
    },
    addLookOffset(dYaw, dPitch) {
      lookYaw = THREE.MathUtils.clamp(lookYaw + dYaw, -2.6, 2.6);
      lookPitch = THREE.MathUtils.clamp(lookPitch + dPitch, -0.65, 1.05);
    },
    adjustZoom(factor) {
      zoomFactor = THREE.MathUtils.clamp(zoomFactor * factor, 0.38, 3.2);
    },
    resetLook() {
      lookYaw = 0;
      lookPitch = 0;
      zoomFactor = 1;
      camSnapNeeded = true;
    },
    setQuest(questId) {
      if (!QUEST_BY_ID[questId]) return;
      activeQuestId = questId;
      progress.activeQuestId = questId;
      saveFreeFlightProgress(progress);
      onNotify?.();
    },
    advanceNextQuest() {
      const next = getNextUndiscoveredQuest(progress.discoveredIds, activeQuestId);
      activeQuestId = next.id;
      progress.activeQuestId = next.id;
      saveFreeFlightProgress(progress);
      lastDiscovery = null;
      onNotify?.();
    },
    setMuted(muted) {
      progress.muted = muted;
      audio.setMuted(muted);
      saveFreeFlightProgress(progress);
      onNotify?.();
    },
    setThrottle(t01) {
      throttle = THREE.MathUtils.clamp(t01, 0, 1);
    },
    setSpeedScale(mult) {
      speedScale = THREE.MathUtils.clamp(mult, 0.5, 6);
      onNotify?.();
    },
    setGeoOptions(opts) {
      if (opts.showBorders !== undefined) showBorders = opts.showBorders;
      if (opts.showRivers !== undefined) showRivers = opts.showRivers;
      if (opts.showCityBars !== undefined) showCityBars = opts.showCityBars;
      if (opts.showGeoLabels !== undefined) showGeoLabels = opts.showGeoLabels;
      onNotify?.();
    },
    setInput(next) {
      if (next.steer !== undefined) input.steer = next.steer;
      if (next.pitch !== undefined) input.pitch = next.pitch;
      if (next.throttleDelta !== undefined) input.throttleDelta = next.throttleDelta;
      if (next.boost !== undefined) input.boost = next.boost;
    },
    launchNearQuest(questId) {
      const quest = QUEST_BY_ID[questId] ?? FREE_FLIGHT_QUESTS[0];
      activeQuestId = quest.id;
      progress.activeQuestId = quest.id;
      saveFreeFlightProgress(progress);
      // Spawn facing straight at the landmark so kids get an exciting approach!
      const [qx, qz] = diskGeoToXZ(quest.lon, quest.lat);
      const offsetUnits = 48;
      const angle = Math.atan2(qz, qx) + 0.35;
      const sx = THREE.MathUtils.clamp(qx + Math.cos(angle) * offsetUnits, -DISK_RAD * 0.94, DISK_RAD * 0.94);
      const sz = THREE.MathUtils.clamp(qz + Math.sin(angle) * offsetUnits, -DISK_RAD * 0.94, DISK_RAD * 0.94);
      const [sLon, sLat] = diskXZToGeo(sx, sz);
      const headingToTarget = computeBearingDeg(sLat, sLon, quest.lat, quest.lon);
      this.start({
        lat: sLat,
        lon: sLon,
        headingDeg: headingToTarget,
        aircraftId: active ? aircraftId : quest.recommendedAircraft,
      });
    },
    launchNearPoint(lat, lon) {
      const [qx, qz] = diskGeoToXZ(lon, lat);
      const offsetUnits = 42;
      const angle = Math.atan2(qz, qx) + 0.35;
      const sx = THREE.MathUtils.clamp(qx + Math.cos(angle) * offsetUnits, -DISK_RAD * 0.94, DISK_RAD * 0.94);
      const sz = THREE.MathUtils.clamp(qz + Math.sin(angle) * offsetUnits, -DISK_RAD * 0.94, DISK_RAD * 0.94);
      const [sLon, sLat] = diskXZToGeo(sx, sz);
      const headingToTarget = computeBearingDeg(sLat, sLon, lat, lon);
      this.start({
        lat: sLat,
        lon: sLon,
        headingDeg: headingToTarget,
        aircraftId,
      });
    },
    clearLastDiscovery() {
      lastDiscovery = null;
      onNotify?.();
    },
    resetProgress() {
      progress.xp = 0;
      progress.discoveredIds = [];
      progress.unlockedBadgeIds = [];
      progress.usedAircraftIds = [aircraftId];
      progress.usedBellyCam = false;
      progress.maxSpeedKmh = 0;
      progress.maxAltKm = 0;
      saveFreeFlightProgress(progress);
      lastDiscovery = null;
      onNotify?.();
    },
    getProgress: () => progress,
    getSnapshot(): FreeFlightSnapshot {
      const quest = QUEST_BY_ID[activeQuestId] ?? FREE_FLIGHT_QUESTS[0];
      const distKm = haversineKm(curLat, curLon, quest.lat, quest.lon);
      const bearingDeg = computeBearingDeg(curLat, curLon, quest.lat, quest.lon);
      return {
        active,
        paused,
        aircraftId,
        cameraMode,
        curLat,
        curLon,
        headingDeg,
        bankDeg,
        pitchDeg,
        altM,
        groundAltM,
        aglM: Math.max(0, altM - Math.max(0, groundAltM)),
        speedKmh,
        speedScale,
        throttle,
        boosting: input.boost,
        muted: progress.muted,
        showBorders,
        showRivers,
        showCityBars,
        showGeoLabels,
        activeQuestId: quest.id,
        targetName: quest.shortName,
        targetLat: quest.lat,
        targetLon: quest.lon,
        targetDistanceKm: distKm,
        targetBearingDeg: bearingDeg,
        discoveredCount: progress.discoveredIds.length,
        totalQuests: FREE_FLIGHT_QUESTS.length,
        xp: progress.xp,
        unlockedBadgeCount: progress.unlockedBadgeIds.length,
        totalBadges: FREE_FLIGHT_BADGES.length,
        lastDiscovery,
      };
    },
    step(dt, sampleGroundM, uHS) {
      if (!active) return;
      const clampedDt = Math.min(0.05, Math.max(0.001, dt));
      elapsedSec += clampedDt;
      if (paused) {
        // Keep quest beacon gently animating while user inspects the map freely
        syncBeaconPosition(elapsedSec, uHS);
        aircraftHolder.visible = true;
        return;
      }
      if (discoveryCooldown > 0) discoveryCooldown -= clampedDt;

      const spec = AIRCRAFT_BY_ID[aircraftId];

      // Throttle adjustments
      if (Math.abs(input.throttleDelta) > 0.01) {
        throttle = THREE.MathUtils.clamp(throttle + input.throttleDelta * 0.65 * clampedDt, 0, 1);
      }

      // Target airspeed with forgiving arcade acceleration
      const baseTargetSpeed = THREE.MathUtils.lerp(spec.minSpeedKmh, spec.maxSpeedKmh, throttle);
      const targetSpeed = input.boost ? spec.boostSpeedKmh : baseTargetSpeed;
      speedKmh = THREE.MathUtils.lerp(speedKmh, targetSpeed, clampedDt * (input.boost ? 3.8 : 2.6));

      // Yaw & roll dynamics
      const turnInput = THREE.MathUtils.clamp(input.steer, -1, 1);
      headingDeg = normalizeDeg(headingDeg + turnInput * spec.turnRateDegS * clampedDt);
      const targetBank = spec.hoverCapable ? -turnInput * 16 : -turnInput * 36;
      bankDeg = THREE.MathUtils.lerp(bankDeg, targetBank, clampedDt * 5.2);

      // Pitch & climb dynamics (manual input overrides automatic aircraft altitude glide)
      const pitchInput = THREE.MathUtils.clamp(input.pitch, -1, 1);
      if (Math.abs(pitchInput) > 0.01) {
        targetAltM = null;
        altM = THREE.MathUtils.clamp(
          altM + pitchInput * spec.climbRateMs * (input.boost ? 1.55 : 1) * clampedDt,
          spec.minAltM,
          spec.maxAltM
        );
      } else if (targetAltM !== null) {
        const nextAlt = THREE.MathUtils.lerp(altM, targetAltM, 1 - Math.exp(-3.4 * clampedDt));
        if (Math.abs(nextAlt - targetAltM) < Math.max(25, targetAltM * 0.01)) {
          altM = targetAltM;
          targetAltM = null;
        } else {
          altM = nextAlt;
        }
      }

      // Move forward across the Plane of Inertia with exhilarating arcade speeds!
      // On the 2000-unit disk (Europe ~180u, Australia ~220u, Atlantic ~300u):
      // Cessna ~7-14 u/s | Heli 0-13 u/s | Airliner ~22-38 u/s | Fighter ~52-130 u/s | Shuttle ~115-280 u/s
      const baseSpeedPerSec =
        aircraftId === 'cessna'
          ? (speedKmh / 220) * 14
          : aircraftId === 'helicopter'
            ? (speedKmh / 240) * 13
            : aircraftId === 'airliner'
              ? (speedKmh / 880) * 32
              : aircraftId === 'fighter'
                ? (speedKmh / 1850) * 62
                : (speedKmh / 4200) * 115;
      const speedUnitsPerSec = Math.min(340, baseSpeedPerSec * speedScale);
      const hRad = headingDeg * RAD_DEG;
      const fwdX = Math.sin(hRad);
      const fwdZ = -Math.cos(hRad);
      posX += fwdX * speedUnitsPerSec * clampedDt;
      posZ += fwdZ * speedUnitsPerSec * clampedDt;

      // Soft rim boundary so kids bounce smoothly back inland instead of flying off the map
      const rFromCenter = Math.hypot(posX, posZ);
      const maxR = DISK_RAD * 0.965;
      if (rFromCenter > maxR) {
        const s = maxR / rFromCenter;
        posX *= s;
        posZ *= s;
        // Gently turn inward
        const inwardDeg = normalizeDeg(Math.atan2(-posX, posZ) / RAD_DEG);
        const diff = ((inwardDeg - headingDeg + 540) % 360) - 180;
        headingDeg = normalizeDeg(headingDeg + diff * clampedDt * 2.2);
      }

      const [nextLon, nextLat] = diskXZToGeo(posX, posZ);
      curLon = nextLon;
      curLat = nextLat;

      groundAltM = sampleGroundM(curLon, curLat);
      if (altM < Math.max(0, groundAltM) + spec.minAltM) {
        altM = Math.max(0, groundAltM) + spec.minAltM;
      }

      sceneY = altToSceneY(altM, groundAltM, uHS);
      const targetPitch = spec.hoverCapable
        ? THREE.MathUtils.clamp(throttle * 12 - pitchInput * 10, -14, 18)
        : pitchInput * 22;
      pitchDeg = THREE.MathUtils.lerp(pitchDeg, targetPitch, clampedDt * 5.0);

      // Update 3D aircraft rig transform
      aircraftHolder.position.set(posX, sceneY, posZ);
      // Local aircraft forward is +Z; headingDeg 0 = -Z so rotateY = Math.PI - hRad
      aircraftHolder.rotation.order = 'YXZ';
      aircraftHolder.rotation.y = Math.PI - hRad;
      aircraftHolder.rotation.x = -pitchDeg * RAD_DEG;
      aircraftHolder.rotation.z = bankDeg * RAD_DEG;

      // Animate propellers, helicopter rotors, and exhaust glow plumes
      const rig = getOrCreateRig(aircraftId);
      const spinSpeed = 14 + (speedKmh / Math.max(100, spec.maxSpeedKmh)) * 22;
      for (const p of rig.propellers) p.rotation.z += clampedDt * spinSpeed;
      for (const r of rig.rotors) r.rotation.y += clampedDt * 18;
      for (const tr of rig.tailRotors) tr.rotation.x += clampedDt * 28;
      const exhaustScale = input.boost ? 1.85 : 0.65 + throttle * 0.7;
      for (const ex of rig.exhausts) {
        ex.scale.set(1, exhaustScale * (0.92 + Math.sin(elapsedSec * 42) * 0.1), 1);
      }

      // Contrail ribbon update
      trailAcc += clampedDt;
      if (trailAcc >= 0.045) {
        trailAcc = 0;
        for (let i = TRAIL_POINTS - 1; i > 0; i--) {
          trailPositions[i * 3] = trailPositions[(i - 1) * 3];
          trailPositions[i * 3 + 1] = trailPositions[(i - 1) * 3 + 1];
          trailPositions[i * 3 + 2] = trailPositions[(i - 1) * 3 + 2];
        }
        trailPositions[0] = posX - fwdX * 4;
        trailPositions[1] = sceneY;
        trailPositions[2] = posZ - fwdZ * 4;
        trailGeo.attributes.position.needsUpdate = true;
      }

      syncBeaconPosition(elapsedSec, uHS);

      // Update Web Audio engine voice
      const speedNorm =
        spec.maxSpeedKmh > 0 ? THREE.MathUtils.clamp(speedKmh / spec.maxSpeedKmh, 0, 1.4) : 0.5;
      audio.updateTelemetry(speedNorm, input.boost);

      // Milestone badge checks (Speed Demon / Space Cadet)
      milestoneAcc += clampedDt;
      if (milestoneAcc > 0.4) {
        milestoneAcc = 0;
        const unlocked = recordFlightTelemetryMilestones(progress, speedKmh, altM / 1000);
        if (unlocked.length > 0) {
          discoveryNonce += 1;
          lastDiscovery = {
            landmarkId: activeQuestId,
            nonce: discoveryNonce,
            isNew: false,
            xpGained: 0,
            newlyUnlockedBadges: unlocked,
          };
          audio.playDiscoveryChime();
          onNotify?.();
        }
      }

      // Check landmark beacon capture (generous radius so kids succeed joyfully)
      if (discoveryCooldown <= 0) {
        const quest = QUEST_BY_ID[activeQuestId] ?? FREE_FLIGHT_QUESTS[0];
        const distKm = haversineKm(curLat, curLon, quest.lat, quest.lon);
        if (distKm <= quest.captureRadiusKm) {
          applyDiscovery(quest.id);
        }
      }
    },
    getCameraTransform(outPos, outLook, outUp) {
      const spec = AIRCRAFT_BY_ID[aircraftId];
      const hRad = headingDeg * RAD_DEG;
      const fwdX = Math.sin(hRad);
      const fwdZ = -Math.cos(hRad);
      const rightX = Math.cos(hRad);
      const rightZ = Math.sin(hRad);
      const cosY = Math.cos(lookYaw);
      const sinY = Math.sin(lookYaw);
      const cosP = Math.cos(lookPitch);
      const sinP = Math.sin(lookPitch);
      const lookDirX = fwdX * cosY * cosP + rightX * sinY * cosP;
      const lookDirZ = fwdZ * cosY * cosP + rightZ * sinY * cosP;
      const lookDirY = sinP;

      if (cameraMode === 'cockpit') {
        aircraftHolder.visible = false;
        const pitchRad = pitchDeg * RAD_DEG;
        outPos.set(posX + fwdX * 4.5, sceneY + 1.8, posZ + fwdZ * 4.5);
        outLook.set(
          outPos.x + lookDirX * 160,
          outPos.y + Math.sin(pitchRad) * 140 - lookDirY * 140 - 6,
          outPos.z + lookDirZ * 160
        );
        outUp.set(0, 1, 0);
        const baseFov = input.boost ? 76 : 66;
        return { fov: THREE.MathUtils.clamp(baseFov * Math.sqrt(zoomFactor), 30, 96) };
      }

      if (cameraMode === 'belly') {
        aircraftHolder.visible = false;
        const lookSpan = Math.max(8, sceneY * 0.16);
        const panScale = Math.max(12, sceneY * 0.55);
        outPos.set(
          posX + rightX * sinY * panScale * 0.45,
          Math.max(2.5, sceneY - 0.5 + (zoomFactor - 1) * 18),
          posZ + rightZ * sinY * panScale * 0.45
        );
        outLook.set(
          posX + fwdX * lookSpan + rightX * sinY * panScale + fwdX * lookPitch * panScale * 0.7,
          0,
          posZ + fwdZ * lookSpan + rightZ * sinY * panScale + fwdZ * lookPitch * panScale * 0.7
        );
        outUp.set(fwdX, 0, fwdZ).normalize();
        return { fov: THREE.MathUtils.clamp(62 * Math.pow(zoomFactor, 0.45), 28, 92) };
      }

      if (cameraMode === 'overhead') {
        aircraftHolder.visible = true;
        const topHeight = Math.max(36, sceneY + 135 * zoomFactor);
        const panScale = Math.max(18, 65 * zoomFactor);
        const panX = rightX * sinY * panScale - fwdX * lookPitch * panScale * 0.7;
        const panZ = rightZ * sinY * panScale - fwdZ * lookPitch * panScale * 0.7;
        outPos.set(posX - fwdX * 14 * zoomFactor + panX, topHeight, posZ - fwdZ * 14 * zoomFactor + panZ);
        outLook.set(posX + fwdX * 10 + panX * 0.65, Math.max(0, sceneY - 4), posZ + fwdZ * 10 + panZ * 0.65);
        outUp.set(fwdX, 0, fwdZ).normalize();
        return { fov: THREE.MathUtils.clamp(56 * Math.pow(zoomFactor, 0.25), 32, 82) };
      }

      // Third-person chase camera (supports drag look left/right/up/down & wheel/pinch zoom)
      aircraftHolder.visible = true;
      const dist = spec.chaseDist * zoomFactor;
      const heightOffset = spec.chaseHeight * zoomFactor + sinP * Math.max(14, dist * 0.85);
      const orbitDist = dist * Math.max(0.45, cosP);
      const backX = fwdX * cosY + rightX * sinY;
      const backZ = fwdZ * cosY + rightZ * sinY;
      const targetPos = new THREE.Vector3(
        posX - backX * orbitDist,
        Math.max(2.4, sceneY + heightOffset),
        posZ - backZ * orbitDist
      );
      const lookAhead = aircraftId === 'shuttle' ? 54 : aircraftId === 'fighter' ? 38 : 24;
      const lookDrop = 1.5 + Math.min(28, sceneY * 0.14);
      const targetLook = new THREE.Vector3(
        posX + lookDirX * lookAhead,
        Math.max(0, sceneY - lookDrop - sinP * 14),
        posZ + lookDirZ * lookAhead
      );
      if (camSnapNeeded) {
        camPosSmoothed.copy(targetPos);
        camLookSmoothed.copy(targetLook);
        camSnapNeeded = false;
      } else {
        camPosSmoothed.lerp(targetPos, 0.18);
        camLookSmoothed.lerp(targetLook, 0.22);
      }
      outPos.copy(camPosSmoothed);
      outLook.copy(camLookSmoothed);
      outUp.set(0, 1, 0);

      const fovBase =
        aircraftId === 'shuttle'
          ? 66
          : aircraftId === 'fighter'
            ? 62
            : aircraftId === 'airliner'
              ? 59
              : 55;
      const fovBoost =
        input.boost && (aircraftId === 'fighter' || aircraftId === 'shuttle')
          ? 12
          : input.boost
            ? 6
            : 0;
      return { fov: fovBase + fovBoost };
    },
    dispose() {
      audio.dispose();
      beamGeo.dispose();
      beamMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      groundRingGeo.dispose();
      groundRingMat.dispose();
      trailGeo.dispose();
      trailMat.dispose();
    },
  };
}
