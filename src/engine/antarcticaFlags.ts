import * as THREE from 'three';

export interface CountryFlagBundle {
  key: string;
  bannerTex: THREE.CanvasTexture;
  ballTex: THREE.CanvasTexture;
  dataUrl: string;
}

export function normalizeFlagCountryKey(country: string): string {
  const c = country.trim().toLowerCase();
  if (c.includes('united states')) return 'USA';
  if (c.includes('russia')) return 'Russia';
  if (c.includes('united kingdom')) return 'UK';
  if (c.includes('france') && c.includes('italy')) return 'France & Italy';
  if (c.includes('france')) return 'France';
  if (c.includes('italy')) return 'Italy';
  if (c.includes('germany')) return 'Germany';
  if (c.includes('norway')) return 'Norway';
  if (c.includes('china')) return 'China';
  if (c.includes('australia')) return 'Australia';
  if (c.includes('new zealand')) return 'New Zealand';
  if (c.includes('japan')) return 'Japan';
  if (c.includes('korea')) return 'South Korea';
  if (c.includes('argentina')) return 'Argentina';
  if (c.includes('chile')) return 'Chile';
  if (c.includes('india')) return 'India';
  if (c.includes('south africa')) return 'South Africa';
  if (c.includes('ukraine')) return 'Ukraine';
  if (c.includes('brazil')) return 'Brazil';
  return country;
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 5,
  rotRad = -Math.PI / 2
) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rotRad + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function drawUnionJack(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  ctx.fillStyle = '#012169';
  ctx.fillRect(x, y, w, h);

  // White saltire
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2, h * 0.2);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y + h);
  ctx.moveTo(x + w, y);
  ctx.lineTo(x, y + h);
  ctx.stroke();

  // Red inner saltire
  ctx.strokeStyle = '#c8102e';
  ctx.lineWidth = Math.max(1.2, h * 0.09);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y + h);
  ctx.moveTo(x + w, y);
  ctx.lineTo(x, y + h);
  ctx.stroke();

  // White St George cross fimbriation
  ctx.fillStyle = '#ffffff';
  const cw = w * 0.28;
  const ch = h * 0.3;
  ctx.fillRect(x + (w - cw) * 0.5, y, cw, h);
  ctx.fillRect(x, y + (h - ch) * 0.5, w, ch);

  // Red St George cross
  ctx.fillStyle = '#c8102e';
  const rcw = w * 0.17;
  const rch = h * 0.19;
  ctx.fillRect(x + (w - rcw) * 0.5, y, rcw, h);
  ctx.fillRect(x, y + (h - rch) * 0.5, w, rch);

  ctx.restore();
}

function drawFlagGraphic(ctx: CanvasRenderingContext2D, key: string, w: number, h: number) {
  ctx.clearRect(0, 0, w, h);

  switch (key) {
    case 'USA': {
      const stripes = 13;
      const sh = h / stripes;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#b22234' : '#ffffff';
        ctx.fillRect(0, i * sh, w, sh + 0.6);
      }
      const cw = w * 0.44;
      const ch = sh * 7;
      ctx.fillStyle = '#3c3b6e';
      ctx.fillRect(0, 0, cw, ch);
      ctx.fillStyle = '#ffffff';
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 6; col++) {
          const sx = ((col + 0.5 + (row % 2 === 1 ? 0.35 : 0)) / 6.3) * cw;
          const sy = ((row + 0.65) / 5.3) * ch;
          if (sx < cw - 2) {
            drawStar(ctx, sx, sy, Math.max(1.4, w * 0.017), Math.max(0.6, w * 0.007));
          }
        }
      }
      break;
    }

    case 'Russia': {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h / 3 + 0.5);
      ctx.fillStyle = '#0039a6';
      ctx.fillRect(0, h / 3, w, h / 3 + 0.5);
      ctx.fillStyle = '#d52b1e';
      ctx.fillRect(0, (h * 2) / 3, w, h / 3 + 0.5);
      break;
    }

    case 'UK': {
      drawUnionJack(ctx, 0, 0, w, h);
      break;
    }

    case 'France': {
      ctx.fillStyle = '#0055a4';
      ctx.fillRect(0, 0, w / 3 + 0.5, h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(w / 3, 0, w / 3 + 0.5, h);
      ctx.fillStyle = '#ef4135';
      ctx.fillRect((w * 2) / 3, 0, w / 3 + 0.5, h);
      break;
    }

    case 'Italy': {
      ctx.fillStyle = '#009246';
      ctx.fillRect(0, 0, w / 3 + 0.5, h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(w / 3, 0, w / 3 + 0.5, h);
      ctx.fillStyle = '#ce2b37';
      ctx.fillRect((w * 2) / 3, 0, w / 3 + 0.5, h);
      break;
    }

    case 'France & Italy': {
      const half = w * 0.5;
      // Left half: France
      ctx.fillStyle = '#0055a4';
      ctx.fillRect(0, 0, half / 3 + 0.5, h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(half / 3, 0, half / 3 + 0.5, h);
      ctx.fillStyle = '#ef4135';
      ctx.fillRect((half * 2) / 3, 0, half / 3 + 0.5, h);
      // Right half: Italy
      ctx.fillStyle = '#009246';
      ctx.fillRect(half, 0, half / 3 + 0.5, h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(half + half / 3, 0, half / 3 + 0.5, h);
      ctx.fillStyle = '#ce2b37';
      ctx.fillRect(half + (half * 2) / 3, 0, half / 3 + 0.5, h);
      // Gold joint divider
      ctx.fillStyle = '#facc15';
      ctx.fillRect(half - 1, 0, 2, h);
      break;
    }

    case 'Germany': {
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, w, h / 3 + 0.5);
      ctx.fillStyle = '#dd0000';
      ctx.fillRect(0, h / 3, w, h / 3 + 0.5);
      ctx.fillStyle = '#ffce00';
      ctx.fillRect(0, (h * 2) / 3, w, h / 3 + 0.5);
      break;
    }

    case 'Norway': {
      ctx.fillStyle = '#ba0c2f';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(w * 0.27, 0, w * 0.17, h);
      ctx.fillRect(0, h * 0.37, w, h * 0.26);
      ctx.fillStyle = '#00205b';
      ctx.fillRect(w * 0.31, 0, w * 0.09, h);
      ctx.fillRect(0, h * 0.43, w, h * 0.14);
      break;
    }

    case 'China': {
      ctx.fillStyle = '#de2910';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffde00';
      drawStar(ctx, w * 0.17, h * 0.26, h * 0.13, h * 0.052);
      const pts: Array<[number, number, number]> = [
        [0.32, 0.12, -0.4],
        [0.38, 0.22, -0.9],
        [0.38, 0.35, -1.4],
        [0.32, 0.45, -1.9],
      ];
      for (const [fx, fy, rot] of pts) {
        drawStar(ctx, w * fx, h * fy, h * 0.045, h * 0.018, 5, rot);
      }
      break;
    }

    case 'Australia': {
      ctx.fillStyle = '#00008b';
      ctx.fillRect(0, 0, w, h);
      drawUnionJack(ctx, 0, 0, w * 0.5, h * 0.5);
      ctx.fillStyle = '#ffffff';
      drawStar(ctx, w * 0.25, h * 0.74, h * 0.12, h * 0.05, 7);
      const cross: Array<[number, number, number]> = [
        [0.75, 0.2, 0.055],
        [0.64, 0.42, 0.052],
        [0.86, 0.38, 0.052],
        [0.75, 0.8, 0.055],
        [0.81, 0.56, 0.036],
      ];
      for (const [fx, fy, sz] of cross) {
        drawStar(ctx, w * fx, h * fy, h * sz, h * sz * 0.42, 7);
      }
      break;
    }

    case 'New Zealand': {
      ctx.fillStyle = '#00247d';
      ctx.fillRect(0, 0, w, h);
      drawUnionJack(ctx, 0, 0, w * 0.5, h * 0.5);
      const nzStars: Array<[number, number, number]> = [
        [0.75, 0.2, 0.072],
        [0.64, 0.43, 0.065],
        [0.85, 0.39, 0.06],
        [0.75, 0.8, 0.078],
      ];
      for (const [fx, fy, sz] of nzStars) {
        ctx.fillStyle = '#ffffff';
        drawStar(ctx, w * fx, h * fy, h * sz, h * sz * 0.4);
        ctx.fillStyle = '#cc142b';
        drawStar(ctx, w * fx, h * fy, h * sz * 0.68, h * sz * 0.27);
      }
      break;
    }

    case 'Japan': {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#bc002d';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.5, h * 0.28, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'South Korea': {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      const cx = w * 0.5;
      const cy = h * 0.5;
      const r = h * 0.22;
      // Red top half
      ctx.fillStyle = '#cd2e3a';
      ctx.beginPath();
      ctx.arc(cx, cy, r, Math.PI, 0);
      ctx.fill();
      // Blue bottom half
      ctx.fillStyle = '#0047a0';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI);
      ctx.fill();
      // Swirl lobes
      ctx.fillStyle = '#cd2e3a';
      ctx.beginPath();
      ctx.arc(cx - r * 0.5, cy, r * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0047a0';
      ctx.beginPath();
      ctx.arc(cx + r * 0.5, cy, r * 0.5, 0, Math.PI * 2);
      ctx.fill();

      // Simplified black corner trigrams
      ctx.fillStyle = '#111827';
      const corners: Array<[number, number, number]> = [
        [w * 0.22, h * 0.24, -0.58],
        [w * 0.78, h * 0.24, 0.58],
        [w * 0.22, h * 0.76, 0.58],
        [w * 0.78, h * 0.76, -0.58],
      ];
      for (const [bx, by, ang] of corners) {
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(ang);
        const bw = w * 0.12;
        const bh = h * 0.04;
        ctx.fillRect(-bw * 0.5, -bh * 2.1, bw, bh);
        ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
        ctx.fillRect(-bw * 0.5, bh * 1.1, bw, bh);
        ctx.restore();
      }
      break;
    }

    case 'Argentina': {
      ctx.fillStyle = '#74acdf';
      ctx.fillRect(0, 0, w, h / 3 + 0.5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, h / 3, w, h / 3 + 0.5);
      ctx.fillStyle = '#74acdf';
      ctx.fillRect(0, (h * 2) / 3, w, h / 3 + 0.5);
      ctx.fillStyle = '#f6b40e';
      drawStar(ctx, w * 0.5, h * 0.5, h * 0.12, h * 0.065, 12);
      break;
    }

    case 'Chile': {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h * 0.5);
      ctx.fillStyle = '#d52b1e';
      ctx.fillRect(0, h * 0.5, w, h * 0.5);
      ctx.fillStyle = '#0039a6';
      ctx.fillRect(0, 0, w * 0.36, h * 0.5);
      ctx.fillStyle = '#ffffff';
      drawStar(ctx, w * 0.18, h * 0.25, h * 0.14, h * 0.055);
      break;
    }

    case 'India': {
      ctx.fillStyle = '#ff9933';
      ctx.fillRect(0, 0, w, h / 3 + 0.5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, h / 3, w, h / 3 + 0.5);
      ctx.fillStyle = '#138808';
      ctx.fillRect(0, (h * 2) / 3, w, h / 3 + 0.5);
      ctx.strokeStyle = '#000080';
      ctx.lineWidth = Math.max(1.5, h * 0.035);
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.5, h * 0.12, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'South Africa': {
      ctx.fillStyle = '#e03c31';
      ctx.fillRect(0, 0, w, h * 0.5);
      ctx.fillStyle = '#001489';
      ctx.fillRect(0, h * 0.5, w, h * 0.5);

      // White border for Y
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = h * 0.34;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w * 0.44, h * 0.5);
      ctx.lineTo(0, h);
      ctx.moveTo(w * 0.44, h * 0.5);
      ctx.lineTo(w, h * 0.5);
      ctx.stroke();

      // Green Y
      ctx.strokeStyle = '#007749';
      ctx.lineWidth = h * 0.21;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w * 0.44, h * 0.5);
      ctx.lineTo(0, h);
      ctx.moveTo(w * 0.44, h * 0.5);
      ctx.lineTo(w, h * 0.5);
      ctx.stroke();

      // Yellow-bordered black hoist triangle
      ctx.fillStyle = '#ffb81c';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.1);
      ctx.lineTo(w * 0.3, h * 0.5);
      ctx.lineTo(0, h * 0.9);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.2);
      ctx.lineTo(w * 0.22, h * 0.5);
      ctx.lineTo(0, h * 0.8);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'Ukraine': {
      ctx.fillStyle = '#0057b7';
      ctx.fillRect(0, 0, w, h * 0.5 + 0.5);
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(0, h * 0.5, w, h * 0.5 + 0.5);
      break;
    }

    case 'Brazil': {
      ctx.fillStyle = '#009c3b';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffdf00';
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h * 0.13);
      ctx.lineTo(w * 0.88, h * 0.5);
      ctx.lineTo(w * 0.5, h * 0.87);
      ctx.lineTo(w * 0.12, h * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#002776';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.5, h * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.5, h * 0.045);
      ctx.beginPath();
      ctx.moveTo(w * 0.36, h * 0.45);
      ctx.quadraticCurveTo(w * 0.5, h * 0.54, w * 0.64, h * 0.52);
      ctx.stroke();
      break;
    }

    default: {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, 0, w, h);
      break;
    }
  }

  // Subtle fabric border & weave sheen
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = Math.max(1, h * 0.02);
  ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
}

/**
 * Draws an equirectangular flag-colors band texture for the pin finial ball so
 * every nation stays immediately distinguishable in 3D from all orbit angles.
 */
function drawBallFlagPattern(ctx: CanvasRenderingContext2D, key: string, w: number, h: number) {
  ctx.clearRect(0, 0, w, h);
  switch (key) {
    case 'USA': {
      // Blue star crown + red/white stripes below
      ctx.fillStyle = '#3c3b6e';
      ctx.fillRect(0, 0, w, h * 0.42);
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(((i + 0.4) / 6) * w, h * 0.16, 2.2, 2.2);
      }
      for (let s = 0; s < 4; s++) {
        ctx.fillStyle = s % 2 === 0 ? '#b22234' : '#ffffff';
        ctx.fillRect(0, h * 0.42 + s * ((h * 0.58) / 4), w, (h * 0.58) / 4 + 0.6);
      }
      break;
    }
    case 'UK': {
      drawUnionJack(ctx, 0, 0, w * 0.5, h);
      drawUnionJack(ctx, w * 0.5, 0, w * 0.5, h);
      break;
    }
    case 'France': {
      for (let rep = 0; rep < 2; rep++) {
        const ox = rep * (w * 0.5);
        const bw = w * 0.5;
        ctx.fillStyle = '#0055a4';
        ctx.fillRect(ox, 0, bw / 3 + 0.6, h);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ox + bw / 3, 0, bw / 3 + 0.6, h);
        ctx.fillStyle = '#ef4135';
        ctx.fillRect(ox + (bw * 2) / 3, 0, bw / 3 + 0.6, h);
      }
      break;
    }
    case 'Italy': {
      for (let rep = 0; rep < 2; rep++) {
        const ox = rep * (w * 0.5);
        const bw = w * 0.5;
        ctx.fillStyle = '#009246';
        ctx.fillRect(ox, 0, bw / 3 + 0.6, h);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ox + bw / 3, 0, bw / 3 + 0.6, h);
        ctx.fillStyle = '#ce2b37';
        ctx.fillRect(ox + (bw * 2) / 3, 0, bw / 3 + 0.6, h);
      }
      break;
    }
    case 'Australia': {
      ctx.fillStyle = '#00008b';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, h * 0.42, w, h * 0.16);
      ctx.fillStyle = '#c8102e';
      ctx.fillRect(0, h * 0.46, w, h * 0.08);
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 4; i++) {
        drawStar(ctx, ((i + 0.5) / 4) * w, h * 0.22, 3.2, 1.4, 7);
      }
      break;
    }
    case 'New Zealand': {
      ctx.fillStyle = '#00247d';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 4; i++) {
        drawStar(ctx, ((i + 0.5) / 4) * w, h * 0.5, 4.2, 1.8);
        ctx.fillStyle = '#cc142b';
        drawStar(ctx, ((i + 0.5) / 4) * w, h * 0.5, 2.8, 1.2);
        ctx.fillStyle = '#ffffff';
      }
      break;
    }
    case 'Japan': {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#bc002d';
      ctx.fillRect(0, h * 0.28, w, h * 0.44);
      break;
    }
    case 'Brazil': {
      ctx.fillStyle = '#009c3b';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffdf00';
      ctx.fillRect(0, h * 0.26, w, h * 0.48);
      ctx.fillStyle = '#002776';
      ctx.fillRect(0, h * 0.38, w, h * 0.24);
      break;
    }
    case 'China': {
      ctx.fillStyle = '#de2910';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffde00';
      ctx.fillRect(0, h * 0.22, w, h * 0.2);
      for (let i = 0; i < 4; i++) {
        drawStar(ctx, ((i + 0.5) / 4) * w, h * 0.65, 3.2, 1.3);
      }
      break;
    }
    default: {
      drawFlagGraphic(ctx, key, w, h);
      break;
    }
  }
}

export function getCountryFlagBundle(
  country: string,
  cache: Map<string, CountryFlagBundle>
): CountryFlagBundle {
  const key = normalizeFlagCountryKey(country);
  const existing = cache.get(key);
  if (existing) return existing;

  const bannerCanvas = document.createElement('canvas');
  bannerCanvas.width = 128;
  bannerCanvas.height = 84;
  const bctx = bannerCanvas.getContext('2d');
  if (bctx) {
    drawFlagGraphic(bctx, key, bannerCanvas.width, bannerCanvas.height);
  }
  const bannerTex = new THREE.CanvasTexture(bannerCanvas);
  bannerTex.colorSpace = THREE.SRGBColorSpace;
  bannerTex.anisotropy = 4;
  bannerTex.needsUpdate = true;

  const ballCanvas = document.createElement('canvas');
  ballCanvas.width = 64;
  ballCanvas.height = 32;
  const sctx = ballCanvas.getContext('2d');
  if (sctx) {
    drawBallFlagPattern(sctx, key, ballCanvas.width, ballCanvas.height);
  }
  const ballTex = new THREE.CanvasTexture(ballCanvas);
  ballTex.colorSpace = THREE.SRGBColorSpace;
  ballTex.needsUpdate = true;

  const bundle: CountryFlagBundle = {
    key,
    bannerTex,
    ballTex,
    dataUrl: bannerCanvas.toDataURL('image/png'),
  };
  cache.set(key, bundle);
  return bundle;
}

export function disposeCountryFlagCache(cache: Map<string, CountryFlagBundle>): void {
  for (const b of cache.values()) {
    b.bannerTex.dispose();
    b.ballTex.dispose();
  }
  cache.clear();
}
