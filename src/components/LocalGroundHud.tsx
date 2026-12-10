import React, { useMemo, useState } from 'react';
import {
  BookmarkCheck,
  CheckCircle2,
  Compass,
  DownloadCloud,
  Eye,
  Grid3x3,
  Layers,
  LocateFixed,
  MapPin,
  Maximize2,
  Minus,
  Mountain,
  Plus,
  Trash2,
  Waves,
  WifiOff,
  X,
} from 'lucide-react';
import { LocalGroundSnapshot, LocalLandmarkKind } from '../types/earth';

const LOCAL_MIN_M = 15;
const LOCAL_MAX_M = 22000;
const LOCAL_LOG_SPAN = Math.log(LOCAL_MAX_M / LOCAL_MIN_M);

function formatLocalAlt(m: number): string {
  if (m >= 1000) return `${(m / 1000).toFixed(m >= 10000 ? 0 : 1)} km`;
  return `${Math.round(m)} m`;
}

interface LocalGroundHudProps {
  local: LocalGroundSnapshot;
  onExit: () => void;
  onUseMyGps: () => void;
  gpsBusy: boolean;
  gpsError: string | null;
  onSaveOffline: () => void;
  onLoadSavedArea: (lat: number, lon: number, label: string) => void;
  onDeleteSavedArea: (key: string) => void;
  onFocusFeature: (lat: number, lon: number) => void;
  onUpdateOptions: (opts: {
    reliefScale?: number;
    wireframe?: boolean;
    showRivers?: boolean;
    showLabels?: boolean;
    filter?: LocalGroundSnapshot['filter'];
    eyeAglM?: number;
    posX?: number;
    posZ?: number;
    yawRad?: number;
    pitchRad?: number;
  }) => void;
  cityLabels?: boolean;
  peakLabels?: boolean;
  onToggleCityLabels?: () => void;
  onTogglePeakLabels?: () => void;
}

const KIND_META: Record<LocalLandmarkKind, { badge: string; colorClass: string }> = {
  peak: { badge: '▲ Peak', colorClass: 'text-amber-300 border-amber-400/50 bg-amber-500/15' },
  hill: { badge: '⌒ Hill', colorClass: 'text-emerald-300 border-emerald-400/50 bg-emerald-500/15' },
  river: { badge: '〰 River', colorClass: 'text-sky-300 border-sky-400/50 bg-sky-500/15' },
  lake: { badge: '◈ Lake', colorClass: 'text-cyan-300 border-cyan-400/50 bg-cyan-500/15' },
  town: { badge: '● Town', colorClass: 'text-slate-200 border-slate-400/50 bg-slate-500/15' },
  landmark: { badge: '★ Site', colorClass: 'text-pink-300 border-pink-400/50 bg-pink-500/15' },
};

export const LocalGroundHud: React.FC<LocalGroundHudProps> = ({
  local,
  onExit,
  onUseMyGps,
  gpsBusy,
  gpsError,
  onSaveOffline,
  onLoadSavedArea,
  onDeleteSavedArea,
  onFocusFeature,
  onUpdateOptions,
  cityLabels = true,
  peakLabels = true,
  onToggleCityLabels,
  onTogglePeakLabels,
}) => {
  const [showSavedTab, setShowSavedTab] = useState(false);
  const [minimized, setMinimized] = useState(false);

  const filteredFeatures = useMemo(() => {
    return local.features.filter((f) => {
      if (local.filter === 'all') return true;
      if (local.filter === 'peaks') return f.kind === 'peak' || f.kind === 'hill';
      if (local.filter === 'water') return f.kind === 'river' || f.kind === 'lake';
      return f.kind === 'town' || f.kind === 'landmark';
    });
  }, [local.features, local.filter]);

  if (!local.active) return null;

  const sourceLabel =
    local.dataSource === 'hd-live'
      ? `~${local.resolutionM}m HD Live`
      : local.dataSource === 'hd-offline'
        ? `~${local.resolutionM}m Offline Pack`
        : local.status === 'loading'
          ? 'Preview · Loading HD…'
          : 'Global Offline Relief';

  const clampedEyeM = Math.max(LOCAL_MIN_M, Math.min(LOCAL_MAX_M, local.eyeAglM || 360));
  const zoomSliderVal = Math.round((Math.log(clampedEyeM / LOCAL_MIN_M) / LOCAL_LOG_SPAN) * 1000);

  const handleLogZoomSlider = (val: number) => {
    const t = Math.max(0, Math.min(1, val / 1000));
    onUpdateOptions({ eyeAglM: LOCAL_MIN_M * Math.exp(t * LOCAL_LOG_SPAN) });
  };

  const VIEW_PRESETS = [
    { id: '28m', label: '28m', m: 28, pitchRad: -0.16, posX: 0, posZ: 18 },
    { id: '350m', label: '350m', m: 350, pitchRad: -0.30, posX: 0, posZ: 24 },
    { id: '2.5km', label: '2.5km', m: 2500, pitchRad: -0.52, posX: 0, posZ: 46 },
    { id: '8km', label: '8km', m: 8000, pitchRad: -0.82, posX: 0, posZ: 64 },
    { id: 'top', label: '16km Top', m: 16000, pitchRad: -1.42, posX: 0, posZ: 0 },
  ] as const;

  return (
    <section
      aria-label="Ground Detail HD Controls"
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed bottom-[82px] right-2 left-2 md:left-auto md:bottom-[82px] md:right-3 z-20 md:w-[356px] max-h-[58vh] md:max-h-[70vh] flex flex-col bg-[#0a1120]/90 backdrop-blur-md border border-emerald-400/35 rounded-xl shadow-2xl text-xs text-slate-200 pointer-events-auto"
    >
      {/* Header with Minimize & Red X strictly in the upper-right corner */}
      <div className="relative px-3 pt-2.5 pb-2 border-b border-slate-400/15 pr-16 shrink-0">
        <div className="absolute top-2 right-2 flex items-center gap-1">
          <button
            type="button"
            title={minimized ? 'Expand Ground Detail HD' : 'Minimize Ground Detail HD'}
            aria-label={minimized ? 'Expand Ground Detail HD' : 'Minimize Ground Detail HD'}
            onClick={() => setMinimized((prev) => !prev)}
            className="p-1 rounded-md bg-slate-800/85 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer transition-colors"
          >
            {minimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            title="Exit Ground Detail HD back to Disk/Orbit"
            aria-label="Close Ground Detail HD"
            onClick={onExit}
            className="p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 min-w-0">
          <Mountain className="w-4 h-4 text-emerald-300 shrink-0" />
          <span className="text-sm font-bold text-slate-100 truncate">
            {local.areaLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10.5px]">
          <span
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border font-mono-tabular ${
              local.dataSource === 'hd-offline'
                ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                : local.dataSource === 'global-fallback'
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                  : 'bg-sky-500/20 border-sky-400/60 text-sky-200'
            }`}
          >
            {local.dataSource === 'hd-offline' && <WifiOff className="w-2.5 h-2.5" />}
            {sourceLabel}
          </span>
          <span className="font-mono-tabular text-slate-300">
            {local.minAltM}–{local.maxAltM} m elev
          </span>
          <span className="font-mono-tabular text-sky-300">
            · {local.waterwaysCount} rivers/streams
          </span>
        </div>
      </div>

      {!minimized && (
        <>
      {/* Primary Mobile Actions: My GPS + Save Offline + Quick Zoom Framing */}
      <div className="px-3 py-2 border-b border-slate-400/15 space-y-2 shrink-0">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onUseMyGps}
            disabled={gpsBusy}
            className="inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-sky-600/85 hover:bg-sky-500 border border-sky-400 text-white font-semibold text-[11px] cursor-pointer disabled:opacity-60"
          >
            <LocateFixed className={`w-3.5 h-3.5 ${gpsBusy ? 'animate-spin' : ''}`} />
            <span>{gpsBusy ? 'Locating…' : 'My GPS Area'}</span>
          </button>

          <button
            type="button"
            onClick={onSaveOffline}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg border font-semibold text-[11px] cursor-pointer transition-colors ${
              local.pinnedOffline
                ? 'bg-emerald-600/35 border-emerald-400 text-emerald-200'
                : 'bg-slate-800/90 hover:bg-slate-700 border-emerald-400/50 text-emerald-200'
            }`}
          >
            {local.pinnedOffline ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                <span>Saved Offline</span>
              </>
            ) : (
              <>
                <DownloadCloud className="w-3.5 h-3.5 text-emerald-300" />
                <span>Save Area Offline</span>
              </>
            )}
          </button>
        </div>

        {gpsError && (
          <div className="text-[10.5px] text-amber-300 bg-amber-950/50 border border-amber-500/40 rounded px-2 py-1">
            {gpsError}
          </div>
        )}

        {/* Quick Camera Framing Presets: Ground 28m -> Full 18x18 km Top Overview */}
        <div className="grid grid-cols-5 gap-1">
          {VIEW_PRESETS.map((vp) => {
            const isClose = Math.abs(Math.log(clampedEyeM / vp.m)) < 0.28;
            return (
              <button
                key={vp.id}
                type="button"
                title={`Jump to ${vp.label} framing`}
                onClick={() =>
                  onUpdateOptions({
                    eyeAglM: vp.m,
                    pitchRad: vp.pitchRad,
                    posX: vp.posX,
                    posZ: vp.posZ,
                    yawRad: 0,
                  })
                }
                className={`py-1 px-1 rounded text-[10px] font-semibold border cursor-pointer transition-colors ${
                  isClose
                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                    : 'bg-slate-900/80 text-slate-200 border-slate-700/70 hover:border-sky-400/60'
                }`}
              >
                {vp.label}
              </button>
            );
          })}
        </div>

        {/* Sliders: Logarithmic Altitude/Zoom (15m–22km) & Relief Scale */}
        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <div>
            <div className="flex justify-between text-[10px] text-slate-300 mb-0.5">
              <span>Zoom / Height</span>
              <span className="font-mono-tabular text-amber-300 font-semibold">
                {formatLocalAlt(clampedEyeM)}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Lower altitude (zoom closer)"
                title="Lower altitude toward 15m"
                onClick={() => onUpdateOptions({ eyeAglM: Math.max(LOCAL_MIN_M, clampedEyeM * 0.68) })}
                className="p-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <input
                type="range"
                aria-label="Local ground zoom height 15m to 22km"
                min={0}
                max={1000}
                step={5}
                value={zoomSliderVal}
                onChange={(e) => handleLogZoomSlider(Number(e.target.value))}
                className="w-full h-1.5 accent-amber-400 cursor-pointer"
              />
              <button
                type="button"
                aria-label="Raise altitude (zoom out aerial)"
                title="Zoom out aerial toward 22km"
                onClick={() => onUpdateOptions({ eyeAglM: Math.min(LOCAL_MAX_M, clampedEyeM * 1.48) })}
                className="p-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[10px] text-slate-300 mb-0.5">
              <span>Mountain Relief</span>
              <span className="font-mono-tabular text-emerald-300 font-semibold">
                {local.reliefScale.toFixed(1)}×
              </span>
            </div>
            <input
              type="range"
              aria-label="Local ground relief exaggeration"
              min={0.8}
              max={3.2}
              step={0.1}
              value={local.reliefScale}
              onChange={(e) => onUpdateOptions({ reliefScale: Number(e.target.value) })}
              className="w-full h-1.5 accent-emerald-400 cursor-pointer mt-1"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1">
          <button
            type="button"
            onClick={() => onUpdateOptions({ showRivers: !local.showRivers })}
            className={`inline-flex items-center justify-center gap-1 py-1 rounded text-[10.5px] border cursor-pointer ${
              local.showRivers
                ? 'bg-sky-600/80 border-sky-400 text-white font-semibold'
                : 'bg-slate-900/75 border-slate-700/60 text-slate-300'
            }`}
          >
            <Waves className="w-3 h-3" />
            Rivers
          </button>
          <button
            type="button"
            onClick={() => onUpdateOptions({ showLabels: !local.showLabels })}
            className={`inline-flex items-center justify-center gap-1 py-1 rounded text-[10.5px] border cursor-pointer ${
              local.showLabels
                ? 'bg-amber-600/80 border-amber-400 text-white font-semibold'
                : 'bg-slate-900/75 border-slate-700/60 text-slate-300'
            }`}
          >
            <Eye className="w-3 h-3" />
            Labels
          </button>
          <button
            type="button"
            onClick={() => onUpdateOptions({ wireframe: !local.wireframe })}
            className={`inline-flex items-center justify-center gap-1 py-1 rounded text-[10.5px] border cursor-pointer ${
              local.wireframe
                ? 'bg-emerald-600/80 border-emerald-400 text-white font-semibold'
                : 'bg-slate-900/75 border-slate-700/60 text-slate-300'
            }`}
          >
            <Grid3x3 className="w-3 h-3" />
            Grid
          </button>
        </div>

        {(onToggleCityLabels || onTogglePeakLabels) && (
          <div className="grid grid-cols-2 gap-1">
            {onToggleCityLabels && (
              <button
                type="button"
                aria-pressed={cityLabels}
                onClick={onToggleCityLabels}
                className={`inline-flex items-center justify-center gap-1 py-1 rounded text-[10.5px] border cursor-pointer ${
                  cityLabels
                    ? 'bg-slate-700/90 border-slate-400/70 text-slate-100 font-semibold'
                    : 'bg-slate-900/75 border-slate-700/60 text-slate-400'
                }`}
              >
                <MapPin className="w-3 h-3" />
                {cityLabels ? 'City Names On' : 'City Names Off'}
              </button>
            )}
            {onTogglePeakLabels && (
              <button
                type="button"
                aria-pressed={peakLabels}
                onClick={onTogglePeakLabels}
                className={`inline-flex items-center justify-center gap-1 py-1 rounded text-[10.5px] border cursor-pointer ${
                  peakLabels
                    ? 'bg-amber-600/35 border-amber-400/70 text-amber-100 font-semibold'
                    : 'bg-slate-900/75 border-slate-700/60 text-slate-400'
                }`}
              >
                <Mountain className="w-3 h-3" />
                {peakLabels ? 'Peak Names On' : 'Peak Names Off'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Sub-Tabs: Recognized Local Features vs Saved Offline Areas */}
      <div className="flex items-center gap-1 px-3 py-1.5 border-b border-slate-400/15 bg-slate-900/50 shrink-0">
        <button
          type="button"
          onClick={() => setShowSavedTab(false)}
          className={`flex-1 inline-flex items-center justify-center gap-1 py-1 rounded text-[10.5px] font-semibold cursor-pointer ${
            !showSavedTab
              ? 'bg-sky-600/85 text-white'
              : 'text-slate-300 hover:bg-slate-800/70'
          }`}
        >
          <Compass className="w-3 h-3" />
          Nearby ({local.features.length})
        </button>
        <button
          type="button"
          onClick={() => setShowSavedTab(true)}
          className={`flex-1 inline-flex items-center justify-center gap-1 py-1 rounded text-[10.5px] font-semibold cursor-pointer ${
            showSavedTab
              ? 'bg-emerald-600/85 text-white'
              : 'text-slate-300 hover:bg-slate-800/70'
          }`}
        >
          <BookmarkCheck className="w-3 h-3" />
          Offline Packs ({local.savedAreas.length})
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="overflow-y-auto drawer-scroll p-2.5 space-y-2 flex-1 min-h-0">
        {!showSavedTab ? (
          <>
            {/* Landmark Category Filter */}
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  ['all', 'All'],
                  ['peaks', 'Peaks'],
                  ['water', 'Rivers'],
                  ['landmarks', 'Places'],
                ] as const
              ).map(([fid, lbl]) => (
                <button
                  key={fid}
                  type="button"
                  onClick={() => onUpdateOptions({ filter: fid })}
                  className={`py-1 rounded text-[10px] font-semibold border cursor-pointer ${
                    local.filter === fid
                      ? 'bg-amber-500 text-slate-950 border-amber-300'
                      : 'bg-slate-900/75 text-slate-300 border-slate-700/60 hover:border-slate-500'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            {local.status === 'loading' ? (
              <div className="py-5 text-center text-sky-200/90 text-[11px]">
                Streaming 18 × 18 km ~20 m HD elevation &amp; OSM rivers… preview active above.
              </div>
            ) : filteredFeatures.length === 0 ? (
              <div className="py-4 text-center text-slate-400 text-[11px]">
                {local.dataSource === 'global-fallback'
                  ? 'Offline fallback mesh active — tap "Save Area Offline" while connected to cache rivers & peaks here.'
                  : 'No tagged landmarks in this category within 9 km. Try "All" or drag/walk to look around.'}
              </div>
            ) : (
              <div className="space-y-1">
                {filteredFeatures.map((f) => {
                  const km = KIND_META[f.kind];
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onFocusFeature(f.lat, f.lon)}
                      className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-slate-800/70 hover:bg-slate-700/80 border border-slate-700/60 hover:border-sky-400/60 text-left cursor-pointer transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-[11.5px] text-slate-100 truncate">
                          {f.name}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {f.subtitle} · {f.distanceKm} km away
                        </div>
                      </div>
                      <span
                        className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold shrink-0 ${km.colorClass}`}
                      >
                        {km.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        ) : local.savedAreas.length === 0 ? (
          <div className="py-4 text-center text-slate-400 text-[11px]">
            No offline terrain packs cached yet. Tap <span className="text-emerald-300 font-semibold">Save Area Offline</span> on any region to keep its HD terrain, rivers &amp; peaks permanently offline.
          </div>
        ) : (
          <div className="space-y-1.5">
            {local.savedAreas.map((area) => (
              <div
                key={area.key}
                className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-800/75 border border-slate-700/60"
              >
                <button
                  type="button"
                  onClick={() => onLoadSavedArea(area.lat, area.lon, area.label)}
                  className="min-w-0 flex-1 text-left cursor-pointer group"
                >
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3 h-3 text-emerald-300 shrink-0" />
                    <span className="font-semibold text-[11.5px] text-slate-100 group-hover:text-emerald-300 truncate">
                      {area.label}
                    </span>
                  </div>
                  <div className="text-[10px] font-mono-tabular text-slate-400 mt-0.5">
                    {area.lat.toFixed(2)}°, {area.lon.toFixed(2)}° · {area.featureCount} features
                    {area.pinnedOffline ? ' · Pinned' : ''}
                  </div>
                </button>
                <button
                  type="button"
                  title="Remove saved offline area"
                  aria-label={`Delete saved area ${area.label}`}
                  onClick={() => onDeleteSavedArea(area.key)}
                  className="p-1.5 rounded bg-rose-950/60 hover:bg-rose-800/80 border border-rose-500/40 text-rose-200 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="px-3 py-1.5 border-t border-slate-400/15 text-[10px] text-slate-400 flex items-center justify-between gap-2 shrink-0">
        <span className="inline-flex items-center gap-1 truncate">
          <Layers className="w-3 h-3 text-sky-300 shrink-0" />
          Drag to look · WASD/Pad to walk · Tap badge to inspect
        </span>
      </div>
        </>
      )}
    </section>
  );
};
