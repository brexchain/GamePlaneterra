import React, { useState } from 'react';
import {
  Compass,
  Gauge,
  Globe2,
  Maximize2,
  Minus,
  Move,
  Orbit,
  Pause,
  Play,
  Sun,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { ISS_TRAIL_COLORS } from '../engine/issOrbit';
import { useDraggablePanel } from '../hooks/useDraggablePanel';
import { IssSnapshot } from '../types/earth';

interface IssCockpitCardProps {
  iss: IssSnapshot;
  globeMode: boolean;
  rightDockOpen?: boolean;
  onClose: () => void;
  onToggleCockpitView: () => void;
  onFocusIssOverview: () => void;
  onToggleGlobe: () => void;
  onSetPlaying: (playing: boolean) => void;
  onSetSpeed: (speedMult: number) => void;
  onSetTrailEnabled: (enabled: boolean) => void;
  onSetTrailColor: (hex: string) => void;
  onSetTrailThickness: (px: number) => void;
  onSetShowFutureArc: (show: boolean) => void;
  onClearTrail: () => void;
}

const ISS_SPEED_PRESETS = [1, 60, 180, 600, 1800, 3600] as const;

function speedToSlider(sp: number): number {
  const clamped = Math.max(1, Math.min(3600, sp));
  return Math.round((Math.log(clamped) / Math.log(3600)) * 100);
}

function sliderToSpeed(val: number): number {
  const t = Math.max(0, Math.min(100, val)) / 100;
  return Math.max(1, Math.min(3600, Math.round(Math.pow(3600, t))));
}

export const IssCockpitCard: React.FC<IssCockpitCardProps> = ({
  iss,
  globeMode,
  rightDockOpen = true,
  onClose,
  onToggleCockpitView,
  onFocusIssOverview,
  onToggleGlobe,
  onSetPlaying,
  onSetSpeed,
  onSetTrailEnabled,
  onSetTrailColor,
  onSetTrailThickness,
  onSetShowFutureArc,
  onClearTrail,
}) => {
  const [minimized, setMinimized] = useState(false);
  const { setPanelRef, dragStyle, isDragging, dragHandleProps } = useDraggablePanel();

  const blurOnDone = (e: React.SyntheticEvent<HTMLElement>) => {
    (e.currentTarget as HTMLElement).blur();
  };

  return (
    <aside
      ref={setPanelRef}
      style={dragStyle}
      aria-label="ISS Live Orbit & Cupola Deck"
      className={`fixed top-[96px] z-20 w-[min(332px,calc(100vw-16px))] max-h-[calc(100vh-184px)] overflow-y-auto drawer-scroll bg-[#0a101d]/88 backdrop-blur-md border border-cyan-400/45 rounded-xl p-3 shadow-2xl pointer-events-auto space-y-2.5 text-xs transition-[right] duration-150 ${
        rightDockOpen ? 'right-2 md:right-[296px]' : 'right-2 md:right-3'
      } ${isDragging ? 'ring-1 ring-cyan-400/75' : ''}`}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Draggable Header + Minimize (Minus) before Red X */}
      <div
        {...dragHandleProps}
        className="flex items-start justify-between gap-2 cursor-grab active:cursor-grabbing select-none"
      >
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[10.5px] uppercase tracking-wider font-semibold text-cyan-300">
            <Move className="w-3 h-3 text-slate-400 shrink-0" />
            <Orbit className="w-3.5 h-3.5 shrink-0" />
            <span>ISS Cupola · 51.6° Inclination</span>
          </div>
          <h2 className="text-sm font-bold text-slate-100 leading-snug truncate mt-0.5">
            International Space Station
          </h2>
          <div className="text-[10.5px] text-slate-400 font-mono-tabular truncate">
            Orbit #{iss.orbitCount} · {iss.altKm} km · {iss.speedKmh.toLocaleString('en-US')} km/h
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            title={minimized ? 'Expand ISS Panel' : 'Minimize ISS Panel'}
            aria-label={minimized ? 'Expand ISS Panel' : 'Minimize ISS Panel'}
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
            title="Close ISS Panel"
            aria-label="Close ISS Panel"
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
      {/* Cupola Window View + ISS Orbit View + Disk / Globe Switch */}
      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={(e) => {
            onToggleCockpitView();
            blurOnDone(e);
          }}
          className={`inline-flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors ${
            iss.cockpitView
              ? 'bg-emerald-600/90 border-emerald-400 text-white'
              : 'bg-cyan-600/30 border-cyan-400/70 text-cyan-100 hover:bg-cyan-600/45'
          }`}
        >
          <Video className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{iss.cockpitView ? 'Exit' : 'Cupola'}</span>
        </button>

        <button
          type="button"
          title="Tilted high-altitude ISS view of full orbital path on Earth plane or Globus"
          onClick={(e) => {
            onFocusIssOverview();
            blurOnDone(e);
          }}
          className="inline-flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-md border text-[11px] font-semibold bg-amber-500/20 border-amber-400/65 text-amber-100 hover:bg-amber-500/35 cursor-pointer transition-colors"
        >
          <Orbit className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="truncate">ISS View</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            onToggleGlobe();
            blurOnDone(e);
          }}
          className={`inline-flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors ${
            globeMode
              ? 'bg-indigo-600/85 border-indigo-400 text-white'
              : 'bg-slate-800/85 border-slate-600/60 text-slate-100 hover:border-cyan-400'
          }`}
        >
          <Globe2 className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{globeMode ? 'Earth plane view' : 'Globus view'}</span>
        </button>
      </div>

      {iss.cockpitView && (
        <div className="px-2 py-1 rounded bg-emerald-950/50 border border-emerald-400/40 text-[10.5px] text-emerald-100 leading-snug">
          Drag viewport to look from nadir Earth-facing window to orbital horizon · Scroll wheel zooms lens · Switch Earth plane ↔ Globus anytime.
        </div>
      )}

      {/* Timelapse Playback & Speed Slider */}
      <div className="p-2 rounded-lg bg-slate-900/75 border border-slate-700/60 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={(e) => {
              onSetPlaying(!iss.playing);
              blurOnDone(e);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-semibold cursor-pointer ${
              iss.playing
                ? 'bg-amber-500/90 border-amber-300 text-slate-950'
                : 'bg-emerald-600/85 border-emerald-400 text-white'
            }`}
          >
            {iss.playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {iss.playing ? 'Pause' : 'Orbit'}
          </button>

          <span className="inline-flex items-center gap-1 font-mono-tabular text-[11px] text-cyan-200 font-semibold">
            <Gauge className="w-3 h-3 text-cyan-300" />
            {iss.speedMult.toLocaleString('en-US')}×{iss.speedMult === 1 ? ' Real Time' : ' Timelapse'}
          </span>
        </div>

        <div className="space-y-1">
          <input
            type="range"
            aria-label="ISS orbital timelapse speed slider"
            min={0}
            max={100}
            step={1}
            value={speedToSlider(iss.speedMult)}
            onChange={(e) => onSetSpeed(sliderToSpeed(Number(e.target.value)))}
            onPointerUp={blurOnDone}
            className="w-full accent-cyan-400 h-1.5 cursor-pointer"
          />
          <div className="grid grid-cols-6 gap-1">
            {ISS_SPEED_PRESETS.map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={(e) => {
                  onSetSpeed(sp);
                  blurOnDone(e);
                }}
                className={`py-0.5 rounded border text-[10px] font-mono-tabular cursor-pointer ${
                  iss.speedMult === sp
                    ? 'bg-cyan-500/85 border-cyan-300 text-slate-950 font-semibold'
                    : 'bg-slate-800/80 border-slate-600/50 text-slate-300 hover:border-cyan-400/60'
                }`}
              >
                {sp}×
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Ground-Track Trail Controls */}
      <div className="p-2 rounded-lg bg-slate-900/75 border border-slate-700/60 space-y-2">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[11px] font-semibold text-slate-200">
            Ground-Track Trail ({iss.trailPoints.toLocaleString('en-US')} pts)
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => {
                onSetTrailEnabled(!iss.trailEnabled);
                blurOnDone(e);
              }}
              className={`px-2 py-0.5 rounded border text-[10.5px] font-semibold cursor-pointer ${
                iss.trailEnabled
                  ? 'bg-cyan-600/85 border-cyan-400 text-white'
                  : 'bg-slate-800 border-slate-600 text-slate-300'
              }`}
            >
              {iss.trailEnabled ? 'Trail On' : 'Trail Off'}
            </button>
            <button
              type="button"
              title="Clear recorded ISS ground-track trail"
              onClick={(e) => {
                onClearTrail();
                blurOnDone(e);
              }}
              className="p-1 rounded border border-rose-500/45 bg-rose-950/50 hover:bg-rose-900/70 text-rose-200 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Trail Color Swatches + Custom Color Picker */}
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[10.5px] text-slate-300">Line Color</span>
          <div className="flex items-center gap-1">
            {ISS_TRAIL_COLORS.map((c) => {
              const selected = iss.trailColor.toLowerCase() === c.hex.toLowerCase();
              return (
                <button
                  key={c.hex}
                  type="button"
                  title={c.label}
                  aria-label={`ISS trail color ${c.label}`}
                  onClick={(e) => {
                    if (!iss.trailEnabled) onSetTrailEnabled(true);
                    onSetTrailColor(c.hex);
                    blurOnDone(e);
                  }}
                  style={{ backgroundColor: c.hex }}
                  className={`w-4 h-4 rounded-sm border cursor-pointer transition-transform ${
                    selected
                      ? 'border-white ring-1 ring-white scale-110'
                      : 'border-slate-700 opacity-85 hover:opacity-100'
                  }`}
                />
              );
            })}
            <input
              type="color"
              aria-label="Custom ISS trail color"
              title="Custom trail color"
              value={iss.trailColor}
              onChange={(e) => {
                if (!iss.trailEnabled) onSetTrailEnabled(true);
                onSetTrailColor(e.target.value);
              }}
              className="w-5 h-4 rounded border border-slate-600 bg-transparent cursor-pointer p-0"
            />
          </div>
        </div>

        {/* Trail Thickness */}
        <div>
          <div className="flex justify-between text-[10.5px] text-slate-300 mb-0.5">
            <span>Line Thickness</span>
            <span className="font-mono-tabular text-cyan-300">{iss.trailThickness.toFixed(1)} px</span>
          </div>
          <input
            type="range"
            aria-label="ISS trail line thickness"
            min={1}
            max={7}
            step={0.2}
            value={iss.trailThickness}
            onChange={(e) => {
              if (!iss.trailEnabled) onSetTrailEnabled(true);
              onSetTrailThickness(Number(e.target.value));
            }}
            onPointerUp={blurOnDone}
            className="w-full accent-cyan-400 h-1.5 cursor-pointer"
          />
        </div>

        <label className="flex items-center gap-2 text-[10.5px] text-slate-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={iss.showFutureArc}
            onChange={(e) => onSetShowFutureArc(e.target.checked)}
            className="accent-amber-400 rounded cursor-pointer"
          />
          <span>Show predicted next-orbit dashed arc</span>
        </label>
      </div>

      {/* Live Orbital Telemetry */}
      <div className="grid grid-cols-2 gap-1.5 text-[10.5px] bg-slate-900/80 border border-slate-700/50 rounded-lg px-2.5 py-2 font-mono-tabular">
        <div>
          <div className="text-slate-400 font-sans text-[10px]">Ground Track</div>
          <div className="text-slate-100">
            {iss.curLat.toFixed(2)}°, {iss.curLon.toFixed(2)}°
          </div>
        </div>
        <div>
          <div className="text-slate-400 font-sans text-[10px]">Heading &amp; Sun</div>
          <div className="text-amber-200 inline-flex items-center gap-1">
            <Compass className="w-3 h-3 text-amber-300" />
            {Math.round(iss.headingDeg)}° ·{' '}
            <Sun className={`w-3 h-3 ${iss.isDaylit ? 'text-amber-300' : 'text-slate-500'}`} />
            {iss.isDaylit ? 'Sunlit' : 'Eclipse'}
          </div>
        </div>
      </div>
      </>
      )}
    </aside>
  );
};
