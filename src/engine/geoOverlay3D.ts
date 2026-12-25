import * as THREE from 'three';
import { mesh as topoMesh } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import countriesAtlasRaw from 'world-atlas/countries-110m.json';
import { PEAKS } from '../data/places';
import {
  ANTARCTICA_WILDLIFE_SPOT,
  formatPopM,
  GeoInfoCardData,
  PEAK_GEO_INFO,
  WORLD_CITY_POPULATIONS,
  WORLD_RIVERS,
} from '../data/worldGeography';
import { DISK_RAD, gpos, RAD_DEG } from './astronomy';
import {
  CountryFlagBundle,
  disposeCountryFlagCache,
  getCountryFlagBundle,
} from './antarcticaFlags';

export const STARTER_CITY_IDS = new Set([
  'vienna',
  'punta-arenas',
  'sao-paulo',
  'tokyo',
  'mexico-city',
  'cape-town',
  'singapore',
]);

export interface GeoOverlayOptions {
  showBorders: boolean;
  showRivers: boolean;
  showCityBars: boolean;
  showGeoLabels: boolean;
  showCityLabels?: boolean;
  showPeakLabels?: boolean;
  starterCitiesOnly?: boolean;
}

export type GeoDetailTier = 'micro' | 'regional' | 'continental' | 'orbital';

interface LabelAnchor {
  el: HTMLDivElement;
  localPos: THREE.Vector3;
  kind: 'city' | 'river' | 'peak' | 'wildlife';
  priority: number; // Higher stays visible longer
  maxDist: number;
  popM?: number;
  elevM?: number;
  alwaysShowLabel?: boolean;
  info: GeoInfoCardData;
}

export interface GeoOverlay3D {
  group: THREE.Group;
  setVisible: (visible: boolean) => void;
  setOptions: (opts: Partial<GeoOverlayOptions>) => void;
  setDetailTier: (tier: GeoDetailTier) => void;
  getOptions: () => GeoOverlayOptions;
  refreshTerrainHeights: (sampleGroundM: (lon: number, lat: number) => number, uHS: number) => void;
  updateFlow: (timeSec: number, pixelRatio?: number, camDist?: number) => void;
  updateLabels: (
    camera: THREE.Camera,
    diskWorldMatrix: THREE.Matrix4,
    referenceWorldPos: THREE.Vector3,
    viewportW: number,
    viewportH: number,
    overviewMode?: boolean
  ) => void;
  hideAllLabels: () => void;
  dispose: () => void;
}

const COUNTRY_COLOR_TABLE: Record<string, string> = {
  Japan: '#ef4444',
  India: '#f97316',
  China: '#f43f5e',
  Bangladesh: '#10b981',
  Pakistan: '#22c55e',
  Philippines: '#3b82f6',
  Indonesia: '#e11d48',
  Thailand: '#6366f1',
  'South Korea': '#38bdf8',
  'Saudi Arabia': '#16a34a',
  Singapore: '#fb7185',
  UAE: '#14b8a6',
  Nepal: '#dc2626',
  Tibet: '#dc2626',
  Mongolia: '#0ea5e9',
  Kazakhstan: '#22d3ee',
  Türkiye: '#ef4444',
  Russia: '#60a5fa',
  France: '#3b82f6',
  UK: '#818cf8',
  Spain: '#facc15',
  Italy: '#22c55e',
  Germany: '#fbbf24',
  Greece: '#38bdf8',
  Portugal: '#10b981',
  Poland: '#f87171',
  Austria: '#fb7185',
  Sweden: '#eab308',
  Norway: '#e11d48',
  Iceland: '#0284c7',
  Egypt: '#f59e0b',
  Nigeria: '#10b981',
  'DR Congo': '#0ea5e9',
  'South Africa': '#14b8a6',
  Kenya: '#ea580c',
  Ethiopia: '#84cc16',
  Morocco: '#e11d48',
  Algeria: '#34d399',
  Madagascar: '#fb923c',
  Mexico: '#16a34a',
  USA: '#3b82f6',
  Canada: '#ef4444',
  Cuba: '#60a5fa',
  Brazil: '#22c55e',
  Argentina: '#38bdf8',
  Colombia: '#facc15',
  Peru: '#f43f5e',
  Chile: '#60a5fa',
  Ecuador: '#eab308',
  Australia: '#f59e0b',
  'New Zealand': '#2dd4bf',
  Tanzania: '#10b981',
  Antarctica: '#7dd3fc',
};

const FALLBACK_COUNTRY_COLORS = [
  '#38bdf8',
  '#34d399',
  '#fbbf24',
  '#f472b6',
  '#a78bfa',
  '#fb7185',
  '#2dd4bf',
  '#facc15',
];

function countryColor(rawCountry: string): { hex: number; css: string } {
  const candidates = rawCountry
    .split(/[\/,]/)
    .map((s) => s.trim())
    .filter(Boolean);
  for (const part of candidates) {
    const direct = COUNTRY_COLOR_TABLE[part];
    if (direct) {
      return { hex: parseInt(direct.slice(1), 16), css: direct };
    }
    for (const [k, v] of Object.entries(COUNTRY_COLOR_TABLE)) {
      if (part.includes(k)) {
        return { hex: parseInt(v.slice(1), 16), css: v };
      }
    }
  }
  let h = 0;
  for (let i = 0; i < rawCountry.length; i++) {
    h = (h * 31 + rawCountry.charCodeAt(i)) >>> 0;
  }
  const css = FALLBACK_COUNTRY_COLORS[h % FALLBACK_COUNTRY_COLORS.length];
  return { hex: parseInt(css.slice(1), 16), css };
}

function buildCountryBorderSegments(): THREE.LineSegments {
  const topo = countriesAtlasRaw as unknown as Topology<{ countries: GeometryCollection }>;
  const multiLine = topoMesh(topo, topo.objects.countries);

  const verts: number[] = [];
  const yLift = 2.15;

  for (const line of multiLine.coordinates) {
    for (let i = 0; i < line.length - 1; i++) {
      const [lon1, lat1] = line[i];
      const [lon2, lat2] = line[i + 1];
      if (Math.abs(lon2 - lon1) > 90) continue;
      if (lat1 < -85 && lat2 < -85) continue;
      const p1 = gpos(lon1, lat1, yLift);
      const p2 = gpos(lon2, lat2, yLift);
      verts.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  const mat = new THREE.LineBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const segs = new THREE.LineSegments(geo, mat);
  segs.name = 'CountryBorders110m';
  segs.renderOrder = 4;
  return segs;
}

interface WorldRiversBuild {
  group: THREE.Group;
  dotUniforms: {
    uTime: { value: number };
    uOpacity: { value: number };
    uPixelRatio: { value: number };
    uCamDist: { value: number };
  };
  curveTex: THREE.DataTexture;
  refreshHeights: (sampleGroundM: (lon: number, lat: number) => number, uHS: number) => void;
}

const RIVER_CURVE_STEPS = 128;
const DOTS_PER_RIVER = 28;

function buildWorldRiversWithFlowDots(): WorldRiversBuild {
  const riverGroup = new THREE.Group();
  riverGroup.name = 'WorldRivers3D';

  const verts: number[] = [];
  const yLift = 2.35;

  for (const river of WORLD_RIVERS) {
    for (let i = 0; i < river.points.length - 1; i++) {
      const [lon1, lat1] = river.points[i];
      const [lon2, lat2] = river.points[i + 1];
      const p1 = gpos(lon1, lat1, yLift);
      const p2 = gpos(lon2, lat2, yLift);
      verts.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  const mat = new THREE.LineBasicMaterial({
    color: 0x0ea5e9,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const core = new THREE.LineSegments(geo, mat);
  core.renderOrder = 5;
  riverGroup.add(core);

  // Subtle ribbon channel + GPU-sampled CatmullRom curve texture for AC/DC-style stream dots
  const tubeMat = new THREE.MeshBasicMaterial({
    color: 0x0284c7,
    transparent: true,
    opacity: 0.45,
  });

  const riverCount = Math.max(1, WORLD_RIVERS.length);
  const curveData = new Float32Array(RIVER_CURVE_STEPS * riverCount * 4);
  const curves: THREE.CatmullRomCurve3[] = [];

  for (let rIdx = 0; rIdx < WORLD_RIVERS.length; rIdx++) {
    const river = WORLD_RIVERS[rIdx];
    const pts = river.points.map(([lon, lat]) => gpos(lon, lat, yLift));
    if (pts.length < 2) continue;
    const curve = new THREE.CatmullRomCurve3(pts);
    curves.push(curve);

    const radius = river.lengthKm >= 5000 ? 0.85 : river.lengthKm >= 3000 ? 0.65 : 0.48;
    const tubeGeo = new THREE.TubeGeometry(curve, Math.max(8, pts.length * 3), radius, 5, false);
    const mesh = new THREE.Mesh(tubeGeo, tubeMat);
    mesh.renderOrder = 4;
    riverGroup.add(mesh);

    for (let s = 0; s < RIVER_CURVE_STEPS; s++) {
      const t = s / (RIVER_CURVE_STEPS - 1);
      const p = curve.getPointAt(t);
      const off = (rIdx * RIVER_CURVE_STEPS + s) * 4;
      curveData[off] = p.x;
      curveData[off + 1] = p.y + 0.55;
      curveData[off + 2] = p.z;
      curveData[off + 3] = 1.0;
    }
  }

  const curveTex = new THREE.DataTexture(
    curveData,
    RIVER_CURVE_STEPS,
    riverCount,
    THREE.RGBAFormat,
    THREE.FloatType
  );
  curveTex.minFilter = THREE.NearestFilter;
  curveTex.magFilter = THREE.NearestFilter;
  curveTex.needsUpdate = true;

  const totalDots = curves.length * DOTS_PER_RIVER;
  const dummyPos = new Float32Array(totalDots * 3);
  const seedT = new Float32Array(totalDots);
  const rowAttr = new Float32Array(totalDots);
  const speedAttr = new Float32Array(totalDots);
  const phaseAttr = new Float32Array(totalDots);

  let dIdx = 0;
  for (let rIdx = 0; rIdx < curves.length; rIdx++) {
    const rowV = (rIdx + 0.5) / riverCount;
    const riverSpeed = 0.14 + (rIdx % 3) * 0.03;
    for (let k = 0; k < DOTS_PER_RIVER; k++) {
      seedT[dIdx] = k / DOTS_PER_RIVER;
      rowAttr[dIdx] = rowV;
      speedAttr[dIdx] = riverSpeed;
      phaseAttr[dIdx] = (k % 2 === 0 ? 1.0 : -1.0); // Alternating bright / aqua AC/DC current beads
      dIdx++;
    }
  }

  const dotsGeo = new THREE.BufferGeometry();
  dotsGeo.setAttribute('position', new THREE.BufferAttribute(dummyPos, 3));
  dotsGeo.setAttribute('aSeedT', new THREE.BufferAttribute(seedT, 1));
  dotsGeo.setAttribute('aRow', new THREE.BufferAttribute(rowAttr, 1));
  dotsGeo.setAttribute('aSpeed', new THREE.BufferAttribute(speedAttr, 1));
  dotsGeo.setAttribute('aPhase', new THREE.BufferAttribute(phaseAttr, 1));
  // Large bounding sphere so river dots never get accidentally frustum-culled
  dotsGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 1400);

  const dotUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 1 },
    uPixelRatio: { value: 1 },
    uCamDist: { value: 500 },
  };

  const dotsMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: dotUniforms.uTime,
      uOpacity: dotUniforms.uOpacity,
      uPixelRatio: dotUniforms.uPixelRatio,
      uCamDist: dotUniforms.uCamDist,
      uCurveTex: { value: curveTex },
      uSteps: { value: RIVER_CURVE_STEPS },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform sampler2D uCurveTex;
      uniform float uTime, uOpacity, uPixelRatio, uCamDist, uSteps;
      attribute float aSeedT;
      attribute float aRow;
      attribute float aSpeed;
      attribute float aPhase;
      varying float vFade;
      varying float vPhase;
      varying float vPulse;

      vec3 sampleRiver(float t, float rowV) {
        float s = clamp(t, 0.0, 1.0) * (uSteps - 1.0);
        float i0 = floor(s);
        float i1 = min(uSteps - 1.0, i0 + 1.0);
        float f = s - i0;
        vec3 p0 = texture2D(uCurveTex, vec2((i0 + 0.5) / uSteps, rowV)).xyz;
        vec3 p1 = texture2D(uCurveTex, vec2((i1 + 0.5) / uSteps, rowV)).xyz;
        return mix(p0, p1, f);
      }

      void main() {
        // Strictly downstream flow: 0.0 (headwaters) -> 1.0 (river mouth)
        float flowT = fract(aSeedT + uTime * aSpeed);
        vec3 pos = sampleRiver(flowT, aRow);
        vFade = smoothstep(0.0, 0.07, flowT) * (1.0 - smoothstep(0.91, 1.0, flowT));
        vPhase = aPhase;
        vPulse = 0.72 + 0.28 * sin(uTime * 6.5 + flowT * 18.0);
        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPos;
        float dist = max(60.0, -mvPos.z);
        gl_PointSize = clamp((1300.0 / dist) * uPixelRatio, 3.2, 11.5);
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying float vFade;
      varying float vPhase;
      varying float vPulse;

      void main() {
        if (uOpacity < 0.02) discard;
        vec2 c = gl_PointCoord - vec2(0.5);
        float d = length(c);
        if (d > 0.5) discard;
        float core = exp(-d * d * 18.0);
        float halo = smoothstep(0.5, 0.06, d);
        // Alternating AC/DC-style stream pulses: ice-white & luminous aqua
        vec3 aqua = vec3(0.22, 0.88, 1.0);
        vec3 whiteFoam = vec3(0.90, 0.98, 1.0);
        vec3 col = mix(aqua, whiteFoam, vPhase > 0.0 ? 0.65 * core : 0.25 * core);
        float alpha = halo * vFade * vPulse * uOpacity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const streamPoints = new THREE.Points(dotsGeo, dotsMat);
  streamPoints.name = 'RiverStreamDots3D';
  streamPoints.renderOrder = 7;
  streamPoints.frustumCulled = false;
  riverGroup.add(streamPoints);

  const riverTubeEntries: Array<{
    mesh: THREE.Mesh;
    radius: number;
    pts: ReadonlyArray<[number, number]>;
    rIdx: number;
  }> = [];
  // Keep references to the Tube meshes created earlier in loop order
  let meshCursor = 0;
  for (let rIdx = 0; rIdx < WORLD_RIVERS.length; rIdx++) {
    const river = WORLD_RIVERS[rIdx];
    if (river.points.length < 2) continue;
    // Children order: [0] = LineSegments core, [1..22] = river Tube meshes, [last] = Points
    const mesh = riverGroup.children[1 + meshCursor] as THREE.Mesh;
    const radius = river.lengthKm >= 5000 ? 0.85 : river.lengthKm >= 3000 ? 0.65 : 0.48;
    riverTubeEntries.push({ mesh, radius, pts: river.points, rIdx });
    meshCursor++;
  }

  const refreshHeights = (sampleGroundM: (lon: number, lat: number) => number, uHS: number) => {
    const corePos = geo.attributes.position as THREE.BufferAttribute;
    const arr = corePos.array as Float32Array;
    for (let i = 0; i < arr.length; i += 3) {
      const vx = arr[i];
      const vz = arr[i + 2];
      const lat = 90 - (Math.hypot(vx, vz) / DISK_RAD) * 180;
      const lon = Math.atan2(vx, vz) / RAD_DEG;
      arr[i + 1] = Math.max(0, sampleGroundM(lon, lat) * uHS) + 1.35;
    }
    corePos.needsUpdate = true;

    for (const entry of riverTubeEntries) {
      const pts3 = entry.pts.map(([lon, lat]) => {
        const gY = Math.max(0, sampleGroundM(lon, lat) * uHS) + 1.35;
        return gpos(lon, lat, gY);
      });
      const curve = new THREE.CatmullRomCurve3(pts3);
      entry.mesh.geometry.dispose();
      entry.mesh.geometry = new THREE.TubeGeometry(curve, Math.max(8, pts3.length * 3), entry.radius, 5, false);

      for (let s = 0; s < RIVER_CURVE_STEPS; s++) {
        const t = s / (RIVER_CURVE_STEPS - 1);
        const p = curve.getPointAt(t);
        const off = (entry.rIdx * RIVER_CURVE_STEPS + s) * 4;
        curveData[off] = p.x;
        curveData[off + 1] = p.y + 0.55;
        curveData[off + 2] = p.z;
        curveData[off + 3] = 1.0;
      }
    }
    curveTex.needsUpdate = true;
  };

  return { group: riverGroup, dotUniforms, curveTex, refreshHeights };
}

/**
 * Shared unit crossed-triangle marker geometry (height = 1, base radius = 0.5).
 * Reads cleanly as a sharp tiny mountain triangle ▲ from every camera heading.
 */
function createSmallTriangleMarkerGeo(): THREE.BufferGeometry {
  const verts = new Float32Array([
    // Front/Back X-plane triangle
    -0.5, 0.0, 0.0,
     0.5, 0.0, 0.0,
     0.0, 1.0, 0.0,
    // Orthogonal Z-plane triangle
     0.0, 0.0, -0.5,
     0.0, 0.0,  0.5,
     0.0, 1.0,  0.0,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  return geo;
}

export function createGeoOverlay3D(
  labelContainer: HTMLElement,
  onSelectInfo?: (info: GeoInfoCardData) => void
): GeoOverlay3D {
  const group = new THREE.Group();
  group.name = 'EducationalGeoOverlay3D';
  group.visible = false;

  const opts: GeoOverlayOptions = {
    showBorders: true,
    showRivers: true,
    showCityBars: true,
    showGeoLabels: true,
    showCityLabels: true,
    showPeakLabels: true,
    starterCitiesOnly: true,
  };
  let detailTier: GeoDetailTier = 'micro';
  const flagCache = new Map<string, CountryFlagBundle>();
  const makeFlagImgHtml = (countryOrEmoji: string, alt: string) => {
    const safeCountry = countryOrEmoji.replace(/"/g, '&quot;');
    const safeAlt = alt.replace(/"/g, '&quot;');
    return `<img data-flag-country="${safeCountry}" alt="${safeAlt}" style="width:14px;height:9px;object-fit:cover;border-radius:1.5px;border:1px solid rgba(255,255,255,0.42);display:inline-block;vertical-align:-1px;margin-right:4px;" />`;
  };
  const hydrateLabelFlags = (el: HTMLElement) => {
    const imgs = el.querySelectorAll<HTMLImageElement>('img[data-flag-country]');
    if (imgs.length === 0) return;
    imgs.forEach((img) => {
      const country = img.getAttribute('data-flag-country');
      if (country) {
        img.src = getCountryFlagBundle(country, flagCache).dataUrl;
      }
      img.removeAttribute('data-flag-country');
    });
  };

  const overlayEl = document.createElement('div');
  overlayEl.className = 'fixed inset-0 pointer-events-none overflow-hidden';
  overlayEl.style.zIndex = '25';
  overlayEl.style.display = 'none';
  labelContainer.appendChild(overlayEl);

  const labelAnchors: LabelAnchor[] = [];
  const cityBarRefs: Array<{
    cityId: string;
    mesh: THREE.Group;
    flagPivot: THREE.Group;
    lon: number;
    lat: number;
    barH: number;
    anchor: LabelAnchor;
    idx: number;
  }> = [];
  const peakRefs: Array<{
    mesh: THREE.Mesh;
    lon: number;
    lat: number;
    markerH: number;
    anchor: LabelAnchor;
  }> = [];

  // 1) Real Natural Earth Country Borders (all 177 countries!)
  const bordersLine = buildCountryBorderSegments();
  group.add(bordersLine);

  // 2) Major World Rivers + Animated Stream Flow Dots
  const riversBuilt = buildWorldRiversWithFlowDots();
  const riversGroup = riversBuilt.group;
  group.add(riversGroup);

  // 3) Small Slim Country-Colored City Population Cones + Labels
  const cityBarsGroup = new THREE.Group();
  cityBarsGroup.name = 'CityPopulationCones3D';
  const baseRingGeo = new THREE.RingGeometry(0.68, 1.12, 16);
  baseRingGeo.rotateX(-Math.PI / 2);

  const cityMatCache = new Map<string, { colMat: THREE.MeshStandardMaterial; ringMat: THREE.MeshBasicMaterial }>();
  const getCountryCityMats = (country: string, hex: number) => {
    let pair = cityMatCache.get(country);
    if (!pair) {
      pair = {
        colMat: new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 0.55,
          roughness: 0.3,
          metalness: 0.25,
          transparent: true,
          opacity: 0.92,
        }),
        ringMat: new THREE.MeshBasicMaterial({
          color: hex,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      };
      cityMatCache.set(country, pair);
    }
    return pair;
  };

  // Compact miniature 3D city flag geometry (waving pennant perched above each city cone)
  const cityMastGeo = new THREE.CylinderGeometry(0.11, 0.14, 3.0, 6);
  const cityFlagGeo = new THREE.PlaneGeometry(4.0, 2.55, 5, 1);
  cityFlagGeo.translate(2.05, 0, 0);
  const cfPos = cityFlagGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cfPos.count; i++) {
    const fx = cfPos.getX(i);
    const hoistFrac = Math.max(0, Math.min(1, fx / 4.0));
    cfPos.setZ(i, Math.sin(hoistFrac * Math.PI * 2.0) * 0.26 * Math.min(1, hoistFrac * 2.2));
  }
  cityFlagGeo.computeVertexNormals();
  const mastMat = new THREE.MeshBasicMaterial({
    color: 0xe2e8f0,
    transparent: true,
    opacity: 0.9,
  });
  const cityFlagMatCache = new Map<string, THREE.MeshBasicMaterial>();
  const getCityFlagMat = (country: string) => {
    const bundle = getCountryFlagBundle(country, flagCache);
    let mat = cityFlagMatCache.get(bundle.key);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({
        map: bundle.bannerTex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.96,
      });
      cityFlagMatCache.set(bundle.key, mat);
    }
    return { mat, bundle };
  };

  for (let ci = 0; ci < WORLD_CITY_POPULATIONS.length; ci++) {
    const city = WORLD_CITY_POPULATIONS[ci];
    const pos = gpos(city.lon, city.lat, 1.2);
    const x = pos.x;
    const z = pos.z;
    const cColor = countryColor(city.country);
    // Compact slim cones scaled proportionally to population (~1.8 to 12.6 units high)
    const barH = 1.6 + Math.min(11.0, Math.pow(city.popM, 0.72) * 0.85);
    const mats = getCountryCityMats(city.country, cColor.hex);
    const { mat: flagMat, bundle: flagBundle } = getCityFlagMat(city.country);

    const holder = new THREE.Group();
    holder.position.set(x, 1.2, z);

    const coneGeo = new THREE.ConeGeometry(0.66, barH, 10);
    const cone = new THREE.Mesh(coneGeo, mats.colMat);
    cone.position.y = barH * 0.5;
    holder.add(cone);

    const baseRing = new THREE.Mesh(baseRingGeo, mats.ringMat);
    baseRing.position.y = 0.25;
    holder.add(baseRing);

    const mast = new THREE.Mesh(cityMastGeo, mastMat);
    mast.position.y = barH + 1.3;
    holder.add(mast);

    const flagPivot = new THREE.Group();
    flagPivot.position.y = barH + 1.65;
    const flagMesh = new THREE.Mesh(cityFlagGeo, flagMat);
    flagPivot.add(flagMesh);
    holder.add(flagPivot);

    cityBarsGroup.add(holder);

    const el = document.createElement('div');
    el.className = 'geo-fly-label';
    el.style.cssText =
      'position:fixed;left:0;top:0;transform:translate(-50%,-100%);white-space:nowrap;' +
      'font-family:"Plus Jakarta Sans",sans-serif;font-size:11px;font-weight:700;' +
      'line-height:1.15;padding:2px 6px;border-radius:6px;display:none;pointer-events:none;' +
      `background:rgba(5,10,22,0.88);border:1px solid ${cColor.css};color:#f8fafc;` +
      'box-shadow:0 2px 10px rgba(0,0,0,0.65);user-select:none;';
    el.innerHTML =
      `${makeFlagImgHtml(city.country, city.country)}${city.name} <span style="color:${cColor.css};font-family:'JetBrains Mono',monospace;font-size:10px;">${formatPopM(city.popM)}</span>` +
      (city.mapTag
        ? ` <span style="color:#7dd3fc;font-family:'JetBrains Mono',monospace;font-size:9px;margin-left:3px;">${city.mapTag}</span>`
        : '');
    const info: GeoInfoCardData = {
      id: city.id,
      kind: 'city',
      title: city.name,
      subtitle: `${city.country} · ${city.continent}`,
      country: city.country,
      flag: city.flag,
      metricLabel: 'Pop',
      metricValue: formatPopM(city.popM),
      lat: city.lat,
      lon: city.lon,
      favoriteFood: city.favoriteFood,
      famousSite: city.famousSite,
      knownFor: city.knownFor,
      animals: city.animals,
      funFact: city.funFact,
      externalLinks: city.externalLinks,
    };
    void flagBundle;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      onSelectInfo?.(info);
    });
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    overlayEl.appendChild(el);

    const isStarter = STARTER_CITY_IDS.has(city.id);
    const anchor: LabelAnchor = {
      el,
      localPos: new THREE.Vector3(x, barH + 4.2, z),
      kind: 'city',
      priority: isStarter ? 240 : city.alwaysShowLabel ? 140 : 100 + city.popM,
      maxDist: isStarter ? 1200 : city.alwaysShowLabel ? 760 : city.popM >= 18 ? 680 : city.popM >= 8 ? 500 : 380,
      popM: city.popM,
      alwaysShowLabel: city.alwaysShowLabel || isStarter,
      info,
    };
    labelAnchors.push(anchor);
    cityBarRefs.push({ cityId: city.id, mesh: holder, flagPivot, lon: city.lon, lat: city.lat, barH, anchor, idx: ci });
  }
  group.add(cityBarsGroup);

  // 4) Small Country-Colored Mountain Triangle Markers + Elevation Labels
  const peaksGroup = new THREE.Group();
  peaksGroup.name = 'MountainPeakTriangles3D';
  const unitTriGeo = createSmallTriangleMarkerGeo();
  const peakMatCache = new Map<string, THREE.MeshBasicMaterial>();
  const getPeakMat = (country: string, hex: number) => {
    let mat = peakMatCache.get(country);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({
        color: hex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.94,
      });
      peakMatCache.set(country, mat);
    }
    return mat;
  };

  for (const [name, lon, lat, elevM] of PEAKS) {
    const pos = gpos(lon, lat, 1.2);
    const x = pos.x;
    const z = pos.z;
    const peakMeta = PEAK_GEO_INFO[name];
    const pColor = countryColor(peakMeta?.country ?? name);

    // Compact small ▲ triangle marker (~2.6 to 4.0 units high, ~2.2 wide)
    const markerH = 2.4 + Math.min(1.6, (elevM / 9000) * 1.6);
    const markerW = 2.1;
    const triMesh = new THREE.Mesh(unitTriGeo, getPeakMat(peakMeta?.country ?? name, pColor.hex));
    triMesh.scale.set(markerW, markerH, markerW);
    triMesh.position.set(x, 1.2, z);
    peaksGroup.add(triMesh);

    const el = document.createElement('div');
    el.style.cssText =
      'position:fixed;left:0;top:0;transform:translate(-50%,-100%);white-space:nowrap;' +
      'font-family:"Plus Jakarta Sans",sans-serif;font-size:10.5px;font-weight:700;' +
      'line-height:1.15;padding:1.5px 5px;border-radius:5px;display:none;pointer-events:none;' +
      `background:rgba(12,16,30,0.86);border:1px solid ${pColor.css};color:#f8fafc;` +
      'box-shadow:0 2px 8px rgba(0,0,0,0.6);';
    const info: GeoInfoCardData = {
      id: `peak-${name}`,
      kind: 'peak',
      title: name,
      subtitle: peakMeta ? peakMeta.country : 'Mountain Peak',
      country: peakMeta?.country ?? name,
      flag: peakMeta?.flag ?? '⛰️',
      metricLabel: 'Summit',
      metricValue: `${elevM.toLocaleString()} m`,
      lat,
      lon,
      famousSite: peakMeta?.famousSite ?? `${name} towering mountain peak (${elevM.toLocaleString()} m)`,
      animals: peakMeta?.animals ?? 'Mountain goats, eagles & hardy alpine wildlife',
      funFact: peakMeta?.funFact ?? `${name} rises ${elevM.toLocaleString()} meters above sea level!`,
      webcamType: peakMeta?.webcamType,
      webcamUrl: peakMeta?.webcamUrl,
      webcamLabel: peakMeta?.webcamLabel,
      webcamPreviewUrl: peakMeta?.webcamPreviewUrl,
      secondaryWebcamUrl: peakMeta?.secondaryWebcamUrl,
      secondaryWebcamLabel: peakMeta?.secondaryWebcamLabel,
      liveNote: peakMeta?.liveNote,
      wikipediaUrl: peakMeta?.wikipediaUrl,
      photoGalleryUrl: peakMeta?.photoGalleryUrl,
      externalLinks: peakMeta?.externalLinks,
    };
    el.innerHTML =
      `<span style="color:${pColor.css};margin-right:3px">▲</span>${peakMeta?.country ? makeFlagImgHtml(peakMeta.country, peakMeta.country) : ''}${name} <span style="color:#cbd5e1;font-family:'JetBrains Mono',monospace;font-size:9.5px;">${elevM.toLocaleString()}m</span>`;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      onSelectInfo?.(info);
    });
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    overlayEl.appendChild(el);

    const anchor: LabelAnchor = {
      el,
      localPos: new THREE.Vector3(x, markerH + 1.8, z),
      kind: 'peak',
      priority: 90 + elevM / 1000,
      maxDist: elevM >= 7000 ? 600 : 390,
      elevM,
      info,
    };
    labelAnchors.push(anchor);
    peakRefs.push({ mesh: triMesh, lon, lat, markerH, anchor });
  }
  group.add(peaksGroup);

  // 5) River Name Labels positioned at each river's scenic midpoint
  for (const river of WORLD_RIVERS) {
    const midIdx = Math.floor(river.points.length / 2);
    const [lon, lat] = river.points[midIdx];
    const pos = gpos(lon, lat, 5.2);
    const x = pos.x;
    const z = pos.z;

    const el = document.createElement('div');
    el.style.cssText =
      'position:fixed;left:0;top:0;transform:translate(-50%,-50%);white-space:nowrap;' +
      'font-family:"Plus Jakarta Sans",sans-serif;font-size:10px;font-weight:700;font-style:italic;' +
      'line-height:1.1;padding:1px 5px;border-radius:4px;display:none;pointer-events:none;' +
      'background:rgba(4,24,42,0.82);border:1px solid rgba(34,211,238,0.65);color:#a5f3fc;' +
      'text-shadow:0 1px 4px rgba(0,0,0,0.9);';
    el.innerHTML = `${makeFlagImgHtml(river.country ?? river.flag, river.name)}≈ ${river.name} (${river.lengthKm.toLocaleString()} km)`;
    const info: GeoInfoCardData = {
      id: `river-${river.id}`,
      kind: 'river',
      title: river.name,
      subtitle: `${river.continent} · Major River`,
      country: river.country ?? river.flag,
      flag: river.flag,
      metricLabel: 'Length',
      metricValue: `${river.lengthKm.toLocaleString()} km`,
      lat,
      lon,
      famousSite: river.famousSite,
      animals: river.animals,
      funFact: river.funFact,
      webcamUrl: river.webcamUrl,
      webcamLabel: river.webcamLabel,
      wikipediaUrl: river.wikipediaUrl,
      photoGalleryUrl: river.photoGalleryUrl,
      externalLinks: river.externalLinks,
    };
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      onSelectInfo?.(info);
    });
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    overlayEl.appendChild(el);

    labelAnchors.push({
      el,
      localPos: new THREE.Vector3(x, 5.2, z),
      kind: 'river',
      priority: 75 + river.lengthKm / 200,
      maxDist: river.lengthKm >= 4500 ? 520 : 350,
      info,
    });
  }

  // 6) Antarctica Emperor Penguin Wildlife Spot
  {
    const wp = gpos(ANTARCTICA_WILDLIFE_SPOT.lon, ANTARCTICA_WILDLIFE_SPOT.lat, 6.5);
    const el = document.createElement('div');
    el.style.cssText =
      'position:fixed;left:0;top:0;transform:translate(-50%,-100%);white-space:nowrap;' +
      'font-family:"Plus Jakarta Sans",sans-serif;font-size:11px;font-weight:700;' +
      'line-height:1.15;padding:2px 7px;border-radius:6px;display:none;pointer-events:none;' +
      'background:rgba(6,24,46,0.88);border:1px solid #7dd3fc;color:#e0f2fe;' +
      'box-shadow:0 2px 10px rgba(0,0,0,0.65);user-select:none;';
    el.innerHTML = `${makeFlagImgHtml('Antarctica', 'Antarctica')}🐧 Antarctica Penguins`;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      onSelectInfo?.({ ...ANTARCTICA_WILDLIFE_SPOT, country: 'Antarctica' });
    });
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    overlayEl.appendChild(el);
    labelAnchors.push({
      el,
      localPos: wp,
      kind: 'wildlife',
      priority: 120,
      maxDist: 650,
      info: { ...ANTARCTICA_WILDLIFE_SPOT, country: 'Antarctica' },
    });
  }

  const _tmpWorld = new THREE.Vector3();
  const _tmpProj = new THREE.Vector3();
  const _placedRects: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];

  const borderMat = bordersLine.material as THREE.LineBasicMaterial;
  const applyDetailVisuals = (tier: GeoDetailTier) => {
    const borderOpacity =
      tier === 'micro' ? 0.88 : tier === 'regional' ? 0.68 : tier === 'continental' ? 0.45 : 0.24;
    const riverOpacity =
      tier === 'micro' ? 0.96 : tier === 'regional' ? 0.72 : tier === 'continental' ? 0.3 : 0.0;
    const cityOpacity =
      tier === 'micro' ? 0.92 : tier === 'regional' ? 0.78 : tier === 'continental' ? 0.55 : 0.35;

    borderMat.opacity = borderOpacity;
    riversGroup.visible = opts.showRivers && riverOpacity > 0.05;
    riversBuilt.dotUniforms.uOpacity.value = riverOpacity;
    riversGroup.traverse((obj) => {
      if (obj instanceof THREE.LineSegments || obj instanceof THREE.Mesh) {
        const m = obj.material as THREE.Material & { opacity?: number };
        if (typeof m.opacity === 'number') {
          m.opacity = obj instanceof THREE.LineSegments ? riverOpacity * 0.62 : riverOpacity * 0.42;
        }
      }
    });
    cityBarsGroup.visible = opts.showCityBars;
    const starterOnly = opts.starterCitiesOnly ?? true;
    for (const c of cityBarRefs) {
      c.mesh.visible = !starterOnly || STARTER_CITY_IDS.has(c.cityId);
    }
    for (const pair of cityMatCache.values()) {
      pair.colMat.opacity = cityOpacity;
      pair.ringMat.opacity = cityOpacity * 0.78;
    }
    peaksGroup.visible = (opts.showPeakLabels ?? opts.showGeoLabels) && tier !== 'orbital';
    for (const mat of peakMatCache.values()) {
      mat.opacity = tier === 'continental' ? 0.65 : 0.94;
    }
  };

  const syncLayerVis = () => {
    bordersLine.visible = opts.showBorders;
    applyDetailVisuals(detailTier);
    const anyLabels =
      opts.showGeoLabels ||
      (opts.showCityBars && (opts.showCityLabels ?? true)) ||
      (opts.showPeakLabels ?? false);
    overlayEl.style.display = group.visible && anyLabels ? 'block' : 'none';
  };

  return {
    group,
    setVisible(visible) {
      group.visible = visible;
      syncLayerVis();
      if (!visible) {
        for (const a of labelAnchors) a.el.style.display = 'none';
      }
    },
    setOptions(next) {
      if (next.showBorders !== undefined) opts.showBorders = next.showBorders;
      if (next.showRivers !== undefined) opts.showRivers = next.showRivers;
      if (next.showCityBars !== undefined) opts.showCityBars = next.showCityBars;
      if (next.showGeoLabels !== undefined) opts.showGeoLabels = next.showGeoLabels;
      if (next.showCityLabels !== undefined) opts.showCityLabels = next.showCityLabels;
      if (next.showPeakLabels !== undefined) opts.showPeakLabels = next.showPeakLabels;
      if (next.starterCitiesOnly !== undefined) opts.starterCitiesOnly = next.starterCitiesOnly;
      syncLayerVis();
    },
    setDetailTier(tier) {
      if (tier === detailTier) return;
      detailTier = tier;
      syncLayerVis();
    },
    getOptions: () => ({ ...opts }),
    refreshTerrainHeights(sampleGroundM, uHS) {
      // Drape country borders over terrain ridges
      const borderPos = bordersLine.geometry.attributes.position as THREE.BufferAttribute;
      const bArr = borderPos.array as Float32Array;
      for (let i = 0; i < bArr.length; i += 3) {
        const bx = bArr[i];
        const bz = bArr[i + 2];
        const lat = 90 - (Math.hypot(bx, bz) / DISK_RAD) * 180;
        const lon = Math.atan2(bx, bz) / RAD_DEG;
        bArr[i + 1] = Math.max(0, sampleGroundM(lon, lat) * uHS) + 1.15;
      }
      borderPos.needsUpdate = true;

      // Drape river ribbons + flowing AC/DC dots over terrain
      riversBuilt.refreshHeights(sampleGroundM, uHS);

      for (const a of labelAnchors) {
        if (a.kind === 'river' || a.kind === 'wildlife') {
          const gY = Math.max(0, sampleGroundM(a.info.lon, a.info.lat) * uHS) + (a.kind === 'wildlife' ? 4.5 : 3.2);
          a.localPos.y = gY;
        }
      }
      for (const c of cityBarRefs) {
        const gY = Math.max(0, sampleGroundM(c.lon, c.lat) * uHS) + 0.8;
        c.mesh.position.y = gY;
        c.anchor.localPos.y = gY + c.barH + 4.2;
      }
      for (const p of peakRefs) {
        const gY = Math.max(0, sampleGroundM(p.lon, p.lat) * uHS) + 0.8;
        p.mesh.position.y = gY;
        p.anchor.localPos.y = gY + p.markerH + 1.4;
      }
    },
    updateFlow(timeSec, pixelRatio = 1, camDist = 500) {
      if (!group.visible) return;
      riversBuilt.dotUniforms.uTime.value = timeSec;
      riversBuilt.dotUniforms.uPixelRatio.value = pixelRatio;
      riversBuilt.dotUniforms.uCamDist.value = camDist;
      if (cityBarsGroup.visible) {
        for (const c of cityBarRefs) {
          if (c.mesh.visible) {
            c.flagPivot.rotation.y = 0.25 + 0.14 * Math.sin(timeSec * 2.4 + c.idx * 0.7);
          }
        }
      }
    },
    updateLabels(camera, diskWorldMatrix, referenceWorldPos, viewportW, viewportH, overviewMode = false) {
      const anyLabels =
        opts.showGeoLabels ||
        (opts.showCityBars && (opts.showCityLabels ?? true)) ||
        (opts.showPeakLabels ?? false);
      if (!group.visible || !anyLabels) {
        return;
      }
      _placedRects.length = 0;

      const effTier: GeoDetailTier = overviewMode ? 'micro' : detailTier;
      const distScale = overviewMode
        ? 4.5
        : effTier === 'micro'
          ? 1.5
          : effTier === 'regional'
            ? 1.2
            : effTier === 'continental'
              ? 1.05
              : 0.9;
      const minCityPopM =
        effTier === 'micro'
          ? 0
          : effTier === 'regional'
            ? 3.5
            : effTier === 'continental'
              ? 9.0
              : 18.0;

      const allowCities = opts.showCityBars && (opts.showCityLabels ?? opts.showGeoLabels);
      const allowPeaks = opts.showPeakLabels ?? opts.showGeoLabels;

      const candidates: Array<{ a: LabelAnchor; sx: number; sy: number; dist: number }> = [];
      for (const a of labelAnchors) {
        if (a.kind === 'river') {
          if (!opts.showGeoLabels || !opts.showRivers || effTier === 'continental' || effTier === 'orbital') {
            a.el.style.display = 'none';
            continue;
          }
        }
        if (a.kind === 'city') {
          const starterOnly = opts.starterCitiesOnly ?? true;
          if (
            !allowCities ||
            (starterOnly
              ? !STARTER_CITY_IDS.has(a.info.id)
              : !a.alwaysShowLabel && (a.popM ?? 0) < minCityPopM)
          ) {
            a.el.style.display = 'none';
            continue;
          }
        }
        if (a.kind === 'peak') {
          if (!allowPeaks || effTier === 'orbital' || (effTier === 'continental' && (a.elevM ?? 0) < 5500)) {
            a.el.style.display = 'none';
            continue;
          }
        }
        if (a.kind === 'wildlife') {
          if (!opts.showGeoLabels || effTier === 'continental' || effTier === 'orbital') {
            a.el.style.display = 'none';
            continue;
          }
        }
        _tmpWorld.copy(a.localPos).applyMatrix4(diskWorldMatrix);
        const dist = _tmpWorld.distanceTo(referenceWorldPos);
        if (dist > a.maxDist * distScale) {
          a.el.style.display = 'none';
          continue;
        }
        _tmpProj.copy(_tmpWorld).project(camera);
        if (_tmpProj.z < -1 || _tmpProj.z > 1) {
          a.el.style.display = 'none';
          continue;
        }
        const sx = (_tmpProj.x * 0.5 + 0.5) * viewportW;
        const sy = (-_tmpProj.y * 0.5 + 0.5) * viewportH;
        if (sx < 36 || sx > viewportW - 36 || sy < 84 || sy > viewportH - 64) {
          a.el.style.display = 'none';
          continue;
        }
        candidates.push({ a, sx, sy, dist });
      }

      candidates.sort((c1, c2) => {
        const s1 = c1.a.priority - c1.dist * 0.08;
        const s2 = c2.a.priority - c2.dist * 0.08;
        return s2 - s1;
      });

      const isMobile = viewportW < 640;
      const maxVisible = overviewMode
        ? isMobile
          ? 18
          : 30
        : effTier === 'micro'
          ? isMobile
            ? 20
            : 36
          : effTier === 'regional'
            ? isMobile
              ? 14
              : 24
            : effTier === 'continental'
              ? isMobile
                ? 9
                : 15
              : isMobile
                ? 5
                : 8;
      let shown = 0;

      for (const c of candidates) {
        if (shown >= maxVisible) {
          c.a.el.style.display = 'none';
          continue;
        }
        const halfW = c.a.kind === 'river' ? 66 : 52;
        const halfH = 12;
        const rect = {
          x1: c.sx - halfW,
          y1: c.sy - halfH * 2,
          x2: c.sx + halfW,
          y2: c.sy + 4,
        };
        let collides = false;
        for (const r of _placedRects) {
          if (rect.x1 < r.x2 && rect.x2 > r.x1 && rect.y1 < r.y2 && rect.y2 > r.y1) {
            collides = true;
            break;
          }
        }
        if (collides) {
          c.a.el.style.display = 'none';
          continue;
        }
        _placedRects.push(rect);
        hydrateLabelFlags(c.a.el);
        c.a.el.style.display = 'block';
        c.a.el.style.left = `${c.sx.toFixed(1)}px`;
        c.a.el.style.top = `${c.sy.toFixed(1)}px`;
        c.a.el.style.pointerEvents = 'auto';
        c.a.el.style.cursor = 'pointer';
        shown += 1;
      }
    },
    hideAllLabels() {
      for (const a of labelAnchors) a.el.style.display = 'none';
    },
    dispose() {
      overlayEl.remove();
      riversBuilt.curveTex.dispose();
      disposeCountryFlagCache(flagCache);
      mastMat.dispose();
      cityFlagMatCache.clear();
      group.traverse((obj) => {
        if (
          obj instanceof THREE.Mesh ||
          obj instanceof THREE.LineSegments ||
          obj instanceof THREE.Points
        ) {
          obj.geometry?.dispose();
          const m = obj.material;
          if (Array.isArray(m)) m.forEach((mat) => mat.dispose());
          else m?.dispose();
        }
      });
    },
  };
}
