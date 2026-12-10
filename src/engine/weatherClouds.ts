import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { WeatherSnapshot, WeatherStationLive } from '../types/earth';
import { DISK_RAD, morphNormal, morphPos, RAD_DEG } from './astronomy';
import { fetchGlobalLiveWeather, fetchPointLiveWeather } from './weatherData';

interface CloudParcel {
  stationIdx: number;
  deck: 'low' | 'mid' | 'high';
  kind: 'cumulus' | 'stratus' | 'cirrus' | 'cbTower';
  baseOffsetLon: number;
  baseOffsetLat: number;
  phase: number;
  phaseSpeed: number;
  altM: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  yawOffset: number;
  color: THREE.Color;
}

interface PrecipDrop {
  stationIdx: number;
  offsetLon: number;
  offsetLat: number;
  fallPhase: number;
  fallSpeed: number;
  isSnow: boolean;
  intensity: number;
  spinSeed: number;
}

interface WindNeedle {
  stationIdx: number;
  offsetLon: number;
  offsetLat: number;
  phase: number;
}

export interface WeatherSystem {
  group: THREE.Group;
  refreshLiveWeather: (force?: boolean) => Promise<void>;
  focusCityLiveWeather: (name: string, region: string, lat: number, lon: number) => void;
  setPlaying: (playing: boolean) => void;
  setSpeedMult: (speedMult: number) => void;
  setRealAltMode: (realAlt: boolean) => void;
  setLayerFilters: (filters: {
    low?: boolean;
    mid?: boolean;
    high?: boolean;
    precip?: boolean;
  }) => void;
  selectStation: (stationId: string) => void;
  getSnapshot: () => WeatherSnapshot;
  step: (
    dt: number,
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    gK: number,
    gY: number,
    gm: number
  ) => void;
  setVisible: (visible: boolean) => void;
  dispose: () => void;
}

function windHeadingRad(fromDeg: number): number {
  const toDeg = (fromDeg + 180) % 360;
  return toDeg * RAD_DEG;
}

function applyVertexShadingAndNoise(
  geo: THREE.BufferGeometry,
  noiseAmp: number,
  flattenBaseY: number | null,
  topCol: THREE.Color,
  botCol: THREE.Color
): THREE.BufferGeometry {
  const nonIdx = geo.index ? geo.toNonIndexed() : geo.clone();
  const pos = nonIdx.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    if (noiseAmp > 0) {
      const n =
        Math.sin(x * 3.1 + y * 4.3 + z * 2.7) * 0.55 +
        Math.cos(x * 5.7 - z * 4.1 + y * 3.3) * 0.45;
      const s = 1 + n * noiseAmp;
      x *= s;
      y *= 1 + n * noiseAmp * 0.72;
      z *= s;
    }

    if (flattenBaseY !== null && y < flattenBaseY) {
      y = flattenBaseY + (y - flattenBaseY) * 0.24;
    }

    pos.setXYZ(i, x, y, z);
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  const spanY = Math.max(0.001, maxY - minY);
  for (let i = 0; i < pos.count; i++) {
    const yNorm = THREE.MathUtils.clamp((pos.getY(i) - minY) / spanY, 0, 1);
    const t = Math.pow(yNorm, 0.75);
    colors[i * 3] = botCol.r + (topCol.r - botCol.r) * t;
    colors[i * 3 + 1] = botCol.g + (topCol.g - botCol.g) * t;
    colors[i * 3 + 2] = botCol.b + (topCol.b - botCol.b) * t;
  }

  nonIdx.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  nonIdx.computeVertexNormals();
  geo.dispose();
  return nonIdx;
}

/**
 * Sculpted 7-lobe cauliflower triangle mesh for Cumulus & Cumulonimbus clouds
 * with flattened condensation base and sun-lit volumetric upper domes.
 */
function buildCumulusClusterGeometry(): THREE.BufferGeometry {
  const lobes: Array<[number, number, number, number, number, number]> = [
    // [x, y, z, rx, ry, rz]
    [0.0, 0.24, 0.0, 0.78, 0.82, 0.74],
    [-0.56, 0.02, 0.16, 0.62, 0.56, 0.58],
    [0.58, 0.05, -0.14, 0.64, 0.58, 0.56],
    [0.14, 0.04, 0.54, 0.58, 0.52, 0.56],
    [-0.18, 0.02, -0.52, 0.56, 0.5, 0.54],
    [-0.28, 0.44, -0.1, 0.48, 0.54, 0.46],
    [0.28, 0.38, 0.18, 0.44, 0.48, 0.44],
  ];

  const parts = lobes.map(([lx, ly, lz, sx, sy, sz]) => {
    const g = new THREE.IcosahedronGeometry(1, 2);
    g.scale(sx, sy, sz);
    g.translate(lx, ly, lz);
    return g.toNonIndexed();
  });

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());

  return applyVertexShadingAndNoise(
    merged,
    0.13,
    -0.24,
    new THREE.Color(1.0, 1.0, 1.0),
    new THREE.Color(0.66, 0.75, 0.86)
  );
}

/**
 * Multi-lobed undulating Stratus / Nimbostratus / Anvil Canopy triangle slab.
 */
function buildStratusDeckGeometry(): THREE.BufferGeometry {
  const lobes: Array<[number, number, number, number, number, number]> = [
    [0.0, 0.05, 0.0, 1.05, 0.42, 0.82],
    [-0.68, -0.02, 0.18, 0.72, 0.34, 0.66],
    [0.7, 0.0, -0.15, 0.74, 0.35, 0.64],
    [0.18, 0.04, 0.58, 0.68, 0.32, 0.58],
    [-0.22, -0.02, -0.55, 0.66, 0.3, 0.56],
  ];

  const parts = lobes.map(([lx, ly, lz, sx, sy, sz]) => {
    const g = new THREE.IcosahedronGeometry(1, 2);
    g.scale(sx, sy, sz);
    g.translate(lx, ly, lz);
    return g.toNonIndexed();
  });

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());

  return applyVertexShadingAndNoise(
    merged,
    0.1,
    -0.18,
    new THREE.Color(0.98, 0.99, 1.0),
    new THREE.Color(0.58, 0.67, 0.79)
  );
}

/**
 * Curved, feathery Mare's-Tail Cirrus ice-crystal triangle plumes.
 */
function buildCirrusWispGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const strands = [
    { ox: 0.0, oy: 0.0, oz: 0.0, sweep: 0.22, scale: 1.0 },
    { ox: -0.34, oy: -0.08, oz: 0.18, sweep: -0.16, scale: 0.78 },
    { ox: 0.32, oy: 0.07, oz: -0.16, sweep: 0.28, scale: 0.82 },
  ];

  for (const st of strands) {
    const segs = 12;
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const z = (t - 0.5) * 2.2 * st.scale;
      const width = Math.sin(t * Math.PI) * 0.26 * st.scale;
      const thickness = Math.sin(t * Math.PI) * 0.14 * st.scale;
      const cx = st.ox + Math.sin(t * Math.PI * 1.4) * st.sweep;
      const cy = st.oy + Math.pow(t, 1.6) * 0.28;
      // 3-vertex triangular prism cross-section per ribbon slice
      pos.push(cx - width, cy, z);
      pos.push(cx + width, cy, z);
      pos.push(cx, cy + thickness, z);
    }
    for (let i = 0; i < segs; i++) {
      const a = i * 3;
      const b = (i + 1) * 3;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
      idx.push(a + 1, a + 2, b + 1, a + 2, b + 2, b + 1);
      idx.push(a + 2, a, b + 2, a, b, b + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    parts.push(g.toNonIndexed());
    g.dispose();
  }

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return applyVertexShadingAndNoise(
    merged,
    0.04,
    null,
    new THREE.Color(1.0, 1.0, 1.0),
    new THREE.Color(0.84, 0.93, 1.0)
  );
}

/**
 * True 3D Teardrop Triangle Mesh for falling raindroplets via LatheGeometry.
 */
function buildRaindropGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.58),
    new THREE.Vector2(0.24, -0.48),
    new THREE.Vector2(0.32, -0.26),
    new THREE.Vector2(0.26, 0.04),
    new THREE.Vector2(0.14, 0.48),
    new THREE.Vector2(0.05, 0.95),
    new THREE.Vector2(0.0, 1.35),
  ];
  const geo = new THREE.LatheGeometry(pts, 8);
  geo.computeVertexNormals();
  return geo;
}

/**
 * True 3D Hex-Star Crystal Triangle Mesh for snowflakes.
 */
function buildSnowflakeGeometry(): THREE.BufferGeometry {
  const vanes: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.OctahedronGeometry(0.45, 0);
    g.scale(1.15, 0.22, 0.28);
    g.rotateY((k * Math.PI) / 3);
    vanes.push(g.toNonIndexed());
  }
  const core = new THREE.OctahedronGeometry(0.22, 0);
  vanes.push(core.toNonIndexed());

  const merged = mergeGeometries(vanes, false);
  vanes.forEach((v) => v.dispose());
  merged.computeVertexNormals();
  return merged;
}

export function createWeatherSystem(onUpdated: () => void): WeatherSystem {
  const group = new THREE.Group();
  group.visible = false;

  let status: WeatherSnapshot['status'] = 'idle';
  let lastUpdatedIso: string | null = null;
  let errorText: string | null = null;
  let playing = true;
  let speedMult = 180;
  let realAltMode = false;
  let showLowClouds = true;
  let showMidClouds = true;
  let showHighClouds = true;
  let showPrecip = true;
  let visible = false;
  let selectedStationId = 'wx-zurich';
  let stations: WeatherStationLive[] = [];
  let fetchInFlight = false;
  const pendingCityFetches = new Set<string>();

  const MAX_PUFFS = 1200;
  const MAX_DECKS = 700;
  const MAX_CIRRUS = 600;
  const MAX_NEEDLES = 220;
  const MAX_RAIN = 2200;
  const MAX_SNOW = 800;

  const puffGeo = buildCumulusClusterGeometry();
  const puffMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.02,
    transparent: true,
    opacity: 0.92,
    depthWrite: true,
  });
  const puffMesh = new THREE.InstancedMesh(puffGeo, puffMat, MAX_PUFFS);
  puffMesh.frustumCulled = false;
  puffMesh.count = 0;

  const deckGeo = buildStratusDeckGeometry();
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const deckMesh = new THREE.InstancedMesh(deckGeo, deckMat, MAX_DECKS);
  deckMesh.frustumCulled = false;
  deckMesh.count = 0;

  const cirrusGeo = buildCirrusWispGeometry();
  const cirrusMat = new THREE.MeshStandardMaterial({
    color: 0xf0f9ff,
    vertexColors: true,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.14,
    roughness: 0.85,
    transparent: true,
    opacity: 0.66,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const cirrusMesh = new THREE.InstancedMesh(cirrusGeo, cirrusMat, MAX_CIRRUS);
  cirrusMesh.frustumCulled = false;
  cirrusMesh.count = 0;

  const needleGeo = new THREE.ConeGeometry(1.0, 7.2, 6);
  needleGeo.rotateX(Math.PI / 2);
  const needleMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.65,
  });
  const needleMesh = new THREE.InstancedMesh(needleGeo, needleMat, MAX_NEEDLES);
  needleMesh.frustumCulled = false;
  needleMesh.count = 0;

  // True 3D Triangle Mesh Raindroplets
  const rainGeo = buildRaindropGeometry();
  const rainMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.28,
    roughness: 0.14,
    metalness: 0.12,
    transparent: true,
    opacity: 0.86,
  });
  const rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, MAX_RAIN);
  rainMesh.frustumCulled = false;
  rainMesh.count = 0;

  // True 3D Triangle Mesh Hex-Crystal Snowflakes
  const snowGeo = buildSnowflakeGeometry();
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xcbd5e1,
    emissiveIntensity: 0.22,
    roughness: 0.35,
    metalness: 0.05,
    transparent: true,
    opacity: 0.9,
  });
  const snowMesh = new THREE.InstancedMesh(snowGeo, snowMat, MAX_SNOW);
  snowMesh.frustumCulled = false;
  snowMesh.count = 0;

  group.add(puffMesh, deckMesh, cirrusMesh, needleMesh, rainMesh, snowMesh);

  let parcels: CloudParcel[] = [];
  let drops: PrecipDrop[] = [];
  let needles: WindNeedle[] = [];

  const hash01 = (seed: number) => {
    const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return s - Math.floor(s);
  };

  const rebuildSynopticObjects = () => {
    parcels = [];
    drops = [];
    needles = [];

    for (let sIdx = 0; sIdx < stations.length; sIdx++) {
      const st = stations[sIdx];
      const latStretch = 1 / Math.max(0.28, Math.cos(st.lat * RAD_DEG));

      for (let w = 0; w < 4; w++) {
        needles.push({
          stationIdx: sIdx,
          offsetLon: (hash01(sIdx * 31 + w * 7) - 0.5) * 6.5 * latStretch,
          offsetLat: (hash01(sIdx * 37 + w * 11) - 0.5) * 5.2,
          phase: hash01(sIdx * 43 + w * 13),
        });
      }

      // 1) Convective Cumulus / Towering Cumulonimbus puffs
      if (st.cloudForm === 'cumulonimbus') {
        const numCells = st.precipKind === 'thunderstorm' ? 4 : 3;
        for (let c = 0; c < numCells; c++) {
          const oLon = (hash01(sIdx * 101 + c * 3) - 0.5) * 4.5 * latStretch;
          const oLat = (hash01(sIdx * 103 + c * 5) - 0.5) * 3.8;
          const phase = hash01(sIdx * 107 + c * 7);
          const tiers = 4;
          for (let t = 0; t < tiers; t++) {
            const frac = t / (tiers - 1);
            const altM = st.cloudBaseM + frac * (st.cloudTopM - st.cloudBaseM);
            const darkFactor = t === 0 ? 0.5 : 0.68 + frac * 0.32;
            const col = new THREE.Color(darkFactor, darkFactor * 1.02, Math.min(1, darkFactor * 1.08));
            parcels.push({
              stationIdx: sIdx,
              deck: t === 0 ? 'low' : t < 3 ? 'mid' : 'high',
              kind: 'cbTower',
              baseOffsetLon: oLon + (hash01(sIdx * 19 + t) - 0.5) * 0.9,
              baseOffsetLat: oLat + (hash01(sIdx * 23 + t) - 0.5) * 0.8,
              phase,
              phaseSpeed: 0.045,
              altM,
              scaleX: (9.5 + (1 - frac) * 4) * (0.85 + hash01(t + sIdx) * 0.4),
              scaleY: 8.5 + frac * 4.2,
              scaleZ: (9.5 + (1 - frac) * 4) * (0.85 + hash01(t * 2 + sIdx) * 0.4),
              yawOffset: hash01(sIdx * 29 + t * 11) * Math.PI * 2,
              color: col,
            });
          }
          // Spreading top anvil canopy
          parcels.push({
            stationIdx: sIdx,
            deck: 'high',
            kind: 'stratus',
            baseOffsetLon: oLon,
            baseOffsetLat: oLat,
            phase,
            phaseSpeed: 0.045,
            altM: st.cloudTopM,
            scaleX: 25,
            scaleY: 4.0,
            scaleZ: 19,
            yawOffset: hash01(sIdx * 41 + c) * Math.PI * 2,
            color: new THREE.Color(0.88, 0.92, 0.98),
          });
        }
      } else if (st.cloudForm === 'cumulus' || st.cloudLowPct >= 14) {
        const count = Math.max(3, Math.round((Math.max(st.cloudLowPct, 24) / 100) * 10));
        for (let c = 0; c < count; c++) {
          const oLon = (hash01(sIdx * 53 + c * 9) - 0.5) * 6.0 * latStretch;
          const oLat = (hash01(sIdx * 59 + c * 13) - 0.5) * 4.8;
          const phase = hash01(sIdx * 61 + c * 17);
          const puffR = 7.2 + hash01(sIdx * 67 + c) * 7.2;
          parcels.push({
            stationIdx: sIdx,
            deck: 'low',
            kind: 'cumulus',
            baseOffsetLon: oLon,
            baseOffsetLat: oLat,
            phase,
            phaseSpeed: 0.04,
            altM: st.cloudBaseM > 0 ? st.cloudBaseM + hash01(c * 7 + sIdx) * 900 : 1450,
            scaleX: puffR * 1.25,
            scaleY: puffR * 0.78,
            scaleZ: puffR * 1.12,
            yawOffset: hash01(sIdx * 71 + c * 19) * Math.PI * 2,
            color: new THREE.Color(0.96, 0.98, 1.0),
          });
        }
      }

      // 2) Layered Stratus / Nimbostratus / Altostratus decks
      if (st.cloudForm === 'nimbostratus' || st.cloudForm === 'stratus') {
        const count = Math.max(3, Math.round((Math.max(st.cloudLowPct, st.cloudTotalPct) / 100) * 7));
        const isRainDeck = st.cloudForm === 'nimbostratus' || st.precipKind !== 'none';
        for (let c = 0; c < count; c++) {
          parcels.push({
            stationIdx: sIdx,
            deck: 'low',
            kind: 'stratus',
            baseOffsetLon: (hash01(sIdx * 71 + c * 3) - 0.5) * 6.8 * latStretch,
            baseOffsetLat: (hash01(sIdx * 73 + c * 5) - 0.5) * 5.2,
            phase: hash01(sIdx * 79 + c),
            phaseSpeed: 0.036,
            altM: (st.cloudBaseM || 800) + c * 220,
            scaleX: 18 + hash01(c + sIdx * 3) * 10,
            scaleY: isRainDeck ? 4.4 : 3.0,
            scaleZ: 15 + hash01(c * 2 + sIdx * 5) * 9,
            yawOffset: hash01(sIdx * 81 + c) * Math.PI * 2,
            color: isRainDeck ? new THREE.Color(0.52, 0.6, 0.72) : new THREE.Color(0.86, 0.9, 0.95),
          });
        }
      }

      if (st.cloudMidPct >= 22 || st.cloudForm === 'altostratus') {
        const count = Math.max(2, Math.round((Math.max(st.cloudMidPct, 28) / 100) * 6));
        for (let c = 0; c < count; c++) {
          parcels.push({
            stationIdx: sIdx,
            deck: 'mid',
            kind: 'stratus',
            baseOffsetLon: (hash01(sIdx * 83 + c * 7) - 0.5) * 7.2 * latStretch,
            baseOffsetLat: (hash01(sIdx * 89 + c * 11) - 0.5) * 5.5,
            phase: hash01(sIdx * 97 + c),
            phaseSpeed: 0.052,
            altM: 3200 + hash01(sIdx * 17 + c) * 2400,
            scaleX: 16 + hash01(c + sIdx) * 11,
            scaleY: 2.8,
            scaleZ: 12 + hash01(c * 3 + sIdx) * 8,
            yawOffset: hash01(sIdx * 93 + c) * Math.PI * 2,
            color: new THREE.Color(0.9, 0.94, 0.98),
          });
        }
      }

      // 3) High-Altitude Cirrus / Cirrostratus wisps
      if (st.cloudHighPct >= 14 || st.cloudForm === 'cirrus') {
        const count = Math.max(2, Math.round((Math.max(st.cloudHighPct, 24) / 100) * 7));
        for (let c = 0; c < count; c++) {
          parcels.push({
            stationIdx: sIdx,
            deck: 'high',
            kind: 'cirrus',
            baseOffsetLon: (hash01(sIdx * 113 + c * 5) - 0.5) * 8.0 * latStretch,
            baseOffsetLat: (hash01(sIdx * 127 + c * 9) - 0.5) * 6.0,
            phase: hash01(sIdx * 131 + c),
            phaseSpeed: 0.075,
            altM: 7800 + hash01(sIdx * 13 + c) * 3800,
            scaleX: 6.2 + hash01(c + sIdx) * 3.8,
            scaleY: 2.2,
            scaleZ: 20 + hash01(c * 2 + sIdx) * 14,
            yawOffset: (hash01(sIdx * 137 + c) - 0.5) * 0.45,
            color: new THREE.Color(0.93, 0.97, 1.0),
          });
        }
      }

      // 4) Real Precipitation 3D Triangle Drops & Snow Crystals
      if (st.precipKind !== 'none') {
        const isSnow = st.precipKind === 'lightSnow' || st.precipKind === 'heavySnow';
        const isLight =
          st.precipKind === 'drizzle' ||
          st.precipKind === 'lightRain' ||
          st.precipKind === 'lightSnow';
        const dropCount = isLight ? 28 : 48;
        for (let d = 0; d < dropCount; d++) {
          drops.push({
            stationIdx: sIdx,
            offsetLon: (hash01(sIdx * 149 + d * 7) - 0.5) * 4.4 * latStretch,
            offsetLat: (hash01(sIdx * 151 + d * 11) - 0.5) * 3.6,
            fallPhase: hash01(sIdx * 157 + d * 13),
            fallSpeed: isSnow ? 0.22 : isLight ? 0.55 : 0.9,
            isSnow,
            intensity: isLight ? 0.72 : 1.05,
            spinSeed: hash01(sIdx * 163 + d * 17) * Math.PI * 2,
          });
        }
      }
    }
  };

  const refreshLiveWeather = async (force = false) => {
    if (fetchInFlight && !force) return;
    fetchInFlight = true;
    status = 'loading';
    errorText = null;
    onUpdated();
    try {
      const res = await fetchGlobalLiveWeather();
      // Preserve any dynamic selected-city station appended by user navigation
      const dynamicExtras = stations.filter((s) => s.id.startsWith('wx-city-'));
      stations = [...res.stations, ...dynamicExtras];
      lastUpdatedIso = res.fetchedAtIso;
      status = 'live';
      if (!stations.some((s) => s.id === selectedStationId) && stations[0]) {
        selectedStationId = stations[0].id;
      }
      rebuildSynopticObjects();
      onUpdated();
    } catch (err) {
      status = 'error';
      errorText = err instanceof Error ? err.message : 'Unable to fetch Open-Meteo data';
      onUpdated();
    } finally {
      fetchInFlight = false;
    }
  };

  const focusCityLiveWeather = (name: string, region: string, lat: number, lon: number) => {
    // Check if an existing hub station is already nearby (< 2.4 deg)
    const nearby = stations.find(
      (s) => Math.hypot(s.lat - lat, (((s.lon - lon + 540) % 360) - 180)) < 2.4
    );
    if (nearby) {
      selectedStationId = nearby.id;
      onUpdated();
      return;
    }

    const cityId = `wx-city-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    selectedStationId = cityId;
    if (pendingCityFetches.has(cityId)) return;
    pendingCityFetches.add(cityId);

    void fetchPointLiveWeather(cityId, name, region, lat, lon)
      .then((liveSt) => {
        const idx = stations.findIndex((s) => s.id === cityId);
        if (idx >= 0) {
          stations[idx] = liveSt;
        } else {
          stations = [...stations, liveSt];
        }
        if (status === 'idle') {
          status = 'live';
          lastUpdatedIso = new Date().toISOString();
        }
        rebuildSynopticObjects();
        onUpdated();
      })
      .catch(() => {
        // Ignore transient point lookup error
      })
      .finally(() => {
        pendingCityFetches.delete(cityId);
      });
  };

  const tmpPos = new THREE.Vector3();
  const tmpNorm = new THREE.Vector3();
  const tmpNorth = new THREE.Vector3();
  const tmpFwd = new THREE.Vector3();
  const tmpRight = new THREE.Vector3();
  const tmpMat = new THREE.Matrix4();
  const tmpQuat = new THREE.Quaternion();
  const tmpRotQ = new THREE.Quaternion();
  const tmpEuler = new THREE.Euler();
  const tmpScale = new THREE.Vector3();
  const tmpColor = new THREE.Color();

  let simClockSec = 0;

  const computeAltUnits = (
    groundM: number,
    cloudAltM: number,
    uHS: number,
    gm: number
  ): number => {
    const effScale = realAltMode ? Math.max(uHS, 0.0022) : Math.max(uHS * 1.35, 0.014);
    const globeBoost = gm > 0.2 ? 1.15 : 1.0;
    return Math.max(0, groundM) * uHS + cloudAltM * effScale * globeBoost;
  };

  const alignTangentBasis = (
    lonDeg: number,
    normVec: THREE.Vector3,
    headingRad: number,
    gm: number
  ) => {
    const lonRad = lonDeg * RAD_DEG;
    tmpNorth.set(-Math.sin(lonRad), 0, Math.cos(lonRad));
    if (gm > 0.01) {
      tmpNorth.projectOnPlane(normVec);
    }
    if (tmpNorth.lengthSq() < 1e-6) {
      tmpNorth.set(1, 0, 0).projectOnPlane(normVec);
    }
    tmpNorth.normalize();
    tmpRight.crossVectors(tmpNorth, normVec);
    if (tmpRight.lengthSq() < 1e-6) tmpRight.set(1, 0, 0);
    else tmpRight.normalize();

    tmpFwd
      .copy(tmpNorth)
      .multiplyScalar(Math.cos(headingRad))
      .addScaledVector(tmpRight, Math.sin(headingRad));
    if (tmpFwd.lengthSq() < 1e-6) tmpFwd.set(0, 0, 1);
    else tmpFwd.normalize();

    tmpRight.crossVectors(normVec, tmpFwd);
    if (tmpRight.lengthSq() < 1e-6) tmpRight.set(1, 0, 0);
    else tmpRight.normalize();
  };

  const step = (
    dt: number,
    sampleGroundM: (lon: number, lat: number) => number,
    uHS: number,
    gK: number,
    gY: number,
    gm: number
  ) => {
    if (!visible || stations.length === 0) return;

    const animScale = playing ? (speedMult / 180) * dt : 0;
    simClockSec += dt;

    let puffIdx = 0;
    let deckIdx = 0;
    let cirrusIdx = 0;

    for (let i = 0; i < parcels.length; i++) {
      const p = parcels[i];
      if (p.deck === 'low' && !showLowClouds) continue;
      if (p.deck === 'mid' && !showMidClouds) continue;
      if (p.deck === 'high' && !showHighClouds) continue;

      const st = stations[p.stationIdx];
      if (!st) continue;
      const windHdg = windHeadingRad(p.deck === 'low' ? st.windDirDeg : st.wind80mDirDeg);
      const speedKmh = Math.max(4, p.deck === 'high' ? st.wind80mKmh * 1.85 : st.wind80mKmh);
      p.phase = (p.phase + animScale * p.phaseSpeed * (speedKmh / 24)) % 1;

      const driftCentered = p.phase - 0.5;
      const dLat = Math.cos(windHdg) * driftCentered * 4.8;
      const latScale = Math.max(0.28, Math.cos(st.lat * RAD_DEG));
      const dLon = (Math.sin(windHdg) * driftCentered * 5.2) / latScale;

      const curLat = THREE.MathUtils.clamp(st.lat + p.baseOffsetLat + dLat, -89.2, 89.2);
      const curLon = st.lon + p.baseOffsetLon + dLon;
      const rawG = sampleGroundM(curLon, curLat);
      const gM = Number.isFinite(rawG) ? rawG : 0;
      const hUnits = computeAltUnits(gM, p.altM, uHS, gm);
      const sDisk = ((90 - curLat) / 180) * DISK_RAD;

      morphPos(sDisk, curLon, hUnits, gK, gY, tmpPos);
      morphNormal(sDisk, curLon, gK, tmpNorm);
      alignTangentBasis(curLon, tmpNorm, windHdg + p.yawOffset, gm);

      tmpMat.makeBasis(tmpRight, tmpNorm, tmpFwd);
      tmpQuat.setFromRotationMatrix(tmpMat);

      const envelope = Math.sin(p.phase * Math.PI);
      const envScale = Math.max(0.26, Math.pow(envelope, 0.32));
      const globeScale = gm > 0.5 ? 0.72 : 1.0;

      tmpScale.set(
        p.scaleX * envScale * globeScale,
        p.scaleY * envScale * globeScale,
        p.scaleZ * envScale * globeScale
      );
      tmpMat.compose(tmpPos, tmpQuat, tmpScale);

      if (p.kind === 'cumulus' || p.kind === 'cbTower') {
        if (puffIdx < MAX_PUFFS) {
          puffMesh.setMatrixAt(puffIdx, tmpMat);
          if (p.kind === 'cbTower' && st.precipKind === 'thunderstorm') {
            const flash = Math.sin(simClockSec * 7.0 + p.stationIdx * 13.0) > 0.96 ? 1.55 : 1.0;
            tmpColor.setRGB(
              Math.min(1, p.color.r * flash),
              Math.min(1, p.color.g * flash),
              Math.min(1, p.color.b * flash * 1.05)
            );
            puffMesh.setColorAt(puffIdx, tmpColor);
          } else {
            puffMesh.setColorAt(puffIdx, p.color);
          }
          puffIdx++;
        }
      } else if (p.kind === 'stratus') {
        if (deckIdx < MAX_DECKS) {
          deckMesh.setMatrixAt(deckIdx, tmpMat);
          deckMesh.setColorAt(deckIdx, p.color);
          deckIdx++;
        }
      } else if (p.kind === 'cirrus') {
        if (cirrusIdx < MAX_CIRRUS) {
          cirrusMesh.setMatrixAt(cirrusIdx, tmpMat);
          cirrusMesh.setColorAt(cirrusIdx, p.color);
          cirrusIdx++;
        }
      }
    }

    puffMesh.count = puffIdx;
    puffMesh.instanceMatrix.needsUpdate = true;
    if (puffMesh.instanceColor) puffMesh.instanceColor.needsUpdate = true;

    deckMesh.count = deckIdx;
    deckMesh.instanceMatrix.needsUpdate = true;
    if (deckMesh.instanceColor) deckMesh.instanceColor.needsUpdate = true;

    cirrusMesh.count = cirrusIdx;
    cirrusMesh.instanceMatrix.needsUpdate = true;
    if (cirrusMesh.instanceColor) cirrusMesh.instanceColor.needsUpdate = true;

    // Step wind direction needles
    let nIdx = 0;
    for (let i = 0; i < needles.length && nIdx < MAX_NEEDLES; i++) {
      const nd = needles[i];
      const st = stations[nd.stationIdx];
      if (!st) continue;
      const windHdg = windHeadingRad(st.wind80mDirDeg);
      nd.phase = (nd.phase + animScale * 0.08 * (Math.max(5, st.wind80mKmh) / 24)) % 1;
      const drift = nd.phase - 0.5;
      const latScale = Math.max(0.28, Math.cos(st.lat * RAD_DEG));
      const curLat = THREE.MathUtils.clamp(
        st.lat + nd.offsetLat + Math.cos(windHdg) * drift * 5.0,
        -89,
        89
      );
      const curLon = st.lon + nd.offsetLon + (Math.sin(windHdg) * drift * 5.5) / latScale;
      const rawG = sampleGroundM(curLon, curLat);
      const gM = Number.isFinite(rawG) ? rawG : 0;
      const hUnits = computeAltUnits(gM, 650, uHS, gm);
      const sDisk = ((90 - curLat) / 180) * DISK_RAD;

      morphPos(sDisk, curLon, hUnits, gK, gY, tmpPos);
      morphNormal(sDisk, curLon, gK, tmpNorm);
      alignTangentBasis(curLon, tmpNorm, windHdg, gm);

      tmpMat.makeBasis(tmpRight, tmpNorm, tmpFwd);
      tmpQuat.setFromRotationMatrix(tmpMat);
      const env = Math.sin(nd.phase * Math.PI);
      const sc = Math.max(0.3, env) * (gm > 0.5 ? 0.65 : 1.0);
      tmpScale.set(sc, sc, sc * (0.8 + Math.min(1.6, st.wind80mKmh / 45)));
      tmpMat.compose(tmpPos, tmpQuat, tmpScale);
      needleMesh.setMatrixAt(nIdx, tmpMat);
      const fastT = THREE.MathUtils.clamp(st.wind80mKmh / 65, 0, 1);
      tmpColor.setRGB(0.2 + 0.5 * fastT, 0.72 + 0.22 * (1 - fastT), 0.98);
      needleMesh.setColorAt(nIdx, tmpColor);
      nIdx++;
    }
    needleMesh.count = nIdx;
    needleMesh.instanceMatrix.needsUpdate = true;
    if (needleMesh.instanceColor) needleMesh.instanceColor.needsUpdate = true;

    // Step 3D Triangle-Mesh Raindroplets & Hex-Crystal Snowflakes
    let rainIdx = 0;
    let snowIdx = 0;
    if (showPrecip) {
      for (let i = 0; i < drops.length; i++) {
        const dr = drops[i];
        const st = stations[dr.stationIdx];
        if (!st) continue;
        dr.fallPhase = (dr.fallPhase + dt * dr.fallSpeed * (playing ? 1 : 0.35)) % 1;

        const windHdg = windHeadingRad(st.windDirDeg);
        const curLat = THREE.MathUtils.clamp(
          st.lat + dr.offsetLat + Math.cos(windHdg) * dr.fallPhase * 0.45,
          -89,
          89
        );
        const curLon = st.lon + dr.offsetLon + Math.sin(windHdg) * dr.fallPhase * 0.45;
        const rawG = sampleGroundM(curLon, curLat);
        const gM = Number.isFinite(rawG) ? rawG : 0;
        const baseM = Math.max(850, st.cloudBaseM || 1200);
        const curAltM = baseM * (1 - dr.fallPhase);
        const hUnits = computeAltUnits(gM, curAltM, uHS, gm);
        const sDisk = ((90 - curLat) / 180) * DISK_RAD;

        morphPos(sDisk, curLon, hUnits, gK, gY, tmpPos);
        morphNormal(sDisk, curLon, gK, tmpNorm);
        alignTangentBasis(curLon, tmpNorm, windHdg, gm);

        tmpMat.makeBasis(tmpRight, tmpNorm, tmpFwd);
        tmpQuat.setFromRotationMatrix(tmpMat);

        const globeScale = gm > 0.5 ? 0.72 : 1.0;

        if (dr.isSnow) {
          if (snowIdx >= MAX_SNOW) continue;
          const spin = simClockSec * 2.2 + dr.spinSeed;
          tmpEuler.set(spin * 0.6, spin, spin * 0.4);
          tmpRotQ.setFromEuler(tmpEuler);
          tmpQuat.multiply(tmpRotQ);
          const sc = (1.6 + 0.7 * dr.intensity) * globeScale;
          tmpScale.set(sc, sc, sc);
          tmpMat.compose(tmpPos, tmpQuat, tmpScale);
          snowMesh.setMatrixAt(snowIdx, tmpMat);
          snowIdx++;
        } else {
          if (rainIdx >= MAX_RAIN) continue;
          // Wind slant along local +Z (tmpFwd) so falling droplets streak naturally with wind speed
          const windTilt = THREE.MathUtils.clamp(st.windKmh / 140, 0.05, 0.42);
          tmpEuler.set(-windTilt, 0, 0);
          tmpRotQ.setFromEuler(tmpEuler);
          tmpQuat.multiply(tmpRotQ);
          const wSc = (1.45 + 0.45 * dr.intensity) * globeScale;
          const hSc = (3.4 + 1.4 * dr.intensity) * globeScale;
          tmpScale.set(wSc, hSc, wSc);
          tmpMat.compose(tmpPos, tmpQuat, tmpScale);
          rainMesh.setMatrixAt(rainIdx, tmpMat);
          rainIdx++;
        }
      }
    }
    rainMesh.count = rainIdx;
    rainMesh.instanceMatrix.needsUpdate = true;
    snowMesh.count = snowIdx;
    snowMesh.instanceMatrix.needsUpdate = true;
  };

  return {
    group,
    refreshLiveWeather,
    focusCityLiveWeather,
    setPlaying: (p) => {
      playing = p;
    },
    setSpeedMult: (s) => {
      speedMult = s;
    },
    setRealAltMode: (r) => {
      realAltMode = r;
    },
    setLayerFilters: (f) => {
      if (f.low !== undefined) showLowClouds = f.low;
      if (f.mid !== undefined) showMidClouds = f.mid;
      if (f.high !== undefined) showHighClouds = f.high;
      if (f.precip !== undefined) showPrecip = f.precip;
    },
    selectStation: (id) => {
      if (stations.some((s) => s.id === id)) {
        selectedStationId = id;
      }
    },
    getSnapshot: () => ({
      status,
      lastUpdatedIso,
      errorText,
      playing,
      speedMult,
      realAltMode,
      showLowClouds,
      showMidClouds,
      showHighClouds,
      showPrecip,
      selectedStationId,
      stations,
    }),
    step,
    setVisible: (v) => {
      const becameVisible = !visible && v;
      visible = v;
      group.visible = v;
      if (becameVisible && status === 'idle') {
        void refreshLiveWeather();
      }
    },
    dispose: () => {
      puffGeo.dispose();
      puffMat.dispose();
      deckGeo.dispose();
      deckMat.dispose();
      cirrusGeo.dispose();
      cirrusMat.dispose();
      needleGeo.dispose();
      needleMat.dispose();
      rainGeo.dispose();
      rainMat.dispose();
      snowGeo.dispose();
      snowMat.dispose();
    },
  };
}
