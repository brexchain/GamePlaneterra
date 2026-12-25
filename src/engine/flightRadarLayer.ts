import * as THREE from 'three';
import type {
  FlightRadarMode,
  FlightRadarPlane,
  FlightRadarSnapshot,
} from '../types/earth';
import {
  evaluateDailyFlights,
  getTotalDailyFlightCount,
} from '../data/flightRadarSchedule';
import {
  DISK_RAD,
  EARTH_RADIUS_KM,
  morphNormal,
  morphPos,
  RAD_DEG,
} from './astronomy';

const MAX_PLANES = 1800;
const AUTO_POLL_INTERVAL_MS = 45_000;
const ARC_SEGMENTS = 64;

interface ApiResponse {
  source?: string;
  hubsOk?: number;
  hubsTotal?: number;
  updatedAt?: number;
  cached?: boolean;
  planes?: FlightRadarPlane[];
}

export interface FlightRadarLayer {
  group: THREE.Group;
  setEnabled: (enabled: boolean) => void;
  setMode: (mode: FlightRadarMode) => void;
  setShowTrails: (show: boolean) => void;
  refreshLive: (focusLat?: number, focusLon?: number) => void;
  selectPlaneById: (id: string | null) => void;
  clearSelection: () => void;
  pickPlaneAtRay: (
    ray: THREE.Ray,
    diskMatrixWorld: THREE.Matrix4,
    hitRadiusWorld: number
  ) => FlightRadarPlane | null;
  getSelectedPlane: () => FlightRadarPlane | null;
  getPlanesList: (query?: string, limit?: number) => FlightRadarPlane[];
  getSnapshot: () => FlightRadarSnapshot;
  step: (
    dt: number,
    simTimeMs: number,
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    gK: number,
    gY: number,
    gm: number,
    camDist: number
  ) => void;
  dispose: () => void;
}

function createYellowPlaneTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.translate(size / 2, size / 2);

    // Classic Flightradar24-style top-down commercial jet silhouette (nose pointing UP / +Y)
    ctx.beginPath();
    ctx.moveTo(0, -54); // nose tip
    ctx.quadraticCurveTo(8, -42, 8, -22); // right forward fuselage
    ctx.lineTo(54, 12); // right wingtip front
    ctx.lineTo(52, 22); // right wingtip back
    ctx.lineTo(9, 7); // right wing root trailing
    ctx.lineTo(8, 30); // right rear fuselage
    ctx.lineTo(25, 44); // right horiz stabilizer tip
    ctx.lineTo(24, 51); // right stabilizer back
    ctx.lineTo(5, 43); // right tail root
    ctx.lineTo(0, 52); // tail cone
    ctx.lineTo(-5, 43); // left tail root
    ctx.lineTo(-24, 51); // left stabilizer back
    ctx.lineTo(-25, 44); // left horiz stabilizer tip
    ctx.lineTo(-8, 30); // left rear fuselage
    ctx.lineTo(-9, 7); // left wing root trailing
    ctx.lineTo(-52, 22); // left wingtip back
    ctx.lineTo(-54, 12); // left wingtip front
    ctx.lineTo(-8, -22); // left forward fuselage
    ctx.quadraticCurveTo(-8, -42, 0, -54); // nose
    ctx.closePath();

    // Dark crisp border for contrast over deserts, snow, and oceans
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6.5;
    ctx.strokeStyle = '#1e293b';
    ctx.stroke();

    // Vivid yellow fill with subtle top-down fuselage highlight
    const grad = ctx.createLinearGradient(-40, -50, 40, 50);
    grad.addColorStop(0, '#fef08a');
    grad.addColorStop(0.45, '#facc15');
    grad.addColorStop(1, '#eab308');
    ctx.fillStyle = grad;
    ctx.fill();

    // Subtle cockpit windshield glint
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(4.2, -33);
    ctx.lineTo(-4.2, -33);
    ctx.closePath();
    ctx.fillStyle = '#0f172a';
    ctx.fill();

    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createSelectionRingTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const c = size / 2;
    ctx.beginPath();
    ctx.arc(c, c, 46, 0, Math.PI * 2);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#38bdf8';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(c, c, 54, 0, Math.PI * 2);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function stepDestinationLatLon(
  latDeg: number,
  lonDeg: number,
  headingDeg: number,
  distKm: number
): [number, number] {
  const ang = distKm / EARTH_RADIUS_KM;
  const brng = headingDeg * RAD_DEG;
  const phi1 = latDeg * RAD_DEG;
  const lam1 = lonDeg * RAD_DEG;
  const sinPhi1 = Math.sin(phi1);
  const cosPhi1 = Math.cos(phi1);
  const sinAng = Math.sin(ang);
  const cosAng = Math.cos(ang);

  const sinPhi2 = Math.max(-1, Math.min(1, sinPhi1 * cosAng + cosPhi1 * sinAng * Math.cos(brng)));
  const phi2 = Math.asin(sinPhi2);
  const lam2 =
    lam1 +
    Math.atan2(
      Math.sin(brng) * sinAng * cosPhi1,
      cosAng - sinPhi1 * sinPhi2
    );

  const lat2 = phi2 / RAD_DEG;
  let lon2 = lam2 / RAD_DEG;
  if (lon2 > 180) lon2 -= 360;
  if (lon2 < -180) lon2 += 360;
  return [lat2, lon2];
}

function greatCirclePoint(
  lat1Deg: number,
  lon1Deg: number,
  lat2Deg: number,
  lon2Deg: number,
  t: number
): [number, number] {
  const p1 = lat1Deg * RAD_DEG;
  const l1 = lon1Deg * RAD_DEG;
  const p2 = lat2Deg * RAD_DEG;
  const l2 = lon2Deg * RAD_DEG;
  const x1 = Math.cos(p1) * Math.sin(l1);
  const y1 = Math.sin(p1);
  const z1 = Math.cos(p1) * Math.cos(l1);
  const x2 = Math.cos(p2) * Math.sin(l2);
  const y2 = Math.sin(p2);
  const z2 = Math.cos(p2) * Math.cos(l2);
  const dot = Math.max(-1, Math.min(1, x1 * x2 + y1 * y2 + z1 * z2));
  const omega = Math.acos(dot);
  const sinO = Math.sin(omega);
  let x: number;
  let y: number;
  let z: number;
  if (omega < 1e-4 || sinO < 1e-4) {
    x = x1 + (x2 - x1) * t;
    y = y1 + (y2 - y1) * t;
    z = z1 + (z2 - z1) * t;
  } else {
    const w1 = Math.sin((1 - t) * omega) / sinO;
    const w2 = Math.sin(t * omega) / sinO;
    x = w1 * x1 + w2 * x2;
    y = w1 * y1 + w2 * y2;
    z = w1 * z1 + w2 * z2;
  }
  const len = Math.hypot(x, y, z) || 1;
  return [Math.asin(Math.max(-1, Math.min(1, y / len))) / RAD_DEG, Math.atan2(x / len, z / len) / RAD_DEG];
}

export function createFlightRadarLayer(onStateChange?: () => void): FlightRadarLayer {
  const group = new THREE.Group();
  group.name = 'flightRadarLayer';
  group.visible = false;

  const planeTex = createYellowPlaneTexture();
  const planeGeo = new THREE.PlaneGeometry(1, 1);
  const planeMat = new THREE.MeshBasicMaterial({
    map: planeTex,
    transparent: true,
    alphaTest: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });

  const instanced = new THREE.InstancedMesh(planeGeo, planeMat, MAX_PLANES);
  instanced.count = 0;
  instanced.frustumCulled = false;
  instanced.renderOrder = 32;
  instanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(instanced);

  const normalColor = new THREE.Color('#ffffff');
  const selectedColor = new THREE.Color('#7dd3fc');
  for (let i = 0; i < MAX_PLANES; i++) {
    instanced.setColorAt(i, normalColor);
  }
  if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;

  // Selection highlight halo ring
  const ringTex = createSelectionRingTexture();
  const ringGeo = new THREE.PlaneGeometry(1, 1);
  const ringMat = new THREE.MeshBasicMaterial({
    map: ringTex,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.visible = false;
  ringMesh.renderOrder = 31;
  group.add(ringMesh);

  // Heading trails for all active planes (subtle yellow wake segments)
  const trailPositions = new Float32Array(MAX_PLANES * 2 * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  trailGeo.setDrawRange(0, 0);
  const trailMat = new THREE.LineBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const trailLines = new THREE.LineSegments(trailGeo, trailMat);
  trailLines.frustumCulled = false;
  trailLines.renderOrder = 30;
  trailLines.visible = false;
  group.add(trailLines);

  // Full origin -> destination arc for selected scheduled flight
  const arcPositions = new Float32Array((ARC_SEGMENTS + 1) * 3);
  const arcGeo = new THREE.BufferGeometry();
  arcGeo.setAttribute('position', new THREE.BufferAttribute(arcPositions, 3));
  arcGeo.setDrawRange(0, 0);
  const arcMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const selectedArc = new THREE.Line(arcGeo, arcMat);
  selectedArc.frustumCulled = false;
  selectedArc.renderOrder = 31;
  selectedArc.visible = false;
  group.add(selectedArc);

  // Internal state
  let enabled = false;
  let mode: FlightRadarMode = 'live';
  let showTrails = true;
  let loading = false;
  let error: string | null = null;
  let sourceLabel = 'Live ADS-B';
  let lastLiveSourceLabel = 'Live ADS-B';
  let hubsOk = 0;
  let hubsTotal = 12;
  let updatedAt: number | null = null;
  let lastPollAtMs = 0;
  let lastDayEvalSimMs = NaN;
  let lastSimTimeMs = Date.now();
  let lastNotifiedCount = -1;
  let lastDayNotifyAtMs = 0;
  let selectedId: string | null = null;
  let pulseSec = 0;
  let abortCtrl: AbortController | null = null;
  let hasFetchedLiveOnce = false;
  let disposed = false;

  const livePlanes: FlightRadarPlane[] = [];
  const dayPlanes: FlightRadarPlane[] = [];
  let activePlanes: FlightRadarPlane[] = [];

  // Cached local positions for fast ray picking
  const localPositions = new Float32Array(MAX_PLANES * 3);
  let activeCount = 0;

  // Scratch vectors
  const _pos = new THREE.Vector3();
  const _pos2 = new THREE.Vector3();
  const _posTail = new THREE.Vector3();
  const _up = new THREE.Vector3();
  const _fwd = new THREE.Vector3();
  const _right = new THREE.Vector3();
  const _mat = new THREE.Matrix4();
  const _basis = new THREE.Matrix4();
  const _scale = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _pickLocal = new THREE.Vector3();
  const _pickWorld = new THREE.Vector3();
  const _closest = new THREE.Vector3();

  const notify = () => {
    if (!disposed) onStateChange?.();
  };

  function getSelectedPlane(): FlightRadarPlane | null {
    if (!selectedId) return null;
    const list = mode === 'live' ? livePlanes : dayPlanes;
    for (let i = 0; i < list.length; i++) {
      if (list[i].id === selectedId) return list[i];
    }
    return null;
  }

  function getSnapshot(): FlightRadarSnapshot {
    const list = mode === 'live' ? livePlanes : dayPlanes;
    const sel = getSelectedPlane();
    lastNotifiedCount = list.length;
    return {
      enabled,
      mode,
      sourceLabel,
      loading,
      error,
      count: list.length,
      totalDailyFlights: getTotalDailyFlightCount(),
      hubsOk,
      hubsTotal,
      updatedAt,
      showTrails,
      selectedPlane: sel ? { ...sel } : null,
    };
  }

  async function fetchLive(focusLat?: number, focusLon?: number) {
    if (disposed) return;
    if (abortCtrl) {
      abortCtrl.abort();
      abortCtrl = null;
    }
    const ctrl = new AbortController();
    abortCtrl = ctrl;
    loading = true;
    error = null;
    lastPollAtMs = Date.now();
    notify();

    try {
      let url = '/api/flight-radar';
      if (
        typeof focusLat === 'number' &&
        typeof focusLon === 'number' &&
        Number.isFinite(focusLat) &&
        Number.isFinite(focusLon)
      ) {
        url += `?lat=${encodeURIComponent(focusLat.toFixed(2))}&lon=${encodeURIComponent(focusLon.toFixed(2))}`;
      }

      const resp = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: ctrl.signal,
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = (await resp.json()) as ApiResponse;
      if (disposed || ctrl.signal.aborted) return;

      const list = Array.isArray(data.planes) ? data.planes : [];
      hubsOk = typeof data.hubsOk === 'number' ? data.hubsOk : 0;
      hubsTotal = typeof data.hubsTotal === 'number' ? data.hubsTotal : 12;
      updatedAt = typeof data.updatedAt === 'number' ? data.updatedAt : Date.now();
      hasFetchedLiveOnce = true;

      if (list.length > 0) {
        livePlanes.length = 0;
        for (let i = 0; i < list.length && i < MAX_PLANES; i++) {
          livePlanes.push({ ...list[i] });
        }
        if (mode === 'live') activePlanes = livePlanes;
        sourceLabel = data.source && data.source !== 'unavailable'
          ? `Live · ${data.source}`
          : 'Live ADS-B';
        lastLiveSourceLabel = sourceLabel;
        error = null;
      } else {
        error = 'Live ADS-B returned 0 planes — showing 24h Day Sim';
        sourceLabel = '24h Day Sim (fallback)';
        mode = 'day24';
        evaluateDailyFlights(lastSimTimeMs, dayPlanes);
        activePlanes = dayPlanes;
        lastDayEvalSimMs = lastSimTimeMs;
      }
    } catch (err: unknown) {
      if (disposed || (err instanceof DOMException && err.name === 'AbortError')) return;
      error = 'Live ADS-B unavailable — switched to 24h Day Sim';
      sourceLabel = '24h Day Sim (offline)';
      mode = 'day24';
      evaluateDailyFlights(lastSimTimeMs, dayPlanes);
      activePlanes = dayPlanes;
      lastDayEvalSimMs = lastSimTimeMs;
    } finally {
      if (abortCtrl === ctrl) abortCtrl = null;
      loading = false;
      notify();
    }
  }

  function setEnabled(next: boolean) {
    if (enabled === next) return;
    enabled = next;
    group.visible = enabled;
    if (enabled && mode === 'live' && (!hasFetchedLiveOnce || Date.now() - lastPollAtMs > AUTO_POLL_INTERVAL_MS)) {
      void fetchLive();
    }
    notify();
  }

  function setMode(next: FlightRadarMode) {
    if (mode === next) return;
    mode = next;
    error = null;
    selectedId = null;
    if (mode === 'live') {
      activePlanes = livePlanes;
      sourceLabel = livePlanes.length > 0 ? lastLiveSourceLabel : 'Live ADS-B';
      if (enabled && (!hasFetchedLiveOnce || Date.now() - lastPollAtMs > AUTO_POLL_INTERVAL_MS)) {
        void fetchLive();
      }
    } else {
      sourceLabel = '24h Day Sim';
      evaluateDailyFlights(lastSimTimeMs, dayPlanes);
      activePlanes = dayPlanes;
      lastDayEvalSimMs = lastSimTimeMs;
    }
    notify();
  }

  function setShowTrails(show: boolean) {
    showTrails = show;
    notify();
  }

  function refreshLive(focusLat?: number, focusLon?: number) {
    mode = 'live';
    error = null;
    void fetchLive(focusLat, focusLon);
  }

  function selectPlaneById(id: string | null) {
    selectedId = id;
    notify();
  }

  function clearSelection() {
    if (selectedId !== null) {
      selectedId = null;
      notify();
    }
  }

  function pickPlaneAtRay(
    ray: THREE.Ray,
    diskMatrixWorld: THREE.Matrix4,
    hitRadiusWorld: number
  ): FlightRadarPlane | null {
    if (!enabled || activeCount === 0) return null;
    const maxSq = hitRadiusWorld * hitRadiusWorld;
    let bestIdx = -1;
    let bestDistSq = maxSq;
    let bestCamDist = Infinity;

    for (let i = 0; i < activeCount; i++) {
      const o = i * 3;
      _pickLocal.set(localPositions[o], localPositions[o + 1], localPositions[o + 2]);
      _pickWorld.copy(_pickLocal).applyMatrix4(diskMatrixWorld);
      ray.closestPointToPoint(_pickWorld, _closest);
      const dSq = _closest.distanceToSquared(_pickWorld);
      if (dSq < bestDistSq) {
        const camD = ray.origin.distanceToSquared(_pickWorld);
        if (dSq < bestDistSq * 0.85 || camD < bestCamDist) {
          bestDistSq = dSq;
          bestCamDist = camD;
          bestIdx = i;
        }
      }
    }

    if (bestIdx >= 0 && bestIdx < activePlanes.length) {
      const p = activePlanes[bestIdx];
      selectedId = p.id;
      notify();
      return p;
    }
    return null;
  }

  function step(
    dt: number,
    simTimeMs: number,
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    gK: number,
    gY: number,
    _gm: number,
    camDist: number
  ) {
    if (!enabled) {
      group.visible = false;
      return;
    }
    group.visible = true;
    pulseSec += dt;
    lastSimTimeMs = simTimeMs;

    // Auto-refresh live ADS-B every 45s while visible in live mode
    if (
      mode === 'live' &&
      !loading &&
      Date.now() - lastPollAtMs > AUTO_POLL_INTERVAL_MS
    ) {
      void fetchLive();
    }

    if (mode === 'live') {
      // Smooth dead-reckoning between live polls using real heading & ground speed
      if (dt > 0 && dt < 2) {
        for (let i = 0; i < livePlanes.length; i++) {
          const p = livePlanes[i];
          if (p.speedKt < 25) continue;
          const distKm = (p.speedKt * 1.852 * dt) / 3600;
          const [lat2, lon2] = stepDestinationLatLon(p.lat, p.lon, p.headingDeg, distKm);
          p.lat = lat2;
          p.lon = lon2;
        }
      }
      activePlanes = livePlanes;
    } else {
      // Re-evaluate 24h day schedule whenever simulation clock changes noticeably
      if (Number.isNaN(lastDayEvalSimMs) || Math.abs(simTimeMs - lastDayEvalSimMs) > 250) {
        evaluateDailyFlights(simTimeMs, dayPlanes);
        lastDayEvalSimMs = simTimeMs;
        if (
          dayPlanes.length !== lastNotifiedCount &&
          Date.now() - lastDayNotifyAtMs > 800
        ) {
          lastDayNotifyAtMs = Date.now();
          notify();
        }
      }
      activePlanes = dayPlanes;
    }

    const n = Math.min(activePlanes.length, MAX_PLANES);
    activeCount = n;
    instanced.count = n;

    // Adaptive plane icon size: crisp overview dots, detailed jets when zoomed in
    const baseSize = THREE.MathUtils.clamp(camDist * 0.025, 4.8, 19.0);
    let selIdx = -1;
    let trailVertCount = 0;
    const trailAttr = trailGeo.getAttribute('position') as THREE.BufferAttribute;

    for (let i = 0; i < n; i++) {
      const p = activePlanes[i];
      const isSelected = selectedId !== null && p.id === selectedId;
      if (isSelected) selIdx = i;

      const s = ((90 - p.lat) / 180) * DISK_RAD;
      const gAltM = sampleGroundM(p.lon, p.lat);
      const cruiseM = Math.max(400, p.altFt * 0.3048);
      const altExagWorld = Math.min(18, cruiseM * 0.00055);
      const h = Math.max(0, gAltM) * uHS + 2.6 + altExagWorld;

      morphPos(s, p.lon, h, gK, gY, _pos);
      morphNormal(s, p.lon, gK, _up);

      // True heading tangent vector (works seamlessly on Flat Disk AND 3D Globe)
      const [fwdLat, fwdLon] = stepDestinationLatLon(p.lat, p.lon, p.headingDeg, 120);
      const sFwd = ((90 - fwdLat) / 180) * DISK_RAD;
      morphPos(sFwd, fwdLon, h, gK, gY, _pos2);

      _fwd.subVectors(_pos2, _pos);
      // Project onto tangent plane perpendicular to _up
      _fwd.addScaledVector(_up, -_fwd.dot(_up));
      if (_fwd.lengthSq() < 1e-6) {
        _fwd.set(0, 0, -1).cross(_up);
      }
      _fwd.normalize();
      _right.crossVectors(_fwd, _up).normalize();
      _fwd.crossVectors(_up, _right).normalize();

      const sz = isSelected ? baseSize * 1.48 : baseSize;
      _scale.set(sz, sz, 1);
      _basis.makeBasis(_right, _fwd, _up);
      _quat.setFromRotationMatrix(_basis);
      _mat.compose(_pos, _quat, _scale);
      instanced.setMatrixAt(i, _mat);
      instanced.setColorAt(i, isSelected ? selectedColor : normalColor);

      const o = i * 3;
      localPositions[o] = _pos.x;
      localPositions[o + 1] = _pos.y;
      localPositions[o + 2] = _pos.z;

      if (showTrails && p.speedKt > 40) {
        const tailKm = mode === 'day24' ? 420 : 210;
        const revHdg = (p.headingDeg + 180) % 360;
        const [tLat, tLon] = stepDestinationLatLon(p.lat, p.lon, revHdg, tailKm);
        const sTail = ((90 - tLat) / 180) * DISK_RAD;
        morphPos(sTail, tLon, Math.max(2.0, h - 0.12), gK, gY, _posTail);

        const idx = trailVertCount * 3;
        trailPositions[idx] = _pos.x;
        trailPositions[idx + 1] = _pos.y;
        trailPositions[idx + 2] = _pos.z;
        trailPositions[idx + 3] = _posTail.x;
        trailPositions[idx + 4] = _posTail.y;
        trailPositions[idx + 5] = _posTail.z;
        trailVertCount += 2;
      }
    }

    instanced.instanceMatrix.needsUpdate = true;
    if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;

    trailLines.visible = showTrails && trailVertCount > 0;
    trailGeo.setDrawRange(0, trailVertCount);
    trailAttr.needsUpdate = true;

    // Selection ring + full route arc for scheduled flights
    if (selIdx >= 0) {
      const sel = activePlanes[selIdx];
      const o = selIdx * 3;
      const s = ((90 - sel.lat) / 180) * DISK_RAD;
      morphNormal(s, sel.lon, gK, _up);
      _pos.set(localPositions[o], localPositions[o + 1], localPositions[o + 2]);
      _fwd.set(0, 1, 0);
      if (Math.abs(_up.y) > 0.92) _fwd.set(0, 0, -1);
      _right.crossVectors(_fwd, _up).normalize();
      _fwd.crossVectors(_up, _right).normalize();
      _basis.makeBasis(_right, _fwd, _up);
      ringMesh.quaternion.setFromRotationMatrix(_basis);
      ringMesh.position.copy(_pos).addScaledVector(_up, 0.08);
      const pulse = 1 + 0.14 * Math.sin(pulseSec * 5.0);
      const rSize = baseSize * 2.1 * pulse;
      ringMesh.scale.set(rSize, rSize, 1);
      ringMesh.visible = true;

      if (
        typeof sel.originLat === 'number' &&
        typeof sel.originLon === 'number' &&
        typeof sel.destLat === 'number' &&
        typeof sel.destLon === 'number'
      ) {
        const arcAttr = arcGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let k = 0; k <= ARC_SEGMENTS; k++) {
          const t = k / ARC_SEGMENTS;
          const [latK, lonK] = greatCirclePoint(sel.originLat, sel.originLon, sel.destLat, sel.destLon, t);
          const sK = ((90 - latK) / 180) * DISK_RAD;
          const arcLift = Math.sin(t * Math.PI) * 14 + 3.0;
          morphPos(sK, lonK, arcLift, gK, gY, _pos2);
          arcPositions[k * 3] = _pos2.x;
          arcPositions[k * 3 + 1] = _pos2.y;
          arcPositions[k * 3 + 2] = _pos2.z;
        }
        arcGeo.setDrawRange(0, ARC_SEGMENTS + 1);
        arcAttr.needsUpdate = true;
        selectedArc.visible = true;
      } else {
        selectedArc.visible = false;
      }
    } else {
      ringMesh.visible = false;
      selectedArc.visible = false;
    }
  }

  function dispose() {
    disposed = true;
    if (abortCtrl) {
      abortCtrl.abort();
      abortCtrl = null;
    }
    planeGeo.dispose();
    planeMat.dispose();
    planeTex.dispose();
    ringGeo.dispose();
    ringMat.dispose();
    ringTex.dispose();
    trailGeo.dispose();
    trailMat.dispose();
    arcGeo.dispose();
    arcMat.dispose();
  }

  function getPlanesList(query = '', limit = 36): FlightRadarPlane[] {
    const list = mode === 'live' ? livePlanes : dayPlanes;
    const q = query.trim().toLowerCase();
    const out: FlightRadarPlane[] = [];
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (q) {
        const hay = `${p.callsign} ${p.typeCode} ${p.reg} ${p.hex} ${p.desc} ${p.origin ?? ''} ${p.dest ?? ''}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      out.push({ ...p });
      if (out.length >= limit) break;
    }
    return out;
  }

  return {
    group,
    setEnabled,
    setMode,
    setShowTrails,
    refreshLive,
    selectPlaneById,
    clearSelection,
    pickPlaneAtRay,
    getSelectedPlane,
    getPlanesList,
    getSnapshot,
    step,
    dispose,
  };
}
