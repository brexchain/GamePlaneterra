import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Crosshair,
  Eye,
  Flame,
  Globe2,
  Landmark,
  MapPin,
  Maximize2,
  Minimize2,
  Mountain,
  Navigation,
  Pause,
  Plane,
  Play,
  Rocket,
  RotateCcw,
  Smartphone,
  Snowflake,
  Sparkles,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  AIRCRAFT_BY_ID,
  FREE_FLIGHT_AIRCRAFT,
  FREE_FLIGHT_BADGES,
  FREE_FLIGHT_QUESTS,
  QUEST_BY_ID,
  STARTER_HUB_QUESTS,
} from '../data/flightCatalog';
import { useMobileFlightGyro } from '../hooks/useMobileFlightGyro';
import {
  EngineSnapshot,
  FreeFlightAircraftId,
  FreeFlightBadgeDef,
  FreeFlightBadgeId,
  FreeFlightCameraMode,
  FreeFlightProgress,
  FreeFlightQuestCategory,
} from '../types/earth';
import { RotateWideButton } from './RotateWideButton';

interface FreeFlightHudProps {
  snap: EngineSnapshot;
  progress: FreeFlightProgress;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onExitFlight: () => void;
  onTogglePause: () => void;
  onSelectAircraft: (id: FreeFlightAircraftId) => void;
  onSelectCamera: (mode: FreeFlightCameraMode) => void;
  onSelectQuest: (questId: string) => void;
  onLaunchQuest: (questId: string) => void;
  onAdvanceQuest: () => void;
  onClearDiscovery: () => void;
  onToggleMuted: () => void;
  onSetThrottle: (t01: number) => void;
  onSetSpeedScale: (mult: number) => void;
  onSetGeoOptions: (opts: {
    showBorders?: boolean;
    showRivers?: boolean;
    showCityBars?: boolean;
    showGeoLabels?: boolean;
  }) => void;
  onSetInput: (input: {
    steer?: number;
    pitch?: number;
    throttleDelta?: number;
    boost?: boolean;
  }) => void;
  onResetLook?: () => void;
  onResetProgress: () => void;
}

const CATEGORY_LABELS: Array<{ id: 'all' | FreeFlightQuestCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'polar', label: 'Polar' },
  { id: 'peaks', label: 'Peaks' },
  { id: 'australia', label: 'Australia' },
  { id: 'pyramids', label: 'Pyramids' },
  { id: 'archaeology', label: 'LiDAR' },
  { id: 'cities', label: 'Cities' },
];

function renderBadgeIcon(iconKey: FreeFlightBadgeDef['iconKey'], className = 'w-4 h-4') {
  switch (iconKey) {
    case 'snowflake':
      return <Snowflake className={className} />;
    case 'mountain':
      return <Mountain className={className} />;
    case 'sun':
      return <Sun className={className} />;
    case 'landmark':
      return <Landmark className={className} />;
    case 'globe':
      return <Globe2 className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'rocket':
      return <Rocket className={className} />;
    case 'eye':
      return <Eye className={className} />;
    default:
      return <Award className={className} />;
  }
}

export const FreeFlightHud: React.FC<FreeFlightHudProps> = ({
  snap,
  progress,
  isFullscreen = false,
  onToggleFullscreen,
  onExitFlight,
  onTogglePause,
  onSelectAircraft,
  onSelectCamera,
  onSelectQuest,
  onLaunchQuest,
  onAdvanceQuest,
  onClearDiscovery,
  onToggleMuted,
  onSetThrottle,
  onSetSpeedScale,
  onSetGeoOptions,
  onSetInput,
  onResetLook,
  onResetProgress,
}) => {
  const ff = snap.freeFlight;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'quests' | 'badges'>('quests');
  const [catFilter, setCatFilter] = useState<'all' | FreeFlightQuestCategory>('all');

  const gyro = useMobileFlightGyro({
    active: ff.active,
    paused: ff.paused,
    defaultEnabled: true,
    onGyroInput: ({ steer, pitch }) => onSetInput({ steer, pitch }),
  });

  const activeSpec = AIRCRAFT_BY_ID[ff.aircraftId];
  const activeQuest = QUEST_BY_ID[ff.activeQuestId] ?? FREE_FLIGHT_QUESTS[0];

  const discoveryLandmark = ff.lastDiscovery
    ? QUEST_BY_ID[ff.lastDiscovery.landmarkId]
    : null;
  const unlockedBadgesToast = useMemo(() => {
    if (!ff.lastDiscovery?.newlyUnlockedBadges.length) return [];
    const ids = new Set<FreeFlightBadgeId>(ff.lastDiscovery.newlyUnlockedBadges);
    return FREE_FLIGHT_BADGES.filter((b) => ids.has(b.id));
  }, [ff.lastDiscovery]);

  // Brief flash (~1.8s) so badges/discoveries never cover the Plane of Inertia
  useEffect(() => {
    if (!ff.lastDiscovery) return;
    const timer = window.setTimeout(() => {
      onClearDiscovery();
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [ff.lastDiscovery?.nonce, ff.lastDiscovery, onClearDiscovery]);

  const filteredQuests = useMemo(() => {
    if (catFilter === 'all') return FREE_FLIGHT_QUESTS;
    return FREE_FLIGHT_QUESTS.filter((q) => q.category === catFilter);
  }, [catFilter]);

  if (!ff.active) return null;

  const relBearing = ((ff.targetBearingDeg - ff.headingDeg + 540) % 360) - 180;
  const altLabel =
    ff.altM >= 10000
      ? `${(ff.altM / 1000).toFixed(1)} km`
      : `${Math.round(ff.altM)} m`;
  const aglLabel =
    ff.aglM >= 10000
      ? `${(ff.aglM / 1000).toFixed(1)} km`
      : `${Math.round(ff.aglM)} m`;
  const distLabel =
    ff.targetDistanceKm >= 1000
      ? `${Math.round(ff.targetDistanceKm).toLocaleString()} km`
      : `${Math.round(ff.targetDistanceKm)} km`;

  return (
    <div className="fixed inset-0 z-30 pointer-events-none select-none">
      {/* Diegetic Cockpit Reticle (clear sightlines, zero blur) */}
      {!ff.paused && ff.cameraMode === 'cockpit' && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="relative w-56 h-32 border-x border-cyan-300/35 flex flex-col items-center justify-center">
            <div className="w-40 h-px bg-cyan-300/45" />
            <div className="mt-1 px-2 py-0.5 text-[10px] font-mono-tabular text-cyan-200/90 bg-slate-950/60 border border-cyan-400/25 rounded">
              HDG {String(Math.round(ff.headingDeg)).padStart(3, '0')}° · {Math.round(ff.speedKmh)} km/h
            </div>
            <div
              style={{ transform: `rotate(${-ff.bankDeg}deg)` }}
              className="absolute inset-x-6 top-1/2 -translate-y-1/2 h-px bg-amber-300/55 transition-transform duration-75"
            />
          </div>
        </div>
      )}

      {/* Diegetic Belly Cam Nadir Reticle (sightseeing straight down) */}
      {!ff.paused && ff.cameraMode === 'belly' && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="relative w-44 h-44 flex items-center justify-center">
            <div className="w-36 h-36 rounded-full border border-emerald-300/40" />
            <Crosshair className="w-8 h-8 text-emerald-300/75 absolute" />
            <div className="absolute -bottom-7 px-2.5 py-0.5 rounded bg-slate-950/75 border border-emerald-400/35 text-[10px] font-mono-tabular text-emerald-200 whitespace-nowrap">
              BELLY CAM · AGL {aglLabel} · {ff.curLat.toFixed(1)}°, {ff.curLon.toFixed(1)}°
            </div>
          </div>
        </div>
      )}

      {/* Subtle Overhead Top-Down Indicator */}
      {!ff.paused && ff.cameraMode === 'overhead' && (
        <div className="fixed top-[104px] md:top-[58px] left-1/2 -translate-x-1/2 pointer-events-none px-2.5 py-0.5 rounded-lg bg-slate-950/75 border border-emerald-400/45 text-[10px] font-mono-tabular text-emerald-200 whitespace-nowrap">
          OVERHEAD VIEW · HDG {String(Math.round(ff.headingDeg)).padStart(3, '0')}° · ALT {altLabel}
        </div>
      )}

      {/* Paused Free-Map Overview Banner */}
      {ff.paused && (
        <div className="pointer-events-auto fixed top-24 sm:top-16 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2.5 bg-[#071124]/95 border border-amber-400/70 rounded-xl px-3.5 py-2 shadow-2xl">
          <div className="text-[11px] sm:text-xs font-semibold text-amber-200 whitespace-nowrap">
            Paused · Drag to explore &amp; tap any city, river, or peak
          </div>
          <button
            type="button"
            onClick={onTogglePause}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-slate-950" />
            <span>Resume</span>
          </button>
        </div>
      )}

      {/* Top Slim Quest & Telemetry Bar */}
      <div className="pt-safe pl-safe pr-safe absolute top-2 inset-x-2 flex items-start justify-between gap-1.5">
        {/* Quest Target Strip */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 bg-[#070d19]/90 border border-cyan-400/40 rounded-xl px-2 sm:px-2.5 py-1.5 shadow-lg min-w-0 max-w-[46vw] sm:max-w-md">
          <div
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center shrink-0 border border-amber-300/50 bg-amber-500/15 text-amber-300"
            style={{ transform: `rotate(${relBearing}deg)` }}
            title="Direction to active landmark"
          >
            <Navigation className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-amber-300/80" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] sm:text-xs font-bold text-slate-100 truncate">
                {activeQuest.shortName}
              </span>
              <span className="text-[10px] font-mono-tabular text-amber-300 shrink-0">
                {distLabel}
              </span>
            </div>
            <div className="text-[9.5px] sm:text-[10px] font-mono-tabular text-slate-300 truncate">
              {Math.round(ff.speedKmh)} km/h · ALT {altLabel} · {activeSpec.shortLabel}
              <span className="hidden sm:inline text-cyan-200"> · {activeSpec.detailLabel}</span>
            </div>
          </div>
        </div>

        {/* Right Quick Controls (Pause, XP, Gyro, Fullscreen, Sound, X Exit) */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onTogglePause}
            aria-label={ff.paused ? 'Resume flight' : 'Pause flight and explore map'}
            title={ff.paused ? 'Resume Flight (P)' : 'Pause & Explore Map (P)'}
            className={`inline-flex items-center gap-1 min-h-[36px] px-2 sm:px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
              ff.paused
                ? 'bg-emerald-400 hover:bg-emerald-300 border-emerald-200 text-slate-950'
                : 'bg-amber-400/95 hover:bg-amber-300 border-amber-200 text-slate-950'
            }`}
          >
            {ff.paused ? (
              <>
                <Play className="w-3.5 h-3.5 fill-slate-950" />
                <span className="hidden sm:inline">Play</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5 fill-slate-950" />
                <span className="hidden sm:inline">Pause</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setDrawerTab('badges');
              setDrawerOpen(true);
            }}
            className="inline-flex items-center gap-1 min-h-[36px] px-2 rounded-lg bg-[#070d19]/90 hover:bg-slate-800 border border-amber-400/40 text-amber-200 text-[11px] font-mono-tabular cursor-pointer"
            title="Explorer XP and collectible badges"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-300" />
            <span>{ff.xp}</span>
            <span className="hidden md:inline text-slate-400">·</span>
            <span className="hidden md:inline text-cyan-200">
              {ff.unlockedBadgeCount}/{ff.totalBadges}
            </span>
          </button>

          {gyro.supported && (
            <button
              type="button"
              onClick={() => void gyro.toggleGyro()}
              aria-pressed={gyro.enabled}
              aria-label={gyro.enabled ? 'Disable phone tilt gyroscope steering' : 'Enable phone tilt gyroscope steering'}
              title={gyro.enabled ? 'Gyro Steering ON (tap to turn off)' : 'Steer by tilting phone (vertical or horizontal)'}
              className={`inline-flex items-center gap-1 min-h-[36px] px-2 rounded-lg border text-[11px] font-bold cursor-pointer ${
                gyro.enabled
                  ? 'bg-emerald-400 hover:bg-emerald-300 border-emerald-200 text-slate-950'
                  : 'bg-[#070d19]/90 hover:bg-slate-800 border-cyan-400/45 text-cyan-200'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Gyro</span>
            </button>
          )}

          <RotateWideButton compact className="hidden sm:inline-flex" />

          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-pressed={isFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen View'}
              className={`inline-flex items-center justify-center gap-1 min-w-[36px] min-h-[36px] px-2 rounded-lg border text-[11px] font-bold cursor-pointer ${
                isFullscreen
                  ? 'bg-amber-500 hover:bg-amber-400 border-amber-200 text-slate-950'
                  : 'bg-[#070d19]/90 hover:bg-slate-800 border-slate-500/60 text-slate-100'
              }`}
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="hidden lg:inline">{isFullscreen ? 'Exit FS' : 'Full'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMuted}
            aria-label={ff.muted ? 'Unmute flight audio' : 'Mute flight audio'}
            title={ff.muted ? 'Unmute sound' : 'Mute sound'}
            className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] rounded-lg bg-[#070d19]/90 hover:bg-slate-800 border border-slate-600/60 text-slate-200 cursor-pointer"
          >
            {ff.muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-cyan-300" />}
          </button>

          <button
            type="button"
            onClick={() => {
              gyro.disable();
              onExitFlight();
            }}
            aria-label="Exit GTAiroplane 6 flight mode"
            title="Exit Flight Mode (Esc)"
            className="inline-flex items-center justify-center gap-1 min-w-[36px] min-h-[36px] px-2 sm:px-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 border border-rose-300 text-white text-[11px] font-bold shadow-md cursor-pointer"
          >
            <X className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Exit</span>
          </button>
        </div>
      </div>

      {/* Live Mobile Gyro Status & Recenter Bar (works in Vertical & Horizontal orientation) */}
      {(gyro.enabled || gyro.statusNote) && (
        <div className="pointer-events-auto fixed top-[134px] md:top-[58px] right-2 z-30 flex flex-col items-end gap-1">
          {gyro.enabled && (
            <div className="flex items-center gap-1.5 bg-[#071124]/92 border border-emerald-400/55 rounded-xl px-2.5 py-1 shadow-lg">
              <div
                className="relative w-6 h-6 rounded-full border border-emerald-400/60 bg-slate-950/90 flex items-center justify-center overflow-hidden shrink-0"
                title="Live tilt bank & climb indicator"
              >
                <div className="w-4 h-px bg-slate-600/70" />
                <div
                  className="w-2 h-2 rounded-full bg-emerald-300 shadow-[0_0_6px_#34d399]"
                  style={{
                    transform: `translate(${(gyro.steer * 8).toFixed(1)}px, ${(-gyro.pitch * 8).toFixed(1)}px)`,
                  }}
                />
              </div>
              <div className="text-[10px] leading-tight">
                <div className="font-bold text-emerald-300 flex items-center gap-1">
                  <span>GYRO</span>
                  <span className="px-1 py-px rounded bg-emerald-500/20 border border-emerald-400/40 text-[8.5px] uppercase font-mono-tabular">
                    {gyro.orientationMode === 'landscape' ? 'Horiz' : 'Vert'}
                  </span>
                </div>
                <div className="font-mono-tabular text-slate-300 text-[9px]">
                  Tilt {Math.round(gyro.bankDeg)}° · Pit {Math.round(gyro.pitchDeg)}°
                </div>
              </div>
              <button
                type="button"
                onClick={gyro.recenter}
                title="Set current phone tilt as level flight"
                aria-label="Recenter gyroscope level"
                className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-cyan-400/50 text-[9.5px] font-bold text-cyan-200 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Zero</span>
              </button>
              <button
                type="button"
                onClick={gyro.disable}
                title="Close gyroscope indicator"
                aria-label="Close gyroscope indicator"
                className="p-1 rounded-lg bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
          {gyro.statusNote && (
            <div className="bg-amber-950/95 border border-amber-400/60 text-amber-100 rounded-lg px-2.5 py-1 text-[10px] font-medium shadow-lg max-w-[230px]">
              {gyro.statusNote}
            </div>
          )}
        </div>
      )}

      {/* Left Thumb Arcade Controls (Boost / Climb / Descend / Throttle) */}
      <div className="pl-safe pb-safe absolute left-2 bottom-2 sm:bottom-3 flex flex-col gap-1 sm:gap-1.5 pointer-events-auto">
        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onPointerDown={() => onSetInput({ pitch: 1 })}
            onPointerUp={() => onSetInput({ pitch: 0 })}
            onPointerLeave={() => onSetInput({ pitch: 0 })}
            onPointerCancel={() => onSetInput({ pitch: 0 })}
            aria-label="Climb altitude"
            className="min-w-[38px] sm:min-w-[44px] min-h-[38px] sm:min-h-[44px] rounded-xl bg-[#070d19]/90 active:bg-cyan-500/35 border border-cyan-400/45 text-cyan-200 flex flex-col items-center justify-center cursor-pointer"
          >
            <ChevronUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="text-[8.5px] sm:text-[9px] font-bold leading-none">UP</span>
          </button>
          <button
            type="button"
            onPointerDown={() => onSetInput({ pitch: -1 })}
            onPointerUp={() => onSetInput({ pitch: 0 })}
            onPointerLeave={() => onSetInput({ pitch: 0 })}
            onPointerCancel={() => onSetInput({ pitch: 0 })}
            aria-label="Descend altitude"
            className="min-w-[38px] sm:min-w-[44px] min-h-[38px] sm:min-h-[44px] rounded-xl bg-[#070d19]/90 active:bg-cyan-500/35 border border-cyan-400/45 text-cyan-200 flex flex-col items-center justify-center cursor-pointer"
          >
            <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="text-[8.5px] sm:text-[9px] font-bold leading-none">DN</span>
          </button>
          <button
            type="button"
            onPointerDown={() => onSetInput({ boost: true })}
            onPointerUp={() => onSetInput({ boost: false })}
            onPointerLeave={() => onSetInput({ boost: false })}
            onPointerCancel={() => onSetInput({ boost: false })}
            aria-label="Boost speed"
            className={`min-w-[44px] sm:min-w-[52px] min-h-[38px] sm:min-h-[44px] px-1.5 sm:px-2 rounded-xl border font-bold text-[9px] sm:text-[10px] flex flex-col items-center justify-center cursor-pointer ${
              ff.boosting
                ? 'bg-amber-400 text-slate-950 border-amber-200'
                : 'bg-[#070d19]/90 text-amber-300 border-amber-400/55 active:bg-amber-400 active:text-slate-950'
            }`}
          >
            <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="leading-none">BOOST</span>
          </button>
        </div>

        {/* Compact Throttle Slider + 1x/2x/4x Speed Scale */}
        <div className="bg-[#070d19]/90 border border-slate-600/55 rounded-xl px-2 py-1 sm:px-2.5 sm:py-1.5 flex flex-col gap-1 w-[128px] sm:w-[166px]">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="text-[8.5px] sm:text-[9px] font-bold text-slate-300 uppercase">Thr</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(ff.throttle * 100)}
              onChange={(e) => onSetThrottle(Number(e.target.value) / 100)}
              aria-label="Aircraft throttle"
              className="w-full accent-cyan-400 h-1.5 cursor-pointer"
            />
            <span className="text-[9.5px] sm:text-[10px] font-mono-tabular text-cyan-200 w-7 text-right">
              {Math.round(ff.throttle * 100)}%
            </span>
          </div>
          <div className="flex items-center justify-between gap-1">
            {[1, 2, 4].map((mult) => (
              <button
                key={mult}
                type="button"
                onClick={() => onSetSpeedScale(mult)}
                className={`flex-1 py-0.5 rounded text-[9px] sm:text-[9.5px] font-bold cursor-pointer border ${
                  Math.abs(ff.speedScale - mult) < 0.1
                    ? 'bg-amber-400 text-slate-950 border-amber-200'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                }`}
              >
                {mult}×
              </button>
            ))}
          </div>
        </div>

        {/* Educational Map Detail Toggles (Borders / Rivers / City Pop Bars / Labels) */}
        <div className="flex items-center gap-1 flex-wrap max-w-[132px] sm:max-w-[178px]">
          {[
            { key: 'showBorders' as const, label: 'Borders', active: ff.showBorders, cls: 'bg-amber-400 text-slate-950 border-amber-200' },
            { key: 'showRivers' as const, label: 'Rivers', active: ff.showRivers, cls: 'bg-cyan-400 text-slate-950 border-cyan-200' },
            { key: 'showCityBars' as const, label: 'Pop Bars', active: ff.showCityBars, cls: 'bg-pink-400 text-slate-950 border-pink-200' },
            { key: 'showGeoLabels' as const, label: 'Names', active: ff.showGeoLabels, cls: 'bg-emerald-400 text-slate-950 border-emerald-200' },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onSetGeoOptions({ [item.key]: !item.active })}
              className={`px-2 py-0.5 rounded-md text-[9.5px] font-bold border cursor-pointer ${
                item.active
                  ? item.cls
                  : 'bg-[#070d19]/90 text-slate-400 border-slate-700/80'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Subtle desktop keyboard & camera legend */}
        <div className="hidden lg:block text-[9.5px] font-mono-tabular text-slate-300/80 px-1">
          Drag Look · Wheel Zoom · A/D Turn · W/S Thr · Q/E Alt · C Cam · 1–5 Plane
        </div>
      </div>

      {/* Bottom-Center Hot-Swap Fleet + Clearly Labeled Camera View Dock */}
      <div className="flight-dock-bar absolute bottom-2 left-1/2 -translate-x-1/2 hidden md:flex flex-col items-center gap-1.5 pointer-events-auto">
        <div className="flex items-center gap-1 bg-[#070d19]/92 border border-slate-600/60 rounded-xl p-1 shadow-xl">
          {FREE_FLIGHT_AIRCRAFT.map((ac, idx) => {
            const active = ac.id === ff.aircraftId;
            return (
              <button
                key={ac.id}
                type="button"
                onClick={() => onSelectAircraft(ac.id)}
                title={`${ac.name} (${idx + 1}) — ${ac.tagline}`}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                  active
                    ? 'bg-cyan-500 text-slate-950 border border-cyan-200'
                    : 'bg-slate-900/70 hover:bg-slate-800 text-slate-200 border border-transparent'
                }`}
              >
                <Plane className="w-3 h-3 shrink-0" />
                <span>{ac.shortLabel}</span>
              </button>
            );
          })}
          <div className="w-px h-5 bg-slate-700 mx-0.5" />
          <span className="px-1 text-[9.5px] font-bold uppercase tracking-wider text-emerald-300/90">
            View
          </span>
          {(['chase', 'cockpit', 'belly', 'overhead'] as FreeFlightCameraMode[]).map((mode) => {
            const active = ff.cameraMode === mode;
            const label =
              mode === 'chase'
                ? 'Chase'
                : mode === 'cockpit'
                  ? 'Cockpit'
                  : mode === 'belly'
                    ? 'Belly'
                    : 'Overhead';
            return (
              <button
                key={mode}
                type="button"
                onClick={() => onSelectCamera(mode)}
                aria-pressed={active}
                title={`Switch to ${label} camera view (C)`}
                className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer flex items-center gap-1 ${
                  active
                    ? 'bg-emerald-500 text-slate-950 border border-emerald-200'
                    : 'bg-slate-900/70 hover:bg-slate-800 text-slate-300 border border-transparent'
                }`}
              >
                {mode === 'belly' ? (
                  <Eye className="w-3 h-3" />
                ) : mode === 'overhead' ? (
                  <Globe2 className="w-3 h-3" />
                ) : (
                  <Camera className="w-3 h-3" />
                )}
                <span>{label}</span>
              </button>
            );
          })}
          {onResetLook && (
            <button
              type="button"
              onClick={onResetLook}
              title="Reset camera look & zoom"
              aria-label="Reset camera look and zoom"
              className="p-1.5 rounded-lg bg-slate-900/75 hover:bg-slate-800 border border-slate-600/60 text-cyan-300 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          )}
          <div className="w-px h-5 bg-slate-700 mx-0.5" />
          <button
            type="button"
            onClick={() => {
              setDrawerTab('quests');
              setDrawerOpen(true);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-200 text-[11px] font-bold cursor-pointer flex items-center gap-1"
          >
            <Compass className="w-3 h-3" />
            <span>Quests</span>
          </button>
        </div>
      </div>

      {/* Mobile Always-Visible Camera View Bar + Compact Fleet/Quests Strip */}
      <div className="md:hidden absolute top-[58px] left-2 right-2 flex flex-col gap-1 pointer-events-auto">
        <div className="flex items-center gap-1 bg-[#070d19]/92 border border-emerald-500/45 rounded-xl p-1 shadow-lg">
          <span className="px-1 text-[9px] font-bold uppercase tracking-wider text-emerald-300 shrink-0">
            View
          </span>
          {(['chase', 'cockpit', 'belly', 'overhead'] as FreeFlightCameraMode[]).map((mode) => {
            const active = ff.cameraMode === mode;
            const label =
              mode === 'chase'
                ? 'Chase'
                : mode === 'cockpit'
                  ? 'Cockpit'
                  : mode === 'belly'
                    ? 'Belly'
                    : 'Overhead';
            return (
              <button
                key={mode}
                type="button"
                onClick={() => onSelectCamera(mode)}
                aria-pressed={active}
                className={`flex-1 px-1.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                    : 'bg-slate-900/75 text-emerald-100 border-emerald-500/30'
                }`}
              >
                {label}
              </button>
            );
          })}
          {onResetLook && (
            <button
              type="button"
              onClick={onResetLook}
              title="Reset camera look & zoom"
              aria-label="Reset camera look and zoom"
              className="shrink-0 p-1 rounded-lg bg-slate-900/80 border border-slate-600/60 text-cyan-300 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
          {FREE_FLIGHT_AIRCRAFT.map((ac) => {
            const active = ac.id === ff.aircraftId;
            return (
              <button
                key={ac.id}
                type="button"
                onClick={() => onSelectAircraft(ac.id)}
                className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                  active
                    ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                    : 'bg-[#070d19]/90 text-slate-200 border-slate-600/60'
                }`}
              >
                {ac.shortLabel}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setDrawerTab('quests');
              setDrawerOpen(true);
            }}
            className="shrink-0 px-2.5 py-1 rounded-lg bg-amber-500/25 border border-amber-400/55 text-amber-200 text-[10px] font-bold cursor-pointer"
          >
            Quests
          </button>
        </div>
      </div>

      {/* Brief Discovery / Badge Flash Toast (top-right, auto-dismisses after 1.8s) */}
      {ff.lastDiscovery && (discoveryLandmark || unlockedBadgesToast.length > 0) && (
        <aside
          role="status"
          aria-live="polite"
          className="pointer-events-auto fixed top-24 sm:top-16 right-3 z-40 w-[236px] sm:w-[264px] bg-[#091122]/92 border border-amber-400/65 rounded-xl shadow-xl px-3 py-2 text-slate-100"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                <Sparkles className="w-3 h-3 shrink-0" />
                <span>
                  {ff.lastDiscovery.isNew
                    ? `Discovery · +${ff.lastDiscovery.xpGained} XP`
                    : 'Badge Unlocked!'}
                </span>
              </div>
              {discoveryLandmark && ff.lastDiscovery.isNew && (
                <h3 className="text-xs font-bold text-white mt-0.5 leading-tight truncate">
                  {discoveryLandmark.name}
                </h3>
              )}
            </div>
            <button
              type="button"
              onClick={onClearDiscovery}
              aria-label="Close discovery card"
              className="p-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer shrink-0"
            >
              <X className="w-3 h-3" />
            </button>
          </div>

          {unlockedBadgesToast.length > 0 && (
            <div className="mt-1.5 space-y-1">
              {unlockedBadgesToast.map((badge) => (
                <div
                  key={badge.id}
                  className="flex items-center gap-1.5 bg-slate-900/90 border border-amber-400/40 rounded-lg px-2 py-1"
                >
                  <span style={{ color: badge.accentHex }} className="shrink-0">
                    {renderBadgeIcon(badge.iconKey, 'w-3.5 h-3.5')}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[10.5px] font-bold text-amber-200 truncate">{badge.name}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {ff.lastDiscovery.isNew && (
            <div className="mt-2 flex items-center gap-1.5">
              <button
                type="button"
                onClick={onAdvanceQuest}
                className="flex-1 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10.5px] font-bold cursor-pointer"
              >
                Next Quest →
              </button>
              <button
                type="button"
                onClick={onClearDiscovery}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10.5px] font-semibold cursor-pointer"
              >
                OK
              </button>
            </div>
          )}
        </aside>
      )}

      {/* Quests & Badges Drawer */}
      {drawerOpen && (
        <div
          className="pointer-events-auto fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-2 sm:p-4"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[82vh] bg-[#0a1224] border border-cyan-400/45 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-slate-700/70 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Plane className="w-4 h-4 text-cyan-300" />
                <h2 className="text-sm font-bold text-white">GTAiroplane 6 · Explorer Log</h2>
                <span className="text-[11px] font-mono-tabular text-amber-300">
                  {ff.xp} XP · {ff.discoveredCount}/{ff.totalQuests} Sites
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tabs */}
            <div className="px-4 pt-2.5 flex items-center gap-2 border-b border-slate-800 pb-2.5">
              <button
                type="button"
                onClick={() => setDrawerTab('quests')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  drawerTab === 'quests'
                    ? 'bg-cyan-500 text-slate-950'
                    : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                Geography Quests ({ff.discoveredCount}/{ff.totalQuests})
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('badges')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  drawerTab === 'badges'
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                Badges ({ff.unlockedBadgeCount}/{ff.totalBadges})
              </button>
            </div>

            {/* Body */}
            <div className="p-4 overflow-y-auto drawer-scroll flex-1 space-y-3">
              {drawerTab === 'quests' ? (
                <>
                  {/* Quick Starter Launch Hubs */}
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                      Quick Jump Starting Hubs
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {STARTER_HUB_QUESTS.map((hub) => (
                        <button
                          key={hub.id}
                          type="button"
                          onClick={() => {
                            onLaunchQuest(hub.id);
                            setDrawerOpen(false);
                          }}
                          className="px-2.5 py-2 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/30 border border-cyan-400/40 text-left cursor-pointer"
                        >
                          <div className="text-[11px] font-bold text-cyan-200 truncate">
                            {hub.shortName}
                          </div>
                          <div className="text-[9.5px] text-slate-300 truncate">
                            {hub.continent}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Category Filters */}
                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1">
                    {CATEGORY_LABELS.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCatFilter(cat.id)}
                        className={`shrink-0 px-2.5 py-1 rounded-md text-[10.5px] font-semibold cursor-pointer ${
                          catFilter === cat.id
                            ? 'bg-slate-200 text-slate-950'
                            : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  {/* Landmark Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {filteredQuests.map((q) => {
                      const found = progress.discoveredIds.includes(q.id);
                      const isTarget = q.id === ff.activeQuestId;
                      return (
                        <div
                          key={q.id}
                          className={`rounded-xl border p-2.5 flex flex-col gap-1.5 ${
                            isTarget
                              ? 'bg-amber-500/10 border-amber-400/60'
                              : 'bg-slate-900/75 border-slate-700/60'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1">
                                {found ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                ) : (
                                  <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                                )}
                                <span className="text-xs font-bold text-white truncate">
                                  {q.shortName}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-300 truncate">
                                {q.region} · {q.elevationLabel}
                              </div>
                            </div>
                            <span className="text-[10px] font-mono-tabular text-amber-300 shrink-0">
                              +{q.xpReward} XP
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onSelectQuest(q.id);
                                setDrawerOpen(false);
                              }}
                              className="flex-1 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-[10.5px] font-semibold text-cyan-200 cursor-pointer"
                            >
                              {isTarget ? 'Tracking' : 'Set Waypoint'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onLaunchQuest(q.id);
                                setDrawerOpen(false);
                              }}
                              className="px-2.5 py-1 rounded-md bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/45 text-[10.5px] font-bold text-cyan-200 cursor-pointer"
                            >
                              Fly Here
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {FREE_FLIGHT_BADGES.map((badge) => {
                      const earned = progress.unlockedBadgeIds.includes(badge.id);
                      return (
                        <div
                          key={badge.id}
                          className={`rounded-xl border p-3 flex items-start gap-2.5 ${
                            earned
                              ? 'bg-slate-900/95 border-amber-400/55'
                              : 'bg-slate-950/60 border-slate-800 opacity-65'
                          }`}
                        >
                          <div
                            className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-slate-800 border border-slate-700"
                            style={{ color: earned ? badge.accentHex : '#64748b' }}
                          >
                            {renderBadgeIcon(badge.iconKey, 'w-5 h-5')}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white flex items-center gap-1.5">
                              <span>{badge.name}</span>
                              {earned && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              )}
                            </div>
                            <p className="text-[10.5px] text-slate-300 mt-0.5 leading-snug">
                              {badge.description}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      Top speed: {Math.round(progress.maxSpeedKmh)} km/h · Max alt:{' '}
                      {progress.maxAltKm.toFixed(1)} km
                    </span>
                    <button
                      type="button"
                      onClick={onResetProgress}
                      className="text-rose-300 hover:text-rose-200 underline cursor-pointer"
                    >
                      Reset progress
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
