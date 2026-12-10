import React, { useMemo, useState } from 'react';
import {
  Cloud,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Compass,
  Globe2,
  Layers,
  Maximize2,
  Minus,
  Move,
  Orbit,
  Pause,
  Play,
  RefreshCw,
  Sun,
  Wind,
  X,
} from 'lucide-react';
import { useDraggablePanel } from '../hooks/useDraggablePanel';
import { WeatherPrecipKind, WeatherSnapshot, WeatherStationLive } from '../types/earth';

interface WeatherPanelProps {
  weather: WeatherSnapshot;
  globeMode: boolean;
  rightDockOpen?: boolean;
  flightHudOpen?: boolean;
  onClose: () => void;
  onRefresh: () => void;
  onSetPlaying: (playing: boolean) => void;
  onSetSpeed: (speedMult: number) => void;
  onSetRealAlt: (realAlt: boolean) => void;
  onSetFilters: (filters: {
    low?: boolean;
    mid?: boolean;
    high?: boolean;
    precip?: boolean;
  }) => void;
  onSelectStation: (stationId: string) => void;
  onFocusIssOverview: () => void;
  onToggleGlobe: () => void;
}

const SPEED_OPTIONS = [1, 60, 180, 600] as const;

function degToCompass(deg: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round((((deg % 360) + 360) % 360) / 22.5) % 16;
  return dirs[idx];
}

function precipLabel(kind: WeatherPrecipKind): { text: string; tone: string } {
  switch (kind) {
    case 'thunderstorm':
      return { text: 'Thunderstorm', tone: 'bg-amber-500/25 border-amber-400 text-amber-200' };
    case 'heavyRain':
      return { text: 'Heavy Rain', tone: 'bg-sky-500/30 border-sky-400 text-sky-100' };
    case 'lightRain':
      return { text: 'Light Rain', tone: 'bg-sky-500/20 border-sky-400/70 text-sky-200' };
    case 'drizzle':
      return { text: 'Drizzle', tone: 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200' };
    case 'heavySnow':
      return { text: 'Heavy Snow', tone: 'bg-slate-200/20 border-slate-300 text-white' };
    case 'lightSnow':
      return { text: 'Light Snow', tone: 'bg-slate-200/15 border-slate-400/70 text-slate-100' };
    default:
      return { text: 'Dry', tone: 'bg-slate-800/70 border-slate-600/50 text-slate-300' };
  }
}

function StationIcon({ st }: { st: WeatherStationLive }) {
  if (st.precipKind === 'thunderstorm') {
    return <CloudLightning className="w-3.5 h-3.5 text-amber-300 shrink-0" />;
  }
  if (st.precipKind === 'lightSnow' || st.precipKind === 'heavySnow') {
    return <CloudSnow className="w-3.5 h-3.5 text-slate-100 shrink-0" />;
  }
  if (
    st.precipKind === 'drizzle' ||
    st.precipKind === 'lightRain' ||
    st.precipKind === 'heavyRain'
  ) {
    return <CloudRain className="w-3.5 h-3.5 text-sky-300 shrink-0" />;
  }
  if (st.cloudForm === 'clear') {
    return <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" />;
  }
  return <Cloud className="w-3.5 h-3.5 text-slate-300 shrink-0" />;
}

export const WeatherPanel: React.FC<WeatherPanelProps> = ({
  weather,
  globeMode,
  rightDockOpen = true,
  flightHudOpen = false,
  onClose,
  onRefresh,
  onSetPlaying,
  onSetSpeed,
  onSetRealAlt,
  onSetFilters,
  onSelectStation,
  onFocusIssOverview,
  onToggleGlobe,
}) => {
  const [minimized, setMinimized] = useState(false);
  const [stationFilter, setStationFilter] = useState<'all' | 'precip' | 'cloudy'>('all');
  const { setPanelRef, dragStyle, isDragging, dragHandleProps } = useDraggablePanel();

  const blurOnDone = (e: React.SyntheticEvent<HTMLElement>) => {
    (e.currentTarget as HTMLElement).blur();
  };

  const selected = useMemo(
    () =>
      weather.stations.find((s) => s.id === weather.selectedStationId) ??
      weather.stations[0] ??
      null,
    [weather.stations, weather.selectedStationId]
  );

  const precipCount = useMemo(
    () => weather.stations.filter((s) => s.precipKind !== 'none').length,
    [weather.stations]
  );

  const filteredStations = useMemo(() => {
    if (stationFilter === 'precip') {
      return weather.stations.filter((s) => s.precipKind !== 'none');
    }
    if (stationFilter === 'cloudy') {
      return weather.stations.filter((s) => s.cloudTotalPct >= 35);
    }
    return weather.stations;
  }, [weather.stations, stationFilter]);

  const updatedTime = weather.lastUpdatedIso
    ? `${weather.lastUpdatedIso.slice(11, 16)} UTC`
    : 'Not synced';

  return (
    <aside
      ref={setPanelRef}
      style={dragStyle}
      aria-label="Live Weather & 3D Clouds Navigation Panel"
      className={`fixed top-[96px] z-20 w-[min(338px,calc(100vw-16px))] max-h-[calc(100vh-184px)] overflow-y-auto drawer-scroll bg-[#0a101d]/88 backdrop-blur-md border border-cyan-400/40 rounded-xl p-3 shadow-2xl pointer-events-auto space-y-2.5 text-xs transition-[right] duration-150 ${
        flightHudOpen
          ? rightDockOpen
            ? 'right-2 md:right-[636px]'
            : 'right-2 md:right-[356px]'
          : rightDockOpen
            ? 'right-2 md:right-[296px]'
            : 'right-2 md:right-3'
      } ${isDragging ? 'ring-1 ring-cyan-400/75' : ''}`}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Draggable Header + Minimize (Minus) before Red X Close Button */}
      <div
        {...dragHandleProps}
        className="flex items-start justify-between gap-2 cursor-grab active:cursor-grabbing select-none"
      >
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[10.5px] uppercase tracking-wider font-semibold text-cyan-300">
            <Move className="w-3 h-3 text-slate-400 shrink-0" />
            <Cloud className="w-3.5 h-3.5 shrink-0" />
            <span>Live Global Weather</span>
          </div>
          <h2 className="text-sm font-bold text-slate-100 leading-snug truncate mt-0.5">
            Real-Time Clouds &amp; Wind
          </h2>
          <div className="flex items-center gap-2 text-[10.5px] text-slate-400 font-mono-tabular">
            <span
              className={
                weather.status === 'live'
                  ? 'text-emerald-300'
                  : weather.status === 'error'
                    ? 'text-rose-300'
                    : 'text-amber-300'
              }
            >
              {weather.status === 'live'
                ? `LIVE · ${weather.stations.length} stations`
                : weather.status === 'loading'
                  ? 'Fetching Open-Meteo…'
                  : weather.status === 'error'
                    ? 'Feed Error'
                    : 'Idle'}
            </span>
            <span>·</span>
            <span>{updatedTime}</span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            title="Refresh live Open-Meteo observations"
            aria-label="Refresh live weather"
            onClick={(e) => {
              onRefresh();
              blurOnDone(e);
            }}
            className="p-1 rounded-md bg-slate-800/85 hover:bg-slate-700 border border-slate-600/60 text-cyan-200 cursor-pointer transition-colors"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${weather.status === 'loading' ? 'animate-spin' : ''}`}
            />
          </button>
          <button
            type="button"
            title={minimized ? 'Expand Weather Panel' : 'Minimize Weather Panel'}
            aria-label={minimized ? 'Expand Weather Panel' : 'Minimize Weather Panel'}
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
            title="Close Weather Panel"
            aria-label="Close Weather Panel"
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

      {/* Real-data Error State */}
      {weather.status === 'error' && (
        <div className="p-2 rounded-lg bg-rose-950/60 border border-rose-400/50 text-[11px] text-rose-100 flex items-center justify-between gap-2">
          <span className="leading-snug">
            {weather.errorText ?? 'Unable to load Open-Meteo weather data.'}
          </span>
          <button
            type="button"
            onClick={(e) => {
              onRefresh();
              blurOnDone(e);
            }}
            className="px-2 py-1 rounded bg-rose-600/80 hover:bg-rose-500 text-white font-semibold shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Selected Station Meteorological Telemetry Card */}
      {selected && (
        <div className="p-2.5 rounded-lg bg-slate-900/85 border border-cyan-500/35 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <StationIcon st={selected} />
                <span className="font-bold text-slate-100 text-[12.5px] truncate">
                  {selected.name}
                </span>
              </div>
              <div className="text-[10px] text-slate-400 font-mono-tabular">
                {selected.region} · {selected.lat.toFixed(1)}°, {selected.lon.toFixed(1)}°
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="font-mono-tabular font-bold text-sm text-amber-200">
                {selected.tempC.toFixed(1)}°C
              </div>
              <div
                className={`inline-block px-1.5 py-0.5 rounded border text-[9.5px] font-semibold mt-0.5 ${
                  precipLabel(selected.precipKind).tone
                }`}
              >
                {precipLabel(selected.precipKind).text}
              </div>
            </div>
          </div>

          {/* Cloud Form & True Elevation Deck */}
          <div className="grid grid-cols-2 gap-1.5 text-[10.5px] bg-slate-950/70 border border-slate-700/50 rounded-md px-2 py-1.5">
            <div>
              <div className="text-[9.5px] text-slate-400">Cloud Form &amp; Genus</div>
              <div className="font-semibold text-cyan-200 truncate">
                {selected.cloudName} ({selected.cloudCode})
              </div>
            </div>
            <div>
              <div className="text-[9.5px] text-slate-400">Cloud Elevation</div>
              <div className="font-mono-tabular font-semibold text-slate-100">
                {selected.cloudForm === 'clear'
                  ? 'Clear Sky'
                  : `${(selected.cloudBaseM / 1000).toFixed(1)}–${(selected.cloudTopM / 1000).toFixed(1)} km`}
              </div>
            </div>
            <div>
              <div className="text-[9.5px] text-slate-400">Wind (Surface / 80m)</div>
              <div className="font-mono-tabular text-sky-200 inline-flex items-center gap-1">
                <Wind className="w-3 h-3 text-sky-300 shrink-0" />
                {Math.round(selected.windKmh)} km/h {degToCompass(selected.windDirDeg)}
              </div>
            </div>
            <div>
              <div className="text-[9.5px] text-slate-400">Weather / Precip</div>
              <div className="font-mono-tabular text-slate-200 truncate">
                {selected.snowCm > 0
                  ? `${selected.snowCm.toFixed(1)} cm snow`
                  : selected.precipMm > 0
                    ? `${selected.precipMm.toFixed(1)} mm/h`
                    : `${selected.humidityPct}% RH · ${Math.round(selected.pressureHpa)} hPa`}
              </div>
            </div>
          </div>

          {/* Low / Mid / High Cloud Layer Percentages */}
          <div className="grid grid-cols-3 gap-1.5 text-[10px]">
            {(
              [
                ['Low (<2 km)', selected.cloudLowPct, 'bg-slate-200'],
                ['Mid (2–6 km)', selected.cloudMidPct, 'bg-cyan-300'],
                ['High (6–12 km)', selected.cloudHighPct, 'bg-sky-400'],
              ] as const
            ).map(([lbl, pct, barColor]) => (
              <div key={lbl} className="space-y-0.5">
                <div className="flex justify-between text-slate-400 font-mono-tabular">
                  <span className="truncate">{lbl.split(' ')[0]}</span>
                  <span className="text-slate-200">{Math.round(pct)}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full ${barColor} rounded-full`}
                    style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Motion, Wind Advection Speed & Elevation Realism */}
      <div className="p-2 rounded-lg bg-slate-900/75 border border-slate-700/60 space-y-2">
        <div className="flex items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              onSetPlaying(!weather.playing);
              blurOnDone(e);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-semibold cursor-pointer ${
              weather.playing
                ? 'bg-amber-500/90 border-amber-300 text-slate-950'
                : 'bg-emerald-600/85 border-emerald-400 text-white'
            }`}
          >
            {weather.playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {weather.playing ? 'Drift On' : 'Paused'}
          </button>

          <div className="flex items-center gap-1">
            {SPEED_OPTIONS.map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={(e) => {
                  onSetSpeed(sp);
                  blurOnDone(e);
                }}
                className={`px-1.5 py-0.5 rounded border text-[10px] font-mono-tabular cursor-pointer ${
                  weather.speedMult === sp
                    ? 'bg-cyan-500/85 border-cyan-300 text-white font-semibold'
                    : 'bg-slate-800/80 border-slate-600/50 text-slate-300 hover:border-cyan-400/60'
                }`}
              >
                {sp}×
              </button>
            ))}
          </div>
        </div>

        {/* Altitude Scale, ISS Overview & Projection Comparison (Earth plane vs Globus) */}
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              onSetRealAlt(!weather.realAltMode);
              blurOnDone(e);
            }}
            className={`inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded border text-[10.5px] font-medium cursor-pointer ${
              weather.realAltMode
                ? 'bg-amber-500/20 border-amber-400 text-amber-100 font-semibold'
                : 'bg-cyan-500/20 border-cyan-400 text-cyan-100 font-semibold'
            }`}
          >
            <Layers className="w-3 h-3 shrink-0" />
            <span className="truncate">{weather.realAltMode ? 'True Alt' : 'Boosted'}</span>
          </button>

          <button
            type="button"
            title="Tilted ISS-height view of global weather systems"
            onClick={(e) => {
              onFocusIssOverview();
              blurOnDone(e);
            }}
            className="inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded border text-[10.5px] font-semibold bg-amber-500/20 border-amber-400/65 text-amber-100 hover:bg-amber-500/35 cursor-pointer"
          >
            <Orbit className="w-3 h-3 text-amber-300 shrink-0" />
            <span className="truncate">ISS View</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              onToggleGlobe();
              blurOnDone(e);
            }}
            className={`inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded border text-[10.5px] font-semibold cursor-pointer ${
              globeMode
                ? 'bg-indigo-600/85 border-indigo-400 text-white'
                : 'bg-slate-800/85 border-slate-600/60 text-slate-100 hover:border-sky-400'
            }`}
          >
            <Globe2 className="w-3 h-3 shrink-0" />
            <span className="truncate">{globeMode ? 'Earth plane view' : 'Globus view'}</span>
          </button>
        </div>

        {/* Cloud Deck & Precipitation Filters */}
        <div className="grid grid-cols-4 gap-1">
          {(
            [
              ['low', 'Low', weather.showLowClouds],
              ['mid', 'Mid', weather.showMidClouds],
              ['high', 'High', weather.showHighClouds],
              ['precip', 'Rain/Snow', weather.showPrecip],
            ] as const
          ).map(([k, lbl, active]) => (
            <button
              key={k}
              type="button"
              onClick={(e) => {
                onSetFilters({ [k]: !active });
                blurOnDone(e);
              }}
              className={`py-1 px-1 rounded border text-[10px] font-medium cursor-pointer truncate ${
                active
                  ? 'bg-cyan-600/35 border-cyan-400/80 text-cyan-100'
                  : 'bg-slate-800/65 border-slate-600/40 text-slate-400 hover:text-slate-200'
              }`}
            >
              {active ? '✓ ' : ''}
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* Live Station Jump Selector */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-1">
          <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-slate-300">
            <Compass className="w-3 h-3 text-cyan-300" />
            Stations ({filteredStations.length})
          </span>
          <div className="flex items-center gap-1 text-[10px]">
            {(
              [
                ['all', `All (${weather.stations.length})`],
                ['precip', `Rain/Snow (${precipCount})`],
                ['cloudy', 'Cloudy'],
              ] as const
            ).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={(e) => {
                  setStationFilter(id);
                  blurOnDone(e);
                }}
                className={`px-1.5 py-0.5 rounded border cursor-pointer ${
                  stationFilter === id
                    ? 'bg-cyan-600/40 border-cyan-400 text-cyan-100 font-semibold'
                    : 'bg-slate-800/70 border-slate-600/40 text-slate-400 hover:text-slate-200'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[168px] overflow-y-auto drawer-scroll space-y-1 pr-0.5">
          {filteredStations.map((st) => {
            const isSel = selected?.id === st.id;
            const precipBadge = precipLabel(st.precipKind);
            return (
              <button
                key={st.id}
                type="button"
                onClick={(e) => {
                  onSelectStation(st.id);
                  blurOnDone(e);
                }}
                className={`w-full text-left px-2 py-1.5 rounded-md border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  isSel
                    ? 'bg-cyan-600/30 border-cyan-400 text-white'
                    : 'bg-slate-900/70 border-slate-700/50 text-slate-200 hover:border-cyan-400/50'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <StationIcon st={st} />
                  <div className="min-w-0">
                    <div className="font-medium text-[11px] truncate">{st.name}</div>
                    <div className="text-[9.5px] text-slate-400 font-mono-tabular truncate">
                      {st.cloudCode} {st.cloudName} ·{' '}
                      {st.cloudForm === 'clear'
                        ? 'Clear'
                        : `${(st.cloudBaseM / 1000).toFixed(1)}–${(st.cloudTopM / 1000).toFixed(1)} km`}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0 font-mono-tabular">
                  <div className="text-[10.5px] text-amber-200">
                    {st.tempC.toFixed(0)}°C · {Math.round(st.windKmh)} km/h
                  </div>
                  {st.precipKind !== 'none' && (
                    <div className="text-[9.5px] text-sky-300 font-sans font-medium">
                      {precipBadge.text}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
          {filteredStations.length === 0 && (
            <div className="text-center py-3 text-[11px] text-slate-400">
              {weather.status === 'loading'
                ? 'Loading live weather stations…'
                : 'No stations match this filter.'}
            </div>
          )}
        </div>
      </div>
      </>
      )}
    </aside>
  );
};
