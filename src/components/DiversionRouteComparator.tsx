import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Eye,
  Flag,
  Focus,
  Globe2,
  MapPin,
  Maximize2,
  Newspaper,
  Plane,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  computeDiversionComparison,
  DiversionComparisonGeometry,
  EMERGENCY_DIVERSION_CASES,
  EmergencyDiversionCase,
  SampledPathPoint,
} from '../data/emergencyDiversions';
import { DISK_RAD, lonLatToPlaneXY, normLon, RAD_DEG } from '../engine/astronomy';

interface DiversionRouteComparatorProps {
  compact?: boolean;
  activeDiversionId: string | null;
  getMinimapCanvas?: () => HTMLCanvasElement | null;
  onToggleDiversionOnEarth?: (caseId: string | null) => void;
  onFocusStop?: (lat: number, lon: number, label: string) => void;
  onStartEmergencyRace?: (subRouteId: string) => void;
}

interface GlobeProjPoint {
  sx: number;
  sy: number;
  visible: boolean;
}

interface MinimapSample {
  src: HTMLCanvasElement;
  data: Uint8ClampedArray;
  size: number;
}

function projectOrtho(
  lon: number,
  lat: number,
  viewLat: number,
  viewLon: number,
  cx: number,
  cy: number,
  R: number
): GlobeProjPoint {
  const phi0 = viewLat * RAD_DEG;
  const lam0 = viewLon * RAD_DEG;
  const phi = lat * RAD_DEG;
  const lam = lon * RAD_DEG;
  const dl = lam - lam0;
  const sinPhi0 = Math.sin(phi0);
  const cosPhi0 = Math.cos(phi0);
  const sinPhi = Math.sin(phi);
  const cosPhi = Math.cos(phi);
  const cosDl = Math.cos(dl);
  const cosC = sinPhi0 * sinPhi + cosPhi0 * cosPhi * cosDl;
  const x = cosPhi * Math.sin(dl);
  const y = cosPhi0 * sinPhi - sinPhi0 * cosPhi * cosDl;
  return {
    sx: cx + x * R,
    sy: cy - y * R,
    visible: cosC >= -0.02,
  };
}

function getFlightCaseButtonLabels(c: EmergencyDiversionCase): {
  flightLabel: string;
  routeCities: string;
} {
  const airlineShort = c.airline
    .replace(' Airways', '')
    .replace(' Airlines', '')
    .replace(' (Polar Track)', '');
  return {
    flightLabel: `${c.flightCode} · ${airlineShort}`,
    routeCities: `${c.origin.iata} → ${c.diversionStop.city} → ${c.plannedDest.iata}`,
  };
}

function computeRecommendedFlatFocus(c: EmergencyDiversionCase): {
  pan: { x: number; y: number };
  zoom: number;
} {
  const pts = [
    lonLatToPlaneXY(c.origin.lon, c.origin.lat),
    lonLatToPlaneXY(c.diversionStop.lon, c.diversionStop.lat),
    lonLatToPlaneXY(c.plannedDest.lon, c.plannedDest.lat),
  ];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [px, py] of pts) {
    const nx = px / DISK_RAD;
    const ny = py / DISK_RAD;
    if (nx < minX) minX = nx;
    if (nx > maxX) maxX = nx;
    if (ny < minY) minY = ny;
    if (ny > maxY) maxY = ny;
  }
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const span = Math.max(maxX - minX, maxY - minY, 0.38);
  const zoom = Math.max(1.25, Math.min(3.6, 1.45 / span));
  return { pan: { x: cx, y: cy }, zoom };
}

function renderGlobeToCanvas(
  cv: HTMLCanvasElement,
  selectedCase: EmergencyDiversionCase,
  geom: DiversionComparisonGeometry,
  globeView: { lat: number; lon: number },
  globeZoom: number,
  mSample: MinimapSample | null
) {
  const ctx = cv.getContext('2d');
  if (!ctx) return;

  const S = cv.width;
  const cx = S / 2;
  const cy = S / 2;
  const baseR = S * 0.44;
  const R = baseR * globeZoom;

  ctx.clearRect(0, 0, S, S);
  ctx.fillStyle = '#030816';
  ctx.fillRect(0, 0, S, S);

  if (globeZoom <= 1.18) {
    const rimGrad = ctx.createRadialGradient(cx, cy, R * 0.88, cx, cy, R * 1.07);
    rimGrad.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
    rimGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.07, 0, Math.PI * 2);
    ctx.fill();
  }

  const globeImg = ctx.createImageData(S, S);
  const gData = globeImg.data;
  const phi0 = globeView.lat * RAD_DEG;
  const lam0 = globeView.lon * RAD_DEG;
  const sinPhi0 = Math.sin(phi0);
  const cosPhi0 = Math.cos(phi0);

  for (let py = 0; py < S; py++) {
    for (let px = 0; px < S; px++) {
      const nx = (px - cx) / R;
      const ny = -(py - cy) / R;
      const rho2 = nx * nx + ny * ny;
      const idx = (py * S + px) * 4;
      if (rho2 > 1) {
        gData[idx] = 3;
        gData[idx + 1] = 8;
        gData[idx + 2] = 22;
        gData[idx + 3] = 255;
        continue;
      }
      const rho = Math.sqrt(rho2);
      const c = Math.asin(Math.min(1, rho));
      const sinC = Math.sin(c);
      const cosC = Math.cos(c);
      const latRad =
        rho < 1e-5
          ? phi0
          : Math.asin(
              Math.max(-1, Math.min(1, cosC * sinPhi0 + (ny * sinC * cosPhi0) / rho))
            );
      const lonRad =
        lam0 + Math.atan2(nx * sinC, rho * cosPhi0 * cosC - ny * sinPhi0 * sinC);

      const latDeg = latRad / RAD_DEG;
      const lonDeg = normLon(lonRad / RAD_DEG);
      const shade = 0.58 + 0.42 * Math.max(0, cosC * 0.9 + ny * 0.15 - nx * 0.12);

      let rr = 12;
      let gg = 32;
      let bb = 68;
      if (mSample) {
        const [mx, my] = lonLatToPlaneXY(lonDeg, latDeg);
        const u = (mx / DISK_RAD + 1) * 0.5;
        const v = (my / DISK_RAD + 1) * 0.5;
        const sx = Math.max(0, Math.min(mSample.size - 1, Math.round(u * (mSample.size - 1))));
        const sy = Math.max(0, Math.min(mSample.size - 1, Math.round(v * (mSample.size - 1))));
        const sIdx = (sy * mSample.size + sx) * 4;
        const sA = mSample.data[sIdx + 3];
        if (sA > 100) {
          rr = mSample.data[sIdx] * 0.92;
          gg = mSample.data[sIdx + 1] * 0.95;
          bb = mSample.data[sIdx + 2] * 0.95;
        } else {
          rr = 14;
          gg = 44;
          bb = 94;
        }
      } else {
        rr = 16;
        gg = 46;
        bb = 92;
      }
      gData[idx] = Math.min(255, Math.round(rr * shade));
      gData[idx + 1] = Math.min(255, Math.round(gg * shade));
      gData[idx + 2] = Math.min(255, Math.round(bb * shade));
      gData[idx + 3] = 255;
    }
  }
  ctx.putImageData(globeImg, 0, 0);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();

  const lwScale = S >= 320 ? 1.35 : 1;

  // Graticules
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 0.85 * lwScale;
  for (let lat = -60; lat <= 60; lat += 30) {
    ctx.beginPath();
    let started = false;
    for (let lon = -180; lon <= 180; lon += 5) {
      const pt = projectOrtho(lon, lat, globeView.lat, globeView.lon, cx, cy, R);
      if (pt.visible) {
        if (!started) {
          ctx.moveTo(pt.sx, pt.sy);
          started = true;
        } else {
          ctx.lineTo(pt.sx, pt.sy);
        }
      } else {
        started = false;
      }
    }
    if (lat === 0) {
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.36)';
      ctx.stroke();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    } else {
      ctx.stroke();
    }
  }
  for (let lon = -180; lon < 180; lon += 30) {
    ctx.beginPath();
    let started = false;
    for (let lat = -85; lat <= 85; lat += 5) {
      const pt = projectOrtho(lon, lat, globeView.lat, globeView.lon, cx, cy, R);
      if (pt.visible) {
        if (!started) {
          ctx.moveTo(pt.sx, pt.sy);
          started = true;
        } else {
          ctx.lineTo(pt.sx, pt.sy);
        }
      } else {
        started = false;
      }
    }
    ctx.stroke();
  }

  const drawPolylineOrtho = (
    pts: Array<[number, number]>,
    color: string,
    width: number,
    dashed = false
  ) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width * lwScale;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (dashed) ctx.setLineDash([5 * lwScale, 3.5 * lwScale]);
    ctx.beginPath();
    let pen = false;
    for (let i = 0; i < pts.length; i++) {
      const p = projectOrtho(pts[i][0], pts[i][1], globeView.lat, globeView.lon, cx, cy, R);
      if (p.visible) {
        if (!pen) {
          ctx.moveTo(p.sx, p.sy);
          pen = true;
        } else {
          ctx.lineTo(p.sx, p.sy);
        }
      } else {
        pen = false;
      }
    }
    ctx.stroke();
    ctx.restore();
  };

  drawPolylineOrtho(geom.flatChordPts, 'rgba(192, 132, 252, 0.92)', 1.9, true);
  drawPolylineOrtho(geom.plannedGlobePts, '#38bdf8', 2.6, false);

  const allActual = [...geom.actualLeg1Pts, ...geom.actualLeg2Pts];
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.28)';
  ctx.lineWidth = 1.2 * lwScale;
  for (let i = 0; i < allActual.length; i += 4) {
    const a = allActual[i];
    if (a.deviationKm <= 160) continue;
    let best = geom.plannedGlobePts[0];
    let bestD = Infinity;
    for (const pp of geom.plannedGlobePts) {
      const d = Math.hypot(pp[0] - a.lon, pp[1] - a.lat);
      if (d < bestD) {
        bestD = d;
        best = pp;
      }
    }
    const p1 = projectOrtho(a.lon, a.lat, globeView.lat, globeView.lon, cx, cy, R);
    const p2 = projectOrtho(best[0], best[1], globeView.lat, globeView.lon, cx, cy, R);
    if (p1.visible && p2.visible) {
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.stroke();
    }
  }

  const drawActualSegmented = (seg: SampledPathPoint[]) => {
    for (let i = 0; i < seg.length - 1; i++) {
      const a = seg[i];
      const b = seg[i + 1];
      const p1 = projectOrtho(a.lon, a.lat, globeView.lat, globeView.lon, cx, cy, R);
      const p2 = projectOrtho(b.lon, b.lat, globeView.lat, globeView.lon, cx, cy, R);
      if (!p1.visible || !p2.visible) continue;
      ctx.strokeStyle = b.colorHex;
      ctx.lineWidth = (b.status === 'deviated' ? 3.5 : 2.8) * lwScale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.stroke();
    }
  };
  drawActualSegmented(geom.actualLeg1Pts);
  drawActualSegmented(geom.actualLeg2Pts);

  const drawPin = (
    lon: number,
    lat: number,
    label: string,
    fill: string,
    halo?: string
  ) => {
    const p = projectOrtho(lon, lat, globeView.lat, globeView.lon, cx, cy, R);
    if (!p.visible) return;
    if (halo) {
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, 8 * lwScale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = fill;
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.4 * lwScale;
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, 4.2 * lwScale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const fontPx = S >= 320 ? 11.5 : 9.5;
    ctx.font = `bold ${fontPx}px ui-monospace, SFMono-Regular, monospace`;
    const tw = ctx.measureText(label).width + 8;
    const lx = Math.min(S - tw - 4, Math.max(4, p.sx - tw / 2));
    const ly = p.sy < 26 ? p.sy + 16 : p.sy - 8;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
    ctx.fillRect(lx, ly - fontPx, tw, fontPx + 3);
    ctx.fillStyle = fill;
    ctx.fillText(label, lx + 4, ly);
  };

  const showFullCity = S >= 320;
  drawPin(
    selectedCase.origin.lon,
    selectedCase.origin.lat,
    showFullCity ? `${selectedCase.origin.iata} ${selectedCase.origin.city}` : selectedCase.origin.iata,
    '#34d399'
  );
  drawPin(
    selectedCase.plannedDest.lon,
    selectedCase.plannedDest.lat,
    showFullCity
      ? `${selectedCase.plannedDest.iata} ${selectedCase.plannedDest.city}`
      : selectedCase.plannedDest.iata,
    '#38bdf8'
  );
  drawPin(
    selectedCase.diversionStop.lon,
    selectedCase.diversionStop.lat,
    showFullCity
      ? `${selectedCase.diversionStop.iata} ${selectedCase.diversionStop.city}`
      : selectedCase.diversionStop.iata,
    '#fb7185',
    'rgba(244, 63, 94, 0.36)'
  );

  ctx.restore();

  if (R <= S * 0.495) {
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function renderFlatToCanvas(
  cv: HTMLCanvasElement,
  selectedCase: EmergencyDiversionCase,
  geom: DiversionComparisonGeometry,
  flatZoom: number,
  flatPan: { x: number; y: number },
  minimap: HTMLCanvasElement | null
) {
  const ctx = cv.getContext('2d');
  if (!ctx) return;

  const S = cv.width;
  const cx = S / 2;
  const cy = S / 2;
  const R = S * 0.45 * flatZoom;
  const lwScale = S >= 320 ? 1.35 : 1;

  const projectFlat = (lon: number, lat: number): [number, number] => {
    const [px, py] = lonLatToPlaneXY(lon, lat);
    return [cx + (px / DISK_RAD - flatPan.x) * R, cy + (py / DISK_RAD - flatPan.y) * R];
  };

  ctx.clearRect(0, 0, S, S);
  ctx.fillStyle = '#030816';
  ctx.fillRect(0, 0, S, S);

  const diskCx = cx - flatPan.x * R;
  const diskCy = cy - flatPan.y * R;

  ctx.save();
  ctx.beginPath();
  ctx.arc(diskCx, diskCy, R, 0, Math.PI * 2);
  ctx.clip();

  const bgGrad = ctx.createRadialGradient(diskCx, diskCy, 4, diskCx, diskCy, R);
  bgGrad.addColorStop(0, '#0c1d38');
  bgGrad.addColorStop(0.78, '#081326');
  bgGrad.addColorStop(1, '#10203a');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(diskCx - R, diskCy - R, R * 2, R * 2);

  if (minimap) {
    ctx.globalAlpha = 0.94;
    ctx.drawImage(minimap, diskCx - R, diskCy - R, R * 2, R * 2);
    ctx.globalAlpha = 1;
  }

  // Crosshairs & Equator ring
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 0.85 * lwScale;
  ctx.beginPath();
  ctx.moveTo(diskCx - R, diskCy);
  ctx.lineTo(diskCx + R, diskCy);
  ctx.moveTo(diskCx, diskCy - R);
  ctx.lineTo(diskCx, diskCy + R);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.34)';
  ctx.beginPath();
  ctx.arc(diskCx, diskCy, R * 0.5, 0, Math.PI * 2);
  ctx.stroke();

  // North Pole marker dot
  ctx.fillStyle = 'rgba(226, 232, 240, 0.75)';
  ctx.beginPath();
  ctx.arc(diskCx, diskCy, 2.5 * lwScale, 0, Math.PI * 2);
  ctx.fill();

  // 1. Flat Plane Straight Line (Violet Dashed)
  ctx.save();
  ctx.strokeStyle = 'rgba(192, 132, 252, 0.95)';
  ctx.lineWidth = 2.0 * lwScale;
  ctx.setLineDash([5 * lwScale, 3.5 * lwScale]);
  ctx.beginPath();
  geom.flatChordPts.forEach(([lon, lat], idx) => {
    const [x, y] = projectFlat(lon, lat);
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.restore();

  // 2. Planned Direct Globe Great Circle mapped onto Flat Disk (Sky Cyan)
  ctx.save();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.5 * lwScale;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  geom.plannedGlobePts.forEach(([lon, lat], idx) => {
    const [x, y] = projectFlat(lon, lat);
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.restore();

  // 3. Deviation corridor ribs
  const allActual = [...geom.actualLeg1Pts, ...geom.actualLeg2Pts];
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.28)';
  ctx.lineWidth = 1.2 * lwScale;
  for (let i = 0; i < allActual.length; i += 4) {
    const a = allActual[i];
    if (a.deviationKm <= 160) continue;
    let best = geom.plannedGlobePts[0];
    let bestD = Infinity;
    for (const pp of geom.plannedGlobePts) {
      const d = Math.hypot(pp[0] - a.lon, pp[1] - a.lat);
      if (d < bestD) {
        bestD = d;
        best = pp;
      }
    }
    const [x1, y1] = projectFlat(a.lon, a.lat);
    const [x2, y2] = projectFlat(best[0], best[1]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // 4. Actual Route Taken
  const drawActualFlat = (seg: SampledPathPoint[]) => {
    for (let i = 0; i < seg.length - 1; i++) {
      const a = seg[i];
      const b = seg[i + 1];
      const [x1, y1] = projectFlat(a.lon, a.lat);
      const [x2, y2] = projectFlat(b.lon, b.lat);
      ctx.strokeStyle = b.colorHex;
      ctx.lineWidth = (b.status === 'deviated' ? 3.4 : 2.8) * lwScale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  };
  drawActualFlat(geom.actualLeg1Pts);
  drawActualFlat(geom.actualLeg2Pts);

  // 5. Airport pins & labels
  const drawPinFlat = (
    lon: number,
    lat: number,
    label: string,
    fill: string,
    halo?: string
  ) => {
    const [x, y] = projectFlat(lon, lat);
    if (halo) {
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x, y, 7.6 * lwScale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = fill;
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.4 * lwScale;
    ctx.beginPath();
    ctx.arc(x, y, 4.1 * lwScale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const fontPx = S >= 320 ? 11.5 : 9.5;
    ctx.font = `bold ${fontPx}px ui-monospace, SFMono-Regular, monospace`;
    const tw = ctx.measureText(label).width + 8;
    const lx = Math.min(S - tw - 4, Math.max(4, x - tw / 2));
    const ly = y < 26 ? y + 16 : y - 8;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
    ctx.fillRect(lx, ly - fontPx, tw, fontPx + 3);
    ctx.fillStyle = fill;
    ctx.fillText(label, lx + 4, ly);
  };

  const showFullCity = S >= 320;
  drawPinFlat(
    selectedCase.origin.lon,
    selectedCase.origin.lat,
    showFullCity ? `${selectedCase.origin.iata} ${selectedCase.origin.city}` : selectedCase.origin.iata,
    '#34d399'
  );
  drawPinFlat(
    selectedCase.plannedDest.lon,
    selectedCase.plannedDest.lat,
    showFullCity
      ? `${selectedCase.plannedDest.iata} ${selectedCase.plannedDest.city}`
      : selectedCase.plannedDest.iata,
    '#38bdf8'
  );
  drawPinFlat(
    selectedCase.diversionStop.lon,
    selectedCase.diversionStop.lat,
    showFullCity
      ? `${selectedCase.diversionStop.iata} ${selectedCase.diversionStop.city}`
      : selectedCase.diversionStop.iata,
    '#fb7185',
    'rgba(244, 63, 94, 0.36)'
  );

  ctx.restore();

  // Outer Antarctica border
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(diskCx, diskCy, R, 0, Math.PI * 2);
  ctx.stroke();
}

export const DiversionRouteComparator: React.FC<DiversionRouteComparatorProps> = ({
  compact = false,
  activeDiversionId,
  getMinimapCanvas,
  onToggleDiversionOnEarth,
  onFocusStop,
  onStartEmergencyRace,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    () => activeDiversionId || EMERGENCY_DIVERSION_CASES[0].id
  );
  const selectedCase: EmergencyDiversionCase = useMemo(
    () =>
      EMERGENCY_DIVERSION_CASES.find((c) => c.id === selectedId) ??
      EMERGENCY_DIVERSION_CASES[0],
    [selectedId]
  );

  const [globeView, setGlobeView] = useState<{ lat: number; lon: number }>(
    () => selectedCase.recommendedViewCenter
  );
  const [globeZoom, setGlobeZoom] = useState<number>(1);
  const [flatZoom, setFlatZoom] = useState<number>(1);
  const [flatPan, setFlatPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [popoutOpen, setPopoutOpen] = useState<boolean>(false);

  useEffect(() => {
    setGlobeView(selectedCase.recommendedViewCenter);
    setGlobeZoom(1);
    setFlatZoom(1);
    setFlatPan({ x: 0, y: 0 });
  }, [selectedCase]);

  useEffect(() => {
    if (!popoutOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPopoutOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [popoutOpen]);

  const geom = useMemo(
    () => computeDiversionComparison(selectedCase),
    [selectedCase]
  );

  const globeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const flatCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const modalGlobeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const modalFlatCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const globeDragRef = useRef<{ active: boolean; x: number; y: number } | null>(null);
  const flatDragRef = useRef<{ active: boolean; x: number; y: number } | null>(null);

  const minimapSampleRef = useRef<MinimapSample | null>(null);

  const getMinimapSample = useCallback((): {
    minimap: HTMLCanvasElement | null;
    sample: MinimapSample | null;
  } => {
    const minimap = getMinimapCanvas?.() ?? null;
    if (minimap) {
      if (!minimapSampleRef.current || minimapSampleRef.current.src !== minimap) {
        const mctx = minimap.getContext('2d');
        if (mctx) {
          const img = mctx.getImageData(0, 0, minimap.width, minimap.height);
          minimapSampleRef.current = {
            src: minimap,
            data: img.data,
            size: minimap.width,
          };
        }
      }
    }
    return { minimap, sample: minimapSampleRef.current };
  }, [getMinimapCanvas]);

  // Render inline + modal 3D Globes
  useEffect(() => {
    const { sample } = getMinimapSample();
    if (globeCanvasRef.current) {
      renderGlobeToCanvas(
        globeCanvasRef.current,
        selectedCase,
        geom,
        globeView,
        globeZoom,
        sample
      );
    }
    if (popoutOpen && modalGlobeCanvasRef.current) {
      renderGlobeToCanvas(
        modalGlobeCanvasRef.current,
        selectedCase,
        geom,
        globeView,
        globeZoom,
        sample
      );
    }
  }, [selectedCase, geom, globeView, globeZoom, popoutOpen, getMinimapSample]);

  // Render inline + modal Flat Earth Planes
  useEffect(() => {
    const { minimap } = getMinimapSample();
    if (flatCanvasRef.current) {
      renderFlatToCanvas(
        flatCanvasRef.current,
        selectedCase,
        geom,
        flatZoom,
        flatPan,
        minimap
      );
    }
    if (popoutOpen && modalFlatCanvasRef.current) {
      renderFlatToCanvas(
        modalFlatCanvasRef.current,
        selectedCase,
        geom,
        flatZoom,
        flatPan,
        minimap
      );
    }
  }, [selectedCase, geom, flatZoom, flatPan, popoutOpen, getMinimapSample]);

  const isOverlayActive = activeDiversionId === selectedCase.id;

  const focusFlatRoute = () => {
    const focus = computeRecommendedFlatFocus(selectedCase);
    setFlatPan(focus.pan);
    setFlatZoom(focus.zoom);
  };

  const resetFlatDisk = () => {
    setFlatPan({ x: 0, y: 0 });
    setFlatZoom(1);
  };

  const makeGlobePointerProps = () => ({
    onPointerDown: (e: React.PointerEvent<HTMLCanvasElement>) => {
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      globeDragRef.current = { active: true, x: e.clientX, y: e.clientY };
    },
    onPointerMove: (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!globeDragRef.current?.active) return;
      e.stopPropagation();
      const dx = e.clientX - globeDragRef.current.x;
      const dy = e.clientY - globeDragRef.current.y;
      globeDragRef.current.x = e.clientX;
      globeDragRef.current.y = e.clientY;
      const sens = 0.72 / Math.max(1, globeZoom);
      setGlobeView((prev) => ({
        lon: normLon(prev.lon - dx * sens),
        lat: Math.max(-85, Math.min(85, prev.lat + dy * sens * 0.9)),
      }));
    },
    onPointerUp: (e: React.PointerEvent<HTMLCanvasElement>) => {
      e.stopPropagation();
      globeDragRef.current = null;
    },
    onPointerCancel: () => {
      globeDragRef.current = null;
    },
    onWheel: (e: React.WheelEvent<HTMLCanvasElement>) => {
      e.stopPropagation();
      setGlobeZoom((z) =>
        Math.max(1, Math.min(4.5, Number((z + (e.deltaY < 0 ? 0.35 : -0.35)).toFixed(2))))
      );
    },
  });

  const makeFlatPointerProps = () => ({
    onPointerDown: (e: React.PointerEvent<HTMLCanvasElement>) => {
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      flatDragRef.current = { active: true, x: e.clientX, y: e.clientY };
    },
    onPointerMove: (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!flatDragRef.current?.active) return;
      e.stopPropagation();
      const rect = e.currentTarget.getBoundingClientRect();
      const dx = e.clientX - flatDragRef.current.x;
      const dy = e.clientY - flatDragRef.current.y;
      flatDragRef.current.x = e.clientX;
      flatDragRef.current.y = e.clientY;
      const denom = Math.max(80, rect.width * 0.45 * flatZoom);
      setFlatPan((prev) => ({
        x: Math.max(-1.05, Math.min(1.05, prev.x - dx / denom)),
        y: Math.max(-1.05, Math.min(1.05, prev.y - dy / denom)),
      }));
    },
    onPointerUp: (e: React.PointerEvent<HTMLCanvasElement>) => {
      e.stopPropagation();
      flatDragRef.current = null;
    },
    onPointerCancel: () => {
      flatDragRef.current = null;
    },
    onWheel: (e: React.WheelEvent<HTMLCanvasElement>) => {
      e.stopPropagation();
      setFlatZoom((z) =>
        Math.max(1, Math.min(5, Number((z + (e.deltaY < 0 ? 0.35 : -0.35)).toFixed(2))))
      );
    },
  });

  const renderLegendAndVerdict = (large = false) => (
    <>
      {/* Route Color Deviation Legend */}
      <div
        className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-2.5 py-1.5 rounded bg-slate-900/90 border border-slate-700/55 ${
          large ? 'text-[11px]' : 'text-[9.5px]'
        }`}
      >
        <span className="inline-flex items-center gap-1 text-sky-200 font-medium">
          <span className="inline-block w-3 h-[3px] rounded bg-sky-400" />
          Planned Direct (Globe)
        </span>
        <span className="inline-flex items-center gap-1 text-purple-200 font-medium">
          <span className="inline-block w-3 border-t-2 border-dashed border-purple-400" />
          Flat Plane Straight Line
        </span>
        <span className="inline-flex items-center gap-1 text-slate-200 font-medium">
          <span className="inline-block w-2.5 h-[3px] rounded bg-emerald-400" />
          <span className="inline-block w-2 h-[3px] rounded bg-amber-400" />
          <span className="inline-block w-3 h-[3px] rounded bg-rose-500" />
          Actual Taken (Green→Red where deviating)
        </span>
      </div>

      {/* Prominent 1-2 Sentence Flat-vs-Globe Explanation */}
      <div className="rounded-lg bg-amber-950/45 border border-amber-400/55 px-2.5 py-2 space-y-1">
        <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
          <Flag className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          Why This Diversion Makes Sense on Flat Plane vs Globe
        </div>
        <p
          className={`${
            large ? 'text-[12px]' : 'text-[10.5px]'
          } text-amber-50 font-medium leading-snug`}
        >
          {selectedCase.verdictFlatVsGlobe}
        </p>
      </div>
    </>
  );

  return (
    <div className="space-y-2">
      {/* Case Selector Grid */}
      <div className="rounded-lg bg-slate-900/80 border border-sky-500/35 p-2 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div>
            <div className="text-[11px] font-bold text-sky-200 flex items-center gap-1.5">
              <Plane className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              <span>Real Flight Diversions · Planned vs Route Taken</span>
            </div>
            <div className="text-[9.5px] text-slate-300">
              Select a flight below · Zoom into either projection or pop out full inspector
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setPopoutOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-300 text-[10px] font-bold cursor-pointer shadow"
            >
              <Maximize2 className="w-3 h-3" />
              Pop Out &amp; Zoom
            </button>
            {onToggleDiversionOnEarth && (
              <button
                type="button"
                onClick={() =>
                  onToggleDiversionOnEarth(isOverlayActive ? null : selectedCase.id)
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[10px] font-bold cursor-pointer transition-colors ${
                  isOverlayActive
                    ? 'bg-rose-500 text-white border-rose-300 shadow'
                    : 'bg-sky-500/20 hover:bg-sky-500/35 text-sky-100 border-sky-400/60'
                }`}
              >
                <Eye className="w-3 h-3" />
                {isOverlayActive ? 'Hide 3D Diff' : 'Show Diff on 3D Earth'}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
          {EMERGENCY_DIVERSION_CASES.map((c) => {
            const active = c.id === selectedCase.id;
            const live3D = activeDiversionId === c.id;
            const { flightLabel, routeCities } = getFlightCaseButtonLabels(c);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setSelectedId(c.id);
                  if (activeDiversionId && onToggleDiversionOnEarth) {
                    onToggleDiversionOnEarth(c.id);
                  }
                }}
                className={`px-2 py-1.5 rounded-lg border text-left text-[10px] cursor-pointer transition-colors ${
                  active
                    ? 'bg-sky-500 text-slate-950 border-sky-300 shadow font-bold'
                    : 'bg-slate-950/75 text-slate-200 border-slate-700/70 hover:border-sky-400/60 font-semibold'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate font-bold">{flightLabel}</span>
                  {live3D && (
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0" />
                  )}
                </div>
                <div
                  className={`text-[8.5px] font-mono-tabular truncate ${
                    active ? 'text-slate-900/95' : 'text-sky-200/85'
                  }`}
                >
                  {routeCities}
                </div>
                <div
                  className={`text-[8px] truncate ${
                    active ? 'text-slate-900/75' : 'text-slate-400'
                  }`}
                >
                  {c.dateStr}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dual Projection Comparison: Globe (Left) vs Flat Earth Plane (Right) */}
      <div className="rounded-lg bg-slate-950/85 border border-slate-700/65 p-2 space-y-2">
        <div
          className={`grid ${compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-2'} gap-2`}
        >
          {/* Left: Interactive Zoomable 3D Globe Projection */}
          <div className="flex flex-col items-center rounded-lg bg-slate-900/75 border border-slate-700/60 p-1.5">
            <div className="w-full flex items-center justify-between gap-1 mb-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-200">
                <Globe2 className="w-3 h-3 text-sky-300" />
                3D Globe ({globeZoom.toFixed(1)}×)
              </span>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  title="Zoom out Globe"
                  onClick={() => setGlobeZoom((z) => Math.max(1, Number((z - 0.5).toFixed(2))))}
                  className="p-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                >
                  <ZoomOut className="w-2.5 h-2.5" />
                </button>
                <button
                  type="button"
                  title="Zoom in Globe"
                  onClick={() => setGlobeZoom((z) => Math.min(4.5, Number((z + 0.5).toFixed(2))))}
                  className="p-0.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-200 cursor-pointer"
                >
                  <ZoomIn className="w-2.5 h-2.5" />
                </button>
                <button
                  type="button"
                  title="Re-center & reset zoom"
                  onClick={() => {
                    setGlobeView(selectedCase.recommendedViewCenter);
                    setGlobeZoom(1);
                  }}
                  className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[8.5px] text-slate-300 cursor-pointer"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                </button>
                <button
                  type="button"
                  title="Pop out enlarged zoom view"
                  onClick={() => setPopoutOpen(true)}
                  className="p-0.5 rounded bg-slate-800 hover:bg-amber-500/30 text-amber-200 cursor-pointer"
                >
                  <Maximize2 className="w-2.5 h-2.5" />
                </button>
              </div>
            </div>
            <canvas
              ref={globeCanvasRef}
              width={230}
              height={230}
              {...makeGlobePointerProps()}
              className="w-full max-w-[205px] aspect-square rounded-lg cursor-grab active:cursor-grabbing touch-none"
            />
          </div>

          {/* Right: Interactive Zoomable Flat Earth Plane */}
          <div className="flex flex-col items-center rounded-lg bg-slate-900/75 border border-slate-700/60 p-1.5">
            <div className="w-full flex items-center justify-between gap-1 mb-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-200">
                <Flag className="w-3 h-3 text-amber-300" />
                Flat Plane ({flatZoom.toFixed(1)}×)
              </span>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  title="Zoom out Flat Plane"
                  onClick={() => setFlatZoom((z) => Math.max(1, Number((z - 0.5).toFixed(2))))}
                  className="p-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                >
                  <ZoomOut className="w-2.5 h-2.5" />
                </button>
                <button
                  type="button"
                  title="Zoom in Flat Plane"
                  onClick={() => setFlatZoom((z) => Math.min(5, Number((z + 0.5).toFixed(2))))}
                  className="p-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-200 cursor-pointer"
                >
                  <ZoomIn className="w-2.5 h-2.5" />
                </button>
                <button
                  type="button"
                  title="Auto-zoom onto this flight route"
                  onClick={focusFlatRoute}
                  className="p-0.5 rounded bg-slate-800 hover:bg-amber-500/30 text-amber-200 cursor-pointer"
                >
                  <Focus className="w-2.5 h-2.5" />
                </button>
                <button
                  type="button"
                  title="Reset full disk view"
                  onClick={resetFlatDisk}
                  className="p-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                </button>
              </div>
            </div>
            <canvas
              ref={flatCanvasRef}
              width={230}
              height={230}
              {...makeFlatPointerProps()}
              className="w-full max-w-[205px] aspect-square rounded-lg cursor-grab active:cursor-grabbing touch-none"
            />
          </div>
        </div>

        {renderLegendAndVerdict(false)}

        {/* Exact Distance & Deviation Telemetry */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10px]">
          <div className="rounded bg-slate-900/80 border border-sky-500/35 px-2 py-1">
            <div className="text-[8.5px] uppercase text-slate-400">Planned Direct</div>
            <div className="font-mono-tabular font-bold text-sky-300">
              {geom.plannedGlobeKm.toLocaleString('en-US')} km
            </div>
          </div>
          <div className="rounded bg-slate-900/80 border border-emerald-500/35 px-2 py-1">
            <div className="text-[8.5px] uppercase text-slate-400">Actual Flown</div>
            <div className="font-mono-tabular font-bold text-emerald-300">
              {geom.actualTotalKm.toLocaleString('en-US')} km
            </div>
          </div>
          <div className="rounded bg-slate-900/80 border border-rose-500/45 px-2 py-1">
            <div className="text-[8.5px] uppercase text-slate-400">Added Distance</div>
            <div className="font-mono-tabular font-bold text-rose-300">
              +{geom.deltaKm.toLocaleString('en-US')} km (+{geom.deltaPct}%)
            </div>
          </div>
          <div className="rounded bg-slate-900/80 border border-amber-500/40 px-2 py-1">
            <div className="text-[8.5px] uppercase text-slate-400">Stop Off-Track</div>
            <div className="font-mono-tabular font-bold text-amber-300">
              {geom.stopDeviationKm.toLocaleString('en-US')} km off arc
            </div>
          </div>
        </div>
      </div>

      {/* News Headline Clipping Card */}
      <div className="rounded-lg bg-slate-900/85 border border-rose-400/40 p-2.5 space-y-1.5">
        <div className="flex items-start justify-between gap-2 border-b border-slate-700/60 pb-1.5">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-wider text-rose-300">
              <Newspaper className="w-3 h-3 shrink-0" />
              <span>{selectedCase.headline.source}</span>
            </div>
            <div className="text-[9.5px] text-slate-400">
              {selectedCase.headline.authorDate} · {selectedCase.aircraft}
            </div>
          </div>
          <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/50 text-[9px] font-mono-tabular font-bold text-rose-200 shrink-0">
            {selectedCase.flightCode}
          </span>
        </div>

        <h3 className="text-[12px] font-bold text-white leading-snug">
          {selectedCase.headline.headlineText}
        </h3>
        <p className="text-[10px] italic text-slate-300 leading-snug border-l-2 border-rose-400/60 pl-2">
          “{selectedCase.headline.subheadlineQuote}”
        </p>

        {/* Stopover Breakdown */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 bg-slate-950/75 rounded p-1.5 border border-slate-800/80 text-[10px]">
          <div className="flex items-center gap-1 flex-wrap">
            <span className="font-bold text-emerald-300 font-mono-tabular">
              {selectedCase.origin.iata}
            </span>
            <span className="text-slate-400">
              ({geom.actualLeg1Km.toLocaleString('en-US')} km) →
            </span>
            <span className="inline-flex items-center gap-0.5 font-bold text-rose-300 font-mono-tabular">
              <AlertTriangle className="w-3 h-3" />
              {selectedCase.diversionStop.iata} {selectedCase.diversionStop.city}
            </span>
            <span className="text-slate-400">
              → ({geom.actualLeg2Km.toLocaleString('en-US')} km)
            </span>
            <span className="font-bold text-sky-300 font-mono-tabular">
              {selectedCase.plannedDest.iata}
            </span>
          </div>
          <div className="flex items-center gap-1">
            {onFocusStop && (
              <button
                type="button"
                onClick={() =>
                  onFocusStop(
                    selectedCase.diversionStop.lat,
                    selectedCase.diversionStop.lon,
                    `${selectedCase.flightCode} Stop · ${selectedCase.diversionStop.city} (${selectedCase.diversionStop.iata})`
                  )
                }
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-rose-400/50 text-[9.5px] font-semibold text-rose-200 cursor-pointer"
              >
                <MapPin className="w-2.5 h-2.5" />
                Inspect Stop
              </button>
            )}
            {onStartEmergencyRace && selectedCase.raceSubRouteId && (
              <button
                type="button"
                onClick={() => onStartEmergencyRace(selectedCase.raceSubRouteId!)}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/60 text-[9.5px] font-semibold text-sky-200 cursor-pointer"
              >
                <Plane className="w-2.5 h-2.5" />
                Fly Route
              </button>
            )}
          </div>
        </div>

        {/* Globe vs Flat Plane Geometric Comparison */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 border-t border-slate-700/50 text-[9.5px]">
          <div className="rounded bg-sky-950/35 border border-sky-500/35 p-1.5">
            <div className="font-bold text-sky-200 mb-0.5 flex items-center gap-1">
              <Globe2 className="w-3 h-3 shrink-0" />
              On the 3D Globe
            </div>
            <p className="text-slate-300 leading-snug">{selectedCase.globeExplanation}</p>
          </div>
          <div className="rounded bg-amber-950/30 border border-amber-500/35 p-1.5">
            <div className="font-bold text-amber-200 mb-0.5 flex items-center gap-1">
              <Flag className="w-3 h-3 shrink-0" />
              On the Flat Plane (AE)
            </div>
            <p className="text-slate-300 leading-snug">{selectedCase.flatPlaneExplanation}</p>
          </div>
        </div>

        <ul className="text-[9.5px] text-amber-200/90 space-y-0.5 list-disc list-inside">
          {selectedCase.keyFacts.map((kf, idx) => (
            <li key={idx}>{kf}</li>
          ))}
        </ul>
      </div>

      {/* Pop-Out / Fullscreen Zoomable Event & Route Inspector Modal */}
      {popoutOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedCase.title} Pop-Out Route & Event Inspector`}
          onClick={() => setPopoutOpen(false)}
          className="fixed inset-0 z-[80] bg-slate-950/90 backdrop-blur-md p-3 sm:p-6 flex items-start sm:items-center justify-center overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl rounded-2xl bg-slate-900 border border-sky-400/50 shadow-2xl p-3.5 sm:p-5 space-y-3.5 my-auto"
          >
            {/* Modal Top Header */}
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-700/70 pb-2.5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-rose-500 text-white text-[11px] font-mono-tabular font-bold">
                    {selectedCase.flightCode}
                  </span>
                  <h2 className="text-sm sm:text-base font-bold text-white">
                    {selectedCase.title}
                  </h2>
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  {selectedCase.airline} · {selectedCase.aircraft} · {selectedCase.dateStr}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {onToggleDiversionOnEarth && (
                  <button
                    type="button"
                    onClick={() =>
                      onToggleDiversionOnEarth(isOverlayActive ? null : selectedCase.id)
                    }
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                      isOverlayActive
                        ? 'bg-rose-500 text-white border-rose-300'
                        : 'bg-sky-500/25 text-sky-100 border-sky-400/60 hover:bg-sky-500/40'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {isOverlayActive ? 'Hide 3D Diff' : 'Show on 3D Earth'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPopoutOpen(false)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-[11px] font-semibold cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Close
                </button>
              </div>
            </div>

            {/* Flight Switcher Pills */}
            <div className="flex flex-wrap gap-1.5">
              {EMERGENCY_DIVERSION_CASES.map((c) => {
                const active = c.id === selectedCase.id;
                const { flightLabel, routeCities } = getFlightCaseButtonLabels(c);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedId(c.id)}
                    className={`px-2.5 py-1 rounded-lg border text-left text-[10.5px] cursor-pointer transition-colors ${
                      active
                        ? 'bg-sky-500 text-slate-950 border-sky-300 font-bold'
                        : 'bg-slate-950/75 text-slate-200 border-slate-700 hover:border-sky-400/60'
                    }`}
                  >
                    <span className="font-bold">{flightLabel}</span>{' '}
                    <span className="font-mono-tabular opacity-85">({routeCities})</span>
                  </button>
                );
              })}
            </div>

            {/* Hi-DPI Enlarged Twin Canvases */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Pop-Out 3D Globe */}
              <div className="rounded-xl bg-slate-950/85 border border-sky-500/40 p-2.5 flex flex-col items-center space-y-2">
                <div className="w-full flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-200">
                    <Globe2 className="w-4 h-4 text-sky-300" />
                    3D Globe Projection ({globeZoom.toFixed(1)}× · Drag to Spin / Wheel Zoom)
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setGlobeZoom((z) => Math.max(1, Number((z - 0.5).toFixed(2))))}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs cursor-pointer"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      onClick={() => setGlobeZoom((z) => Math.min(4.5, Number((z + 0.5).toFixed(2))))}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-sky-200 text-xs cursor-pointer"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGlobeView(selectedCase.recommendedViewCenter);
                        setGlobeZoom(1);
                      }}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                </div>
                <canvas
                  ref={modalGlobeCanvasRef}
                  width={420}
                  height={420}
                  {...makeGlobePointerProps()}
                  className="w-full max-w-[380px] aspect-square rounded-xl cursor-grab active:cursor-grabbing touch-none border border-slate-800"
                />
              </div>

              {/* Pop-Out Flat Plane */}
              <div className="rounded-xl bg-slate-950/85 border border-amber-500/40 p-2.5 flex flex-col items-center space-y-2">
                <div className="w-full flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-200">
                    <Flag className="w-4 h-4 text-amber-300" />
                    Flat Plane AE Disk ({flatZoom.toFixed(1)}× · Drag to Pan / Wheel Zoom)
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setFlatZoom((z) => Math.max(1, Number((z - 0.5).toFixed(2))))}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs cursor-pointer"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      onClick={() => setFlatZoom((z) => Math.min(5, Number((z + 0.5).toFixed(2))))}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-200 text-xs cursor-pointer"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={focusFlatRoute}
                      className="px-2 py-1 rounded bg-amber-500/25 hover:bg-amber-500/40 border border-amber-400/50 text-amber-100 text-[11px] font-semibold cursor-pointer"
                    >
                      Focus Route
                    </button>
                    <button
                      type="button"
                      onClick={resetFlatDisk}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] cursor-pointer"
                    >
                      Full
                    </button>
                  </div>
                </div>
                <canvas
                  ref={modalFlatCanvasRef}
                  width={420}
                  height={420}
                  {...makeFlatPointerProps()}
                  className="w-full max-w-[380px] aspect-square rounded-xl cursor-grab active:cursor-grabbing touch-none border border-slate-800"
                />
              </div>
            </div>

            {renderLegendAndVerdict(true)}

            {/* How It Happened Timeline + News Source */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
              <div className="rounded-xl bg-slate-950/75 border border-slate-700/60 p-3 space-y-1.5">
                <div className="text-xs font-bold text-emerald-300">
                  How It Happened · Flight Event Timeline
                </div>
                <ol className="space-y-1.5 list-decimal list-inside text-slate-200 leading-snug">
                  {selectedCase.howItHappenedSteps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>
              <div className="rounded-xl bg-slate-950/75 border border-rose-500/35 p-3 space-y-2">
                <div className="text-xs font-bold text-rose-300 flex items-center gap-1.5">
                  <Newspaper className="w-3.5 h-3.5" />
                  {selectedCase.headline.source} · {selectedCase.headline.authorDate}
                </div>
                <div className="font-bold text-white leading-snug">
                  {selectedCase.headline.headlineText}
                </div>
                <p className="italic text-slate-300 border-l-2 border-rose-400/60 pl-2 leading-snug">
                  “{selectedCase.headline.subheadlineQuote}”
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {onFocusStop && (
                    <button
                      type="button"
                      onClick={() => {
                        setPopoutOpen(false);
                        onFocusStop(
                          selectedCase.diversionStop.lat,
                          selectedCase.diversionStop.lon,
                          `${selectedCase.flightCode} Stop · ${selectedCase.diversionStop.city} (${selectedCase.diversionStop.iata})`
                        );
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-rose-400/55 text-rose-200 font-semibold cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      Fly Camera to {selectedCase.diversionStop.city}
                    </button>
                  )}
                  {onStartEmergencyRace && selectedCase.raceSubRouteId && (
                    <button
                      type="button"
                      onClick={() => {
                        setPopoutOpen(false);
                        onStartEmergencyRace(selectedCase.raceSubRouteId!);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold cursor-pointer"
                    >
                      <Plane className="w-3.5 h-3.5" />
                      Launch Plane Race on Route
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
