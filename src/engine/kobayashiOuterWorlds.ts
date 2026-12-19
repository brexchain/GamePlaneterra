import * as THREE from 'three';
import {
  KOBAYASHI_INNER_ICE_R,
  KOBAYASHI_N1_RING_R,
  KOBAYASHI_N2_RING_R,
  KOBAYASHI_OUTER_HOTSPOT_R,
  KOBAYASHI_OUTER_LANDS,
  KOBAYASHI_OUTER_RING_R,
  KobayashiBiome,
  KobayashiLandDef,
} from '../data/kobayashiLands';
import { HSUN, RAD_DEG } from './astronomy';
import {
  DEFAULT_DOME_CONVEXITY,
  DEFAULT_DOME_HEIGHT,
  DEFAULT_FIRMAMENT_SHAPE,
  DEFAULT_FIRMAMENT_SHELL_THICKNESS,
  DEFAULT_FIRMAMENT_WATER_IOR,
  DOME_MAX_DOME_HITS,
  DOME_MAX_SEGMENTS,
  DOME_TOTAL_RAYS,
  DomeTraceVisualResult,
  domeHeightAtRadius,
  FirmamentShapeMode,
  projectDirToFirmamentSurface,
  traceDomeMultiBounceVisuals,
} from './domeRaytracer';

export interface KobayashiUpdateParams {
  visible: boolean;
  sunLocalPos: THREE.Vector3;
  dayNight: boolean;
  timeSec: number;
  tfeUnionMode: boolean;
  unionCampLocalPos: THREE.Vector3;
  showCausticRays: boolean;
  domeHeight?: number;
  domeConvexity?: number;
  firmamentShape?: FirmamentShapeMode;
  waterIor?: number;
  shellThickness?: number;
  selectedLandId?: number | null;
}

export interface KobayashiOuterWorldsSystem {
  group: THREE.Group;
  anchors: {
    n1Ring: THREE.Vector3;
    landsCluster: THREE.Vector3;
    hotspot: THREE.Vector3;
    outerWall: THREE.Vector3;
  };
  landPeaks: Map<number, THREE.Vector3>;
  findLandAtXZ: (x: number, z: number) => KobayashiLandDef | null;
  sampleSurfaceHeightAtXZ: (x: number, z: number) => number;
  getLastTraceStats: () => DomeTraceVisualResult | null;
  update: (params: KobayashiUpdateParams) => void;
  dispose: () => void;
}

function createColdGlowTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const ctx = cv.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0.0, 'rgba(240, 253, 255, 1.0)');
  g.addColorStop(0.18, 'rgba(125, 227, 255, 0.92)');
  g.addColorStop(0.45, 'rgba(56, 189, 248, 0.42)');
  g.addColorStop(0.75, 'rgba(14, 165, 233, 0.12)');
  g.addColorStop(1.0, 'rgba(14, 165, 233, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createGroundAbsorbTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 64;
  const ctx = cv.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0.0, 'rgba(255, 251, 214, 1.0)');
  g.addColorStop(0.28, 'rgba(251, 191, 36, 0.88)');
  g.addColorStop(0.58, 'rgba(56, 189, 248, 0.35)');
  g.addColorStop(1.0, 'rgba(56, 189, 248, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function hash2d(x: number, y: number, seed: number): number {
  const h = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return h - Math.floor(h);
}

function smoothNoise2d(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2d(ix, iy, seed);
  const b = hash2d(ix + 1, iy, seed);
  const c = hash2d(ix, iy + 1, seed);
  const d = hash2d(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbmIsland(x: number, y: number, seed: number): number {
  let v = 0;
  let amp = 0.54;
  let freq = 1.0;
  for (let i = 0; i < 4; i++) {
    v += amp * smoothNoise2d(x * freq, y * freq, seed + i * 19.3);
    freq *= 2.08;
    amp *= 0.48;
  }
  return v;
}

function sampleContourRadius(theta: number, land: KobayashiLandDef): number {
  const c = land.contour;
  if (!c || c.length === 0) {
    return (
      0.84 +
      0.16 * Math.sin(theta * 2 + land.seed * 0.37) +
      0.1 * Math.cos(theta * 3 - land.seed * 0.71)
    );
  }
  const twoPi = Math.PI * 2;
  const tNorm = (((theta % twoPi) + twoPi) % twoPi) / twoPi;
  const fIdx = tNorm * c.length;
  const i0 = Math.floor(fIdx) % c.length;
  const i1 = (i0 + 1) % c.length;
  const frac = fIdx - Math.floor(fIdx);
  const base = c[i0] * (1 - frac) + c[i1] * frac;
  // Subtle organic hand-inked coastline micro-ripple matching woodblock edges
  const micro =
    0.022 * Math.sin(theta * 11 + land.seed * 0.41) +
    0.014 * Math.cos(theta * 17 - land.seed * 0.73);
  return Math.max(0.14, base + micro);
}

function evaluateLandElevation(
  land: KobayashiLandDef,
  dirX: number,
  dirZ: number,
  rn: number
): number {
  if (rn >= 0.999) return -2.2;
  const nVal = fbmIsland(dirX * rn * 3.1 + 3.1, dirZ * rn * 3.1 + 1.7, land.seed);
  const fine = fbmIsland(dirX * rn * 7.2 - 1.3, dirZ * rn * 7.2 + 4.9, land.seed + 91.7);
  const ridge = Math.pow(1.0 - Math.abs(nVal * 2.0 - 1.0), 1.35);
  const fjordCut = Math.abs(Math.sin(Math.atan2(dirZ, dirX) * 4.0 + land.seed * 0.6)) * smoothstepJS(0.45, 0.92, rn);
  const stepped = Math.floor(nVal * 5.0) * 0.048 + nVal * 0.54;
  const dome = Math.pow(Math.max(0, 1.0 - rn * rn * 0.92), 0.78);
  // Crisp coastal ink cliff so each island fills its full Kobayashi hand-drawn silhouette cleanly
  const coastalDrop = rn > 0.91 ? Math.max(0, (0.985 - rn) / 0.075) : 1.0;
  const coastalShelf = 1.65 * smoothstepJS(0.985, 0.88, rn);

  let biomeShape = 1.0;
  if (land.biome === 'volcanic') {
    const calderaBowl = rn < 0.24 ? -0.32 * (1.0 - rn / 0.24) : 0.22 * Math.exp(-Math.pow((rn - 0.34) / 0.16, 2));
    biomeShape = 1.05 + calderaBowl + 0.18 * ridge;
  } else if (land.biome === 'ochre') {
    const mesa = Math.min(1.0, Math.floor((1.0 - rn) * 4.5) / 4.0 + 0.42);
    biomeShape = 0.88 + 0.26 * mesa;
  } else if (land.biome === 'alpine') {
    biomeShape = 0.96 + 0.36 * ridge;
  } else if (land.biome === 'emerald') {
    biomeShape = 0.92 - 0.14 * fjordCut + 0.14 * fine;
  }

  const rawH =
    coastalShelf +
    dome *
      biomeShape *
      (land.peakHeight * (0.46 + 0.54 * stepped + 0.14 * fine) +
        land.peakHeight * 0.32 * ridge) *
      coastalDrop -
    0.25;
  return rawH;
}

function smoothstepJS(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

// Crisp cartographic land palettes that stand out clearly against the surrounding glacial ice sheet
const BIOME_PALETTES: Record<
  KobayashiBiome,
  {
    shore: [number, number, number];
    low: [number, number, number];
    mid: [number, number, number];
    rock: [number, number, number];
    crest: [number, number, number];
  }
> = {
  emerald: {
    shore: [0.36, 0.31, 0.21],
    low: [0.16, 0.31, 0.16],
    mid: [0.23, 0.40, 0.20],
    rock: [0.38, 0.37, 0.31],
    crest: [0.66, 0.63, 0.56],
  },
  ochre: {
    shore: [0.46, 0.37, 0.24],
    low: [0.39, 0.27, 0.16],
    mid: [0.54, 0.37, 0.20],
    rock: [0.60, 0.44, 0.28],
    crest: [0.78, 0.66, 0.48],
  },
  volcanic: {
    shore: [0.28, 0.25, 0.23],
    low: [0.21, 0.19, 0.18],
    mid: [0.34, 0.26, 0.22],
    rock: [0.48, 0.35, 0.29],
    crest: [0.70, 0.51, 0.37],
  },
  alpine: {
    shore: [0.33, 0.31, 0.28],
    low: [0.22, 0.27, 0.22],
    mid: [0.35, 0.37, 0.33],
    rock: [0.50, 0.50, 0.47],
    crest: [0.79, 0.81, 0.83],
  },
  tundra: {
    shore: [0.39, 0.34, 0.26],
    low: [0.30, 0.28, 0.20],
    mid: [0.41, 0.36, 0.26],
    rock: [0.51, 0.44, 0.35],
    crest: [0.71, 0.66, 0.59],
  },
  glacier: {
    shore: [0.30, 0.30, 0.28],
    low: [0.23, 0.28, 0.27],
    mid: [0.35, 0.40, 0.39],
    rock: [0.51, 0.55, 0.57],
    crest: [0.80, 0.85, 0.90],
  },
};

function lerp3(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  const k = Math.max(0, Math.min(1, t));
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

function buildMergedOuterLands(lands: ReadonlyArray<KobayashiLandDef>): {
  landsGeo: THREE.BufferGeometry;
  shoreGeo: THREE.BufferGeometry;
  peakMap: Map<number, THREE.Vector3>;
} {
  const radRings = 22;
  const angSegs = 72;
  const vertsPerLand = (radRings + 1) * angSegs;
  const trisPerLand = radRings * angSegs * 2;
  const totalVerts = lands.length * vertsPerLand;
  const totalIndices = lands.length * trisPerLand * 3;

  const positions = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);
  const indices = new Uint32Array(totalIndices);
  const shorePositions = new Float32Array(lands.length * angSegs * 2 * 3);
  const peakMap = new Map<number, THREE.Vector3>();

  let vOffset = 0;
  let iOffset = 0;
  let shorePtr = 0;

  for (let li = 0; li < lands.length; li++) {
    const land = lands[li];
    const cx = land.wx;
    const cz = land.wz;
    const rotRad = land.rotDeg * RAD_DEG;
    const cosR = Math.cos(rotRad);
    const sinR = Math.sin(rotRad);
    const pal = BIOME_PALETTES[land.biome];

    let maxH = -Infinity;
    let peakX = cx;
    let peakY = land.peakHeight * 0.65;
    let peakZ = cz;
    const ring0Xs = new Float32Array(angSegs);
    const ring0Zs = new Float32Array(angSegs);

    for (let rIdx = 0; rIdx <= radRings; rIdx++) {
      const rn = rIdx / radRings; // 0 = summit spine, 1 = outer skirt below flat y = 0 plane
      for (let aIdx = 0; aIdx < angSegs; aIdx++) {
        const theta = (aIdx / angSegs) * Math.PI * 2;
        const dirX = Math.cos(theta);
        const dirZ = Math.sin(theta);

        const contourR = sampleContourRadius(theta, land);
        const lx = dirX * land.majorRx * rn * contourR;
        const lz = dirZ * land.majorRz * rn * contourR;

        let wx = cx + lx * cosR - lz * sinR;
        let wz = cz + lx * sinR + lz * cosR;
        const wr = Math.hypot(wx, wz) || 1;
        if (wr < KOBAYASHI_INNER_ICE_R + 58) {
          const sc = (KOBAYASHI_INNER_ICE_R + 58) / wr;
          wx *= sc;
          wz *= sc;
        } else if (wr > KOBAYASHI_OUTER_RING_R - 22) {
          const sc = (KOBAYASHI_OUTER_RING_R - 22) / wr;
          wx *= sc;
          wz *= sc;
        }

        const wy =
          rIdx === radRings ? -2.2 : evaluateLandElevation(land, dirX, dirZ, rn);

        if (wy > maxH) {
          maxH = wy;
          peakX = wx;
          peakY = wy;
          peakZ = wz;
        }
        // Record shoreline perimeter ring right along the ink coast at y = 0.45
        if (rIdx === radRings - 2) {
          ring0Xs[aIdx] = wx;
          ring0Zs[aIdx] = wz;
        }

        const pIdx = (vOffset + rIdx * angSegs + aIdx) * 3;
        positions[pIdx] = wx;
        positions[pIdx + 1] = wy;
        positions[pIdx + 2] = wz;

        const nVal = fbmIsland(dirX * rn * 3.4 + 3.1, dirZ * rn * 3.4 + 1.7, land.seed);
        const hNorm = Math.max(0, Math.min(1, wy / Math.max(12, land.peakHeight * 0.92)));

        let rgb: [number, number, number];
        if (wy <= 1.4 || rn >= 0.9) {
          const shoreBlend = smoothstepJS(0.0, 2.2, Math.max(0, wy));
          rgb = lerp3(pal.shore, pal.low, shoreBlend * 0.85);
        } else if (hNorm < 0.34) {
          rgb = lerp3(pal.low, pal.mid, hNorm / 0.34);
        } else if (hNorm < 0.68) {
          rgb = lerp3(pal.mid, pal.rock, (hNorm - 0.34) / 0.34);
        } else {
          rgb = lerp3(pal.rock, pal.crest, (hNorm - 0.68) / 0.32);
        }

        const microTone = 0.88 + 0.22 * nVal;
        colors[pIdx] = Math.min(1, rgb[0] * microTone);
        colors[pIdx + 1] = Math.min(1, rgb[1] * microTone);
        colors[pIdx + 2] = Math.min(1, rgb[2] * microTone);
      }
    }

    peakMap.set(land.id, new THREE.Vector3(peakX, Math.max(8, peakY), peakZ));

    for (let aIdx = 0; aIdx < angSegs; aIdx++) {
      const nextA = (aIdx + 1) % angSegs;
      shorePositions[shorePtr++] = ring0Xs[aIdx];
      shorePositions[shorePtr++] = 0.48;
      shorePositions[shorePtr++] = ring0Zs[aIdx];
      shorePositions[shorePtr++] = ring0Xs[nextA];
      shorePositions[shorePtr++] = 0.48;
      shorePositions[shorePtr++] = ring0Zs[nextA];
    }

    for (let rIdx = 0; rIdx < radRings; rIdx++) {
      for (let aIdx = 0; aIdx < angSegs; aIdx++) {
        const nextA = (aIdx + 1) % angSegs;
        const a = vOffset + rIdx * angSegs + aIdx;
        const b = vOffset + rIdx * angSegs + nextA;
        const c = vOffset + (rIdx + 1) * angSegs + aIdx;
        const d = vOffset + (rIdx + 1) * angSegs + nextA;

        indices[iOffset++] = a;
        indices[iOffset++] = c;
        indices[iOffset++] = b;

        indices[iOffset++] = b;
        indices[iOffset++] = c;
        indices[iOffset++] = d;
      }
    }

    vOffset += vertsPerLand;
  }

  const landsGeo = new THREE.BufferGeometry();
  landsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  landsGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  landsGeo.setIndex(new THREE.BufferAttribute(indices, 1));
  landsGeo.computeVertexNormals();

  const shoreGeo = new THREE.BufferGeometry();
  shoreGeo.setAttribute('position', new THREE.BufferAttribute(shorePositions, 3));

  return { landsGeo, shoreGeo, peakMap };
}

function buildCircularLineGeo(radius: number, y: number, segments = 192): THREE.BufferGeometry {
  const arr = new Float32Array((segments + 1) * 3);
  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * Math.PI * 2;
    arr[i * 3] = Math.cos(t) * radius;
    arr[i * 3 + 1] = y;
    arr[i * 3 + 2] = Math.sin(t) * radius;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  return geo;
}

export function createKobayashiOuterWorldsSystem(): KobayashiOuterWorldsSystem {
  const group = new THREE.Group();
  group.visible = false;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // 1. Crisp White Polar Glacier Ice Sheet at Level 0 (matching inner water / flat plane of inertia)
  const iceUniforms = {
    uRealSunPos: { value: new THREE.Vector3(0, HSUN, 500) },
    uHotspotPos: { value: new THREE.Vector3(0, 48, -KOBAYASHI_OUTER_HOTSPOT_R) },
    uCuspPos: { value: new THREE.Vector3(0, HSUN * 0.88, -500) },
    uDayNight: { value: 1.0 },
    uTime: { value: 0.0 },
  };

  const iceGeo = trackGeo(
    new THREE.RingGeometry(KOBAYASHI_INNER_ICE_R - 1.5, KOBAYASHI_OUTER_RING_R + 4, 160, 12)
  );
  iceGeo.rotateX(-Math.PI / 2);

  const iceMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: iceUniforms,
      side: THREE.FrontSide,
      vertexShader: `
        varying vec3 vWorldLocal;
        void main() {
          vWorldLocal = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uRealSunPos;
        uniform vec3 uHotspotPos;
        uniform vec3 uCuspPos;
        uniform float uDayNight;
        uniform float uTime;
        varying vec3 vWorldLocal;

        float hash2(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float noise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x),
            mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        float fbmFast(vec2 p) {
          return 0.62 * noise2(p) + 0.38 * noise2(p * 2.13 + vec2(3.7, -1.9));
        }

        void main() {
          vec2 xz = vWorldLocal.xz;
          float r = length(xz);
          float ang = atan(xz.x, xz.y);

          // Luminous glacial ice sheet, blue-ice lead veins & sastrugi snow texture vs dark textured islands
          float n1 = fbmFast(xz * 0.0068);
          float n2 = fbmFast(xz * 0.028 + vec2(4.1, -2.7));
          float n3 = fbmFast(xz * 0.072 + vec2(-6.3, 2.1));
          float grain = hash2(floor(xz * 0.55)) * 0.028 - 0.014;

          vec3 frostSnow = vec3(0.90, 0.955, 0.99);
          vec3 packIce = vec3(0.73, 0.86, 0.955);
          vec3 glacialBlue = vec3(0.49, 0.70, 0.87);

          vec3 baseCol = mix(packIce, frostSnow, smoothstep(0.22, 0.82, n1 * 0.65 + n2 * 0.35)) + grain;

          // Subtle crevasse & frozen pressure-ridge fracture lines across the polar ice sheet
          float ridgeField = abs(fbmFast(xz * 0.014 + vec2(n1 * 1.9, n2 * 1.5)) - 0.5);
          float crevasseVein = exp(-pow(ridgeField / 0.032, 2.0));
          baseCol = mix(baseCol, glacialBlue, crevasseVein * 0.42);

          // Wind-swept sastrugi frost shimmer streaks
          float sastrugi = smoothstep(0.42, 0.76, sin(r * 0.18 + n3 * 4.5) * 0.5 + 0.5);
          baseCol = mix(baseCol, vec3(0.95, 0.985, 1.0), sastrugi * 0.14);

          // Crisp glacial ice-shelf tint near inner Antarctic rim and outer containment sea
          float innerShelf = 1.0 - smoothstep(${KOBAYASHI_INNER_ICE_R.toFixed(1)}, ${(KOBAYASHI_INNER_ICE_R + 78).toFixed(1)}, r);
          baseCol = mix(baseCol, vec3(0.62, 0.81, 0.94), innerShelf * 0.36);

          float outerShelfEdge = smoothstep(${(KOBAYASHI_OUTER_RING_R - 135).toFixed(1)}, ${KOBAYASHI_OUTER_RING_R.toFixed(1)}, r);
          baseCol = mix(baseCol, vec3(0.60, 0.78, 0.91), outerShelfEdge * 0.38);

          // Kobayashi signature crisp double ink boundary circle around the central Earth disk
          float innerInk1 = exp(-pow((r - ${(KOBAYASHI_INNER_ICE_R + 6).toFixed(1)}) / 2.2, 2.0));
          float innerInk2 = exp(-pow((r - ${(KOBAYASHI_INNER_ICE_R + 44).toFixed(1)}) / 1.9, 2.0));
          baseCol = mix(baseCol, vec3(0.06, 0.09, 0.14), clamp(innerInk1 + innerInk2, 0.0, 1.0) * 0.86);

          // Alternating antique map border scale bar inside outer containment rim
          if (r > ${(KOBAYASHI_OUTER_RING_R - 26).toFixed(1)}) {
            float borderLine = exp(-pow((r - ${(KOBAYASHI_OUTER_RING_R - 24).toFixed(1)}) / 1.8, 2.0));
            float tickBand = smoothstep(${(KOBAYASHI_OUTER_RING_R - 22).toFixed(1)}, ${(KOBAYASHI_OUTER_RING_R - 19).toFixed(1)}, r);
            float blockPattern = step(0.0, sin(ang * 18.0));
            baseCol = mix(baseCol, vec3(0.08, 0.11, 0.16), tickBand * blockPattern * 0.82);
            baseCol = mix(baseCol, vec3(0.08, 0.10, 0.15), borderLine * 0.75);
          }

          float dSun = length(xz - uRealSunPos.xz);
          float realSunGrazing = exp(-dSun * 0.00145) * (1.0 - smoothstep(1050.0, 1720.0, r) * 0.68);

          float dHot = length(xz - uHotspotPos.xz);
          float coldHotspot = exp(-(dHot * dHot) / (2.0 * 300.0 * 300.0));
          float innerCausticRing = exp(-pow((dHot - 95.0) / 36.0, 2.0)) * 0.30;
          float dCusp = length(xz - uCuspPos.xz);
          float cuspColdWash = exp(-dCusp * 0.00155) * 0.14;

          float ambient = mix(0.96, 0.64, uDayNight);
          vec3 litCol = baseCol * (ambient + realSunGrazing * 0.22 * uDayNight);
          litCol += vec3(0.18, 0.11, 0.02) * realSunGrazing * uDayNight;
          litCol = mix(litCol, vec3(0.56, 0.90, 1.0), clamp((coldHotspot * 0.28 + innerCausticRing * 0.42 + cuspColdWash * 0.32), 0.0, 0.46) * mix(0.38, 0.95, uDayNight));

          // Faint cartographic N1/N2 reference rings
          float n1Track = exp(-pow((r - ${KOBAYASHI_N1_RING_R.toFixed(1)}) / 2.6, 2.0));
          float n2Track = exp(-pow((r - ${KOBAYASHI_N2_RING_R.toFixed(1)}) / 2.6, 2.0));
          litCol = mix(litCol, vec3(0.16, 0.30, 0.44), (n1Track + n2Track) * 0.16);

          gl_FragColor = vec4(litCol, 1.0);
        }
      `,
    })
  );

  const iceMesh = new THREE.Mesh(iceGeo, iceMat);
  iceMesh.position.y = 0.0;
  group.add(iceMesh);

  // 2. Underside Aged Crust Slab
  const underSlabGeo = trackGeo(
    new THREE.RingGeometry(KOBAYASHI_INNER_ICE_R - 2, KOBAYASHI_OUTER_RING_R + 14, 160, 1)
  );
  underSlabGeo.rotateX(Math.PI / 2);
  const underSlabMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b1626,
      roughness: 0.85,
      metalness: 0.08,
    })
  );
  const underSlab = new THREE.Mesh(underSlabGeo, underSlabMat);
  underSlab.position.y = -40;
  group.add(underSlab);

  // 3. Hand-Drawn Sumi-Ink & Woodblock Relief 32 Continental Outer Lands
  const { landsGeo, shoreGeo, peakMap } = buildMergedOuterLands(KOBAYASHI_OUTER_LANDS);
  trackGeo(landsGeo);
  trackGeo(shoreGeo);

  const landsUniforms = {
    uRealSunPos: iceUniforms.uRealSunPos,
    uHotspotPos: iceUniforms.uHotspotPos,
    uDayNight: iceUniforms.uDayNight,
  };

  const landsMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.03,
      flatShading: false,
    })
  );
  landsMat.onBeforeCompile = (shader) => {
    shader.uniforms.uRealSunPos = landsUniforms.uRealSunPos;
    shader.uniforms.uHotspotPos = landsUniforms.uHotspotPos;
    shader.uniforms.uDayNight = landsUniforms.uDayNight;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vKobaLocalPos;
         varying vec3 vKobaLocalNrm;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vKobaLocalPos = position;
         vKobaLocalNrm = normalize(normal);`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform vec3 uRealSunPos;
         uniform vec3 uHotspotPos;
         uniform float uDayNight;
         varying vec3 vKobaLocalPos;
         varying vec3 vKobaLocalNrm;`
      )
      .replace(
        '#include <dithering_fragment>',
        `
         // Kobayashi woodblock sumi-ink relief: bold black-charcoal landmasses + engraved topographic hachure lines
         vec3 lNrm = normalize(vKobaLocalNrm);
         vec3 toSun = normalize(uRealSunPos - vKobaLocalPos);
         vec3 toHot = normalize(uHotspotPos - vKobaLocalPos);
         float sunDiff = max(0.0, dot(lNrm, toSun));
         float hotDiff = max(0.0, dot(lNrm, toHot));
         float dHotK = length(vKobaLocalPos.xz - uHotspotPos.xz);
         float hotFalloff = exp(-(dHotK * dHotK) / (2.0 * 480.0 * 480.0));
         float elevRim = smoothstep(5.0, 44.0, vKobaLocalPos.y);

         // Engraved woodblock contour lines & hachure slope shading with clear land relief contrast vs glacier ice
         float contourBand = abs(fract(vKobaLocalPos.y * 0.28) - 0.5) * 2.0;
         float contourInk = smoothstep(0.14, 0.03, contourBand) * smoothstep(2.0, 8.0, vKobaLocalPos.y);
         float hatch = sin((vKobaLocalPos.x + vKobaLocalPos.z) * 1.45) * 0.5 + 0.5;
         float slopeAmt = 1.0 - clamp(lNrm.y, 0.0, 1.0);
         float inkShade = 1.0 - contourInk * 0.36 - slopeAmt * (0.22 * hatch);
         float coastalShelf = smoothstep(0.0, 2.5, vKobaLocalPos.y) * (1.0 - smoothstep(2.5, 9.0, vKobaLocalPos.y));

         vec3 baseLand = diffuseColor.rgb * inkShade * (0.72 + 0.52 * sunDiff * uDayNight + 0.28 * elevRim);
         baseLand += vec3(0.10, 0.07, 0.03) * coastalShelf;
         gl_FragColor.rgb = mix(gl_FragColor.rgb * 0.78, baseLand, 0.80);
         gl_FragColor.rgb += diffuseColor.rgb * vec3(0.22, 0.68, 0.92) * (hotDiff * 0.38 + 0.18) * hotFalloff;
         #include <dithering_fragment>
        `
      );
  };

  const landsMesh = new THREE.Mesh(landsGeo, landsMat);
  group.add(landsMesh);

  // Crisp India-ink coastline outline framing every hand-drawn Kobayashi island
  const shoreMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0x050608,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    })
  );
  const shoreLines = new THREE.LineSegments(shoreGeo, shoreMat);
  group.add(shoreLines);

  // 3B. Selected Outer Island Pulsing Highlight Halo & Summit Beacon
  const selectionGroup = new THREE.Group();
  selectionGroup.visible = false;
  group.add(selectionGroup);

  const selRingGeo = trackGeo(new THREE.TorusGeometry(1, 0.045, 10, 56));
  selRingGeo.rotateX(Math.PI / 2);
  const selRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xd97706,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    })
  );
  const selRingMesh = new THREE.Mesh(selRingGeo, selRingMat);
  selRingMesh.position.y = 1.8;
  selectionGroup.add(selRingMesh);

  const selBeamGeo = trackGeo(new THREE.CylinderGeometry(3.2, 11, 115, 20, 1, true));
  selBeamGeo.translate(0, 57.5, 0);
  const selBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const selBeamMesh = new THREE.Mesh(selBeamGeo, selBeamMat);
  selectionGroup.add(selBeamMesh);

  // 4. Inner Double Ink Boundary Rings around the known Earth continents (matching Kobayashi 1907 double circle)
  const antarcticWallGeo = trackGeo(
    new THREE.TorusGeometry(KOBAYASHI_INNER_ICE_R + 5, 2.8, 10, 192)
  );
  antarcticWallGeo.rotateX(Math.PI / 2);
  const antarcticWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16181f,
      emissive: 0x090b10,
      emissiveIntensity: 0.25,
      roughness: 0.85,
      metalness: 0.08,
    })
  );
  const antarcticWall = new THREE.Mesh(antarcticWallGeo, antarcticWallMat);
  antarcticWall.position.y = 1.2;
  group.add(antarcticWall);

  const antarcticOuterRingGeo = trackGeo(
    new THREE.TorusGeometry(KOBAYASHI_INNER_ICE_R + 40, 2.1, 10, 192)
  );
  antarcticOuterRingGeo.rotateX(Math.PI / 2);
  const antarcticOuterRing = new THREE.Mesh(antarcticOuterRingGeo, antarcticWallMat);
  antarcticOuterRing.position.y = 0.9;
  group.add(antarcticOuterRing);

  // 5. Subtle Cartographic Hairline Rings (N1 & N2 survey references)
  const trackMatLav = trackMat(
    new THREE.LineBasicMaterial({
      color: 0x3b3126,
      transparent: true,
      opacity: 0.14,
    })
  );
  const n1TrackLine = new THREE.Line(
    trackGeo(buildCircularLineGeo(KOBAYASHI_N1_RING_R, 0.45, 192)),
    trackMatLav
  );
  const n2TrackLine = new THREE.Line(
    trackGeo(buildCircularLineGeo(KOBAYASHI_N2_RING_R, 0.45, 224)),
    trackMatLav
  );
  group.add(n1TrackLine, n2TrackLine);

  // 6. Outer Containment Ring Bezel: Antique Brass & Kobayashi Map Border Trim
  const goldRimGeo = trackGeo(
    new THREE.TorusGeometry(KOBAYASHI_OUTER_RING_R + 4, 11, 14, 224)
  );
  goldRimGeo.rotateX(Math.PI / 2);
  const goldRimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9c7b3c,
      emissive: 0x3b2a10,
      emissiveIntensity: 0.18,
      roughness: 0.42,
      metalness: 0.58,
    })
  );
  const goldRimMesh = new THREE.Mesh(goldRimGeo, goldRimMat);
  goldRimMesh.position.y = 4.5;
  group.add(goldRimMesh);

  const tealSkirtGeo = trackGeo(
    new THREE.CylinderGeometry(
      KOBAYASHI_OUTER_RING_R + 12,
      KOBAYASHI_OUTER_RING_R + 24,
      44,
      224,
      1,
      true
    )
  );
  const tealSkirtMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0x0f172a,
      emissiveIntensity: 0.15,
      roughness: 0.62,
      metalness: 0.25,
      side: THREE.DoubleSide,
    })
  );
  const tealSkirtMesh = new THREE.Mesh(tealSkirtGeo, tealSkirtMat);
  tealSkirtMesh.position.y = -18;
  group.add(tealSkirtMesh);

  const tealLowerRimGeo = trackGeo(
    new THREE.TorusGeometry(KOBAYASHI_OUTER_RING_R + 22, 8.5, 10, 224)
  );
  tealLowerRimGeo.rotateX(Math.PI / 2);
  const tealLowerRim = new THREE.Mesh(tealLowerRimGeo, tealSkirtMat);
  tealLowerRim.position.y = -39;
  group.add(tealLowerRim);

  // 7. Live 3D Full-Sphere Aqueous Firmament Shell (Inner + Outer Water Layer + Meridional Lattice)
  const domeLatSegs = 40; // Sweeps from -90 deg (Nadir) through 0 deg (Plane of Inertia) to +90 deg (Zenith)
  const domeAngSegs = 72;
  const domeVertCount = (domeLatSegs + 1) * (domeAngSegs + 1);
  const domePosArr = new Float32Array(domeVertCount * 3);
  const outerDomePosArr = new Float32Array(domeVertCount * 3);
  const domeUvArr = new Float32Array(domeVertCount * 2);
  const domeIndices: number[] = [];

  for (let li = 0; li <= domeLatSegs; li++) {
    const vn = li / domeLatSegs;
    for (let ai = 0; ai <= domeAngSegs; ai++) {
      const an = ai / domeAngSegs;
      const idx = li * (domeAngSegs + 1) + ai;
      domeUvArr[idx * 2] = an;
      domeUvArr[idx * 2 + 1] = vn;
    }
  }
  for (let li = 0; li < domeLatSegs; li++) {
    for (let ai = 0; ai < domeAngSegs; ai++) {
      const a = li * (domeAngSegs + 1) + ai;
      const b = a + 1;
      const c = (li + 1) * (domeAngSegs + 1) + ai;
      const d = c + 1;
      domeIndices.push(a, c, b, b, c, d);
    }
  }

  const domeShellGeo = trackGeo(new THREE.BufferGeometry());
  const domePosAttr = new THREE.BufferAttribute(domePosArr, 3);
  domeShellGeo.setAttribute('position', domePosAttr);
  domeShellGeo.setAttribute('uv', new THREE.BufferAttribute(domeUvArr, 2));
  domeShellGeo.setIndex(domeIndices);

  const outerDomeGeo = trackGeo(new THREE.BufferGeometry());
  const outerDomePosAttr = new THREE.BufferAttribute(outerDomePosArr, 3);
  outerDomeGeo.setAttribute('position', outerDomePosAttr);
  outerDomeGeo.setAttribute('uv', new THREE.BufferAttribute(domeUvArr, 2));
  outerDomeGeo.setIndex(domeIndices);

  const domeShellUniforms = {
    uRealSunPos: { value: new THREE.Vector3(0, HSUN, 500) },
    uHotspotPos: { value: new THREE.Vector3(0, 48, -KOBAYASHI_OUTER_HOTSPOT_R) },
    uWaterIor: { value: DEFAULT_FIRMAMENT_WATER_IOR },
    uTime: { value: 0 },
  };
  const domeShellMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: domeShellUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = position;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormalView = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uRealSunPos;
        uniform vec3 uHotspotPos;
        uniform float uWaterIor;
        uniform float uTime;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        varying vec3 vLocalPos;
        void main() {
          float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
          float iorScale = clamp((uWaterIor - 1.0) / 0.333, 0.15, 1.45);
          float fresnel = pow(1.0 - ndv, 2.15) * (0.65 + 0.55 * iorScale);
          float rNorm = clamp(length(vLocalPos.xz) / ${KOBAYASHI_OUTER_RING_R.toFixed(1)}, 0.0, 1.0);
          float isLower = 1.0 - smoothstep(-60.0, 60.0, vLocalPos.y);

          // Traveling aqueous optical caustic ripple inside spherical water layer
          float rippleA = sin(vLocalPos.x * 0.0052 + vLocalPos.y * 0.0041 + uTime * 0.42);
          float rippleB = cos(vLocalPos.z * 0.0055 - vLocalPos.y * 0.0038 - uTime * 0.34);
          float waterShimmer = max(0.0, 0.5 + 0.5 * rippleA * rippleB) * iorScale;

          float dSun = length(vLocalPos - uRealSunPos);
          float sunGlint = exp(-dSun * 0.00105) * 0.46;
          float dHot = length(vLocalPos - uHotspotPos);
          float coldGlint = exp(-dHot * 0.00095) * 0.42;

          // Equatorial plane-of-inertia optical lens seam glow at y ~ 0
          float eqLens = exp(-abs(vLocalPos.y) * 0.0075) * 0.14;

          vec3 upperWater = mix(vec3(0.14, 0.62, 0.96), vec3(0.28, 0.88, 0.98), waterShimmer * 0.45);
          vec3 lowerWater = vec3(0.08, 0.34, 0.82);
          vec3 baseCol = mix(upperWater, lowerWater, isLower * 0.72);
          baseCol = mix(baseCol, vec3(1.0, 0.82, 0.38), sunGlint);
          baseCol += vec3(0.24, 0.96, 0.88) * (coldGlint + eqLens);

          float baseOpacity = mix(0.028, 0.016, isLower);
          float alpha = clamp(
            baseOpacity + fresnel * mix(0.19, 0.11, isLower) + rNorm * 0.025 + sunGlint * 0.15 + coldGlint * 0.13 + eqLens * 0.14 + waterShimmer * 0.018,
            0.0,
            0.34
          );
          gl_FragColor = vec4(baseCol, alpha);
        }
      `,
    })
  );

  const domeShellMesh = new THREE.Mesh(domeShellGeo, domeShellMat);
  domeShellMesh.renderOrder = 3;
  domeShellMesh.frustumCulled = false;
  group.add(domeShellMesh);

  const outerDomeShellMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: domeShellUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = position;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormalView = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float uWaterIor;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        varying vec3 vLocalPos;
        void main() {
          float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
          float rim = pow(1.0 - ndv, 3.0);
          float iorScale = clamp((uWaterIor - 1.0) / 0.333, 0.0, 1.4);
          float isLower = 1.0 - smoothstep(-80.0, 80.0, vLocalPos.y);
          vec3 col = mix(vec3(0.32, 0.90, 1.0), vec3(0.16, 0.50, 0.92), isLower);
          float alpha = clamp(rim * 0.22 * iorScale, 0.0, 0.26);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    })
  );
  const outerDomeShellMesh = new THREE.Mesh(outerDomeGeo, outerDomeShellMat);
  outerDomeShellMesh.renderOrder = 4;
  outerDomeShellMesh.frustumCulled = false;
  group.add(outerDomeShellMesh);

  // Curved Spherical Firmament Meridian & Latitude Rib Cage
  const ribMeridians = 12;
  const ribLatSteps = 44;
  const ribRings = 9;
  const ribRingSegs = 72;
  const ribSegCount = ribMeridians * ribLatSteps + ribRings * ribRingSegs;
  const domeRibPosArr = new Float32Array(ribSegCount * 6);
  const domeRibGeo = trackGeo(new THREE.BufferGeometry());
  const domeRibAttr = new THREE.BufferAttribute(domeRibPosArr, 3);
  domeRibGeo.setAttribute('position', domeRibAttr);
  const domeRibMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.19,
      depthWrite: false,
    })
  );
  const domeRibLines = new THREE.LineSegments(domeRibGeo, domeRibMat);
  domeRibLines.frustumCulled = false;
  group.add(domeRibLines);

  let lastBuiltKey = '';
  const rebuildDomeGeometry = (
    heightH: number,
    convexityP: number,
    shape: FirmamentShapeMode,
    shellThickness: number
  ) => {
    lastBuiltKey = `${shape}_${Math.round(heightH)}_${convexityP.toFixed(2)}_${Math.round(shellThickness)}`;
    const minPhi = shape === 'waterSphere' ? -Math.PI * 0.5 : 0;
    const maxPhi = Math.PI * 0.5;
    const rOut = KOBAYASHI_OUTER_RING_R + shellThickness;
    const hOut = heightH + shellThickness;

    const evalPt = (phi: number, cosTh: number, sinTh: number, rVal: number, hVal: number): [number, number, number] => {
      if (shape === 'waterSphere') {
        const cPhi = Math.cos(phi);
        const sPhi = Math.sin(phi);
        return projectDirToFirmamentSurface(
          cPhi * cosTh,
          sPhi,
          cPhi * sinTh,
          hVal,
          convexityP,
          rVal
        );
      }
      const r = Math.cos(phi) * rVal;
      const y = domeHeightAtRadius(r, hVal, convexityP, rVal, 'upperCap');
      return [cosTh * r, y, sinTh * r];
    };

    for (let li = 0; li <= domeLatSegs; li++) {
      const phi = minPhi + (li / domeLatSegs) * (maxPhi - minPhi);
      for (let ai = 0; ai <= domeAngSegs; ai++) {
        const th = (ai / domeAngSegs) * Math.PI * 2;
        const ct = Math.cos(th);
        const st = Math.sin(th);
        const pIdx = (li * (domeAngSegs + 1) + ai) * 3;
        const [ix, iy, iz] = evalPt(phi, ct, st, KOBAYASHI_OUTER_RING_R, heightH);
        domePosArr[pIdx] = ix;
        domePosArr[pIdx + 1] = iy;
        domePosArr[pIdx + 2] = iz;

        const [ox, oy, oz] = evalPt(phi, ct, st, rOut, hOut);
        outerDomePosArr[pIdx] = ox;
        outerDomePosArr[pIdx + 1] = oy;
        outerDomePosArr[pIdx + 2] = oz;
      }
    }
    domePosAttr.needsUpdate = true;
    domeShellGeo.computeVertexNormals();
    outerDomePosAttr.needsUpdate = true;
    outerDomeGeo.computeVertexNormals();

    let ptr = 0;
    for (let mi = 0; mi < ribMeridians; mi++) {
      const th = (mi / ribMeridians) * Math.PI * 2;
      const ct = Math.cos(th);
      const st = Math.sin(th);
      for (let ls = 0; ls < ribLatSteps; ls++) {
        const p0 = minPhi + (ls / ribLatSteps) * (maxPhi - minPhi);
        const p1 = minPhi + ((ls + 1) / ribLatSteps) * (maxPhi - minPhi);
        const [x0, y0, z0] = evalPt(p0, ct, st, KOBAYASHI_OUTER_RING_R, heightH);
        const [x1, y1, z1] = evalPt(p1, ct, st, KOBAYASHI_OUTER_RING_R, heightH);
        domeRibPosArr[ptr++] = x0;
        domeRibPosArr[ptr++] = y0;
        domeRibPosArr[ptr++] = z0;
        domeRibPosArr[ptr++] = x1;
        domeRibPosArr[ptr++] = y1;
        domeRibPosArr[ptr++] = z1;
      }
    }
    for (let lr = 1; lr <= ribRings; lr++) {
      const frac = lr / (ribRings + 1);
      const phi = minPhi + frac * (maxPhi - minPhi);
      for (let s = 0; s < ribRingSegs; s++) {
        const t0 = (s / ribRingSegs) * Math.PI * 2;
        const t1 = ((s + 1) / ribRingSegs) * Math.PI * 2;
        const [x0, y0, z0] = evalPt(phi, Math.cos(t0), Math.sin(t0), KOBAYASHI_OUTER_RING_R, heightH);
        const [x1, y1, z1] = evalPt(phi, Math.cos(t1), Math.sin(t1), KOBAYASHI_OUTER_RING_R, heightH);
        domeRibPosArr[ptr++] = x0;
        domeRibPosArr[ptr++] = y0;
        domeRibPosArr[ptr++] = z0;
        domeRibPosArr[ptr++] = x1;
        domeRibPosArr[ptr++] = y1;
        domeRibPosArr[ptr++] = z1;
      }
    }
    domeRibAttr.needsUpdate = true;
  };
  rebuildDomeGeometry(
    DEFAULT_DOME_HEIGHT,
    DEFAULT_DOME_CONVEXITY,
    DEFAULT_FIRMAMENT_SHAPE,
    DEFAULT_FIRMAMENT_SHELL_THICKNESS
  );

  // 8. Outer 2nd-Sun Cold Optical Hotspot
  const hotspotGroup = new THREE.Group();
  group.add(hotspotGroup);

  const hotCoreGeo = trackGeo(new THREE.SphereGeometry(14, 20, 14));
  const hotCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe0f7ff,
      transparent: true,
      opacity: 0.96,
    })
  );
  const hotCore = new THREE.Mesh(hotCoreGeo, hotCoreMat);
  hotspotGroup.add(hotCore);

  const hotHaloGeo = trackGeo(new THREE.TorusGeometry(42, 4.8, 12, 48));
  hotHaloGeo.rotateX(Math.PI / 2);
  const hotHaloMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const hotHalo = new THREE.Mesh(hotHaloGeo, hotHaloMat);
  hotHalo.position.y = -14;
  hotspotGroup.add(hotHalo);

  const coldGlowTex = createColdGlowTexture();
  textures.push(coldGlowTex);
  const hotGlowMat = trackMat(
    new THREE.SpriteMaterial({
      map: coldGlowTex,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: 0.94,
    })
  );
  const hotGlowSprite = new THREE.Sprite(hotGlowMat);
  hotGlowSprite.scale.set(270, 270, 1);
  hotspotGroup.add(hotGlowSprite);

  const hotBeamGeo = trackGeo(new THREE.CylinderGeometry(8, 56, 38, 28, 1, true));
  const hotBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const hotBeam = new THREE.Mesh(hotBeamGeo, hotBeamMat);
  hotBeam.position.y = -14;
  hotspotGroup.add(hotBeam);

  const coldPointLight = new THREE.PointLight(0x7dd3fc, 2.4, 1200, 1.4);
  hotspotGroup.add(coldPointLight);

  // 9. Multi-Bounce Specular Dome Raytracer Visuals
  const causticRayPositions = new Float32Array(DOME_MAX_SEGMENTS * 6);
  const causticRayColors = new Float32Array(DOME_MAX_SEGMENTS * 6);
  const causticRayGeo = trackGeo(new THREE.BufferGeometry());
  const causticRayPosAttr = new THREE.BufferAttribute(causticRayPositions, 3);
  const causticRayColAttr = new THREE.BufferAttribute(causticRayColors, 3);
  causticRayGeo.setAttribute('position', causticRayPosAttr);
  causticRayGeo.setAttribute('color', causticRayColAttr);
  const causticRayMat = trackMat(
    new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const causticRaySegments = new THREE.LineSegments(causticRayGeo, causticRayMat);
  causticRaySegments.frustumCulled = false;
  group.add(causticRaySegments);

  const domeHitPositions = new Float32Array(DOME_MAX_DOME_HITS * 3);
  const domeHitColors = new Float32Array(DOME_MAX_DOME_HITS * 3);
  const domeHitGeo = trackGeo(new THREE.BufferGeometry());
  const domeHitPosAttr = new THREE.BufferAttribute(domeHitPositions, 3);
  const domeHitColAttr = new THREE.BufferAttribute(domeHitColors, 3);
  domeHitGeo.setAttribute('position', domeHitPosAttr);
  domeHitGeo.setAttribute('color', domeHitColAttr);
  const domeHitMat = trackMat(
    new THREE.PointsMaterial({
      map: coldGlowTex,
      size: 38,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const domeHitPoints = new THREE.Points(domeHitGeo, domeHitMat);
  domeHitPoints.frustumCulled = false;
  group.add(domeHitPoints);

  const groundHitTex = createGroundAbsorbTexture();
  textures.push(groundHitTex);
  const groundHitPositions = new Float32Array(DOME_TOTAL_RAYS * 3);
  const groundHitGeo = trackGeo(new THREE.BufferGeometry());
  const groundHitPosAttr = new THREE.BufferAttribute(groundHitPositions, 3);
  groundHitGeo.setAttribute('position', groundHitPosAttr);
  const groundHitMat = trackMat(
    new THREE.PointsMaterial({
      map: groundHitTex,
      color: 0xffffff,
      size: 28,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const groundHitPoints = new THREE.Points(groundHitGeo, groundHitMat);
  groundHitPoints.frustumCulled = false;
  group.add(groundHitPoints);

  // 10. Union Glacier Southern 24h Sightline toward Outer Cold 2nd-Sun Hotspot
  const unionSightGeo = trackGeo(
    new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(2 * 3), 3)
    )
  );
  const unionSightMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.88,
    })
  );
  const unionSightLine = new THREE.Line(unionSightGeo, unionSightMat);
  unionSightLine.frustumCulled = false;
  unionSightLine.visible = false;
  group.add(unionSightLine);

  const anchors = {
    n1Ring: new THREE.Vector3(-KOBAYASHI_N1_RING_R * 0.92, 16, -KOBAYASHI_N1_RING_R * 0.38),
    landsCluster: new THREE.Vector3(KOBAYASHI_N2_RING_R * 0.82, 26, KOBAYASHI_N2_RING_R * 0.24),
    hotspot: new THREE.Vector3(0, 48, -KOBAYASHI_OUTER_HOTSPOT_R),
    outerWall: new THREE.Vector3(0, 26, KOBAYASHI_OUTER_RING_R + 6),
  };

  // Analytic surface height & island lookup in local disk XZ coordinates
  const sampleLandAtXZ = (
    x: number,
    z: number
  ): { land: KobayashiLandDef | null; elev: number } => {
    let bestLand: KobayashiLandDef | null = null;
    let bestH = 0.0; // Base flat plane-of-inertia parchment/ice sheet level (y = 0)
    for (let i = 0; i < KOBAYASHI_OUTER_LANDS.length; i++) {
      const land = KOBAYASHI_OUTER_LANDS[i];
      const dx = x - land.wx;
      const dz = z - land.wz;
      const maxR = Math.max(land.majorRx, land.majorRz) * 1.12;
      if (dx * dx + dz * dz > maxR * maxR) continue;
      const rotRad = land.rotDeg * RAD_DEG;
      const cosR = Math.cos(rotRad);
      const sinR = Math.sin(rotRad);
      const lx = dx * cosR + dz * sinR;
      const lz = -dx * sinR + dz * cosR;
      const theta = Math.atan2(lz, lx);
      const contourR = sampleContourRadius(theta, land);
      const rBoundary = land.majorRx * contourR;
      const rn = Math.hypot(lx, lz) / Math.max(1, rBoundary);
      if (rn < 1.0) {
        const h = evaluateLandElevation(land, Math.cos(theta), Math.sin(theta), rn);
        if (h > bestH) {
          bestH = h;
          bestLand = land;
        }
      }
    }
    return { land: bestLand, elev: bestH };
  };

  const findLandAtXZ = (x: number, z: number): KobayashiLandDef | null => {
    const exact = sampleLandAtXZ(x, z);
    if (exact.land) return exact.land;
    return null;
  };

  const sampleSurfaceHeightAtXZ = (x: number, z: number): number => sampleLandAtXZ(x, z).elev;

  let lastTraceKey = '';
  let lastTraceStats: DomeTraceVisualResult | null = null;

  return {
    group,
    anchors,
    landPeaks: peakMap,
    findLandAtXZ,
    sampleSurfaceHeightAtXZ,
    getLastTraceStats: () => lastTraceStats,
    update: ({
      visible,
      sunLocalPos,
      dayNight,
      timeSec,
      tfeUnionMode,
      unionCampLocalPos,
      showCausticRays,
      domeHeight = DEFAULT_DOME_HEIGHT,
      domeConvexity = DEFAULT_DOME_CONVEXITY,
      firmamentShape = DEFAULT_FIRMAMENT_SHAPE,
      waterIor = DEFAULT_FIRMAMENT_WATER_IOR,
      shellThickness = DEFAULT_FIRMAMENT_SHELL_THICKNESS,
      selectedLandId = null,
    }) => {
      group.visible = visible;
      if (!visible) return;

      const geomKey = `${firmamentShape}_${Math.round(domeHeight)}_${domeConvexity.toFixed(2)}_${Math.round(shellThickness)}`;
      if (geomKey !== lastBuiltKey) {
        rebuildDomeGeometry(domeHeight, domeConvexity, firmamentShape, shellThickness);
      }

      outerDomeShellMesh.visible = waterIor > 1.02;

      const traceKey = `${firmamentShape}_${Math.round(sunLocalPos.x * 2)}_${Math.round(sunLocalPos.z * 2)}_${Math.round(domeHeight)}_${Math.round(domeConvexity * 100)}_${Math.round(waterIor * 1000)}_${Math.round(shellThickness)}`;
      if (traceKey !== lastTraceKey) {
        lastTraceKey = traceKey;
        lastTraceStats = traceDomeMultiBounceVisuals(
          sunLocalPos.x,
          sunLocalPos.y,
          sunLocalPos.z,
          domeHeight,
          domeConvexity,
          causticRayPositions,
          causticRayColors,
          domeHitPositions,
          domeHitColors,
          groundHitPositions,
          KOBAYASHI_OUTER_RING_R,
          firmamentShape,
          waterIor,
          shellThickness
        );
        causticRayGeo.setDrawRange(0, lastTraceStats.segmentCount * 2);
        causticRayPosAttr.needsUpdate = true;
        causticRayColAttr.needsUpdate = true;

        domeHitGeo.setDrawRange(0, lastTraceStats.domeHitCount);
        domeHitPosAttr.needsUpdate = true;
        domeHitColAttr.needsUpdate = true;

        groundHitGeo.setDrawRange(0, lastTraceStats.groundHitCount);
        groundHitPosAttr.needsUpdate = true;
      }

      const sunHorizLen = Math.hypot(sunLocalPos.x, sunLocalPos.z) || 1;
      const awayX = -sunLocalPos.x / sunHorizLen;
      const awayZ = -sunLocalPos.z / sunHorizLen;
      const perpX = -awayZ;
      const perpZ = awayX;

      const hotX = lastTraceStats ? lastTraceStats.hotX : awayX * KOBAYASHI_OUTER_HOTSPOT_R;
      const hotY = lastTraceStats ? Math.min(260, Math.max(26, lastTraceStats.hotY)) : 48;
      const hotZ = lastTraceStats ? lastTraceStats.hotZ : awayZ * KOBAYASHI_OUTER_HOTSPOT_R;

      hotspotGroup.position.set(hotX, hotY, hotZ);
      const pulse = 1.0 + 0.08 * Math.sin(timeSec * 2.1);
      hotHalo.scale.set(pulse, 1, pulse);
      hotGlowSprite.scale.set(260 * pulse, 260 * pulse, 1);

      iceUniforms.uRealSunPos.value.copy(sunLocalPos);
      iceUniforms.uHotspotPos.value.set(hotX, hotY, hotZ);
      iceUniforms.uCuspPos.value.set(awayX * 500, HSUN * 0.88, awayZ * 500);
      iceUniforms.uDayNight.value = dayNight ? 1.0 : 0.0;
      iceUniforms.uTime.value = timeSec;

      domeShellUniforms.uRealSunPos.value.copy(sunLocalPos);
      domeShellUniforms.uHotspotPos.value.set(hotX, hotY, hotZ);
      domeShellUniforms.uWaterIor.value = waterIor;
      domeShellUniforms.uTime.value = timeSec;

      anchors.hotspot.set(hotX, hotY + 46, hotZ);
      anchors.n1Ring.set(perpX * KOBAYASHI_N1_RING_R, 18, perpZ * KOBAYASHI_N1_RING_R);
      anchors.landsCluster.set(
        -perpX * KOBAYASHI_N2_RING_R * 0.94,
        34,
        -perpZ * KOBAYASHI_N2_RING_R * 0.94
      );
      anchors.outerWall.set(
        (awayX * 0.32 + perpX * 0.94) * KOBAYASHI_OUTER_RING_R,
        28,
        (awayZ * 0.32 + perpZ * 0.94) * KOBAYASHI_OUTER_RING_R
      );

      // Update selected island pulsing halo & summit beacon
      const selLand =
        selectedLandId != null
          ? KOBAYASHI_OUTER_LANDS.find((l) => l.id === selectedLandId) ?? null
          : null;
      selectionGroup.visible = Boolean(selLand);
      if (selLand) {
        const peakVec = peakMap.get(selLand.id);
        selectionGroup.position.set(selLand.wx, 0, selLand.wz);
        const ringRad = Math.max(selLand.majorRx, selLand.majorRz) * (1.02 + 0.05 * Math.sin(timeSec * 3.0));
        selRingMesh.scale.set(ringRad, 1, ringRad);
        selRingMat.color.set(selLand.accentHex);
        if (peakVec) {
          selBeamMesh.position.set(peakVec.x - selLand.wx, Math.max(6, peakVec.y - 4), peakVec.z - selLand.wz);
        } else {
          selBeamMesh.position.set(0, 18, 0);
        }
      }

      causticRaySegments.visible = showCausticRays;
      domeHitPoints.visible = showCausticRays;
      groundHitPoints.visible = showCausticRays;

      // Union Glacier sightline bridging Antarctic rim to live Dome-Caustic 2nd-Sun Hotspot
      unionSightLine.visible = tfeUnionMode;
      if (tfeUnionMode) {
        const attr = unionSightGeo.attributes.position as THREE.BufferAttribute;
        attr.setXYZ(0, unionCampLocalPos.x, unionCampLocalPos.y + 4, unionCampLocalPos.z);
        attr.setXYZ(1, hotX, hotY, hotZ);
        attr.needsUpdate = true;
      }
    },
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
