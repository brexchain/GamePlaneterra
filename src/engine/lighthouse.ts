import * as THREE from 'three';

export interface LeuchtturmHandle {
  group: THREE.Group;
  update: (timeSec: number, cameraDistance: number) => void;
  dispose: () => void;
}

function createWarmStoneTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Base warm limestone / sandstone tone
  ctx.fillStyle = '#d9c3a3';
  ctx.fillRect(0, 0, 256, 512);

  const rows = 16;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 6;
    const colW = 256 / cols;
    const offset = (r % 2) * (colW * 0.5);

    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const shade = 205 + ((r * 17 + c * 31) % 28);
      const warmG = Math.round(shade * 0.89);
      const warmB = Math.round(shade * 0.72);
      ctx.fillStyle = `rgb(${shade}, ${warmG}, ${warmB})`;
      ctx.fillRect(x + 1.5, y + 1.5, colW - 3, rowH - 3);
    }

    // Subtle darker mortar seam
    ctx.fillStyle = 'rgba(92, 74, 54, 0.38)';
    ctx.fillRect(0, y, 256, 1.5);
  }

  // Subtle weathered ochre band near gallery & base
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, 'rgba(130, 96, 62, 0.22)');
  grad.addColorStop(0.2, 'rgba(255, 240, 210, 0.06)');
  grad.addColorStop(0.85, 'rgba(105, 82, 58, 0.14)');
  grad.addColorStop(1, 'rgba(65, 52, 40, 0.28)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createLanternGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255, 248, 210, 1)');
  g.addColorStop(0.25, 'rgba(255, 200, 95, 0.75)');
  g.addColorStop(0.6, 'rgba(245, 158, 11, 0.2)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLeuchtturm(): LeuchtturmHandle {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const stoneTex = createWarmStoneTexture();
  const glowTex = createLanternGlowTexture();
  textures.push(stoneTex, glowTex);

  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x5c574f,
    roughness: 0.92,
    metalness: 0.05,
    flatShading: true,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    roughness: 0.78,
    metalness: 0.04,
    emissive: 0x241a10,
    emissiveIntensity: 0.32,
  });
  const corniceMat = new THREE.MeshStandardMaterial({
    color: 0xc2ab89,
    roughness: 0.7,
    metalness: 0.08,
    emissive: 0x20160c,
    emissiveIntensity: 0.28,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x262f3b,
    roughness: 0.42,
    metalness: 0.78,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xfff3cc,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.75,
    roughness: 0.15,
    metalness: 0.1,
    transparent: true,
    opacity: 0.72,
  });
  const lanternCoreMat = new THREE.MeshBasicMaterial({
    color: 0xfff1b8,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0x2f5e56,
    roughness: 0.36,
    metalness: 0.65,
    emissive: 0x0b1f1c,
    emissiveIntensity: 0.25,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe6b655,
    roughness: 0.22,
    metalness: 0.92,
    emissive: 0x3b2608,
    emissiveIntensity: 0.3,
  });
  const doorMat = new THREE.MeshStandardMaterial({
    color: 0x5c3821,
    roughness: 0.75,
    metalness: 0.08,
  });
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe49e,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  materials.push(
    rockMat,
    stoneMat,
    corniceMat,
    ironMat,
    glassMat,
    lanternCoreMat,
    copperMat,
    brassMat,
    doorMat,
    beamMat
  );

  // 1. Grounded coastal stone foundation plinth (y = 0..1.4)
  const plinthGeo = new THREE.CylinderGeometry(2.5, 3.1, 1.4, 9);
  geometries.push(plinthGeo);
  const plinth = new THREE.Mesh(plinthGeo, rockMat);
  plinth.position.y = 0.7;
  group.add(plinth);

  // 2. Tapered warm stone tower shaft via LatheGeometry (y = 1.4..12.2)
  const lathePts = [
    new THREE.Vector2(2.15, 1.4),
    new THREE.Vector2(2.22, 1.8),
    new THREE.Vector2(2.02, 2.1),
    new THREE.Vector2(1.78, 5.4),
    new THREE.Vector2(1.83, 5.65),
    new THREE.Vector2(1.74, 5.85),
    new THREE.Vector2(1.48, 9.4),
    new THREE.Vector2(1.53, 9.65),
    new THREE.Vector2(1.43, 9.85),
    new THREE.Vector2(1.28, 12.1),
  ];
  const shaftGeo = new THREE.LatheGeometry(lathePts, 20);
  geometries.push(shaftGeo);
  const shaft = new THREE.Mesh(shaftGeo, stoneMat);
  group.add(shaft);

  // 3. Base entrance doorway
  const doorGeo = new THREE.BoxGeometry(0.75, 1.4, 0.45);
  geometries.push(doorGeo);
  const door = new THREE.Mesh(doorGeo, doorMat);
  door.position.set(0, 2.15, 1.98);
  group.add(door);

  // 4. Cantilevered stone cornice & gallery platform (y = 12.1..12.9)
  const corniceGeo = new THREE.CylinderGeometry(1.92, 1.32, 0.75, 20);
  geometries.push(corniceGeo);
  const cornice = new THREE.Mesh(corniceGeo, corniceMat);
  cornice.position.y = 12.48;
  group.add(cornice);

  // 5. Gallery iron railing ring + stanchions
  const railGeo = new THREE.TorusGeometry(1.82, 0.08, 8, 24);
  geometries.push(railGeo);
  const rail = new THREE.Mesh(railGeo, ironMat);
  rail.rotation.x = Math.PI / 2;
  rail.position.y = 13.65;
  group.add(rail);

  const postGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.82, 6);
  geometries.push(postGeo);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const post = new THREE.Mesh(postGeo, ironMat);
    post.position.set(Math.cos(ang) * 1.82, 13.24, Math.sin(ang) * 1.82);
    group.add(post);
  }

  // 6. Faceted glass lantern chamber + mullion frame
  const lanternGlassGeo = new THREE.CylinderGeometry(1.16, 1.2, 2.15, 10);
  geometries.push(lanternGlassGeo);
  const lanternGlass = new THREE.Mesh(lanternGlassGeo, glassMat);
  lanternGlass.position.y = 13.92;
  group.add(lanternGlass);

  // 7. Glowing warm lantern core & halo sprite
  const coreGeo = new THREE.SphereGeometry(0.68, 16, 12);
  geometries.push(coreGeo);
  const lanternCore = new THREE.Mesh(coreGeo, lanternCoreMat);
  lanternCore.position.y = 13.95;
  group.add(lanternCore);

  const haloMat = new THREE.SpriteMaterial({
    map: glowTex,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity: 0.92,
  });
  materials.push(haloMat);
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(9.5, 9.5, 1);
  halo.position.y = 13.95;
  group.add(halo);

  // 8. Rotating twin lighthouse light beams
  const beamPivot = new THREE.Group();
  beamPivot.position.y = 13.95;
  const beamGeo = new THREE.ConeGeometry(2.8, 11.5, 16, 1, true);
  beamGeo.translate(0, -5.75, 0);
  beamGeo.rotateX(Math.PI / 2);
  geometries.push(beamGeo);

  const beamA = new THREE.Mesh(beamGeo, beamMat);
  const beamB = new THREE.Mesh(beamGeo, beamMat);
  beamB.rotation.y = Math.PI;
  beamPivot.add(beamA, beamB);
  group.add(beamPivot);

  // 9. Oxidized copper dome/conical roof + brass finial spire
  const roofGeo = new THREE.ConeGeometry(1.45, 2.1, 16);
  geometries.push(roofGeo);
  const roof = new THREE.Mesh(roofGeo, copperMat);
  roof.position.y = 16.05;
  group.add(roof);

  const spireGeo = new THREE.CylinderGeometry(0.06, 0.14, 1.35, 8);
  const finialBallGeo = new THREE.SphereGeometry(0.24, 12, 8);
  geometries.push(spireGeo, finialBallGeo);
  const spire = new THREE.Mesh(spireGeo, brassMat);
  spire.position.y = 17.55;
  const finialBall = new THREE.Mesh(finialBallGeo, brassMat);
  finialBall.position.y = 17.2;
  group.add(spire, finialBall);

  const update = (timeSec: number, cameraDistance: number) => {
    beamPivot.rotation.y = timeSec * 1.15;
    const pulse = 0.88 + 0.12 * Math.sin(timeSec * 3.1);
    haloMat.opacity = pulse;
    // Distance-adaptive scale so the Leuchtturm stays readable from space and proportional up close
    const s = THREE.MathUtils.clamp(cameraDistance / 1150, 0.22, 2.25);
    group.scale.setScalar(s);
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, update, dispose };
}
