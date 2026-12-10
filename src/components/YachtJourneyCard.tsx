import React, { useState } from 'react';
import {
  Anchor,
  Compass,
  Gauge,
  Globe2,
  Maximize2,
  Minus,
  Move,
  Orbit,
  Pause,
  Play,
  Trophy,
  Video,
  X,
} from 'lucide-react';
import { WORLD_RECORD_YACHTS } from '../data/yachts';
import { useDraggablePanel } from '../hooks/useDraggablePanel';
import { YachtSnapshot } from '../types/earth';

interface YachtJourneyCardProps {
  yacht: YachtSnapshot;
  globeMode: boolean;
  rightDockOpen?: boolean;
  onClose: () => void;
  onSelectRoute: (routeId: string) => void;
  onSetPlaying: (playing: boolean) => void;
  onSetSpeed: (speedMult: number) => void;
  onSetProgress: (progress: number) => void;
  onToggleBowView: () => void;
  onFocusIssOverview: () => void;
  onToggleGlobe: () => void;
}

const SPEED_OPTIONS = [1, 500, 1500, 4000] as const;

export const YachtJourneyCard: React.FC<YachtJourneyCardProps> = ({
  yacht,
  globeMode,
  rightDockOpen = true,
  onClose,
  onSelectRoute,
  onSetPlaying,
  onSetSpeed,
  onSetProgress,
  onToggleBowView,
  onFocusIssOverview,
  onToggleGlobe,
}) => {
  const [minimized, setMinimized] = useState(false);
  const { setPanelRef, dragStyle, isDragging, dragHandleProps } = useDraggablePanel();

  const activeRoute =
    WORLD_RECORD_YACHTS.find((r) => r.id === yacht.activeRouteId) ?? WORLD_RECORD_YACHTS[0];

  const blurOnDone = (e: React.SyntheticEvent<HTMLElement>) => {
    (e.currentTarget as HTMLElement).blur();
  };

  const progressPct = Math.round(yacht.progress * 1000) / 10;
  const sailedNm = Math.round(yacht.sailedNm);
  const totalNm = Math.round(yacht.totalNm);

  return (
    <aside
      ref={setPanelRef}
      style={dragStyle}
      aria-label="World-Record Yacht Journeys & Bow View"
      className={`fixed top-[96px] z-20 w-[min(332px,calc(100vw-16px))] max-h-[calc(100vh-184px)] overflow-y-auto drawer-scroll bg-[#0a101d]/88 backdrop-blur-md border border-teal-400/45 rounded-xl p-3 shadow-2xl pointer-events-auto space-y-2.5 text-xs transition-[right] duration-150 ${
        rightDockOpen ? 'right-2 md:right-[296px]' : 'right-2 md:right-3'
      } ${isDragging ? 'ring-1 ring-teal-400/75' : ''}`}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Draggable Header + Minimize (Minus) before Red X Close Button */}
      <div
        {...dragHandleProps}
        className="flex items-start justify-between gap-2 cursor-grab active:cursor-grabbing select-none"
      >
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[10.5px] uppercase tracking-wider font-semibold text-teal-300">
            <Move className="w-3 h-3 text-slate-400 shrink-0" />
            <Anchor className="w-3.5 h-3.5 shrink-0" />
            <span>World-Record Yacht Voyages</span>
          </div>
          <h2 className="text-sm font-bold text-slate-100 leading-snug truncate mt-0.5">
            {activeRoute.name}
          </h2>
          <div className="text-[10.5px] text-amber-200 font-mono-tabular truncate inline-flex items-center gap-1">
            <Trophy className="w-3 h-3 text-amber-300 shrink-0" />
            <span>
              {activeRoute.yachtName} · {activeRoute.recordTime}
            </span>
          </div>
          <div className="text-[10px] text-slate-300 mt-0.5">
            Black sea-surface tracks · Flat seas enabled
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            title={minimized ? 'Expand Yacht Panel' : 'Minimize Yacht Panel'}
            aria-label={minimized ? 'Expand Yacht Panel' : 'Minimize Yacht Panel'}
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
            title="Close Yacht & Bow Panel"
            aria-label="Close Yacht & Bow Panel"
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

      {/* Record Route Selector */}
      <div className="space-y-1">
        <label htmlFor="yacht-route-select" className="text-[10.5px] text-slate-300 font-medium">
          Select Sailing Record ({WORLD_RECORD_YACHTS.length} ocean routes)
        </label>
        <select
          id="yacht-route-select"
          value={activeRoute.id}
          onChange={(e) => {
            onSelectRoute(e.target.value);
            e.currentTarget.blur();
          }}
          className="w-full bg-slate-900/95 text-slate-100 border border-slate-600/60 rounded-md px-2 py-1.5 text-[11px] focus:outline-none focus:border-teal-400 cursor-pointer"
        >
          {WORLD_RECORD_YACHTS.map((r, idx) => (
            <option key={r.id} value={r.id}>
              {idx + 1}. {r.code} — {r.name}
            </option>
          ))}
        </select>

        {/* Port / Cape Waypoints */}
        <div className="flex flex-wrap items-center gap-1 pt-0.5">
          {activeRoute.ports.map((port, idx) => {
            const passed =
              idx < yacht.legIndex || (idx === yacht.legIndex && yacht.progress > 0);
            return (
              <React.Fragment key={`${port.code}-${idx}`}>
                <span
                  title={`${port.name} (${port.lat.toFixed(1)}°, ${port.lon.toFixed(1)}°)`}
                  className={`px-1.5 py-0.5 rounded border text-[10px] font-mono-tabular ${
                    idx === yacht.legIndex || idx === yacht.legIndex + 1
                      ? 'bg-teal-600/35 border-teal-400 text-teal-100 font-semibold'
                      : passed
                        ? 'bg-slate-800/80 border-slate-600/60 text-slate-300'
                        : 'bg-slate-900/60 border-slate-700/50 text-slate-400'
                  }`}
                >
                  {port.code}
                </span>
                {idx < activeRoute.ports.length - 1 && (
                  <span aria-hidden="true" className="text-slate-500 text-[10px]">
                    →
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Primary Ride Controls: Bow Ride + ISS Route View + Earth plane / 3D Globus */}
      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={(e) => {
            onToggleBowView();
            blurOnDone(e);
          }}
          className={`inline-flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors ${
            yacht.bowView
              ? 'bg-emerald-600/90 border-emerald-400 text-white'
              : 'bg-teal-600/30 border-teal-400/70 text-teal-100 hover:bg-teal-600/45'
          }`}
        >
          <Video className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{yacht.bowView ? 'Exit Bow' : 'Bow Ride'}</span>
        </button>

        <button
          type="button"
          title="Tilted ISS-height view to inspect ocean yacht route on Earth plane"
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
              : 'bg-slate-800/85 border-slate-600/60 text-slate-100 hover:border-teal-400'
          }`}
        >
          <Globe2 className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{globeMode ? 'Earth plane view' : 'Globus view'}</span>
        </button>
      </div>

      {yacht.bowView && (
        <div className="px-2 py-1 rounded bg-teal-950/55 border border-teal-400/40 text-[10.5px] text-teal-100 leading-snug">
          Front-of-boat camera riding past the bowsprit over open ocean · Drag to look left/right across horizons · Scroll wheel adjusts FOV.
        </div>
      )}

      {/* Sail/Pause, Speed Multipliers & Progress Scrubber */}
      <div className="p-2 rounded-lg bg-slate-900/75 border border-slate-700/60 space-y-2">
        <div className="flex items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              onSetPlaying(!yacht.playing);
              blurOnDone(e);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-semibold cursor-pointer ${
              yacht.playing
                ? 'bg-amber-500/90 border-amber-300 text-slate-950'
                : 'bg-emerald-600/85 border-emerald-400 text-white'
            }`}
          >
            {yacht.playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {yacht.playing ? 'Pause' : 'Sail'}
          </button>

          <div className="flex items-center gap-1">
            <Gauge className="w-3 h-3 text-slate-400 mr-0.5" />
            {SPEED_OPTIONS.map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={(e) => {
                  onSetSpeed(sp);
                  blurOnDone(e);
                }}
                className={`px-1.5 py-0.5 rounded border text-[10px] font-mono-tabular cursor-pointer ${
                  yacht.speedMult === sp
                    ? 'bg-teal-500/85 border-teal-300 text-white font-semibold'
                    : 'bg-slate-800/80 border-slate-600/50 text-slate-300 hover:border-teal-400/60'
                }`}
              >
                {sp}×
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-0.5">
          <div className="flex justify-between text-[10px] font-mono-tabular text-slate-400">
            <span>Leg: {yacht.legLabel}</span>
            <span className="text-teal-200">{progressPct.toFixed(1)}%</span>
          </div>
          <input
            type="range"
            aria-label="Yacht voyage progress"
            min={0}
            max={1000}
            value={Math.round(yacht.progress * 1000)}
            onChange={(e) => onSetProgress(Number(e.target.value) / 1000)}
            onPointerUp={blurOnDone}
            className="w-full accent-teal-400 h-1.5 cursor-pointer"
          />
        </div>
      </div>

      {/* Live Marine Telemetry */}
      <div className="grid grid-cols-2 gap-1.5 text-[10.5px] bg-slate-900/80 border border-slate-700/50 rounded-lg px-2.5 py-2 font-mono-tabular">
        <div>
          <div className="text-slate-400 font-sans text-[10px]">Position</div>
          <div className="text-slate-100">
            {yacht.curLat.toFixed(2)}°, {yacht.curLon.toFixed(2)}°
          </div>
        </div>
        <div>
          <div className="text-slate-400 font-sans text-[10px]">Heading &amp; Speed</div>
          <div className="text-amber-200 inline-flex items-center gap-1">
            <Compass className="w-3 h-3 text-amber-300" />
            {Math.round(yacht.headingDeg)}° · {yacht.curKnots.toFixed(1)} kts
          </div>
        </div>
        <div>
          <div className="text-slate-400 font-sans text-[10px]">Record Benchmark</div>
          <div className="text-teal-200">{activeRoute.recordTime}</div>
        </div>
        <div>
          <div className="text-slate-400 font-sans text-[10px]">Sailed / Total</div>
          <div className="text-emerald-200">
            {sailedNm.toLocaleString('en-US')} / {totalNm.toLocaleString('en-US')} nm
          </div>
        </div>
      </div>

      {/* Route Geometry & Ocean Note */}
      <div className="text-[10.5px] text-slate-300 leading-relaxed bg-slate-900/55 border border-slate-700/40 rounded-lg px-2.5 py-1.5">
        <span className="font-semibold text-amber-300">Route Geometry:</span> {activeRoute.note}
      </div>
      </>
      )}
    </aside>
  );
};
