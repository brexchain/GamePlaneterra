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
  DOME_MAX_DOME_HITS,
  DOME_MAX_SEGMENTS,
  DOME_TOTAL_RAYS,
  DomeTraceVisualResult,
  domeHeightAtRadius,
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

function islandShoreLobe(theta: number, land: KobayashiLandDef): number {
  return (
    0.84 +
    0.22 * Math.sin(theta * 2 + land.seed * 0.37) +
    0.14 * Math.cos(theta * 3 - land.seed * 0.71) +
    0.1 * Math.sin(theta * 5 + land.seed * 1.13) +
    0.055 * Math.cos(theta * 7 + land.seed * 0.53)
  );
}

function evaluateLandElevation(
  land: KobayashiLandDef,
  dirX: number,
  dirZ: number,
  rn: number
): number {
  if (rn >= 0.999) return -3.2;
  const nVal = fbmIsland(dirX * rn * 2.9 + 3.1, dirZ * rn * 2.9 + 1.7, land.seed);
  const fine = fbmIsland(dirX * rn * 6.4 - 1.3, dirZ * rn * 6.4 + 4.9, land.seed + 91.7);
  const ridge = 1.0 - Math.abs(nVal * 2.0 - 1.0);
  const stepped = Math.floor(nVal * 5.0) * 0.045 + nVal * 0.52;
  const dome = Math.pow(Math.max(0, 1.0 - rn * rn), 1.08);
  const coastalLip = rn > 0.78 ? Math.max(0, (0.94 - rn) / 0.16) * 1.8 : 1.0;
  const rawH =
    dome *
      (land.peakHeight * (0.44 + 0.52 * stepped + 0.12 * fine) +
        land.peakHeight * 0.32 * ridge) *
      coastalLip -
    1.6;
  return rawH;
}

const BIOME_PALETTES: Record<
  KobayashiBiome,
  {
    shore: [number, number, number];
    low: [number, number, number];
    mid: [number, number, number];
    crest: [number, number, number];
  }
> = {
  emerald: {
    shore: [0.32, 0.78, 0.84],
    low: [0.16, 0.48, 0.34],
    mid: [0.34, 0.58, 0.36],
    crest: [0.92, 0.97, 0.99],
  },
  ochre: {
    shore: [0.42, 0.76, 0.84],
    low: [0.64, 0.44, 0.22],
    mid: [0.84, 0.62, 0.31],
    crest: [0.98, 0.95, 0.88],
  },
  volcanic: {
    shore: [0.38, 0.74, 0.85],
    low: [0.32, 0.24, 0.26],
    mid: [0.66, 0.33, 0.27],
    crest: [0.94, 0.89, 0.86],
  },
  alpine: {
    shore: [0.44, 0.82, 0.92],
    low: [0.3, 0.39, 0.48],
    mid: [0.56, 0.66, 0.75],
    crest: [0.98, 0.99, 1.0],
  },
  tundra: {
    shore: [0.36, 0.78, 0.86],
    low: [0.42, 0.4, 0.34],
    mid: [0.58, 0.52, 0.44],
    crest: [0.92, 0.94, 0.98],
  },
  glacier: {
    shore: [0.46, 0.88, 0.98],
    low: [0.36, 0.68, 0.86],
    mid: [0.64, 0.86, 0.97],
    crest: [0.97, 0.99, 1.0],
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
  const radRings = 16;
  const angSegs = 48;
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
      const rn = rIdx / radRings; // 0 = summit spine, 1 = outer skirt below glacial ice
      for (let aIdx = 0; aIdx < angSegs; aIdx++) {
        const theta = (aIdx / angSegs) * Math.PI * 2;
        const dirX = Math.cos(theta);
        const dirZ = Math.sin(theta);

        const lobe = islandShoreLobe(theta, land);
        const lx = dirX * land.majorRx * rn * lobe;
        const lz = dirZ * land.majorRz * rn * lobe;

        let wx = cx + lx * cosR - lz * sinR;
        let wz = cz + lx * sinR + lz * cosR;
        const wr = Math.hypot(wx, wz) || 1;
        if (wr < KOBAYASHI_INNER_ICE_R + 22) {
          const sc = (KOBAYASHI_INNER_ICE_R + 22) / wr;
          wx *= sc;
          wz *= sc;
        } else if (wr > KOBAYASHI_OUTER_RING_R - 24) {
          const sc = (KOBAYASHI_OUTER_RING_R - 24) / wr;
          wx *= sc;
          wz *= sc;
        }

        const wy =
          rIdx === radRings ? -3.4 : evaluateLandElevation(land, dirX, dirZ, rn);

        if (wy > maxH) {
          maxH = wy;
          peakX = wx;
          peakY = wy;
          peakZ = wz;
        }
        // Record shoreline perimeter ring right at sea-ice level (rn ~ 0.875)
        if (rIdx === radRings - 2) {
          ring0Xs[aIdx] = wx;
          ring0Zs[aIdx] = wz;
        }

        const pIdx = (vOffset + rIdx * angSegs + aIdx) * 3;
        positions[pIdx] = wx;
        positions[pIdx + 1] = wy;
        positions[pIdx + 2] = wz;

        const nVal = fbmIsland(dirX * rn * 2.9 + 3.1, dirZ * rn * 2.9 + 1.7, land.seed);
        const hNorm = Math.max(0, Math.min(1, (wy + 0.8) / Math.max(12, land.peakHeight * 0.88)));

        let rgb: [number, number, number];
        if (rn >= 0.84) {
          // Luminous ice-lead coastal shelf rim separating every island cleanly from dark indigo sea
          const coastT = Math.max(0, Math.min(1, (rn - 0.84) / 0.16));
          rgb = lerp3(pal.low, pal.shore, 0.55 + 0.45 * (1 - coastT * 0.4));
        } else if (hNorm < 0.36) {
          rgb = lerp3(pal.low, pal.mid, hNorm / 0.36);
        } else if (hNorm < 0.72) {
          rgb = lerp3(pal.mid, pal.crest, (hNorm - 0.36) / 0.45);
        } else {
          rgb = lerp3(pal.mid, pal.crest, 0.6 + 0.4 * ((hNorm - 0.72) / 0.28));
        }

        const microTone = 0.88 + 0.2 * nVal;
        colors[pIdx] = Math.min(1, rgb[0] * microTone);
        colors[pIdx + 1] = Math.min(1, rgb[1] * microTone);
        colors[pIdx + 2] = Math.min(1, rgb[2] * microTone);
      }
    }

    peakMap.set(land.id, new THREE.Vector3(peakX, Math.max(8, peakY), peakZ));

    for (let aIdx = 0; aIdx < angSegs; aIdx++) {
      const nextA = (aIdx + 1) % angSegs;
      shorePositions[shorePtr++] = ring0Xs[aIdx];
      shorePositions[shorePtr++] = 0.65;
      shorePositions[shorePtr++] = ring0Zs[aIdx];
      shorePositions[shorePtr++] = ring0Xs[nextA];
      shorePositions[shorePtr++] = 0.65;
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

  // 1. Arctic Midnight Slate-Indigo Glacial Ice Sheet (r = 1002..2322) with clear shore-contrast frost
  const iceUniforms = {
    uRealSunPos: { value: new THREE.Vector3(0, HSUN, 500) },
    uHotspotPos: { value: new THREE.Vector3(0, 48, -KOBAYASHI_OUTER_HOTSPOT_R) },
    uCuspPos: { value: new THREE.Vector3(0, HSUN * 0.88, -500) },
    uDayNight: { value: 1.0 },
    uTime: { value: 0.0 },
  };

  const iceGeo = trackGeo(
    new THREE.RingGeometry(KOBAYASHI_INNER_ICE_R - 2, KOBAYASHI_OUTER_RING_R + 4, 192, 24)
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

        float fbm(vec2 p) {
          float s = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            s += a * noise2(p);
            p *= 2.07;
            a *= 0.5;
          }
          return s;
        }

        void main() {
          vec2 xz = vWorldLocal.xz;
          float r = length(xz);

          float n1 = fbm(xz * 0.0085);
          float n2 = fbm(xz * 0.032 + vec2(4.1, -2.7));
          float ridge = 1.0 - abs(noise2(xz * 0.022 + vec2(n1 * 1.4)) * 2.0 - 1.0);
          float fracture = smoothstep(0.74, 0.95, ridge);

          vec3 deepIce = vec3(0.036, 0.072, 0.145);
          vec3 frostShelf = vec3(0.072, 0.138, 0.245);
          vec3 ridgeFrost = vec3(0.18, 0.31, 0.47);

          vec3 baseCol = mix(deepIce, frostShelf, smoothstep(0.24, 0.78, n1 * 0.72 + n2 * 0.28));
          baseCol = mix(baseCol, ridgeFrost, fracture * 0.56);

          float innerShelf = 1.0 - smoothstep(${KOBAYASHI_INNER_ICE_R.toFixed(1)}, ${(KOBAYASHI_INNER_ICE_R + 100).toFixed(1)}, r);
          baseCol = mix(baseCol, vec3(0.16, 0.30, 0.44), innerShelf * 0.45);

          float outerRimGlow = smoothstep(${(KOBAYASHI_OUTER_RING_R - 130).toFixed(1)}, ${KOBAYASHI_OUTER_RING_R.toFixed(1)}, r);
          baseCol = mix(baseCol, vec3(0.14, 0.25, 0.38), outerRimGlow * 0.38);

          float dSun = length(xz - uRealSunPos.xz);
          float realSunGrazing = exp(-dSun * 0.00145) * (1.0 - smoothstep(1050.0, 1720.0, r) * 0.72);

          float dHot = length(xz - uHotspotPos.xz);
          float coldHotspot = exp(-(dHot * dHot) / (2.0 * 310.0 * 310.0));
          float innerCausticRing = exp(-pow((dHot - 95.0) / 36.0, 2.0)) * 0.42;
          float dCusp = length(xz - uCuspPos.xz);
          float cuspColdWash = exp(-dCusp * 0.00155) * 0.26;

          float ambient = mix(0.98, 0.65, uDayNight);
          vec3 litCol = baseCol * (ambient + realSunGrazing * 0.45 * uDayNight);
          litCol += vec3(0.24, 0.80, 0.98) * (coldHotspot * 0.62 + innerCausticRing + cuspColdWash) * mix(0.45, 1.0, uDayNight);

          float n1Track = exp(-pow((r - ${KOBAYASHI_N1_RING_R.toFixed(1)}) / 7.0, 2.0));
          float n2Track = exp(-pow((r - ${KOBAYASHI_N2_RING_R.toFixed(1)}) / 7.0, 2.0));
          litCol += vec3(0.48, 0.38, 0.88) * (n1Track + n2Track) * 0.28;

          gl_FragColor = vec4(litCol, 1.0);
        }
      `,
    })
  );

  const iceMesh = new THREE.Mesh(iceGeo, iceMat);
  iceMesh.position.y = -1.8;
  group.add(iceMesh);

  // 2. Underside Glacial Crust Slab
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

  // 3. Upgraded High-Resolution Multi-Biome 32 Continental Outer Lands + Bright Ice-Lead Coastal Rims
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
      roughness: 0.72,
      metalness: 0.04,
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
         // Guaranteed legibility floor + solar & cold-hotspot rim lighting across all 32 islands
         vec3 lNrm = normalize(vKobaLocalNrm);
         vec3 toSun = normalize(uRealSunPos - vKobaLocalPos);
         vec3 toHot = normalize(uHotspotPos - vKobaLocalPos);
         float sunDiff = max(0.0, dot(lNrm, toSun));
         float hotDiff = max(0.0, dot(lNrm, toHot));
         float dHotK = length(vKobaLocalPos.xz - uHotspotPos.xz);
         float hotFalloff = exp(-(dHotK * dHotK) / (2.0 * 520.0 * 520.0));
         float elevRim = smoothstep(4.0, 42.0, vKobaLocalPos.y);

         // Keep unlit backsides rich & sculpted, never pitch black against obsidian ice
         vec3 selfLitFloor = diffuseColor.rgb * (0.42 + 0.24 * sunDiff * uDayNight + 0.16 * elevRim);
         gl_FragColor.rgb = max(gl_FragColor.rgb * (0.72 + 0.45 * (1.0 - uDayNight)), selfLitFloor);
         gl_FragColor.rgb += diffuseColor.rgb * vec3(0.28, 0.82, 1.0) * (hotDiff * 0.45 + 0.32) * hotFalloff;
         #include <dithering_fragment>
        `
      );
  };

  const landsMesh = new THREE.Mesh(landsGeo, landsMat);
  group.add(landsMesh);

  // Crisp glowing coastal ice-lead shoreline outlines around all 32 islands
  const shoreMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.72,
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
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const selRingMesh = new THREE.Mesh(selRingGeo, selRingMat);
  selRingMesh.position.y = 3.0;
  selectionGroup.add(selRingMesh);

  const selBeamGeo = trackGeo(new THREE.CylinderGeometry(3.2, 11, 115, 20, 1, true));
  selBeamGeo.translate(0, 57.5, 0);
  const selBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const selBeamMesh = new THREE.Mesh(selBeamGeo, selBeamMat);
  selectionGroup.add(selBeamMesh);

  // 4. Inner Antarctic Ice Wall Ring
  const antarcticWallGeo = trackGeo(
    new THREE.TorusGeometry(KOBAYASHI_INNER_ICE_R + 3, 7.5, 12, 192)
  );
  antarcticWallGeo.rotateX(Math.PI / 2);
  const antarcticWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x99f6e4,
      emissive: 0x0d9488,
      emissiveIntensity: 0.16,
      roughness: 0.42,
      metalness: 0.12,
    })
  );
  const antarcticWall = new THREE.Mesh(antarcticWallGeo, antarcticWallMat);
  antarcticWall.position.y = 3.5;
  group.add(antarcticWall);

  // 5. Concentric Lavender Outer-World Ring Tracks (N1 Belt & Belt II)
  const trackMatLav = trackMat(
    new THREE.LineBasicMaterial({
      color: 0xa78bfa,
      transparent: true,
      opacity: 0.65,
    })
  );
  const n1TrackLine = new THREE.Line(
    trackGeo(buildCircularLineGeo(KOBAYASHI_N1_RING_R, 1.5, 192)),
    trackMatLav
  );
  const n2TrackLine = new THREE.Line(
    trackGeo(buildCircularLineGeo(KOBAYASHI_N2_RING_R, 1.5, 224)),
    trackMatLav
  );
  group.add(n1TrackLine, n2TrackLine);

  // 6. Outer Containment Ring Bezel: Brushed Gold Top Rim + Teal Lower Skirt
  const goldRimGeo = trackGeo(
    new THREE.TorusGeometry(KOBAYASHI_OUTER_RING_R + 4, 13, 14, 224)
  );
  goldRimGeo.rotateX(Math.PI / 2);
  const goldRimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0x713f12,
      emissiveIntensity: 0.18,
      roughness: 0.28,
      metalness: 0.72,
    })
  );
  const goldRimMesh = new THREE.Mesh(goldRimGeo, goldRimMat);
  goldRimMesh.position.y = 5.5;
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
      color: 0x2dd4bf,
      emissive: 0x115e59,
      emissiveIntensity: 0.15,
      roughness: 0.48,
      metalness: 0.28,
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

  // 7. Live 3D Curved Reflective Dome Mesh + Rib Cage (profile y(r) = H * (1 - (r/R)^p))
  const domeRadSegs = 28;
  const domeAngSegs = 72;
  const domeVertCount = (domeRadSegs + 1) * (domeAngSegs + 1);
  const domePosArr = new Float32Array(domeVertCount * 3);
  const domeUvArr = new Float32Array(domeVertCount * 2);
  const domeIndices: number[] = [];

  for (let ri = 0; ri <= domeRadSegs; ri++) {
    const rn = ri / domeRadSegs;
    for (let ai = 0; ai <= domeAngSegs; ai++) {
      const an = ai / domeAngSegs;
      const idx = ri * (domeAngSegs + 1) + ai;
      domeUvArr[idx * 2] = an;
      domeUvArr[idx * 2 + 1] = rn;
    }
  }
  for (let ri = 0; ri < domeRadSegs; ri++) {
    for (let ai = 0; ai < domeAngSegs; ai++) {
      const a = ri * (domeAngSegs + 1) + ai;
      const b = a + 1;
      const c = (ri + 1) * (domeAngSegs + 1) + ai;
      const d = c + 1;
      domeIndices.push(a, c, b, b, c, d);
    }
  }

  const domeShellGeo = trackGeo(new THREE.BufferGeometry());
  const domePosAttr = new THREE.BufferAttribute(domePosArr, 3);
  domeShellGeo.setAttribute('position', domePosAttr);
  domeShellGeo.setAttribute('uv', new THREE.BufferAttribute(domeUvArr, 2));
  domeShellGeo.setIndex(domeIndices);

  const domeShellUniforms = {
    uRealSunPos: { value: new THREE.Vector3(0, HSUN, 500) },
    uHotspotPos: { value: new THREE.Vector3(0, 48, -KOBAYASHI_OUTER_HOTSPOT_R) },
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
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        varying vec3 vLocalPos;
        void main() {
          float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
          float fresnel = pow(1.0 - ndv, 2.2);
          float rNorm = clamp(length(vLocalPos.xz) / ${KOBAYASHI_OUTER_RING_R.toFixed(1)}, 0.0, 1.0);

          float dSun = length(vLocalPos - uRealSunPos);
          float sunGlint = exp(-dSun * 0.0011) * 0.45;
          float dHot = length(vLocalPos.xz - uHotspotPos.xz);
          float coldGlint = exp(-dHot * 0.00095) * 0.38;

          vec3 baseCol = mix(vec3(0.22, 0.64, 0.96), vec3(0.98, 0.80, 0.36), sunGlint);
          baseCol += vec3(0.32, 0.92, 1.0) * coldGlint;

          float alpha = clamp(0.032 + fresnel * 0.19 + rNorm * 0.04 + sunGlint * 0.14 + coldGlint * 0.11, 0.0, 0.36);
          gl_FragColor = vec4(baseCol, alpha);
        }
      `,
    })
  );

  const domeShellMesh = new THREE.Mesh(domeShellGeo, domeShellMat);
  domeShellMesh.renderOrder = 3;
  domeShellMesh.frustumCulled = false;
  group.add(domeShellMesh);

  // Curved Dome Meridian & Latitude Rib Cage
  const ribMeridians = 12;
  const ribRadSteps = 32;
  const ribRings = 5;
  const ribRingSegs = 72;
  const ribSegCount = ribMeridians * ribRadSteps + ribRings * ribRingSegs;
  const domeRibPosArr = new Float32Array(ribSegCount * 6);
  const domeRibGeo = trackGeo(new THREE.BufferGeometry());
  const domeRibAttr = new THREE.BufferAttribute(domeRibPosArr, 3);
  domeRibGeo.setAttribute('position', domeRibAttr);
  const domeRibMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    })
  );
  const domeRibLines = new THREE.LineSegments(domeRibGeo, domeRibMat);
  domeRibLines.frustumCulled = false;
  group.add(domeRibLines);

  let lastBuiltDomeH = -1;
  let lastBuiltDomeP = -1;
  const rebuildDomeGeometry = (heightH: number, convexityP: number) => {
    lastBuiltDomeH = heightH;
    lastBuiltDomeP = convexityP;

    for (let ri = 0; ri <= domeRadSegs; ri++) {
      const r = (ri / domeRadSegs) * KOBAYASHI_OUTER_RING_R;
      const y = domeHeightAtRadius(r, heightH, convexityP, KOBAYASHI_OUTER_RING_R);
      for (let ai = 0; ai <= domeAngSegs; ai++) {
        const th = (ai / domeAngSegs) * Math.PI * 2;
        const pIdx = (ri * (domeAngSegs + 1) + ai) * 3;
        domePosArr[pIdx] = Math.cos(th) * r;
        domePosArr[pIdx + 1] = y;
        domePosArr[pIdx + 2] = Math.sin(th) * r;
      }
    }
    domePosAttr.needsUpdate = true;
    domeShellGeo.computeVertexNormals();

    let ptr = 0;
    for (let mi = 0; mi < ribMeridians; mi++) {
      const th = (mi / ribMeridians) * Math.PI * 2;
      const ct = Math.cos(th);
      const st = Math.sin(th);
      for (let rs = 0; rs < ribRadSteps; rs++) {
        const r0 = (rs / ribRadSteps) * KOBAYASHI_OUTER_RING_R;
        const r1 = ((rs + 1) / ribRadSteps) * KOBAYASHI_OUTER_RING_R;
        const y0 = domeHeightAtRadius(r0, heightH, convexityP, KOBAYASHI_OUTER_RING_R);
        const y1 = domeHeightAtRadius(r1, heightH, convexityP, KOBAYASHI_OUTER_RING_R);
        domeRibPosArr[ptr++] = ct * r0;
        domeRibPosArr[ptr++] = y0;
        domeRibPosArr[ptr++] = st * r0;
        domeRibPosArr[ptr++] = ct * r1;
        domeRibPosArr[ptr++] = y1;
        domeRibPosArr[ptr++] = st * r1;
      }
    }
    for (let lr = 1; lr <= ribRings; lr++) {
      const r = (lr / (ribRings + 1)) * KOBAYASHI_OUTER_RING_R;
      const y = domeHeightAtRadius(r, heightH, convexityP, KOBAYASHI_OUTER_RING_R);
      for (let s = 0; s < ribRingSegs; s++) {
        const t0 = (s / ribRingSegs) * Math.PI * 2;
        const t1 = ((s + 1) / ribRingSegs) * Math.PI * 2;
        domeRibPosArr[ptr++] = Math.cos(t0) * r;
        domeRibPosArr[ptr++] = y;
        domeRibPosArr[ptr++] = Math.sin(t0) * r;
        domeRibPosArr[ptr++] = Math.cos(t1) * r;
        domeRibPosArr[ptr++] = y;
        domeRibPosArr[ptr++] = Math.sin(t1) * r;
      }
    }
    domeRibAttr.needsUpdate = true;
  };
  rebuildDomeGeometry(DEFAULT_DOME_HEIGHT, DEFAULT_DOME_CONVEXITY);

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
    let bestH = -1.8; // Base glacial ice sheet level
    for (let i = 0; i < KOBAYASHI_OUTER_LANDS.length; i++) {
      const land = KOBAYASHI_OUTER_LANDS[i];
      const dx = x - land.wx;
      const dz = z - land.wz;
      const maxR = Math.max(land.majorRx, land.majorRz) * 1.38;
      if (dx * dx + dz * dz > maxR * maxR) continue;
      const rotRad = land.rotDeg * RAD_DEG;
      const cosR = Math.cos(rotRad);
      const sinR = Math.sin(rotRad);
      const lx = dx * cosR + dz * sinR;
      const lz = -dx * sinR + dz * cosR;
      const nx = lx / land.majorRx;
      const nz = lz / land.majorRz;
      const theta = Math.atan2(nz, nx);
      const lobe = islandShoreLobe(theta, land);
      const rn = Math.hypot(nx, nz) / lobe;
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
      selectedLandId = null,
    }) => {
      group.visible = visible;
      if (!visible) return;

      if (
        Math.abs(domeHeight - lastBuiltDomeH) > 0.5 ||
        Math.abs(domeConvexity - lastBuiltDomeP) > 0.005
      ) {
        rebuildDomeGeometry(domeHeight, domeConvexity);
      }

      const traceKey = `${Math.round(sunLocalPos.x * 2)}_${Math.round(sunLocalPos.z * 2)}_${Math.round(domeHeight)}_${Math.round(domeConvexity * 100)}`;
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
          KOBAYASHI_OUTER_RING_R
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

      anchors.hotspot.set(hotX, hotY + 28, hotZ);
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
