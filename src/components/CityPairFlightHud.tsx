import React, { useState } from 'react';
import {
  Camera,
  Compass,
  Globe2,
  Maximize2,
  Minimize2,
  Minus,
  Pause,
  Plane,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { CityPairFlightCameraMode, CityPairSnapshot } from '../types/earth';

interface CityPairFlightHudProps {
  cityPair: CityPairSnapshot;
  globeMode: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onStopFlight: () => void;
  onSetPaused: (paused: boolean) => void;
  onSetCameraMode: (mode: CityPairFlightCameraMode) => void;
  onSetSpeedMult: (mult: number) => void;
  onSetAltitudeKm: (altKm: number) => void;
  onSetProgress: (t: number) => void;
  onResetLook: () => void;
  onToggleGlobe: () => void;
}

const CAM_OPTIONS: Array<{ id: CityPairFlightCameraMode; label: string; title: string }> = [
  { id: 'chase', label: 'Chase', title: 'Follow behind jet · drag 360° to explore Earth & sky' },
  { id: 'cockpit', label: 'Cockpit', title: '1st-person pilot seat · drag to look around sky' },
  { id: 'explore', label: 'Explore', title: 'Free Earth & sky orbit camera while jet flies the route' },
];

const SPEED_OPTIONS = [200, 800, 2000, 5000];

export const CityPairFlightHud: React.FC<CityPairFlightHudProps> = ({
  cityPair,
  globeMode,
  isFullscreen,
  onToggleFullscreen,
  onStopFlight,
  onSetPaused,
  onSetCameraMode,
  onSetSpeedMult,
  onSetAltitudeKm,
  onSetProgress,
  onResetLook,
  onToggleGlobe,
}) => {
  const [minimized, setMinimized] = useState(false);
  const flight = cityPair.flight;

  if (!flight.active) return null;

  const blurOnDone = (e: React.SyntheticEvent<HTMLElement>) => {
    (e.currentTarget as HTMLElement).blur();
  };

  const pct = Math.round(flight.progress * 100);
  const latStr = `${Math.abs(flight.curLat).toFixed(1)}°${flight.curLat >= 0 ? 'N' : 'S'}`;
  const lonStr = `${Math.abs(flight.curLon).toFixed(1)}°${flight.curLon >= 0 ? 'E' : 'W'}`;
  const hdgStr = String(((Math.round(flight.headingDeg) % 360) + 360) % 360).padStart(3, '0');

  if (minimized) {
    return (
      <div
        className="fixed top-2.5 left-2.5 z-30 pointer-events-auto inline-flex items-center gap-2 bg-[#060b16]/94 border border-cyan-400/45 rounded-xl px-2.5 py-1.5 shadow-2xl text-slate-100"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <Plane className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
        <span className="text-xs font-bold text-cyan-100 truncate max-w-[140px] sm:max-w-[220px]">
          {flight.legLabel}
        </span>
        <span className="font-mono-tabular text-[11px] font-semibold text-amber-300">
          {pct}%
        </span>
        <button
          type="button"
          title={flight.paused ? 'Resume Flight' : 'Pause Flight'}
          onClick={(e) => {
            onSetPaused(!flight.paused);
            blurOnDone(e);
          }}
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-slate-100 cursor-pointer"
        >
          {flight.paused ? (
            <Play className="w-3.5 h-3.5 text-emerald-300" />
          ) : (
            <Pause className="w-3.5 h-3.5 text-amber-300" />
          )}
        </button>
        <button
          type="button"
          title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          onClick={(e) => {
            onToggleFullscreen();
            blurOnDone(e);
          }}
          className={`p-1.5 rounded-lg border cursor-pointer ${
            isFullscreen
              ? 'bg-amber-500 text-slate-950 border-amber-300'
              : 'bg-slate-800 hover:bg-slate-700 border-slate-600/70 text-sky-300'
          }`}
        >
          {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          title="Expand Flight Controls"
          onClick={(e) => {
            setMinimized(false);
            blurOnDone(e);
          }}
          className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-[11px] font-semibold text-cyan-200 cursor-pointer"
        >
          HUD
        </button>
        <button
          type="button"
          title="Exit Route Flight"
          onClick={(e) => {
            onStopFlight();
            blurOnDone(e);
          }}
          className="p-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top Flight Telemetry & Pause / Fullscreen Bar */}
      <div
        className="pointer-events-auto max-w-5xl w-full mx-auto bg-[#060b16]/94 border border-cyan-400/40 rounded-xl px-2.5 py-2 shadow-2xl text-slate-100 space-y-2"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center shrink-0">
              <Plane className="w-4 h-4 text-cyan-300" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs sm:text-sm font-bold text-cyan-100 truncate max-w-[180px] sm:max-w-[300px]">
                  {flight.legLabel}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono-tabular text-[10px] font-bold text-amber-300 shrink-0">
                  {pct}%
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10.5px] font-mono-tabular text-slate-300">
                <span>
                  <strong className="text-sky-200">{flight.flownKm.toLocaleString('en-US')}</strong> /{' '}
                  {flight.totalKm.toLocaleString('en-US')} km
                </span>
                <span>HDG <strong className="text-amber-300">{hdgStr}°</strong></span>
                <span>ALT <strong className="text-emerald-300">{Math.round(flight.altitudeKm)} km</strong></span>
                <span className="hidden sm:inline text-slate-400">
                  {latStr}, {lonStr}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              title="Switch Globe / Flat Disk while flying"
              onClick={(e) => {
                onToggleGlobe();
                blurOnDone(e);
              }}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-[11px] font-semibold text-slate-100 cursor-pointer"
            >
              <Globe2 className={`w-3.5 h-3.5 ${globeMode ? 'text-indigo-400' : 'text-emerald-400'}`} />
              <span className="hidden sm:inline">{globeMode ? 'Globe' : 'Flat Disk'}</span>
            </button>

            <button
              type="button"
              title={flight.paused ? 'Resume Flight (Space)' : 'Pause Flight (Space)'}
              onClick={(e) => {
                onSetPaused(!flight.paused);
                blurOnDone(e);
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                flight.paused
                  ? 'bg-emerald-500 hover:bg-emerald-400 border-emerald-300 text-slate-950'
                  : 'bg-amber-500/90 hover:bg-amber-400 border-amber-300 text-slate-950'
              }`}
            >
              {flight.paused ? (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause</span>
                </>
              )}
            </button>

            <button
              type="button"
              title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              onClick={(e) => {
                onToggleFullscreen();
                blurOnDone(e);
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
                isFullscreen
                  ? 'bg-cyan-500 border-cyan-300 text-slate-950 font-bold'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-600/70 text-slate-100'
              }`}
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Exit FS</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5 text-sky-300" />
                  <span className="hidden sm:inline">Fullscreen</span>
                </>
              )}
            </button>

            <button
              type="button"
              title="Minimize HUD to explore unobstructed sky"
              aria-label="Minimize Flight HUD"
              onClick={(e) => {
                setMinimized(true);
                blurOnDone(e);
              }}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-slate-200 cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              title="Exit Route Flight & Return to Map"
              aria-label="Exit Route Flight"
              onClick={(e) => {
                onStopFlight();
                blurOnDone(e);
              }}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-[11px] font-bold text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Exit</span>
            </button>
          </div>
        </div>

        {/* Route Scrubber Bar */}
        <div className="flex items-center gap-2 text-[10px] font-mono-tabular">
          <span className="text-emerald-300 font-semibold truncate max-w-[90px]">
            {cityPair.stops[0]?.name ?? 'Start'}
          </span>
          <input
            type="range"
            min={0}
            max={1000}
            value={Math.round(flight.progress * 1000)}
            aria-label="Route flight progress"
            onChange={(e) => onSetProgress(Number(e.target.value) / 1000)}
            className="flex-1 h-1.5 accent-cyan-400 cursor-pointer"
          />
          <span className="text-sky-300 font-semibold truncate max-w-[90px] text-right">
            {cityPair.stops[cityPair.stops.length - 1]?.name ?? 'End'}
          </span>
        </div>
      </div>

      {/* Bottom Camera, Sky Altitude & Speed Explorer Dock */}
      <div
        className="pointer-events-auto max-w-4xl w-full mx-auto bg-[#060b16]/94 border border-cyan-400/35 rounded-xl px-2.5 py-2 shadow-2xl text-slate-100 flex flex-col gap-2"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Camera Mode Switcher */}
          <div className="flex items-center gap-1 bg-slate-900 border border-slate-700/80 rounded-lg p-0.5">
            <span className="hidden sm:inline-flex items-center gap-1 px-1.5 text-[10px] font-semibold text-slate-400">
              <Camera className="w-3 h-3 text-cyan-300" />
              View
            </span>
            {CAM_OPTIONS.map((cam) => (
              <button
                key={cam.id}
                type="button"
                title={cam.title}
                onClick={(e) => {
                  onSetCameraMode(cam.id);
                  blurOnDone(e);
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                  flight.cameraMode === cam.id
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow'
                    : 'text-slate-200 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {cam.label}
              </button>
            ))}
          </div>

          {/* Look Reset + Speed Selector */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {flight.cameraMode !== 'explore' && (
              <button
                type="button"
                title="Reset look direction forward along path"
                onClick={(e) => {
                  onResetLook();
                  blurOnDone(e);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-[10.5px] font-semibold text-cyan-200 cursor-pointer"
              >
                <Compass className="w-3 h-3" />
                <span>Reset Look</span>
              </button>
            )}
            <div className="flex items-center gap-0.5 bg-slate-900 border border-slate-700/80 rounded-lg p-0.5">
              {SPEED_OPTIONS.map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={(e) => {
                    onSetSpeedMult(sp);
                    blurOnDone(e);
                  }}
                  className={`px-2 py-1 rounded-md text-[10.5px] font-mono-tabular font-semibold cursor-pointer ${
                    flight.speedMult === sp
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {sp}×
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Altitude Slider + Drag-to-Explore Hint */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
          <div className="flex items-center gap-2 flex-1 min-w-[210px]">
            <span className="text-slate-400 font-semibold whitespace-nowrap">
              Sky Alt: <strong className="font-mono-tabular text-emerald-300">{Math.round(flight.altitudeKm)} km</strong>
            </span>
            <input
              type="range"
              min={2}
              max={400}
              step={2}
              value={Math.round(flight.altitudeKm)}
              aria-label="Flight altitude above path"
              onChange={(e) => onSetAltitudeKm(Number(e.target.value))}
              className="flex-1 h-1.5 accent-emerald-400 cursor-pointer"
            />
            <button
              type="button"
              onClick={(e) => {
                onSetAltitudeKm(18);
                blurOnDone(e);
              }}
              title="Reset altitude directly onto the drawn route line"
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-[10px] text-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              On Line
            </button>
          </div>
          <span className="text-[10px] text-cyan-200/85">
            {flight.cameraMode === 'explore'
              ? 'Free Orbit active — drag & zoom anywhere around Earth and the dome sky'
              : 'Drag anywhere to look 360° around Earth, Sun, Moon & Dome · Scroll/Pinch to zoom'}
          </span>
        </div>
      </div>
    </div>
  );
};
