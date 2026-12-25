import * as THREE from 'three';
import type {
  FlightRadarMode,
  FlightRadarPlane,
  FlightRadarSnapshot,
} from '../types/earth';
import {
  evaluateDailyFlights,
  getTotalDailyFlightCount,
  RADAR_AIRPORTS,
} from '../data/flightRadarSchedule';
import {
  DISK_RAD,
  EARTH_RADIUS_KM,
  morphNormal,
  morphPos,
  RAD_DEG,
} from './astronomy';

const MAX_PLANES = 2400;
const EXTRA_IATA_COORDS: Record<string, [number, number]> = {
  // North America
  BOS: [42.36, -71.01], EWR: [40.69, -74.17], LGA: [40.78, -73.87], IAD: [38.95, -77.46],
  DCA: [38.85, -77.04], BWI: [39.18, -76.67], PHL: [39.87, -75.24], CLT: [35.21, -80.94],
  MCO: [28.43, -81.31], FLL: [26.07, -80.15], TPA: [27.98, -82.53], DTW: [42.21, -83.35],
  MSP: [44.88, -93.22], MDW: [41.79, -87.75], IAH: [29.99, -95.34], HOU: [29.65, -95.28],
  AUS: [30.19, -97.67], SAT: [29.53, -98.47], PHX: [33.43, -112.01], LAS: [36.08, -115.15],
  SLC: [40.79, -111.98], SAN: [32.73, -117.19], PDX: [45.59, -122.60], SJC: [37.36, -121.93],
  OAK: [37.72, -122.22], YUL: [45.47, -73.74], YYC: [51.11, -114.02], YEG: [53.31, -113.58],
  YOW: [45.32, -75.67], YHZ: [44.88, -63.51], CUN: [21.04, -86.88], GDL: [20.52, -103.31],
  MTY: [25.78, -100.11], SJU: [18.44, -66.00], NAS: [25.04, -77.47], HAV: [22.99, -82.41],
  // South & Central America
  MDE: [6.16, -75.42], CLO: [3.54, -76.38], UIO: [-0.13, -78.36], GYE: [-2.16, -79.88],
  CCS: [10.60, -66.99], SJO: [9.99, -84.21], SAL: [13.44, -89.06], GUA: [14.58, -90.53],
  BSB: [-15.87, -47.92], CNF: [-19.62, -43.97], POA: [-29.99, -51.17], REC: [-8.13, -34.92],
  SSA: [-12.91, -38.32], CWB: [-25.53, -49.18], VVI: [-17.64, -63.14], ASU: [-25.24, -57.52],
  MVD: [-34.84, -56.03], COR: [-31.32, -64.21], USH: [-54.84, -68.30],
  // Europe
  LGW: [51.15, -0.19], STN: [51.88, 0.23], MAN: [53.35, -2.27], EDI: [55.95, -3.37],
  GLA: [55.87, -4.43], BHX: [52.45, -1.75], DUB: [53.42, -6.27], ORY: [48.72, 2.38],
  NCE: [43.66, 7.22], LYS: [45.73, 5.08], MRS: [43.44, 5.22], TLS: [43.63, 1.36],
  BRU: [50.90, 4.48], LUX: [49.62, 6.20], GVA: [46.24, 6.11], BSL: [47.59, 7.53],
  BER: [52.37, 13.52], DUS: [51.29, 6.77], HAM: [53.63, 9.99], STR: [48.69, 9.22],
  CGN: [50.87, 7.14], BCN: [41.30, 2.08], PMI: [39.55, 2.74], AGP: [36.67, -4.50],
  ALC: [38.28, -0.56], VLC: [39.49, -0.48], OPO: [41.25, -8.68], FAO: [37.01, -7.97],
  MXP: [45.63, 8.73], LIN: [45.45, 9.28], VCE: [45.51, 12.35], NAP: [40.89, 14.29],
  BGY: [45.67, 9.70], CPH: [55.62, 12.66], BGO: [60.29, 5.22], GOT: [57.66, 12.28],
  WAW: [52.17, 20.97], PRG: [50.10, 14.26], BUD: [47.44, 19.26], OTP: [44.57, 26.10],
  SOF: [42.70, 23.41], BEG: [44.82, 20.31], ZAG: [45.74, 16.07], SKG: [40.52, 22.97],
  HER: [35.34, 25.18], LCA: [34.88, 33.62], SAW: [40.90, 29.31], AYT: [36.90, 30.80],
  ESB: [40.13, 33.00], ADB: [38.29, 27.16], LED: [59.80, 30.26], DME: [55.41, 37.91],
  VKO: [55.60, 37.27], TOS: [69.68, 18.92], LYR: [78.25, 15.47],
  // Middle East & Africa
  RUH: [24.96, 46.70], JED: [21.68, 39.16], DMM: [26.47, 49.80], KWI: [29.23, 47.97],
  BAH: [26.27, 50.63], MCT: [23.59, 58.28], SHJ: [25.33, 55.52], AMM: [31.72, 35.99],
  TLV: [32.01, 34.89], BEY: [33.82, 35.49], BGW: [33.26, 44.23], IKA: [35.42, 51.15],
  ALG: [36.69, 3.22], TUN: [36.85, 10.23], RAK: [31.61, -8.04], DSS: [14.67, -17.07],
  ACC: [5.61, -0.17], ABV: [9.01, 7.26], DAR: [-6.88, 39.20], EBB: [0.04, 32.44],
  KGL: [-1.97, 30.14], DUR: [-29.61, 31.12], WDH: [-22.48, 17.47], MRU: [-20.43, 57.68],
  // Asia & Oceania
  BLR: [13.20, 77.71], MAA: [12.99, 80.17], HYD: [17.24, 78.43], CCU: [22.65, 88.45],
  COK: [10.15, 76.40], AMD: [23.07, 72.63], CMB: [7.18, 79.88], DAC: [23.84, 90.40],
  KTM: [27.70, 85.36], ISB: [33.55, 72.83], KHI: [24.91, 67.16], LHE: [31.52, 74.40],
  TAS: [41.26, 69.28], ALA: [43.35, 77.04], GYD: [40.47, 50.05], TBS: [41.67, 44.95],
  DMK: [13.91, 100.61], HKT: [8.11, 98.32], CNX: [18.77, 98.96], HAN: [21.22, 105.81],
  SGN: [10.82, 106.65], PNH: [11.55, 104.84], RGN: [16.91, 96.13], SUB: [-7.38, 112.79],
  DPS: [-8.75, 115.17], CEB: [10.31, 123.98], KIX: [34.43, 135.24], NGO: [34.86, 136.81],
  FUK: [33.59, 130.45], CTS: [42.78, 141.69], OKA: [26.20, 127.65], GMP: [37.56, 126.79],
  PUS: [35.18, 128.94], CJU: [33.51, 126.49], PKX: [39.51, 116.41], SHA: [31.20, 121.34],
  CAN: [23.39, 113.30], SZX: [22.64, 113.81], CTU: [30.58, 103.95], TFU: [30.31, 104.44],
  CKG: [29.72, 106.64], KMG: [25.10, 102.93], XIY: [34.45, 108.75], HGH: [30.23, 120.43],
  WUH: [30.78, 114.21], CSX: [28.19, 113.22], XMN: [24.54, 118.13], NKG: [31.74, 118.86],
  BNE: [-27.38, 153.12], ADL: [-34.95, 138.53], CBR: [-35.31, 149.20], OOL: [-28.16, 153.50],
  WLG: [-41.33, 174.81], CHC: [-43.49, 172.53], NAN: [-17.76, 177.44], PPT: [-17.56, -149.61],
  GUM: [13.48, 144.80],
};

const AIRPORT_BY_IATA = new Map<string, { lat: number; lon: number }>([
  ...Object.entries(EXTRA_IATA_COORDS).map(([code, [lat, lon]]) => [code, { lat, lon }] as const),
  ...RADAR_AIRPORTS.map((a) => [a.iata, { lat: a.lat, lon: a.lon }] as const),
]);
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

function computeTrueHeightUnits(altFt: number, groundM: number, uHS: number): number {
  const terrainClear = Math.max(0, Number.isFinite(groundM) ? groundM : 0) * uHS + 0.45;
  if (!Number.isFinite(altFt) || altFt <= 50) return terrainClear;
  const mslM = altFt * 0.3048;
  return Math.max(mslM * uHS, terrainClear);
}

function stepDestinationOnGlobe(
  latDeg: number,
  lonDeg: number,
  headingDeg: number,
  distKm: number
): [number, number, number] {
  const ang = distKm / EARTH_RADIUS_KM;
  if (Math.abs(ang) < 1e-9) return [latDeg, lonDeg, headingDeg];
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

  // Spherical forward azimuth at destination (polar-crossing safe across 90°N)
  const cosPhi2 = Math.cos(phi2);
  const yBack = Math.sin(lam1 - lam2) * cosPhi1;
  const xBack = cosPhi2 * sinPhi1 - sinPhi2 * cosPhi1 * Math.cos(lam1 - lam2);
  const fwdHeading =
    Math.abs(yBack) < 1e-12 && Math.abs(xBack) < 1e-12
      ? headingDeg
      : ((Math.atan2(-yBack, -xBack) / RAD_DEG) + 360) % 360;

  const lat2 = phi2 / RAD_DEG;
  let lon2 = (((lam2 / RAD_DEG) + 180) % 360 + 360) % 360 - 180;
  if (lon2 === -180 && lam2 > 0) lon2 = 180;
  return [lat2, lon2, fwdHeading];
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

  // Heading wake trails for all active planes (3-segment Globe great-circle projection per aircraft)
  const TRAIL_SEGS_PER_PLANE = 3;
  const trailPositions = new Float32Array(MAX_PLANES * TRAIL_SEGS_PER_PLANE * 2 * 3);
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
  let hubsTotal = 3;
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
      hubsTotal = typeof data.hubsTotal === 'number' ? data.hubsTotal : 15;
      updatedAt = typeof data.updatedAt === 'number' ? data.updatedAt : Date.now();
      hasFetchedLiveOnce = true;

      if (list.length > 0) {
        livePlanes.length = 0;
        for (let i = 0; i < list.length && i < MAX_PLANES; i++) {
          const item = { ...list[i] };
          if (item.origin && item.dest && typeof item.originLat !== 'number') {
            const oAp = AIRPORT_BY_IATA.get(item.origin);
            const dAp = AIRPORT_BY_IATA.get(item.dest);
            if (oAp && dAp) {
              item.originLat = oAp.lat;
              item.originLon = oAp.lon;
              item.destLat = dAp.lat;
              item.destLon = dAp.lon;
            }
          }
          livePlanes.push(item);
        }
        const liveLabel = data.source && data.source !== 'unavailable'
          ? `Live · ${data.source}`
          : 'Live ADS-B';
        lastLiveSourceLabel = liveLabel;
        if (mode === 'live') {
          activePlanes = livePlanes;
          sourceLabel = liveLabel;
          error = null;
        }
      } else if (mode === 'live') {
        error = 'Live ADS-B returned 0 planes — showing 24h Day Sim';
        sourceLabel = '24h Day Sim (fallback)';
        mode = 'day24';
        evaluateDailyFlights(lastSimTimeMs, dayPlanes);
        activePlanes = dayPlanes;
        lastDayEvalSimMs = lastSimTimeMs;
      }
    } catch (err: unknown) {
      if (disposed || (err instanceof DOMException && err.name === 'AbortError')) return;
      if (mode === 'live') {
        error = 'Live ADS-B unavailable — switched to 24h Day Sim';
        sourceLabel = '24h Day Sim (offline)';
        mode = 'day24';
        evaluateDailyFlights(lastSimTimeMs, dayPlanes);
        activePlanes = dayPlanes;
        lastDayEvalSimMs = lastSimTimeMs;
      }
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
      if (abortCtrl) {
        abortCtrl.abort();
        abortCtrl = null;
      }
      loading = false;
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
      // Smooth spherical dead-reckoning between live polls (updates both lat/lon and forward azimuth across poles)
      if (dt > 0 && dt < 2) {
        for (let i = 0; i < livePlanes.length; i++) {
          const p = livePlanes[i];
          if (p.speedKt < 25) continue;
          const distKm = (p.speedKt * 1.852 * dt) / 3600;
          const [lat2, lon2, hdg2] = stepDestinationOnGlobe(p.lat, p.lon, p.headingDeg, distKm);
          p.lat = lat2;
          p.lon = lon2;
          p.headingDeg = hdg2;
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
      const h = computeTrueHeightUnits(p.altFt, gAltM, uHS);

      morphPos(s, p.lon, h, gK, gY, _pos);
      morphNormal(s, p.lon, gK, _up);

      // Compute forward tangent directly on the 3D Globe (then projected to Flat Plane) to eliminate North Pole heading singularities
      const hasRouteEndpoints =
        typeof p.originLat === 'number' &&
        typeof p.originLon === 'number' &&
        typeof p.destLat === 'number' &&
        typeof p.destLon === 'number' &&
        typeof p.progress === 'number';

      if (hasRouteEndpoints) {
        const pAhead = Math.min(1, (p.progress as number) + 0.0025);
        const pBehind = Math.max(0, (p.progress as number) - 0.0025);
        const [bLat, bLon] = greatCirclePoint(p.originLat!, p.originLon!, p.destLat!, p.destLon!, pBehind);
        const [aLat, aLon] = greatCirclePoint(p.originLat!, p.originLon!, p.destLat!, p.destLon!, pAhead);
        const sB = ((90 - bLat) / 180) * DISK_RAD;
        const sA = ((90 - aLat) / 180) * DISK_RAD;
        morphPos(sB, bLon, h, gK, gY, _posTail);
        morphPos(sA, aLon, h, gK, gY, _pos2);
        _fwd.subVectors(_pos2, _posTail);
      } else {
        const [fwdLat, fwdLon] = stepDestinationOnGlobe(p.lat, p.lon, p.headingDeg, 25);
        const sFwd = ((90 - fwdLat) / 180) * DISK_RAD;
        morphPos(sFwd, fwdLon, h, gK, gY, _pos2);
        _fwd.subVectors(_pos2, _pos);
      }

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
        _posTail.copy(_pos);
        if (hasRouteEndpoints && (p.progress as number) > 0.004) {
          const span = Math.min(p.progress as number, 0.065);
          for (let seg = 1; seg <= TRAIL_SEGS_PER_PLANE; seg++) {
            const tSeg = Math.max(0, (p.progress as number) - (span * seg) / TRAIL_SEGS_PER_PLANE);
            const [tLat, tLon] = greatCirclePoint(p.originLat!, p.originLon!, p.destLat!, p.destLon!, tSeg);
            const sSeg = ((90 - tLat) / 180) * DISK_RAD;
            const segGroundM = sampleGroundM(tLon, tLat);
            const hSeg = computeTrueHeightUnits(p.altFt * (1 - 0.04 * seg), segGroundM, uHS);
            morphPos(sSeg, tLon, hSeg, gK, gY, _pos2);

            const idx = trailVertCount * 3;
            trailPositions[idx] = _posTail.x;
            trailPositions[idx + 1] = _posTail.y;
            trailPositions[idx + 2] = _posTail.z;
            trailPositions[idx + 3] = _pos2.x;
            trailPositions[idx + 4] = _pos2.y;
            trailPositions[idx + 5] = _pos2.z;
            trailVertCount += 2;
            _posTail.copy(_pos2);
          }
        } else {
          let curLat = p.lat;
          let curLon = p.lon;
          let curRevHdg = (p.headingDeg + 180) % 360;
          const stepKm = 70;
          for (let seg = 1; seg <= TRAIL_SEGS_PER_PLANE; seg++) {
            const [tLat, tLon, nextRevHdg] = stepDestinationOnGlobe(curLat, curLon, curRevHdg, stepKm);
            const sSeg = ((90 - tLat) / 180) * DISK_RAD;
            const segGroundM = sampleGroundM(tLon, tLat);
            const hSeg = computeTrueHeightUnits(p.altFt, segGroundM, uHS);
            morphPos(sSeg, tLon, hSeg, gK, gY, _pos2);

            const idx = trailVertCount * 3;
            trailPositions[idx] = _posTail.x;
            trailPositions[idx + 1] = _posTail.y;
            trailPositions[idx + 2] = _posTail.z;
            trailPositions[idx + 3] = _pos2.x;
            trailPositions[idx + 4] = _pos2.y;
            trailPositions[idx + 5] = _pos2.z;
            trailVertCount += 2;

            curLat = tLat;
            curLon = tLon;
            curRevHdg = nextRevHdg;
            _posTail.copy(_pos2);
          }
        }
      }
    }

    instanced.instanceMatrix.needsUpdate = true;
    if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;

    trailLines.visible = showTrails && trailVertCount > 0;
    trailGeo.setDrawRange(0, trailVertCount);
    trailAttr.needsUpdate = true;

    // Selection ring + full Globe->Flat projected great-circle route arc scaled by uHS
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
        // Infer nominal cruise altitude from current flight state so climb/cruise/descent arc matches aircraft height
        let cruiseFt = sel.altFt > 25000 ? sel.altFt : 37000;
        if (typeof sel.progress === 'number' && sel.progress > 0.08 && sel.progress < 0.92 && sel.altFt > 1000) {
          cruiseFt = sel.altFt;
        }
        for (let k = 0; k <= ARC_SEGMENTS; k++) {
          const t = k / ARC_SEGMENTS;
          const [latK, lonK] = greatCirclePoint(sel.originLat, sel.originLon, sel.destLat, sel.destLon, t);
          const sK = ((90 - latK) / 180) * DISK_RAD;
          const gM = sampleGroundM(lonK, latK);
          let altFactor = 1;
          if (t < 0.08) altFactor = Math.max(0.06, t / 0.08);
          else if (t > 0.92) altFactor = Math.max(0.06, (1 - t) / 0.08);
          const hK = computeTrueHeightUnits(cruiseFt * altFactor, gM, uHS);
          morphPos(sK, lonK, hK, gK, gY, _pos2);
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
