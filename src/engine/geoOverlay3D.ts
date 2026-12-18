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
import { gpos } from './astronomy';

export interface GeoOverlayOptions {
  showBorders: boolean;
  showRivers: boolean;
  showCityBars: boolean;
  showGeoLabels: boolean;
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
  info: GeoInfoCardData;
}

export interface GeoOverlay3D {
  group: THREE.Group;
  setVisible: (visible: boolean) => void;
  setOptions: (opts: Partial<GeoOverlayOptions>) => void;
  setDetailTier: (tier: GeoDetailTier) => void;
  getOptions: () => GeoOverlayOptions;
  refreshTerrainHeights: (sampleGroundM: (lon: number, lat: number) => number, uHS: number) => void;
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

function cityTierColor(popM: number): { hex: number; css: string } {
  if (popM >= 20) return { hex: 0xf472b6, css: '#f9a8d4' }; // Megacity >20M
  if (popM >= 10) return { hex: 0xfbbf24, css: '#fde68a' }; // Major metro 10-20M
  if (popM >= 4) return { hex: 0x38bdf8, css: '#7dd3fc' };  // Large city 4-10M
  return { hex: 0x34d399, css: '#6ee7b7' };                 // Smaller capital <4M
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
      // Skip huge antimeridian jumps across the disk seam
      if (Math.abs(lon2 - lon1) > 90) continue;
      // Skip extreme south pole rim line artefacts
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

function buildWorldRiverLines(): THREE.Group {
  const riverGroup = new THREE.Group();
  riverGroup.name = 'WorldRivers3D';

  const verts: number[] = [];
  const yLift = 2.55;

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
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
  });
  const core = new THREE.LineSegments(geo, mat);
  core.renderOrder = 6;
  riverGroup.add(core);

  // Subtle ribbon tube thickness along major rivers for awesome aerial visibility
  const tubeMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
  });
  for (const river of WORLD_RIVERS) {
    const pts = river.points.map(([lon, lat]) => gpos(lon, lat, yLift));
    if (pts.length < 2) continue;
    const curve = new THREE.CatmullRomCurve3(pts);
    const radius = river.lengthKm >= 5000 ? 1.5 : river.lengthKm >= 3000 ? 1.15 : 0.85;
    const tubeGeo = new THREE.TubeGeometry(curve, Math.max(8, pts.length * 3), radius, 5, false);
    const mesh = new THREE.Mesh(tubeGeo, tubeMat);
    mesh.renderOrder = 5;
    riverGroup.add(mesh);
  }

  return riverGroup;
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
  };
  let detailTier: GeoDetailTier = 'micro';

  // Dedicated DOM overlay container for projected flying geography labels
  const overlayEl = document.createElement('div');
  overlayEl.className = 'fixed inset-0 pointer-events-none overflow-hidden';
  overlayEl.style.zIndex = '25';
  overlayEl.style.display = 'none';
  labelContainer.appendChild(overlayEl);

  const labelAnchors: LabelAnchor[] = [];
  const cityBarRefs: Array<{
    mesh: THREE.Group;
    lon: number;
    lat: number;
    barH: number;
    anchor: LabelAnchor;
  }> = [];
  const peakRefs: Array<{
    mesh: THREE.Mesh;
    lon: number;
    lat: number;
    spireH: number;
    anchor: LabelAnchor;
  }> = [];

  // 1) Real Natural Earth Country Borders (all 177 countries!)
  const bordersLine = buildCountryBorderSegments();
  group.add(bordersLine);

  // 2) Major World Rivers (luminous cyan ribbons)
  const riversGroup = buildWorldRiverLines();
  group.add(riversGroup);

  // 3) 3D City Population Bars + Crown Rings + Labels
  const cityBarsGroup = new THREE.Group();
  cityBarsGroup.name = 'CityPopulationBars3D';
  const baseRingGeo = new THREE.RingGeometry(1.8, 2.8, 18);
  baseRingGeo.rotateX(-Math.PI / 2);
  const capGeo = new THREE.SphereGeometry(1.35, 8, 8);

  for (const city of WORLD_CITY_POPULATIONS) {
    const pos = gpos(city.lon, city.lat, 1.5);
    const x = pos.x;
    const z = pos.z;
    const tier = cityTierColor(city.popM);
    const barH = 5.5 + Math.min(48, Math.pow(city.popM, 0.88) * 1.95);

    const holder = new THREE.Group();
    holder.position.set(x, 1.5, z);

    const colMat = new THREE.MeshStandardMaterial({
      color: tier.hex,
      emissive: tier.hex,
      emissiveIntensity: 0.65,
      roughness: 0.25,
      metalness: 0.3,
      transparent: true,
      opacity: 0.88,
    });
    const colGeo = new THREE.CylinderGeometry(0.95, 1.45, barH, 8);
    const col = new THREE.Mesh(colGeo, colMat);
    col.position.y = barH * 0.5;
    holder.add(col);

    const capMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.y = barH + 0.6;
    holder.add(cap);

    const baseRingMat = new THREE.MeshBasicMaterial({
      color: tier.hex,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const baseRing = new THREE.Mesh(baseRingGeo, baseRingMat);
    baseRing.position.y = 0.6;
    holder.add(baseRing);

    cityBarsGroup.add(holder);

    const el = document.createElement('div');
    el.className = 'geo-fly-label';
    el.style.cssText =
      'position:fixed;left:0;top:0;transform:translate(-50%,-100%);white-space:nowrap;' +
      'font-family:"Plus Jakarta Sans",sans-serif;font-size:11px;font-weight:700;' +
      'line-height:1.15;padding:2px 6px;border-radius:6px;display:none;pointer-events:none;' +
      `background:rgba(5,10,22,0.86);border:1px solid ${tier.css};color:#f8fafc;` +
      'box-shadow:0 2px 10px rgba(0,0,0,0.65);user-select:none;';
    el.innerHTML =
      `<span style="margin-right:3px">${city.flag}</span>${city.name} <span style="color:${tier.css};font-family:'JetBrains Mono',monospace;font-size:10px;">${formatPopM(city.popM)}</span>`;
    const info: GeoInfoCardData = {
      id: city.id,
      kind: 'city',
      title: city.name,
      subtitle: `${city.country} · ${city.continent}`,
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
    };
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
      localPos: new THREE.Vector3(x, barH + 3.2, z),
      kind: 'city',
      priority: 100 + city.popM,
      maxDist: city.popM >= 18 ? 680 : city.popM >= 8 ? 500 : 380,
      popM: city.popM,
      info,
    };
    labelAnchors.push(anchor);
    cityBarRefs.push({ mesh: holder, lon: city.lon, lat: city.lat, barH, anchor });
  }
  group.add(cityBarsGroup);

  // 4) Major Mountain Peak Spires + Elevation Labels (sourced from existing PEAKS data)
  const peaksGroup = new THREE.Group();
  peaksGroup.name = 'MountainPeakBeacons3D';
  const spireMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xbe185d,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  for (const [name, lon, lat, elevM] of PEAKS) {
    const pos = gpos(lon, lat, 1.5);
    const x = pos.x;
    const z = pos.z;
    const spireH = 8 + Math.min(28, (elevM / 9000) * 24);
    const spireGeo = new THREE.ConeGeometry(2.4, spireH, 4);
    const spire = new THREE.Mesh(spireGeo, spireMat);
    spire.position.set(x, spireH * 0.5 + 1.5, z);
    peaksGroup.add(spire);

    const el = document.createElement('div');
    el.style.cssText =
      'position:fixed;left:0;top:0;transform:translate(-50%,-100%);white-space:nowrap;' +
      'font-family:"Plus Jakarta Sans",sans-serif;font-size:10.5px;font-weight:700;' +
      'line-height:1.15;padding:1.5px 5px;border-radius:5px;display:none;pointer-events:none;' +
      'background:rgba(28,8,20,0.82);border:1px solid rgba(244,114,182,0.75);color:#fce7f3;' +
      'box-shadow:0 2px 8px rgba(0,0,0,0.6);';
    const peakMeta = PEAK_GEO_INFO[name];
    const info: GeoInfoCardData = {
      id: `peak-${name}`,
      kind: 'peak',
      title: name,
      subtitle: peakMeta ? peakMeta.country : 'Mountain Peak',
      flag: peakMeta?.flag ?? '⛰️',
      metricLabel: 'Summit',
      metricValue: `${elevM.toLocaleString()} m`,
      lat,
      lon,
      famousSite: peakMeta?.famousSite ?? `${name} towering mountain peak (${elevM.toLocaleString()} m)`,
      animals: peakMeta?.animals ?? 'Mountain goats, eagles & hardy alpine wildlife',
      funFact: peakMeta?.funFact ?? `${name} rises ${elevM.toLocaleString()} meters above sea level!`,
    };
    el.innerHTML =
      `▲ ${name} <span style="color:#fbcfe8;font-family:'JetBrains Mono',monospace;font-size:9.5px;">${elevM.toLocaleString()}m</span>`;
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
      localPos: new THREE.Vector3(x, spireH + 4.5, z),
      kind: 'peak',
      priority: 90 + elevM / 1000,
      maxDist: elevM >= 7000 ? 600 : 390,
      elevM,
      info,
    };
    labelAnchors.push(anchor);
    peakRefs.push({ mesh: spire, lon, lat, spireH, anchor });
  }
  group.add(peaksGroup);

  // 5) River Name Labels positioned at each river's scenic midpoint
  for (const river of WORLD_RIVERS) {
    const midIdx = Math.floor(river.points.length / 2);
    const [lon, lat] = river.points[midIdx];
    const pos = gpos(lon, lat, 6.2);
    const x = pos.x;
    const z = pos.z;

    const el = document.createElement('div');
    el.style.cssText =
      'position:fixed;left:0;top:0;transform:translate(-50%,-50%);white-space:nowrap;' +
      'font-family:"Plus Jakarta Sans",sans-serif;font-size:10px;font-weight:700;font-style:italic;' +
      'line-height:1.1;padding:1px 5px;border-radius:4px;display:none;pointer-events:none;' +
      'background:rgba(4,24,42,0.78);border:1px solid rgba(34,211,238,0.6);color:#a5f3fc;' +
      'text-shadow:0 1px 4px rgba(0,0,0,0.9);';
    el.textContent = `≈ ${river.name} (${river.lengthKm.toLocaleString()} km)`;
    const info: GeoInfoCardData = {
      id: `river-${river.id}`,
      kind: 'river',
      title: river.name,
      subtitle: `${river.continent} · Major River`,
      flag: river.flag,
      metricLabel: 'Length',
      metricValue: `${river.lengthKm.toLocaleString()} km`,
      lat,
      lon,
      famousSite: river.famousSite,
      animals: river.animals,
      funFact: river.funFact,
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
      localPos: new THREE.Vector3(x, 6.2, z),
      kind: 'river',
      priority: 75 + river.lengthKm / 200,
      maxDist: river.lengthKm >= 4500 ? 520 : 350,
      info,
    });
  }

  // 6) Antarctica Emperor Penguin Wildlife Spot
  {
    const wp = gpos(ANTARCTICA_WILDLIFE_SPOT.lon, ANTARCTICA_WILDLIFE_SPOT.lat, 8.0);
    const el = document.createElement('div');
    el.style.cssText =
      'position:fixed;left:0;top:0;transform:translate(-50%,-100%);white-space:nowrap;' +
      'font-family:"Plus Jakarta Sans",sans-serif;font-size:11px;font-weight:700;' +
      'line-height:1.15;padding:2px 7px;border-radius:6px;display:none;pointer-events:none;' +
      'background:rgba(6,24,46,0.88);border:1px solid #7dd3fc;color:#e0f2fe;' +
      'box-shadow:0 2px 10px rgba(0,0,0,0.65);user-select:none;';
    el.textContent = '🐧 Antarctica Penguins';
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      onSelectInfo?.(ANTARCTICA_WILDLIFE_SPOT);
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
      info: ANTARCTICA_WILDLIFE_SPOT,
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
      tier === 'micro' ? 0.96 : tier === 'regional' ? 0.68 : tier === 'continental' ? 0.25 : 0.0;
    const cityOpacity =
      tier === 'micro' ? 0.92 : tier === 'regional' ? 0.78 : tier === 'continental' ? 0.55 : 0.35;

    borderMat.opacity = borderOpacity;
    riversGroup.visible = opts.showRivers && riverOpacity > 0.05;
    riversGroup.traverse((obj) => {
      if (obj instanceof THREE.LineSegments || obj instanceof THREE.Mesh) {
        const m = obj.material as THREE.Material & { opacity?: number };
        if (typeof m.opacity === 'number') {
          m.opacity = obj instanceof THREE.LineSegments ? riverOpacity : riverOpacity * 0.85;
        }
      }
    });
    cityBarsGroup.visible = opts.showCityBars;
    cityBarsGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const m = obj.material as THREE.Material & { opacity?: number };
        if (typeof m.opacity === 'number') m.opacity = cityOpacity;
      }
    });
    peaksGroup.visible = opts.showGeoLabels && tier !== 'orbital';
  };

  const syncLayerVis = () => {
    bordersLine.visible = opts.showBorders;
    applyDetailVisuals(detailTier);
    overlayEl.style.display = group.visible && opts.showGeoLabels ? 'block' : 'none';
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
      syncLayerVis();
    },
    setDetailTier(tier) {
      if (tier === detailTier) return;
      detailTier = tier;
      syncLayerVis();
    },
    getOptions: () => ({ ...opts }),
    refreshTerrainHeights(sampleGroundM, uHS) {
      for (const c of cityBarRefs) {
        const gY = Math.max(0, sampleGroundM(c.lon, c.lat) * uHS) + 1.0;
        c.mesh.position.y = gY;
        c.anchor.localPos.y = gY + c.barH + 2.8;
      }
      for (const p of peakRefs) {
        const gY = Math.max(0, sampleGroundM(p.lon, p.lat) * uHS) + 1.0;
        p.mesh.position.y = gY + p.spireH * 0.5;
        p.anchor.localPos.y = gY + p.spireH + 3.5;
      }
    },
    updateLabels(camera, diskWorldMatrix, referenceWorldPos, viewportW, viewportH, overviewMode = false) {
      if (!group.visible || !opts.showGeoLabels) {
        return;
      }
      _placedRects.length = 0;

      // When paused (overviewMode), always allow full clickable discovery of cities, rivers, peaks & wildlife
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

      // Sort highest-priority labels first so Tokyo/Everest/Nile win collisions
      const candidates: Array<{ a: LabelAnchor; sx: number; sy: number; dist: number }> = [];
      for (const a of labelAnchors) {
        if (a.kind === 'river') {
          if (!opts.showRivers || effTier === 'continental' || effTier === 'orbital') {
            a.el.style.display = 'none';
            continue;
          }
        }
        if (a.kind === 'city') {
          if (!opts.showCityBars || (a.popM ?? 0) < minCityPopM) {
            a.el.style.display = 'none';
            continue;
          }
        }
        if (a.kind === 'peak') {
          if (effTier === 'orbital' || (effTier === 'continental' && (a.elevM ?? 0) < 5500)) {
            a.el.style.display = 'none';
            continue;
          }
        }
        if (a.kind === 'wildlife') {
          if (effTier === 'continental' || effTier === 'orbital') {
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
        // Keep away from screen edges and top HUD strip
        if (sx < 36 || sx > viewportW - 36 || sy < 70 || sy > viewportH - 64) {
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
        c.a.el.style.display = 'block';
        c.a.el.style.left = `${c.sx.toFixed(1)}px`;
        c.a.el.style.top = `${c.sy.toFixed(1)}px`;
        c.a.el.style.pointerEvents = overviewMode ? 'auto' : 'none';
        c.a.el.style.cursor = overviewMode ? 'pointer' : 'default';
        shown += 1;
      }
    },
    hideAllLabels() {
      for (const a of labelAnchors) a.el.style.display = 'none';
    },
    dispose() {
      overlayEl.remove();
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry?.dispose();
          const m = obj.material;
          if (Array.isArray(m)) m.forEach((mat) => mat.dispose());
          else m?.dispose();
        }
      });
    },
  };
}
