import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Maximize2,
  Minus,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { KOBAYASHI_MAP_REFERENCE } from '../data/kobayashiLands';
import { DISK_RAD, formatSimUtc, lonLatToPlaneXY, RAD_DEG } from '../engine/astronomy';
import { EngineSnapshot, FlipAxis } from '../types/earth';

interface CompassAndLegendProps {
  snap: EngineSnapshot;
  cupSun: { az: number; alt: number };
  rightDockOpen?: boolean;
  getMinimapCanvas: () => HTMLCanvasElement | null;
  onCloseCoffeeCup: () => void;
  onCloseLegend: () => void;
  onSetCameraHeading: (deg: number) => void;
  onSetCameraTilt: (pitchDeg: number) => void;
  onStepCameraTilt: (deltaDeg: number) => void;
  onSetCameraRoll: (rollDeg: number) => void;
  onToggleFlip: () => void;
  onSetFlipAxis: (axis: FlipAxis) => void;
  onSetExaggeration?: (v: number) => void;
}

const IR_PALETTE = [
  [1, 0.88, 0.15],
  [1, 0.55, 0.08],
  [0.95, 0.15, 0.15],
  [0.85, 0.1, 0.6],
  [0.5, 0.2, 0.9],
];

const COMPASS_TICKS = Array.from({ length: 24 }, (_, i) => i * 15);
const CARDINAL_DIRS: Array<{ deg: number; label: string }> = [
  { deg: 0, label: 'N' },
  { deg: 90, label: 'E' },
  { deg: 180, label: 'S' },
  { deg: 270, label: 'W' },
];
const PITCH_RUNGS = [-60, -45, -30, -15, 15, 30, 45, 60];
const BANK_TICKS = [-60, -45, -30, -15, 0, 15, 30, 45, 60];

const rgbStr = (c: number[]) => `rgb(${c.map((x) => Math.round(x * 255)).join(',')})`;

function formatCompactLat(lat: number): string {
  const dir = lat >= 0 ? 'N' : 'S';
  return `${Math.abs(lat).toFixed(2)}°${dir}`;
}

function formatCompactLon(lon: number): string {
  const norm = (((lon + 180) % 360) + 360) % 360 - 180;
  const dir = norm >= 0 ? 'E' : 'W';
  return `${Math.abs(norm).toFixed(2)}°${dir}`;
}

function formatGyroAltitude(altM: number): { value: string; unit: string } {
  if (!Number.isFinite(altM)) return { value: '0', unit: 'm' };
  const abs = Math.abs(altM);
  const sign = altM < 0 ? '−' : '';
  if (abs < 10000) {
    return { value: `${sign}${Math.round(abs).toLocaleString('en-US')}`, unit: 'm' };
  }
  if (abs < 100000) {
    return { value: `${sign}${(abs / 1000).toFixed(1)}`, unit: 'km' };
  }
  return { value: `${sign}${Math.round(abs / 1000).toLocaleString('en-US')}`, unit: 'km' };
}

export const CompassAndLegend: React.FC<CompassAndLegendProps> = ({
  snap,
  cupSun,
  getMinimapCanvas,
  onCloseCoffeeCup,
  onCloseLegend,
  onSetCameraHeading,
  onSetCameraTilt,
  onStepCameraTilt,
  onSetCameraRoll,
  onToggleFlip,
  onSetFlipAxis,
  onSetExaggeration,
}) => {
  const cupCanvasRef = useRef<HTMLCanvasElement>(null);
  const [cupMinimized, setCupMinimized] = useState(false);
  const [legendMinimized, setLegendMinimized] = useState(false);
  const [hudMinimized, setHudMinimized] = useState(false);
  const [hudClosed, setHudClosed] = useState(false);
  const [tiltOptionsOpen, setTiltOptionsOpen] = useState(false);

  const compassDragRef = useRef<{ startX: number; startHeading: number; moved: boolean } | null>(null);
  const gyroDragRef = useRef<{ startY: number; startPitch: number; moved: boolean } | null>(null);

  useEffect(() => {
    if (!snap.layers.coffeeCup) return;
    const canvas = cupCanvasRef.current;
    if (!canvas) return;
    const cc = canvas.getContext('2d');
    if (!cc) return;

    const W = 240;
    const H = 276;
    const R2 = 88;
    const cx = W / 2;
    const cy = 136;

    const utcFmt = formatSimUtc(snap.simTimeMs);
    const dateStr = utcFmt.dateDisplay;
    const timeStr = utcFmt.timeDisplay;

    cc.clearRect(0, 0, W, H);
    cc.fillStyle = '#0a1120';
    cc.fillRect(0, 0, W, H);

    // Header: Title + Date & Day of Year
    cc.fillStyle = '#e2ecf8';
    cc.font = '600 11.5px Plus Jakarta Sans, system-ui, sans-serif';
    cc.fillText('Coffee-Cup Caustic', 12, 17);

    cc.fillStyle = '#fcd34d';
    cc.font = '500 11px JetBrains Mono, monospace';
    cc.fillText(`${dateStr} · Day ${snap.dayOfYear}/365`, 12, 34);

    // Outer ceramic rim & dark coffee cup interior
    cc.beginPath();
    cc.arc(cx, cy, R2 + 5, 0, Math.PI * 2);
    cc.fillStyle = '#e8e2d8';
    cc.fill();

    cc.beginPath();
    cc.arc(cx, cy, R2, 0, Math.PI * 2);
    cc.fillStyle = '#1d110a';
    cc.fill();

    // Transparent Flat Earth Minimap background clipped inside the cup
    const minimap = getMinimapCanvas();
    cc.save();
    cc.beginPath();
    cc.arc(cx, cy, R2, 0, Math.PI * 2);
    cc.clip();

    if (minimap) {
      cc.globalAlpha = 0.34;
      cc.drawImage(minimap, cx - R2, cy - R2, R2 * 2, R2 * 2);
      cc.globalAlpha = 1;
    }

    // Observer marker on the flat Earth minimap
    const [oxPlane, oyPlane] = lonLatToPlaneXY(snap.obsLon, snap.obsLat);
    const obsMapX = cx + (oxPlane / DISK_RAD) * R2;
    const obsMapY = cy - (oyPlane / DISK_RAD) * R2;
    cc.fillStyle = 'rgba(245, 158, 11, 0.85)';
    cc.beginPath();
    cc.arc(obsMapX, obsMapY, 3, 0, Math.PI * 2);
    cc.fill();

    // Sub-solar point on the flat Earth minimap (shows apparent sun dance across the map!)
    const [sxPlane, syPlane] = lonLatToPlaneXY(snap.sunLon, snap.sunLat);
    const sunMapX = cx + (sxPlane / DISK_RAD) * R2;
    const sunMapY = cy - (syPlane / DISK_RAD) * R2;
    cc.fillStyle = 'rgba(255, 224, 102, 0.9)';
    cc.beginPath();
    cc.arc(sunMapX, sunMapY, 3.6, 0, Math.PI * 2);
    cc.fill();

    // Reflected caustic rays + bright cusp ("2nd sun")
    if (cupSun.alt > 0) {
      const A = cupSun.az * RAD_DEG;
      const d = [-Math.sin(A), Math.cos(A)];
      const e = [-d[1], d[0]];
      const k = Math.min(1, Math.cos(cupSun.alt * RAD_DEG) * 1.15 + 0.15);

      cc.globalCompositeOperation = 'lighter';
      cc.lineWidth = 1.15;
      for (let i = 0; i <= 300; i++) {
        const f = -Math.PI / 2 + 0.02 + (i / 300) * (Math.PI - 0.04);
        const c = Math.cos(f);
        const sn = Math.sin(f);
        const ox = c * d[0] + sn * e[0];
        const oy = c * d[1] + sn * e[1];
        const px = R2 * ox;
        const py = R2 * oy;
        const dn = -(d[0] * ox + d[1] * oy);
        const rx = d[0] - 2 * dn * -ox;
        const ry = d[1] - 2 * dn * -oy;
        const t = -2 * (px * rx + py * ry);
        cc.strokeStyle = `rgba(255,200,110,${0.08 * k})`;
        cc.beginPath();
        cc.moveTo(cx + px, cy + py);
        cc.lineTo(cx + px + rx * t, cy + py + ry * t);
        cc.stroke();
      }

      const gx = cx + (d[0] * R2) / 2;
      const gy = cy + (d[1] * R2) / 2;
      const gr = cc.createRadialGradient(gx, gy, 0, gx, gy, 17);
      gr.addColorStop(0, `rgba(255,250,220,${0.95 * k})`);
      gr.addColorStop(1, 'rgba(255,200,100,0)');
      cc.fillStyle = gr;
      cc.beginPath();
      cc.arc(gx, gy, 17, 0, Math.PI * 2);
      cc.fill();

      cc.globalCompositeOperation = 'source-over';
      cc.fillStyle = '#ffe9a8';
      cc.font = '500 10.5px Plus Jakarta Sans, system-ui, sans-serif';
      cc.fillText(
        'cusp = 2nd "sun"',
        Math.max(cx - R2 + 6, Math.min(cx + R2 - 86, gx - 34)),
        Math.max(cy - R2 + 16, Math.min(cy + R2 - 8, gy + 24))
      );
    }
    cc.restore();

    // Footer: Sun coordinates & UTC time
    cc.fillStyle = '#94a8c4';
    cc.font = '400 10.5px JetBrains Mono, monospace';
    cc.fillText(
      cupSun.alt > 0
        ? `az ${cupSun.az.toFixed(0)}° · alt ${cupSun.alt.toFixed(0)}° · ${timeStr}`
        : `below horizon · ${timeStr}`,
      12,
      252
    );
    cc.fillStyle = '#64748b';
    cc.font = '400 10px Plus Jakarta Sans, system-ui, sans-serif';
    cc.fillText('Gold dot: Lighthouse · Sun dot: Sub-solar', 12, 267);
  }, [
    snap.layers.coffeeCup,
    snap.simTimeMs,
    snap.dayOfYear,
    snap.obsLat,
    snap.obsLon,
    snap.sunLat,
    snap.sunLon,
    cupSun.az,
    cupSun.alt,
    getMinimapCanvas,
  ]);

  const obsAltRounded = Math.round(snap.obsAlt);
  const headingStr = String(((Math.round(snap.compassHeadingDeg) % 360) + 360) % 360).padStart(3, '0');
  const latInside = formatCompactLat(snap.compassFocusLat);
  const lonInside = formatCompactLon(snap.compassFocusLon);
  const altReadout = formatGyroAltitude(snap.gyroCamAltM);
  const pitchShiftPx = Math.max(-34, Math.min(34, snap.gyroPitchDeg * 0.45));
  const pitchSignStr = `${snap.gyroPitchDeg >= 0 ? '+' : '−'}${Math.abs(snap.gyroPitchDeg).toFixed(0)}°`;
  const rollSignStr = `${snap.gyroRollDeg >= 0 ? '+' : '−'}${Math.abs(snap.gyroRollDeg).toFixed(0)}°`;

  return (
    <>
      {/* Calibrated Cockpit Compass (Degrees + Internal Lat/Lon) & Gyroscope (Horizon + Altitude + Tilt Options) */}
      {hudClosed ? (
        <button
          type="button"
          onClick={() => setHudClosed(false)}
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed top-[84px] sm:top-[96px] right-2 sm:right-3 z-10 inline-flex items-center gap-1.5 rounded-lg bg-[#080d18]/90 hover:bg-[#0f172a] border border-sky-400/40 px-2.5 py-1.5 text-[11px] font-semibold text-sky-200 shadow-lg cursor-pointer pointer-events-auto"
          title="Show Compass & Gyroscope"
        >
          <Compass className="w-3.5 h-3.5 text-amber-300" />
          <span className="font-mono tabular-nums">{headingStr}°</span>
          <span className="text-slate-400">·</span>
          <span className="font-mono tabular-nums text-cyan-300">
            {altReadout.value} {altReadout.unit}
          </span>
        </button>
      ) : (
        <div
          className="fixed top-[84px] sm:top-[96px] right-2 sm:right-3 z-10 pointer-events-auto select-none"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {hudMinimized ? (
            <div className="flex items-center gap-2 rounded-xl bg-[#080d18]/92 backdrop-blur-md border border-slate-500/35 px-2.5 py-1.5 shadow-xl text-[11px]">
              <button
                type="button"
                onClick={() => onSetCameraHeading(0)}
                title="Click to snap North (000°)"
                className="font-mono tabular-nums font-bold text-amber-300 hover:text-amber-200 cursor-pointer"
              >
                {headingStr}° {snap.compassCardinal}
              </button>
              <span className="text-slate-500">|</span>
              <span className="font-mono tabular-nums text-sky-200 hidden sm:inline">
                {latInside} {lonInside}
              </span>
              <span className="text-slate-500 hidden sm:inline">|</span>
              <span className="font-mono tabular-nums text-cyan-300">
                {altReadout.value} {altReadout.unit}
              </span>
              <span className="font-mono tabular-nums text-slate-300">P {pitchSignStr}</span>
              <div className="flex items-center gap-1 ml-0.5">
                <button
                  type="button"
                  title="Expand Compass & Gyroscope"
                  aria-label="Expand Compass & Gyroscope"
                  onClick={() => setHudMinimized(false)}
                  className="p-1 rounded-md bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer"
                >
                  <Maximize2 className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Close Compass & Gyroscope"
                  aria-label="Close Compass & Gyroscope"
                  onClick={() => setHudClosed(true)}
                  className="p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>
          ) : (
            <div className="w-[218px] sm:w-[252px] rounded-xl bg-[#070c16]/92 backdrop-blur-md border border-slate-500/35 shadow-2xl overflow-hidden">
              {/* Top Instrument Strip Header */}
              <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-slate-700/60 bg-slate-950/60">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider uppercase text-slate-300">
                  <Compass className="w-3 h-3 text-amber-300" />
                  <span>Nav · Attitude</span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    title="Toggle Gyroscope Tilt & Roll Options"
                    onClick={() => setTiltOptionsOpen((prev) => !prev)}
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border cursor-pointer transition-colors ${
                      tiltOptionsOpen
                        ? 'bg-sky-500/25 border-sky-400/70 text-sky-200'
                        : 'bg-slate-800/85 hover:bg-slate-700 border-slate-600/60 text-slate-300'
                    }`}
                  >
                    <SlidersHorizontal className="w-2.5 h-2.5" />
                    <span>Tilt</span>
                    {tiltOptionsOpen ? (
                      <ChevronUp className="w-2.5 h-2.5" />
                    ) : (
                      <ChevronDown className="w-2.5 h-2.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    title="Minimize Compass & Gyroscope"
                    aria-label="Minimize Compass & Gyroscope"
                    onClick={() => setHudMinimized(true)}
                    className="p-1 rounded bg-slate-800/85 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer"
                  >
                    <Minus className="w-2.5 h-2.5" />
                  </button>
                  <button
                    type="button"
                    title="Close Compass & Gyroscope"
                    aria-label="Close Compass & Gyroscope"
                    onClick={() => setHudClosed(true)}
                    className="p-1 rounded bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              </div>

              {/* Dual Precision Dials: Calibrated Compass + Artificial Horizon Gyroscope */}
              <div className="grid grid-cols-2 gap-1.5 p-2">
                {/* 1. CALIBRATED COMPASS WITH DEGREE NUMBERS & INTERNAL LAT/LON */}
                <div className="flex flex-col items-center">
                  <div
                    className="relative w-[96px] h-[96px] sm:w-[112px] sm:h-[112px] touch-none cursor-ew-resize"
                    title="Drag horizontally to rotate heading · Double-click to snap North (000°)"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                      compassDragRef.current = {
                        startX: e.clientX,
                        startHeading: snap.compassHeadingDeg,
                        moved: false,
                      };
                    }}
                    onPointerMove={(e) => {
                      const d = compassDragRef.current;
                      if (!d) return;
                      const dx = e.clientX - d.startX;
                      if (Math.abs(dx) > 3) d.moved = true;
                      if (d.moved) {
                        onSetCameraHeading(d.startHeading + dx * 0.85);
                      }
                    }}
                    onPointerUp={(e) => {
                      const d = compassDragRef.current;
                      compassDragRef.current = null;
                      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                        e.currentTarget.releasePointerCapture(e.pointerId);
                      }
                      if (d && !d.moved && e.detail >= 2) {
                        onSetCameraHeading(0);
                      }
                    }}
                    onDoubleClick={() => onSetCameraHeading(0)}
                  >
                    <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
                      {/* Outer bezel ring */}
                      <circle
                        cx="60"
                        cy="60"
                        r="57"
                        fill="#050912"
                        stroke="rgba(56,189,248,0.42)"
                        strokeWidth="1.2"
                      />

                      {/* Rotating compass ring: clean N / E / S / W cardinal letters without outer degree clutter */}
                      <g transform={`rotate(${snap.compassDeg} 60 60)`}>
                        {COMPASS_TICKS.map((deg) => {
                          const isCardinal = deg % 90 === 0;
                          const isMajor = deg % 45 === 0;
                          const tickColor =
                            deg === 0
                              ? '#fb7185'
                              : isCardinal
                                ? '#7dd3fc'
                                : isMajor
                                  ? 'rgba(125,211,252,0.55)'
                                  : 'rgba(148,163,184,0.35)';
                          return (
                            <line
                              key={deg}
                              x1="60"
                              y1={isCardinal ? 3.5 : 5}
                              x2="60"
                              y2={isCardinal ? 9.5 : 7.5}
                              stroke={tickColor}
                              strokeWidth={deg === 0 ? 1.8 : isCardinal ? 1.25 : 0.75}
                              transform={`rotate(${deg} 60 60)`}
                            />
                          );
                        })}

                        {CARDINAL_DIRS.map(({ deg, label }) => (
                          <g key={deg} transform={`rotate(${deg} 60 60)`}>
                            <text
                              x="60"
                              y="20.2"
                              textAnchor="middle"
                              fontSize="9.2"
                              fontWeight="800"
                              fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
                              fill={deg === 0 ? '#fb7185' : '#7dd3fc'}
                            >
                              {label}
                            </text>
                          </g>
                        ))}
                      </g>

                      {/* Inner stationary navigation core with Heading + Lat / Lon inside */}
                      <circle
                        cx="60"
                        cy="60"
                        r="31.5"
                        fill="#080e1a"
                        stroke="rgba(56,189,248,0.32)"
                        strokeWidth="1"
                      />
                      <text
                        x="60"
                        y="49.5"
                        textAnchor="middle"
                        fontSize="10.2"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, ui-monospace, monospace"
                        fill="#fcd34d"
                      >
                        {headingStr}° {snap.compassCardinal}
                      </text>
                      <line
                        x1="36"
                        y1="54"
                        x2="84"
                        y2="54"
                        stroke="rgba(148,163,184,0.22)"
                        strokeWidth="0.7"
                      />
                      <text
                        x="60"
                        y="63.5"
                        textAnchor="middle"
                        fontSize="7.4"
                        fontWeight="600"
                        fontFamily="JetBrains Mono, ui-monospace, monospace"
                        fill="#bae6fd"
                      >
                        {latInside}
                      </text>
                      <text
                        x="60"
                        y="73.2"
                        textAnchor="middle"
                        fontSize="7.4"
                        fontWeight="600"
                        fontFamily="JetBrains Mono, ui-monospace, monospace"
                        fill="#6ee7b7"
                      >
                        {lonInside}
                      </text>

                      {/* Fixed top heading pointer triangle */}
                      <polygon points="60,1 56.2,-4.5 63.8,-4.5" fill="#fbbf24" />
                    </svg>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[9.5px] font-semibold tracking-wide text-slate-400">
                    <span>COMPASS</span>
                    <button
                      type="button"
                      onClick={() => onSetCameraHeading(0)}
                      className="px-1 py-0 rounded bg-slate-800 hover:bg-slate-700 text-rose-300 border border-slate-600/60 cursor-pointer"
                      title="Reset Heading to North (000°)"
                    >
                      N 0°
                    </button>
                  </div>
                </div>

                {/* 2. GYROSCOPE (ARTIFICIAL HORIZON WITH ALTITUDE INSIDE) */}
                <div className="flex flex-col items-center">
                  <div
                    className="relative w-[96px] h-[96px] sm:w-[112px] sm:h-[112px] touch-none cursor-ns-resize"
                    title="Drag vertically to tilt camera pitch · Use Tilt button for sliders & roll"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                      gyroDragRef.current = {
                        startY: e.clientY,
                        startPitch: snap.gyroPitchDeg,
                        moved: false,
                      };
                    }}
                    onPointerMove={(e) => {
                      const d = gyroDragRef.current;
                      if (!d) return;
                      const dy = e.clientY - d.startY;
                      if (Math.abs(dy) > 3) d.moved = true;
                      if (d.moved) {
                        onSetCameraTilt(d.startPitch - dy * 0.65);
                      }
                    }}
                    onPointerUp={(e) => {
                      gyroDragRef.current = null;
                      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                        e.currentTarget.releasePointerCapture(e.pointerId);
                      }
                    }}
                  >
                    <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
                      <defs>
                        <clipPath id="gyro-inner-clip">
                          <circle cx="60" cy="60" r="46" />
                        </clipPath>
                        <linearGradient id="gyro-sky-grad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#082f49" />
                          <stop offset="100%" stopColor="#0284c7" />
                        </linearGradient>
                        <linearGradient id="gyro-earth-grad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#7c2d12" />
                          <stop offset="45%" stopColor="#431407" />
                          <stop offset="100%" stopColor="#1e1b18" />
                        </linearGradient>
                      </defs>

                      {/* Outer instrument bezel & bank angle ticks */}
                      <circle
                        cx="60"
                        cy="60"
                        r="57"
                        fill="#050912"
                        stroke="rgba(56,189,248,0.42)"
                        strokeWidth="1.2"
                      />
                      {BANK_TICKS.map((deg) => (
                        <line
                          key={deg}
                          x1="60"
                          y1={deg === 0 || deg % 30 === 0 ? 4 : 5.5}
                          x2="60"
                          y2={deg === 0 || deg % 30 === 0 ? 10.5 : 9}
                          stroke={deg === 0 ? '#fbbf24' : 'rgba(203,213,225,0.65)'}
                          strokeWidth={deg === 0 ? 1.7 : 1}
                          transform={`rotate(${deg} 60 60)`}
                        />
                      ))}
                      {/* Top bank index pointer */}
                      <polygon points="60,1 56.5,-4.2 63.5,-4.2" fill="#fbbf24" />

                      {/* Clipped Moving Artificial Horizon */}
                      <g clipPath="url(#gyro-inner-clip)">
                        <g
                          transform={`translate(60 60) rotate(${-snap.gyroRollDeg}) translate(0 ${pitchShiftPx})`}
                        >
                          {/* Sky hemisphere */}
                          <rect x="-110" y="-140" width="220" height="140" fill="url(#gyro-sky-grad)" />
                          {/* Earth hemisphere */}
                          <rect x="-110" y="0" width="220" height="140" fill="url(#gyro-earth-grad)" />
                          {/* Crisp white/amber horizon reference line */}
                          <line x1="-110" y1="0" x2="110" y2="0" stroke="#f8fafc" strokeWidth="1.35" />

                          {/* Pitch ladder rungs every 15° */}
                          {PITCH_RUNGS.map((deg) => {
                            const yRung = -deg * 0.45;
                            const halfW = deg % 30 === 0 ? 15 : 9;
                            return (
                              <g key={deg}>
                                <line
                                  x1={-halfW}
                                  y1={yRung}
                                  x2={halfW}
                                  y2={yRung}
                                  stroke="rgba(248,250,252,0.78)"
                                  strokeWidth={deg % 30 === 0 ? 1.1 : 0.8}
                                  strokeDasharray={deg < 0 ? '3 2' : undefined}
                                />
                                {deg % 30 === 0 && (
                                  <text
                                    x={halfW + 3}
                                    y={yRung + 2.2}
                                    fontSize="5.4"
                                    fontFamily="JetBrains Mono, ui-monospace, monospace"
                                    fill="rgba(226,232,240,0.9)"
                                  >
                                    {Math.abs(deg)}
                                  </text>
                                )}
                              </g>
                            );
                          })}
                        </g>

                        {/* Bank indicator tick moving at top inside circle */}
                        <polygon
                          points="60,15.5 57.5,20.5 62.5,20.5"
                          fill="#f8fafc"
                          transform={`rotate(${-snap.gyroRollDeg} 60 60)`}
                        />

                        {/* Fixed aircraft pitch-roll reference wings */}
                        <polyline
                          points="36,60 51,60 55,64 60,60 65,64 69,60 84,60"
                          fill="none"
                          stroke="#fbbf24"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <circle cx="60" cy="60" r="1.6" fill="#fbbf24" />

                        {/* Internal Pitch & Roll micro-badges at upper edge inside gyroscope */}
                        <rect
                          x="26"
                          y="22.5"
                          width="68"
                          height="10.5"
                          rx="3"
                          fill="rgba(5,9,18,0.72)"
                        />
                        <text
                          x="44"
                          y="29.8"
                          textAnchor="middle"
                          fontSize="6.4"
                          fontWeight="700"
                          fontFamily="JetBrains Mono, ui-monospace, monospace"
                          fill="#e2e8f0"
                        >
                          P {pitchSignStr}
                        </text>
                        <text
                          x="76"
                          y="29.8"
                          textAnchor="middle"
                          fontSize="6.4"
                          fontWeight="700"
                          fontFamily="JetBrains Mono, ui-monospace, monospace"
                          fill="#93c5fd"
                        >
                          R {rollSignStr}
                        </text>

                        {/* ALTITUDE NUMBERS INSIDE LOWER HEMISPHERE OF GYROSCOPE */}
                        <rect
                          x="23"
                          y="76"
                          width="74"
                          height="23"
                          rx="4"
                          fill="rgba(5,9,18,0.82)"
                          stroke="rgba(56,189,248,0.35)"
                          strokeWidth="0.7"
                        />
                        <text
                          x="60"
                          y="84"
                          textAnchor="middle"
                          fontSize="5.4"
                          fontWeight="700"
                          letterSpacing="0.8"
                          fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
                          fill="#38bdf8"
                        >
                          ALTITUDE
                        </text>
                        <text
                          x="60"
                          y="95"
                          textAnchor="middle"
                          fontSize="9.2"
                          fontWeight="700"
                          fontFamily="JetBrains Mono, ui-monospace, monospace"
                          fill="#f8fafc"
                        >
                          {altReadout.value} {altReadout.unit}
                        </text>
                      </g>

                      {/* Clean inner bezel ring */}
                      <circle
                        cx="60"
                        cy="60"
                        r="46"
                        fill="none"
                        stroke="rgba(148,163,184,0.45)"
                        strokeWidth="1.1"
                      />
                    </svg>
                  </div>

                  {/* Direct Quick Tilt Step Buttons under Gyroscope */}
                  <div className="mt-1 flex items-center gap-1 text-[9.5px] font-semibold tracking-wide text-slate-400">
                    <span>GYRO</span>
                    <button
                      type="button"
                      onClick={() => onStepCameraTilt(-10)}
                      className="px-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600/60 cursor-pointer"
                      title="Tilt camera down −10°"
                    >
                      −10°
                    </button>
                    <button
                      type="button"
                      onClick={() => onStepCameraTilt(10)}
                      className="px-1 rounded bg-slate-800 hover:bg-slate-700 text-sky-200 border border-slate-600/60 cursor-pointer"
                      title="Tilt camera up +10°"
                    >
                      +10°
                    </button>
                  </div>
                </div>

                {/* Vertical Exaggeration Slider loaded directly in NAV · ATTITUDE */}
                {onSetExaggeration && (
                  <div className="col-span-2 mt-0.5 pt-1.5 border-t border-slate-700/55 space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-slate-300">Vertical Exaggeration</span>
                      <span className="font-mono tabular-nums font-bold text-amber-300">
                        {snap.exaggeration}×
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="Vertical Exaggeration"
                      min={10}
                      max={500}
                      step={1}
                      value={snap.exaggeration}
                      onChange={(e) => onSetExaggeration(Number(e.target.value))}
                      className="w-full h-1.5 accent-amber-400 cursor-pointer"
                    />
                    <div className="grid grid-cols-4 gap-1">
                      {[25, 101, 250, 500].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => onSetExaggeration(v)}
                          className={`py-0.5 rounded text-[9.5px] font-mono tabular-nums border cursor-pointer transition-colors ${
                            Math.abs(snap.exaggeration - v) <= 5
                              ? 'bg-amber-500/25 border-amber-400 text-amber-200 font-bold'
                              : 'bg-slate-900/75 hover:bg-slate-800 border-slate-700/70 text-slate-300'
                          }`}
                        >
                          {v}×
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Expandable Gyroscope Tilt, Horizon & Roll Options Drawer */}
              {tiltOptionsOpen && (
                <div className="px-2.5 pb-2.5 pt-1.5 border-t border-slate-700/60 bg-slate-950/75 space-y-2 text-[10.5px]">
                  {/* Camera Pitch / Tilt Slider & Presets */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="font-semibold">Camera Tilt (Pitch)</span>
                      <span className="font-mono tabular-nums text-amber-300 font-bold">
                        {pitchSignStr}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-89}
                      max={88}
                      step={1}
                      value={Math.round(snap.gyroPitchDeg)}
                      onChange={(e) => onSetCameraTilt(Number(e.target.value))}
                      className="w-full h-1.5 accent-amber-400 cursor-pointer"
                    />
                    <div className="grid grid-cols-5 gap-1">
                      {[
                        { label: '−90°', title: 'Top-Down Nadir', val: -89 },
                        { label: '−45°', title: '45° 3D Relief', val: -45 },
                        { label: '0°', title: 'Level Horizon', val: 0 },
                        { label: '+45°', title: 'Skyward Tilt', val: 45 },
                        { label: '+88°', title: 'Zenith Overhead', val: 88 },
                      ].map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          title={p.title}
                          onClick={() => onSetCameraTilt(p.val)}
                          className={`py-0.5 rounded font-mono tabular-nums text-[10px] border cursor-pointer transition-colors ${
                            Math.abs(snap.gyroPitchDeg - p.val) < 6
                              ? 'bg-amber-500/25 border-amber-400 text-amber-200 font-bold'
                              : 'bg-slate-800/90 hover:bg-slate-700 border-slate-700 text-slate-300'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Camera Bank / Roll Slider */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="font-semibold">Horizon Roll (Bank)</span>
                      <div className="flex items-center gap-1">
                        <span className="font-mono tabular-nums text-sky-300 font-bold">
                          {rollSignStr}
                        </span>
                        {Math.abs(snap.gyroRollDeg) > 0.5 && (
                          <button
                            type="button"
                            onClick={() => onSetCameraRoll(0)}
                            title="Level Horizon (0°)"
                            className="p-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 cursor-pointer"
                          >
                            <RotateCcw className="w-2.5 h-2.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <input
                      type="range"
                      min={-60}
                      max={60}
                      step={1}
                      value={Math.round(Math.max(-60, Math.min(60, snap.gyroRollDeg)))}
                      onChange={(e) => onSetCameraRoll(Number(e.target.value))}
                      className="w-full h-1.5 accent-sky-400 cursor-pointer"
                    />
                    <div className="grid grid-cols-3 gap-1">
                      <button
                        type="button"
                        onClick={() => onSetCameraRoll(-15)}
                        className="py-0.5 rounded bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-300 font-mono tabular-nums cursor-pointer"
                      >
                        Bank −15°
                      </button>
                      <button
                        type="button"
                        onClick={() => onSetCameraRoll(0)}
                        className="py-0.5 rounded bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-sky-200 font-semibold cursor-pointer"
                      >
                        Level 0°
                      </button>
                      <button
                        type="button"
                        onClick={() => onSetCameraRoll(15)}
                        className="py-0.5 rounded bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-300 font-mono tabular-nums cursor-pointer"
                      >
                        Bank +15°
                      </button>
                    </div>
                  </div>

                  {/* Flat Disk Underside Flip Option (when in Flat Disk Mode) */}
                  {!snap.globeMode && (
                    <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-slate-800">
                      <button
                        type="button"
                        onClick={onToggleFlip}
                        className={`flex-1 py-1 rounded border text-[10px] font-semibold cursor-pointer transition-colors ${
                          snap.flipped
                            ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                            : 'bg-slate-800/90 hover:bg-slate-700 border-slate-700 text-slate-300'
                        }`}
                      >
                        {snap.flipped ? 'Seabed Underside (180°)' : 'Flip Plate 180°'}
                      </button>
                      <div className="flex items-center rounded border border-slate-700 overflow-hidden">
                        {(['x', 'z'] as const).map((ax) => (
                          <button
                            key={ax}
                            type="button"
                            onClick={() => onSetFlipAxis(ax)}
                            className={`px-2 py-1 text-[10px] font-mono uppercase cursor-pointer ${
                              snap.flipAxis === ax
                                ? 'bg-sky-500/30 text-sky-200 font-bold'
                                : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
                            }`}
                          >
                            {ax}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Coffee-cup caustic canvas with Minimize + Red X */}
      {snap.layers.coffeeCup && (
        <div
          className="fixed left-3 bottom-[82px] z-10 pointer-events-auto"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {cupMinimized ? (
            <div className="flex items-center gap-2 bg-[#0a101d]/94 border border-amber-400/35 rounded-xl px-2.5 py-1.5 shadow-xl text-[11px] text-amber-200 font-semibold">
              <span>Coffee-Cup Caustic</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="Expand Coffee-Cup Caustic"
                  aria-label="Expand Coffee-Cup Caustic"
                  onClick={(e) => {
                    setCupMinimized(false);
                    (e.currentTarget as HTMLElement).blur();
                  }}
                  className="p-1 rounded-md bg-slate-800/85 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer transition-colors"
                >
                  <Maximize2 className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Close Coffee-Cup Caustic"
                  aria-label="Close Coffee-Cup Caustic"
                  onClick={(e) => {
                    onCloseCoffeeCup();
                    (e.currentTarget as HTMLElement).blur();
                  }}
                  className="p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>
          ) : (
            <div className="relative">
              <div className="absolute top-1.5 right-1.5 z-10 flex items-center gap-1">
                <button
                  type="button"
                  title="Minimize Coffee-Cup Caustic"
                  aria-label="Minimize Coffee-Cup Caustic"
                  onClick={(e) => {
                    setCupMinimized(true);
                    (e.currentTarget as HTMLElement).blur();
                  }}
                  className="p-1 rounded-md bg-slate-800/85 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer transition-colors shadow"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Close Coffee-Cup Caustic"
                  aria-label="Close Coffee-Cup Caustic"
                  onClick={(e) => {
                    onCloseCoffeeCup();
                    (e.currentTarget as HTMLElement).blur();
                  }}
                  className="p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer transition-colors shadow"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
              <canvas
                ref={cupCanvasRef}
                width={240}
                height={276}
                className="rounded-xl border border-slate-400/25 shadow-xl block"
              />
            </div>
          )}
        </div>
      )}

      {/* Dynamic Legend */}
      {snap.layers.legend && (
        <div
          className="hidden xl:block fixed bottom-[76px] right-[202px] z-10 w-[224px] bg-[#0a101d]/92 border border-slate-400/20 rounded-xl px-3 py-2.5 text-xs shadow-xl pointer-events-auto"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
            <button
              type="button"
              title={legendMinimized ? 'Expand Legend' : 'Minimize Legend'}
              aria-label={legendMinimized ? 'Expand Legend' : 'Minimize Legend'}
              onClick={(e) => {
                setLegendMinimized((prev) => !prev);
                (e.currentTarget as HTMLElement).blur();
              }}
              className="p-1 rounded-md bg-slate-800/85 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer transition-colors"
            >
              {legendMinimized ? <Maximize2 className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
            </button>
            <button
              type="button"
              title="Close Legend"
              aria-label="Close Legend"
              onClick={(e) => {
                onCloseLegend();
                (e.currentTarget as HTMLElement).blur();
              }}
              className="p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
          {legendMinimized ? (
            <div className="font-semibold text-slate-200 pr-12 truncate">
              Legend · {snap.mode === 'lidarXray' ? 'LiDAR' : snap.mode === 'bathymetry' ? 'Sea Depths' : snap.mode === 'reliefSlope' ? 'Slope' : snap.mode === 'twilight' ? 'Twilight / Dämmerung' : snap.mode === 'magneticOnly' ? 'Magnetic' : snap.mode}
            </div>
          ) : (
            <>
        {snap.mode === 'terrain' && (
          <>
            <div className="font-semibold text-slate-100">Elevation / Depth</div>
            <div
              className="h-3 rounded my-1.5"
              style={{
                background:
                  'linear-gradient(90deg,#730a8c 0%,#1f0a4d 8%,#0a2473 25%,#2480d9 45%,#59ccf7 54.5%,#14802e 55.5%,#8dcc40 61%,#fae040 69%,#ff8020 79%,#f52650 88%,#ff14c7 95%,#ff73ff 100%)',
              }}
            />
            <div className="flex justify-between text-[11px] text-slate-400 font-mono-tabular">
              <span>−11 km</span>
              <span>0 m</span>
              <span>+9 km</span>
            </div>
            <div className="mt-2 pt-1.5 border-t border-slate-700/50">
              <div className="text-[10.5px] font-semibold text-pink-200">Antarctica Ice &amp; Peaks</div>
              <div
                className="h-2.5 rounded my-1"
                style={{
                  background:
                    'linear-gradient(90deg,#faf2f7 0%,#facce0 22%,#f594c2 48%,#e3579e 70%,#bd2675 84%,#fff0fa 100%)',
                }}
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-mono-tabular">
                <span>0 m Shelf</span>
                <span>2.5 km Dome</span>
                <span>4.9 km Peak</span>
              </div>
            </div>
          </>
        )}

        {snap.mode === 'lidarXray' && (
          <>
            <div className="font-semibold text-teal-200">NASA LiDAR Super X-Ray</div>
            <div
              className="h-3 rounded my-1.5"
              style={{
                background:
                  'linear-gradient(90deg,#040e1c 0%,#0b3b54 25%,#149bb3 52%,#8cf3ff 78%,#fbbf24 100%)',
              }}
            />
            <div className="flex justify-between text-[11px] text-slate-400 font-mono-tabular">
              <span>Basin</span>
              <span>Bare Earth</span>
              <span>Ridge / Mound</span>
            </div>
            <div className="text-[10.5px] text-slate-400 mt-0.5">
              Canopy-stripped Local Relief · 250 m scan lines
            </div>
          </>
        )}

        {snap.mode === 'infrared' && (
          <div className="space-y-1">
            <div className="font-semibold text-slate-100">
              Infrared · above {obsAltRounded.toLocaleString('en-US')} m
            </div>
            {IR_PALETTE.map((col, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 text-[11px] font-mono-tabular text-slate-300"
              >
                <span
                  className="inline-block w-5 h-2.5 rounded-sm shrink-0"
                  style={{ background: rgbStr(col) }}
                />
                <span>
                  {obsAltRounded + idx * snap.bandStep} – {obsAltRounded + (idx + 1) * snap.bandStep} m
                </span>
              </div>
            ))}
            <div className="text-[11px] text-slate-400 pt-0.5">Dimmed terrain = below observer</div>
          </div>
        )}

        {snap.mode === 'sight' && (
          <div className="space-y-1">
            <div className="font-semibold text-slate-100">
              Eye of Sight · {obsAltRounded.toLocaleString('en-US')} m
            </div>
            <div className="text-[11px] text-amber-200">Illuminated terrain = visible</div>
            <div className="text-[11px] text-slate-400">Dimmed terrain = occluded by relief</div>
          </div>
        )}

        {snap.mode === 'bathymetry' && (
          <>
            <div className="font-semibold text-slate-100 pr-6">Sea Depths (Bathymetry)</div>
            <div
              className="h-3 rounded my-1.5"
              style={{
                background:
                  'linear-gradient(90deg,#ff993d 0%,#db2994 18%,#5714a3 36%,#0f2485 56%,#0d52c2 75%,#1a94eb 88%,#42d9e0 100%)',
              }}
            />
            <div className="flex justify-between text-[11px] text-slate-400 font-mono-tabular">
              <span>−11 km</span>
              <span>−5.5 km</span>
              <span>0 m</span>
            </div>
            <div className="text-[10.5px] text-cyan-300/90 mt-1">
              Dots: <span className="text-sky-400">Blue</span> ↔ <span className="text-rose-400">Red</span> opposing ·{' '}
              <span className="text-white font-semibold">White</span> on intersect
            </div>
          </>
        )}

        {snap.mode === 'reliefSlope' && (
          <>
            <div className="font-semibold text-slate-100 pr-6">Tectonic Slope &amp; Relief</div>
            <div
              className="h-3 rounded my-1.5"
              style={{
                background:
                  'linear-gradient(90deg,#121f38 0%,#1a858c 28%,#f5b82e 60%,#fa422e 82%,#ffe0b8 100%)',
              }}
            />
            <div className="flex justify-between text-[11px] text-slate-400 font-mono-tabular">
              <span>Flat Basin</span>
              <span>Ridge</span>
              <span>Steep Scarp</span>
            </div>
          </>
        )}

        {snap.mode === 'magneticOnly' && (
          <div className="space-y-1.5">
            <div className="font-semibold text-slate-100 pr-6">Magnetic Field Only</div>
            <div
              className="h-2.5 rounded"
              style={{
                background: 'linear-gradient(90deg, #38bdf8 0%, #ffffff 50%, #ef4444 100%)',
              }}
            />
            <div className="flex justify-between text-[11px] font-mono-tabular">
              <span className="text-sky-400">North (+)</span>
              <span className="text-white">Collide</span>
              <span className="text-rose-400">South (−)</span>
            </div>
            <div className="text-[11px] text-slate-400">
              Model:{' '}
              {snap.magneticPreset === 'twoRing'
                ? '2-Ring Coaxial'
                : snap.magneticPreset === 'equatorRing'
                  ? 'Single Equator Ring'
                  : snap.magneticPreset === 'planeOfInertia'
                    ? 'Big Apple · Plane of Inertia'
                    : snap.magneticPreset === 'birkelandHelix'
                      ? 'Birkeland Vortex Helix'
                      : snap.magneticPreset === 'doubleTorusCell'
                        ? 'Dual Ferrocell 8-Lobe'
                        : snap.magneticPreset === 'kobayashiOuterRing'
                          ? 'Kobayashi Outer 32-Land Ring'
                          : '4-Magnet 90° Funnel'}
            </div>
            <div className="text-[10.5px] text-cyan-300/90">
              {snap.magneticFlowMode === 'dc' ? 'DC Toroidal' : 'AC Oscillating'} · Dots {snap.magDotScale.toFixed(1)}× · Lines {snap.magLineWidth.toFixed(1)}×
            </div>
            {snap.layers.aurora && (
              <div className="text-[10.5px] text-emerald-300/90">
                Aurora Oval: {snap.auroraMinLatDeg}°N–{snap.auroraMaxLatDeg}°N
              </div>
            )}
          </div>
        )}

        {snap.mode === 'weather' && (
          <div className="space-y-1.5">
            <div className="font-semibold text-cyan-200 pr-6">Live Clouds &amp; Wind</div>
            <div className="space-y-1 text-[10.5px] text-slate-300">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-1.5 rounded-sm bg-slate-100 inline-block" />
                  High Cirrus (Ci)
                </span>
                <span className="font-mono-tabular text-slate-400">7–12 km</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-2 rounded-sm bg-slate-300 inline-block" />
                  Mid Altostratus (As)
                </span>
                <span className="font-mono-tabular text-slate-400">2.8–5.8 km</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-2.5 rounded-full bg-white inline-block" />
                  Low Cumulus / Stratus
                </span>
                <span className="font-mono-tabular text-slate-400">0.5–2.9 km</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-2.5 rounded-sm bg-amber-300 inline-block" />
                  Cumulonimbus (Cb)
                </span>
                <span className="font-mono-tabular text-slate-400">1–12.4 km</span>
              </div>
            </div>
            <div className="text-[10.5px] text-sky-300/90 pt-0.5 border-t border-slate-700/50">
              Blue shafts = Light Rain · White shafts = Snow · Cyan arrows = Wind vector
            </div>
          </div>
        )}
        {snap.mode === 'twilight' && (
          <div className="space-y-1.5">
            <div className="font-semibold text-amber-200 pr-6">Twilight &amp; Dämmerung</div>
            <div
              className="h-3 rounded my-1"
              style={{
                background:
                  'linear-gradient(90deg,#03060f 0%,#0b1433 24%,#1d3b78 44%,#a83b66 64%,#f58024 82%,#ffe09e 100%)',
              }}
            />
            <div className="flex justify-between text-[10.5px] text-slate-400 font-mono-tabular">
              <span>Night &lt;−18°</span>
              <span>Astro −12°</span>
              <span>Naut −6°</span>
              <span>Civil 0°</span>
            </div>
            <div className="text-[10.5px] text-amber-200/85 pt-0.5 border-t border-slate-700/50">
              Deep darkened night sky &amp; horizon Dämmerung scatter · visible in Walk 0 m &amp; Lighthouse modes
            </div>
          </div>
        )}
        {snap.layers.kobayashiOuter && !snap.globeMode && (
          <div className="pt-1 mt-1 border-t border-slate-700/55 text-[10px] text-teal-200/90 leading-snug">
            <span className="font-semibold text-teal-100">{KOBAYASHI_MAP_REFERENCE.shortTitle}</span>
            {' · '}
            <span className="text-slate-300">
              “Was This World Map Made Ten Centuries Ago?” (1907, Honolulu)
            </span>
          </div>
        )}
            </>
          )}
        </div>
      )}
    </>
  );
};
