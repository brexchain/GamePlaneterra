import * as THREE from 'three';

export interface CountryFlagBundle {
  key: string;
  bannerTex: THREE.CanvasTexture;
  ballTex: THREE.CanvasTexture;
  dataUrl: string;
}

const FLAG_EMOJI_COUNTRY_MAP: Record<string, string> = {
  '🇯🇵': 'Japan',
  '🇮🇳': 'India',
  '🇨🇳': 'China',
  '🇧🇩': 'Bangladesh',
  '🇵🇰': 'Pakistan',
  '🇵🇭': 'Philippines',
  '🇮🇩': 'Indonesia',
  '🇹🇭': 'Thailand',
  '🇰🇷': 'South Korea',
  '🇭🇰': 'China',
  '🇸🇦': 'Saudi Arabia',
  '🇸🇬': 'Singapore',
  '🇦🇪': 'UAE',
  '🇳🇵': 'Nepal',
  '🇲🇳': 'Mongolia',
  '🇰🇿': 'Kazakhstan',
  '🇹🇷': 'Türkiye',
  '🇷🇺': 'Russia',
  '🇫🇷': 'France',
  '🇬🇧': 'UK',
  '🇪🇸': 'Spain',
  '🇮🇹': 'Italy',
  '🇩🇪': 'Germany',
  '🇬🇷': 'Greece',
  '🇵🇹': 'Portugal',
  '🇵🇱': 'Poland',
  '🇦🇹': 'Austria',
  '🇸🇪': 'Sweden',
  '🇳🇴': 'Norway',
  '🇮🇸': 'Iceland',
  '🇪🇬': 'Egypt',
  '🇳🇬': 'Nigeria',
  '🇨🇩': 'DR Congo',
  '🇿🇦': 'South Africa',
  '🇰🇪': 'Kenya',
  '🇪🇹': 'Ethiopia',
  '🇲🇦': 'Morocco',
  '🇩🇿': 'Algeria',
  '🇲🇬': 'Madagascar',
  '🇲🇽': 'Mexico',
  '🇺🇸': 'USA',
  '🇨🇦': 'Canada',
  '🇨🇺': 'Cuba',
  '🇧🇷': 'Brazil',
  '🇦🇷': 'Argentina',
  '🇨🇴': 'Colombia',
  '🇵🇪': 'Peru',
  '🇨🇱': 'Chile',
  '🇪🇨': 'Ecuador',
  '🇦🇺': 'Australia',
  '🇳🇿': 'New Zealand',
  '🇪🇺': 'European Union',
  '🇿🇼': 'Zimbabwe',
  '🇮🇶': 'Iraq',
  '🇹🇿': 'Tanzania',
  '🇦🇶': 'Antarctica',
};

export function normalizeFlagCountryKey(country: string): string {
  const trimmed = country.trim();
  if (FLAG_EMOJI_COUNTRY_MAP[trimmed]) return FLAG_EMOJI_COUNTRY_MAP[trimmed];
  const c = trimmed.toLowerCase();
  if (c.includes('united states') || c === 'usa' || c.endsWith(', usa')) return 'USA';
  if (c.includes('russia')) return 'Russia';
  if (c.includes('united kingdom') || c === 'uk') return 'UK';
  if (c.includes('france') && c.includes('italy')) return 'France & Italy';
  if (c.includes('france')) return 'France';
  if (c.includes('italy')) return 'Italy';
  if (c.includes('germany')) return 'Germany';
  if (c.includes('norway')) return 'Norway';
  if (c.includes('pakistan') && c.includes('china')) return 'Pakistan';
  if (c.includes('india') && c.includes('nepal')) return 'India';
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
  if (c.includes('bangladesh')) return 'Bangladesh';
  if (c.includes('pakistan')) return 'Pakistan';
  if (c.includes('philippines')) return 'Philippines';
  if (c.includes('indonesia')) return 'Indonesia';
  if (c.includes('thailand')) return 'Thailand';
  if (c.includes('saudi')) return 'Saudi Arabia';
  if (c.includes('singapore')) return 'Singapore';
  if (c === 'uae' || c.includes('emirates')) return 'UAE';
  if (c.includes('nepal') || c.includes('tibet')) return 'Nepal';
  if (c.includes('mongolia')) return 'Mongolia';
  if (c.includes('kazakhstan')) return 'Kazakhstan';
  if (c.includes('türkiye') || c.includes('turkey')) return 'Türkiye';
  if (c.includes('spain')) return 'Spain';
  if (c.includes('greece')) return 'Greece';
  if (c.includes('portugal')) return 'Portugal';
  if (c.includes('poland')) return 'Poland';
  if (c.includes('austria')) return 'Austria';
  if (c.includes('sweden')) return 'Sweden';
  if (c.includes('iceland')) return 'Iceland';
  if (c.includes('egypt')) return 'Egypt';
  if (c.includes('nigeria')) return 'Nigeria';
  if (c.includes('congo')) return 'DR Congo';
  if (c.includes('kenya')) return 'Kenya';
  if (c.includes('ethiopia')) return 'Ethiopia';
  if (c.includes('morocco')) return 'Morocco';
  if (c.includes('algeria')) return 'Algeria';
  if (c.includes('madagascar')) return 'Madagascar';
  if (c.includes('mexico')) return 'Mexico';
  if (c.includes('canada')) return 'Canada';
  if (c.includes('cuba')) return 'Cuba';
  if (c.includes('colombia')) return 'Colombia';
  if (c.includes('peru')) return 'Peru';
  if (c.includes('ecuador')) return 'Ecuador';
  if (c.includes('europe')) return 'European Union';
  if (c.includes('zimbabwe')) return 'Zimbabwe';
  if (c.includes('iraq')) return 'Iraq';
  if (c.includes('tanzania')) return 'Tanzania';
  if (c.includes('antarctica')) return 'Antarctica';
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

    case 'Bangladesh': {
      ctx.fillStyle = '#006a4e';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f42a41';
      ctx.beginPath();
      ctx.arc(w * 0.45, h * 0.5, h * 0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'Pakistan': {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w * 0.26, h);
      ctx.fillStyle = '#01411c';
      ctx.fillRect(w * 0.26, 0, w * 0.74, h);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(w * 0.62, h * 0.5, h * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#01411c';
      ctx.beginPath();
      ctx.arc(w * 0.67, h * 0.45, h * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      drawStar(ctx, w * 0.72, h * 0.38, h * 0.08, h * 0.032);
      break;
    }

    case 'Philippines': {
      ctx.fillStyle = '#0038a8';
      ctx.fillRect(0, 0, w, h * 0.5 + 0.5);
      ctx.fillStyle = '#ce1126';
      ctx.fillRect(0, h * 0.5, w, h * 0.5);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w * 0.45, h * 0.5);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fcd116';
      drawStar(ctx, w * 0.16, h * 0.5, h * 0.14, h * 0.06, 8);
      break;
    }

    case 'Indonesia': {
      ctx.fillStyle = '#ce1126';
      ctx.fillRect(0, 0, w, h * 0.5 + 0.5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, h * 0.5, w, h * 0.5);
      break;
    }

    case 'Thailand': {
      ctx.fillStyle = '#a51931';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f4f5f8';
      ctx.fillRect(0, h * 0.167, w, h * 0.666);
      ctx.fillStyle = '#2d2a4a';
      ctx.fillRect(0, h * 0.333, w, h * 0.334);
      break;
    }

    case 'Saudi Arabia': {
      ctx.fillStyle = '#006c35';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(w * 0.2, h * 0.3, w * 0.6, h * 0.11);
      ctx.fillRect(w * 0.26, h * 0.46, w * 0.48, h * 0.08);
      ctx.fillRect(w * 0.22, h * 0.66, w * 0.56, h * 0.07);
      break;
    }

    case 'Singapore': {
      ctx.fillStyle = '#ef3340';
      ctx.fillRect(0, 0, w, h * 0.5 + 0.5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, h * 0.5, w, h * 0.5);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(w * 0.22, h * 0.25, h * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef3340';
      ctx.beginPath();
      ctx.arc(w * 0.27, h * 0.25, h * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      drawStar(ctx, w * 0.35, h * 0.2, h * 0.055, h * 0.022);
      drawStar(ctx, w * 0.38, h * 0.32, h * 0.055, h * 0.022);
      break;
    }

    case 'UAE': {
      ctx.fillStyle = '#00732f';
      ctx.fillRect(w * 0.26, 0, w * 0.74, h / 3 + 0.5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(w * 0.26, h / 3, w * 0.74, h / 3 + 0.5);
      ctx.fillStyle = '#111827';
      ctx.fillRect(w * 0.26, (h * 2) / 3, w * 0.74, h / 3 + 0.5);
      ctx.fillStyle = '#ff0000';
      ctx.fillRect(0, 0, w * 0.26, h);
      break;
    }

    case 'Nepal': {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#003893';
      ctx.beginPath();
      ctx.moveTo(w * 0.1, 0);
      ctx.lineTo(w * 0.85, h * 0.5);
      ctx.lineTo(w * 0.36, h * 0.5);
      ctx.lineTo(w * 0.88, h);
      ctx.lineTo(w * 0.1, h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#dc143c';
      ctx.beginPath();
      ctx.moveTo(w * 0.16, h * 0.09);
      ctx.lineTo(w * 0.73, h * 0.45);
      ctx.lineTo(w * 0.28, h * 0.45);
      ctx.lineTo(w * 0.76, h * 0.92);
      ctx.lineTo(w * 0.16, h * 0.92);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      drawStar(ctx, w * 0.31, h * 0.74, h * 0.11, h * 0.045, 8);
      break;
    }

    case 'Mongolia': {
      ctx.fillStyle = '#da2032';
      ctx.fillRect(0, 0, w / 3 + 0.5, h);
      ctx.fillRect((w * 2) / 3, 0, w / 3 + 0.5, h);
      ctx.fillStyle = '#0066b3';
      ctx.fillRect(w / 3, 0, w / 3 + 0.5, h);
      ctx.fillStyle = '#ffd900';
      drawStar(ctx, w * 0.165, h * 0.46, h * 0.16, h * 0.07);
      break;
    }

    case 'Kazakhstan': {
      ctx.fillStyle = '#00afca';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fec50c';
      ctx.beginPath();
      ctx.arc(w * 0.53, h * 0.46, h * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(w * 0.06, h * 0.1, w * 0.08, h * 0.8);
      break;
    }

    case 'Türkiye': {
      ctx.fillStyle = '#e30a17';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(w * 0.4, h * 0.5, h * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e30a17';
      ctx.beginPath();
      ctx.arc(w * 0.46, h * 0.5, h * 0.21, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      drawStar(ctx, w * 0.65, h * 0.5, h * 0.13, h * 0.052, 5, -0.3);
      break;
    }

    case 'Spain': {
      ctx.fillStyle = '#aa151b';
      ctx.fillRect(0, 0, w, h * 0.25 + 0.5);
      ctx.fillRect(0, h * 0.75, w, h * 0.25);
      ctx.fillStyle = '#f1bf00';
      ctx.fillRect(0, h * 0.25, w, h * 0.5 + 0.5);
      ctx.fillStyle = '#aa151b';
      ctx.fillRect(w * 0.24, h * 0.36, w * 0.12, h * 0.28);
      break;
    }

    case 'Greece': {
      const sh = h / 9;
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#0d5eaf' : '#ffffff';
        ctx.fillRect(0, i * sh, w, sh + 0.6);
      }
      ctx.fillStyle = '#0d5eaf';
      ctx.fillRect(0, 0, w * 0.38, sh * 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(w * 0.15, 0, w * 0.08, sh * 5);
      ctx.fillRect(0, sh * 2, w * 0.38, sh);
      break;
    }

    case 'Portugal': {
      ctx.fillStyle = '#006600';
      ctx.fillRect(0, 0, w * 0.4, h);
      ctx.fillStyle = '#ff0000';
      ctx.fillRect(w * 0.4, 0, w * 0.6, h);
      ctx.fillStyle = '#ffff00';
      ctx.beginPath();
      ctx.arc(w * 0.4, h * 0.5, h * 0.19, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(w * 0.34, h * 0.4, w * 0.12, h * 0.2);
      break;
    }

    case 'Poland': {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h * 0.5 + 0.5);
      ctx.fillStyle = '#dc143c';
      ctx.fillRect(0, h * 0.5, w, h * 0.5);
      break;
    }

    case 'Austria': {
      ctx.fillStyle = '#ed2939';
      ctx.fillRect(0, 0, w, h / 3 + 0.5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, h / 3, w, h / 3 + 0.5);
      ctx.fillStyle = '#ed2939';
      ctx.fillRect(0, (h * 2) / 3, w, h / 3 + 0.5);
      break;
    }

    case 'Sweden': {
      ctx.fillStyle = '#006aa7';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fecc00';
      ctx.fillRect(w * 0.29, 0, w * 0.13, h);
      ctx.fillRect(0, h * 0.39, w, h * 0.22);
      break;
    }

    case 'Iceland': {
      ctx.fillStyle = '#02529c';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(w * 0.27, 0, w * 0.17, h);
      ctx.fillRect(0, h * 0.37, w, h * 0.26);
      ctx.fillStyle = '#dc1e35';
      ctx.fillRect(w * 0.31, 0, w * 0.09, h);
      ctx.fillRect(0, h * 0.43, w, h * 0.14);
      break;
    }

    case 'Egypt': {
      ctx.fillStyle = '#ce1126';
      ctx.fillRect(0, 0, w, h / 3 + 0.5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, h / 3, w, h / 3 + 0.5);
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, (h * 2) / 3, w, h / 3 + 0.5);
      ctx.fillStyle = '#c09300';
      ctx.fillRect(w * 0.45, h * 0.39, w * 0.1, h * 0.22);
      break;
    }

    case 'Nigeria': {
      ctx.fillStyle = '#008751';
      ctx.fillRect(0, 0, w / 3 + 0.5, h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(w / 3, 0, w / 3 + 0.5, h);
      ctx.fillStyle = '#008751';
      ctx.fillRect((w * 2) / 3, 0, w / 3 + 0.5, h);
      break;
    }

    case 'DR Congo': {
      ctx.fillStyle = '#007fff';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#f7d618';
      ctx.lineWidth = h * 0.28;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(w, 0);
      ctx.stroke();
      ctx.strokeStyle = '#ce1021';
      ctx.lineWidth = h * 0.18;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(w, 0);
      ctx.stroke();
      ctx.fillStyle = '#f7d618';
      drawStar(ctx, w * 0.19, h * 0.24, h * 0.14, h * 0.055);
      break;
    }

    case 'Kenya': {
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, w, h * 0.3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, h * 0.3, w, h * 0.06);
      ctx.fillStyle = '#bb0000';
      ctx.fillRect(0, h * 0.36, w, h * 0.28);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, h * 0.64, w, h * 0.06);
      ctx.fillStyle = '#006600';
      ctx.fillRect(0, h * 0.7, w, h * 0.3);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.5, w * 0.07, h * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#bb0000';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.5, w * 0.04, h * 0.17, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'Ethiopia': {
      ctx.fillStyle = '#078930';
      ctx.fillRect(0, 0, w, h / 3 + 0.5);
      ctx.fillStyle = '#fcdd09';
      ctx.fillRect(0, h / 3, w, h / 3 + 0.5);
      ctx.fillStyle = '#da121a';
      ctx.fillRect(0, (h * 2) / 3, w, h / 3 + 0.5);
      ctx.fillStyle = '#0f47af';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.5, h * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fcdd09';
      drawStar(ctx, w * 0.5, h * 0.5, h * 0.12, h * 0.05);
      break;
    }

    case 'Morocco': {
      ctx.fillStyle = '#c1272d';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#006233';
      drawStar(ctx, w * 0.5, h * 0.5, h * 0.23, h * 0.09);
      break;
    }

    case 'Algeria': {
      ctx.fillStyle = '#006233';
      ctx.fillRect(0, 0, w * 0.5, h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(w * 0.5, 0, w * 0.5, h);
      ctx.fillStyle = '#d21034';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.5, h * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(w * 0.55, h * 0.5, h * 0.2, -1.2, 1.2, false);
      ctx.fill();
      ctx.fillStyle = '#d21034';
      drawStar(ctx, w * 0.56, h * 0.5, h * 0.11, h * 0.044);
      break;
    }

    case 'Madagascar': {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w * 0.34, h);
      ctx.fillStyle = '#fc3d32';
      ctx.fillRect(w * 0.34, 0, w * 0.66, h * 0.5 + 0.5);
      ctx.fillStyle = '#007e3a';
      ctx.fillRect(w * 0.34, h * 0.5, w * 0.66, h * 0.5);
      break;
    }

    case 'Mexico': {
      ctx.fillStyle = '#006847';
      ctx.fillRect(0, 0, w / 3 + 0.5, h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(w / 3, 0, w / 3 + 0.5, h);
      ctx.fillStyle = '#ce1126';
      ctx.fillRect((w * 2) / 3, 0, w / 3 + 0.5, h);
      ctx.fillStyle = '#7c4a1d';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.5, h * 0.13, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'Canada': {
      ctx.fillStyle = '#ff0000';
      ctx.fillRect(0, 0, w * 0.26, h);
      ctx.fillRect(w * 0.74, 0, w * 0.26, h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(w * 0.26, 0, w * 0.48, h);
      ctx.fillStyle = '#ff0000';
      drawStar(ctx, w * 0.5, h * 0.48, h * 0.24, h * 0.11, 7);
      ctx.fillRect(w * 0.485, h * 0.62, w * 0.03, h * 0.2);
      break;
    }

    case 'Cuba': {
      const sh = h / 5;
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#002a8f' : '#ffffff';
        ctx.fillRect(0, i * sh, w, sh + 0.6);
      }
      ctx.fillStyle = '#cf142b';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w * 0.45, h * 0.5);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      drawStar(ctx, w * 0.16, h * 0.5, h * 0.14, h * 0.056);
      break;
    }

    case 'Colombia':
    case 'Ecuador': {
      ctx.fillStyle = '#fcd116';
      ctx.fillRect(0, 0, w, h * 0.5 + 0.5);
      ctx.fillStyle = '#003893';
      ctx.fillRect(0, h * 0.5, w, h * 0.25 + 0.5);
      ctx.fillStyle = '#ce1126';
      ctx.fillRect(0, h * 0.75, w, h * 0.25);
      if (key === 'Ecuador') {
        ctx.fillStyle = '#60a5fa';
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, h * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'Peru': {
      ctx.fillStyle = '#d91023';
      ctx.fillRect(0, 0, w / 3 + 0.5, h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(w / 3, 0, w / 3 + 0.5, h);
      ctx.fillStyle = '#d91023';
      ctx.fillRect((w * 2) / 3, 0, w / 3 + 0.5, h);
      break;
    }

    case 'European Union': {
      ctx.fillStyle = '#003399';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffcc00';
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        drawStar(
          ctx,
          w * 0.5 + Math.cos(ang) * h * 0.3,
          h * 0.5 + Math.sin(ang) * h * 0.3,
          h * 0.055,
          h * 0.022
        );
      }
      break;
    }

    case 'Zimbabwe': {
      const cols = ['#006400', '#ffd200', '#d40000', '#111827', '#d40000', '#ffd200', '#006400'];
      const sh = h / cols.length;
      for (let i = 0; i < cols.length; i++) {
        ctx.fillStyle = cols[i];
        ctx.fillRect(0, i * sh, w, sh + 0.6);
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w * 0.4, h * 0.5);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d40000';
      drawStar(ctx, w * 0.14, h * 0.5, h * 0.14, h * 0.055);
      break;
    }

    case 'Iraq': {
      ctx.fillStyle = '#ce1126';
      ctx.fillRect(0, 0, w, h / 3 + 0.5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, h / 3, w, h / 3 + 0.5);
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, (h * 2) / 3, w, h / 3 + 0.5);
      ctx.fillStyle = '#007a3d';
      ctx.fillRect(w * 0.32, h * 0.43, w * 0.36, h * 0.14);
      break;
    }

    case 'Tanzania': {
      ctx.fillStyle = '#1eb53a';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#00a3dd';
      ctx.beginPath();
      ctx.moveTo(w, 0);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fcd116';
      ctx.lineWidth = h * 0.32;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(w, 0);
      ctx.stroke();
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = h * 0.2;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(w, 0);
      ctx.stroke();
      break;
    }

    case 'Antarctica': {
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.5, h * 0.3, 0, Math.PI * 2);
      ctx.fill();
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

  let cachedDataUrl: string | null = null;
  const bundle: CountryFlagBundle = {
    key,
    bannerTex,
    ballTex,
    get dataUrl() {
      if (cachedDataUrl === null) {
        cachedDataUrl = bannerCanvas.toDataURL('image/png');
      }
      return cachedDataUrl;
    },
  };
  cache.set(key, bundle);
  return bundle;
}

const _flagDataUrlCache = new Map<string, string>();

export function getCountryFlagDataUrl(country: string): string {
  const key = normalizeFlagCountryKey(country);
  const existing = _flagDataUrlCache.get(key);
  if (existing) return existing;
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 42;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    drawFlagGraphic(ctx, key, canvas.width, canvas.height);
  }
  const url = canvas.toDataURL('image/png');
  _flagDataUrlCache.set(key, url);
  return url;
}

export function disposeCountryFlagCache(cache: Map<string, CountryFlagBundle>): void {
  for (const b of cache.values()) {
    b.bannerTex.dispose();
    b.ballTex.dispose();
  }
  cache.clear();
}
