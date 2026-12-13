import React, { useState } from 'react';
import {
  Compass,
  Gauge,
  Globe2,
  Maximize2,
  Minus,
  Mountain,
  Move,
  Orbit,
  Pause,
  Plane,
  Play,
  Video,
  X,
} from 'lucide-react';
import { COMMERCIAL_FLIGHTS } from '../data/flights';
import { useDraggablePanel } from '../hooks/useDraggablePanel';
import { FlightSnapshot } from '../types/earth';

interface FlightCockpitCardProps {
  flight: FlightSnapshot;
  globeMode: boolean;
  rightDockOpen?: boolean;
  onClose: () => void;
  onSelectRoute: (routeId: string) => void;
  onSetPlaying: (playing: boolean) => void;
  onSetSpeed: (speedMult: number) => void;
  onSetProgress: (progress: number) => void;
  onSetAltitudeMode: (exaggerated: boolean) => void;
  onToggleCockpitView: () => void;
  onFocusIssOverview: () => void;
  onToggleGlobe: () => void;
  onOpenDiversionHistory?: () => void;
}

const SPEED_OPTIONS = [1, 250, 1000, 3000] as const;

export const FlightCockpitCard: React.FC<FlightCockpitCardProps> = ({
  flight,
  globeMode,
  rightDockOpen = true,
  onClose,
  onSelectRoute,
  onSetPlaying,
  onSetSpeed,
  onSetProgress,
  onSetAltitudeMode,
  onToggleCockpitView,
  onFocusIssOverview,
  onToggleGlobe,
  onOpenDiversionHistory,
}) => {
  const [minimized, setMinimized] = useState(false);
  const { setPanelRef, dragStyle, isDragging, dragHandleProps } = useDraggablePanel();

  const activeRoute =
    COMMERCIAL_FLIGHTS.find((r) => r.id === flight.activeRouteId) ?? COMMERCIAL_FLIGHTS[0];

  const blurOnDone = (e: React.SyntheticEvent<HTMLElement>) => {
    (e.currentTarget as HTMLElement).blur();
  };

  const progressPct = Math.round(flight.progress * 1000) / 10;

  return (
    <aside
      ref={setPanelRef}
      style={dragStyle}
      aria-label="Long-Haul Commercial Flights & Cockpit View"
      className={`fixed top-[96px] z-20 w-[min(332px,calc(100vw-16px))] max-h-[calc(100vh-184px)] overflow-y-auto drawer-scroll bg-[#0a101d]/88 backdrop-blur-md border border-sky-400/40 rounded-xl p-3 shadow-2xl pointer-events-auto space-y-2.5 text-xs transition-[right] duration-150 ${
        rightDockOpen ? 'right-2 md:right-[296px]' : 'right-2 md:right-3'
      } ${isDragging ? 'ring-1 ring-sky-400/75' : ''}`}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Draggable Header + Minimize (Minus) before Red X Close Button */}
      <div
        {...dragHandleProps}
        className="flex items-start justify-between gap-2 cursor-grab active:cursor-grabbing select-none"
      >
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[10.5px] uppercase tracking-wider font-semibold text-sky-300">
            <Move className="w-3 h-3 text-slate-400 shrink-0" />
            <Plane className="w-3.5 h-3.5 shrink-0" />
            <span>Global Commercial Corridors</span>
          </div>
          <h2 className="text-sm font-bold text-slate-100 leading-snug truncate mt-0.5">
            {activeRoute.name}
          </h2>
          <div className="text-[10.5px] text-slate-400 font-mono-tabular truncate">
            {activeRoute.aircraft} · {activeRoute.code}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            title={minimized ? 'Expand Flight Panel' : 'Minimize Flight Panel'}
            aria-label={minimized ? 'Expand Flight Panel' : 'Minimize Flight Panel'}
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
            title="Close Flight & Cockpit Panel"
            aria-label="Close Flight & Cockpit Panel"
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

      {/* 10 Far-Distance Multi-Stop Route Selector */}
      <div className="space-y-1">
        <label htmlFor="flight-route-select" className="text-[10.5px] text-slate-300 font-medium">
          Select Long-Haul Route ({COMMERCIAL_FLIGHTS.length} routes)
        </label>
        <select
          id="flight-route-select"
          value={activeRoute.id}
          onChange={(e) => {
            onSelectRoute(e.target.value);
            e.currentTarget.blur();
          }}
          className="w-full bg-slate-900/95 text-slate-100 border border-slate-600/60 rounded-md px-2 py-1.5 text-[11px] focus:outline-none focus:border-sky-400 cursor-pointer"
        >
          {COMMERCIAL_FLIGHTS.map((r, idx) => (
            <option key={r.id} value={r.id}>
              {idx + 1}. {r.code} — {r.name}
            </option>
          ))}
        </select>

        {/* Stopover airport pills */}
        <div className="flex flex-wrap items-center gap-1 pt-0.5">
          {activeRoute.stops.map((stop, idx) => {
            const passed =
              idx < flight.legIndex || (idx === flight.legIndex && flight.progress > 0);
            return (
              <React.Fragment key={stop.iata}>
                <span
                  title={`${stop.city}, ${stop.country} (${stop.lat.toFixed(1)}°, ${stop.lon.toFixed(1)}°)`}
                  className={`px-1.5 py-0.5 rounded border text-[10px] font-mono-tabular ${
                    idx === flight.legIndex || idx === flight.legIndex + 1
                      ? 'bg-sky-600/35 border-sky-400 text-sky-100 font-semibold'
                      : passed
                        ? 'bg-slate-800/80 border-slate-600/60 text-slate-300'
                        : 'bg-slate-900/60 border-slate-700/50 text-slate-400'
                  }`}
                >
                  {stop.iata}
                </span>
                {idx < activeRoute.stops.length - 1 && (
                  <span aria-hidden="true" className="text-slate-500 text-[10px]">
                    →
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Primary Comparison Controls: Cockpit View + ISS Route View + Disk / Globe Toggle */}
      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={(e) => {
            onToggleCockpitView();
            blurOnDone(e);
          }}
          className={`inline-flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors ${
            flight.cockpitView
              ? 'bg-emerald-600/90 border-emerald-400 text-white'
              : 'bg-sky-600/30 border-sky-400/70 text-sky-100 hover:bg-sky-600/45'
          }`}
        >
          <Video className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{flight.cockpitView ? 'Exit' : 'Cockpit'}</span>
        </button>

        <button
          type="button"
          title="Tilted ISS-height view to inspect full flight corridor on Earth plane"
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
              : 'bg-slate-800/85 border-slate-600/60 text-slate-100 hover:border-sky-400'
          }`}
        >
          <Globe2 className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{globeMode ? 'Earth plane view' : 'Globus view'}</span>
        </button>
      </div>

      {flight.cockpitView && (
        <div className="px-2 py-1 rounded bg-emerald-950/50 border border-emerald-400/40 text-[10.5px] text-emerald-100 leading-snug">
          Drag mouse in viewport to look around from the flight deck · Scroll wheel adjusts FOV · Switch Earth plane ↔ 3D Globus to compare terrain passing beneath.
        </div>
      )}

      {/* Playback, Speed Multipliers & Altitude Mode */}
      <div className="p-2 rounded-lg bg-slate-900/75 border border-slate-700/60 space-y-2">
        <div className="flex items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              onSetPlaying(!flight.playing);
              blurOnDone(e);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-semibold cursor-pointer ${
              flight.playing
                ? 'bg-amber-500/90 border-amber-300 text-slate-950'
                : 'bg-emerald-600/85 border-emerald-400 text-white'
            }`}
          >
            {flight.playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {flight.playing ? 'Pause' : 'Fly'}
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
                  flight.speedMult === sp
                    ? 'bg-sky-500/85 border-sky-300 text-white font-semibold'
                    : 'bg-slate-800/80 border-slate-600/50 text-slate-300 hover:border-sky-400/60'
                }`}
              >
                {sp}×
              </button>
            ))}
          </div>
        </div>

        {/* Route Scrubber */}
        <div className="space-y-0.5">
          <div className="flex justify-between text-[10px] font-mono-tabular text-slate-400">
            <span>Leg: {flight.legLabel}</span>
            <span className="text-sky-200">{progressPct.toFixed(1)}%</span>
          </div>
          <input
            type="range"
            aria-label="Flight route progress"
            min={0}
            max={1000}
            value={Math.round(flight.progress * 1000)}
            onChange={(e) => onSetProgress(Number(e.target.value) / 1000)}
            onPointerUp={blurOnDone}
            className="w-full accent-sky-400 h-1.5 cursor-pointer"
          />
        </div>

        {/* Real vs Exaggerated Cruise Altitude */}
        <div className="grid grid-cols-2 gap-1 pt-0.5">
          <button
            type="button"
            onClick={(e) => {
              onSetAltitudeMode(false);
              blurOnDone(e);
            }}
            className={`inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded border text-[10.5px] font-medium cursor-pointer ${
              !flight.exaggeratedAlt
                ? 'bg-amber-500/25 border-amber-400 text-amber-100 font-semibold'
                : 'bg-slate-800/75 border-slate-600/45 text-slate-300 hover:border-amber-400/60'
            }`}
          >
            <Mountain className="w-3 h-3" />
            Real Alt (~11 km)
          </button>
          <button
            type="button"
            onClick={(e) => {
              onSetAltitudeMode(true);
              blurOnDone(e);
            }}
            className={`inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded border text-[10.5px] font-medium cursor-pointer ${
              flight.exaggeratedAlt
                ? 'bg-sky-500/25 border-sky-400 text-sky-100 font-semibold'
                : 'bg-slate-800/75 border-slate-600/45 text-slate-300 hover:border-sky-400/60'
            }`}
          >
            <Plane className="w-3 h-3" />
            Exaggerated Arc
          </button>
        </div>
      </div>

      {/* Live Flight Deck Telemetry */}
      <div className="grid grid-cols-2 gap-1.5 text-[10.5px] bg-slate-900/80 border border-slate-700/50 rounded-lg px-2.5 py-2 font-mono-tabular">
        <div>
          <div className="text-slate-400 font-sans text-[10px]">Position</div>
          <div className="text-slate-100">
            {flight.curLat.toFixed(2)}°, {flight.curLon.toFixed(2)}°
          </div>
        </div>
        <div>
          <div className="text-slate-400 font-sans text-[10px]">Heading &amp; Speed</div>
          <div className="text-amber-200 inline-flex items-center gap-1">
            <Compass className="w-3 h-3 text-amber-300" />
            {Math.round(flight.headingDeg)}° · {Math.round(flight.curSpeedKmh)} km/h
          </div>
        </div>
        <div>
          <div className="text-slate-400 font-sans text-[10px]">Altitude</div>
          <div className="text-sky-200">{Math.round(flight.curAltM).toLocaleString('en-US')} m</div>
        </div>
        <div>
          <div className="text-slate-400 font-sans text-[10px]">Route Distance</div>
          <div className="text-emerald-200">
            {Math.round(flight.flownKm).toLocaleString('en-US')} /{' '}
            {Math.round(flight.totalKm).toLocaleString('en-US')} km
          </div>
        </div>
      </div>

      {/* Earth plane vs Globus Geometry Comparison Note */}
      <div className="text-[10.5px] text-slate-300 leading-relaxed bg-slate-900/55 border border-slate-700/40 rounded-lg px-2.5 py-1.5">
        <span className="font-semibold text-amber-300">Earth plane vs Globus:</span> {activeRoute.flatNote}
      </div>

      {onOpenDiversionHistory && (
        <button
          type="button"
          onClick={(e) => {
            onOpenDiversionHistory();
            blurOnDone(e);
          }}
          className="w-full py-1.5 px-2.5 rounded-lg border border-rose-400/55 bg-rose-500/18 hover:bg-rose-500/30 text-rose-100 text-[10.5px] font-semibold cursor-pointer transition-colors"
        >
          Planned vs Diverted Flights · Globe &amp; Flat Diff + Headlines
        </button>
      )}
      </>
      )}
    </aside>
  );
};
