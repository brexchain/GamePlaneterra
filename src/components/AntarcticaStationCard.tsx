import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Compass,
  ExternalLink,
  Eye,
  Globe2,
  Images,
  Maximize2,
  Minus,
  Move,
  Navigation,
  RefreshCw,
  Sun,
  ThermometerSnowflake,
  Users,
  Video,
  Wind,
  X,
} from 'lucide-react';
import {
  ANTARCTICA_STATIONS,
  AntarcticaStation,
} from '../data/antarcticaStations';
import {
  astro,
  azAlt,
  findStationSolarEvents,
} from '../engine/astronomy';
import { fetchPointLiveWeather } from '../engine/weatherData';
import { useDraggablePanel } from '../hooks/useDraggablePanel';
import {
  CityPairEndpoint,
  EngineSnapshot,
  WeatherStationLive,
} from '../types/earth';

type StationCardTab = 'overview' | 'live' | 'media';

interface AntarcticaStationCardProps {
  station: AntarcticaStation;
  snap: EngineSnapshot;
  onClose: () => void;
  onSelectStation: (stationId: string, opts?: { frameCamera?: boolean; eyeView?: boolean }) => void;
  onAddRouteStop?: (stop: CityPairEndpoint) => void;
  onOpenVisionDome?: () => void;
}

function fmtLatLon(lat: number, lon: number): string {
  const latStr = `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? 'N' : 'S'}`;
  const lonStr = `${Math.abs(lon).toFixed(2)}° ${lon >= 0 ? 'E' : 'W'}`;
  return `${latStr} · ${lonStr}`;
}

function fmtUtcHm(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms)) return '—';
  const d = new Date(ms);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')} UTC`;
}

function fmtSolarHm(simTimeMs: number, lonDeg: number): string {
  const localMs = simTimeMs + (lonDeg / 15) * 3600000;
  const d = new Date(localMs);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')} Solar`;
}

function azCardinal(azDeg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round((((azDeg % 360) + 360) % 360) / 45) % 8];
}

function webcamTypeLabel(t: AntarcticaStation['webcamType']): string {
  if (t === 'liveSnapshot') return 'Live Snapshot Feed';
  if (t === 'portal') return 'Official Portal Feed';
  if (t === 'telemetryOnly') return 'Weather / Telemetry Only';
  return 'Restricted / No Public Feed';
}

export const AntarcticaStationCard: React.FC<AntarcticaStationCardProps> = ({
  station,
  snap,
  onClose,
  onSelectStation,
  onAddRouteStop,
  onOpenVisionDome,
}) => {
  const [minimized, setMinimized] = useState(false);
  const [activeTab, setActiveTab] = useState<StationCardTab>('overview');
  const [wx, setWx] = useState<WeatherStationLive | null>(null);
  const [wxLoading, setWxLoading] = useState(false);
  const [wxError, setWxError] = useState<string | null>(null);
  const [wxRefreshKey, setWxRefreshKey] = useState(0);
  const [camNonce, setCamNonce] = useState(0);
  const [camFailed, setCamFailed] = useState(false);
  const [camLoaded, setCamLoaded] = useState(false);
  const activeStationIdRef = useRef(station.id);
  const { setPanelRef, dragStyle, isDragging, dragHandleProps } = useDraggablePanel();

  activeStationIdRef.current = station.id;

  const stationIdx = useMemo(
    () => ANTARCTICA_STATIONS.findIndex((s) => s.id === station.id),
    [station.id]
  );

  // Reset webcam preview state on station change
  useEffect(() => {
    setCamFailed(false);
    setCamLoaded(false);
    setCamNonce((n) => n + 1);
  }, [station.id]);

  // Fetch live station weather from Open-Meteo on station switch or manual refresh
  useEffect(() => {
    let cancelled = false;
    setWxLoading(true);
    setWxError(null);
    const idAtStart = station.id;
    fetchPointLiveWeather(
      `ant-${station.id}`,
      station.shortName,
      station.region,
      station.lat,
      station.lon
    )
      .then((res) => {
        if (cancelled || activeStationIdRef.current !== idAtStart) return;
        setWx(res);
        setWxLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled || activeStationIdRef.current !== idAtStart) return;
        setWx(null);
        setWxError(err instanceof Error ? err.message : 'Weather unavailable');
        setWxLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [station.id, station.shortName, station.region, station.lat, station.lon, wxRefreshKey]);

  const solar = useMemo(() => {
    const aNow = astro(snap.simTimeMs);
    const pos = azAlt(station.lat, station.lon, aNow.sLat, aNow.sLon);
    const events = findStationSolarEvents(station.lat, station.lon, snap.simTimeMs);
    return { pos, events };
  }, [snap.simTimeMs, station.lat, station.lon]);

  const previewSrc = useMemo(() => {
    if (station.webcamType !== 'liveSnapshot' || !station.webcamPreviewUrl) return null;
    const sep = station.webcamPreviewUrl.includes('?') ? '&' : '?';
    return `${station.webcamPreviewUrl}${sep}t=${camNonce}`;
  }, [station.webcamType, station.webcamPreviewUrl, camNonce]);

  const goPrev = () => {
    if (stationIdx < 0) return;
    const prev =
      ANTARCTICA_STATIONS[(stationIdx - 1 + ANTARCTICA_STATIONS.length) % ANTARCTICA_STATIONS.length];
    onSelectStation(prev.id, { frameCamera: true });
  };

  const goNext = () => {
    if (stationIdx < 0) return;
    const next = ANTARCTICA_STATIONS[(stationIdx + 1) % ANTARCTICA_STATIONS.length];
    onSelectStation(next.id, { frameCamera: true });
  };

  const blurOnDone = (e: React.SyntheticEvent<HTMLElement>) => {
    (e.currentTarget as HTMLElement).blur();
  };

  const regimeText =
    solar.events.regime === 'midnightSun'
      ? '24h Midnight Sun'
      : solar.events.regime === 'polarNight'
        ? '24h Polar Night'
        : `${solar.events.daylightHours.toFixed(1)}h Daylight`;

  return (
    <aside
      ref={setPanelRef}
      style={dragStyle}
      aria-label={`${station.name} Details`}
      onPointerDown={(e) => e.stopPropagation()}
      className={`fixed top-[98px] left-2 sm:left-3 z-30 w-[min(372px,calc(100vw-16px))] max-h-[calc(100vh-180px)] flex flex-col bg-[#070d1a]/95 border border-slate-600/45 rounded-xl shadow-2xl pointer-events-auto text-xs backdrop-blur-md overflow-hidden ${
        isDragging ? 'ring-1 ring-cyan-400/75' : ''
      }`}
    >
      {/* Draggable Header */}
      <div
        {...dragHandleProps}
        className="flex items-start justify-between gap-2 px-3 pt-2.5 pb-2 border-b border-slate-700/50 cursor-grab active:cursor-grabbing select-none shrink-0"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
            <Move className="w-3 h-3 text-slate-500 shrink-0" />
            <span className="truncate">{station.country}</span>
            <span aria-hidden="true">·</span>
            <span className="text-cyan-300 shrink-0">{station.season}</span>
          </div>
          <h2 className="text-[13.5px] font-bold text-slate-100 leading-snug truncate mt-0.5">
            {station.flag} {station.name}
          </h2>
          <div className="text-[10px] text-slate-400 font-mono-tabular truncate mt-0.5">
            {fmtLatLon(station.lat, station.lon)} · {station.elevationM.toLocaleString('en-US')} m · Est. {station.foundedYear}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            title={minimized ? 'Expand Station Card' : 'Minimize Station Card'}
            aria-label={minimized ? 'Expand Station Card' : 'Minimize Station Card'}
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
            title="Close Station Details"
            aria-label="Close Station Details"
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
          {/* Tab Switcher */}
          <div className="grid grid-cols-3 border-b border-slate-700/50 bg-slate-950/60 shrink-0">
            {(
              [
                ['overview', 'Overview & Facts', Compass],
                ['live', 'Live & Web', Video],
                ['media', 'Photos & Wiki', Images],
              ] as const
            ).map(([id, label, Icon]) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={(e) => {
                    setActiveTab(id);
                    blurOnDone(e);
                  }}
                  className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 text-[10.5px] font-semibold border-b-2 cursor-pointer transition-colors ${
                    active
                      ? 'border-cyan-400 text-cyan-200 bg-cyan-500/10'
                      : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  <Icon className="w-3 h-3 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>

          {/* Scrollable Body */}
          <div className="p-3 overflow-y-auto drawer-scroll space-y-2.5 flex-1">
            {activeTab === 'overview' && (
              <>
                {/* Live Weather Strip */}
                <div className="rounded-lg bg-slate-900/80 border border-slate-700/55 p-2 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                      <Cloud className="w-3 h-3" />
                      Live Weather · Open-Meteo
                    </span>
                    <button
                      type="button"
                      onClick={() => setWxRefreshKey((k) => k + 1)}
                      disabled={wxLoading}
                      className="inline-flex items-center gap-1 text-[9.5px] text-slate-400 hover:text-sky-200 disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw className={`w-2.5 h-2.5 ${wxLoading ? 'animate-spin' : ''}`} />
                      Refresh
                    </button>
                  </div>
                  {wxLoading ? (
                    <div className="text-[10.5px] text-slate-400 font-mono-tabular">
                      Loading live station atmosphere…
                    </div>
                  ) : wxError ? (
                    <div className="text-[10.5px] text-rose-300">
                      Unable to reach Open-Meteo ({wxError}).
                    </div>
                  ) : wx ? (
                    <div className="grid grid-cols-3 gap-1.5 font-mono-tabular">
                      <div>
                        <div className="text-[9px] text-slate-400 uppercase">Temp</div>
                        <div className="text-[12.5px] font-bold text-slate-100">
                          {wx.tempC.toFixed(1)}°C
                        </div>
                      </div>
                      <div>
                        <div className="text-[9px] text-slate-400 uppercase">Wind</div>
                        <div className="text-[11.5px] font-semibold text-slate-100 flex items-center gap-0.5">
                          <Wind className="w-2.5 h-2.5 text-sky-300 shrink-0" />
                          {Math.round(wx.windKmh)} km/h
                        </div>
                      </div>
                      <div>
                        <div className="text-[9px] text-slate-400 uppercase">Sky</div>
                        <div className="text-[10.5px] font-medium text-slate-200 truncate">
                          {wx.wmoLabel}
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* Live Local Solar Stats */}
                <div className="rounded-lg bg-slate-900/80 border border-slate-700/55 p-2 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                      <Sun className="w-3 h-3" />
                      Local Sun Status
                    </span>
                    <span className="text-[9.5px] font-mono-tabular text-amber-200/90">
                      {fmtSolarHm(snap.simTimeMs, station.lon)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[10.5px] font-mono-tabular">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Alt / Az</span>
                      <span className={solar.pos.alt >= 0 ? 'text-amber-200 font-semibold' : 'text-slate-300'}>
                        {solar.pos.alt >= 0 ? '+' : ''}
                        {solar.pos.alt.toFixed(1)}° · {Math.round(solar.pos.az)}° {azCardinal(solar.pos.az)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Daylight</span>
                      <span className="text-slate-100 font-semibold">{regimeText}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Sunrise</span>
                      <span className="text-slate-200">{fmtUtcHm(solar.events.sunriseUtcMs)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Sunset</span>
                      <span className="text-slate-200">{fmtUtcHm(solar.events.sunsetUtcMs)}</span>
                    </div>
                  </div>
                  <div className="text-[10px] text-slate-400 pt-0.5 border-t border-slate-800/80">
                    24h Sun window: <span className="text-slate-200">{station.midnightSunWindow}</span>
                  </div>
                </div>

                {/* Crew & Extremes */}
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="rounded-lg bg-slate-900/70 border border-slate-700/50 p-2 space-y-1">
                    <div className="inline-flex items-center gap-1 text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                      <Users className="w-3 h-3 text-cyan-300" />
                      Crew Size
                    </div>
                    <div className="text-[10.5px] text-slate-200">
                      <span className="text-slate-400">Summer:</span> {station.crewSummer}
                    </div>
                    <div className="text-[10.5px] text-slate-200">
                      <span className="text-slate-400">Winter:</span> {station.crewWinter}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-900/70 border border-slate-700/50 p-2 space-y-1">
                    <div className="inline-flex items-center gap-1 text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                      <ThermometerSnowflake className="w-3 h-3 text-sky-300" />
                      Extremes
                    </div>
                    <div className="text-[10.5px] text-sky-200 font-mono-tabular">
                      Low: {station.recordLowC}
                    </div>
                    <div className="text-[10.5px] text-slate-200 font-mono-tabular">
                      {station.recordHighC ? `High: ${station.recordHighC}` : `Elev: ${station.elevationM} m`}
                    </div>
                    {station.maxWindKmh && (
                      <div className="text-[10px] text-slate-400 font-mono-tabular">
                        Max wind: {station.maxWindKmh}
                      </div>
                    )}
                  </div>
                </div>

                {/* Interesting Facts */}
                <div className="space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Interesting Facts
                  </div>
                  <ul className="space-y-1 text-[10.5px] text-slate-300 leading-relaxed list-disc pl-4">
                    {station.interestingFacts.map((fact, idx) => (
                      <li key={idx}>{fact}</li>
                    ))}
                  </ul>
                </div>

                {/* Operator & Focus */}
                <div className="text-[10px] text-slate-400 pt-1.5 border-t border-slate-800/80 space-y-0.5">
                  <div>
                    Operator: <span className="text-slate-200">{station.operator}</span>
                  </div>
                  <div>
                    Focus: <span className="text-slate-200">{station.researchFocus}</span>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'live' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="font-semibold uppercase tracking-wider text-slate-300">
                    {webcamTypeLabel(station.webcamType)}
                  </span>
                  {previewSrc && (
                    <button
                      type="button"
                      onClick={() => {
                        setCamFailed(false);
                        setCamLoaded(false);
                        setCamNonce((n) => n + 1);
                      }}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-slate-600/60 bg-slate-800/80 hover:border-cyan-400/60 text-slate-200 cursor-pointer"
                    >
                      <RefreshCw className="w-2.5 h-2.5" />
                      Refresh Frame
                    </button>
                  )}
                </div>

                {previewSrc && !camFailed ? (
                  <div className="relative rounded-lg overflow-hidden border border-slate-700/70 bg-slate-950 aspect-video">
                    {!camLoaded && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-slate-400 text-[10.5px]">
                        <Camera className="w-5 h-5 text-slate-500" />
                        <span>Loading official snapshot…</span>
                      </div>
                    )}
                    <img
                      src={previewSrc}
                      alt={`${station.name} live webcam snapshot`}
                      referrerPolicy="no-referrer"
                      onLoad={() => setCamLoaded(true)}
                      onError={() => setCamFailed(true)}
                      className={`w-full h-full object-cover transition-opacity duration-200 ${
                        camLoaded ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                  </div>
                ) : (
                  <div className="rounded-lg border border-slate-700/60 bg-slate-900/75 p-3.5 text-center space-y-1.5">
                    <Video className="w-5 h-5 text-slate-400 mx-auto" />
                    <div className="text-[11px] font-semibold text-slate-200">
                      {previewSrc && camFailed
                        ? 'Snapshot preview unavailable right now'
                        : station.webcamType === 'portal'
                          ? 'Live stream opens on official operator portal'
                          : station.webcamType === 'telemetryOnly'
                            ? 'No continuous public webcam feed'
                            : 'No public webcam feed available'}
                    </div>
                    <p className="text-[10px] text-slate-400 leading-relaxed">
                      {station.liveNote ??
                        (previewSrc && camFailed
                          ? 'The remote station camera may be offline for satellite maintenance, blocked by browser privacy rules, or dark during polar night.'
                          : 'Most Antarctic operators restrict inline embedding for security and bandwidth. Use the verified external links below.')}
                    </p>
                  </div>
                )}

                {station.liveNote && previewSrc && !camFailed && (
                  <div className="text-[10px] text-slate-400 leading-snug">{station.liveNote}</div>
                )}

                <div className="grid grid-cols-1 gap-1.5">
                  <a
                    href={station.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-cyan-400/50 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-100 text-[11px] font-semibold transition-colors"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Globe2 className="w-3.5 h-3.5 shrink-0" />
                      Official Website
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-80" />
                  </a>

                  {station.webcamUrl && (
                    <a
                      href={station.webcamUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-emerald-400/50 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-100 text-[11px] font-semibold transition-colors"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Video className="w-3.5 h-3.5 shrink-0" />
                        Open Official Live Webcams / Data
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-80" />
                    </a>
                  )}

                  {station.virtualTourUrl && (
                    <a
                      href={station.virtualTourUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-100 text-[11px] font-semibold transition-colors"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Compass className="w-3.5 h-3.5 shrink-0" />
                        Launch Official 360° Virtual Tour
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-80" />
                    </a>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'media' && (
              <div className="space-y-2.5">
                <div className="rounded-lg border border-slate-700/60 bg-slate-900/75 p-3 space-y-2">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-100">
                    <Images className="w-4 h-4 text-sky-300" />
                    Curated Station Photo Archive
                  </div>
                  <p className="text-[10.5px] text-slate-400 leading-relaxed">
                    Browse high-resolution expedition photography, aerial views, runway shots, and historic imagery for {station.shortName} on Wikimedia Commons.
                  </p>
                  <a
                    href={station.photoGalleryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-sky-400/50 bg-sky-500/15 hover:bg-sky-500/25 text-sky-100 text-[11px] font-semibold transition-colors"
                  >
                    <span>Open Photo Archive</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                </div>

                <div className="rounded-lg border border-slate-700/60 bg-slate-900/75 p-3 space-y-2">
                  <div className="text-[11px] font-semibold text-slate-100">
                    Encyclopedia &amp; History
                  </div>
                  <p className="text-[10.5px] text-slate-400 leading-relaxed">
                    Read full station history, architecture details, and scientific milestones on Wikipedia.
                  </p>
                  <a
                    href={station.wikipediaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-500/60 bg-slate-800/80 hover:bg-slate-700 text-slate-100 text-[11px] font-semibold transition-colors"
                  >
                    <span>Wikipedia Article</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                </div>

                <a
                  href={station.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-between gap-2 w-full px-3 py-2 rounded-lg border border-slate-700/60 bg-slate-900/60 hover:border-cyan-400/50 text-slate-200 text-[10.5px] font-medium transition-colors"
                >
                  <span>Operator Homepage · {station.operator}</span>
                  <ExternalLink className="w-3 h-3 shrink-0 text-slate-400" />
                </a>
              </div>
            )}
          </div>

          {/* Footer Action Row */}
          <div className="px-2.5 py-2 border-t border-slate-700/50 bg-slate-950/75 flex flex-wrap items-center gap-1.5 shrink-0">
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                title="Previous Antarctica station"
                aria-label="Previous Antarctica station"
                onClick={(e) => {
                  goPrev();
                  blurOnDone(e);
                }}
                className="p-1.5 rounded-md border border-slate-600/60 bg-slate-800/85 hover:border-cyan-400/60 text-slate-200 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Next Antarctica station"
                aria-label="Next Antarctica station"
                onClick={(e) => {
                  goNext();
                  blurOnDone(e);
                }}
                className="p-1.5 rounded-md border border-slate-600/60 bg-slate-800/85 hover:border-cyan-400/60 text-slate-200 cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={(e) => {
                onSelectStation(station.id, { frameCamera: false, eyeView: true });
                blurOnDone(e);
              }}
              className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-md border border-emerald-400/50 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-100 text-[10.5px] font-semibold cursor-pointer whitespace-nowrap"
            >
              <Eye className="w-3 h-3 shrink-0" />
              <span>Walk 0m Sky</span>
            </button>

            {onAddRouteStop && (
              <button
                type="button"
                onClick={(e) => {
                  onAddRouteStop({
                    id: `ant-${station.id}`,
                    name: station.shortName,
                    lat: station.lat,
                    lon: station.lon,
                    meta: station.country,
                  });
                  blurOnDone(e);
                }}
                className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-md border border-slate-600/60 bg-slate-800/85 hover:border-sky-400/60 text-slate-200 text-[10.5px] font-semibold cursor-pointer whitespace-nowrap"
              >
                <Navigation className="w-3 h-3 shrink-0" />
                <span>Add Route</span>
              </button>
            )}

            {station.hasTfeComparison && onOpenVisionDome && (
              <button
                type="button"
                onClick={(e) => {
                  onOpenVisionDome();
                  blurOnDone(e);
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md border border-amber-400/55 bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 text-[10.5px] font-semibold cursor-pointer"
              >
                <Sun className="w-3.5 h-3.5 shrink-0" />
                <span>Open Union Glacier Vision Dome (Dec 14)</span>
              </button>
            )}
          </div>
        </>
      )}
    </aside>
  );
};
