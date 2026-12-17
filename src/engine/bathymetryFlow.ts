import * as THREE from 'three';
import { MagneticFlowMode } from '../types/earth';
import { DISK_RAD, RAD_DEG } from './astronomy';

interface OceanFlowPath {
  waypoints: Array<[number, number]>; // [lon, lat]
}

// Curated global deep ocean trenches, hadal troughs, and counter-flowing abyssal basin ridges
const OCEAN_TRENCH_PATHS: OceanFlowPath[] = [
  // West Pacific Hadal Trench Chain (Aleutian -> Kuril -> Japan -> Izu -> Mariana -> Yap -> Philippine)
  {
    waypoints: [
      [-168, 52.5],
      [-178, 50.8],
      [168, 52.0],
      [158, 49.0],
      [152, 45.0],
      [145.5, 39.5],
      [142.8, 36.0],
      [142.8, 29.5],
      [144.8, 22.0],
      [145.5, 16.0],
      [142.2, 11.37],
      [136.0, 7.5],
    ],
  },
  // Philippine -> Banda -> Java/Sunda Hadal Corridor
  {
    waypoints: [
      [127.5, 15.0],
      [126.6, 10.4],
      [128.0, 4.0],
      [131.6, -5.0],
      [122.0, -9.5],
      [110.0, -10.5],
      [101.0, -6.5],
      [94.5, 2.0],
      [92.0, 10.0],
    ],
  },
  // Tonga -> Kermadec -> Macquarie Deep Trench Spine
  {
    waypoints: [
      [-172.0, -15.5],
      [-174.72, -23.26],
      [-177.3, -31.9],
      [-179.0, -37.5],
      [172.0, -47.0],
      [162.0, -54.0],
    ],
  },
  // East Pacific Peru-Chile & Middle America Trenches
  {
    waypoints: [
      [-105.0, 19.0],
      [-94.0, 14.0],
      [-85.0, 8.5],
      [-81.5, -4.0],
      [-78.0, -12.5],
      [-73.0, -19.5],
      [-71.4, -23.3],
      [-72.0, -33.0],
      [-75.5, -44.0],
    ],
  },
  // Atlantic Trench & Mid-Atlantic Ridge Spine (Reykjanes -> Azores -> Romanche -> South Sandwich)
  {
    waypoints: [
      [-28.0, 62.0],
      [-33.0, 52.0],
      [-30.0, 38.0],
      [-41.0, 22.0],
      [-45.0, 10.0],
      [-18.0, -0.3],
      [-13.5, -15.0],
      [-14.5, -35.0],
      [-26.0, -55.5],
      [-28.5, -60.5],
    ],
  },
  // Caribbean Puerto Rico & Cayman Trough intersecting Atlantic
  {
    waypoints: [
      [-87.0, 17.5],
      [-80.0, 19.4],
      [-72.0, 19.8],
      [-66.5, 19.6],
      [-59.0, 17.5],
      [-48.0, 15.0],
      [-35.0, 14.0],
    ],
  },
  // North Pacific Abyssal Cross-Current (intersects Kuril, Mariana & Hawaii)
  {
    waypoints: [
      [134.0, 26.0],
      [142.8, 29.5],
      [160.0, 27.0],
      [-175.0, 24.0],
      [-155.0, 20.0],
      [-132.0, 16.0],
      [-106.0, 18.0],
    ],
  },
  // Equatorial Pacific Deep Fracture Crossing Tonga & East Pacific
  {
    waypoints: [
      [145.0, -2.0],
      [168.0, -4.5],
      [-174.0, -7.0],
      [-145.0, -6.0],
      [-110.0, -4.0],
      [-82.0, -4.5],
    ],
  },
  // Indian Ocean Triple Junction -> Ninety East Ridge -> Wharton Basin
  {
    waypoints: [
      [50.0, 12.0],
      [60.0, 3.0],
      [68.0, -16.0],
      [70.0, -26.0],
      [88.0, -22.0],
      [90.0, -5.0],
      [90.0, 12.0],
    ],
  },
  // Java Trench to Southwest Indian Abyssal Link
  {
    waypoints: [
      [115.0, -14.0],
      [105.0, -16.0],
      [88.0, -22.0],
      [68.0, -28.0],
      [42.0, -40.0],
      [18.0, -48.0],
      [-12.0, -54.0],
      [-26.0, -55.5],
    ],
  },
  // Southern Ocean Circum-Antarctic Abyssal Ring
  {
    waypoints: [
      [-65.0, -58.0],
      [-26.0, -56.5],
      [25.0, -57.0],
      [80.0, -59.0],
      [140.0, -58.0],
      [-170.0, -56.0],
      [-115.0, -57.5],
      [-65.0, -58.0],
    ],
  },
  // Arctic Molloy Hole & Nansen/Gakkel Basin
  {
    waypoints: [
      [-12.0, 76.0],
      [2.8, 79.1],
      [25.0, 82.0],
      [65.0, 83.5],
      [115.0, 81.0],
      [160.0, 76.0],
    ],
  },
];

const CURVE_SAMPLES = 256;

export interface BathymetryFlowSystem {
  dots: THREE.Points;
  lines: THREE.LineSegments;
  uniforms: {
    uTime: { value: number };
    uDir: { value: number };
    uFlowMode: { value: number };
    uK: { value: number };
    uYoff: { value: number };
    uHS: { value: number };
    uNormalOffset: { value: number };
    uPixelRatio: { value: number };
    uCamDist: { value: number };
  };
  rebuildDepths: (sampleAltM: (lon: number, lat: number) => number) => void;
  setFlowMode: (mode: MagneticFlowMode) => void;
  dispose: () => void;
}

export function createBathymetryFlowSystem(
  initialSampleAltM: (lon: number, lat: number) => number,
  skipInitialBuild = false
): BathymetryFlowSystem {
  const uniforms = {
    uTime: { value: 0 },
    uDir: { value: 1 },
    uFlowMode: { value: 0 },
    uK: { value: 0 },
    uYoff: { value: 0 },
    uHS: { value: 500 / 20015 },
    uNormalOffset: { value: -4.2 },
    uPixelRatio: { value: 1 },
    uCamDist: { value: 1900 },
  };

  let curTex: THREE.DataTexture | null = null;
  let curDotGeo: THREE.BufferGeometry | null = null;
  let curLineGeo: THREE.BufferGeometry | null = null;

  const sampleCurveGLSL = `
    vec4 sampleCurve(sampler2D tex, float t, float rowV) {
      float s = clamp(t, 0.0, 1.0) * 255.0;
      float i0 = floor(s);
      float i1 = min(255.0, i0 + 1.0);
      float f = s - i0;
      vec4 p0 = texture2D(tex, vec2((i0 + 0.5) / 256.0, rowV));
      vec4 p1 = texture2D(tex, vec2((i1 + 0.5) / 256.0, rowV));
      return mix(p0, p1, f);
    }

    vec3 morphSea(float s, float lonRad, float hh) {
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
  `;

  const dotMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uDir: uniforms.uDir,
      uFlowMode: uniforms.uFlowMode,
      uK: uniforms.uK,
      uYoff: uniforms.uYoff,
      uHS: uniforms.uHS,
      uNormalOffset: uniforms.uNormalOffset,
      uPixelRatio: uniforms.uPixelRatio,
      uCamDist: uniforms.uCamDist,
      uCurveTex: { value: null },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform sampler2D uCurveTex;
      uniform float uTime, uDir, uFlowMode, uK, uYoff, uHS, uNormalOffset, uPixelRatio, uCamDist;
      attribute float aSeedT;
      attribute float aRow;
      attribute float aClosed;
      attribute float aSpeed;
      attribute float aStream;
      attribute float aPairFreq;
      varying float vDepthNorm, vPol, vEdgeFade, vPulse, vCollide;

      ${sampleCurveGLSL}

      void main() {
        float dirStream = uDir * aStream;
        float t;
        float polSign;
        float phaseShift;
        if (uFlowMode < 0.5) {
          phaseShift = uTime * 0.22 * aSpeed;
          t = fract(aSeedT + phaseShift * dirStream);
          polSign = dirStream;
          vPulse = 0.78 + 0.22 * sin(t * 18.84955 - uTime * 3.2 * dirStream);
        } else {
          float omega = 2.6;
          float osc = sin(uTime * omega);
          float vel = cos(uTime * omega);
          float amp = clamp(0.16 * aSpeed, 0.06, 0.24);
          phaseShift = amp * osc;
          t = fract(aSeedT + phaseShift * dirStream);
          polSign = dirStream * vel;
          vPulse = 0.70 + 0.30 * abs(vel);
        }

        // Exact collision phase when opposing +1 (Blue) and -1 (Red) trains cross along the same trench
        float crossWave = abs(sin(3.14159265 * aPairFreq * abs(phaseShift)));
        vCollide = pow(crossWave, 6.0);

        vec4 cur = sampleCurve(uCurveTex, t, aRow);
        // Unpack: x = s_disk, y = lonRad, z = altMeters, w = depthNorm
        vec3 p3 = morphSea(cur.x, cur.y, cur.z * uHS + uNormalOffset);

        vPol = clamp(polSign, -1.0, 1.0);
        vDepthNorm = cur.w;
        vEdgeFade = aClosed > 0.5 ? 1.0 : smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(0.94, 1.0, t));

        vec4 mvPosition = modelViewMatrix * vec4(p3, 1.0);
        float zoomOut = smoothstep(1050.0, 2200.0, uCamDist);
        float sizeBase = mix(1700.0, 3100.0, cur.w) * (1.0 + 0.38 * vCollide) * (1.0 + 1.45 * zoomOut);
        float minPx = 1.15 + 2.8 * zoomOut;
        float maxPx = 5.6 + 8.5 * zoomOut;
        gl_PointSize = clamp((sizeBase * uPixelRatio) / max(-mvPosition.z, 120.0), minPx, maxPx);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying float vDepthNorm, vPol, vEdgeFade, vPulse, vCollide;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float r = length(c) * 2.0;
        if (r > 1.0) discard;

        float core = exp(-r * r * 4.5);
        float halo = smoothstep(1.0, 0.12, r) * 0.56;
        float shape = max(core, halo);

        vec3 northBlue = vec3(0.20, 0.76, 1.00);
        vec3 southRed = vec3(1.00, 0.28, 0.32);

        float t = smoothstep(-0.35, 0.35, vPol);
        vec3 polColor = mix(southRed, northBlue, t);
        // Flash pure white where Red and Blue dots collide / intersect
        polColor = mix(polColor, vec3(1.0), clamp(vCollide * 0.92 + core * 0.36, 0.0, 1.0));

        float alpha = shape * vEdgeFade * mix(0.52, 0.98, vDepthNorm) * vPulse;
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(polColor, alpha);
      }
    `,
  });

  const lineMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uDir: uniforms.uDir,
      uK: uniforms.uK,
      uYoff: uniforms.uYoff,
      uHS: uniforms.uHS,
      uNormalOffset: uniforms.uNormalOffset,
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    vertexShader: `
      uniform float uK, uYoff, uHS, uNormalOffset;
      attribute float aS;
      attribute float aDepthNorm;
      attribute float aPol;
      attribute float aSDisk;
      attribute float aLonRad;
      attribute float aAltM;
      varying float vS, vDepthNorm, vPol;

      vec3 morphSea(float s, float lonRad, float hh) {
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
        vS = aS;
        vDepthNorm = aDepthNorm;
        vPol = aPol;
        vec3 p3 = morphSea(aSDisk, aLonRad, aAltM * uHS + uNormalOffset);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p3, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uDir;
      varying float vS, vDepthNorm, vPol;
      void main() {
        float pulse = 0.55 + 0.45 * sin(vS * 0.02 - uTime * 2.5 * uDir);
        float p = vPol * uDir;
        vec3 blueCol = vec3(0.22, 0.72, 1.00);
        vec3 midWhite = vec3(0.92, 0.96, 1.00);
        vec3 redCol = vec3(0.98, 0.28, 0.30);
        float t = smoothstep(-0.35, 0.35, p);
        vec3 col = mix(redCol, blueCol, t);
        float mid = 1.0 - smoothstep(0.0, 0.24, abs(p));
        col = mix(col, midWhite, mid * 0.55);
        float alpha = mix(0.32, 0.78, vDepthNorm) * (0.62 + 0.38 * pulse);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const dots = new THREE.Points(new THREE.BufferGeometry(), dotMat);
  dots.frustumCulled = false;
  dots.visible = false;
  dots.renderOrder = 4;

  const lines = new THREE.LineSegments(new THREE.BufferGeometry(), lineMat);
  lines.frustumCulled = false;
  lines.visible = false;
  lines.renderOrder = 3;

  const buildBundle = (sampleAltM: (lon: number, lat: number) => number) => {
    const numCurves = OCEAN_TRENCH_PATHS.length;
    const texData = new Float32Array(CURVE_SAMPLES * numCurves * 4);

    const pos: number[] = [];
    const aSeedT: number[] = [];
    const aRow: number[] = [];
    const aClosed: number[] = [];
    const aSpeed: number[] = [];
    const aStream: number[] = [];
    const aPairFreq: number[] = [];

    const linePos: number[] = [];
    const lineS: number[] = [];
    const lineDepthNorm: number[] = [];
    const linePol: number[] = [];
    const lineSDisk: number[] = [];
    const lineLonRad: number[] = [];
    const lineAltM: number[] = [];
    const lineIdx: number[] = [];
    let lineBase = 0;

    for (let row = 0; row < numCurves; row++) {
      const wps = OCEAN_TRENCH_PATHS[row].waypoints;
      const first = wps[0];
      const last = wps[wps.length - 1];
      const closed = Math.hypot(first[0] - last[0], first[1] - last[1]) < 1.5;

      // Dense interpolate waypoints along disk-friendly coordinates (handling antimeridian shortest delta)
      const densePts: Array<{
        sDisk: number;
        lonRad: number;
        altM: number;
        depthNorm: number;
        arcS: number;
      }> = [];

      const subSteps = 22;
      let totalS = 0;
      for (let i = 0; i < wps.length - 1; i++) {
        const [lon0, lat0] = wps[i];
        let [lon1, lat1] = wps[i + 1];
        const dLon = ((((lon1 - lon0) % 360) + 540) % 360) - 180;
        lon1 = lon0 + dLon;

        for (let k = 0; k < (i === wps.length - 2 ? subSteps + 1 : subSteps); k++) {
          const u = k / subSteps;
          const lon = lon0 + (lon1 - lon0) * u;
          const lat = lat0 + (lat1 - lat0) * u;
          const sDisk = ((90 - lat) / 180) * DISK_RAD;
          const lonRad = lon * RAD_DEG;
          const rawAlt = sampleAltM(lon, lat);
          // Clamp sea-depth flow strictly to underwater trenches & basins
          const altM = Number.isFinite(rawAlt) ? Math.min(-350, rawAlt) : -3500;
          const depthNorm = Math.max(0.15, Math.min(1.0, Math.abs(altM) / 10500));
          if (densePts.length > 0) {
            const prev = densePts[densePts.length - 1];
            const px = sDisk * Math.sin(lonRad);
            const pz = sDisk * Math.cos(lonRad);
            const qx = prev.sDisk * Math.sin(prev.lonRad);
            const qz = prev.sDisk * Math.cos(prev.lonRad);
            totalS += Math.hypot(px - qx, pz - qz);
          }
          densePts.push({ sDisk, lonRad, altM, depthNorm, arcS: totalS });
        }
      }

      const rowBase = row * CURVE_SAMPLES * 4;
      let segIdx = 0;
      for (let k = 0; k < CURVE_SAMPLES; k++) {
        const targetS = (k / (CURVE_SAMPLES - 1)) * Math.max(1, totalS);
        while (segIdx < densePts.length - 2 && densePts[segIdx + 1].arcS < targetS) {
          segIdx++;
        }
        const p0 = densePts[segIdx];
        const p1 = densePts[segIdx + 1];
        const f = p1.arcS > p0.arcS ? (targetS - p0.arcS) / (p1.arcS - p0.arcS) : 0;
        const sDisk = p0.sDisk + (p1.sDisk - p0.sDisk) * f;
        // Shortest wrap for lonRad lerp
        const lonRad = p0.lonRad + (p1.lonRad - p0.lonRad) * f;
        const altM = p0.altM + (p1.altM - p0.altM) * f;
        const depthNorm = p0.depthNorm + (p1.depthNorm - p0.depthNorm) * f;

        const o = rowBase + k * 4;
        texData[o] = sDisk;
        texData[o + 1] = lonRad;
        texData[o + 2] = altM;
        texData[o + 3] = depthNorm;
      }

      for (let i = 0; i < densePts.length; i++) {
        const pt = densePts[i];
        const tNorm = pt.arcS / Math.max(1, totalS);
        const pol = closed ? Math.sin(tNorm * Math.PI * 2) : 1 - 2 * tNorm;
        linePos.push(pt.sDisk * Math.sin(pt.lonRad), 0, pt.sDisk * Math.cos(pt.lonRad));
        lineS.push(pt.arcS);
        lineDepthNorm.push(pt.depthNorm);
        linePol.push(pol);
        lineSDisk.push(pt.sDisk);
        lineLonRad.push(pt.lonRad);
        lineAltM.push(pt.altM);
        if (i > 0) lineIdx.push(lineBase + i - 1, lineBase + i);
      }
      lineBase += densePts.length;

      const rowV = (row + 0.5) / numCurves;
      const rawDots = Math.max(20, Math.min(84, Math.round(totalS / 15)));
      const numDots = Math.max(8, Math.round(rawDots / 2) * 2);
      const speedNorm = Math.max(0.28, Math.min(2.0, 210 / Math.max(totalS, 120)));

      for (let d = 0; d < numDots; d++) {
        const t = d / numDots;
        const sIdx = Math.min(CURVE_SAMPLES - 1, Math.floor(t * (CURVE_SAMPLES - 1)));
        const o = rowBase + sIdx * 4;
        pos.push(
          texData[o] * Math.sin(texData[o + 1]),
          0,
          texData[o] * Math.cos(texData[o + 1])
        );
        aSeedT.push(t);
        aRow.push(rowV);
        aClosed.push(closed ? 1.0 : 0.0);
        aSpeed.push(speedNorm);
        // Alternating counter-flowing Blue (+1) and Red (-1) deep trench streams
        aStream.push(d % 2 === 0 ? 1.0 : -1.0);
        aPairFreq.push(numDots * 0.5);
      }
    }

    const nextTex = new THREE.DataTexture(
      texData,
      CURVE_SAMPLES,
      numCurves,
      THREE.RGBAFormat,
      THREE.FloatType
    );
    nextTex.minFilter = THREE.NearestFilter;
    nextTex.magFilter = THREE.NearestFilter;
    nextTex.wrapS = THREE.ClampToEdgeWrapping;
    nextTex.wrapT = THREE.ClampToEdgeWrapping;
    nextTex.needsUpdate = true;

    const nextDotGeo = new THREE.BufferGeometry();
    nextDotGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    nextDotGeo.setAttribute('aSeedT', new THREE.Float32BufferAttribute(aSeedT, 1));
    nextDotGeo.setAttribute('aRow', new THREE.Float32BufferAttribute(aRow, 1));
    nextDotGeo.setAttribute('aClosed', new THREE.Float32BufferAttribute(aClosed, 1));
    nextDotGeo.setAttribute('aSpeed', new THREE.Float32BufferAttribute(aSpeed, 1));
    nextDotGeo.setAttribute('aStream', new THREE.Float32BufferAttribute(aStream, 1));
    nextDotGeo.setAttribute('aPairFreq', new THREE.Float32BufferAttribute(aPairFreq, 1));

    const nextLineGeo = new THREE.BufferGeometry();
    nextLineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3));
    nextLineGeo.setAttribute('aS', new THREE.Float32BufferAttribute(lineS, 1));
    nextLineGeo.setAttribute('aDepthNorm', new THREE.Float32BufferAttribute(lineDepthNorm, 1));
    nextLineGeo.setAttribute('aPol', new THREE.Float32BufferAttribute(linePol, 1));
    nextLineGeo.setAttribute('aSDisk', new THREE.Float32BufferAttribute(lineSDisk, 1));
    nextLineGeo.setAttribute('aLonRad', new THREE.Float32BufferAttribute(lineLonRad, 1));
    nextLineGeo.setAttribute('aAltM', new THREE.Float32BufferAttribute(lineAltM, 1));
    nextLineGeo.setIndex(new THREE.Uint32BufferAttribute(lineIdx, 1));

    curTex?.dispose();
    curDotGeo?.dispose();
    curLineGeo?.dispose();

    curTex = nextTex;
    curDotGeo = nextDotGeo;
    curLineGeo = nextLineGeo;

    dotMat.uniforms.uCurveTex.value = nextTex;
    dots.geometry = nextDotGeo;
    lines.geometry = nextLineGeo;
  };

  if (!skipInitialBuild) {
    buildBundle(initialSampleAltM);
  }

  return {
    dots,
    lines,
    uniforms,
    rebuildDepths: (fn) => buildBundle(fn),
    setFlowMode: (mode) => {
      uniforms.uFlowMode.value = mode === 'ac' ? 1 : 0;
    },
    dispose: () => {
      curTex?.dispose();
      curDotGeo?.dispose();
      curLineGeo?.dispose();
      dotMat.dispose();
      lineMat.dispose();
    },
  };
}
