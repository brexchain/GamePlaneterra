export interface NasaLidarTileResult {
  tileUrl: string;
  z: number;
  tileX: number;
  tileY: number;
  localPxX: number;
  localPxY: number;
  minAlt: number;
  maxAlt: number;
  centerAlt: number;
  reliefSpan: number;
  /** Raw 256x256 bare-earth meter elevations for local 3D terrain & oblique LiDAR scenery */
  elev: Float32Array;
  /** 256x256 RGBA pixel buffer of bare-earth Local Relief Model (LRM) X-Ray render */
  rgba: Uint8ClampedArray;
}

const tileCache = new Map<string, { res: NasaLidarTileResult; elev: Float32Array }>();

/**
 * Fetches a real zoom-11 NASA SRTM / USGS 3DEP / ASTER Terrarium DEM tile (~76 m/px at equator)
 * from AWS Open Data (elevation-tiles-prod) and computes a bare-earth Local Relief Model (LRM)
 * + multi-angle X-Ray curvature image for archaeological / micro-topographic inspection.
 */
export async function fetchNasaLidarTileScan(
  lat: number,
  lon: number,
  z = 11
): Promise<NasaLidarTileResult> {
  const clampedLat = Math.max(-85.0, Math.min(85.0, lat));
  const normLon = ((((lon + 180) % 360) + 360) % 360) - 180;
  const n = 2 ** z;

  const fx = ((normLon + 180) / 360) * n;
  const latRad = (clampedLat * Math.PI) / 180;
  const fy =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;

  const tileX = Math.max(0, Math.min(n - 1, Math.floor(fx)));
  const tileY = Math.max(0, Math.min(n - 1, Math.floor(fy)));
  const localPxX = Math.max(0, Math.min(255, Math.floor((fx - tileX) * 256)));
  const localPxY = Math.max(0, Math.min(255, Math.floor((fy - tileY) * 256)));

  const key = `${z}/${tileX}/${tileY}`;
  const cached = tileCache.get(key);
  if (cached) {
    return {
      ...cached.res,
      localPxX,
      localPxY,
      centerAlt: cached.elev[localPxY * 256 + localPxX],
      elev: cached.elev,
    };
  }

  const hosts = [
    'https://s3.amazonaws.com/elevation-tiles-prod',
    'https://elevation-tiles-prod.s3.amazonaws.com',
  ];

  let bmp: ImageBitmap | null = null;
  let lastUrl = '';
  for (let i = 0; i < hosts.length; i++) {
    const url = `${hosts[i]}/terrarium/${z}/${tileX}/${tileY}.png`;
    lastUrl = url;
    try {
      const resp = await fetch(url, { mode: 'cors' });
      if (!resp.ok) continue;
      bmp = await createImageBitmap(await resp.blob(), {
        colorSpaceConversion: 'none',
        premultiplyAlpha: 'none',
      });
      break;
    } catch {
      // try fallback host
    }
  }

  if (!bmp) {
    throw new Error(`Could not fetch NASA Terrarium DEM tile (${key})`);
  }

  const W = 256;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = W;
  const ctx = cv.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(bmp, 0, 0, W, W);
  bmp.close();

  const raw = ctx.getImageData(0, 0, W, W).data;
  const elev = new Float32Array(W * W);
  let minAlt = 1e9;
  let maxAlt = -1e9;

  for (let i = 0; i < W * W; i++) {
    const h = raw[i * 4] * 256 + raw[i * 4 + 1] + raw[i * 4 + 2] / 256 - 32768;
    elev[i] = h;
    if (h < minAlt) minAlt = h;
    if (h > maxAlt) maxAlt = h;
  }

  // Compute separable 9x9 box-smoothed regional terrain surface for Local Relief Model (LRM = h - smooth)
  const tmp = new Float32Array(W * W);
  const smooth = new Float32Array(W * W);
  const R = 4;

  for (let y = 0; y < W; y++) {
    for (let x = 0; x < W; x++) {
      let sum = 0;
      let cnt = 0;
      for (let dx = -R; dx <= R; dx++) {
        const xx = Math.max(0, Math.min(W - 1, x + dx));
        sum += elev[y * W + xx];
        cnt++;
      }
      tmp[y * W + x] = sum / cnt;
    }
  }
  for (let y = 0; y < W; y++) {
    for (let x = 0; x < W; x++) {
      let sum = 0;
      let cnt = 0;
      for (let dy = -R; dy <= R; dy++) {
        const yy = Math.max(0, Math.min(W - 1, y + dy));
        sum += tmp[yy * W + x];
        cnt++;
      }
      smooth[y * W + x] = sum / cnt;
    }
  }

  const lrm = new Float32Array(W * W);
  let absSum = 0;
  for (let i = 0; i < W * W; i++) {
    const d = elev[i] - smooth[i];
    lrm[i] = d;
    absSum += Math.abs(d);
  }
  const lrmScale = Math.max(3.5, (absSum / (W * W)) * 3.2);
  const altSpan = Math.max(1, maxAlt - minAlt);

  const rgba = new Uint8ClampedArray(W * W * 4);
  for (let y = 0; y < W; y++) {
    for (let x = 0; x < W; x++) {
      const idx = y * W + x;
      const h = elev[idx];
      const xm = elev[y * W + Math.max(0, x - 1)];
      const xp = elev[y * W + Math.min(W - 1, x + 1)];
      const ym = elev[Math.max(0, y - 1) * W + x];
      const yp = elev[Math.min(W - 1, y + 1) * W + x];

      const gx = (xp - xm) * 0.5;
      const gy = (yp - ym) * 0.5;
      const slope = Math.hypot(gx, gy);
      const shade = Math.max(0.25, Math.min(1.4, 0.72 + (-gx * 0.45 - gy * 0.45) / (lrmScale * 0.65)));

      const relNorm = Math.max(-1, Math.min(1, lrm[idx] / lrmScale));
      const hNorm = (h - minAlt) / altSpan;
      const ridge = Math.max(0, relNorm);
      const trench = Math.max(0, -relNorm);
      const edge = Math.min(1, slope / (lrmScale * 0.7));

      // Super X-Ray palette: deep obsidian basins, laser-cyan flats, bone-white & amber bare-earth mounds
      let rC = 5 + 16 * hNorm + 40 * ridge + 185 * Math.pow(ridge, 1.8) + 120 * edge * ridge;
      let gC = 14 + 95 * hNorm + 160 * ridge + 70 * edge - 30 * trench;
      let bC = 28 + 145 * hNorm + 125 * ridge + 65 * edge + 40 * trench;

      if (h <= 0) {
        rC = 4 + 12 * edge;
        gC = 18 + 45 * edge;
        bC = 42 + 65 * edge;
      }

      // Crisp contour lines every 25 m (or tighter on flat basins)
      const cStep = altSpan < 200 ? 10 : altSpan < 800 ? 25 : 75;
      const cPhase = Math.abs((((h / cStep) % 1) + 1) % 1 - 0.5);
      if (cPhase > 0.44 && h > 0) {
        rC += 34;
        gC += 52;
        bC += 56;
      }

      const o = idx * 4;
      rgba[o] = Math.max(0, Math.min(255, Math.round(rC * shade)));
      rgba[o + 1] = Math.max(0, Math.min(255, Math.round(gC * shade)));
      rgba[o + 2] = Math.max(0, Math.min(255, Math.round(bC * shade)));
      rgba[o + 3] = 255;
    }
  }

  const res: NasaLidarTileResult = {
    tileUrl: lastUrl,
    z,
    tileX,
    tileY,
    localPxX,
    localPxY,
    minAlt,
    maxAlt,
    centerAlt: elev[localPxY * W + localPxX],
    reliefSpan: maxAlt - minAlt,
    elev,
    rgba,
  };
  tileCache.set(key, { res, elev });
  return res;
}
