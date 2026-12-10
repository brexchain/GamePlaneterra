import * as THREE from 'three';
import { DISK_RAD } from './astronomy';

export interface AuroraLatRange {
  minLatDeg: number;
  maxLatDeg: number;
  peakLatDeg: number;
}

/**
 * Physically calibrated Arctic geomagnetic auroral oval latitudes (~64°N–73°N baseline,
 * expanding equatorward down toward ~56°N during geomagnetic storm intensity).
 */
export function getAuroraLatRange(intensity: number): AuroraLatRange {
  const clamped = Math.max(0.2, Math.min(2.0, intensity));
  const minLatDeg = Math.round(67.5 - clamped * 5.6);
  const maxLatDeg = Math.round(72.5 + clamped * 1.4);
  const peakLatDeg = Math.round((minLatDeg + maxLatDeg) * 0.5 + 0.5);
  return { minLatDeg, maxLatDeg, peakLatDeg };
}

export interface AuroraSystem {
  group: THREE.Group;
  uniforms: {
    uTime: { value: number };
    uK: { value: number };
    uYoff: { value: number };
    uHS: { value: number };
    uDir: { value: number };
    uFlowMode: { value: number };
    uMagEnabled: { value: number };
    uIntensity: { value: number };
    uGlobe: { value: number };
    uCamDist: { value: number };
  };
  setVisible: (visible: boolean) => void;
  setIntensity: (intensity: number) => void;
  getIntensity: () => number;
  dispose: () => void;
}

function buildAuroraCurtainGeometry(bands: Array<{ latCenter: number; altBase: number; height: number; phase: number }>): THREE.BufferGeometry {
  const segU = 220;
  const segV = 8;

  const positions: number[] = [];
  const uvs: number[] = [];
  const aBaseLat: number[] = [];
  const aAltBase: number[] = [];
  const aHeight: number[] = [];
  const aPhase: number[] = [];
  const aHemi: number[] = [];
  const indices: number[] = [];

  let vBase = 0;

  const appendBand = (
    latCenter: number,
    altBase: number,
    height: number,
    phase: number,
    hemiSign: number
  ) => {
    for (let j = 0; j <= segV; j++) {
      const v = j / segV;
      for (let i = 0; i <= segU; i++) {
        const u = i / segU;
        const lonRad = u * Math.PI * 2;
        positions.push(lonRad, v, 0);
        uvs.push(u, v);
        aBaseLat.push(latCenter);
        aAltBase.push(altBase);
        aHeight.push(height);
        aPhase.push(phase);
        aHemi.push(hemiSign);
      }
    }
    const stride = segU + 1;
    for (let j = 0; j < segV; j++) {
      for (let i = 0; i < segU; i++) {
        const a = vBase + j * stride + i;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }
    vBase += (segV + 1) * (segU + 1);
  };

  for (const band of bands) {
    // Primary Northern Lights (Aurora Borealis) curtains in Arctic latitudes
    appendBand(band.latCenter, band.altBase, band.height, band.phase, 1.0);
    // Faint Aurora Australis mirror ring shown smoothly when morphed into 3D Glober
    appendBand(-band.latCenter, band.altBase, band.height * 0.85, band.phase + 2.1, -1.0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('aBaseLat', new THREE.Float32BufferAttribute(aBaseLat, 1));
  geo.setAttribute('aAltBase', new THREE.Float32BufferAttribute(aAltBase, 1));
  geo.setAttribute('aHeight', new THREE.Float32BufferAttribute(aHeight, 1));
  geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(aPhase, 1));
  geo.setAttribute('aHemi', new THREE.Float32BufferAttribute(aHemi, 1));
  geo.setIndex(indices);
  return geo;
}

export function createAuroraSystem(): AuroraSystem {
  const uniforms = {
    uTime: { value: 0 },
    uK: { value: 0 },
    uYoff: { value: 0 },
    uHS: { value: 500 / 20015 },
    uDir: { value: 1 },
    uFlowMode: { value: 0 },
    uMagEnabled: { value: 1 },
    uIntensity: { value: 1.0 },
    uGlobe: { value: 0 },
    uCamDist: { value: 1900 },
  };

  const group = new THREE.Group();

  const curtainGeo = buildAuroraCurtainGeometry([
    { latCenter: 69.2, altBase: 14, height: 52, phase: 0.0 },
    { latCenter: 67.4, altBase: 16, height: 64, phase: 1.35 },
    { latCenter: 65.5, altBase: 15, height: 56, phase: 2.7 },
    { latCenter: 63.6, altBase: 14, height: 46, phase: 4.1 },
    { latCenter: 71.3, altBase: 17, height: 42, phase: 5.2 },
  ]);

  const curtainMat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float uTime, uK, uYoff, uHS, uIntensity, uGlobe, uDir, uCamDist;
      attribute float aBaseLat;
      attribute float aAltBase;
      attribute float aHeight;
      attribute float aPhase;
      attribute float aHemi;
      varying vec2 vUv;
      varying float vPhase;
      varying float vHemi;
      varying float vWave;
      varying float vZoomBoost;

      const float DISK_R = ${DISK_RAD.toFixed(1)};

      vec3 morphLocal(float s, float lonRad, float hh) {
        float hx = sin(lonRad);
        float hz = cos(lonRad);
        float th = uK * s;
        float horiz = uK < 1e-5 ? s : sin(th) / uK;
        float vert = uK < 1e-5 ? 0.0 : (cos(th) - 1.0) / uK;
        return vec3(
          horiz * hx + sin(th) * hx * hh,
          vert + uYoff + cos(th) * hh,
          horiz * hz + sin(th) * hz * hh
        );
      }

      void main() {
        vUv = uv;
        vPhase = aPhase;
        vHemi = aHemi;
        vZoomBoost = smoothstep(900.0, 2200.0, uCamDist);

        float lonRad = position.x;
        float vH = position.y;
        float drift = uTime * 0.34 * (uDir >= 0.0 ? 1.0 : -1.0);

        // Sinusoidal geomagnetic ribbon undulation along the Arctic auroral oval
        float fold1 = sin(lonRad * 5.0 + drift + aPhase) * 1.45;
        float fold2 = cos(lonRad * 11.0 - drift * 1.6 + aPhase * 1.7) * 0.85;
        float fold3 = sin(lonRad * 21.0 + drift * 2.1 + vH * 1.1) * 0.42;
        vWave = 0.5 + 0.5 * sin(lonRad * 7.0 - drift * 1.4 + aPhase);

        // Expand oval equatorward during higher geomagnetic storm intensity
        float equatorwardShift = (uIntensity - 1.0) * 4.2;
        float latDeg = aHemi > 0.0
          ? clamp(aBaseLat - equatorwardShift + fold1 + fold2 + fold3, 52.0, 82.0)
          : clamp(aBaseLat + equatorwardShift - fold1 - fold2, -82.0, -54.0);

        float s = ((90.0 - latDeg) / 180.0) * DISK_R;
        float hScaleBoost = mix(1.0, 0.78, uGlobe) * (1.0 + 0.45 * vZoomBoost);
        float hh = (aAltBase + vH * aHeight * mix(0.62, 1.38, clamp(uIntensity * 0.5, 0.0, 1.0))) * hScaleBoost;
        // Gentle polar flare outward with height
        float flareLon = lonRad + (vH * 0.032) * sin(lonRad * 3.0 + aPhase);

        vec3 p = morphLocal(s, flareLon, hh);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uDir, uFlowMode, uMagEnabled, uIntensity, uGlobe;
      varying vec2 vUv;
      varying float vPhase;
      varying float vHemi;
      varying float vWave;
      varying float vZoomBoost;

      void main() {
        // Show southern Aurora Australis ring primarily when morphed to Glober
        float hemiVis = vHemi > 0.0 ? 1.0 : smoothstep(0.35, 0.92, uGlobe) * 0.65;
        if (hemiVis < 0.02) discard;

        float u = vUv.x * 6.2831853;
        float h = vUv.y;

        // Vertical magnetic field-aligned curtain ray striations with crisp dark gaps
        float ray1 = 0.5 + 0.5 * sin(u * 46.0 + uTime * 1.4 * uDir + vPhase * 3.0);
        float ray2 = 0.5 + 0.5 * sin(u * 93.0 - uTime * 2.1 * uDir + vPhase * 5.1);
        float ray3 = 0.5 + 0.5 * sin(u * 165.0 + uTime * 3.2 + h * 1.8);
        float rays = pow(ray1 * 0.55 + ray2 * 0.30 + ray3 * 0.25, 2.35);

        // Vertical profile: crisp lower ionization edge fading upward into tenuous coronal rays
        float bottomEdge = smoothstep(0.0, 0.13, h);
        float topFade = pow(1.0 - smoothstep(0.18, 1.0, h), 1.65);
        float env = bottomEdge * topFade;

        // Vibrant Arctic turquoise palette (subtle rose nitrogen lower fringe -> turquoise-emerald body -> aqua crown)
        vec3 turquoiseBody = vec3(0.02, 0.95, 0.74);
        vec3 aquaCrown = uDir >= 0.0 ? vec3(0.04, 0.88, 0.98) : vec3(0.18, 0.72, 0.96);
        vec3 lowerFringe = uDir >= 0.0 ? vec3(0.88, 0.26, 0.48) : vec3(0.98, 0.24, 0.36);

        vec3 col = mix(lowerFringe, turquoiseBody, smoothstep(0.02, 0.20, h));
        col = mix(col, aquaCrown, smoothstep(0.45, 0.96, h) * 0.82);

        // Subtle electric aqua-mint shimmer along magnetic surge peaks (never bleaches white)
        float acBeat = uFlowMode > 0.5 ? abs(cos(uTime * 2.6)) : (0.5 + 0.5 * sin(u * 12.0 - uTime * 2.8 * uDir));
        float collideFlash = pow(acBeat * rays, 2.6) * (uMagEnabled > 0.5 ? 1.0 : 0.45);
        col = mix(col, vec3(0.14, 1.00, 0.86), clamp(collideFlash * 0.35, 0.0, 0.38));

        float shimmer = 0.65 + 0.35 * vWave;
        float magBoost = uMagEnabled > 0.5 ? 1.0 : 0.76;
        float orbitGain = 1.0 + 0.26 * vZoomBoost;
        float alpha = env * (0.12 + 0.88 * rays) * shimmer * clamp(uIntensity, 0.15, 2.0) * 0.28 * orbitGain * hemiVis * magBoost;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.82));
      }
    `,
  });

  const curtains = new THREE.Mesh(curtainGeo, curtainMat);
  curtains.frustumCulled = false;
  curtains.renderOrder = 5;
  group.add(curtains);

  // Luminous ground-projected auroral oval band showing exact Arctic visible latitude footprint (~62°N–74°N)
  const ringGeo = new THREE.RingGeometry(1, 2, 180, 4);
  // Build custom parameterized oval ring geometry in (lonRad, radialT)
  ringGeo.dispose();
  const ovalSegU = 180;
  const ovalPos: number[] = [];
  const ovalUvs: number[] = [];
  const ovalIdx: number[] = [];
  for (let j = 0; j <= 1; j++) {
    for (let i = 0; i <= ovalSegU; i++) {
      const u = i / ovalSegU;
      ovalPos.push(u * Math.PI * 2, j, 0);
      ovalUvs.push(u, j);
    }
  }
  for (let i = 0; i < ovalSegU; i++) {
    const a = i;
    const b = i + 1;
    const c = ovalSegU + 1 + i;
    const d = c + 1;
    ovalIdx.push(a, b, c, b, d, c);
  }
  const groundOvalGeo = new THREE.BufferGeometry();
  groundOvalGeo.setAttribute('position', new THREE.Float32BufferAttribute(ovalPos, 3));
  groundOvalGeo.setAttribute('uv', new THREE.Float32BufferAttribute(ovalUvs, 2));
  groundOvalGeo.setIndex(ovalIdx);

  const groundOvalMat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float uTime, uK, uYoff, uIntensity;
      varying vec2 vUv;
      const float DISK_R = ${DISK_RAD.toFixed(1)};

      vec3 morphLocal(float s, float lonRad, float hh) {
        float hx = sin(lonRad);
        float hz = cos(lonRad);
        float th = uK * s;
        float horiz = uK < 1e-5 ? s : sin(th) / uK;
        float vert = uK < 1e-5 ? 0.0 : (cos(th) - 1.0) / uK;
        return vec3(
          horiz * hx + sin(th) * hx * hh,
          vert + uYoff + cos(th) * hh,
          horiz * hz + sin(th) * hz * hh
        );
      }

      void main() {
        vUv = uv;
        float lonRad = position.x;
        float edgeT = position.y;
        float minLat = 67.5 - uIntensity * 5.6;
        float maxLat = 72.5 + uIntensity * 1.4;
        float latDeg = mix(minLat, maxLat, edgeT);
        float s = ((90.0 - latDeg) / 180.0) * DISK_R;
        vec3 p = morphLocal(s, lonRad, 2.2);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uDir, uIntensity, uCamDist;
      varying vec2 vUv;
      void main() {
        float zoomOut = smoothstep(900.0, 2200.0, uCamDist);
        float bandFade = sin(vUv.y * 3.14159265);
        float shimmer = 0.65 + 0.35 * sin(vUv.x * 38.0 + uTime * 1.5 * uDir);
        vec3 poleTint = uDir >= 0.0 ? vec3(0.04, 0.88, 0.94) : vec3(0.75, 0.32, 0.58);
        vec3 col = mix(vec3(0.03, 0.92, 0.72), poleTint, 0.32);
        float alpha = pow(bandFade, 1.6) * shimmer * clamp(uIntensity, 0.2, 2.0) * (0.11 + 0.10 * zoomOut);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const groundOval = new THREE.Mesh(groundOvalGeo, groundOvalMat);
  groundOval.frustumCulled = false;
  groundOval.renderOrder = 3;
  group.add(groundOval);

  return {
    group,
    uniforms,
    setVisible: (visible: boolean) => {
      group.visible = visible;
    },
    setIntensity: (intensity: number) => {
      uniforms.uIntensity.value = THREE.MathUtils.clamp(intensity, 0.2, 2.0);
    },
    getIntensity: () => uniforms.uIntensity.value,
    dispose: () => {
      curtainGeo.dispose();
      curtainMat.dispose();
      groundOvalGeo.dispose();
      groundOvalMat.dispose();
    },
  };
}
