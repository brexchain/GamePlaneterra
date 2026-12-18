import * as THREE from 'three';
import { FreeFlightAircraftId } from '../types/earth';

export interface AircraftRig {
  id: FreeFlightAircraftId;
  root: THREE.Group;
  rotors: THREE.Object3D[];
  tailRotors: THREE.Object3D[];
  exhausts: THREE.Mesh[];
  propellers: THREE.Object3D[];
}

function makeNavLights(parent: THREE.Group, spanX: number, y: number, z: number) {
  const geo = new THREE.SphereGeometry(0.18, 8, 8);
  const red = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
  red.position.set(-spanX, y, z);
  const green = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x34d399 }));
  green.position.set(spanX, y, z);
  parent.add(red, green);
}

/**
 * Build composite PBR procedural 3D aircraft pointing along +Z (forward).
 * Zero external .glb/.png assets needed.
 */
export function buildAircraftRig(id: FreeFlightAircraftId): AircraftRig {
  const root = new THREE.Group();
  const rotors: THREE.Object3D[] = [];
  const tailRotors: THREE.Object3D[] = [];
  const exhausts: THREE.Mesh[] = [];
  const propellers: THREE.Object3D[] = [];

  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.34,
    metalness: 0.25,
  });
  const slateMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.45,
    metalness: 0.55,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    metalness: 0.85,
  });

  if (id === 'cessna') {
    const accent = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      roughness: 0.35,
      metalness: 0.2,
    });
    // Fuselage body
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.05, 4.6), whiteMat);
    body.position.set(0, 0, 0.1);
    root.add(body);
    // Tapered nose cowling
    const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 1.25, 10), accent);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, -0.04, 2.9);
    root.add(nose);
    // Tail boom
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.54, 2.8, 10), whiteMat);
    boom.rotation.x = Math.PI / 2;
    boom.position.set(0, 0.08, -3.4);
    root.add(boom);
    // Windshield
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.58, 1.15), glassMat);
    wind.position.set(0, 0.56, 1.25);
    wind.rotation.x = -0.35;
    root.add(wind);
    // High straight wing
    const wing = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.18, 1.35), whiteMat);
    wing.position.set(0, 0.72, 0.45);
    root.add(wing);
    const wingStripe = new THREE.Mesh(new THREE.BoxGeometry(8.64, 0.2, 0.28), accent);
    wingStripe.position.set(0, 0.72, 0.15);
    root.add(wingStripe);
    // Wing struts
    const strutGeo = new THREE.CylinderGeometry(0.05, 0.05, 2.25, 6);
    const sL = new THREE.Mesh(strutGeo, slateMat);
    sL.position.set(-1.55, 0.12, 0.45);
    sL.rotation.z = -1.06;
    const sR = sL.clone();
    sR.position.x = 1.55;
    sR.rotation.z = 1.06;
    root.add(sL, sR);
    // Tailplane + vertical fin
    const hTail = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 0.8), whiteMat);
    hTail.position.set(0, 0.18, -4.45);
    const vTail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.55, 1.0), accent);
    vTail.position.set(0, 0.92, -4.4);
    vTail.rotation.x = -0.22;
    root.add(hTail, vTail);
    // Fixed landing gear wheels
    const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.18, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    const gearL = new THREE.Mesh(wheelGeo, slateMat);
    gearL.position.set(-1.1, -0.85, 0.55);
    const gearR = gearL.clone();
    gearR.position.x = 1.1;
    const gearN = gearL.clone();
    gearN.position.set(0, -0.78, 2.5);
    root.add(gearL, gearR, gearN);
    // Spinning nose propeller
    const propGroup = new THREE.Group();
    propGroup.position.set(0, -0.04, 3.6);
    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42, 8), whiteMat);
    spinner.rotation.x = Math.PI / 2;
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 0.06), slateMat);
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 0.06), slateMat);
    propGroup.add(spinner, blade1, blade2);
    root.add(propGroup);
    propellers.push(propGroup);
    makeNavLights(root, 4.3, 0.72, 0.45);
    root.scale.setScalar(1.25);
  } else if (id === 'airliner') {
    const accent = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.28,
      metalness: 0.4,
    });
    // Cylindrical fuselage
    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.92, 8.8, 14), whiteMat);
    fuse.rotation.x = Math.PI / 2;
    root.add(fuse);
    // Rounded nose
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 10), whiteMat);
    nose.scale.set(1, 0.9, 1.85);
    nose.position.set(0, -0.04, 4.4);
    root.add(nose);
    // Cockpit visor
    const visor = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.42, 0.75), glassMat);
    visor.position.set(0, 0.48, 4.72);
    visor.rotation.x = 0.25;
    root.add(visor);
    // Tail cone
    const tCone = new THREE.Mesh(new THREE.ConeGeometry(0.92, 3.0, 12), whiteMat);
    tCone.rotation.x = -Math.PI / 2;
    tCone.position.set(0, 0.12, -5.85);
    root.add(tCone);
    // Swept main wings
    const wingGeo = new THREE.BoxGeometry(5.6, 0.18, 2.1);
    const wL = new THREE.Mesh(wingGeo, whiteMat);
    wL.position.set(-3.1, -0.25, 0.1);
    wL.rotation.y = 0.42;
    const wR = new THREE.Mesh(wingGeo, whiteMat);
    wR.position.set(3.1, -0.25, 0.1);
    wR.rotation.y = -0.42;
    root.add(wL, wR);
    // Winglets
    const wTipGeo = new THREE.BoxGeometry(0.14, 0.95, 0.75);
    const wtL = new THREE.Mesh(wTipGeo, accent);
    wtL.position.set(-5.65, 0.2, -1.05);
    wtL.rotation.z = 0.25;
    const wtR = new THREE.Mesh(wTipGeo, accent);
    wtR.position.set(5.65, 0.2, -1.05);
    wtR.rotation.z = -0.25;
    root.add(wtL, wtR);
    // Twin turbofan engines
    const engGeo = new THREE.CylinderGeometry(0.46, 0.42, 1.85, 12);
    engGeo.rotateX(Math.PI / 2);
    const eL = new THREE.Mesh(engGeo, slateMat);
    eL.position.set(-2.35, -0.72, 0.75);
    const eR = eL.clone();
    eR.position.x = 2.35;
    root.add(eL, eR);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.75,
    });
    const exGeo = new THREE.ConeGeometry(0.32, 1.6, 10);
    exGeo.rotateX(-Math.PI / 2);
    const exL = new THREE.Mesh(exGeo, glowMat);
    exL.position.set(-2.35, -0.72, -0.95);
    const exR = exL.clone();
    exR.position.x = 2.35;
    root.add(exL, exR);
    exhausts.push(exL, exR);
    // Tailplane & tall fin
    const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.7, 2.1), accent);
    vFin.position.set(0, 1.65, -5.6);
    vFin.rotation.x = -0.45;
    const hFin = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 1.15), whiteMat);
    hFin.position.set(0, 0.25, -5.95);
    root.add(vFin, hFin);
    makeNavLights(root, 5.7, 0.45, -1.05);
    root.scale.setScalar(1.32);
  } else if (id === 'fighter') {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.36,
      metalness: 0.7,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.5,
    });
    // Sleek fuselage
    const fuse = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.78, 6.2), bodyMat);
    root.add(fuse);
    // Needle nose
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.72, 3.2, 8), bodyMat);
    nose.rotation.x = Math.PI / 2;
    nose.scale.set(1.0, 0.62, 1.0);
    nose.position.set(0, -0.02, 4.7);
    root.add(nose);
    // Bubble canopy
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 10), glassMat);
    canopy.scale.set(0.88, 0.75, 2.1);
    canopy.position.set(0, 0.48, 1.45);
    root.add(canopy);
    // Delta swept wings
    const wingShape = new THREE.BufferGeometry();
    const wVerts = new Float32Array([
      0, 0, 2.1, -4.6, 0, -2.5, 0, 0, -2.3,
      0, 0, 2.1, 0, 0, -2.3, 4.6, 0, -2.5,
    ]);
    wingShape.setAttribute('position', new THREE.BufferAttribute(wVerts, 3));
    wingShape.computeVertexNormals();
    const deltaMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.34,
      metalness: 0.68,
      side: THREE.DoubleSide,
    });
    const wings = new THREE.Mesh(wingShape, deltaMat);
    wings.position.set(0, -0.06, 0.0);
    root.add(wings);
    // Accent stripes
    const sL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.35), trimMat);
    sL.position.set(-2.9, 0.02, -1.6);
    const sR = sL.clone();
    sR.position.x = 2.9;
    root.add(sL, sR);
    // Twin canted vertical tails
    const tailGeo = new THREE.BoxGeometry(0.16, 1.75, 1.45);
    const tL = new THREE.Mesh(tailGeo, trimMat);
    tL.position.set(-0.78, 0.85, -2.5);
    tL.rotation.set(-0.32, 0, 0.28);
    const tR = new THREE.Mesh(tailGeo, trimMat);
    tR.position.set(0.78, 0.85, -2.5);
    tR.rotation.set(-0.32, 0, -0.28);
    root.add(tL, tR);
    // Twin afterburner cones
    const abMat = new THREE.MeshBasicMaterial({
      color: 0xfb923c,
      transparent: true,
      opacity: 0.9,
    });
    const abGeo = new THREE.ConeGeometry(0.36, 2.8, 10);
    abGeo.rotateX(-Math.PI / 2);
    const abL = new THREE.Mesh(abGeo, abMat);
    abL.position.set(-0.42, 0, -4.45);
    const abR = abL.clone();
    abR.position.x = 0.42;
    root.add(abL, abR);
    exhausts.push(abL, abR);
    makeNavLights(root, 4.5, 0.0, -2.4);
    root.scale.setScalar(1.3);
  } else if (id === 'helicopter') {
    const accent = new THREE.MeshStandardMaterial({
      color: 0x8b5cf6,
      roughness: 0.3,
      metalness: 0.38,
    });
    // Rounded cockpit pod
    const pod = new THREE.Mesh(new THREE.SphereGeometry(1.18, 14, 12), accent);
    pod.scale.set(0.95, 0.88, 1.55);
    pod.position.set(0, 0.1, 0.7);
    root.add(pod);
    // Wide panoramic canopy
    const glass = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 10), glassMat);
    glass.scale.set(0.92, 0.72, 1.1);
    glass.position.set(0, 0.16, 1.38);
    root.add(glass);
    // Tail boom
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, 4.4, 8), whiteMat);
    boom.rotation.x = Math.PI / 2;
    boom.position.set(0, 0.35, -2.7);
    root.add(boom);
    // Vertical tail fin
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.45, 0.75), accent);
    fin.position.set(0, 0.85, -4.75);
    fin.rotation.x = -0.25;
    root.add(fin);
    // Landing skids
    const skidGeo = new THREE.CylinderGeometry(0.08, 0.08, 4.2, 8);
    skidGeo.rotateX(Math.PI / 2);
    const skL = new THREE.Mesh(skidGeo, slateMat);
    skL.position.set(-1.12, -1.1, 0.5);
    const skR = skL.clone();
    skR.position.x = 1.12;
    root.add(skL, skR);
    // Skid struts
    const stGeo = new THREE.BoxGeometry(0.1, 0.9, 0.12);
    for (const sx of [-0.95, 0.95]) {
      for (const sz of [-0.45, 1.25]) {
        const st = new THREE.Mesh(stGeo, slateMat);
        st.position.set(sx, -0.68, sz);
        root.add(st);
      }
    }
    // Rotor mast + 4-blade main rotor
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.7, 8), slateMat);
    mast.position.set(0, 1.28, 0.35);
    root.add(mast);
    const mainRotor = new THREE.Group();
    mainRotor.position.set(0, 1.66, 0.35);
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.07, 0.32), slateMat);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 8.2), slateMat);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 10), whiteMat);
    mainRotor.add(b1, b2, hub);
    root.add(mainRotor);
    rotors.push(mainRotor);
    // Tail rotor
    const tailRotor = new THREE.Group();
    tailRotor.position.set(0.28, 0.85, -4.8);
    const tb1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.8, 0.16), whiteMat);
    const tb2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 1.8), whiteMat);
    tailRotor.add(tb1, tb2);
    root.add(tailRotor);
    tailRotors.push(tailRotor);
    makeNavLights(root, 1.15, -0.1, 0.65);
    root.scale.setScalar(1.26);
  } else {
    // Space Shuttle Orbiter
    const bellyMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.72,
      metalness: 0.22,
    });
    const accent = new THREE.MeshStandardMaterial({
      color: 0xec4899,
      emissive: 0xdb2777,
      emissiveIntensity: 0.35,
      roughness: 0.3,
    });
    // Orbiter dorsal body
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.24, 6.6, 12), whiteMat);
    body.rotation.x = Math.PI / 2;
    body.scale.set(1.05, 0.88, 1.0);
    root.add(body);
    // Thermal black belly shield
    const belly = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.32, 6.5), bellyMat);
    belly.position.set(0, -0.82, 0);
    root.add(belly);
    // Blunt nose cone
    const nose = new THREE.Mesh(new THREE.SphereGeometry(1.06, 12, 10), whiteMat);
    nose.scale.set(1.02, 0.82, 1.65);
    nose.position.set(0, -0.05, 3.4);
    root.add(nose);
    const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), bellyMat);
    noseTip.position.set(0, -0.12, 4.78);
    root.add(noseTip);
    // Flight deck windows
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.35, 0.7), glassMat);
    deck.position.set(0, 0.65, 3.3);
    deck.rotation.x = 0.42;
    root.add(deck);
    // Double-delta wings
    const wingShape = new THREE.BufferGeometry();
    const wVerts = new Float32Array([
      0, -0.45, 2.2, -5.8, -0.45, -2.9, 0, -0.45, -2.9,
      0, -0.45, 2.2, 0, -0.45, -2.9, 5.8, -0.45, -2.9,
    ]);
    wingShape.setAttribute('position', new THREE.BufferAttribute(wVerts, 3));
    wingShape.computeVertexNormals();
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.4,
      metalness: 0.25,
      side: THREE.DoubleSide,
    });
    const wings = new THREE.Mesh(wingShape, wingMat);
    root.add(wings);
    // Tail stabilizer
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.8, 2.2), accent);
    fin.position.set(0, 1.6, -2.4);
    fin.rotation.x = -0.35;
    root.add(fin);
    // Triple main engine bells + glowing plumes
    const bellGeo = new THREE.CylinderGeometry(0.26, 0.42, 0.75, 10);
    bellGeo.rotateX(Math.PI / 2);
    const plumeMat = new THREE.MeshBasicMaterial({
      color: 0xf472b6,
      transparent: true,
      opacity: 0.88,
    });
    const plumeGeo = new THREE.ConeGeometry(0.45, 3.8, 10);
    plumeGeo.rotateX(-Math.PI / 2);
    const offsets: Array<[number, number]> = [
      [0, 0.25],
      [-0.55, -0.35],
      [0.55, -0.35],
    ];
    for (const [ox, oy] of offsets) {
      const bell = new THREE.Mesh(bellGeo, slateMat);
      bell.position.set(ox, oy, -3.45);
      const plume = new THREE.Mesh(plumeGeo, plumeMat);
      plume.position.set(ox, oy, -5.65);
      root.add(bell, plume);
      exhausts.push(plume);
    }
    makeNavLights(root, 5.75, -0.45, -2.85);
    root.scale.setScalar(1.45);
  }

  return {
    id,
    root,
    rotors,
    tailRotors,
    exhausts,
    propellers,
  };
}
