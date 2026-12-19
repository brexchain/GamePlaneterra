import React from 'react';
import {
  Calendar,
  ChevronLeft,
  Compass,
  FastForward,
  Gauge,
  Maximize2,
  Minus,
  Moon,
  Move,
  Pause,
  Play,
  Rewind,
  Square,
  Sun,
  X,
} from 'lucide-react';
import {
  formatSimUtc,
  formatTimeSpeedLabel,
  ratioFromWarpSpeed,
  warpSpeedFromRatio,
} from '../engine/astronomy';
import { useDraggablePanel } from '../hooks/useDraggablePanel';
import { EngineSnapshot, RideSpeedMode } from '../types/earth';

export type CelestialMotionKind =
  | 'sunDay'
  | 'moonCycle'
  | 'tropicsYear'
  | 'causticDance'
  | 'sarosMultiYear';

interface SunTravelBarProps {
  snap: EngineSnapshot;
  visible: boolean;
  minimized: boolean;
  rightDockOpen?: boolean;
  onToggleMinimize: () => void;
  onShow: () => void;
  onHide: () => void;
  onStartRide: (mode: Exclude<RideSpeedMode, null>) => void;
  onStopRide: () => void;
  onToggleSunMoon: (enabled: boolean) => void;
  onToggleSecondSun: (enabled: boolean) => void;
  onChangeSpeed: (val: string) => void;
  onSetTimeWarpSpeed: (speedMag: number, dir?: 1 | -1) => void;
  onSetTimePlayback: (action: 'play' | 'pause' | 'reverse') => void;
  onJumpHours: (hours: number) => void;
  onJumpYears: (years: number) => void;
  onSetYearDate: (isoDate: string) => void;
  onStartCelestialMotion: (kind: CelestialMotionKind) => void;
  onNow: () => void;
  onDayOfYear: (doy: number) => void;
  onSeason: (s: 'mar' | 'jun' | 'sep' | 'dec') => void;
}

const PRESET_SPEED_VALUES = new Set([
  '0',
  '1',
  '60',
  '3600',
  '2880',
  '86400',
  '2592000',
  '34713360',
  '315576000',
  '3155760000',
  '31557600000',
  'ana',
]);

export const SunTravelBar: React.FC<SunTravelBarProps> = ({
  snap,
  visible,
  minimized,
  rightDockOpen = true,
  onToggleMinimize,
  onShow,
  onHide,
  onStartRide,
  onStopRide,
  onToggleSunMoon,
  onToggleSecondSun,
  onChangeSpeed,
  onSetTimeWarpSpeed,
  onSetTimePlayback,
  onJumpHours,
  onJumpYears,
  onSetYearDate,
  onStartCelestialMotion,
  onNow,
  onDayOfYear,
  onSeason,
}) => {
  const { setPanelRef, dragStyle, isDragging, dragHandleProps } = useDraggablePanel({
    disabled: !visible,
  });

  const blurOnDone = (e: React.SyntheticEvent<HTMLElement>) => {
    (e.currentTarget as HTMLElement).blur();
  };

  if (!visible) {
    if (rightDockOpen) return null;
    return (
      <button
        type="button"
        title="Expand Sun Travel & Timeline Side Panel"
        onClick={(e) => {
          onShow();
          blurOnDone(e);
        }}
        onPointerDown={(e) => e.stopPropagation()}
        className="fixed top-[248px] sm:top-[174px] right-0 z-20 inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 pl-3.5 pr-3 py-2.5 sm:pl-2 sm:pr-2 sm:py-1.5 bg-[#0a101d]/95 border border-r-0 border-amber-400/50 rounded-l-xl text-xs sm:text-[11px] font-semibold text-amber-200 hover:border-amber-300 shadow-xl pointer-events-auto cursor-pointer"
      >
        <ChevronLeft className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-amber-300 shrink-0" />
        <Sun className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-amber-300 shrink-0" />
        <span className="sm:hidden">Sun</span>
        <span className="hidden sm:inline">Sun Travel</span>
      </button>
    );
  }

  const utcFmt = formatSimUtc(snap.simTimeMs);
  const curYear = utcFmt.year;
  const clampedYear = Math.max(1950, Math.min(2050, curYear));
  const isPaused = snap.speedValue === '0';
  const isAnalemma = snap.speedValue === 'ana';
  const isMoonAnalemma = snap.speedValue === 'moonAna';
  const isPlayingForward = !isPaused && snap.timeDir > 0;
  const isPlayingReverse = !isPaused && snap.timeDir < 0;
  const warpSliderVal = Math.round(ratioFromWarpSpeed(snap.timeSpeedMag) * 1000);
  const speedBadge = formatTimeSpeedLabel(
    snap.timeSpeed,
    snap.timeDir,
    isMoonAnalemma ? 'moon' : isAnalemma ? 'sun' : false
  );

  return (
    <aside
      ref={setPanelRef}
      aria-label="Sun Travel & Celestial Timeline Side Panel"
      style={dragStyle}
      className={`fixed top-[124px] sm:top-[88px] z-20 w-[min(336px,calc(100vw-16px))] max-h-[calc(100vh-136px)] sm:max-h-[calc(100vh-100px)] overflow-y-auto drawer-scroll bg-[#0a101d]/95 border border-amber-400/35 rounded-xl shadow-2xl pointer-events-auto text-xs text-slate-200 transition-[right] duration-150 ${
        rightDockOpen ? 'right-2 md:right-[296px]' : 'right-2 sm:right-3'
      } ${isDragging ? 'ring-1 ring-amber-400/80' : ''}`}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Draggable Header + Minimize + Upper-Right Red X */}
      <div
        {...dragHandleProps}
        className="sticky top-0 z-10 flex items-center justify-between gap-2 px-3 py-2 bg-slate-900/95 border-b border-slate-700/60 cursor-grab active:cursor-grabbing select-none"
      >
        <div className="inline-flex items-center gap-1.5 min-w-0">
          <Move className="w-3 h-3 text-slate-400 shrink-0" />
          <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="font-semibold text-amber-200 truncate">Sun Travel</span>
          <span className="font-mono-tabular text-[10px] text-slate-400 truncate">
            {utcFmt.dateDisplay}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            title={minimized ? 'Expand Sun Travel controls' : 'Minimize Sun Travel card'}
            aria-label={minimized ? 'Expand Sun Travel card' : 'Minimize Sun Travel card'}
            onClick={(e) => {
              onToggleMinimize();
              blurOnDone(e);
            }}
            className="p-1 bg-slate-800/90 text-slate-200 border border-slate-600/50 rounded-md hover:border-amber-400 cursor-pointer"
          >
            {minimized ? (
              <Maximize2 className="w-3.5 h-3.5 text-sky-300" />
            ) : (
              <Minus className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            title="Close Sun Travel panel"
            aria-label="Close Sun Travel panel"
            onClick={(e) => {
              onHide();
              blurOnDone(e);
            }}
            className="p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="p-2.5 space-y-2.5">
        {/* Sun & Moon Bodies On/Off + Transport Controls */}
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <button
            type="button"
            aria-pressed={snap.layers.sunMoon}
            onClick={(e) => {
              onToggleSunMoon(!snap.layers.sunMoon);
              blurOnDone(e);
            }}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-semibold rounded-md border cursor-pointer transition-colors ${
              snap.layers.sunMoon
                ? 'bg-amber-500/20 text-amber-200 border-amber-400/75 hover:bg-amber-500/30'
                : 'bg-slate-900/85 text-slate-400 border-slate-600/60 hover:text-slate-200'
            }`}
          >
            <Sun className="w-3 h-3 text-amber-300" />
            <Moon className="w-3 h-3 text-indigo-300" />
            <span>{snap.layers.sunMoon ? 'Sun & Moon On' : 'Sun & Moon Off'}</span>
          </button>

          <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-900/90 border border-slate-600/50">
            <button
              type="button"
              title="Play backwards in time"
              aria-label="Play backwards"
              onClick={(e) => {
                onSetTimePlayback('reverse');
                blurOnDone(e);
              }}
              className={`inline-flex items-center gap-0.5 px-2 py-0.5 text-[10.5px] font-semibold rounded cursor-pointer ${
                isPlayingReverse
                  ? 'bg-indigo-500 text-white shadow'
                  : 'text-indigo-200 hover:bg-slate-800'
              }`}
            >
              <Rewind className="w-3 h-3" />
              Rev
            </button>
            <button
              type="button"
              title="Pause simulation"
              aria-label="Pause simulation"
              onClick={(e) => {
                onSetTimePlayback('pause');
                blurOnDone(e);
              }}
              className={`inline-flex items-center gap-0.5 px-2 py-0.5 text-[10.5px] font-semibold rounded cursor-pointer ${
                isPaused
                  ? 'bg-rose-600 text-white shadow'
                  : 'text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Pause className="w-3 h-3" />
              Pause
            </button>
            <button
              type="button"
              title="Play forward in time"
              aria-label="Play forward"
              onClick={(e) => {
                onSetTimePlayback('play');
                blurOnDone(e);
              }}
              className={`inline-flex items-center gap-0.5 px-2 py-0.5 text-[10.5px] font-semibold rounded cursor-pointer ${
                isPlayingForward
                  ? 'bg-emerald-500 text-slate-950 shadow'
                  : 'text-emerald-200 hover:bg-slate-800'
              }`}
            >
              <Play className="w-3 h-3" />
              Play
            </button>
          </div>
        </div>

        {/* UTC + Sun Alt + Quick Jumps */}
        <div className="flex items-center justify-between gap-2 text-[10.5px] bg-slate-900/70 border border-slate-700/50 rounded-lg px-2.5 py-1.5 font-mono-tabular">
          <span className="text-slate-200 truncate">{utcFmt.fullUtc}</span>
          <span className="text-amber-300 shrink-0">☉ {snap.obsSunAlt.toFixed(1)}°</span>
        </div>

        {!minimized && (
          <>
            {/* Quick Ride & Optics */}
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={(e) => {
                  onJumpHours(-6);
                  blurOnDone(e);
                }}
                className="inline-flex items-center gap-0.5 px-1.5 py-1 text-[10.5px] bg-slate-800/80 text-slate-200 border border-slate-600/50 rounded hover:border-slate-400 cursor-pointer"
              >
                <Rewind className="w-2.5 h-2.5" />
                6h
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onNow();
                  blurOnDone(e);
                }}
                className="px-2 py-1 text-[10.5px] font-medium bg-slate-800/80 text-slate-200 border border-slate-600/50 rounded hover:border-slate-400 cursor-pointer"
              >
                Now
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onJumpHours(6);
                  blurOnDone(e);
                }}
                className="inline-flex items-center gap-0.5 px-1.5 py-1 text-[10.5px] bg-slate-800/80 text-slate-200 border border-slate-600/50 rounded hover:border-slate-400 cursor-pointer"
              >
                +6h
                <FastForward className="w-2.5 h-2.5" />
              </button>

              <button
                type="button"
                title="Real-time 24h Sun Clock (1× · 15°/h · ~1,670 km/h at Equator)"
                onClick={(e) => {
                  onStartRide('real');
                  blurOnDone(e);
                }}
                className={`px-2 py-1 text-[10.5px] rounded border cursor-pointer ${
                  snap.ride === 'real'
                    ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                    : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-amber-400/60'
                }`}
              >
                1× Clock
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onStartRide('day');
                  blurOnDone(e);
                }}
                className={`px-2 py-1 text-[10.5px] rounded border cursor-pointer ${
                  snap.ride === 'day'
                    ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                    : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-amber-400/60'
                }`}
              >
                1d/30s
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onStartRide('ana');
                  blurOnDone(e);
                }}
                className={`px-2 py-1 text-[10.5px] rounded border cursor-pointer ${
                  snap.ride === 'ana'
                    ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                    : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-amber-400/60'
                }`}
              >
                Analemma
              </button>
              <button
                type="button"
                aria-pressed={snap.layers.secondSunCusp}
                onClick={(e) => {
                  onToggleSecondSun(!snap.layers.secondSunCusp);
                  blurOnDone(e);
                }}
                className={`px-2 py-1 text-[10.5px] rounded border cursor-pointer ${
                  snap.layers.secondSunCusp
                    ? 'bg-yellow-400/25 text-yellow-200 border-yellow-300/75 font-semibold'
                    : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-yellow-400/60'
                }`}
              >
                2nd Sun
              </button>
              {snap.ride && (
                <button
                  type="button"
                  onClick={(e) => {
                    onStopRide();
                    blurOnDone(e);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-semibold rounded bg-rose-500/90 text-white border border-rose-400 hover:bg-rose-500 cursor-pointer"
                >
                  <Square className="w-2.5 h-2.5 fill-current" />
                  Stop
                </button>
              )}
            </div>

            {/* Warp Speed Slider (1h/s -> 1,000y/s) */}
            <div className="p-2 rounded-lg bg-slate-900/70 border border-slate-700/55 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <span className="inline-flex items-center gap-1 text-sky-300 font-semibold">
                  <Gauge className="w-3.5 h-3.5" />
                  Speed (1h/s → 1,000y/s)
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded border text-[10px] font-mono-tabular font-semibold ${
                    isPaused
                      ? 'bg-rose-950/60 border-rose-400/50 text-rose-200'
                      : isPlayingReverse
                        ? 'bg-indigo-950/70 border-indigo-400/60 text-indigo-200'
                        : 'bg-sky-950/70 border-sky-400/60 text-sky-200'
                  }`}
                >
                  {speedBadge}
                </span>
              </div>
              <input
                type="range"
                aria-label="Time warp speed slider from 1 hour per second to 1000 years per second"
                min={0}
                max={1000}
                step={1}
                value={warpSliderVal}
                onChange={(e) => {
                  const mag = warpSpeedFromRatio(Number(e.target.value) / 1000);
                  onSetTimeWarpSpeed(mag);
                }}
                onPointerUp={blurOnDone}
                className="w-full accent-sky-400 cursor-pointer h-1.5"
              />
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    ['3600', '1h/s'],
                    ['86400', '1d/s'],
                    ['2592000', '30d/s'],
                    ['34713360', '1.1y/s'],
                    ['315576000', '10y/s'],
                    ['3155760000', '100y/s'],
                    ['31557600000', '1000y/s'],
                  ] as const
                ).map(([val, lbl]) => {
                  const active =
                    !isPaused && Math.abs(snap.timeSpeed) === Number(val);
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={(e) => {
                        onSetTimeWarpSpeed(Number(val));
                        blurOnDone(e);
                      }}
                      className={`py-0.5 text-[10px] font-mono-tabular rounded border cursor-pointer ${
                        active
                          ? 'bg-sky-500/85 text-white border-sky-400 font-semibold'
                          : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-sky-400/60'
                      }`}
                    >
                      {lbl}
                    </button>
                  );
                })}
                <select
                  aria-label="Simulation speed preset"
                  value={
                    PRESET_SPEED_VALUES.has(String(Math.abs(Number(snap.speedValue)))) ||
                    snap.speedValue === '0' ||
                    snap.speedValue === 'ana'
                      ? snap.speedValue === '0' || snap.speedValue === 'ana'
                        ? snap.speedValue
                        : String(Math.abs(Number(snap.speedValue)))
                      : 'custom'
                  }
                  onChange={(e) => {
                    if (e.target.value !== 'custom') {
                      const v = e.target.value;
                      if (v === '0') onSetTimePlayback('pause');
                      else if (v === 'ana') onChangeSpeed('ana');
                      else onSetTimeWarpSpeed(Number(v));
                    }
                    e.currentTarget.blur();
                  }}
                  className="bg-slate-900/90 text-slate-100 text-[10px] border border-slate-600/50 rounded px-1 py-0.5 focus:outline-none cursor-pointer"
                >
                  <option value="0">Paused</option>
                  <option value="1">1× Clock</option>
                  <option value="60">1m/s</option>
                  <option value="3600">1h/s</option>
                  <option value="2880">1d/30s</option>
                  <option value="86400">1d/s</option>
                  <option value="2592000">30d/s</option>
                  <option value="34713360">1.1y/s</option>
                  <option value="315576000">10y/s</option>
                  <option value="3155760000">100y/s</option>
                  <option value="31557600000">1000y/s</option>
                  <option value="ana">Ana</option>
                  {!PRESET_SPEED_VALUES.has(String(Math.abs(Number(snap.speedValue)))) &&
                    snap.speedValue !== '0' &&
                    snap.speedValue !== 'ana' && <option value="custom">{speedBadge}</option>}
                </select>
              </div>
            </div>

            {/* Multi-Year Date Timeline */}
            <div className="p-2 rounded-lg bg-slate-900/70 border border-slate-700/55 space-y-1.5">
              <div className="flex items-center justify-between gap-1.5 text-[10.5px]">
                <span className="inline-flex items-center gap-1 text-sky-300 font-semibold">
                  <Calendar className="w-3 h-3" />
                  Date Timeline
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      onJumpYears(-1);
                      blurOnDone(e);
                    }}
                    className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600/50 text-slate-200 hover:border-sky-400 font-mono-tabular cursor-pointer"
                  >
                    −1y
                  </button>
                  <input
                    type="date"
                    aria-label="Simulation Year and Date"
                    min="1800-01-01"
                    max="2200-12-31"
                    value={utcFmt.inputDateValue}
                    onChange={(e) => {
                      if (e.target.value) onSetYearDate(e.target.value);
                    }}
                    className="bg-slate-950 text-slate-100 border border-slate-600/50 rounded px-1 py-0.5 text-[10px] font-mono-tabular focus:outline-none cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      onJumpYears(1);
                      blurOnDone(e);
                    }}
                    className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600/50 text-slate-200 hover:border-sky-400 font-mono-tabular cursor-pointer"
                  >
                    +1y
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono-tabular text-slate-400">{curYear}</span>
                <input
                  type="range"
                  aria-label="Timeline year slider"
                  min={1950}
                  max={2050}
                  value={clampedYear}
                  onChange={(e) => {
                    const yr = Number(e.target.value);
                    onSetYearDate(`${yr}-${utcFmt.inputDateValue.slice(5)}`);
                  }}
                  onPointerUp={blurOnDone}
                  className="w-full accent-sky-400 cursor-pointer h-1.5"
                />
              </div>

              {/* Sun & Moon Movements */}
              <div className="grid grid-cols-2 gap-1 pt-0.5">
                {(
                  [
                    ['sunDay', 'Sun Day Sweep'],
                    ['moonCycle', 'Moon 29.5d Cycle'],
                    ['tropicsYear', 'Tropics / Analemma'],
                    ['sarosMultiYear', 'Multi-Year Drift'],
                  ] as const
                ).map(([kind, lbl]) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={(e) => {
                      onStartCelestialMotion(kind);
                      blurOnDone(e);
                    }}
                    className="px-1.5 py-1 rounded bg-slate-800/80 border border-slate-600/50 text-slate-200 hover:border-indigo-400 text-[10px] cursor-pointer truncate"
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            {/* Day of Year & Solstices */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10.5px] font-mono-tabular text-slate-400">
                <span>Day {snap.dayOfYear}/365</span>
                <span className="inline-flex items-center gap-1">
                  <Compass className="w-3 h-3" />
                  {snap.obsSunDayMin > 0
                    ? '24h polar sun'
                    : snap.obsSunDayMax < 0
                      ? 'Polar night'
                      : `${snap.obsSunDayMin.toFixed(0)}°…${snap.obsSunDayMax.toFixed(0)}°`}
                </span>
              </div>
              <input
                type="range"
                aria-label="Day of year"
                min={1}
                max={365}
                value={snap.dayOfYear}
                onChange={(e) => onDayOfYear(Number(e.target.value))}
                onPointerUp={blurOnDone}
                className="w-full accent-amber-400 cursor-pointer h-1.5"
              />
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    ['mar', 'Mar Eq'],
                    ['jun', 'Cancer ☀'],
                    ['sep', 'Sep Eq'],
                    ['dec', 'Capri ☀'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={(e) => {
                      onSeason(id);
                      blurOnDone(e);
                    }}
                    className="py-0.5 text-[10px] bg-slate-800/75 text-slate-200 border border-slate-600/45 rounded hover:border-amber-400/60 hover:text-amber-200 cursor-pointer"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
