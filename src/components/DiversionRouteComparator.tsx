import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Eye,
  Flag,
  Globe2,
  MapPin,
  Newspaper,
  Plane,
  RotateCcw,
} from 'lucide-react';
import {
  computeDiversionComparison,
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

  useEffect(() => {
    setGlobeView(selectedCase.recommendedViewCenter);
  }, [selectedCase]);

  const geom = useMemo(
    () => computeDiversionComparison(selectedCase),
    [selectedCase]
  );

  const globeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const flatCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ active: boolean; x: number; y: number } | null>(null);

  // Extract raw minimap pixels once when available for fast globe reprojection
  const minimapSampleRef = useRef<{
    src: HTMLCanvasElement;
    data: Uint8ClampedArray;
    size: number;
  } | null>(null);

  // Render 3D Orthographic Globe projection
  useEffect(() => {
    const cv = globeCanvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const S = cv.width;
    const cx = S / 2;
    const cy = S / 2;
    const R = S * 0.44;

    ctx.clearRect(0, 0, S, S);

    // Subtle atmospheric rim glow
    const rimGrad = ctx.createRadialGradient(cx, cy, R * 0.88, cx, cy, R * 1.07);
    rimGrad.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
    rimGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.07, 0, Math.PI * 2);
    ctx.fill();

    // Rasterize globe continents from engine's minimap canvas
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

    const globeImg = ctx.createImageData(S, S);
    const gData = globeImg.data;
    const phi0 = globeView.lat * RAD_DEG;
    const lam0 = globeView.lon * RAD_DEG;
    const sinPhi0 = Math.sin(phi0);
    const cosPhi0 = Math.cos(phi0);
    const mSample = minimapSampleRef.current;

    for (let py = 0; py < S; py++) {
      for (let px = 0; px < S; px++) {
        const nx = (px - cx) / R;
        const ny = -(py - cy) / R;
        const rho2 = nx * nx + ny * ny;
        if (rho2 > 1) continue;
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
        // Subtle 3D spherical shading
        const shade = 0.58 + 0.42 * Math.max(0, cosC * 0.9 + ny * 0.15 - nx * 0.12);
        const idx = (py * S + px) * 4;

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
            // Land or ocean blend from minimap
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

    // Clip to sphere disk for crisp graticules and route arcs
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();

    // Latitude & Longitude graticules
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 0.85;
    for (let lat = -60; lat <= 60; lat += 30) {
      ctx.beginPath();
      let started = false;
      for (let lon = -180; lon <= 180; lon += 6) {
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
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.32)';
        ctx.stroke();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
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
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (dashed) ctx.setLineDash([4, 3]);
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

    // 1. Flat-Plane Straight Line projected onto the Globe (Violet Dashed)
    drawPolylineOrtho(geom.flatChordPts, 'rgba(192, 132, 252, 0.9)', 1.9, true);

    // 2. Planned Direct Globe Great Circle (Sky Cyan)
    drawPolylineOrtho(geom.plannedGlobePts, '#38bdf8', 2.6, false);

    // 3. Translucent crimson deviation delta connectors on visible hemisphere
    const allActual = [...geom.actualLeg1Pts, ...geom.actualLeg2Pts];
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.25)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < allActual.length; i += 4) {
      const a = allActual[i];
      if (a.deviationKm <= 160) continue;
      // Find closest planned point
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

    // 4. Actual Route Taken (Colored segment-by-segment by deviation from planned route!)
    const drawActualSegmented = (seg: SampledPathPoint[]) => {
      for (let i = 0; i < seg.length - 1; i++) {
        const a = seg[i];
        const b = seg[i + 1];
        const p1 = projectOrtho(a.lon, a.lat, globeView.lat, globeView.lon, cx, cy, R);
        const p2 = projectOrtho(b.lon, b.lat, globeView.lat, globeView.lon, cx, cy, R);
        if (!p1.visible || !p2.visible) continue;
        ctx.strokeStyle = b.colorHex;
        ctx.lineWidth = b.status === 'deviated' ? 3.4 : 2.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.stroke();
      }
    };
    drawActualSegmented(geom.actualLeg1Pts);
    drawActualSegmented(geom.actualLeg2Pts);

    // 5. Waypoint pins & labels
    const drawPin = (
      lon: number,
      lat: number,
      iata: string,
      fill: string,
      halo?: string
    ) => {
      const p = projectOrtho(lon, lat, globeView.lat, globeView.lon, cx, cy, R);
      if (!p.visible) return;
      if (halo) {
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, 7.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = fill;
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, 4.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = 'bold 9.5px ui-monospace, SFMono-Regular, monospace';
      const tw = ctx.measureText(iata).width + 6;
      const lx = Math.min(S - tw - 4, Math.max(4, p.sx - tw / 2));
      const ly = p.sy < 24 ? p.sy + 14 : p.sy - 8;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.86)';
      ctx.fillRect(lx, ly - 9, tw, 12);
      ctx.fillStyle = fill;
      ctx.fillText(iata, lx + 3, ly);
    };

    drawPin(selectedCase.origin.lon, selectedCase.origin.lat, selectedCase.origin.iata, '#34d399');
    drawPin(
      selectedCase.plannedDest.lon,
      selectedCase.plannedDest.lat,
      selectedCase.plannedDest.iata,
      '#38bdf8'
    );
    drawPin(
      selectedCase.diversionStop.lon,
      selectedCase.diversionStop.lat,
      selectedCase.diversionStop.iata,
      '#fb7185',
      'rgba(244, 63, 94, 0.36)'
    );

    ctx.restore();

    // Outer sphere border
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();
  }, [selectedCase, geom, globeView, getMinimapCanvas]);

  // Render Flat Earth Plane (Azimuthal Equidistant Disk) projection
  useEffect(() => {
    const cv = flatCanvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const S = cv.width;
    const cx = S / 2;
    const cy = S / 2;
    const R = S * 0.45;

    const projectFlat = (lon: number, lat: number): [number, number] => {
      const [px, py] = lonLatToPlaneXY(lon, lat);
      return [cx + (px / DISK_RAD) * R, cy + (py / DISK_RAD) * R];
    };

    ctx.clearRect(0, 0, S, S);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();

    const bgGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, R);
    bgGrad.addColorStop(0, '#0c1d38');
    bgGrad.addColorStop(0.78, '#081326');
    bgGrad.addColorStop(1, '#10203a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

    const minimap = getMinimapCanvas?.() ?? null;
    if (minimap) {
      ctx.globalAlpha = 0.94;
      ctx.drawImage(minimap, cx - R, cy - R, R * 2, R * 2);
      ctx.globalAlpha = 1;
    }

    // Crosshairs & Equator ring
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(cx - R, cy);
    ctx.lineTo(cx + R, cy);
    ctx.moveTo(cx, cy - R);
    ctx.lineTo(cx, cy + R);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.3)';
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.5, 0, Math.PI * 2);
    ctx.stroke();

    // 1. Flat Plane Straight Line (Violet Dashed)
    ctx.save();
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.95)';
    ctx.lineWidth = 2.0;
    ctx.setLineDash([4, 3]);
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
    ctx.lineWidth = 2.5;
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

    // 3. Deviation corridor ribs between actual & planned on Flat Disk
    const allActual = [...geom.actualLeg1Pts, ...geom.actualLeg2Pts];
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.26)';
    ctx.lineWidth = 1.2;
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

    // 4. Actual Route Taken (colored by deviation)
    const drawActualFlat = (seg: SampledPathPoint[]) => {
      for (let i = 0; i < seg.length - 1; i++) {
        const a = seg[i];
        const b = seg[i + 1];
        const [x1, y1] = projectFlat(a.lon, a.lat);
        const [x2, y2] = projectFlat(b.lon, b.lat);
        ctx.strokeStyle = b.colorHex;
        ctx.lineWidth = b.status === 'deviated' ? 3.3 : 2.7;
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
      iata: string,
      fill: string,
      halo?: string
    ) => {
      const [x, y] = projectFlat(lon, lat);
      if (halo) {
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(x, y, 7.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = fill;
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(x, y, 4.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = 'bold 9.5px ui-monospace, SFMono-Regular, monospace';
      const tw = ctx.measureText(iata).width + 6;
      const lx = Math.min(S - tw - 4, Math.max(4, x - tw / 2));
      const ly = y < 24 ? y + 14 : y - 8;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
      ctx.fillRect(lx, ly - 9, tw, 12);
      ctx.fillStyle = fill;
      ctx.fillText(iata, lx + 3, ly);
    };

    drawPinFlat(
      selectedCase.origin.lon,
      selectedCase.origin.lat,
      selectedCase.origin.iata,
      '#34d399'
    );
    drawPinFlat(
      selectedCase.plannedDest.lon,
      selectedCase.plannedDest.lat,
      selectedCase.plannedDest.iata,
      '#38bdf8'
    );
    drawPinFlat(
      selectedCase.diversionStop.lon,
      selectedCase.diversionStop.lat,
      selectedCase.diversionStop.iata,
      '#fb7185',
      'rgba(244, 63, 94, 0.36)'
    );

    ctx.restore();

    // Outer Antarctica rim
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();
  }, [selectedCase, geom, getMinimapCanvas]);

  const isOverlayActive = activeDiversionId === selectedCase.id;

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
              Globe Great Circle vs Azimuthal Flat Plane · Color-coded route deviation &amp; news records
            </div>
          </div>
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

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
          {EMERGENCY_DIVERSION_CASES.map((c) => {
            const active = c.id === selectedCase.id;
            const live3D = activeDiversionId === c.id;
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
                className={`px-2 py-1 rounded-lg border text-left text-[10px] font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'bg-sky-500 text-slate-950 border-sky-300 shadow'
                    : 'bg-slate-950/75 text-slate-200 border-slate-700/70 hover:border-sky-400/60'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono-tabular truncate">{c.shortTitle}</span>
                  {live3D && (
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0" />
                  )}
                </div>
                <div
                  className={`text-[8.5px] truncate ${
                    active ? 'text-slate-900/90' : 'text-slate-400'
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
          {/* Left: Interactive 3D Globe Projection */}
          <div className="flex flex-col items-center rounded-lg bg-slate-900/75 border border-slate-700/60 p-1.5">
            <div className="w-full flex items-center justify-between gap-1 mb-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-200">
                <Globe2 className="w-3 h-3 text-sky-300" />
                3D Globe (Drag Spin)
              </span>
              <button
                type="button"
                title="Re-center Globe on this route"
                onClick={() => setGlobeView(selectedCase.recommendedViewCenter)}
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[9px] text-slate-300 cursor-pointer"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                Center
              </button>
            </div>
            <canvas
              ref={globeCanvasRef}
              width={210}
              height={210}
              onPointerDown={(e) => {
                e.stopPropagation();
                (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);
                dragRef.current = { active: true, x: e.clientX, y: e.clientY };
              }}
              onPointerMove={(e) => {
                if (!dragRef.current?.active) return;
                e.stopPropagation();
                const dx = e.clientX - dragRef.current.x;
                const dy = e.clientY - dragRef.current.y;
                dragRef.current.x = e.clientX;
                dragRef.current.y = e.clientY;
                setGlobeView((prev) => ({
                  lon: normLon(prev.lon - dx * 0.75),
                  lat: Math.max(-85, Math.min(85, prev.lat + dy * 0.65)),
                }));
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                dragRef.current = null;
              }}
              onPointerCancel={() => {
                dragRef.current = null;
              }}
              className="w-full max-w-[190px] aspect-square cursor-grab active:cursor-grabbing touch-none"
            />
          </div>

          {/* Right: Azimuthal Flat Earth Plane */}
          <div className="flex flex-col items-center rounded-lg bg-slate-900/75 border border-slate-700/60 p-1.5">
            <div className="w-full flex items-center justify-between gap-1 mb-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-200">
                <Flag className="w-3 h-3 text-amber-300" />
                Flat Plane (AE Disk)
              </span>
              <span className="text-[9px] font-mono-tabular text-slate-400">
                90°N Center
              </span>
            </div>
            <canvas
              ref={flatCanvasRef}
              width={210}
              height={210}
              className="w-full max-w-[190px] aspect-square"
            />
          </div>
        </div>

        {/* Route Color Deviation Legend */}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-2 py-1.5 rounded bg-slate-900/90 border border-slate-700/55 text-[9.5px]">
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

        {/* Verified Aviation & Headline Facts */}
        <ul className="text-[9.5px] text-slate-300 space-y-0.5 list-disc list-inside">
          {selectedCase.headline.summaryFacts.map((fact, idx) => (
            <li key={idx}>{fact}</li>
          ))}
        </ul>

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
    </div>
  );
};
