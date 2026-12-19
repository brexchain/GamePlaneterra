import React, { useEffect, useRef, useState } from 'react';
import {
  Compass,
  Eye,
  Globe2,
  Maximize2,
  Minus,
  Move,
  Pause,
  Play,
  SlidersHorizontal,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import {
  PUNTA_ARENAS_LAT,
  PUNTA_ARENAS_LON,
  UNION_GLACIER_LAT,
  UNION_GLACIER_LON,
  computeTfeUnionTelemetry,
  findStationSolarEvents,
} from '../engine/astronomy';
import {
  FirmamentShapeMode,
  MAX_DOME_CONVEXITY,
  MAX_DOME_HEIGHT,
  MAX_SHELL_THICKNESS,
  MAX_WATER_IOR,
  MIN_DOME_CONVEXITY,
  MIN_DOME_HEIGHT,
  MIN_SHELL_THICKNESS,
  MIN_WATER_IOR,
} from '../engine/domeRaytracer';
import { useDraggablePanel } from '../hooks/useDraggablePanel';
import { EngineSnapshot, VisionDomeStationId } from '../types/earth';

interface TfeUnionCardProps {
  snap: EngineSnapshot;
  rightDockOpen?: boolean;
  onClose: () => void;
  onSelectStation?: (station: VisionDomeStationId) => void;
  onJumpPhase?: (
    phase: 'sunrise' | 'noon' | 'sunset' | 'midnight',
    datePreset?: 'today' | 'equinox' | 'dec14' | 'solstice'
  ) => void;
  onJumpCheckpoint: (utcHour: 0 | 6 | 12 | 18, solsticeDec21?: boolean) => void;
  onToggleVisionDome?: (enabled: boolean) => void;
  onToggleEyeView: () => void;
  onToggleSecondSun: (enabled: boolean) => void;
  onToggleKobayashiOuter?: (enabled: boolean) => void;
  onToggleStripDaylight: (enabled: boolean) => void;
  onSetDomeParams?: (opts: {
    height?: number;
    convexity?: number;
    shape?: FirmamentShapeMode;
    waterIor?: number;
    shellThickness?: number;
  }) => void;
  onFocusWanderingStar?: (id: string) => void;
  onToggleGlobe: () => void;
  onSetPlaying: (playing: boolean) => void;
}

const CHECKPOINTS: ReadonlyArray<{
  utcHour: 0 | 6 | 12 | 18;
  label: string;
  sub: string;
}> = [
  { utcHour: 6, label: '06h S', sub: '13.1°' },
  { utcHour: 12, label: '12h E', sub: '24.3°' },
  { utcHour: 18, label: '18h N', sub: '33.4°' },
  { utcHour: 0, label: '00h W', sub: '21.4°' },
];

function azCardinal(azDeg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round((((azDeg % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}

function formatUtcStamp(simTimeMs: number): string {
  const d = new Date(simTimeMs);
  const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][
    d.getUTCMonth()
  ];
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${d.getUTCFullYear()} ${mon} ${dd} · ${hh}:${mm} UTC`;
}

export const TfeUnionCard: React.FC<TfeUnionCardProps> = ({
  snap,
  rightDockOpen = false,
  onClose,
  onSelectStation,
  onJumpPhase,
  onJumpCheckpoint,
  onToggleVisionDome,
  onToggleEyeView,
  onToggleSecondSun,
  onToggleKobayashiOuter,
  onToggleStripDaylight,
  onSetDomeParams,
  onFocusWanderingStar,
  onToggleGlobe,
  onSetPlaying,
}) => {
  const [minimized, setMinimized] = useState(false);
  const [activeDatePreset, setActiveDatePreset] = useState<'today' | 'equinox' | 'dec14' | 'solstice'>(
    snap.tfeStationId === 'puntaArenas' ? 'today' : 'dec14'
  );
  const radarRef = useRef<HTMLCanvasElement | null>(null);
  const { setPanelRef, dragStyle, isDragging, dragHandleProps } = useDraggablePanel();

  const stationId: VisionDomeStationId = snap.tfeStationId ?? 'unionGlacier';
  const isPunta = stationId === 'puntaArenas';
  const obsLat = isPunta ? PUNTA_ARENAS_LAT : UNION_GLACIER_LAT;
  const obsLon = isPunta ? PUNTA_ARENAS_LON : UNION_GLACIER_LON;

  const telem = computeTfeUnionTelemetry(
    snap.simTimeMs,
    undefined,
    snap.domeHeight,
    snap.domeConvexity,
    snap.firmamentShape,
    snap.firmamentWaterIor,
    snap.firmamentShellThickness,
    obsLat,
    obsLon
  );
  const events = findStationSolarEvents(obsLat, obsLon, snap.simTimeMs);
  const utcDate = new Date(snap.simTimeMs);
  const activeHour = utcDate.getUTCHours();
  const isDec21 = utcDate.getUTCMonth() === 11 && utcDate.getUTCDate() === 21;
  const isPlaying = Math.abs(snap.timeSpeed) >= 60;
  const shadowAz = telem.obsShadowAz;

  const fmtUtcHm = (ms: number | null) => {
    if (ms === null || !Number.isFinite(ms)) return '—';
    const d = new Date(ms);
    return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')} UTC`;
  };

  const blurOnDone = (e: React.SyntheticEvent<HTMLElement>) => {
    (e.currentTarget as HTMLElement).blur();
  };

  useEffect(() => {
    if (minimized) return;
    const canvas = radarRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 176;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const R = 68;
    const azToXY = (azDeg: number, r: number) => {
      const a = (azDeg * Math.PI) / 180;
      return {
        x: cx + Math.sin(a) * r,
        y: cy - Math.cos(a) * r,
      };
    };

    // Deep sky radar dial background
    ctx.fillStyle = '#060c18';
    ctx.beginPath();
    ctx.arc(cx, cy, R + 12, 0, Math.PI * 2);
    ctx.fill();

    // Northern Straight Flat-Disk Sector (319 deg NW to 42 deg NE)
    ctx.fillStyle = 'rgba(249, 115, 22, 0.16)';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, R, ((-41 - 90) * Math.PI) / 180, ((42 - 90) * Math.PI) / 180);
    ctx.closePath();
    ctx.fill();

    // Rim-focus 2nd Sun Ice-Wall Glare Sector (~148 deg SE to 212 deg SW)
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.38)';
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(cx, cy, R - 4, ((148 - 90) * Math.PI) / 180, ((212 - 90) * Math.PI) / 180);
    ctx.stroke();
    ctx.setLineDash([]);

    // Concentric elevation & full 360-deg rings
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
    ctx.lineWidth = 1;
    for (const frac of [0.35, 0.68, 1]) {
      ctx.beginPath();
      ctx.arc(cx, cy, R * frac, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Cyan 360-deg Observed Sky Loop
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.84, 0, Math.PI * 2);
    ctx.stroke();

    // N / E / S / W Crosshairs + Cardinal Labels
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, cy - R);
    ctx.lineTo(cx, cy + R);
    ctx.moveTo(cx - R, cy);
    ctx.lineTo(cx + R, cy);
    ctx.stroke();

    ctx.font = 'bold 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('N', cx, cy - R - 8);
    ctx.fillStyle = '#f43f5e';
    ctx.fillText('S', cx, cy + R + 9);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('E', cx + R + 9, cy);
    ctx.fillText('W', cx - R - 9, cy);

    // Magenta Horizontal Deflection Arc (flatSunAz -> obsSunAz)
    const startRad = ((telem.flatSunAz - 90) * Math.PI) / 180;
    const endRad = ((telem.flatSunAz + telem.bendDeltaAzDeg - 90) * Math.PI) / 180;
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.56, startRad, endRad, telem.bendDeltaAzDeg < 0);
    ctx.stroke();

    // 24h Observed Pole Shadow Arrow (Rose)
    const shPt = azToXY(shadowAz, R * 0.72);
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(shPt.x, shPt.y);
    ctx.stroke();
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(shPt.x, shPt.y, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Flat Straight Real-Sun Pole Shadow Arrow (Dashed Orange)
    const realShPt = azToXY(telem.realShadowAz, R * 0.64);
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(realShPt.x, realShPt.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // 2nd-Sun Dome Caustic Pole Shadow Arrow (Dashed Teal)
    const secShPt = azToXY(telem.secondSunShadowAz, R * 0.68);
    ctx.strokeStyle = '#2dd4bf';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(secShPt.x, secShPt.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Gold 2nd Sun Cusp Sightline
    const cuspPt = azToXY(telem.cuspAz, R * 0.78);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cuspPt.x, cuspPt.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(cuspPt.x, cuspPt.y - 4.5);
    ctx.lineTo(cuspPt.x + 4.5, cuspPt.y);
    ctx.lineTo(cuspPt.x, cuspPt.y + 4.5);
    ctx.lineTo(cuspPt.x - 4.5, cuspPt.y);
    ctx.closePath();
    ctx.fill();

    // Teal Live Dome-Caustic Outer Cold Hotspot Sightline
    const outerPt = azToXY(telem.outerHotspotAz, R * 0.96);
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.9)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(outerPt.x, outerPt.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#2dd4bf';
    ctx.beginPath();
    ctx.arc(outerPt.x, outerPt.y, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#99f6e4';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(outerPt.x, outerPt.y, 6.8, 0, Math.PI * 2);
    ctx.stroke();

    // Amber Straight Flat-Disk Sun Ray
    const flatPt = azToXY(telem.flatSunAz, R * 0.9);
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(flatPt.x, flatPt.y);
    ctx.stroke();
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(flatPt.x, flatPt.y, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Cyan Observed 360-deg Sun Vector + Reticle
    const obsPt = azToXY(telem.obsSunAz, R * 0.84);
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(obsPt.x, obsPt.y);
    ctx.stroke();
    ctx.fillStyle = '#ecfeff';
    ctx.beginPath();
    ctx.arc(obsPt.x, obsPt.y, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(obsPt.x, obsPt.y, 7.5, 0, Math.PI * 2);
    ctx.stroke();

    // Union Glacier Gnomon Pole Center Dot
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }, [
    minimized,
    shadowAz,
    telem.bendDeltaAzDeg,
    telem.cuspAz,
    telem.flatSunAz,
    telem.obsSunAz,
    telem.outerHotspotAz,
    telem.realShadowAz,
    telem.secondSunShadowAz,
  ]);

  return (
    <aside
      ref={setPanelRef}
      style={dragStyle}
      aria-label="Union Glacier Dec 14 TFE Anniversary Card"
      className={`fixed top-[96px] z-20 w-[min(358px,calc(100vw-16px))] max-h-[calc(100vh-176px)] overflow-y-auto drawer-scroll bg-[#070d1a]/95 border border-cyan-400/50 rounded-xl p-3 shadow-2xl pointer-events-auto space-y-2.5 text-xs transition-[right] duration-150 ${
        rightDockOpen ? 'right-2 md:right-[296px]' : 'right-2 md:right-3'
      } ${isDragging ? 'ring-1 ring-cyan-400/80' : ''}`}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Draggable Header */}
      <div
        {...dragHandleProps}
        className="flex items-start justify-between gap-2 cursor-grab active:cursor-grabbing select-none"
      >
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[10.5px] uppercase tracking-wider font-semibold text-cyan-300">
            <Move className="w-3 h-3 text-slate-400 shrink-0" />
            <Compass className="w-3.5 h-3.5 shrink-0" />
            <span>{isPunta ? 'Atmospheric Vision Dome' : 'Dec 14, 2024 · TFE 2-Yr Check'}</span>
          </div>
          <h2 className="text-sm font-bold text-slate-100 leading-snug truncate mt-0.5">
            {isPunta
              ? 'Punta Arenas · Sunrise & Sunset'
              : 'Union Glacier · 24h Sun vs Flat Disk'}
          </h2>
          <div className="text-[10.5px] text-slate-400 font-mono-tabular truncate">
            {Math.abs(obsLat).toFixed(2)}° S, {Math.abs(obsLon).toFixed(2)}° W · {formatUtcStamp(snap.simTimeMs)}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            title={minimized ? 'Expand TFE Telemetry' : 'Minimize TFE Telemetry'}
            aria-label={minimized ? 'Expand TFE Telemetry' : 'Minimize TFE Telemetry'}
            onClick={(e) => {
              setMinimized((p) => !p);
              blurOnDone(e);
            }}
            className="p-1 rounded-md bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer transition-colors"
          >
            {minimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            title="Close Union Glacier TFE Mode"
            aria-label="Close Union Glacier TFE Mode"
            onClick={(e) => {
              onClose();
              blurOnDone(e);
            }}
            className="p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!minimized && (
        <>
          {/* 2-Tab Station Switcher + Sunrise / Sunset Events */}
          {onSelectStation && (
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-900/90 border border-slate-700/60 p-1">
              <button
                type="button"
                aria-pressed={!isPunta}
                onClick={(e) => {
                  onSelectStation('unionGlacier');
                  blurOnDone(e);
                }}
                className={`py-1 px-2 rounded-md text-[10.5px] font-semibold cursor-pointer transition-colors ${
                  !isPunta
                    ? 'bg-cyan-500 text-slate-950 shadow'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                Union Glacier · 79.8°S
              </button>
              <button
                type="button"
                aria-pressed={isPunta}
                onClick={(e) => {
                  onSelectStation('puntaArenas');
                  blurOnDone(e);
                }}
                className={`py-1 px-2 rounded-md text-[10.5px] font-semibold cursor-pointer transition-colors ${
                  isPunta
                    ? 'bg-amber-400 text-slate-950 shadow'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                Punta Arenas · 53.2°S
              </button>
            </div>
          )}

          {/* Solar Event & Daylight Readout */}
          <div className="rounded-lg bg-slate-900/85 border border-slate-700/60 px-2 py-1.5 font-mono-tabular text-[10px] space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400 uppercase text-[9.5px] font-semibold">
                {events.regime === 'midnightSun'
                  ? '24h Midnight Sun Regime'
                  : events.regime === 'polarNight'
                    ? 'Polar Night Regime'
                    : `${events.daylightHours.toFixed(1)}h Daylight Cycle`}
              </span>
              <span className="text-amber-300 font-semibold">{telem.localSolarTimeLabel}</span>
            </div>
            <div className="grid grid-cols-2 gap-x-2 text-slate-200">
              <span>
                Rise:{' '}
                <strong className="text-emerald-300">
                  {events.sunriseUtcMs !== null ? fmtUtcHm(events.sunriseUtcMs) : 'None'}
                </strong>
                {events.sunriseAzDeg !== null && ` (${Math.round(events.sunriseAzDeg)}°)`}
              </span>
              <span className="text-right">
                Set:{' '}
                <strong className="text-orange-300">
                  {events.sunsetUtcMs !== null ? fmtUtcHm(events.sunsetUtcMs) : 'None'}
                </strong>
                {events.sunsetAzDeg !== null && ` (${Math.round(events.sunsetAzDeg)}°)`}
              </span>
            </div>
          </div>

          {/* Radar + Legend */}
          <div className="flex items-center gap-2.5 rounded-lg bg-slate-900/90 border border-slate-700/60 p-2">
            <canvas
              ref={radarRef}
              width={176}
              height={176}
              className="w-[148px] h-[148px] shrink-0 rounded-full border border-slate-700/70"
            />
            <div className="min-w-0 flex-1 space-y-1 text-[10px] leading-tight">
              <div className="font-semibold text-slate-200 uppercase tracking-wide text-[9.5px]">
                Gnomon Pole Radar
              </div>
              <div className="flex items-center gap-1.5 text-cyan-200">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-300 border border-cyan-100 shrink-0" />
                <span>360° Filmed Sky Loop</span>
              </div>
              <div className="flex items-center gap-1.5 text-orange-200">
                <span className="w-2.5 h-2.5 rounded-full bg-orange-400 shrink-0" />
                <span>Real Sun Ray &amp; Shadow</span>
              </div>
              <div className="flex items-center gap-1.5 text-teal-200">
                <span className="w-2.5 h-2.5 rounded-full bg-teal-400 border border-teal-100 shrink-0" />
                <span>2nd Sun Caustic &amp; Shadow</span>
              </div>
              <div className="flex items-center gap-1.5 text-rose-200">
                <span className="w-2.5 h-0.5 bg-rose-400 shrink-0" />
                <span>24h Ellipse Shadow</span>
              </div>
              <div className="flex items-center gap-1.5 text-yellow-200">
                <span className="w-2.5 h-2.5 rotate-45 bg-yellow-300 shrink-0" />
                <span>Inner Caustic Cusp</span>
              </div>
              <div className="flex items-center gap-1.5 text-fuchsia-200">
                <span className="w-2.5 h-0.5 bg-fuchsia-400 shrink-0" />
                <span>Horizontal ΔAz Bend</span>
              </div>
            </div>
          </div>

          {/* 2x2 Sightline Telemetry + Live Dual Pole Shadow Strip */}
          <div className="grid grid-cols-2 gap-1.5 font-mono-tabular">
            <div className="rounded-lg bg-cyan-950/35 border border-cyan-400/40 px-2 py-1.5">
              <div className="text-[9.5px] uppercase tracking-wide text-cyan-300 font-semibold">
                Observed 360° Sky
              </div>
              <div className="text-[12px] font-bold text-slate-100 mt-0.5">
                {Math.round(telem.obsSunAz)}° {azCardinal(telem.obsSunAz)} · +{telem.obsSunAlt.toFixed(1)}°
              </div>
            </div>
            <div className="rounded-lg bg-orange-950/35 border border-orange-400/40 px-2 py-1.5">
              <div className="text-[9.5px] uppercase tracking-wide text-orange-300 font-semibold">
                Flat Straight Ray
              </div>
              <div className="text-[12px] font-bold text-slate-100 mt-0.5">
                {Math.round(telem.flatSunAz)}° {azCardinal(telem.flatSunAz)} · +{telem.flatSunAlt.toFixed(1)}°
              </div>
            </div>

            <div className="col-span-2 rounded-lg bg-slate-900/95 border border-slate-700/70 px-2 py-1.5">
              <div className="text-[9.5px] uppercase tracking-wide text-slate-400 font-semibold mb-1">
                Camp Gnomon Pole Dual Shadows (Current Time)
              </div>
              <div className="grid grid-cols-3 gap-1 text-[10.5px]">
                <div className="rounded bg-orange-950/40 border border-orange-500/35 px-1.5 py-1">
                  <div className="text-[9px] text-orange-300">Real Sun Sh</div>
                  <div className="font-bold text-slate-100">
                    {Math.round(telem.realShadowAz)}° {azCardinal(telem.realShadowAz)}
                  </div>
                </div>
                <div className="rounded bg-teal-950/40 border border-teal-500/35 px-1.5 py-1">
                  <div className="text-[9px] text-teal-300">2nd Sun Sh</div>
                  <div className="font-bold text-slate-100">
                    {Math.round(telem.secondSunShadowAz)}° {azCardinal(telem.secondSunShadowAz)}
                  </div>
                </div>
                <div className="rounded bg-rose-950/40 border border-rose-500/35 px-1.5 py-1">
                  <div className="text-[9px] text-rose-300">24h Ellipse</div>
                  <div className="font-bold text-slate-100">
                    {Math.round(shadowAz)}° {azCardinal(shadowAz)}
                  </div>
                </div>
              </div>
            </div>

            <div className="col-span-2 rounded-lg bg-teal-950/35 border border-teal-400/45 px-2.5 py-1.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[9.5px] uppercase tracking-wide text-teal-300 font-semibold">
                  Dome-Raytraced Cold Hotspot ({telem.domeCausticRadiusKm.toLocaleString('en-US')} km radius · {telem.domeDominantBounce}B)
                </div>
                <div className="text-[12px] font-bold text-slate-100 mt-0.5">
                  {Math.round(telem.outerHotspotAz)}° {azCardinal(telem.outerHotspotAz)} ·{' '}
                  {telem.outerHotspotDistKm.toLocaleString('en-US')} km
                  <span className="text-[10.5px] text-teal-200/80 font-normal ml-1.5">
                    (+{telem.outerHotspotAlt.toFixed(1)}°)
                  </span>
                </div>
              </div>
              <span
                className={`shrink-0 px-1.5 py-0.5 rounded text-[9.5px] font-semibold border ${
                  telem.outerHotspotAz >= 135 && telem.outerHotspotAz <= 225
                    ? 'bg-teal-400/20 border-teal-300/60 text-teal-100'
                    : 'bg-slate-800/80 border-slate-600/50 text-slate-300'
                }`}
              >
                {telem.outerHotspotAz >= 135 && telem.outerHotspotAz <= 225
                  ? 'Behind Camp (S)'
                  : 'Far Side'}
              </span>
            </div>
          </div>

          {/* Live 3D Aqueous Firmament Optics & Multi-Bounce Sliders */}
          {onSetDomeParams && (
            <div className="rounded-lg bg-slate-900/90 border border-sky-400/40 p-2 space-y-1.5">
              <div className="flex items-center justify-between gap-1 text-[10px] font-semibold text-sky-300 uppercase tracking-wide">
                <span className="inline-flex items-center gap-1">
                  <SlidersHorizontal className="w-3 h-3" />
                  Aqueous Firmament · Optics
                </span>
                <span className="text-[9.5px] font-mono-tabular text-amber-300">
                  {telem.domeMultiBounceRays}B · {telem.domeTirBounceCount} TIR
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  aria-pressed={snap.firmamentShape === 'waterSphere'}
                  onClick={(e) => {
                    onSetDomeParams({ shape: 'waterSphere' });
                    blurOnDone(e);
                  }}
                  className={`py-1 px-1.5 rounded border text-[10px] font-semibold cursor-pointer transition-colors ${
                    snap.firmamentShape === 'waterSphere'
                      ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                      : 'bg-slate-800/85 text-slate-300 border-slate-700/60 hover:border-cyan-400/60'
                  }`}
                >
                  Full Water Sphere
                </button>
                <button
                  type="button"
                  aria-pressed={snap.firmamentShape === 'upperCap'}
                  onClick={(e) => {
                    onSetDomeParams({ shape: 'upperCap' });
                    blurOnDone(e);
                  }}
                  className={`py-1 px-1.5 rounded border text-[10px] font-semibold cursor-pointer transition-colors ${
                    snap.firmamentShape === 'upperCap'
                      ? 'bg-amber-500 text-slate-950 border-amber-300'
                      : 'bg-slate-800/85 text-slate-300 border-slate-700/60 hover:border-amber-400/60'
                  }`}
                >
                  Upper Cap Dome
                </button>
              </div>
              <div>
                <div className="flex justify-between text-[10px] text-slate-300 mb-0.5">
                  <span>Firmament Height (H)</span>
                  <span className="font-mono-tabular text-sky-300">{Math.round(snap.domeHeight)} u</span>
                </div>
                <input
                  type="range"
                  aria-label="Dome height H slider"
                  min={MIN_DOME_HEIGHT}
                  max={MAX_DOME_HEIGHT}
                  step={25}
                  value={snap.domeHeight}
                  onChange={(e) => onSetDomeParams({ height: Number(e.target.value) })}
                  onPointerUp={blurOnDone}
                  className="w-full h-1.5 accent-sky-400 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px] text-slate-300 mb-0.5">
                  <span>Sphere Convexity (p)</span>
                  <span className="font-mono-tabular text-amber-300">{snap.domeConvexity.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  aria-label="Dome convexity p slider"
                  min={MIN_DOME_CONVEXITY}
                  max={MAX_DOME_CONVEXITY}
                  step={0.05}
                  value={snap.domeConvexity}
                  onChange={(e) => onSetDomeParams({ convexity: Number(e.target.value) })}
                  onPointerUp={blurOnDone}
                  className="w-full h-1.5 accent-amber-400 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px] text-slate-300 mb-0.5">
                  <span>Water Index (n<sub>w</sub>) · θ<sub>c</sub> {telem.domeCriticalAngleDeg.toFixed(1)}°</span>
                  <span className="font-mono-tabular text-cyan-300">
                    {snap.firmamentWaterIor.toFixed(3)} · R {telem.domeAvgFresnelPct.toFixed(0)}%
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Firmament water IOR slider"
                  min={MIN_WATER_IOR}
                  max={MAX_WATER_IOR}
                  step={0.005}
                  value={snap.firmamentWaterIor}
                  onChange={(e) => onSetDomeParams({ waterIor: Number(e.target.value) })}
                  onPointerUp={blurOnDone}
                  className="w-full h-1.5 accent-cyan-400 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px] text-slate-300 mb-0.5">
                  <span>Water Shell Thickness</span>
                  <span className="font-mono-tabular text-teal-300">{Math.round(snap.firmamentShellThickness)} u</span>
                </div>
                <input
                  type="range"
                  aria-label="Firmament water shell thickness slider"
                  min={MIN_SHELL_THICKNESS}
                  max={MAX_SHELL_THICKNESS}
                  step={10}
                  value={snap.firmamentShellThickness}
                  onChange={(e) => onSetDomeParams({ shellThickness: Number(e.target.value) })}
                  onPointerUp={blurOnDone}
                  className="w-full h-1.5 accent-teal-400 cursor-pointer"
                />
              </div>
            </div>
          )}

          {snap.wanderingStars.length > 0 && (
            <div className="rounded-lg bg-slate-900/90 border border-indigo-400/35 p-2 space-y-1">
              <div className="flex items-center justify-between text-[9.5px] font-semibold uppercase tracking-wide text-indigo-300">
                <span>Wandering Stars Inside Shell</span>
                <span className="font-mono-tabular text-slate-400">JPL J2000</span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {snap.wanderingStars.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    title={`${w.name} · Az ${Math.round(w.obsAzDeg)}° Alt ${w.obsAltDeg.toFixed(1)}° · Elong ${Math.round(w.elongDeg)}°${w.isRetrograde ? ' (Retrograde)' : ''}`}
                    onClick={(e) => {
                      onFocusWanderingStar?.(w.id);
                      blurOnDone(e);
                    }}
                    className="py-1 px-1 rounded bg-slate-800/90 hover:border-cyan-400 border border-slate-700/70 text-center cursor-pointer transition-colors"
                  >
                    <div className="text-[11px] font-bold text-slate-100 leading-none">
                      {w.symbol}
                      {w.isRetrograde && <span className="text-amber-300 text-[9px] ml-0.5">℞</span>}
                    </div>
                    <div className="text-[8.5px] text-slate-400 truncate mt-0.5">{w.name}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Date Presets & Solar Phase Jumps */}
          {onJumpPhase && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-300">
                <span>Date &amp; Horizon Phases</span>
                <span className="text-slate-400 font-normal">
                  {telem.phaseLabel.split(' · ')[0]}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    ['today', 'Today'],
                    ['equinox', 'Equinox'],
                    ['dec14', 'Dec 14'],
                    ['solstice', 'Dec 21'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={(e) => {
                      setActiveDatePreset(id);
                      onJumpPhase('noon', id);
                      blurOnDone(e);
                    }}
                    className={`py-1 px-1 rounded-md border text-[10px] font-semibold cursor-pointer transition-colors ${
                      activeDatePreset === id
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-slate-800/80 hover:border-amber-400/70 border-slate-700/60 text-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    ['sunrise', 'Sunrise'],
                    ['noon', 'Noon'],
                    ['sunset', 'Sunset'],
                    ['midnight', 'Midnight'],
                  ] as const
                ).map(([phase, label]) => (
                  <button
                    key={phase}
                    type="button"
                    onClick={(e) => {
                      onJumpPhase(phase, activeDatePreset);
                      blurOnDone(e);
                    }}
                    className="py-1 px-1 rounded-md border border-slate-700/60 bg-slate-800/85 hover:border-cyan-400/70 text-[10px] font-semibold text-cyan-100 cursor-pointer transition-colors"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 4 TFE Checkpoints + Dec 21 + Playback */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-300">
              <span>24h Checkpoints (UTC)</span>
              <span className="text-slate-400 font-normal">
                Flat Horiz Dist: {telem.flatDistKm.toLocaleString('en-US')} km
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {CHECKPOINTS.map((cp) => {
                const active = !isDec21 && Math.abs(activeHour - cp.utcHour) < 1;
                return (
                  <button
                    key={cp.utcHour}
                    type="button"
                    onClick={(e) => {
                      onJumpCheckpoint(cp.utcHour, false);
                      blurOnDone(e);
                    }}
                    className={`py-1 px-1.5 rounded-md border text-[10.5px] font-semibold cursor-pointer transition-colors ${
                      active
                        ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                        : 'bg-slate-800/80 hover:border-cyan-400/70 border-slate-700/60 text-slate-200'
                    }`}
                  >
                    {cp.label} <span className="opacity-75">{cp.sub}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={(e) => {
                  onJumpCheckpoint(6, true);
                  blurOnDone(e);
                }}
                className={`py-1 px-1.5 rounded-md border text-[10.5px] font-semibold cursor-pointer transition-colors ${
                  isDec21
                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                    : 'bg-slate-800/80 hover:border-amber-400/70 border-slate-700/60 text-amber-200'
                }`}
              >
                Dec 21 · 06h
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onSetPlaying(!isPlaying);
                  blurOnDone(e);
                }}
                className={`inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded-md border text-[10.5px] font-semibold cursor-pointer transition-colors ${
                  isPlaying
                    ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                    : 'bg-slate-800/80 hover:border-emerald-400/70 border-slate-700/60 text-emerald-200'
                }`}
              >
                {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                {isPlaying ? 'Pause' : '1h/s Play'}
              </button>
            </div>
          </div>

          {/* Geometry & Sky Comparison Toggles */}
          <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-700/50">
            {onToggleVisionDome && (
              <button
                type="button"
                aria-pressed={snap.layers.visionDome}
                onClick={(e) => {
                  onToggleVisionDome(!snap.layers.visionDome);
                  blurOnDone(e);
                }}
                className={`col-span-2 inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md border text-[10.5px] font-semibold cursor-pointer transition-colors ${
                  snap.layers.visionDome
                    ? 'bg-cyan-500/30 text-cyan-100 border-cyan-400'
                    : 'bg-slate-800/85 hover:border-cyan-400/70 border-slate-700/60 text-slate-200'
                }`}
              >
                <Compass className="w-3.5 h-3.5 shrink-0" />
                <span>{snap.layers.visionDome ? 'Atmospheric Vision Dome 3D · ON' : 'Show Atmospheric Vision Dome 3D'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={(e) => {
                onToggleEyeView();
                blurOnDone(e);
              }}
              className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-md border text-[10.5px] font-semibold cursor-pointer transition-colors ${
                snap.eyeView
                  ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                  : 'bg-slate-800/85 hover:border-cyan-400/70 border-slate-700/60 text-cyan-100'
              }`}
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>{snap.eyeView ? 'Eye View · ON' : isPunta ? 'City Eye View' : 'Camp Eye View'}</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                onToggleSecondSun(!snap.layers.secondSunCusp);
                blurOnDone(e);
              }}
              className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-md border text-[10.5px] font-semibold cursor-pointer transition-colors ${
                snap.layers.secondSunCusp
                  ? 'bg-yellow-400 text-slate-950 border-yellow-200'
                  : 'bg-slate-800/85 hover:border-yellow-400/70 border-slate-700/60 text-yellow-200'
              }`}
            >
              <Sun className="w-3.5 h-3.5 shrink-0" />
              <span>2nd Sun Cusp</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                onToggleStripDaylight(!snap.stripDaylightForStars);
                blurOnDone(e);
              }}
              className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-md border text-[10.5px] font-semibold cursor-pointer transition-colors ${
                snap.stripDaylightForStars
                  ? 'bg-indigo-500 text-white border-indigo-300'
                  : 'bg-slate-800/85 hover:border-indigo-400/70 border-slate-700/60 text-indigo-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{snap.stripDaylightForStars ? 'Stars Revealed' : 'Reveal Stars'}</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                onToggleGlobe();
                blurOnDone(e);
              }}
              className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-md border text-[10.5px] font-semibold cursor-pointer transition-colors ${
                snap.globeMode
                  ? 'bg-sky-500 text-slate-950 border-sky-300'
                  : 'bg-slate-800/85 hover:border-sky-400/70 border-slate-700/60 text-sky-200'
              }`}
            >
              <Globe2 className="w-3.5 h-3.5 shrink-0" />
              <span>{snap.globeMode ? 'Globus 3D · ON' : 'Flat ↔ Globus'}</span>
            </button>
            {onToggleKobayashiOuter && (
              <div className="col-span-2 space-y-1">
                <button
                  type="button"
                  onClick={(e) => {
                    onToggleKobayashiOuter(!snap.layers.kobayashiOuter);
                    blurOnDone(e);
                  }}
                  className={`w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md border text-[10.5px] font-semibold cursor-pointer transition-colors ${
                    snap.layers.kobayashiOuter
                      ? 'bg-teal-400 text-slate-950 border-teal-200'
                      : 'bg-slate-800/85 hover:border-teal-400/70 border-slate-700/60 text-teal-200'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {snap.layers.kobayashiOuter
                      ? 'Kobayashi Outer 32 Lands (1907) · ON'
                      : 'Show Kobayashi Outer 32 Lands (1907)'}
                  </span>
                </button>
                <div className="px-1.5 text-[9px] text-slate-400 leading-tight">
                  Source: <span className="text-teal-200/90 font-medium">The Kobayashi Map</span> (“Was This World Map Made Ten Centuries Ago?”, Jan 1907, Honolulu). Click any outer island pin on the map to explore.
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </aside>
  );
};

