import * as THREE from 'three';
import {
  LocalFeaturePoint,
  LocalLandmarkKind,
} from '../types/earth';
import { RAD_DEG } from './astronomy';
import { LOCAL_GRID_SIZE, LOCAL_RADIUS_KM, LoadedLocalTerrainPack } from './localTerrainLoader';

export const LOCAL_STAGE_SPAN = 180; // 18 km across -> 1 Three.js unit = 100 meters
export const LOCAL_M_PER_UNIT = (LOCAL_RADIUS_KM * 2 * 1000) / LOCAL_STAGE_SPAN; // 100 m/unit

export interface ProjectedLocalFeature {
  feature: LocalFeaturePoint;
  worldPos: THREE.Vector3;
}

export class LocalGroundStage {
  public readonly group = new THREE.Group();
  private sunLight: THREE.DirectionalLight;
  private fillLight: THREE.AmbientLight;
  private hemiLight: THREE.HemisphereLight;
  private terrainMesh: THREE.Mesh | null = null;
  private terrainTex: THREE.DataTexture | null = null;
  private wireMesh: THREE.Mesh | null = null;
  private skirtMesh: THREE.Mesh | null = null;
  private rimLines: THREE.LineLoop | null = null;
  private seaMesh: THREE.Mesh | null = null;
  private riverGroup = new THREE.Group();
  private markerGroup = new THREE.Group();
  private pack: LoadedLocalTerrainPack | null = null;
  private reliefScale = 1.35;
  private wireframeVisible = false;
  private riversVisible = true;
  private projectedFeatures: ProjectedLocalFeature[] = [];

  constructor() {
    this.group.visible = false;

    this.fillLight = new THREE.AmbientLight(0xdbeafe, 0.28);
    this.hemiLight = new THREE.HemisphereLight(0xdbf0ff, 0x26352c, 0.85);
    this.sunLight = new THREE.DirectionalLight(0xfff4dd, 1.55);
    this.sunLight.position.set(120, 140, 80);

    this.group.add(
      this.fillLight,
      this.hemiLight,
      this.sunLight,
      this.riverGroup,
      this.markerGroup
    );
  }

  public getPack(): LoadedLocalTerrainPack | null {
    return this.pack;
  }

  public getProjectedFeatures(): ProjectedLocalFeature[] {
    return this.projectedFeatures;
  }

  public setSunDirection(azDeg: number, altDeg: number, twilightMode = false) {
    const az = azDeg * RAD_DEG;
    const alt = Math.max(12, altDeg) * RAD_DEG;
    const ca = Math.cos(alt);
    // North = -Z, East = +X
    const dirX = Math.sin(az) * ca;
    const dirY = Math.sin(alt);
    const dirZ = -Math.cos(az) * ca;
    this.sunLight.position.set(dirX * 240, dirY * 240, dirZ * 240);

    const lowSunBand =
      THREE.MathUtils.smoothstep(altDeg, -11, 0) *
      (1 - THREE.MathUtils.smoothstep(altDeg, 3, 18));
    if (lowSunBand > 0.05) {
      this.sunLight.color.setRGB(
        1.0,
        THREE.MathUtils.lerp(0.95, 0.62, lowSunBand),
        THREE.MathUtils.lerp(0.88, 0.34, lowSunBand)
      );
    } else if (altDeg < -6) {
      // Bright silver-blue moonlight so terrain stays sharply legible even on Earth's night side
      this.sunLight.color.setRGB(0.72, 0.84, 1.0);
    } else {
      this.sunLight.color.setRGB(1.0, 0.97, 0.90);
    }

    const dayCurve = twilightMode
      ? THREE.MathUtils.smoothstep(altDeg, -14, 16)
      : THREE.MathUtils.smoothstep(altDeg, -16, 22);
    const hemiNight = twilightMode ? 0.34 : 0.52;
    const sunNight = twilightMode ? 0.30 : 0.48;

    this.sunLight.intensity = sunNight + (twilightMode ? 1.15 : 1.25) * dayCurve;
    this.hemiLight.intensity = hemiNight + (twilightMode ? 0.50 : 0.52) * dayCurve;
    this.fillLight.intensity = twilightMode ? 0.22 + 0.14 * dayCurve : 0.28 + 0.14 * dayCurve;

    const twiPeak =
      THREE.MathUtils.smoothstep(altDeg, -15, -4) *
      (1 - THREE.MathUtils.smoothstep(altDeg, 0, 14));
    const nightT = 1 - THREE.MathUtils.smoothstep(altDeg, -18, -2);
    const skyR = THREE.MathUtils.lerp(0.84, 0.34, twiPeak) * (1 - nightT * 0.48);
    const skyG = THREE.MathUtils.lerp(0.93, 0.44, twiPeak) * (1 - nightT * 0.42);
    const skyB = THREE.MathUtils.lerp(1.00, 0.74, twiPeak) * (1 - nightT * 0.22);
    this.hemiLight.color.setRGB(
      THREE.MathUtils.clamp(skyR, 0.22, 1),
      THREE.MathUtils.clamp(skyG, 0.28, 1),
      THREE.MathUtils.clamp(skyB, 0.45, 1)
    );
    this.hemiLight.groundColor.setRGB(
      THREE.MathUtils.lerp(0.18, 0.09, nightT),
      THREE.MathUtils.lerp(0.24, 0.13, nightT),
      THREE.MathUtils.lerp(0.20, 0.18, nightT)
    );
  }

  public latLonToLocalXZ(lat: number, lon: number): [number, number] {
    if (!this.pack) return [0, 0];
    const kmPerDegLat = 111.32;
    const kmPerDegLon = Math.max(12, 111.32 * Math.cos(this.pack.centerLat * RAD_DEG));
    const dLatKm = (lat - this.pack.centerLat) * kmPerDegLat;
    const dLonKm = (lon - this.pack.centerLon) * kmPerDegLon;
    const x = (dLonKm / LOCAL_RADIUS_KM) * (LOCAL_STAGE_SPAN * 0.5);
    const z = -(dLatKm / LOCAL_RADIUS_KM) * (LOCAL_STAGE_SPAN * 0.5);
    return [x, z];
  }

  public localXZToLatLon(x: number, z: number): { lat: number; lon: number } {
    if (!this.pack) return { lat: 0, lon: 0 };
    const kmPerDegLat = 111.32;
    const kmPerDegLon = Math.max(12, 111.32 * Math.cos(this.pack.centerLat * RAD_DEG));
    const dLonKm = (x / (LOCAL_STAGE_SPAN * 0.5)) * LOCAL_RADIUS_KM;
    const dLatKm = (-z / (LOCAL_STAGE_SPAN * 0.5)) * LOCAL_RADIUS_KM;
    return {
      lat: this.pack.centerLat + dLatKm / kmPerDegLat,
      lon: this.pack.centerLon + dLonKm / kmPerDegLon,
    };
  }

  public sampleGroundMetersAtXZ(x: number, z: number): number {
    if (!this.pack) return 0;
    const n = this.pack.gridSize;
    const u = THREE.MathUtils.clamp(x / LOCAL_STAGE_SPAN + 0.5, 0, 1);
    const v = THREE.MathUtils.clamp(z / LOCAL_STAGE_SPAN + 0.5, 0, 1);
    const fx = u * (n - 1);
    const fy = v * (n - 1);
    const x0 = Math.min(n - 2, Math.floor(fx));
    const y0 = Math.min(n - 2, Math.floor(fy));
    const tx = fx - x0;
    const ty = fy - y0;
    const h00 = this.pack.elev[y0 * n + x0];
    const h10 = this.pack.elev[y0 * n + x0 + 1];
    const h01 = this.pack.elev[(y0 + 1) * n + x0];
    const h11 = this.pack.elev[(y0 + 1) * n + x0 + 1];
    return (h00 * (1 - tx) + h10 * tx) * (1 - ty) + (h01 * (1 - tx) + h11 * tx) * ty;
  }

  public sampleWorldYAtXZ(x: number, z: number): number {
    if (!this.pack) return 0;
    const meters = this.sampleGroundMetersAtXZ(x, z);
    return ((meters - this.pack.minAltM) / LOCAL_M_PER_UNIT) * this.reliefScale;
  }

  public sampleClearanceWorldYAtXZ(x: number, z: number, radius = 0.85): number {
    let maxY = this.sampleWorldYAtXZ(x, z);
    maxY = Math.max(
      maxY,
      this.sampleWorldYAtXZ(x + radius, z),
      this.sampleWorldYAtXZ(x - radius, z),
      this.sampleWorldYAtXZ(x, z + radius),
      this.sampleWorldYAtXZ(x, z - radius)
    );
    return maxY;
  }

  public setReliefScale(scale: number) {
    this.reliefScale = THREE.MathUtils.clamp(scale, 0.8, 3.2);
    if (this.pack) {
      this.rebuildGeometryHeights();
    }
  }

  public setWireframeVisible(vis: boolean) {
    this.wireframeVisible = vis;
    if (this.wireMesh) this.wireMesh.visible = vis;
  }

  public setRiversVisible(vis: boolean) {
    this.riversVisible = vis;
    this.riverGroup.visible = vis;
  }

  private buildTopographicTexture(pack: LoadedLocalTerrainPack): THREE.DataTexture {
    const texSize = pack.gridSize >= 280 ? 960 : 512;
    const rgba = new Uint8Array(texSize * texSize * 4);
    const n = pack.gridSize;
    const altSpan = Math.max(25, pack.maxAltM - pack.minAltM);
    const snowLineM = Math.max(pack.minAltM + altSpan * 0.76, 1850);
    const cellMeters = (LOCAL_RADIUS_KM * 2 * 1000) / Math.max(1, texSize - 1);
    const cStepMinor = altSpan > 1400 ? 100 : altSpan > 450 ? 50 : altSpan > 120 ? 25 : 10;
    const cStepMajor = cStepMinor * 5;

    const sampleField = (arr: Float32Array, u: number, v: number): number => {
      const fx = u * (n - 1);
      const fy = v * (n - 1);
      const x0 = Math.min(n - 2, Math.max(0, Math.floor(fx)));
      const y0 = Math.min(n - 2, Math.max(0, Math.floor(fy)));
      const tx = fx - x0;
      const ty = fy - y0;
      const a00 = arr[y0 * n + x0];
      const a10 = arr[y0 * n + x0 + 1];
      const a01 = arr[(y0 + 1) * n + x0];
      const a11 = arr[(y0 + 1) * n + x0 + 1];
      return (a00 * (1 - tx) + a10 * tx) * (1 - ty) + (a01 * (1 - tx) + a11 * tx) * ty;
    };

    const duTex = 1 / (texSize - 1);

    for (let py = 0; py < texSize; py++) {
      // DataTexture flipY=false: py=0 is South (+Z, uv.y=0), py=texSize-1 is North (-Z, uv.y=1)
      const elevV = 1 - py / (texSize - 1);
      const vDn = Math.min(1, elevV + duTex);
      const vUp = Math.max(0, elevV - duTex);

      for (let px = 0; px < texSize; px++) {
        const elevU = px / (texSize - 1);
        const uLt = Math.max(0, elevU - duTex);
        const uRt = Math.min(1, elevU + duTex);

        const h = sampleField(pack.elev, elevU, elevV);
        const hL = sampleField(pack.elev, uLt, elevV);
        const hR = sampleField(pack.elev, uRt, elevV);
        const hN = sampleField(pack.elev, elevU, vUp);
        const hS = sampleField(pack.elev, elevU, vDn);
        const flow = sampleField(pack.valleyFlow, elevU, elevV);

        const gx = (hR - hL) / (2 * cellMeters);
        const gz = (hS - hN) / (2 * cellMeters);
        const slopeMag = Math.hypot(gx, gz);
        const slopeDeg = Math.atan(slopeMag) * (180 / Math.PI);

        // Directional terrain micro-hillshade baked into texture so cliffs & ridges pop crisply
        const shadeDot = (-gx * 0.65 - gz * 0.55 + 0.55) / Math.hypot(gx, gz, 1);
        const hillshade = THREE.MathUtils.clamp(0.76 + shadeDot * 0.44, 0.58, 1.18);

        const relT = THREE.MathUtils.clamp((h - pack.minAltM) / altSpan, 0, 1);

        let r = THREE.MathUtils.lerp(0.20, 0.40, THREE.MathUtils.smoothstep(relT, 0.0, 0.35));
        let g = THREE.MathUtils.lerp(0.49, 0.58, THREE.MathUtils.smoothstep(relT, 0.0, 0.35));
        let b = THREE.MathUtils.lerp(0.25, 0.27, THREE.MathUtils.smoothstep(relT, 0.0, 0.35));

        const forestT = THREE.MathUtils.smoothstep(relT, 0.25, 0.62);
        r = THREE.MathUtils.lerp(r, 0.29, forestT);
        g = THREE.MathUtils.lerp(g, 0.42, forestT);
        b = THREE.MathUtils.lerp(b, 0.26, forestT);

        // Alpine granite / rocky slopes
        const rockT = Math.max(
          THREE.MathUtils.smoothstep(slopeDeg, 16, 36),
          THREE.MathUtils.smoothstep(relT, 0.56, 0.84) * 0.82
        );
        r = THREE.MathUtils.lerp(r, 0.55, rockT);
        g = THREE.MathUtils.lerp(g, 0.53, rockT);
        b = THREE.MathUtils.lerp(b, 0.56, rockT);

        // Snowfields & ridges
        if (h > snowLineM && slopeDeg < 44) {
          const snowT = THREE.MathUtils.smoothstep(
            h,
            snowLineM,
            snowLineM + Math.max(120, altSpan * 0.2)
          );
          r = THREE.MathUtils.lerp(r, 0.95, snowT);
          g = THREE.MathUtils.lerp(g, 0.97, snowT);
          b = THREE.MathUtils.lerp(b, 1.0, snowT);
        }

        // Subtle coastal sand / littoral shoal & open water depth shading
        if (h <= 0.4) {
          const depthT = THREE.MathUtils.clamp(-h / 45, 0, 1);
          r = THREE.MathUtils.lerp(0.14, 0.05, depthT);
          g = THREE.MathUtils.lerp(0.46, 0.20, depthT);
          b = THREE.MathUtils.lerp(0.76, 0.48, depthT);
        } else if (h < 3.5 && slopeDeg < 8) {
          const beachT = 1 - THREE.MathUtils.smoothstep(h, 0.4, 3.5);
          r = THREE.MathUtils.lerp(r, 0.72, beachT * 0.55);
          g = THREE.MathUtils.lerp(g, 0.68, beachT * 0.55);
          b = THREE.MathUtils.lerp(b, 0.52, beachT * 0.55);
        } else if (flow > 0.54 && slopeDeg < 15) {
          const riverT = THREE.MathUtils.smoothstep(flow, 0.54, 0.88) * 0.72;
          r = THREE.MathUtils.lerp(r, 0.16, riverT);
          g = THREE.MathUtils.lerp(g, 0.62, riverT);
          b = THREE.MathUtils.lerp(b, 0.90, riverT);
        }

        // Crisp topographic contour lines (minor & index contours)
        if (h > 0.8) {
          const phaseMin = Math.abs((((h / cStepMinor) % 1) + 1) % 1 - 0.5);
          const phaseMaj = Math.abs((((h / cStepMajor) % 1) + 1) % 1 - 0.5);
          if (phaseMaj > 0.465) {
            r *= 0.66;
            g *= 0.72;
            b *= 0.76;
          } else if (phaseMin > 0.465) {
            r *= 0.84;
            g *= 0.88;
            b *= 0.90;
          }
        }

        // Faint 1 km metric survey grid overlay (18x18 km) for spatial scale
        const kmU = Math.abs(((elevU * 18) % 1) - 0.5);
        const kmV = Math.abs(((elevV * 18) % 1) - 0.5);
        if (kmU > 0.492 || kmV > 0.492) {
          r = THREE.MathUtils.lerp(r, 0.85, 0.10);
          g = THREE.MathUtils.lerp(g, 0.95, 0.10);
          b = THREE.MathUtils.lerp(b, 1.0, 0.12);
        }

        const kIdx = (py * texSize + px) * 4;
        rgba[kIdx] = Math.min(255, Math.max(0, Math.round(r * hillshade * 255)));
        rgba[kIdx + 1] = Math.min(255, Math.max(0, Math.round(g * hillshade * 255)));
        rgba[kIdx + 2] = Math.min(255, Math.max(0, Math.round(b * hillshade * 255)));
        rgba[kIdx + 3] = 255;
      }
    }

    const tex = new THREE.DataTexture(rgba, texSize, texSize, THREE.RGBAFormat);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  }

  private buildReliefSkirt(pack: LoadedLocalTerrainPack) {
    if (this.skirtMesh) {
      this.group.remove(this.skirtMesh);
      this.skirtMesh.geometry.dispose();
      (this.skirtMesh.material as THREE.Material).dispose();
      this.skirtMesh = null;
    }
    if (this.rimLines) {
      this.group.remove(this.rimLines);
      this.rimLines.geometry.dispose();
      (this.rimLines.material as THREE.Material).dispose();
      this.rimLines = null;
    }

    const n = pack.gridSize;
    const half = LOCAL_STAGE_SPAN * 0.5;
    const baseY = -5.5;
    const pos: number[] = [];
    const idx: number[] = [];
    let vOff = 0;

    const addEdgeWall = (
      steps: number,
      getXZ: (s: number) => [number, number],
      getElevIdx: (s: number) => number
    ) => {
      const startV = vOff;
      for (let s = 0; s < steps; s++) {
        const [x, z] = getXZ(s);
        const h = pack.elev[getElevIdx(s)];
        const topY = ((h - pack.minAltM) / LOCAL_M_PER_UNIT) * this.reliefScale;
        pos.push(x, topY, z, x, baseY, z);
        vOff += 2;
      }
      for (let s = 0; s < steps - 1; s++) {
        const a = startV + s * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        idx.push(a, b, c, b, d, c);
      }
    };

    const stepPx = (s: number) => -half + (s / (n - 1)) * LOCAL_STAGE_SPAN;
    // North edge (row = 0)
    addEdgeWall(n, (s) => [stepPx(s), -half], (s) => s);
    // South edge (row = n - 1)
    addEdgeWall(n, (s) => [stepPx(s), half], (s) => (n - 1) * n + s);
    // West edge (col = 0)
    addEdgeWall(n, (s) => [-half, stepPx(s)], (s) => s * n);
    // East edge (col = n - 1)
    addEdgeWall(n, (s) => [half, stepPx(s)], (s) => s * n + (n - 1));

    const skirtGeo = new THREE.BufferGeometry();
    skirtGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    skirtGeo.setIndex(idx);
    skirtGeo.computeVertexNormals();
    const skirtMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.78,
      metalness: 0.18,
      side: THREE.DoubleSide,
    });
    this.skirtMesh = new THREE.Mesh(skirtGeo, skirtMat);
    this.group.add(this.skirtMesh);

    const rimPts = [
      new THREE.Vector3(-half, baseY, -half),
      new THREE.Vector3(half, baseY, -half),
      new THREE.Vector3(half, baseY, half),
      new THREE.Vector3(-half, baseY, half),
    ];
    const rimGeo = new THREE.BufferGeometry().setFromPoints(rimPts);
    const rimMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.62,
    });
    this.rimLines = new THREE.LineLoop(rimGeo, rimMat);
    this.group.add(this.rimLines);
  }

  public loadPack(
    pack: LoadedLocalTerrainPack,
    reliefScale: number,
    wireframe: boolean,
    showRivers: boolean
  ) {
    this.pack = pack;
    this.reliefScale = THREE.MathUtils.clamp(reliefScale, 0.8, 3.2);
    this.wireframeVisible = wireframe;
    this.riversVisible = showRivers;

    this.clearMeshes();

    const segs = pack.gridSize - 1;
    const geo = new THREE.PlaneGeometry(LOCAL_STAGE_SPAN, LOCAL_STAGE_SPAN, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const n = pack.gridSize;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const col = i % n;
      const row = (i / n) | 0;
      const h = pack.elev[row * n + col];
      pos.setY(i, ((h - pack.minAltM) / LOCAL_M_PER_UNIT) * this.reliefScale);
    }
    geo.computeVertexNormals();

    this.terrainTex = this.buildTopographicTexture(pack);

    const mat = new THREE.MeshStandardMaterial({
      map: this.terrainTex,
      roughness: 0.86,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });

    this.terrainMesh = new THREE.Mesh(geo, mat);
    this.group.add(this.terrainMesh);

    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.22,
    });
    this.wireMesh = new THREE.Mesh(geo, wireMat);
    this.wireMesh.position.y = 0.04;
    this.wireMesh.visible = this.wireframeVisible;
    this.group.add(this.wireMesh);

    // Translucent sea-level plane when the area touches ocean / below sea level
    if (pack.minAltM < 1.5 && pack.maxAltM > -20) {
      const seaY = ((0 - pack.minAltM) / LOCAL_M_PER_UNIT) * this.reliefScale + 0.015;
      const seaGeo = new THREE.PlaneGeometry(LOCAL_STAGE_SPAN, LOCAL_STAGE_SPAN, 1, 1);
      seaGeo.rotateX(-Math.PI / 2);
      const seaMat = new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.42,
        roughness: 0.22,
        metalness: 0.18,
      });
      this.seaMesh = new THREE.Mesh(seaGeo, seaMat);
      this.seaMesh.position.y = seaY;
      this.group.add(this.seaMesh);
    }

    this.buildReliefSkirt(pack);
    this.rebuildWaterwaysAndMarkers();
  }

  private rebuildGeometryHeights() {
    if (!this.pack || !this.terrainMesh) return;
    const geo = this.terrainMesh.geometry;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const n = this.pack.gridSize;
    for (let i = 0; i < pos.count; i++) {
      const h = this.pack.elev[i];
      pos.setY(i, ((h - this.pack.minAltM) / LOCAL_M_PER_UNIT) * this.reliefScale);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    if (this.wireMesh) this.wireMesh.position.y = 0.04;
    if (this.seaMesh) {
      this.seaMesh.position.y =
        ((0 - this.pack.minAltM) / LOCAL_M_PER_UNIT) * this.reliefScale + 0.015;
    }
    this.buildReliefSkirt(this.pack);
    if (n > 0) this.rebuildWaterwaysAndMarkers();
  }

  private rebuildWaterwaysAndMarkers() {
    this.clearWaterwaysAndMarkers();
    if (!this.pack) return;

    for (const ww of this.pack.waterways) {
      const pts: THREE.Vector3[] = [];
      for (const [lat, lon] of ww.points) {
        const [x, z] = this.latLonToLocalXZ(lat, lon);
        if (Math.abs(x) > LOCAL_STAGE_SPAN * 0.5 || Math.abs(z) > LOCAL_STAGE_SPAN * 0.5) continue;
        const y = this.sampleWorldYAtXZ(x, z) + 0.11;
        pts.push(new THREE.Vector3(x, y, z));
      }
      if (pts.length < 2) continue;

      if (ww.kind === 'river') {
        const ribbonVerts: number[] = [];
        const halfW = 0.36;
        for (let i = 0; i < pts.length; i++) {
          const prev = pts[Math.max(0, i - 1)];
          const next = pts[Math.min(pts.length - 1, i + 1)];
          const dx = next.x - prev.x;
          const dz = next.z - prev.z;
          const len = Math.hypot(dx, dz) || 1;
          const nx = (-dz / len) * halfW;
          const nz = (dx / len) * halfW;
          const p = pts[i];
          ribbonVerts.push(p.x - nx, p.y, p.z - nz, p.x + nx, p.y, p.z + nz);
        }
        const indices: number[] = [];
        for (let i = 0; i < pts.length - 1; i++) {
          const a = i * 2;
          const b = a + 1;
          const c = a + 2;
          const d = a + 3;
          indices.push(a, b, c, b, d, c);
        }
        const rGeo = new THREE.BufferGeometry();
        rGeo.setAttribute('position', new THREE.Float32BufferAttribute(ribbonVerts, 3));
        rGeo.setIndex(indices);
        const rMat = new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
        });
        const ribbon = new THREE.Mesh(rGeo, rMat);
        ribbon.frustumCulled = false;
        this.riverGroup.add(ribbon);
      } else {
        const lGeo = new THREE.BufferGeometry().setFromPoints(pts);
        const lMat = new THREE.LineBasicMaterial({
          color: ww.kind === 'lake' ? 0x22d3ee : 0x60a5fa,
          transparent: true,
          opacity: ww.kind === 'lake' ? 0.92 : 0.74,
        });
        const line = new THREE.Line(lGeo, lMat);
        line.frustumCulled = false;
        this.riverGroup.add(line);
      }
    }
    this.riverGroup.visible = this.riversVisible;

    const colorByKind: Record<LocalLandmarkKind, number> = {
      peak: 0xf59e0b,
      hill: 0x34d399,
      river: 0x38bdf8,
      lake: 0x22d3ee,
      town: 0xf8fafc,
      landmark: 0xf472b6,
    };

    const coneGeo = new THREE.ConeGeometry(0.34, 1.1, 6);
    const stemGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.5, 6);

    for (const f of this.pack.features) {
      const [x, z] = this.latLonToLocalXZ(f.lat, f.lon);
      if (Math.abs(x) > LOCAL_STAGE_SPAN * 0.49 || Math.abs(z) > LOCAL_STAGE_SPAN * 0.49) continue;
      const demY = this.sampleWorldYAtXZ(x, z);
      const y = demY + 0.16;

      const pinMat = new THREE.MeshBasicMaterial({ color: colorByKind[f.kind] });
      const stem = new THREE.Mesh(stemGeo, pinMat);
      stem.position.set(x, y + 0.72, z);
      const head = new THREE.Mesh(coneGeo, pinMat);
      head.position.set(x, y + 1.62, z);
      this.markerGroup.add(stem, head);

      this.projectedFeatures.push({
        feature: f,
        worldPos: new THREE.Vector3(x, y + 2.35, z),
      });
    }
    coneGeo.dispose();
    stemGeo.dispose();
  }

  private clearWaterwaysAndMarkers() {
    this.projectedFeatures = [];
    for (const obj of this.riverGroup.children) {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
        obj.geometry.dispose();
        (obj.material as THREE.Material).dispose();
      }
    }
    this.riverGroup.clear();

    const disposedMats = new Set<THREE.Material>();
    for (const obj of this.markerGroup.children) {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (!disposedMats.has(obj.material as THREE.Material)) {
          (obj.material as THREE.Material).dispose();
          disposedMats.add(obj.material as THREE.Material);
        }
      }
    }
    this.markerGroup.clear();
  }

  private clearMeshes() {
    this.clearWaterwaysAndMarkers();
    if (this.terrainMesh) {
      this.group.remove(this.terrainMesh);
      this.terrainMesh.geometry.dispose();
      (this.terrainMesh.material as THREE.Material).dispose();
      this.terrainMesh = null;
    }
    if (this.terrainTex) {
      this.terrainTex.dispose();
      this.terrainTex = null;
    }
    if (this.wireMesh) {
      this.group.remove(this.wireMesh);
      (this.wireMesh.material as THREE.Material).dispose();
      this.wireMesh = null;
    }
    if (this.seaMesh) {
      this.group.remove(this.seaMesh);
      this.seaMesh.geometry.dispose();
      (this.seaMesh.material as THREE.Material).dispose();
      this.seaMesh = null;
    }
    if (this.skirtMesh) {
      this.group.remove(this.skirtMesh);
      this.skirtMesh.geometry.dispose();
      (this.skirtMesh.material as THREE.Material).dispose();
      this.skirtMesh = null;
    }
    if (this.rimLines) {
      this.group.remove(this.rimLines);
      this.rimLines.geometry.dispose();
      (this.rimLines.material as THREE.Material).dispose();
      this.rimLines = null;
    }
  }

  public dispose() {
    this.clearMeshes();
    this.pack = null;
  }
}
