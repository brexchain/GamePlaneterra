import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowUp,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Clock,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudOff,
  CloudRain,
  CloudSnow,
  CloudSun,
  Compass,
  Droplets,
  Eye,
  Footprints,
  Gauge,
  Globe2,
  GripHorizontal,
  LocateFixed,
  MapPin,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  Mountain,
  Orbit,
  Plane,
  Play,
  Plus,
  RefreshCw,
  Search,
  Sun,
  Waves,
  Wind,
  X,
} from 'lucide-react';
import { LIDAR_ARCHAEOLOGY_SITES } from '../data/lidarSites';
import { CITIES_BY_CONTINENT, PEAKS, TRENCHES, buildAllPlaces } from '../data/places';
import {
  EARTH_RADIUS_KM,
  NPC_MOON_AGL_M,
  NPC_SUN_AGL_M,
  aglToSliderValue,
  formatAglDistance,
  formatSimUtc,
  sliderValueToAgl,
} from '../engine/astronomy';
import { useDraggablePanel } from '../hooks/useDraggablePanel';
import {
  CityPairEndpoint,
  EngineSnapshot,
  EyeAltitudePreset,
  ObsWeatherInfo,
  TerrainMode,
  WasdTarget,
} from '../types/earth';
import { LighthouseIcon } from './LighthouseIcon';
import { PWAInstallButton } from './PWAInstallButton';
import { RulerHud } from './RulerHud';

interface MainInspectionBarProps {
  snap: EngineSnapshot;
  visible: boolean;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onShow: () => void;
  onHide: () => void;
  onSelectPlace: (placeId: string) => void;
  onSelectCityPair?: (from: CityPairEndpoint, to: CityPairEndpoint) => void;
  onSetCityPairStops?: (stops: CityPairEndpoint[]) => void;
  onSetCityPairDrawMode?: (active: boolean) => void;
  onStartCityPairFlight?: () => void;
  onClearCityPair?: () => void;
  onToggleEyeView: () => void;
  onToggleEyeAltitudePreset: (preset: EyeAltitudePreset) => void;
  onToggleMode: (mode: TerrainMode) => void;
  onAnalemmaPreset?: (opts?: {
    target?: 'sun' | 'moon' | 'both';
    viewPreset?: 'top' | 'oblique' | 'groundUp' | 'horizon' | 'fromEurope' | 'foregroundSpin';
    clearDistractions?: boolean;
  }) => void;
  onToggleGlobe: () => void;
  onToggleFlip: () => void;
  onCameraPresetView: (v: 'top' | 'tilt' | 'edge') => void;
  onGlobeBodyView: (which: 'moon' | 'sun') => void;
  onUseMyGps?: () => void;
  gpsBusy?: boolean;
  onUndoRuler: () => void;
  onFinishRulerPlacing: () => void;
  onClearRuler: () => void;
  onTogglePointWeather: () => void;
  onSetAgl?: (agl: number) => void;
  onSetWasdTarget?: (target: WasdTarget) => void;
  onFocusNpcOrbit?: () => void;
}

interface SearchPlaceItem {
  id: string;
  name: string;
  group: string;
  meta: string;
}

const INSPECT_MODES: Array<{ id: TerrainMode; label: string; title: string }> = [
  { id: 'terrain', label: 'Terrain', title: 'Topographic elevation & ocean depth shader' },
  { id: 'infrared', label: 'Infrared', title: 'Altitude bands relative to Lighthouse elevation' },
  { id: 'bathymetry', label: 'Sea Depths', title: 'Submerged seafloor bathymetry & ocean ridges' },
  { id: 'lidarXray', label: 'LiDAR', title: 'NASA canopy-stripped bare-earth archaeological X-Ray' },
  { id: 'reliefSlope', label: 'Slope', title: 'Tectonic scarp gradient & relief contrast' },
  { id: 'seasons', label: 'Seasons', title: 'Animated winter snowpack & summer melt cycle' },
  { id: 'weather', label: 'Weather', title: 'Live global clouds, wind vectors & precipitation' },
  { id: 'sight', label: 'Sight', title: '360° line-of-sight horizon visibility from Lighthouse' },
  { id: 'twilight', label: 'Twilight', title: 'Darkened night & civil/nautical/astronomical Dämmerung glow' },
  { id: 'magneticOnly', label: 'Mag Only', title: 'Hide Earth surface and isolate magnetic flux' },
];

const VIEW_ALTITUDE_PRESETS: Array<{
  id: EyeAltitudePreset;
  label: string;
  title: string;
  agl: number;
}> = [
  { id: 'diver', label: 'Diver', title: 'Ocean depths seabed diver (~25 m above seafloor)', agl: 25 },
  { id: 'ground', label: 'Walk 0m', title: 'Ground surface walk (0 m AGL)', agl: 0 },
  { id: 'lighthouse', label: '1 km', title: '1 km Lighthouse lookout height', agl: 1000 },
  { id: 'airliner', label: '10 km', title: 'Airliner altitude (10 km AGL)', agl: 10000 },
  { id: 'stratos35km', label: '35 km', title: 'Felix Baumgartner Stratos height (35 km AGL)', agl: 35000 },
  { id: 'iss', label: 'ISS 400k', title: 'ISS orbital height (400 km AGL)', agl: 400000 },
  { id: 'moon', label: 'Moon', title: 'Moon orbit height (~4,003 km AGL)', agl: NPC_MOON_AGL_M },
  { id: 'sun', label: 'Sun', title: 'Sun orbit height (~4,804 km AGL)', agl: NPC_SUN_AGL_M },
];

function degToCompass(deg: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return dirs[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16];
}

function formatLocalSolarTime(simTimeMs: number, lonDeg: number): string {
  const localMs = simTimeMs + (lonDeg / 15) * 3600 * 1000;
  const d = new Date(localMs);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function shortDaylightLabel(sunAlt: number, dayMin: number, dayMax: number): {
  short: string;
  full: string;
  isNight: boolean;
} {
  if (dayMin > 0) return { short: '24h Day', full: '24h Polar Day', isNight: false };
  if (dayMax < -6) return { short: 'Polar Night', full: 'Polar Night', isNight: true };
  if (sunAlt >= 10) return { short: 'Day', full: 'Daylight', isNight: false };
  if (sunAlt >= 0) return { short: 'Golden Hr', full: 'Golden Hour', isNight: false };
  if (sunAlt >= -6) return { short: 'Twilight', full: 'Civil Twilight', isNight: true };
  if (sunAlt >= -18) return { short: 'Dusk/Dawn', full: 'Astronomical Twilight', isNight: true };
  return { short: 'Night', full: 'Night', isNight: true };
}

function shortWeatherCondition(wx: ObsWeatherInfo, sunAlt: number): string {
  if (wx.status === 'idle') return 'Wx Off';
  if (wx.status === 'loading') return 'Loading…';
  if (wx.status === 'error') return 'Offline';
  const code = wx.wmoCode;
  if (wx.precipKind === 'thunderstorm' || (code !== null && code >= 95)) return 'Storm';
  if (
    wx.precipKind === 'lightSnow' ||
    wx.precipKind === 'heavySnow' ||
    code === 71 ||
    code === 73 ||
    code === 75 ||
    code === 77 ||
    code === 85 ||
    code === 86
  ) {
    return 'Snow';
  }
  if (wx.precipKind === 'drizzle' || (code !== null && code >= 51 && code <= 57)) {
    return 'Drizzle';
  }
  if (
    wx.precipKind === 'lightRain' ||
    wx.precipKind === 'heavyRain' ||
    (code !== null && ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)))
  ) {
    return 'Rain';
  }
  if (code === 45 || code === 48) return 'Fog';
  if (code === 3 || (wx.cloudTotalPct !== null && wx.cloudTotalPct >= 75)) return 'Clouds';
  if (code === 1 || code === 2 || (wx.cloudTotalPct !== null && wx.cloudTotalPct >= 25)) {
    return 'Partly';
  }
  return sunAlt >= -2 ? 'Clear' : 'Clear Night';
}

function renderWeatherIcon(wx: ObsWeatherInfo, sunAlt: number, sizeClass = 'w-4 h-4') {
  if (wx.status === 'idle') {
    return <CloudOff className={`${sizeClass} text-slate-400 shrink-0`} />;
  }
  const code = wx.wmoCode;
  if (wx.precipKind === 'thunderstorm' || (code !== null && code >= 95)) {
    return <CloudLightning className={`${sizeClass} text-amber-300 shrink-0`} />;
  }
  if (
    wx.precipKind === 'lightSnow' ||
    wx.precipKind === 'heavySnow' ||
    code === 71 ||
    code === 73 ||
    code === 75 ||
    code === 77 ||
    code === 85 ||
    code === 86
  ) {
    return <CloudSnow className={`${sizeClass} text-sky-200 shrink-0`} />;
  }
  if (wx.precipKind === 'drizzle' || code === 51 || code === 53 || code === 55 || code === 56 || code === 57) {
    return <CloudDrizzle className={`${sizeClass} text-sky-300 shrink-0`} />;
  }
  if (
    wx.precipKind === 'lightRain' ||
    wx.precipKind === 'heavyRain' ||
    (code !== null && ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)))
  ) {
    return <CloudRain className={`${sizeClass} text-sky-400 shrink-0`} />;
  }
  if (code === 45 || code === 48) {
    return <CloudFog className={`${sizeClass} text-slate-300 shrink-0`} />;
  }
  if (code === 3 || (wx.cloudTotalPct !== null && wx.cloudTotalPct >= 75)) {
    return <Cloud className={`${sizeClass} text-slate-300 shrink-0`} />;
  }
  if (code === 1 || code === 2 || (wx.cloudTotalPct !== null && wx.cloudTotalPct >= 25)) {
    return sunAlt >= -2 ? (
      <CloudSun className={`${sizeClass} text-amber-200 shrink-0`} />
    ) : (
      <Cloud className={`${sizeClass} text-slate-300 shrink-0`} />
    );
  }
  return sunAlt >= -2 ? (
    <Sun className={`${sizeClass} text-amber-300 shrink-0`} />
  ) : (
    <Moon className={`${sizeClass} text-indigo-200 shrink-0`} />
  );
}

export const MainInspectionBar: React.FC<MainInspectionBarProps> = ({
  snap,
  visible,
  isFullscreen = false,
  onToggleFullscreen,
  onShow,
  onHide,
  onSelectPlace,
  onSelectCityPair,
  onSetCityPairStops,
  onSetCityPairDrawMode,
  onStartCityPairFlight,
  onClearCityPair,
  onToggleEyeView,
  onToggleEyeAltitudePreset,
  onToggleMode,
  onAnalemmaPreset,
  onToggleGlobe,
  onToggleFlip,
  onCameraPresetView,
  onGlobeBodyView,
  onUseMyGps,
  gpsBusy = false,
  onUndoRuler,
  onFinishRulerPlacing,
  onClearRuler,
  onTogglePointWeather,
  onSetAgl,
  onSetWasdTarget,
  onFocusNpcOrbit,
}) => {
  const [jumpOpen, setJumpOpen] = useState(false);
  const [pairOpen, setPairOpen] = useState(false);
  const [draftStops, setDraftStops] = useState<Array<CityPairEndpoint | null>>(() =>
    snap.cityPair.stops.length >= 2
      ? snap.cityPair.stops
      : [snap.cityPair.stops[0] ?? null, null]
  );
  const [stopQueries, setStopQueries] = useState<string[]>(() =>
    snap.cityPair.stops.length >= 2
      ? snap.cityPair.stops.map((s) => s.name)
      : [snap.cityPair.stops[0]?.name ?? '', '']
  );
  const [activeStopIdx, setActiveStopIdx] = useState(0);
  const [telemetryExpanded, setTelemetryExpanded] = useState(false);
  const [stripMinimized, setStripMinimized] = useState(false);
  const [barMinimized, setBarMinimized] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const jumpContainerRef = useRef<HTMLDivElement>(null);
  const {
    setPanelRef: setPairPanelRef,
    dragStyle: pairDragStyle,
    isDragging: pairDragging,
    hasMoved: pairHasMoved,
    resetPosition: resetPairPosition,
    dragHandleProps: pairDragHandleProps,
  } = useDraggablePanel({ disabled: !pairOpen });

  const allEndpoints = useMemo<CityPairEndpoint[]>(() => {
    const places = buildAllPlaces();
    return places
      .filter((p) => p.type !== 'tr')
      .map((p) => ({
        id: p.id,
        name: p.name,
        lat: p.lat,
        lon: p.lon,
        meta: p.category,
      }));
  }, []);

  const filteredPairEndpoints = useMemo(() => {
    const raw = stopQueries[activeStopIdx] ?? '';
    const activeName = draftStops[activeStopIdx]?.name ?? '';
    const effective = raw === activeName ? '' : raw;
    const q = effective.trim().toLowerCase();
    if (!q) return allEndpoints.slice(0, 40);
    return allEndpoints
      .filter(
        (ep) =>
          ep.name.toLowerCase().includes(q) ||
          (ep.meta ?? '').toLowerCase().includes(q)
      )
      .slice(0, 48);
  }, [allEndpoints, activeStopIdx, stopQueries, draftStops]);

  const allPlaces = useMemo<SearchPlaceItem[]>(() => {
    const list: SearchPlaceItem[] = [];
    for (const site of LIDAR_ARCHAEOLOGY_SITES) {
      list.push({
        id: site.id,
        name: site.name,
        group: 'LiDAR Archaeology',
        meta: `Survey ${site.surveyYear}`,
      });
    }
    for (const [name, , , alt] of PEAKS) {
      list.push({
        id: `pk:${name}`,
        name,
        group: 'Mountain Peaks',
        meta: `${alt.toLocaleString('en-US')} m`,
      });
    }
    for (const [continent, cities] of Object.entries(CITIES_BY_CONTINENT) as Array<
      [string, Array<[string, number, number]>]
    >) {
      for (const [name] of cities) {
        list.push({
          id: `city:${continent}:${name}`,
          name,
          group: continent === 'Antarctica' ? 'Antarctica' : `${continent} Cities`,
          meta: continent,
        });
      }
    }
    for (const [name, , , alt] of TRENCHES) {
      list.push({
        id: `tr:${name}`,
        name,
        group: 'Ocean Trenches',
        meta: `${alt.toLocaleString('en-US')} m`,
      });
    }
    return list;
  }, []);

  const filteredPlaces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allPlaces.slice(0, 48);
    return allPlaces
      .filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q) ||
          item.meta.toLowerCase().includes(q)
      )
      .slice(0, 60);
  }, [allPlaces, searchQuery]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPairOpen(false);
        setJumpOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (jumpOpen) setJumpOpen(false);
        if (pairOpen) setPairOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [jumpOpen, pairOpen]);

  useEffect(() => {
    if (jumpOpen) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    } else {
      setSearchQuery('');
    }
  }, [jumpOpen]);

  useEffect(() => {
    if (!jumpOpen && !pairOpen) return;
    const handleOutside = (e: PointerEvent) => {
      if (jumpContainerRef.current && !jumpContainerRef.current.contains(e.target as Node)) {
        setJumpOpen(false);
        setPairOpen(false);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [jumpOpen, pairOpen]);

  useEffect(() => {
    const stops = snap.cityPair.stops;
    if (stops.length === 0) {
      return;
    }
    if (stops.length === 1) {
      setDraftStops([stops[0], null]);
      setStopQueries([stops[0].name, '']);
      setActiveStopIdx(1);
    } else {
      setDraftStops(stops);
      setStopQueries(stops.map((s) => s.name));
    }
  }, [snap.cityPair.stops]);

  const utcFmt = formatSimUtc(snap.simTimeMs);
  const groundRounded = Math.round(snap.obsGroundAlt);
  const localSolar = formatLocalSolarTime(snap.simTimeMs, snap.obsLon);
  const dayState = shortDaylightLabel(snap.obsSunAlt, snap.obsSunDayMin, snap.obsSunDayMax);
  const poleDistKm = Math.round(((90 - snap.obsLat) / 180) * Math.PI * EARTH_RADIUS_KM);
  const latStr = `${Math.abs(snap.obsLat).toFixed(2)}°${snap.obsLat >= 0 ? 'N' : 'S'}`;
  const lonStr = `${Math.abs(snap.obsLon).toFixed(2)}°${snap.obsLon >= 0 ? 'E' : 'W'}`;
  const isWalking = snap.agl <= 50;
  const wx = snap.obsWeather;
  const wxCondition = shortWeatherCondition(wx, snap.obsSunAlt);
  const normFlipDeg = ((snap.flipDeg % 360) + 360) % 360;
  const isFlipped = normFlipDeg > 90 && normFlipDeg < 270;

  const blurOnDone = (e: React.SyntheticEvent<HTMLElement>) => {
    (e.currentTarget as HTMLElement).blur();
  };

  const applyDraftStops = (nextDraft: Array<CityPairEndpoint | null>) => {
    const concrete = nextDraft.filter((s): s is CityPairEndpoint => s !== null);
    if (concrete.length >= 2) {
      if (onSetCityPairStops) {
        onSetCityPairStops(concrete);
      } else {
        onSelectCityPair?.(concrete[0], concrete[concrete.length - 1]);
      }
    }
  };

  const pickEndpoint = (ep: CityPairEndpoint) => {
    const nextDraft = [...draftStops];
    const nextQueries = [...stopQueries];
    while (nextDraft.length <= activeStopIdx) nextDraft.push(null);
    while (nextQueries.length <= activeStopIdx) nextQueries.push('');
    nextDraft[activeStopIdx] = ep;
    nextQueries[activeStopIdx] = ep.name;
    setDraftStops(nextDraft);
    setStopQueries(nextQueries);

    const nextEmpty = nextDraft.findIndex((s, i) => i > activeStopIdx && s === null);
    if (nextEmpty !== -1) {
      setActiveStopIdx(nextEmpty);
    } else if (activeStopIdx + 1 < nextDraft.length) {
      setActiveStopIdx(activeStopIdx + 1);
    }
    applyDraftStops(nextDraft);
  };

  const handleAddDestinationSlot = () => {
    const nextDraft = [...draftStops, null];
    const nextQueries = [...stopQueries, ''];
    setDraftStops(nextDraft);
    setStopQueries(nextQueries);
    setActiveStopIdx(nextDraft.length - 1);
  };

  const handleRemoveStopSlot = (idx: number) => {
    if (draftStops.length <= 2) {
      const nextDraft = [...draftStops];
      const nextQueries = [...stopQueries];
      nextDraft[idx] = null;
      nextQueries[idx] = '';
      setDraftStops(nextDraft);
      setStopQueries(nextQueries);
      setActiveStopIdx(idx);
      const concrete = nextDraft.filter((s): s is CityPairEndpoint => s !== null);
      if (concrete.length < 2) {
        onClearCityPair?.();
      }
      return;
    }
    const nextDraft = draftStops.filter((_, i) => i !== idx);
    const nextQueries = stopQueries.filter((_, i) => i !== idx);
    setDraftStops(nextDraft);
    setStopQueries(nextQueries);
    setActiveStopIdx((prev) => Math.max(0, Math.min(prev, nextDraft.length - 1)));
    const concrete = nextDraft.filter((s): s is CityPairEndpoint => s !== null);
    if (concrete.length >= 2) {
      onSetCityPairStops?.(concrete);
    } else {
      onClearCityPair?.();
    }
  };

  const quickLosAngelesTokyo = () => {
    const la =
      allEndpoints.find((e) => e.name === 'Los Angeles') ?? {
        id: 'city:North America:Los Angeles',
        name: 'Los Angeles',
        lat: 34.05,
        lon: -118.24,
        meta: 'North America',
      };
    const tyo =
      allEndpoints.find((e) => e.name === 'Tokyo') ?? {
        id: 'city:Asia:Tokyo',
        name: 'Tokyo',
        lat: 35.69,
        lon: 139.69,
        meta: 'Asia',
      };
    setDraftStops([la, tyo]);
    setStopQueries([la.name, tyo.name]);
    setActiveStopIdx(1);
    if (onSetCityPairStops) {
      onSetCityPairStops([la, tyo]);
    } else {
      onSelectCityPair?.(la, tyo);
    }
    setPairOpen(false);
  };

  const renderFullscreenBtn = (standalone = false) =>
    onToggleFullscreen ? (
      <button
        type="button"
        title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
        aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
        onClick={(e) => {
          onToggleFullscreen();
          blurOnDone(e);
        }}
        onPointerDown={(e) => e.stopPropagation()}
        className={
          standalone
            ? `fixed top-2 left-2 z-40 inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1 rounded-xl border shadow-xl text-xs font-semibold cursor-pointer pointer-events-auto transition-colors ${
                isFullscreen
                  ? 'bg-amber-500 text-slate-950 border-amber-300'
                  : 'bg-[#0a101d]/94 border-slate-400/28 text-slate-100 hover:border-sky-400/60 hover:text-sky-200'
              }`
            : `inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isFullscreen
                  ? 'text-amber-300 hover:text-amber-200'
                  : 'text-slate-200 hover:text-sky-300'
              }`
        }
      >
        {isFullscreen ? (
          <Minimize2 className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Maximize2 className="w-3.5 h-3.5 shrink-0" />
        )}
        <span className={standalone ? 'inline' : 'hidden xl:inline'}>
          {isFullscreen ? 'Exit FS' : 'Fullscreen'}
        </span>
      </button>
    ) : null;

  if (!visible) {
    return (
      <>
        {renderFullscreenBtn(true)}
        <div className="fixed top-2 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1.5 pointer-events-none">
          <button
            type="button"
            title="Restore Top Info, Views & Inspect Bar"
            onClick={(e) => {
              setBarMinimized(false);
              onShow();
              blurOnDone(e);
            }}
            onPointerDown={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-2 min-h-[36px] px-3 py-1 bg-[#0a101d]/94 border border-slate-400/25 rounded-xl text-[11px] text-slate-200 hover:border-sky-400/60 shadow-lg pointer-events-auto cursor-pointer whitespace-nowrap max-w-[calc(100vw-16px)]"
          >
            <LighthouseIcon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="text-amber-200 font-semibold truncate max-w-[110px]">
              {snap.obsLocationLabel}
            </span>
            <span className="text-slate-400">·</span>
            <span className="text-sky-200 font-medium">Show Bar</span>
            <ChevronDown className="w-3.5 h-3.5 text-sky-300 shrink-0" />
          </button>
          <RulerHud
            ruler={snap.ruler}
            onUndo={onUndoRuler}
            onFinishPlacing={onFinishRulerPlacing}
            onClear={onClearRuler}
          />
        </div>
      </>
    );
  }

  if (barMinimized) {
    return (
      <>
        {renderFullscreenBtn(true)}
        <div className="fixed top-2 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1.5 pointer-events-none">
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1.5 min-h-[38px] pl-3 pr-1.5 py-1 bg-[#0a101d]/94 border border-slate-400/28 rounded-xl text-[11px] text-slate-200 shadow-lg pointer-events-auto whitespace-nowrap max-w-[calc(100vw-16px)]"
          >
          <LighthouseIcon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="text-amber-200 font-semibold truncate max-w-[110px]">
            {snap.obsLocationLabel}
          </span>
          <span className="font-mono-tabular text-sky-200">
            {groundRounded.toLocaleString('en-US')} m
          </span>
          {wx.tempC !== null && (
            <span className="inline-flex items-center gap-1 font-mono-tabular text-white">
              {renderWeatherIcon(wx, snap.obsSunAlt, 'w-3.5 h-3.5')}
              {wx.tempC.toFixed(0)}°C
            </span>
          )}
          <span className="font-mono-tabular text-emerald-300 hidden sm:inline">
            {localSolar} · {dayState.short}
          </span>
          <button
            type="button"
            title="Expand Top Bar, Views & Inspect"
            aria-label="Expand Top Bar"
            onClick={(e) => {
              setBarMinimized(false);
              blurOnDone(e);
            }}
            className="p-1 rounded-full bg-slate-800/85 hover:bg-slate-700 text-sky-300 border border-slate-600/60 cursor-pointer shrink-0"
          >
            <Maximize2 className="w-3 h-3" />
          </button>
          <button
            type="button"
            title="Close Top Bar"
            aria-label="Close Top Bar"
            onClick={(e) => {
              onHide();
              blurOnDone(e);
            }}
            className="p-1 rounded-full bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer shrink-0"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
        <RulerHud
          ruler={snap.ruler}
          onUndo={onUndoRuler}
          onFinishPlacing={onFinishRulerPlacing}
          onClear={onClearRuler}
        />
      </div>
      </>
    );
  }

  return (
    <header className="fixed top-2 left-2 right-2 z-30 flex flex-col items-stretch gap-1 pointer-events-none">
      {/* Row 1: Jump/Projection on Left + Compact Observatory Telemetry Strip on Right */}
      <div className="w-full flex flex-wrap items-center justify-between gap-1.5">
        {/* Top-Left Brand + Searchable Quick Jump + GPS */}
        <div
          ref={jumpContainerRef}
          className="relative flex flex-col items-start pointer-events-auto"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[38px] bg-[#0a101d]/94 border border-slate-400/22 rounded-xl shadow-xl max-w-[calc(100vw-16px)]">
            {onToggleFullscreen && (
              <>
                {renderFullscreenBtn(false)}
                <span aria-hidden="true" className="w-px h-3.5 bg-slate-700/80 shrink-0" />
              </>
            )}

            <button
              type="button"
              title={snap.globeMode ? 'Switch to Flat Earth plane view' : 'Switch to 3D Globus view'}
              onClick={(e) => {
                onToggleGlobe();
                blurOnDone(e);
              }}
              className="inline-flex items-center gap-1 text-xs font-bold tracking-tight text-slate-100 hover:text-emerald-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe2
                className={`w-3.5 h-3.5 shrink-0 ${snap.globeMode ? 'text-indigo-400' : 'text-emerald-400'}`}
              />
              <span className="hidden sm:inline">
                {snap.globeMode ? 'Earth plane view' : 'Globus view'}
              </span>
              <span className="sm:hidden">
                {snap.globeMode ? 'Earth plane' : 'Globus'}
              </span>
            </button>

            <span aria-hidden="true" className="w-px h-3.5 bg-slate-700/80 shrink-0" />

            <button
              type="button"
              onClick={(e) => {
                setPairOpen(false);
                setJumpOpen((p) => !p);
                blurOnDone(e);
              }}
              className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 hover:text-white cursor-pointer min-w-0"
            >
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate max-w-[64px] sm:max-w-[110px]">Jump…</span>
              <kbd className="hidden lg:inline-block px-1 py-0.5 text-[9.5px] font-mono-tabular text-sky-300 bg-slate-800/90 border border-slate-700/70 rounded shrink-0">
                ⌘K
              </kbd>
            </button>

            {(onSelectCityPair || onSetCityPairStops) && (
              <>
                <span aria-hidden="true" className="w-px h-3.5 bg-slate-700/80 shrink-0" />
                {/* Compact mobile button */}
                <button
                  type="button"
                  title="Draw a custom multi-stop route, add destinations, and fly along the path"
                  onClick={(e) => {
                    setJumpOpen(false);
                    setPairOpen((p) => !p);
                    blurOnDone(e);
                  }}
                  className={`md:hidden inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer min-w-0 whitespace-nowrap ${
                    snap.cityPair.stops.length >= 2
                      ? 'text-cyan-200 hover:text-cyan-100'
                      : 'text-slate-300 hover:text-cyan-200'
                  }`}
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="truncate max-w-[110px]">
                    {snap.cityPair.stops.length >= 2
                      ? `${snap.cityPair.stops[0].name} → ${
                          snap.cityPair.stops[snap.cityPair.stops.length - 1].name
                        }${snap.cityPair.stops.length > 2 ? ` (${snap.cityPair.stops.length})` : ''}`
                      : 'From → To'}
                  </span>
                </button>

                {/* Desktop horizontal inline From ↔ To box */}
                <div className="hidden md:inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-slate-900/85 border border-slate-700/70">
                  <input
                    type="text"
                    aria-label="Origin city (From)"
                    value={stopQueries[0] ?? ''}
                    onFocus={() => {
                      setJumpOpen(false);
                      setActiveStopIdx(0);
                      setPairOpen(true);
                    }}
                    onChange={(e) => {
                      setJumpOpen(false);
                      setActiveStopIdx(0);
                      setPairOpen(true);
                      const val = e.target.value;
                      setStopQueries((prev) => {
                        const next = prev.length >= 2 ? [...prev] : [val, ''];
                        next[0] = val;
                        return next;
                      });
                    }}
                    placeholder="From…"
                    className="w-[74px] xl:w-[92px] bg-transparent text-[11px] text-emerald-200 placeholder:text-slate-400 focus:outline-none truncate"
                  />
                  <button
                    type="button"
                    title="Swap From & To / open path drawer"
                    onClick={(e) => {
                      setJumpOpen(false);
                      if (draftStops[0] || draftStops[draftStops.length - 1]) {
                        const revDraft = [...draftStops].reverse();
                        const revQueries = [...stopQueries].reverse();
                        setDraftStops(revDraft);
                        setStopQueries(revQueries);
                        applyDraftStops(revDraft);
                      } else {
                        setPairOpen((p) => !p);
                      }
                      blurOnDone(e);
                    }}
                    className="p-0.5 rounded text-cyan-400 hover:text-cyan-200 hover:bg-slate-800 cursor-pointer shrink-0"
                  >
                    <ArrowLeftRight className="w-3 h-3" />
                  </button>
                  <input
                    type="text"
                    aria-label="Destination city (To)"
                    value={stopQueries[stopQueries.length - 1] ?? ''}
                    onFocus={() => {
                      setJumpOpen(false);
                      setActiveStopIdx(Math.max(1, draftStops.length - 1));
                      setPairOpen(true);
                    }}
                    onChange={(e) => {
                      const targetIdx = Math.max(1, draftStops.length - 1);
                      setJumpOpen(false);
                      setActiveStopIdx(targetIdx);
                      setPairOpen(true);
                      const val = e.target.value;
                      setStopQueries((prev) => {
                        const next = [...prev];
                        while (next.length <= targetIdx) next.push('');
                        next[targetIdx] = val;
                        return next;
                      });
                    }}
                    placeholder="To…"
                    className="w-[74px] xl:w-[92px] bg-transparent text-[11px] text-sky-200 placeholder:text-slate-400 focus:outline-none truncate"
                  />
                  <button
                    type="button"
                    title="More path options, Via stops & Draw on Map"
                    onClick={(e) => {
                      setJumpOpen(false);
                      setPairOpen((p) => !p);
                      blurOnDone(e);
                    }}
                    className={`p-0.5 rounded cursor-pointer shrink-0 ${
                      pairOpen ? 'text-cyan-300 bg-slate-800' : 'text-slate-400 hover:text-cyan-200'
                    }`}
                  >
                    <ChevronDown className="w-3 h-3" />
                  </button>
                </div>
                {snap.cityPair.drawOnMapMode && onSetCityPairDrawMode && (
                  <button
                    type="button"
                    title="Tap anywhere on Earth to add destinations — click Done when finished"
                    onClick={(e) => {
                      onSetCityPairDrawMode(false);
                      blurOnDone(e);
                    }}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-500/90 hover:bg-amber-400 text-slate-950 font-bold text-[10px] cursor-pointer shrink-0 animate-pulse"
                  >
                    <MapPin className="w-3 h-3" />
                    <span>Tap Map ({snap.cityPair.stops.length}) · Done</span>
                  </button>
                )}
                {snap.cityPair.stops.length >= 2 && onStartCityPairFlight && (
                  <button
                    type="button"
                    title="Fly along your drawn path and explore Earth & the sky"
                    onClick={(e) => {
                      setPairOpen(false);
                      onStartCityPairFlight();
                      blurOnDone(e);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-cyan-400 to-sky-500 hover:from-cyan-300 hover:to-sky-400 text-slate-950 font-bold text-[10.5px] cursor-pointer shrink-0 shadow"
                  >
                    <Play className="w-2.5 h-2.5 fill-current" />
                    <span>Fly</span>
                  </button>
                )}
                {snap.cityPair.stops.length >= 1 && onClearCityPair && (
                  <button
                    type="button"
                    title="Clear route stops & beacons"
                    aria-label="Clear city pair route"
                    onClick={(e) => {
                      onClearCityPair();
                      setDraftStops([null, null]);
                      setStopQueries(['', '']);
                      setActiveStopIdx(0);
                      blurOnDone(e);
                    }}
                    className="p-0.5 rounded-full text-slate-400 hover:text-rose-300 hover:bg-slate-800/80 cursor-pointer shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </>
            )}

            {onUseMyGps && (
              <button
                type="button"
                disabled={gpsBusy}
                title="Jump to my real GPS location (28 m Ground HD)"
                onClick={(e) => {
                  onUseMyGps();
                  blurOnDone(e);
                }}
                className="p-1.5 rounded-full bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/45 text-emerald-300 cursor-pointer shrink-0 disabled:opacity-60"
              >
                <LocateFixed className={`w-3 h-3 ${gpsBusy ? 'animate-spin' : ''}`} />
              </button>
            )}

            <PWAInstallButton compact />
          </div>

          {/* Searchable Quick-Jump Dropdown */}
          {jumpOpen && (
            <div className="mt-1.5 w-[min(320px,calc(100vw-20px))] bg-[#0a101d]/96 border border-slate-400/25 rounded-2xl shadow-2xl overflow-hidden text-xs">
              <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-700/60">
                <Search className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search cities, peaks, LiDAR sites, trenches…"
                  className="w-full bg-transparent text-slate-100 placeholder:text-slate-500 text-xs focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Close quick jump"
                  onClick={() => setJumpOpen(false)}
                  className="p-1 rounded bg-rose-600/90 hover:bg-rose-500 text-white cursor-pointer shrink-0"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>

              {onUseMyGps && (
                <div className="px-2 pt-2">
                  <button
                    type="button"
                    disabled={gpsBusy}
                    onClick={() => {
                      onUseMyGps();
                      setJumpOpen(false);
                    }}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-400/45 text-emerald-200 font-semibold text-[11px] cursor-pointer disabled:opacity-60"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <LocateFixed className={`w-3.5 h-3.5 ${gpsBusy ? 'animate-spin' : ''}`} />
                      {gpsBusy ? 'Locating GPS…' : 'My Current GPS Location (Ground HD)'}
                    </span>
                    <span className="text-[10px] font-mono-tabular text-emerald-300">28m</span>
                  </button>
                </div>
              )}

              <div className="max-h-[290px] overflow-y-auto drawer-scroll p-1.5 space-y-0.5">
                {filteredPlaces.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectPlace(item.id);
                      setJumpOpen(false);
                    }}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-800/85 text-left cursor-pointer transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-slate-100 truncate">{item.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">{item.group}</div>
                    </div>
                    <span className="text-[10px] font-mono-tabular text-amber-300 shrink-0">
                      {item.meta}
                    </span>
                  </button>
                ))}
                {filteredPlaces.length === 0 && (
                  <div className="py-4 text-center text-[11px] text-slate-400">
                    No matching locations found.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Multi-Stop Path Drawer, Add Destination & Sky Flight Launcher */}
          {pairOpen && (onSelectCityPair || onSetCityPairStops) && (() => {
            const concreteStops = draftStops.filter((s): s is CityPairEndpoint => s !== null);
            const activeRole =
              activeStopIdx === 0
                ? 'Origin (From)'
                : activeStopIdx === draftStops.length - 1
                  ? 'Final Destination (To)'
                  : `Stop ${activeStopIdx + 1} (Via)`;

            return (
              <div
                ref={setPairPanelRef}
                style={pairDragStyle}
                className={`mt-1.5 w-[min(440px,calc(100vw-20px))] bg-[#0a101d]/96 border border-cyan-400/35 rounded-2xl shadow-2xl overflow-hidden text-xs ${
                  pairDragging ? 'ring-1 ring-cyan-400/60' : ''
                }`}
              >
                <div
                  {...pairDragHandleProps}
                  className="flex items-center justify-between px-3 py-2 border-b border-slate-700/60 cursor-grab active:cursor-grabbing select-none"
                >
                  <div className="inline-flex items-center gap-1.5 font-bold text-cyan-200 min-w-0">
                    <GripHorizontal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <LighthouseIcon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span className="truncate">Custom Path · Drag to Move</span>
                  </div>
                  <div className="inline-flex items-center gap-1 shrink-0">
                    {pairHasMoved && (
                      <button
                        type="button"
                        title="Snap panel back to toolbar"
                        onClick={resetPairPosition}
                        className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-slate-300 text-[10px] cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={quickLosAngelesTokyo}
                      className="px-2 py-0.5 rounded bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/45 text-cyan-200 text-[10px] font-semibold cursor-pointer"
                    >
                      LA → Tokyo
                    </button>
                    <button
                      type="button"
                      aria-label="Close Custom Path search"
                      onClick={() => setPairOpen(false)}
                      className="p-1 rounded bg-rose-600/90 hover:bg-rose-500 text-white cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div className="p-2.5 space-y-2 border-b border-slate-700/60">
                  <div className="flex items-center gap-1.5">
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[156px] overflow-y-auto drawer-scroll pr-0.5">
                      {draftStops.map((stop, idx) => {
                        const isFirst = idx === 0;
                        const isLast = idx === draftStops.length - 1;
                        const badgeText = isFirst ? 'From' : isLast ? 'To' : `Via ${idx + 1}`;
                        const badgeColor = isFirst
                          ? 'text-emerald-300'
                          : isLast
                            ? 'text-sky-300'
                            : 'text-amber-300';
                        const borderClass =
                          activeStopIdx === idx
                            ? isFirst
                              ? 'bg-slate-900 border-emerald-400/75'
                              : isLast
                                ? 'bg-slate-900 border-sky-400/75'
                                : 'bg-slate-900 border-amber-400/75'
                            : 'bg-slate-900/70 border-slate-700/70';

                        return (
                          <div
                            key={idx}
                            className={`flex items-center gap-1.5 px-2 py-1.5 rounded-xl border ${borderClass}`}
                          >
                            <span className={`text-[9.5px] font-bold uppercase w-8 shrink-0 ${badgeColor}`}>
                              {badgeText}
                            </span>
                            <input
                              type="text"
                              value={stopQueries[idx] ?? ''}
                              onFocus={() => setActiveStopIdx(idx)}
                              onChange={(e) => {
                                setActiveStopIdx(idx);
                                const val = e.target.value;
                                setStopQueries((prev) => {
                                  const next = [...prev];
                                  next[idx] = val;
                                  return next;
                                });
                              }}
                              placeholder={stop ? stop.name : `Pick ${badgeText}…`}
                              className="w-full bg-transparent text-slate-100 placeholder:text-slate-400 text-[11px] focus:outline-none min-w-0"
                            />
                            {(draftStops.length > 2 || stop !== null) && (
                              <button
                                type="button"
                                title="Remove stop"
                                aria-label={`Remove ${badgeText}`}
                                onClick={() => handleRemoveStopSlot(idx)}
                                className="p-0.5 rounded text-slate-400 hover:text-rose-300 cursor-pointer shrink-0"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      title="Reverse stop order"
                      onClick={() => {
                        const revDraft = [...draftStops].reverse();
                        const revQueries = [...stopQueries].reverse();
                        setDraftStops(revDraft);
                        setStopQueries(revQueries);
                        applyDraftStops(revDraft);
                      }}
                      className="p-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-cyan-200 cursor-pointer shrink-0"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* + Add Destination & Draw on Map */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleAddDestinationSlot}
                      className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-amber-200 font-semibold text-[11px] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Destination</span>
                    </button>
                    {onSetCityPairDrawMode && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextDraw = !snap.cityPair.drawOnMapMode;
                          onSetCityPairDrawMode(nextDraw);
                          if (nextDraw) setPairOpen(false);
                        }}
                        className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl border font-semibold text-[11px] cursor-pointer transition-colors ${
                          snap.cityPair.drawOnMapMode
                            ? 'bg-amber-500 text-slate-950 border-amber-300'
                            : 'bg-slate-800 hover:bg-slate-700 border-amber-400/50 text-amber-200'
                        }`}
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{snap.cityPair.drawOnMapMode ? 'Drawing on Map…' : 'Draw on Map'}</span>
                      </button>
                    )}
                  </div>

                  {/* Fly Route + Frame Path + Clear */}
                  <div className="flex items-center gap-1.5">
                    {onStartCityPairFlight && (
                      <button
                        type="button"
                        disabled={concreteStops.length < 2}
                        onClick={() => {
                          applyDraftStops(draftStops);
                          onStartCityPairFlight();
                          setPairOpen(false);
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 hover:from-cyan-300 hover:to-sky-400 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-[11px] cursor-pointer disabled:cursor-not-allowed shadow transition-colors"
                      >
                        <Plane className="w-3.5 h-3.5" />
                        <span>Fly Route &amp; Explore Sky</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={concreteStops.length < 2}
                      onClick={() => {
                        applyDraftStops(draftStops);
                        setPairOpen(false);
                      }}
                      className="py-1.5 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-45 border border-cyan-400/50 text-cyan-200 font-semibold text-[11px] cursor-pointer disabled:cursor-not-allowed"
                    >
                      Frame
                    </button>
                    {snap.cityPair.stops.length >= 1 && onClearCityPair && (
                      <button
                        type="button"
                        onClick={() => {
                          onClearCityPair();
                          setDraftStops([null, null]);
                          setStopQueries(['', '']);
                          setActiveStopIdx(0);
                        }}
                        className="py-1.5 px-2.5 rounded-xl bg-slate-800 hover:bg-rose-900/70 border border-slate-600/60 text-rose-200 text-[11px] font-semibold cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  {snap.cityPair.greatCircleKm !== null && snap.cityPair.flatDiskKm !== null && (
                    <div className="flex items-center justify-between text-[10.5px] font-mono-tabular px-2 py-1 rounded-lg bg-slate-900/90 border border-slate-700/60 text-slate-300">
                      <span>Globe GC: <strong className="text-sky-300">{snap.cityPair.greatCircleKm.toLocaleString('en-US')} km</strong></span>
                      <span>Flat Chord: <strong className="text-amber-300">{snap.cityPair.flatDiskKm.toLocaleString('en-US')} km</strong></span>
                    </div>
                  )}
                </div>

                <div className="px-3 py-1 bg-slate-900/80 text-[10px] font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-800">
                  Select {activeRole} City
                </div>
                <div className="max-h-[195px] overflow-y-auto drawer-scroll p-1.5 space-y-0.5">
                  {filteredPairEndpoints.map((ep) => (
                    <button
                      key={ep.id}
                      type="button"
                      onClick={() => pickEndpoint(ep)}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-800/90 text-left cursor-pointer transition-colors"
                    >
                      <span className="font-medium text-slate-100 truncate">{ep.name}</span>
                      <span className="text-[10px] text-slate-400 shrink-0">{ep.meta}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>

        {/* Top-Right Compact Telemetry Panel: Location · Weather Icon & Temp · Time & Day/Night · NPC Elev & Coords · Minus + Red X */}
        <div
          className="relative flex flex-col items-end pointer-events-auto ml-auto"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 min-h-[38px] bg-[#0a101d]/94 border border-slate-400/22 rounded-xl shadow-xl max-w-[calc(100vw-16px)] text-[11px]">
            {/* Location + Lighthouse toggle */}
            <button
              type="button"
              title={
                snap.eyeView
                  ? 'Lighthouse View Active — click to switch to orbit'
                  : 'Click to enter Lighthouse View at this location'
              }
              onClick={(e) => {
                onToggleEyeView();
                blurOnDone(e);
              }}
              className="inline-flex items-center gap-1 min-w-0 cursor-pointer group whitespace-nowrap shrink-0"
            >
              <LighthouseIcon
                className={`w-3.5 h-3.5 shrink-0 ${snap.eyeView ? 'text-emerald-300' : 'text-amber-300'}`}
              />
              <span
                className={`font-bold text-xs truncate max-w-[92px] sm:max-w-[140px] ${
                  snap.eyeView
                    ? 'text-emerald-200 group-hover:text-emerald-100'
                    : 'text-amber-200 group-hover:text-amber-100'
                }`}
              >
                {snap.obsLocationLabel}
              </span>
            </button>

            <span aria-hidden="true" className="text-slate-600 select-none">·</span>

            {/* Weather Icon + Condition + Temperature (Off at startup until clicked) */}
            <button
              type="button"
              onClick={(e) => {
                onTogglePointWeather();
                blurOnDone(e);
              }}
              title={
                wx.status === 'idle'
                  ? 'Weather telemetry is off — click to turn live point weather On'
                  : `${wx.wmoLabel}${wx.cloudTotalPct !== null ? ` · Clouds ${Math.round(wx.cloudTotalPct)}%` : ''}${wx.windKmh !== null ? ` · Wind ${Math.round(wx.windKmh)} km/h` : ''} — click to turn weather Off`
              }
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full font-mono-tabular whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                wx.status === 'idle'
                  ? 'text-slate-400 hover:text-sky-200 hover:bg-slate-800/75'
                  : 'text-slate-100 hover:bg-slate-800/75'
              }`}
            >
              {renderWeatherIcon(wx, snap.obsSunAlt, 'w-3.5 h-3.5')}
              <span className={wx.status === 'idle' ? 'text-[10.5px] text-slate-400' : 'hidden sm:inline text-slate-300'}>
                {wxCondition}
              </span>
              {wx.tempC !== null && (
                <span className="font-semibold text-white">{wx.tempC.toFixed(0)}°C</span>
              )}
              {wx.windKmh !== null && wx.windDirDeg !== null && (
                <span className="hidden xl:inline text-slate-400">
                  {Math.round(wx.windKmh)} km/h {degToCompass(wx.windDirDeg)}
                </span>
              )}
            </button>

            <span aria-hidden="true" className="text-slate-600 select-none">·</span>

            {/* Local Time & Day / Night Status */}
            <span
              title={`Local solar time · ${dayState.full} (Sun alt ${snap.obsSunAlt.toFixed(0)}°)`}
              className="inline-flex items-center gap-1 font-mono-tabular whitespace-nowrap shrink-0"
            >
              {dayState.isNight ? (
                <Moon className="w-3 h-3 text-indigo-300 shrink-0" />
              ) : (
                <Sun className="w-3 h-3 text-amber-300 shrink-0" />
              )}
              <span className="text-slate-100 font-semibold">{localSolar}</span>
              <span
                className={`hidden md:inline ${dayState.isNight ? 'text-indigo-200' : 'text-amber-200'}`}
              >
                {dayState.short}
              </span>
            </span>

            <span aria-hidden="true" className="text-slate-600 select-none">·</span>

            {/* Lighthouse NPC Ground Elevation, AGL & Coordinates */}
            <span
              title={`Lighthouse NPC Position: ${latStr}, ${lonStr} · Ground ${groundRounded.toLocaleString('en-US')} m · View Height ${isWalking ? 'Walk 0m' : `+${formatAglDistance(snap.agl)}`}`}
              className="inline-flex items-center gap-1 font-mono-tabular whitespace-nowrap shrink-0"
            >
              <span className="text-sky-200 font-semibold">
                {groundRounded.toLocaleString('en-US')}m
              </span>
              <span className={isWalking ? 'text-emerald-300 font-semibold' : 'text-amber-200'}>
                {isWalking ? '0m' : `+${formatAglDistance(snap.agl)}`}
              </span>
              <span className="hidden lg:inline text-slate-400">
                {latStr} {lonStr}
              </span>
            </span>

            <button
              type="button"
              title={telemetryExpanded ? 'Hide extra telemetry' : 'Full weather, solar & NPC telemetry'}
              onClick={(e) => {
                setTelemetryExpanded((p) => !p);
                blurOnDone(e);
              }}
              className="p-1 rounded-full hover:bg-slate-800 text-slate-300 cursor-pointer shrink-0"
            >
              {telemetryExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              title="Minimize Top Bar"
              aria-label="Minimize Top Bar"
              onClick={(e) => {
                setBarMinimized(true);
                blurOnDone(e);
              }}
              className="p-1 rounded-full bg-slate-800/90 hover:bg-slate-700 border border-slate-500/60 text-slate-200 cursor-pointer shrink-0 transition-colors"
            >
              <Minus className="w-3 h-3" />
            </button>

            <button
              type="button"
              title="Close Top Bar"
              aria-label="Close Top Bar"
              onClick={(e) => {
                onHide();
                blurOnDone(e);
              }}
              className="p-1 rounded-full bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          </div>

          {/* Expanded Telemetry Details Card */}
          {telemetryExpanded && (
            <div className="mt-1.5 w-[min(340px,calc(100vw-20px))] bg-[#0a101d]/96 border border-slate-400/25 rounded-2xl p-3 shadow-2xl space-y-2 text-[11px] text-slate-300 z-40">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 font-bold text-sm text-amber-200 truncate">
                  {renderWeatherIcon(wx, snap.obsSunAlt, 'w-4 h-4')}
                  <span className="truncate">{snap.obsLocationLabel}</span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    onToggleEyeView();
                    blurOnDone(e);
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer shrink-0 ${
                    snap.eyeView
                      ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                      : 'bg-amber-500/20 text-amber-200 border-amber-400/55 hover:bg-amber-500/35'
                  }`}
                >
                  <LighthouseIcon className="w-3.5 h-3.5" />
                  {snap.eyeView ? 'Lighthouse On' : 'Lighthouse View'}
                </button>
              </div>

              <div className="text-[11px] text-slate-200 flex items-center justify-between gap-2 pb-1.5 border-b border-slate-700/50">
                <span>
                  {wx.wmoLabel}
                  {wx.cloudTotalPct !== null ? ` · ${Math.round(wx.cloudTotalPct)}% cloud` : ''}
                </span>
                <div className="inline-flex items-center gap-1.5 shrink-0">
                  {wx.tempC !== null && (
                    <span className="font-mono-tabular font-semibold text-white">
                      {wx.tempC.toFixed(1)}°C
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      onTogglePointWeather();
                      blurOnDone(e);
                    }}
                    className={`px-2 py-0.5 rounded border text-[10px] font-semibold cursor-pointer ${
                      wx.status === 'idle'
                        ? 'bg-sky-600/80 border-sky-400 text-white'
                        : 'bg-slate-800 border-slate-600 text-slate-300 hover:border-rose-400'
                    }`}
                  >
                    {wx.status === 'idle' ? 'Turn Wx On' : 'Wx Off'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5 font-mono-tabular text-[10.5px]">
                <div className="inline-flex items-center gap-1">
                  <Mountain className="w-3 h-3 text-sky-300 shrink-0" />
                  <span>Ground {groundRounded.toLocaleString('en-US')} m</span>
                </div>
                <div className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3 text-amber-300 shrink-0" />
                  <span>{localSolar} · {dayState.full}</span>
                </div>
                {wx.windKmh !== null && wx.windDirDeg !== null && (
                  <div className="inline-flex items-center gap-1">
                    <Wind className="w-3 h-3 text-sky-300 shrink-0" />
                    <span>{Math.round(wx.windKmh)} km/h {degToCompass(wx.windDirDeg)}</span>
                  </div>
                )}
                {wx.humidityPct !== null && wx.pressureHpa !== null && (
                  <div className="inline-flex items-center gap-1">
                    <Droplets className="w-3 h-3 text-cyan-300 shrink-0" />
                    <span>{Math.round(wx.humidityPct)}% · {Math.round(wx.pressureHpa)} hPa</span>
                  </div>
                )}
                <div className="inline-flex items-center gap-1">
                  <Compass className="w-3 h-3 text-sky-300 shrink-0" />
                  <span>{poleDistKm.toLocaleString('en-US')} km N. Pole</span>
                </div>
                <div className="inline-flex items-center gap-1">
                  <Gauge className="w-3 h-3 text-emerald-300 shrink-0" />
                  <span>{isWalking ? 'Walking (0m)' : `+${formatAglDistance(snap.agl)} AGL`}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1.5 border-t border-slate-700/55 text-[10px] font-mono-tabular text-slate-400">
                <span>{latStr}, {lonStr} · ☉ {Math.round(snap.obsSunAlt)}° · ☾ {Math.round(snap.obsMoonAlt)}°</span>
                <span className="inline-flex items-center gap-1">
                  <CalendarClock className="w-3 h-3" />
                  {utcFmt.dateDisplay}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Clearly Distinguishable Horizontal VIEWS & INSPECT Strips */}
      {stripMinimized ? (
        <div className="flex justify-center pointer-events-none">
          <button
            type="button"
            onClick={(e) => {
              setStripMinimized(false);
              blurOnDone(e);
            }}
            onPointerDown={(e) => e.stopPropagation()}
            className="pointer-events-auto inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-[#0a101d]/94 border border-slate-400/25 text-[10.5px] font-semibold text-slate-200 hover:border-amber-400/60 shadow-lg cursor-pointer"
          >
            <span className="text-amber-300">Views</span>
            <span className="text-slate-600">|</span>
            <span className="text-emerald-300">Inspect</span>
            <Maximize2 className="w-3 h-3 text-sky-300" />
          </button>
        </div>
      ) : (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto w-full flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
        >
          {/* VIEWS Strip (Amber Accent Capsule) */}
          <div className="inline-flex items-center gap-1 px-1.5 py-1 rounded-xl bg-[#0d1425]/94 border border-amber-400/45 shadow-lg shrink-0">
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/20 border border-amber-400/55 text-[10px] font-extrabold tracking-wider uppercase text-amber-200 shrink-0 select-none">
              <LighthouseIcon className="w-3 h-3 text-amber-300" />
              Views
            </span>

            <button
              type="button"
              aria-pressed={snap.eyeView}
              onClick={(e) => {
                onToggleEyeView();
                blurOnDone(e);
              }}
              className={`inline-flex items-center gap-1 min-h-[30px] px-2.5 py-1 rounded-lg border text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                snap.eyeView
                  ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow'
                  : 'bg-sky-500/20 text-sky-100 border-sky-400/55 hover:border-emerald-400'
              }`}
            >
              {snap.eyeView ? (
                <LighthouseIcon className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Globe2 className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{snap.eyeView ? 'Lighthouse' : 'Map'}</span>
            </button>

            {VIEW_ALTITUDE_PRESETS.map((p) => {
              const tol = p.agl >= 1000000 ? 200000 : p.agl >= 10000 ? 2000 : 120;
              const active =
                snap.eyeView &&
                (p.id === 'diver'
                  ? snap.mode === 'bathymetry' &&
                    snap.obsGroundAlt < -100 &&
                    Math.abs(snap.agl - 25) < 40
                  : p.id === 'ground'
                    ? snap.agl < 10 && snap.mode !== 'bathymetry'
                    : Math.abs(snap.agl - p.agl) < tol);
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={active}
                  title={p.title}
                  onClick={(e) => {
                    onToggleEyeAltitudePreset(p.id);
                    blurOnDone(e);
                  }}
                  className={`inline-flex items-center gap-1 min-h-[30px] px-2 py-1 rounded-lg border text-[10.5px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? p.id === 'diver'
                        ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                        : 'bg-amber-500 text-slate-950 border-amber-300'
                      : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-amber-400/60'
                  }`}
                >
                  {p.id === 'diver' && <Waves className="w-3 h-3 shrink-0" />}
                  {p.id === 'ground' && <Footprints className="w-3 h-3 shrink-0" />}
                  {p.id === 'lighthouse' && <LighthouseIcon className="w-3 h-3 shrink-0" />}
                  {p.id === 'airliner' && <Plane className="w-3 h-3 shrink-0" />}
                  {p.id === 'stratos35km' && <ArrowUp className="w-3 h-3 shrink-0" />}
                  {p.id === 'iss' && <Orbit className="w-3 h-3 shrink-0" />}
                  {p.id === 'moon' && (
                    <Moon className={`w-3 h-3 shrink-0 ${active ? 'text-slate-950' : 'text-indigo-300'}`} />
                  )}
                  {p.id === 'sun' && (
                    <Sun className={`w-3 h-3 shrink-0 ${active ? 'text-slate-950' : 'text-amber-300'}`} />
                  )}
                  <span>{p.label}</span>
                </button>
              );
            })}

            {onSetAgl && (
              <div
                title="NPC Height Z (0 m to 6,000 km · Space/C or Shift+Wheel or drag Spire Orb)"
                className="inline-flex items-center gap-1 min-h-[30px] px-1.5 py-0.5 rounded-lg bg-slate-900/85 border border-slate-600/50 shrink-0"
              >
                <span className="text-[9.5px] font-semibold text-amber-300 select-none">Z</span>
                <input
                  type="range"
                  aria-label="Quick NPC altitude slider"
                  min={0}
                  max={1000}
                  step={1}
                  value={aglToSliderValue(snap.agl)}
                  onChange={(e) => onSetAgl(sliderValueToAgl(Number(e.target.value)))}
                  onPointerUp={blurOnDone}
                  className="w-16 sm:w-20 h-1.5 accent-amber-400 cursor-pointer"
                />
                <span className="font-mono-tabular text-[9.5px] text-amber-200 min-w-[38px] text-right">
                  {formatAglDistance(snap.agl)}
                </span>
              </div>
            )}

            {onSetWasdTarget && (
              <button
                type="button"
                title={
                  snap.wasdTarget === 'lighthouse'
                    ? 'WASD/Arrows currently steer Lighthouse NPC (with camera following). Click to pan Map instead.'
                    : 'WASD/Arrows currently pan Map camera. Click to steer Lighthouse NPC instead.'
                }
                onClick={(e) => {
                  onSetWasdTarget(snap.wasdTarget === 'lighthouse' ? 'map' : 'lighthouse');
                  blurOnDone(e);
                }}
                className={`inline-flex items-center gap-1 min-h-[30px] px-2 py-1 rounded-lg border text-[10px] font-semibold whitespace-nowrap cursor-pointer ${
                  snap.wasdTarget === 'lighthouse'
                    ? 'bg-emerald-500/20 text-emerald-100 border-emerald-400/55 hover:border-emerald-300'
                    : 'bg-sky-500/20 text-sky-100 border-sky-400/55 hover:border-sky-300'
                }`}
              >
                <span>WASD: {snap.wasdTarget === 'lighthouse' ? 'NPC' : 'Map'}</span>
              </button>
            )}

            {onFocusNpcOrbit && (
              <button
                type="button"
                title="Center orbit camera on Lighthouse NPC at its current height (Drag Spire = Slide · Drag Cyan Orb / Space & C = Lift)"
                onClick={(e) => {
                  onFocusNpcOrbit();
                  blurOnDone(e);
                }}
                className="inline-flex items-center gap-1 min-h-[30px] px-2 py-1 rounded-lg border bg-slate-800/80 border-slate-600/50 hover:border-cyan-400 text-[10px] font-semibold text-cyan-200 whitespace-nowrap cursor-pointer"
              >
                <LocateFixed className="w-3 h-3 shrink-0" />
                <span>NPC</span>
              </button>
            )}

            <span aria-hidden="true" className="w-px h-5 bg-slate-700/80 mx-0.5 shrink-0" />

            {!snap.globeMode ? (
              <>
                {(['top', 'tilt', 'edge'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={(e) => {
                      onCameraPresetView(v);
                      blurOnDone(e);
                    }}
                    className="min-h-[30px] px-2 py-1 rounded-lg border bg-slate-800/80 border-slate-600/50 hover:border-amber-400 text-[10.5px] font-medium text-slate-200 capitalize whitespace-nowrap cursor-pointer"
                  >
                    {v}
                  </button>
                ))}
                <button
                  type="button"
                  aria-pressed={isFlipped}
                  title="Flip Flat Earth Disk to inspect seabed relief"
                  onClick={(e) => {
                    onToggleFlip();
                    blurOnDone(e);
                  }}
                  className={`inline-flex items-center gap-1 min-h-[30px] px-2 py-1 rounded-lg border text-[10.5px] font-medium whitespace-nowrap cursor-pointer ${
                    isFlipped
                      ? 'bg-indigo-600/90 text-white border-indigo-400'
                      : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-indigo-400'
                  }`}
                >
                  <RefreshCw className="w-3 h-3 shrink-0" />
                  <span>Flip</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    onGlobeBodyView('sun');
                    blurOnDone(e);
                  }}
                  className="min-h-[30px] px-2 py-1 rounded-lg border bg-slate-800/80 border-slate-600/50 hover:border-amber-400 text-[10.5px] text-amber-200 whitespace-nowrap cursor-pointer"
                >
                  Sun
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    onGlobeBodyView('moon');
                    blurOnDone(e);
                  }}
                  className="min-h-[30px] px-2 py-1 rounded-lg border bg-slate-800/80 border-slate-600/50 hover:border-indigo-400 text-[10.5px] text-indigo-200 whitespace-nowrap cursor-pointer"
                >
                  Moon
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    onCameraPresetView('top');
                    blurOnDone(e);
                  }}
                  className="min-h-[30px] px-2 py-1 rounded-lg border bg-slate-800/80 border-slate-600/50 hover:border-sky-400 text-[10.5px] text-slate-200 whitespace-nowrap cursor-pointer"
                >
                  Top
                </button>
              </>
            )}
          </div>

          {/* INSPECT Strip (Emerald Accent Capsule) */}
          <div className="inline-flex items-center gap-1 px-1.5 py-1 rounded-xl bg-[#071620]/94 border border-emerald-400/45 shadow-lg shrink-0">
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/55 text-[10px] font-extrabold tracking-wider uppercase text-emerald-200 shrink-0 select-none">
              <Eye className="w-3 h-3 text-emerald-300" />
              Inspect
            </span>

            {INSPECT_MODES.map((m) => {
              const active = snap.mode === m.id;
              const btn = (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={active}
                  title={
                    active && m.id !== 'terrain'
                      ? `${m.title} (click to switch back to Terrain)`
                      : m.title
                  }
                  onClick={(e) => {
                    onToggleMode(m.id);
                    blurOnDone(e);
                  }}
                  className={`min-h-[30px] px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow'
                      : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-emerald-400/65'
                  }`}
                >
                  {m.label}
                </button>
              );

              if (m.id === 'infrared' && onAnalemmaPreset) {
                return (
                  <React.Fragment key={m.id}>
                    {btn}
                    <button
                      type="button"
                      aria-pressed={snap.layers.sunTrack}
                      title="Sun Analemma Figure-8 projection & tropic turning nodes"
                      onClick={(e) => {
                        onAnalemmaPreset({
                          target: 'sun',
                          viewPreset: 'oblique',
                          clearDistractions: true,
                        });
                        blurOnDone(e);
                      }}
                      className={`min-h-[30px] px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        snap.layers.sunTrack
                          ? 'bg-amber-500 text-slate-950 border-amber-300 shadow'
                          : 'bg-slate-800/80 text-amber-200 border-amber-500/40 hover:border-amber-400'
                      }`}
                    >
                      Analemma
                    </button>
                  </React.Fragment>
                );
              }
              return btn;
            })}

            <span aria-hidden="true" className="w-px h-5 bg-slate-700/80 mx-0.5 shrink-0" />

            <button
              type="button"
              title="Minimize Views & Inspect Strip"
              aria-label="Minimize Views & Inspect Strip"
              onClick={(e) => {
                setStripMinimized(true);
                blurOnDone(e);
              }}
              className="p-1 rounded-md bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-slate-300 cursor-pointer shrink-0"
            >
              <Minus className="w-3 h-3" />
            </button>
            <button
              type="button"
              title="Close Top Strip & Info Bar"
              aria-label="Close Top Strip"
              onClick={(e) => {
                onHide();
                blurOnDone(e);
              }}
              className="p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer shrink-0"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {/* Centered Distance Ruler HUD when active */}
      <div className="flex justify-center">
        <RulerHud
          ruler={snap.ruler}
          onUndo={onUndoRuler}
          onFinishPlacing={onFinishRulerPlacing}
          onClear={onClearRuler}
        />
      </div>
    </header>
  );
};
