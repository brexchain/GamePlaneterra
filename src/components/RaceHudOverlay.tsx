import React, { useEffect, useRef, useState } from 'react';
import {
  Anchor,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Cable,
  Camera,
  Compass,
  Flag,
  Maximize2,
  Minimize2,
  Minus,
  Mountain,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  Waves,
  X,
  Zap,
} from 'lucide-react';
import { RACE_TRACK_METAS } from '../data/raceTracks';
import {
  RaceCameraMode,
  RaceDifficulty,
  RaceSnapshot,
  RaceTrackId,
} from '../types/earth';

interface RaceHudOverlayProps {
  race: RaceSnapshot;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onStartRace: (trackId?: RaceTrackId, subRouteId?: string) => void;
  onStopRace: () => void;
  onRestartRace: () => void;
  onSetSubRoute: (subRouteId: string) => void;
  onSetCameraMode: (mode: RaceCameraMode) => void;
  onSetDifficulty: (diff: RaceDifficulty) => void;
  onSetSteerAssist: (enabled: boolean) => void;
  onSetMuted: (muted: boolean) => void;
  onSetPaused: (paused: boolean) => void;
  onResetLook: () => void;
  onVirtualControls: (steer: number, throttle: number, boost: boolean) => void;
}

function formatRaceTime(sec: number): string {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const rem = s - mins * 60;
  const mm = mins > 0 ? `${String(mins).padStart(2, '0')}:` : '';
  return `${mm}${rem.toFixed(1).padStart(4, '0')}s`;
}

function formatOrdinal(n: number): string {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
}

const CAMERA_LABELS: Array<{ id: RaceCameraMode; label: string }> = [
  { id: 'chase15m', label: 'Chase' },
  { id: 'spotter', label: 'Wide' },
  { id: 'cockpit', label: 'Cockpit' },
  { id: 'overhead', label: 'Plane' },
];

export const RaceHudOverlay: React.FC<RaceHudOverlayProps> = ({
  race,
  isFullscreen,
  onToggleFullscreen,
  onStartRace,
  onStopRace,
  onRestartRace,
  onSetSubRoute,
  onSetCameraMode,
  onSetDifficulty,
  onSetSteerAssist,
  onSetMuted,
  onSetPaused,
  onResetLook,
  onVirtualControls,
}) => {
  const [factToast, setFactToast] = useState<{
    title: string;
    fact: string;
  } | null>(null);
  const [hudMinimized, setHudMinimized] = useState(false);
  const [bottomMinimized, setBottomMinimized] = useState(false);
  const lastFactTitleRef = useRef<string | null>(null);

  // Track touch/virtual driving inputs
  const touchStateRef = useRef({ left: false, right: false, gas: false, boost: false });
  const pushControls = () => {
    const s = touchStateRef.current;
    const steer = (s.right ? 1 : 0) - (s.left ? 1 : 0);
    const throttle = s.gas ? 1 : 0;
    onVirtualControls(steer, throttle, s.boost);
  };

  useEffect(() => {
    if (!race.active) {
      setFactToast(null);
      setHudMinimized(false);
      setBottomMinimized(false);
      lastFactTitleRef.current = null;
      touchStateRef.current = { left: false, right: false, gas: false, boost: false };
      onVirtualControls(0, 0, false);
      return;
    }
    if (race.lastPassedTitle && race.lastPassedTitle !== lastFactTitleRef.current) {
      lastFactTitleRef.current = race.lastPassedTitle;
      setFactToast({
        title: race.lastPassedTitle,
        fact: race.lastPassedFact || '',
      });
      const timer = window.setTimeout(() => {
        setFactToast(null);
      }, 4800);
      return () => window.clearTimeout(timer);
    }
  }, [race.active, race.lastPassedTitle, race.lastPassedFact, onVirtualControls]);

  if (!race.active) return null;

  const trackIcon = (id: RaceTrackId) => {
    if (id === 'antarctica-circle') return <Mountain className="w-4 h-4 text-amber-300" />;
    if (id === 'subsea-trenches') return <Waves className="w-4 h-4 text-purple-300" />;
    if (id === 'telecom-cables') return <Cable className="w-4 h-4 text-cyan-300" />;
    if (id === 'yacht-current') return <Anchor className="w-4 h-4 text-teal-300" />;
    return <Orbit className="w-4 h-4 text-sky-300" />;
  };

  const blurAfterClick = (e: React.SyntheticEvent<HTMLElement>) => {
    (e.currentTarget as HTMLElement).blur();
  };

  const coveredNm = Math.round(race.distanceCoveredKm / 1.852);
  const totalNm = Math.round(race.distanceTotalKm / 1.852);

  return (
    <div className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top Race Telemetry & Geography Header */}
      <div className="flex flex-col gap-2 max-w-6xl w-full mx-auto">
        {hudMinimized ? (
          <div
            className="pointer-events-auto self-start inline-flex items-center gap-2 bg-[#060b16]/88 backdrop-blur-md border border-slate-600/50 rounded-xl px-2.5 py-1.5 shadow-2xl text-slate-100"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="w-6 h-6 rounded-lg bg-slate-800/90 border border-slate-600/60 flex items-center justify-center shrink-0">
              {trackIcon(race.trackId)}
            </div>
            <span className="text-xs font-bold truncate max-w-[130px] sm:max-w-[200px]">
              {race.trackName}
            </span>
            <span className="font-mono-tabular text-xs font-bold text-amber-300">
              {formatOrdinal(race.rank)}/{race.totalRacers}
            </span>
            <span className="font-mono-tabular text-xs font-bold text-white">
              {formatRaceTime(race.elapsedSec)}
            </span>
            <span className="hidden sm:inline font-mono-tabular text-[11px] font-semibold text-sky-300">
              {race.speedKmh.toLocaleString('en-US')} km/h
            </span>
            <button
              type="button"
              title={race.paused ? 'Resume Race' : 'Pause Race'}
              onClick={(e) => {
                onSetPaused(!race.paused);
                blurAfterClick(e);
              }}
              className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer"
            >
              {race.paused ? (
                <Play className="w-3.5 h-3.5 text-emerald-300" />
              ) : (
                <Pause className="w-3.5 h-3.5 text-slate-200" />
              )}
            </button>
            <button
              type="button"
              title="Expand Race HUD"
              aria-label="Expand Race HUD"
              onClick={(e) => {
                setHudMinimized(false);
                blurAfterClick(e);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-[11px] font-semibold text-sky-200 cursor-pointer"
            >
              <Maximize2 className="w-3 h-3" />
              <span>HUD</span>
            </button>
            <button
              type="button"
              title="Exit Race Mode"
              aria-label="Exit Race Mode"
              onClick={(e) => {
                onStopRace();
                blurAfterClick(e);
              }}
              className="p-1 rounded-lg bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
        <div
          className="pointer-events-auto bg-[#060b16]/92 border border-slate-600/45 rounded-xl px-3 py-2 shadow-2xl flex flex-wrap items-center justify-between gap-2 text-slate-100"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {/* Left: Track Title, Sub-route Selector & Standings */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-slate-800/90 border border-slate-600/60 flex items-center justify-center shrink-0">
              {trackIcon(race.trackId)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs sm:text-sm font-bold truncate">
                  {race.trackName}
                </span>
                <span className="font-mono-tabular text-xs font-bold text-amber-300 shrink-0">
                  {formatOrdinal(race.rank)}/{race.totalRacers}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                {race.subRoutes.length > 1 ? (
                  <select
                    aria-label="Select race route"
                    value={race.subRouteId}
                    onChange={(e) => {
                      onSetSubRoute(e.target.value);
                      e.currentTarget.blur();
                    }}
                    className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[10.5px] text-slate-200 max-w-[190px] sm:max-w-[240px] truncate cursor-pointer"
                  >
                    {race.subRoutes.map((sr) => (
                      <option key={sr.id} value={sr.id}>
                        {sr.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-[10.5px] text-slate-400 truncate">
                    {race.realRecordLabel}
                  </span>
                )}
                <span className="text-[10.5px] text-cyan-300/90 font-medium truncate">
                  {race.dayRefLabel}
                </span>
              </div>
            </div>
          </div>

          {/* Center: Next Station + Covered Distance + Timer / Record + Speedometer */}
          <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
            <div className="bg-slate-900/90 border border-slate-700/70 rounded-lg px-2.5 py-1">
              <div className="text-[9.5px] uppercase tracking-wider text-slate-400">
                Next Station ({race.checkpointsPassed}/{race.totalCheckpoints})
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-xs font-semibold text-cyan-200 max-w-[140px] sm:max-w-[200px] truncate">
                  {race.nextCheckpointName}
                </span>
                <span className="font-mono-tabular text-xs font-bold text-amber-300">
                  {race.distanceToNextKm.toLocaleString('en-US')} km
                </span>
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-700/60 rounded-lg px-2.5 py-1">
              <div className="text-[9.5px] uppercase tracking-wider text-slate-400">
                Distance Covered
              </div>
              <div className="font-mono-tabular text-xs font-semibold text-teal-200 leading-tight">
                {race.distanceCoveredKm.toLocaleString('en-US')} /{' '}
                {race.distanceTotalKm.toLocaleString('en-US')} km
                {race.trackId === 'yacht-current' && (
                  <span className="text-[10px] text-slate-400 ml-1.5">
                    ({coveredNm.toLocaleString('en-US')}/{totalNm.toLocaleString('en-US')} nm)
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div>
                <div className="text-[9.5px] uppercase tracking-wider text-slate-400">
                  Time
                </div>
                <div className="font-mono-tabular text-sm sm:text-base font-bold text-white leading-tight">
                  {formatRaceTime(race.elapsedSec)}
                </div>
              </div>
              <div>
                <div className="text-[9.5px] uppercase tracking-wider text-slate-400">
                  {race.bestTimeSec !== null ? 'Record' : '1-Day Goal'}
                </div>
                <div className="font-mono-tabular text-xs sm:text-sm font-semibold text-emerald-300 leading-tight">
                  {race.bestTimeSec !== null
                    ? formatRaceTime(race.bestTimeSec)
                    : formatRaceTime(race.targetTimeSec)}
                </div>
              </div>
              <div className="bg-slate-900/85 border border-sky-500/35 rounded-lg px-2.5 py-1">
                <div className="text-[9.5px] uppercase tracking-wider text-slate-400">
                  Speedometer
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono-tabular text-xs sm:text-sm font-bold text-sky-300 leading-tight">
                    {race.speedKmh.toLocaleString('en-US')} km/h
                  </span>
                  <span className="font-mono-tabular text-[10px] text-amber-200">
                    Avg {race.avgSpeedKmh.toLocaleString('en-US')}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Camera Mode, Fullscreen & Utility Buttons */}
          <div className="flex items-center gap-1 flex-wrap">
            <div className="hidden lg:flex items-center bg-slate-900 border border-slate-700 rounded-lg p-0.5">
              {CAMERA_LABELS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={(e) => {
                    onSetCameraMode(c.id);
                    blurAfterClick(e);
                  }}
                  className={`px-2 py-1 rounded-md text-[10.5px] font-semibold cursor-pointer transition-colors ${
                    race.cameraMode === c.id
                      ? 'bg-amber-500/85 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              title="Cycle Camera Height (C)"
              onClick={(e) => {
                const idx = CAMERA_LABELS.findIndex((c) => c.id === race.cameraMode);
                const next = CAMERA_LABELS[(idx + 1) % CAMERA_LABELS.length];
                onSetCameraMode(next.id);
                blurAfterClick(e);
              }}
              className="lg:hidden inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-600/70 text-[10.5px] font-semibold text-slate-200 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-amber-300" />
              <span>
                {CAMERA_LABELS.find((c) => c.id === race.cameraMode)?.label}
              </span>
            </button>

            <button
              type="button"
              title="Reset Drag Look Forward"
              onClick={(e) => {
                onResetLook();
                blurAfterClick(e);
              }}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-cyan-300" />
            </button>

            <button
              type="button"
              title={race.muted ? 'Unmute Race Audio' : 'Mute Race Audio'}
              onClick={(e) => {
                onSetMuted(!race.muted);
                blurAfterClick(e);
              }}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer"
            >
              {race.muted ? (
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
              )}
            </button>

            <button
              type="button"
              title={race.paused ? 'Resume Race' : 'Pause Race'}
              onClick={(e) => {
                onSetPaused(!race.paused);
                blurAfterClick(e);
              }}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer"
            >
              {race.paused ? (
                <Play className="w-3.5 h-3.5 text-emerald-300" />
              ) : (
                <Pause className="w-3.5 h-3.5 text-slate-200" />
              )}
            </button>

            <button
              type="button"
              title="Restart Race"
              onClick={(e) => {
                onRestartRace();
                blurAfterClick(e);
              }}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-sky-300" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                onToggleFullscreen();
                blurAfterClick(e);
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
                isFullscreen
                  ? 'bg-amber-500/90 border-amber-300 text-slate-950'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-600/70 text-slate-100'
              }`}
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Exit Fullscreen</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5 text-sky-300" />
                  <span>Fullscreen</span>
                </>
              )}
            </button>

            <select
              aria-label="Steering assist mode"
              value={race.steerAssist ? 'on' : 'off'}
              onChange={(e) => {
                onSetSteerAssist(e.target.value === 'on');
                e.currentTarget.blur();
              }}
              className={`bg-slate-900 border rounded-lg px-2 py-1.5 text-[11px] font-semibold cursor-pointer ${
                race.steerAssist
                  ? 'border-emerald-400/60 text-emerald-200'
                  : 'border-slate-600/80 text-slate-300'
              }`}
            >
              <option value="on">Assist: ON</option>
              <option value="off">Assist: OFF</option>
            </select>

            <select
              aria-label="Race speed difficulty"
              value={race.difficulty}
              onChange={(e) => {
                onSetDifficulty(e.target.value as RaceDifficulty);
                e.currentTarget.blur();
              }}
              className="bg-slate-900 border border-slate-600/80 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-slate-200 cursor-pointer"
            >
              <option value="chill">Chill Cruise</option>
              <option value="standard">Standard ~60s</option>
              <option value="turbo">Turbo Pro</option>
            </select>

            <button
              type="button"
              title="Minimize Race HUD to see the Earth"
              aria-label="Minimize Race HUD"
              onClick={(e) => {
                setHudMinimized(true);
                blurAfterClick(e);
              }}
              className="p-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer transition-colors"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              title="Exit Race Mode"
              aria-label="Exit Race Mode"
              onClick={(e) => {
                onStopRace();
                blurAfterClick(e);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-[11px] font-semibold text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Exit</span>
            </button>
          </div>
        </div>
        )}

        {/* Playful Geography Awareness & Continent Spotter Strip */}
        {!hudMinimized && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div
            className="pointer-events-auto bg-[#060b16]/88 border border-slate-700/70 rounded-lg px-2.5 py-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] shadow-lg"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <span className="font-semibold text-amber-300">
              {race.currentRegionLabel}
            </span>
            {race.isUnderside && (
              <span className="font-mono-tabular text-purple-300 font-semibold">
                Seabed {race.curAltM.toLocaleString('en-US')} m
              </span>
            )}
            {race.visibleContinents.map((c) => (
              <span
                key={c.name}
                className="text-slate-200 font-medium font-mono-tabular"
              >
                <span className="text-cyan-300">{c.relativeDir}:</span> {c.name}{' '}
                <span className="text-slate-400">
                  ({c.distanceKm.toLocaleString('en-US')} km)
                </span>
              </span>
            ))}
          </div>
        </div>
        )}

        {/* Station Geography Fact Toast */}
        {!hudMinimized && factToast && race.phase === 'racing' && (
          <div className="mx-auto max-w-xl bg-[#071020]/94 border border-cyan-400/55 rounded-xl px-3.5 py-2 shadow-2xl text-center">
            <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
              Station Reached · {factToast.title}
            </div>
            <div className="text-xs text-slate-100 mt-0.5">{factToast.fact}</div>
          </div>
        )}
      </div>

      {/* Center Countdown / Pause / Finish Overlay */}
      <div className="flex-1 flex items-center justify-center my-2">
        {race.phase === 'countdown' && (
          <div className="bg-[#060b16]/90 border border-amber-400/60 rounded-2xl px-8 py-5 text-center shadow-2xl">
            <div className="text-xs uppercase tracking-widest text-amber-300 font-semibold">
              {race.trackName}
            </div>
            <div className="font-mono-tabular text-5xl sm:text-6xl font-extrabold text-white mt-1">
              {race.countdownNum > 0 ? race.countdownNum : 'GO!'}
            </div>
            <div className="text-xs text-slate-300 mt-2">
              A/D or Arrows to Steer · W Throttle · Space Boost · Drag to Look at Continents
            </div>
          </div>
        )}

        {race.paused && race.phase === 'racing' && (
          <div
            className="pointer-events-auto bg-[#060b16]/95 border border-slate-500/60 rounded-2xl px-6 py-4 text-center shadow-2xl"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="text-base font-bold text-white">Race Paused</div>
            <div className="text-xs text-slate-300 mt-1">
              Look around the continents, switch camera height, or resume your sprint.
            </div>
            <div className="flex items-center justify-center gap-2 mt-3">
              <button
                type="button"
                onClick={() => onSetPaused(false)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Resume
              </button>
              <button
                type="button"
                onClick={onRestartRace}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-semibold text-xs cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restart
              </button>
            </div>
          </div>
        )}

        {race.phase === 'finished' && (
          <div
            className="pointer-events-auto bg-[#060b16]/95 border border-amber-400/60 rounded-2xl p-4 sm:p-5 max-w-lg w-full shadow-2xl text-slate-100"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-700/70 pb-3">
              <div className="flex items-center gap-2.5">
                <Trophy
                  className={`w-7 h-7 ${
                    race.finishRank === 1 ? 'text-amber-300' : 'text-cyan-300'
                  }`}
                />
                <div>
                  <div className="text-base sm:text-lg font-bold">
                    Finished {formatOrdinal(race.finishRank ?? race.rank)} Place!
                  </div>
                  <div className="text-xs text-slate-300">
                    {race.trackName} · {race.distanceTotalKm.toLocaleString('en-US')} km · Avg{' '}
                    <span className="font-mono-tabular text-sky-300 font-semibold">
                      {race.avgSpeedKmh.toLocaleString('en-US')} km/h
                    </span>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono-tabular text-xl font-extrabold text-white">
                  {formatRaceTime(race.elapsedSec)}
                </div>
                {race.isNewRecord ? (
                  <div className="text-[11px] font-bold text-emerald-300">
                    New Personal Record!
                  </div>
                ) : race.bestTimeSec !== null ? (
                  <div className="font-mono-tabular text-[11px] text-slate-400">
                    Best: {formatRaceTime(race.bestTimeSec)}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="mt-3 text-xs text-cyan-100 bg-slate-900/90 border border-slate-700/70 rounded-lg px-3 py-2">
              <div>{race.lastPassedFact || race.nextCheckpointFact || race.realRecordLabel}</div>
              <div className="mt-1 text-[11px] font-mono-tabular text-amber-200/90">
                1-Day Reference: {race.dayRefLabel}
              </div>
            </div>

            {/* Try Another Geographical Track */}
            <div className="mt-3">
              <div className="text-[10.5px] uppercase tracking-wider text-slate-400 mb-1.5">
                Switch World Corridor
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                {RACE_TRACK_METAS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onStartRace(m.id, m.defaultSubRouteId)}
                    className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer text-center ${
                      race.trackId === m.id
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-slate-800/90 border-slate-700 text-slate-200 hover:border-sky-400'
                    }`}
                  >
                    {m.shortLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 mt-4">
              <button
                type="button"
                onClick={onToggleFullscreen}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold cursor-pointer"
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5" />
                    Exit Fullscreen
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5 text-sky-300" />
                    Fullscreen
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onStopRace}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                Back to Map
              </button>
              <button
                type="button"
                onClick={onRestartRace}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                Race Again
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Race Progress Track + Touch / Mouse Driving Controls */}
      {!hudMinimized && (
      <div
        className={`max-w-5xl w-full mx-auto flex flex-col gap-2 ${
          isFullscreen ? 'mb-1' : 'mb-16 sm:mb-20'
        }`}
      >
        {bottomMinimized ? (
          <div
            className="pointer-events-auto self-end inline-flex items-center gap-2 bg-[#060b16]/88 border border-slate-700/70 rounded-lg px-2.5 py-1 text-[11px] text-slate-200 shadow-lg"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <span className="font-mono-tabular text-amber-300 font-semibold">
              {Math.round(race.progress * 100)}%
            </span>
            <button
              type="button"
              title="Expand driving controls"
              aria-label="Expand driving controls"
              onClick={(e) => {
                setBottomMinimized(false);
                blurAfterClick(e);
              }}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-sky-200 cursor-pointer"
            >
              <Maximize2 className="w-3 h-3" />
              <span>Controls</span>
            </button>
          </div>
        ) : (
        <>
        {/* Mini Live Linear Track Progress Bar showing You & 3 NPC Racers */}
        <div
          className="pointer-events-auto bg-[#060b16]/88 border border-slate-700/70 rounded-lg px-3 py-1.5 flex items-center gap-2"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="relative flex-1 h-2 bg-slate-800 rounded-full overflow-visible">
            <div
              className="absolute left-0 top-0 bottom-0 bg-gradient-to-r from-cyan-400 to-amber-400 rounded-full"
              style={{ width: `${Math.round(race.progress * 100)}%` }}
            />
            {race.opponents.map((op) => (
              <div
                key={op.id}
                title={op.name}
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full border border-slate-950"
                style={{
                  left: `${Math.min(100, Math.max(0, op.progress * 100))}%`,
                  backgroundColor: op.color,
                }}
              />
            ))}
            <div
              title="You"
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-amber-300 border-2 border-slate-950 shadow"
              style={{ left: `${Math.min(100, Math.max(0, race.progress * 100))}%` }}
            />
          </div>
          <button
            type="button"
            title="Collapse bottom controls"
            aria-label="Collapse bottom controls"
            onClick={(e) => {
              setBottomMinimized(true);
              blurAfterClick(e);
            }}
            className="p-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-slate-300 cursor-pointer shrink-0"
          >
            <Minus className="w-3 h-3" />
          </button>
        </div>

        {/* Driving Touch/Click Buttons + Nitro Meter */}
        {race.phase !== 'finished' && (
          <div
            className="flex items-end justify-between gap-2"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {/* Left/Right Steer */}
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                aria-label="Steer Left"
                onPointerDown={() => {
                  touchStateRef.current.left = true;
                  pushControls();
                }}
                onPointerUp={() => {
                  touchStateRef.current.left = false;
                  pushControls();
                }}
                onPointerLeave={() => {
                  touchStateRef.current.left = false;
                  pushControls();
                }}
                onPointerCancel={() => {
                  touchStateRef.current.left = false;
                  pushControls();
                }}
                className="w-12 h-11 rounded-xl bg-[#060b16]/90 active:bg-amber-500/80 active:text-slate-950 border border-slate-500/60 flex items-center justify-center text-slate-100 cursor-pointer shadow-lg select-none"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Steer Right"
                onPointerDown={() => {
                  touchStateRef.current.right = true;
                  pushControls();
                }}
                onPointerUp={() => {
                  touchStateRef.current.right = false;
                  pushControls();
                }}
                onPointerLeave={() => {
                  touchStateRef.current.right = false;
                  pushControls();
                }}
                onPointerCancel={() => {
                  touchStateRef.current.right = false;
                  pushControls();
                }}
                className="w-12 h-11 rounded-xl bg-[#060b16]/90 active:bg-amber-500/80 active:text-slate-950 border border-slate-500/60 flex items-center justify-center text-slate-100 cursor-pointer shadow-lg select-none"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>

            {/* Keyboard Hint */}
            <div className="hidden md:flex items-center gap-3 bg-[#060b16]/84 border border-slate-700/65 rounded-lg px-3 py-1 text-[10.5px] text-slate-300">
              <span>WASD / Arrows: Drive</span>
              <span>Space: Boost</span>
              <span>Drag: Look at Continents</span>
              <span>C: Camera</span>
            </div>

            {/* Gas & Nitro Boost */}
            <div className="pointer-events-auto flex items-center gap-2">
              <div className="bg-[#060b16]/90 border border-slate-600/60 rounded-lg px-2 py-1 min-w-[78px]">
                <div className="flex items-center justify-between text-[9.5px] font-mono-tabular text-slate-300">
                  <span>BOOST</span>
                  <span>{race.boostPct}%</span>
                </div>
                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden mt-0.5">
                  <div
                    className={`h-full transition-all ${
                      race.boosting ? 'bg-amber-300' : 'bg-cyan-400'
                    }`}
                    style={{ width: `${race.boostPct}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                aria-label="Throttle"
                onPointerDown={() => {
                  touchStateRef.current.gas = true;
                  pushControls();
                }}
                onPointerUp={() => {
                  touchStateRef.current.gas = false;
                  pushControls();
                }}
                onPointerLeave={() => {
                  touchStateRef.current.gas = false;
                  pushControls();
                }}
                onPointerCancel={() => {
                  touchStateRef.current.gas = false;
                  pushControls();
                }}
                className="w-12 h-11 rounded-xl bg-[#060b16]/90 active:bg-emerald-500 active:text-slate-950 border border-slate-500/60 flex items-center justify-center text-emerald-300 cursor-pointer shadow-lg select-none"
              >
                <ArrowUp className="w-5 h-5" />
              </button>

              <button
                type="button"
                aria-label="Nitro Boost"
                onPointerDown={() => {
                  touchStateRef.current.boost = true;
                  pushControls();
                }}
                onPointerUp={() => {
                  touchStateRef.current.boost = false;
                  pushControls();
                }}
                onPointerLeave={() => {
                  touchStateRef.current.boost = false;
                  pushControls();
                }}
                onPointerCancel={() => {
                  touchStateRef.current.boost = false;
                  pushControls();
                }}
                className={`px-3 h-11 rounded-xl border flex items-center gap-1 font-bold text-xs cursor-pointer shadow-lg select-none ${
                  race.boosting
                    ? 'bg-amber-400 border-amber-200 text-slate-950'
                    : 'bg-[#060b16]/90 border-amber-400/60 text-amber-300 active:bg-amber-400 active:text-slate-950'
                }`}
              >
                <Zap className="w-4 h-4" />
                <span>Boost</span>
              </button>
            </div>
          </div>
        )}
        </>
        )}
      </div>
      )}
    </div>
  );
};
