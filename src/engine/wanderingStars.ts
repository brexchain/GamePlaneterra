import * as THREE from 'three';
import { KOBAYASHI_OUTER_RING_R } from '../data/kobayashiLands';
import {
  computeWanderingStars,
  RAD_DEG,
  WanderingStarId,
  WanderingStarTelemetry,
} from './astronomy';
import { CONSTELLATIONS } from './constellations';
import {
  DEFAULT_DOME_CONVEXITY,
  DEFAULT_DOME_HEIGHT,
  DEFAULT_FIRMAMENT_SHAPE,
  DEFAULT_FIRMAMENT_SHELL_THICKNESS,
  FirmamentShapeMode,
  projectDirToFirmamentSurface,
} from './domeRaytracer';

export interface WanderingStarEntry {
  id: WanderingStarId;
  holder: THREE.Group;
  core: THREE.Mesh;
  halo: THREE.Sprite;
  worldPos: THREE.Vector3;
  telemetry: WanderingStarTelemetry;
}

export interface WanderingStarsSystem {
  group: THREE.Group;
  entries: WanderingStarEntry[];
  update: (opts: {
    visible: boolean;
    simTimeMs: number;
    timeSec: number;
    domeHeight: number;
    domeConvexity: number;
    shellThickness: number;
    firmamentShape: FirmamentShapeMode;
    obsLat: number;
    obsLon: number;
  }) => void;
  dispose: () => void;
}

function createWandererGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(48, 48, 2, 48, 48, 48);
    g.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
    g.addColorStop(0.24, 'rgba(224, 247, 255, 0.9)');
    g.addColorStop(0.55, 'rgba(56, 189, 248, 0.34)');
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 96, 96);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createWanderingStarsSystem(
  domeR = KOBAYASHI_OUTER_RING_R
): WanderingStarsSystem {
  const group = new THREE.Group();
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

  const glowTex = createWandererGlowTexture();
  textures.push(glowTex);

  // 1. Ecliptic Zodiac Band embedded on the spherical aqueous firmament mid-shell
  const eclSegs = 96;
  const eclPosArr = new Float32Array((eclSegs + 1) * 3);
  const eclGeo = trackGeo(new THREE.BufferGeometry());
  const eclAttr = new THREE.BufferAttribute(eclPosArr, 3);
  eclGeo.setAttribute('position', eclAttr);
  const eclMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );
  const eclLine = new THREE.LineLoop(eclGeo, eclMat);
  eclLine.frustumCulled = false;
  group.add(eclLine);

  // 2. Equatorial Celestial Ring along the Flat Plane of Inertia (y = 0 outer wall)
  const eqPosArr = new Float32Array((eclSegs + 1) * 3);
  const eqGeo = trackGeo(new THREE.BufferGeometry());
  const eqAttr = new THREE.BufferAttribute(eqPosArr, 3);
  eqGeo.setAttribute('position', eqAttr);
  const eqMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    })
  );
  const eqLine = new THREE.LineLoop(eqGeo, eqMat);
  eqLine.frustumCulled = false;
  group.add(eqLine);

  // 3. Fixed Firmament Stars & Constellation Stick-Figures projected onto the aqueous sphere shell
  const starMap = new Map<string, { raHours: number; decDeg: number }>();
  const fStarUnitDirs: Array<[number, number, number, number]> = [];
  const fLinePairs: Array<[{ raHours: number; decDeg: number }, { raHours: number; decDeg: number }, number]> = [];

  for (const con of CONSTELLATIONS) {
    for (const s of con.stars) {
      starMap.set(s.id, { raHours: s.raHours, decDeg: s.decDeg });
      const ra = s.raHours * 15 * RAD_DEG;
      const dec = s.decDeg * RAD_DEG;
      const c = Math.cos(dec);
      fStarUnitDirs.push([c * Math.sin(ra), Math.sin(dec), c * Math.cos(ra), s.color]);
    }
    const lineHex =
      con.hemisphere === 'north' ? 0x67e8f9 : con.hemisphere === 'south' ? 0xfbbf24 : 0x34d399;
    for (const [aId, bId] of con.lines) {
      const a = starMap.get(aId);
      const b = starMap.get(bId);
      if (a && b) fLinePairs.push([a, b, lineHex]);
    }
  }

  const firmStarPos = new Float32Array(fStarUnitDirs.length * 3);
  const firmStarCol = new Float32Array(fStarUnitDirs.length * 3);
  const tmpColor = new THREE.Color();
  for (let i = 0; i < fStarUnitDirs.length; i++) {
    tmpColor.setHex(fStarUnitDirs[i][3]);
    firmStarCol[i * 3] = tmpColor.r;
    firmStarCol[i * 3 + 1] = tmpColor.g;
    firmStarCol[i * 3 + 2] = tmpColor.b;
  }
  const firmStarGeo = trackGeo(new THREE.BufferGeometry());
  const firmStarPosAttr = new THREE.BufferAttribute(firmStarPos, 3);
  firmStarGeo.setAttribute('position', firmStarPosAttr);
  firmStarGeo.setAttribute('color', new THREE.BufferAttribute(firmStarCol, 3));
  const firmStarMat = trackMat(
    new THREE.PointsMaterial({
      size: 46,
      sizeAttenuation: true,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const firmStarsPoints = new THREE.Points(firmStarGeo, firmStarMat);
  firmStarsPoints.frustumCulled = false;

  const firmLinePos = new Float32Array(fLinePairs.length * 6);
  const firmLineCol = new Float32Array(fLinePairs.length * 6);
  for (let i = 0; i < fLinePairs.length; i++) {
    tmpColor.setHex(fLinePairs[i][2]);
    firmLineCol[i * 6] = tmpColor.r;
    firmLineCol[i * 6 + 1] = tmpColor.g;
    firmLineCol[i * 6 + 2] = tmpColor.b;
    firmLineCol[i * 6 + 3] = tmpColor.r;
    firmLineCol[i * 6 + 4] = tmpColor.g;
    firmLineCol[i * 6 + 5] = tmpColor.b;
  }
  const firmLineGeo = trackGeo(new THREE.BufferGeometry());
  const firmLinePosAttr = new THREE.BufferAttribute(firmLinePos, 3);
  firmLineGeo.setAttribute('position', firmLinePosAttr);
  firmLineGeo.setAttribute('color', new THREE.BufferAttribute(firmLineCol, 3));
  const firmLineMat = trackMat(
    new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );
  const firmLinesMesh = new THREE.LineSegments(firmLineGeo, firmLineMat);
  firmLinesMesh.frustumCulled = false;

  const siderealShellPivot = new THREE.Group();
  siderealShellPivot.add(firmStarsPoints, firmLinesMesh);
  group.add(siderealShellPivot);

  // 4. Composite 3-part Wandering Stars (Mercury, Venus, Mars, Jupiter, Saturn) inside Water Shell
  const initialTelem = computeWanderingStars(Date.now());
  const coreGeo = trackGeo(new THREE.SphereGeometry(20, 22, 14));
  const satRingGeo = trackGeo(new THREE.RingGeometry(30, 50, 36));
  satRingGeo.rotateX(Math.PI / 2);
  const aqAureoleGeo = trackGeo(new THREE.TorusGeometry(28, 1.8, 10, 32));
  aqAureoleGeo.rotateX(Math.PI / 2);

  const entries: WanderingStarEntry[] = initialTelem.map((spec) => {
    const holder = new THREE.Group();
    const coreMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: spec.colorHex,
      })
    );
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.scale.setScalar(spec.sizeScale);
    holder.add(core);

    if (spec.hasRing) {
      const satRingMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xfde68a,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const satRing = new THREE.Mesh(satRingGeo, satRingMat);
      satRing.rotation.z = 0.46;
      satRing.scale.setScalar(spec.sizeScale);
      holder.add(satRing);
    } else {
      const aqMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x67e8f9,
          transparent: true,
          opacity: 0.65,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      const aqRing = new THREE.Mesh(aqAureoleGeo, aqMat);
      aqRing.scale.setScalar(spec.sizeScale);
      holder.add(aqRing);
    }

    const haloMat = trackMat(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: spec.colorHex,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const halo = new THREE.Sprite(haloMat);
    halo.scale.setScalar(135 * spec.sizeScale);
    holder.add(halo);

    group.add(holder);
    return {
      id: spec.id,
      holder,
      core,
      halo,
      worldPos: new THREE.Vector3(),
      telemetry: spec,
    };
  });

  let lastShellKey = '';
  const eps = 23.439 * RAD_DEG;

  const rebuildShellProjections = (
    domeHeight: number,
    domeConvexity: number,
    shellThickness: number,
    firmamentShape: FirmamentShapeMode
  ) => {
    const midR = domeR + shellThickness * 0.52;
    const midH =
      firmamentShape === 'waterSphere'
        ? domeHeight + shellThickness * 0.52
        : Math.max(domeHeight, domeR) + shellThickness * 0.52;

    for (let i = 0; i < fStarUnitDirs.length; i++) {
      const [ux, uy, uz] = fStarUnitDirs[i];
      const [px, py, pz] = projectDirToFirmamentSurface(
        ux,
        uy,
        uz,
        midH,
        domeConvexity,
        midR
      );
      firmStarPos[i * 3] = px;
      firmStarPos[i * 3 + 1] = py;
      firmStarPos[i * 3 + 2] = pz;
    }
    firmStarPosAttr.needsUpdate = true;

    for (let i = 0; i < fLinePairs.length; i++) {
      const [a, b] = fLinePairs[i];
      const raA = a.raHours * 15 * RAD_DEG;
      const decA = a.decDeg * RAD_DEG;
      const raB = b.raHours * 15 * RAD_DEG;
      const decB = b.decDeg * RAD_DEG;
      const [ax, ay, az] = projectDirToFirmamentSurface(
        Math.cos(decA) * Math.sin(raA),
        Math.sin(decA),
        Math.cos(decA) * Math.cos(raA),
        midH,
        domeConvexity,
        midR
      );
      const [bx, by, bz] = projectDirToFirmamentSurface(
        Math.cos(decB) * Math.sin(raB),
        Math.sin(decB),
        Math.cos(decB) * Math.cos(raB),
        midH,
        domeConvexity,
        midR
      );
      firmLinePos[i * 6] = ax;
      firmLinePos[i * 6 + 1] = ay;
      firmLinePos[i * 6 + 2] = az;
      firmLinePos[i * 6 + 3] = bx;
      firmLinePos[i * 6 + 4] = by;
      firmLinePos[i * 6 + 5] = bz;
    }
    firmLinePosAttr.needsUpdate = true;

    // Equatorial plane-of-inertia shell ring
    for (let i = 0; i <= eclSegs; i++) {
      const th = (i / eclSegs) * Math.PI * 2;
      eqPosArr[i * 3] = Math.cos(th) * midR;
      eqPosArr[i * 3 + 1] = 0;
      eqPosArr[i * 3 + 2] = Math.sin(th) * midR;
    }
    eqAttr.needsUpdate = true;

    // Ecliptic plane projection onto mid-shell (rotated dynamically by GMST inside siderealShellPivot? Wait: ecliptic stays tilted 23.4° in RA/Dec!)
    for (let i = 0; i <= eclSegs; i++) {
      const lam = (i / eclSegs) * Math.PI * 2;
      const xe = Math.cos(lam);
      const ye = Math.sin(lam) * Math.cos(eps);
      const ze = Math.sin(lam) * Math.sin(eps);
      const ra = Math.atan2(ye, xe);
      const dec = Math.asin(Math.max(-1, Math.min(1, ze)));
      const [px, py, pz] = projectDirToFirmamentSurface(
        Math.cos(dec) * Math.sin(ra),
        Math.sin(dec),
        Math.cos(dec) * Math.cos(ra),
        midH,
        domeConvexity,
        midR
      );
      eclPosArr[i * 3] = px;
      eclPosArr[i * 3 + 1] = py;
      eclPosArr[i * 3 + 2] = pz;
    }
    eclAttr.needsUpdate = true;
  };

  // Parent eclLine to siderealShellPivot so Ecliptic band rotates synchronously with constellations!
  group.remove(eclLine);
  siderealShellPivot.add(eclLine);

  rebuildShellProjections(
    DEFAULT_DOME_HEIGHT,
    DEFAULT_DOME_CONVEXITY,
    DEFAULT_FIRMAMENT_SHELL_THICKNESS,
    DEFAULT_FIRMAMENT_SHAPE
  );

  return {
    group,
    entries,
    update: ({
      visible,
      simTimeMs,
      timeSec,
      domeHeight,
      domeConvexity,
      shellThickness,
      firmamentShape,
      obsLat,
      obsLon,
    }) => {
      group.visible = visible;
      if (!visible) return;

      const shellKey = `${firmamentShape}_${Math.round(domeHeight)}_${domeConvexity.toFixed(2)}_${Math.round(shellThickness)}`;
      if (shellKey !== lastShellKey) {
        lastShellKey = shellKey;
        rebuildShellProjections(domeHeight, domeConvexity, shellThickness, firmamentShape);
      }

      const d = (simTimeMs - Date.UTC(2000, 0, 1, 12)) / 864e5;
      const gmstDeg = 280.46061837 + 360.98564736629 * d;
      siderealShellPivot.rotation.y = -gmstDeg * RAD_DEG;

      const midR = domeR + shellThickness * 0.52;
      const midH =
        firmamentShape === 'waterSphere'
          ? domeHeight + shellThickness * 0.52
          : Math.max(domeHeight, domeR) + shellThickness * 0.52;

      const list = computeWanderingStars(simTimeMs, obsLat, obsLon);
      for (let i = 0; i < list.length; i++) {
        const t = list[i];
        const entry = entries[i];
        entry.telemetry = t;

        const lonRad = t.subLonDeg * RAD_DEG;
        const decRad = t.decDeg * RAD_DEG;
        const cosDec = Math.cos(decRad);
        const ux = cosDec * Math.sin(lonRad);
        const uy = Math.sin(decRad);
        const uz = cosDec * Math.cos(lonRad);

        const [px, py, pz] = projectDirToFirmamentSurface(
          ux,
          uy,
          uz,
          midH,
          domeConvexity,
          midR
        );
        entry.holder.position.set(px, py, pz);
        entry.worldPos.set(px, py, pz);

        const twinkle = 1.0 + 0.08 * Math.sin(timeSec * 3.1 + i * 1.7);
        entry.halo.scale.setScalar(135 * t.sizeScale * twinkle);
      }
    },
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
