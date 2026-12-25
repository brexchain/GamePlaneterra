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
  Pause,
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
  formatTimeSpeedLabel,
  sliderValueToAgl,
} from '../engine/astronomy';
import { describeSubsolarClock } from '../engine/solarClock';
import { useDraggablePanel } from '../hooks/useDraggablePanel';
import {
  CityPairEndpoint,
  EngineSnapshot,
  EyeAltitudePreset,
  ObsWeatherInfo,
  TerrainMode,
  VisionDomeStationId,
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
    viewPreset?:
      | 'top'
      | 'oblique'
      | 'groundUp'
      | 'horizon'
      | 'fromEurope'
      | 'foregroundSpin'
      | 'globeShowcase';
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
  onSetTimePlayback?: (action: 'play' | 'pause' | 'reverse') => void;
  onSetTimeWarpSpeed?: (speedMag: number, dir?: 1 | -1) => void;
  onSetSpeed?: (val: string) => void;
  onSetNow?: () => void;
  onJumpHours?: (hours: number) => void;
  onToggleSunClockZones?: () => void;
  onActivateVisionDome?: (
    station: VisionDomeStationId,
    opts?: {
      phase?: 'sunrise' | 'noon' | 'sunset' | 'midnight' | 'now';
      datePreset?: 'today' | 'equinox' | 'dec14' | 'solstice';
      eyeView?: boolean;
    }
  ) => void;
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

const TIME_WARP_PRESETS: Array<{ label: string; mag: number; title: string }> = [
  { label: '1× Clock', mag: 1, title: 'Real-time 24h Sun Clock (1× · 15°/h · ~1,670 km/h at Equator)' },
  { label: '1m/s', mag: 60, title: '1 minute per second' },
  { label: '15m/s', mag: 900, title: '15 minutes per second' },
  { label: '1h/s', mag: 3600, title: '1 hour per second (default)' },
  { label: '6h/s', mag: 21600, title: '6 hours per second' },
  { label: '12h/s', mag: 43200, title: '12 hours per second' },
  { label: '1d/s', mag: 86400, title: '1 day per second' },
  { label: '7d/s', mag: 604800, title: '7 days (1 week) per second' },
  { label: '30d/s', mag: 2592000, title: '30 days (1 month) per second' },
];

function formatCompactSpeedChip(mag: number): string {
  if (mag === 1) return '1× Clock';
  const match = TIME_WARP_PRESETS.find((p) => p.mag === mag);
  if (match) return match.label;
  return formatTimeSpeedLabel(mag, 1, false).replace(/^[▶◀\s−]+/, '');
}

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
  onSetTimePlayback,
  onSetTimeWarpSpeed,
  onSetSpeed,
  onSetNow,
  onJumpHours,
  onToggleSunClockZones,
  onActivateVisionDome,
}) => {
  const [jumpOpen, setJumpOpen] = useState(false);
  const [pairOpen, setPairOpen] = useState(false);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const [locationMenuOpen, setLocationMenuOpen] = useState(false);
  const [viewsMenuOpen, setViewsMenuOpen] = useState(false);
  const [cameraMenuOpen, setCameraMenuOpen] = useState(false);
  const [inspectMenuOpen, setInspectMenuOpen] = useState(false);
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
  const [stripMinimized, setStripMinimized] = useState(() => {
    try {
      return localStorage.getItem('topBar.stripMinimized.v1') === '1';
    } catch {
      return false;
    }
  });
  const [barMinimized, setBarMinimized] = useState(() => {
    try {
      return localStorage.getItem('topBar.barMinimized.v1') === '1';
    } catch {
      return false;
    }
  });
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const jumpContainerRef = useRef<HTMLDivElement>(null);
  const speedMenuRef = useRef<HTMLDivElement>(null);
  const locationMenuRef = useRef<HTMLDivElement>(null);
  const viewsMenuRef = useRef<HTMLDivElement>(null);
  const cameraMenuRef = useRef<HTMLDivElement>(null);
  const inspectMenuRef = useRef<HTMLDivElement>(null);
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
    try {
      localStorage.setItem('topBar.stripMinimized.v1', stripMinimized ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [stripMinimized]);

  useEffect(() => {
    try {
      localStorage.setItem('topBar.barMinimized.v1', barMinimized ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [barMinimized]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPairOpen(false);
        setSpeedMenuOpen(false);
        setLocationMenuOpen(false);
        setViewsMenuOpen(false);
        setCameraMenuOpen(false);
        setInspectMenuOpen(false);
        setJumpOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (jumpOpen) setJumpOpen(false);
        if (pairOpen) setPairOpen(false);
        if (speedMenuOpen) setSpeedMenuOpen(false);
        if (locationMenuOpen) setLocationMenuOpen(false);
        if (viewsMenuOpen) setViewsMenuOpen(false);
        if (cameraMenuOpen) setCameraMenuOpen(false);
        if (inspectMenuOpen) setInspectMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [jumpOpen, pairOpen, speedMenuOpen, locationMenuOpen, viewsMenuOpen, cameraMenuOpen, inspectMenuOpen]);

  useEffect(() => {
    if (jumpOpen) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    } else {
      setSearchQuery('');
    }
  }, [jumpOpen]);

  useEffect(() => {
    if (
      !jumpOpen &&
      !pairOpen &&
      !speedMenuOpen &&
      !locationMenuOpen &&
      !viewsMenuOpen &&
      !cameraMenuOpen &&
      !inspectMenuOpen
    ) {
      return;
    }
    const handleOutside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (jumpContainerRef.current && !jumpContainerRef.current.contains(target)) {
        setJumpOpen(false);
        setPairOpen(false);
      }
      if (speedMenuRef.current && !speedMenuRef.current.contains(target)) {
        setSpeedMenuOpen(false);
      }
      if (locationMenuRef.current && !locationMenuRef.current.contains(target)) {
        setLocationMenuOpen(false);
      }
      if (viewsMenuRef.current && !viewsMenuRef.current.contains(target)) {
        setViewsMenuOpen(false);
      }
      if (cameraMenuRef.current && !cameraMenuRef.current.contains(target)) {
        setCameraMenuOpen(false);
      }
      if (inspectMenuRef.current && !inspectMenuRef.current.contains(target)) {
        setInspectMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [jumpOpen, pairOpen, speedMenuOpen, locationMenuOpen, viewsMenuOpen, cameraMenuOpen, inspectMenuOpen]);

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
  const isTimePaused = snap.speedValue === '0';
  const isTimeAna = snap.speedValue === 'ana';
  const isTimeMoonAna = snap.speedValue === 'moonAna';
  const timeSpeedText = formatTimeSpeedLabel(
    snap.timeSpeed,
    snap.timeDir,
    isTimeMoonAna ? 'moon' : isTimeAna ? 'sun' : false
  );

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
        <div className="fixed top-2 right-2 z-30 flex flex-col items-end gap-1.5 pointer-events-none">
          <button
            type="button"
            title="Restore Top Info, Views & Inspect Bar"
            onClick={(e) => {
              setBarMinimized(false);
              onShow();
              blurOnDone(e);
            }}
            onPointerDown={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1 bg-[#0a101d]/94 border border-slate-400/25 rounded-xl text-[11px] text-slate-200 hover:border-sky-400/60 shadow-lg pointer-events-auto cursor-pointer whitespace-nowrap max-w-[calc(100vw-68px)]"
          >
            <LighthouseIcon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="text-amber-200 font-semibold truncate max-w-[92px] sm:max-w-[120px]">
              {snap.obsLocationLabel}
            </span>
            <span className="text-slate-400 hidden sm:inline">·</span>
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
        <div className="fixed top-2 right-2 z-30 flex flex-col items-end gap-1.5 pointer-events-none">
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 min-h-[36px] pl-2 pr-1 py-0.5 bg-[#0a101d]/94 border border-slate-400/28 rounded-xl text-[11px] text-slate-200 shadow-lg pointer-events-auto whitespace-nowrap max-w-[calc(100vw-60px)] overflow-x-auto no-scrollbar"
          >
          <LighthouseIcon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="text-amber-200 font-semibold truncate max-w-[72px] sm:max-w-[110px]">
            {snap.obsLocationLabel}
          </span>
          <span className="font-mono-tabular text-sky-200 hidden sm:inline">
            {groundRounded.toLocaleString('en-US')} m
          </span>
          {wx.tempC !== null && (
            <span className="hidden sm:inline-flex items-center gap-1 font-mono-tabular text-white">
              {renderWeatherIcon(wx, snap.obsSunAlt, 'w-3.5 h-3.5')}
              {wx.tempC.toFixed(0)}°C
            </span>
          )}
          <span className="font-mono-tabular text-emerald-300 hidden md:inline">
            {localSolar} · {dayState.short}
          </span>
          {onSetTimePlayback && (
            <button
              type="button"
              title={isTimePaused ? 'Play simulation (1h/s)' : `Pause simulation (${timeSpeedText})`}
              aria-label={isTimePaused ? 'Play simulation' : 'Pause simulation'}
              onClick={(e) => {
                onSetTimePlayback(isTimePaused ? 'play' : 'pause');
                blurOnDone(e);
              }}
              className={`inline-flex items-center gap-1 min-h-[28px] px-2.5 py-0.5 rounded-lg border text-[11px] font-extrabold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                isTimePaused
                  ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow'
                  : 'bg-emerald-500/25 text-emerald-100 border-emerald-400/75 hover:bg-emerald-500/35'
              }`}
            >
              {isTimePaused ? (
                <Play className="w-3.5 h-3.5 fill-current shrink-0" />
              ) : (
                <Pause className="w-3 h-3 fill-current shrink-0" />
              )}
              <span>{isTimePaused ? 'Play' : 'Pause'}</span>
            </button>
          )}
          {onSetNow && (
            <button
              type="button"
              title="Reset simulation clock to current real time"
              aria-label="Reset time to Now"
              onClick={(e) => {
                onSetNow();
                blurOnDone(e);
              }}
              className="inline-flex items-center min-h-[26px] px-1.5 py-0.5 rounded-md border border-cyan-400/50 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 text-[10px] font-bold cursor-pointer shrink-0"
            >
              Now
            </button>
          )}
          {onJumpHours && (
            <button
              type="button"
              title="Jump forward 6 hours"
              aria-label="Jump forward 6 hours"
              onClick={(e) => {
                onJumpHours(6);
                blurOnDone(e);
              }}
              className="inline-flex items-center min-h-[26px] px-1.5 py-0.5 rounded-md border border-amber-400/45 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 text-[10px] font-mono-tabular font-bold cursor-pointer shrink-0"
            >
              +6h
            </button>
          )}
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
      {/* Row 1: Single Slim Horizontal Row — Brand/Jump + Play/Now/Time Controls + Pinned Min/Close */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="w-full flex flex-nowrap items-center justify-between gap-1 px-1.5 py-0.5 min-h-[34px] bg-[#0a101d]/94 border border-slate-400/24 rounded-xl shadow-xl pointer-events-auto"
      >
        <div className="flex items-center flex-nowrap gap-1 overflow-x-auto no-scrollbar min-w-0 flex-1">
          {/* Top-Left Brand + Searchable Quick Jump + GPS */}
          <div
            ref={jumpContainerRef}
            className="flex items-center flex-nowrap gap-1 shrink-0"
          >
            <div className="inline-flex items-center flex-nowrap gap-1">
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
                    className="w-[62px] 2xl:w-[88px] bg-transparent text-[11px] text-emerald-200 placeholder:text-slate-400 focus:outline-none truncate"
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
                    className="w-[62px] 2xl:w-[88px] bg-transparent text-[11px] text-sky-200 placeholder:text-slate-400 focus:outline-none truncate"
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
            <div className="fixed top-[46px] left-2 z-50 w-[min(320px,calc(100vw-16px))] bg-[#0a101d]/96 border border-slate-400/25 rounded-2xl shadow-2xl overflow-hidden text-xs">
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
                className={`fixed top-[46px] left-2 z-50 w-[min(440px,calc(100vw-16px))] bg-[#0a101d]/96 border border-cyan-400/35 rounded-2xl shadow-2xl overflow-hidden text-xs ${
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

        {/* Time Controls right inside Row 1 (always 1 slim row, never wraps) */}
        <div className="flex items-center flex-nowrap gap-1 ml-auto shrink-0">
          {onSetTimePlayback && (
            <div ref={speedMenuRef} className="inline-flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                title={
                  isTimePaused
                    ? 'Play Earth & Sky simulation (default 1h/s)'
                    : `Running at ${timeSpeedText} — click to pause`
                }
                aria-label={isTimePaused ? 'Play simulation' : 'Pause simulation'}
                onClick={(e) => {
                  onSetTimePlayback(isTimePaused ? 'play' : 'pause');
                  blurOnDone(e);
                }}
                className={`inline-flex items-center gap-1 min-h-[26px] px-2 sm:px-2.5 py-0.5 rounded-lg border text-[10.5px] font-extrabold cursor-pointer whitespace-nowrap shrink-0 transition-colors shadow ${
                  isTimePaused
                    ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 border-emerald-200'
                    : 'bg-amber-400/25 hover:bg-amber-400/35 text-amber-100 border-amber-300/80'
                }`}
              >
                {isTimePaused ? (
                  <Play className="w-3 h-3 fill-current shrink-0" />
                ) : (
                  <Pause className="w-3 h-3 fill-current shrink-0" />
                )}
                <span>{isTimePaused ? 'Play' : 'Pause'}</span>
              </button>
              {onSetNow && (
                <button
                  type="button"
                  title="Reset simulation clock to current real time"
                  aria-label="Reset time to Now"
                  onClick={(e) => {
                    onSetNow();
                    blurOnDone(e);
                  }}
                  className="inline-flex items-center min-h-[26px] px-1.5 py-0.5 rounded-lg border border-cyan-400/55 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 text-[10px] font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                >
                  Now
                </button>
              )}
              {onJumpHours && (
                <div className="inline-flex items-center gap-0.5 shrink-0">
                  {([-6, 6, 12] as const).map((hrs) => (
                    <button
                      key={hrs}
                      type="button"
                      title={`Jump simulation time ${hrs > 0 ? `+${hrs}` : hrs} hours`}
                      aria-label={`Jump ${hrs > 0 ? 'forward' : 'back'} ${Math.abs(hrs)} hours`}
                      onClick={(e) => {
                        onJumpHours(hrs);
                        blurOnDone(e);
                      }}
                      className="inline-flex items-center min-h-[26px] px-1.5 py-0.5 rounded-lg border border-slate-600/70 bg-slate-800/90 hover:border-amber-400/70 hover:text-amber-200 text-slate-200 text-[10px] font-mono-tabular font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                    >
                      {hrs > 0 ? `+${hrs}h` : `${hrs}h`}
                    </button>
                  ))}
                </div>
              )}
              {onSetTimeWarpSpeed && (() => {
                const activeMag = snap.timeSpeedMag || Math.abs(snap.timeSpeed) || 3600;
                const chipLabel = isTimeAna
                  ? 'Sun Ana'
                  : isTimeMoonAna
                    ? 'Moon Ana'
                    : `${snap.timeDir < 0 ? '−' : ''}${formatCompactSpeedChip(activeMag)}`;
                const isNonDefault = isTimeAna || isTimeMoonAna || activeMag !== 3600 || snap.timeDir < 0;
                return (
                  <>
                    <button
                      type="button"
                      aria-haspopup="menu"
                      aria-expanded={speedMenuOpen}
                      title="Choose simulation time speed (1×, 1m/s, 1h/s, 6h/s, 1d/s, Analemma…)"
                      onClick={(e) => {
                        setLocationMenuOpen(false);
                        setViewsMenuOpen(false);
                        setCameraMenuOpen(false);
                        setInspectMenuOpen(false);
                        setSpeedMenuOpen((prev) => !prev);
                        blurOnDone(e);
                      }}
                      className={`inline-flex items-center gap-0.5 min-h-[26px] px-1.5 py-0.5 rounded-lg border text-[10px] font-mono-tabular font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                        speedMenuOpen
                          ? 'border-sky-400 bg-sky-500/25 text-sky-100'
                          : isNonDefault
                            ? 'border-amber-400/70 bg-amber-500/15 hover:border-amber-300 text-amber-200'
                            : 'border-slate-600/60 bg-slate-800/90 hover:border-sky-400/70 text-slate-200'
                      }`}
                    >
                      <span>{chipLabel}</span>
                      <ChevronDown className={`w-3 h-3 opacity-80 shrink-0 transition-transform ${speedMenuOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {speedMenuOpen && (() => {
                      const subsolar = describeSubsolarClock(snap.sunLon, snap.sunLat);
                      return (
                        <div
                          role="menu"
                          aria-label="Simulation speed options"
                          className="fixed right-2 top-[46px] z-50 w-64 max-w-[calc(100vw-16px)] p-2 bg-[#0a101d]/98 border border-slate-400/35 rounded-xl shadow-2xl backdrop-blur-md text-[11px]"
                        >
                            <div className="flex items-center justify-between px-1 pb-1.5 mb-1.5 border-b border-slate-700/70">
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                                <Clock className="w-3 h-3 text-sky-300" />
                                Time Speed
                              </span>
                              {isNonDefault && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    onSetTimeWarpSpeed(3600, 1);
                                    setSpeedMenuOpen(false);
                                    blurOnDone(e);
                                  }}
                                  className="text-[10px] font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
                                >
                                  Reset 1h/s
                                </button>
                              )}
                            </div>

                            <div className="grid grid-cols-2 gap-1 mb-1.5">
                              <button
                                type="button"
                                role="menuitemradio"
                                aria-checked={snap.timeDir < 0}
                                onClick={(e) => {
                                  onSetTimeWarpSpeed(activeMag, -1);
                                  setSpeedMenuOpen(false);
                                  blurOnDone(e);
                                }}
                                className={`px-2 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer transition-colors ${
                                  snap.timeDir < 0
                                    ? 'bg-amber-500/25 border-amber-400/80 text-amber-100'
                                    : 'bg-slate-800/70 border-slate-700/70 text-slate-300 hover:border-slate-500'
                                }`}
                              >
                                ◀ Reverse
                              </button>
                              <button
                                type="button"
                                role="menuitemradio"
                                aria-checked={snap.timeDir >= 0}
                                onClick={(e) => {
                                  onSetTimeWarpSpeed(activeMag, 1);
                                  setSpeedMenuOpen(false);
                                  blurOnDone(e);
                                }}
                                className={`px-2 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer transition-colors ${
                                  snap.timeDir >= 0
                                    ? 'bg-emerald-500/25 border-emerald-400/80 text-emerald-100'
                                    : 'bg-slate-800/70 border-slate-700/70 text-slate-300 hover:border-slate-500'
                                }`}
                              >
                                Forward ▶
                              </button>
                            </div>

                            <div className="grid grid-cols-3 gap-1">
                              {TIME_WARP_PRESETS.map((preset) => {
                                const isSelected = !isTimeAna && !isTimeMoonAna && activeMag === preset.mag;
                                return (
                                  <button
                                    key={preset.mag}
                                    type="button"
                                    role="menuitemradio"
                                    aria-checked={isSelected}
                                    title={preset.title}
                                    onClick={(e) => {
                                      onSetTimeWarpSpeed(preset.mag, snap.timeDir);
                                      setSpeedMenuOpen(false);
                                      blurOnDone(e);
                                    }}
                                    className={`px-1.5 py-1 rounded-lg border font-mono-tabular text-[10.5px] font-semibold cursor-pointer transition-colors ${
                                      isSelected
                                        ? 'bg-sky-500/30 border-sky-400 text-sky-100 shadow-sm'
                                        : 'bg-slate-800/80 border-slate-700/70 text-slate-200 hover:border-sky-400/60 hover:text-white'
                                    }`}
                                  >
                                    {preset.label}
                                  </button>
                                );
                              })}
                            </div>

                            {onSetSpeed && (
                              <div className="grid grid-cols-2 gap-1 mt-1.5 pt-1.5 border-t border-slate-700/70">
                                <button
                                  type="button"
                                  role="menuitemradio"
                                  aria-checked={isTimeAna}
                                  title="Step 1 solar day per frame to trace the Sun Analemma"
                                  onClick={(e) => {
                                    onSetSpeed('ana');
                                    setSpeedMenuOpen(false);
                                    blurOnDone(e);
                                  }}
                                  className={`inline-flex items-center justify-center gap-1 px-1.5 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer transition-colors ${
                                    isTimeAna
                                      ? 'bg-amber-500/30 border-amber-400 text-amber-100'
                                      : 'bg-slate-800/80 border-slate-700/70 text-slate-200 hover:border-amber-400/60'
                                  }`}
                                >
                                  <Sun className="w-3 h-3 text-amber-300 shrink-0" />
                                  Sun Ana
                                </button>
                                <button
                                  type="button"
                                  role="menuitemradio"
                                  aria-checked={isTimeMoonAna}
                                  title="Step 1 lunar day per frame to trace the Moon Analemma"
                                  onClick={(e) => {
                                    onSetSpeed('moonAna');
                                    setSpeedMenuOpen(false);
                                    blurOnDone(e);
                                  }}
                                  className={`inline-flex items-center justify-center gap-1 px-1.5 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer transition-colors ${
                                    isTimeMoonAna
                                      ? 'bg-indigo-500/30 border-indigo-400 text-indigo-100'
                                      : 'bg-slate-800/80 border-slate-700/70 text-slate-200 hover:border-indigo-400/60'
                                  }`}
                                >
                                  <Moon className="w-3 h-3 text-indigo-300 shrink-0" />
                                  Moon Ana
                                </button>
                              </div>
                            )}

                            <div className="mt-1.5 pt-1.5 border-t border-slate-700/70 px-0.5 space-y-1 text-[10px]">
                              <div className="text-amber-200 font-medium leading-snug">
                                ☀ 12:00 Noon: {subsolar.flag} {subsolar.placeLabel} ({subsolar.utcZoneLabel})
                              </div>
                              <div className="text-slate-400 leading-snug">
                                Real Sun speed: 15°/h (~{subsolar.groundSpeedKmh.toLocaleString('en-US')} km/h · ~1,670 km/h @ Eq)
                              </div>
                              {onToggleSunClockZones && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    onToggleSunClockZones();
                                    setSpeedMenuOpen(false);
                                    blurOnDone(e);
                                  }}
                                  className="w-full py-1 px-2 rounded-lg border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 font-semibold text-center cursor-pointer transition-colors"
                                >
                                  1× Sun Clock + 12h Time Zones
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                    </>
                  );
                })()}
            </div>
            )}
          </div>
        </div>

        {/* Pinned Row 1 Minimize & Close (always visible at top-right without scrolling) */}
        <div className="inline-flex items-center gap-1 pl-1 border-l border-slate-700/70 shrink-0">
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
      </div>

      {/* Row 2: Single Slim Horizontal Row — Views, Inspect, Location, Weather, Time & Strip Min/Close */}
      {stripMinimized ? (
        <div className="flex justify-end pointer-events-none">
          <button
            type="button"
            onClick={(e) => {
              setStripMinimized(false);
              blurOnDone(e);
            }}
            onPointerDown={(e) => e.stopPropagation()}
            className="pointer-events-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#0a101d]/94 border border-slate-400/25 text-[10.5px] font-semibold text-slate-200 hover:border-amber-400/60 shadow-lg cursor-pointer"
          >
            <span className="text-amber-300">Views</span>
            <span className="text-slate-600">|</span>
            <span className="text-emerald-300">
              {INSPECT_MODES.find((m) => m.id === snap.mode)?.label ?? 'Inspect'}
            </span>
            <Maximize2 className="w-3 h-3 text-sky-300" />
          </button>
        </div>
      ) : (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto w-full flex flex-nowrap items-center justify-between gap-1 px-1.5 py-0.5 min-h-[32px] rounded-xl bg-[#0a101d]/94 border border-slate-400/24 shadow-lg"
        >
          <div className="flex items-center flex-nowrap gap-1 overflow-x-auto no-scrollbar min-w-0 flex-1">
          {/* VIEWS Group */}
          <div className="inline-flex flex-nowrap items-center gap-1 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1 px-1.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/55 text-[9.5px] font-extrabold tracking-wider uppercase text-amber-200 shrink-0 select-none">
              <LighthouseIcon className="w-3 h-3 text-amber-300" />
              Views
            </span>

            <button
              type="button"
              aria-pressed={snap.eyeView}
              title={snap.eyeView ? 'Exit Lighthouse view back to Map' : 'Enter Lighthouse eye view'}
              onClick={(e) => {
                onToggleEyeView();
                blurOnDone(e);
              }}
              className={`inline-flex items-center gap-1 min-h-[28px] px-2 py-0.5 rounded-lg border text-[10.5px] font-bold whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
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
              <span className="hidden sm:inline">{snap.eyeView ? 'Lighthouse' : 'Map'}</span>
              <span className="sm:hidden">{snap.eyeView ? 'Eye' : 'Map'}</span>
            </button>

            {/* Altitude Views Arrow Dropdown */}
            <div ref={viewsMenuRef} className="relative shrink-0">
              {(() => {
                const activePreset = VIEW_ALTITUDE_PRESETS.find((p) => {
                  const tol = p.agl >= 1000000 ? 200000 : p.agl >= 10000 ? 2000 : 120;
                  return (
                    snap.eyeView &&
                    (p.id === 'diver'
                      ? snap.mode === 'bathymetry' &&
                        snap.obsGroundAlt < -100 &&
                        Math.abs(snap.agl - 25) < 40
                      : p.id === 'ground'
                        ? snap.agl < 10 && snap.mode !== 'bathymetry'
                        : Math.abs(snap.agl - p.agl) < tol)
                  );
                });
                return (
                  <>
                    <button
                      type="button"
                      aria-haspopup="menu"
                      aria-expanded={viewsMenuOpen}
                      title="Altitude view presets"
                      onClick={(e) => {
                        setCameraMenuOpen(false);
                        setLocationMenuOpen(false);
                        setSpeedMenuOpen(false);
                        setInspectMenuOpen(false);
                        setViewsMenuOpen((prev) => !prev);
                        blurOnDone(e);
                      }}
                      className={`inline-flex items-center gap-0.5 sm:gap-1 min-h-[28px] px-2 py-0.5 rounded-lg border text-[10.5px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        viewsMenuOpen || activePreset
                          ? 'bg-amber-500/25 text-amber-100 border-amber-400/75'
                          : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-amber-400/60'
                      }`}
                    >
                      <span>{activePreset ? activePreset.label : 'Altitude'}</span>
                      <ChevronDown
                        className={`w-3 h-3 shrink-0 transition-transform ${
                          viewsMenuOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {viewsMenuOpen && (
                      <div
                        role="menu"
                        aria-label="Altitude view presets"
                        className="fixed left-2 top-[80px] z-50 w-52 max-w-[calc(100vw-16px)] p-1.5 bg-[#0a101d]/98 border border-amber-400/45 rounded-xl shadow-2xl backdrop-blur-md space-y-0.5"
                      >
                        {VIEW_ALTITUDE_PRESETS.map((p) => {
                          const active = activePreset?.id === p.id;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              role="menuitemradio"
                              aria-checked={active}
                              title={p.title}
                              onClick={(e) => {
                                onToggleEyeAltitudePreset(p.id);
                                setViewsMenuOpen(false);
                                blurOnDone(e);
                              }}
                              className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg border text-[10.5px] font-semibold cursor-pointer transition-colors ${
                                active
                                  ? p.id === 'diver'
                                    ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                                    : 'bg-amber-500 text-slate-950 border-amber-300'
                                  : 'bg-slate-900/60 border-transparent text-slate-200 hover:bg-slate-800 hover:border-amber-400/45'
                              }`}
                            >
                              <span className="inline-flex items-center gap-1.5">
                                {p.id === 'diver' && <Waves className="w-3 h-3 shrink-0" />}
                                {p.id === 'ground' && <Footprints className="w-3 h-3 shrink-0" />}
                                {p.id === 'lighthouse' && <LighthouseIcon className="w-3 h-3 shrink-0" />}
                                {p.id === 'airliner' && <Plane className="w-3 h-3 shrink-0" />}
                                {p.id === 'stratos35km' && <ArrowUp className="w-3 h-3 shrink-0" />}
                                {p.id === 'iss' && <Orbit className="w-3 h-3 shrink-0" />}
                                {p.id === 'moon' && <Moon className="w-3 h-3 shrink-0" />}
                                {p.id === 'sun' && <Sun className="w-3 h-3 shrink-0" />}
                                <span>{p.label}</span>
                              </span>
                              <span className="text-[9.5px] font-mono-tabular opacity-75">
                                {formatAglDistance(p.agl)}
                              </span>
                            </button>
                          );
                        })}
                        {(onSetWasdTarget || onFocusNpcOrbit) && (
                          <div className="sm:hidden pt-1 mt-1 border-t border-slate-700/70 flex gap-1">
                            {onSetWasdTarget && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  onSetWasdTarget(snap.wasdTarget === 'lighthouse' ? 'map' : 'lighthouse');
                                  setViewsMenuOpen(false);
                                  blurOnDone(e);
                                }}
                                className="flex-1 px-2 py-1 rounded-lg border border-slate-600/60 bg-slate-800/80 text-[10px] font-semibold text-slate-200 cursor-pointer"
                              >
                                WASD: {snap.wasdTarget === 'lighthouse' ? 'NPC' : 'Map'}
                              </button>
                            )}
                            {onFocusNpcOrbit && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  onFocusNpcOrbit();
                                  setViewsMenuOpen(false);
                                  blurOnDone(e);
                                }}
                                className="flex-1 px-2 py-1 rounded-lg border border-cyan-400/50 bg-cyan-500/15 text-[10px] font-semibold text-cyan-200 cursor-pointer"
                              >
                                Focus NPC
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>

            {onSetAgl && (
              <div
                title="NPC Height Z (0 m to 6,000 km · Space/C or Shift+Wheel or drag Spire Orb)"
                className="hidden xl:inline-flex items-center gap-1 min-h-[28px] px-1.5 py-0.5 rounded-lg bg-slate-900/85 border border-slate-600/50 shrink-0"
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
                  className="w-16 h-1.5 accent-amber-400 cursor-pointer"
                />
                <span className="font-mono-tabular text-[9.5px] text-amber-200 min-w-[36px] text-right">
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
                className={`hidden sm:inline-flex items-center gap-1 min-h-[28px] px-2 py-0.5 rounded-lg border text-[10px] font-semibold whitespace-nowrap cursor-pointer shrink-0 ${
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
                className="hidden sm:inline-flex items-center gap-1 min-h-[28px] px-2 py-0.5 rounded-lg border bg-slate-800/80 border-slate-600/50 hover:border-cyan-400 text-[10px] font-semibold text-cyan-200 whitespace-nowrap cursor-pointer shrink-0"
              >
                <LocateFixed className="w-3 h-3 shrink-0" />
                <span className="hidden lg:inline">NPC</span>
              </button>
            )}

            <span aria-hidden="true" className="hidden sm:inline-block w-px h-4 bg-slate-700/80 shrink-0" />

            {/* Camera Orientation & Tilt Arrow Dropdown */}
            <div ref={cameraMenuRef} className="relative shrink-0">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={cameraMenuOpen}
                title="Camera orientation, tilt, edge & flip view options"
                onClick={(e) => {
                  setViewsMenuOpen(false);
                  setLocationMenuOpen(false);
                  setSpeedMenuOpen(false);
                  setInspectMenuOpen(false);
                  setCameraMenuOpen((prev) => !prev);
                  blurOnDone(e);
                }}
                className={`inline-flex items-center gap-0.5 sm:gap-1 min-h-[28px] px-2 py-0.5 rounded-lg border text-[10.5px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  cameraMenuOpen || isFlipped
                    ? 'bg-indigo-500/25 border-indigo-400/75 text-indigo-100'
                    : 'bg-slate-800/80 border-slate-600/50 hover:border-amber-400 text-slate-200'
                }`}
              >
                <span className="hidden sm:inline">{!snap.globeMode ? (isFlipped ? 'Flipped' : 'Top / Tilt') : 'Globe Focus'}</span>
                <span className="sm:hidden">{!snap.globeMode ? (isFlipped ? 'Flip' : 'Tilt') : 'Focus'}</span>
                <ChevronDown
                  className={`w-3 h-3 shrink-0 transition-transform ${
                    cameraMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {cameraMenuOpen && (
                <div
                  role="menu"
                  aria-label="Camera orientation and tilt options"
                  className="fixed left-2 sm:left-[150px] top-[80px] z-50 w-44 max-w-[calc(100vw-16px)] p-1.5 bg-[#0a101d]/98 border border-slate-400/40 rounded-xl shadow-2xl backdrop-blur-md space-y-1"
                >
                  {!snap.globeMode ? (
                    <>
                      {(['top', 'tilt', 'edge'] as const).map((v) => (
                        <button
                          key={v}
                          type="button"
                          role="menuitem"
                          onClick={(e) => {
                            onCameraPresetView(v);
                            setCameraMenuOpen(false);
                            blurOnDone(e);
                          }}
                          className="w-full text-left px-2 py-1.5 rounded-lg bg-slate-900/60 hover:bg-slate-800 border border-transparent hover:border-amber-400/50 text-[10.5px] font-semibold text-slate-200 capitalize cursor-pointer"
                        >
                          {v} View
                        </button>
                      ))}
                      <button
                        type="button"
                        role="menuitem"
                        onClick={(e) => {
                          onToggleFlip();
                          setCameraMenuOpen(false);
                          blurOnDone(e);
                        }}
                        className={`w-full inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-[10.5px] font-semibold cursor-pointer ${
                          isFlipped
                            ? 'bg-indigo-600/90 text-white border-indigo-400'
                            : 'bg-slate-900/60 text-indigo-200 border-transparent hover:bg-slate-800 hover:border-indigo-400/50'
                        }`}
                      >
                        <RefreshCw className="w-3 h-3 shrink-0" />
                        <span>{isFlipped ? 'Flip Back (Top)' : 'Flip Disk (Seabed)'}</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={(e) => {
                          onGlobeBodyView('sun');
                          setCameraMenuOpen(false);
                          blurOnDone(e);
                        }}
                        className="w-full text-left px-2 py-1.5 rounded-lg bg-slate-900/60 hover:bg-slate-800 text-[10.5px] font-semibold text-amber-200 cursor-pointer"
                      >
                        Focus Sun
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={(e) => {
                          onGlobeBodyView('moon');
                          setCameraMenuOpen(false);
                          blurOnDone(e);
                        }}
                        className="w-full text-left px-2 py-1.5 rounded-lg bg-slate-900/60 hover:bg-slate-800 text-[10.5px] font-semibold text-indigo-200 cursor-pointer"
                      >
                        Focus Moon
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={(e) => {
                          onCameraPresetView('top');
                          setCameraMenuOpen(false);
                          blurOnDone(e);
                        }}
                        className="w-full text-left px-2 py-1.5 rounded-lg bg-slate-900/60 hover:bg-slate-800 text-[10.5px] font-semibold text-slate-200 cursor-pointer"
                      >
                        Top View
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          <span aria-hidden="true" className="w-px h-4 bg-slate-700/80 shrink-0" />

          {/* INSPECT Group */}
          <div className="inline-flex flex-nowrap items-center gap-1 shrink-0">

            {/* Inspect Mode Arrow Dropdown (all 10 TerrainModes + Analemma presets) */}
            <div ref={inspectMenuRef} className="relative shrink-0">
              {(() => {
                const activeMode = INSPECT_MODES.find((m) => m.id === snap.mode);
                const globeAnaActive = snap.globeMode && snap.layers.sunTrack && snap.analemmaForegroundLock;
                const isNonTerrain = snap.mode !== 'terrain';
                return (
                  <>
                    <button
                      type="button"
                      aria-haspopup="menu"
                      aria-expanded={inspectMenuOpen}
                      title="Choose terrain inspection layer & Analemma presets"
                      onClick={(e) => {
                        setViewsMenuOpen(false);
                        setCameraMenuOpen(false);
                        setLocationMenuOpen(false);
                        setSpeedMenuOpen(false);
                        setInspectMenuOpen((prev) => !prev);
                        blurOnDone(e);
                      }}
                      className={`inline-flex items-center gap-1 min-h-[28px] px-2.5 py-0.5 rounded-lg border text-[10.5px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        inspectMenuOpen || isNonTerrain
                          ? 'bg-emerald-500/25 text-emerald-100 border-emerald-400/80'
                          : 'bg-slate-800/80 text-slate-100 border-slate-600/50 hover:border-emerald-400/70'
                      }`}
                    >
                      <Eye className="w-3 h-3 text-emerald-300 md:hidden shrink-0" />
                      <span>{activeMode ? activeMode.label : 'Terrain'}</span>
                      <ChevronDown
                        className={`w-3 h-3 shrink-0 transition-transform ${
                          inspectMenuOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {inspectMenuOpen && (
                      <div
                        role="menu"
                        aria-label="Inspect layer modes"
                        className="fixed right-2 top-[80px] z-50 w-64 max-w-[calc(100vw-16px)] p-2 bg-[#0a101d]/98 border border-emerald-400/45 rounded-xl shadow-2xl backdrop-blur-md space-y-1.5"
                      >
                        <div className="flex items-center justify-between px-0.5 pb-1 border-b border-slate-700/70">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                            <Eye className="w-3 h-3 text-emerald-300" />
                            Inspect Layers
                          </span>
                          {isNonTerrain && (
                            <button
                              type="button"
                              onClick={(e) => {
                                onToggleMode('terrain');
                                setInspectMenuOpen(false);
                                blurOnDone(e);
                              }}
                              className="text-[10px] font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
                            >
                              Reset Terrain
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-1">
                          {INSPECT_MODES.map((m) => {
                            const active = snap.mode === m.id;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                role="menuitemradio"
                                aria-checked={active}
                                title={
                                  active && m.id !== 'terrain'
                                    ? `${m.title} (click to switch back to Terrain)`
                                    : m.title
                                }
                                onClick={(e) => {
                                  onToggleMode(m.id);
                                  setInspectMenuOpen(false);
                                  blurOnDone(e);
                                }}
                                className={`px-2 py-1.5 rounded-lg border text-[10.5px] font-semibold text-left truncate cursor-pointer transition-colors ${
                                  active
                                    ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow-sm'
                                    : 'bg-slate-900/70 text-slate-200 border-slate-700/70 hover:bg-slate-800 hover:border-emerald-400/60'
                                }`}
                              >
                                {m.label}
                              </button>
                            );
                          })}
                        </div>

                        {onAnalemmaPreset && (
                          <div className="pt-1.5 border-t border-slate-700/70 grid grid-cols-2 gap-1">
                            <button
                              type="button"
                              role="menuitem"
                              aria-pressed={snap.layers.sunTrack && !globeAnaActive}
                              onClick={(e) => {
                                onAnalemmaPreset({
                                  target: 'sun',
                                  viewPreset: 'oblique',
                                  clearDistractions: true,
                                });
                                setInspectMenuOpen(false);
                                blurOnDone(e);
                              }}
                              className={`px-2 py-1.5 rounded-lg border text-[10.5px] font-semibold cursor-pointer transition-colors ${
                                snap.layers.sunTrack && !globeAnaActive
                                  ? 'bg-amber-500 text-slate-950 border-amber-300'
                                  : 'bg-slate-900/70 text-amber-200 border-amber-500/45 hover:border-amber-400'
                              }`}
                            >
                              Analemma
                            </button>
                            <button
                              type="button"
                              role="menuitem"
                              aria-pressed={globeAnaActive}
                              onClick={(e) => {
                                onAnalemmaPreset({
                                  target: 'sun',
                                  viewPreset: 'globeShowcase',
                                  clearDistractions: true,
                                });
                                setInspectMenuOpen(false);
                                blurOnDone(e);
                              }}
                              className={`px-2 py-1.5 rounded-lg border text-[10.5px] font-semibold cursor-pointer transition-colors ${
                                globeAnaActive
                                  ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                                  : 'bg-slate-900/70 text-cyan-200 border-cyan-500/45 hover:border-cyan-400'
                              }`}
                            >
                              Globe Analemma
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>

            {onAnalemmaPreset && (() => {
              const globeAnaActive = snap.globeMode && snap.layers.sunTrack && snap.analemmaForegroundLock;
              return (
                <>
                  <button
                    type="button"
                    aria-pressed={snap.layers.sunTrack && !globeAnaActive}
                    title="Sun Analemma Figure-8 projection & tropic turning nodes"
                    onClick={(e) => {
                      onAnalemmaPreset({
                        target: 'sun',
                        viewPreset: 'oblique',
                        clearDistractions: true,
                      });
                      blurOnDone(e);
                    }}
                    className={`hidden sm:inline-flex items-center min-h-[28px] px-2 py-0.5 rounded-lg border text-[10.5px] font-semibold whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
                      snap.layers.sunTrack && !globeAnaActive
                        ? 'bg-amber-500 text-slate-950 border-amber-300 shadow'
                        : 'bg-slate-800/80 text-amber-200 border-amber-500/40 hover:border-amber-400'
                    }`}
                  >
                    Analemma
                  </button>
                  <button
                    type="button"
                    aria-pressed={globeAnaActive}
                    title="Globe Analemma Showcase: keep Sun Figure-8 in focus while Earth rotates beneath"
                    onClick={(e) => {
                      onAnalemmaPreset({
                        target: 'sun',
                        viewPreset: 'globeShowcase',
                        clearDistractions: true,
                      });
                      blurOnDone(e);
                    }}
                    className={`hidden lg:inline-flex items-center min-h-[28px] px-2 py-0.5 rounded-lg border text-[10.5px] font-semibold whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
                      globeAnaActive
                        ? 'bg-cyan-400 text-slate-950 border-cyan-200 shadow'
                        : 'bg-slate-800/80 text-cyan-200 border-cyan-500/40 hover:border-cyan-400'
                    }`}
                  >
                    Globe Ana
                  </button>
                </>
              );
            })()}

            <span aria-hidden="true" className="w-px h-4 bg-slate-700/80 shrink-0" />

            {/* Compact Observatory Telemetry inside Row 2 */}
            <div ref={locationMenuRef} className="inline-flex items-center flex-nowrap gap-1 ml-auto shrink-0 text-[10.5px]">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={locationMenuOpen}
                title="Location, Lighthouse View, Vision Domes & Altitudes"
                onClick={(e) => {
                  setSpeedMenuOpen(false);
                  setViewsMenuOpen(false);
                  setCameraMenuOpen(false);
                  setInspectMenuOpen(false);
                  setLocationMenuOpen((prev) => !prev);
                  blurOnDone(e);
                }}
                className="inline-flex items-center gap-1 min-h-[26px] px-1.5 py-0.5 rounded-lg bg-slate-800/75 border border-slate-600/50 hover:border-amber-400/60 cursor-pointer whitespace-nowrap shrink-0"
              >
                <LighthouseIcon
                  className={`w-3 h-3 shrink-0 ${snap.eyeView ? 'text-emerald-300' : 'text-amber-300'}`}
                />
                <span
                  className={`font-bold text-[10.5px] truncate max-w-[74px] sm:max-w-[116px] ${
                    snap.eyeView ? 'text-emerald-200' : 'text-amber-200'
                  }`}
                >
                  {snap.obsLocationLabel}
                </span>
                <ChevronDown
                  className={`w-3 h-3 shrink-0 opacity-80 transition-transform ${
                    locationMenuOpen ? 'rotate-180 text-sky-300' : 'text-slate-400'
                  }`}
                />
              </button>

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
                className={`inline-flex items-center gap-0.5 min-h-[26px] px-1.5 py-0.5 rounded-lg font-mono-tabular whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  wx.status === 'idle'
                    ? 'text-slate-400 hover:text-sky-200 hover:bg-slate-800/75'
                    : 'text-slate-100 hover:bg-slate-800/75'
                }`}
              >
                {renderWeatherIcon(wx, snap.obsSunAlt, 'w-3 h-3')}
                {wx.tempC !== null && (
                  <span className="font-semibold text-white">{wx.tempC.toFixed(0)}°C</span>
                )}
              </button>

              <span
                title={`Local solar time · ${dayState.full} (Sun alt ${snap.obsSunAlt.toFixed(0)}°)`}
                className="inline-flex items-center gap-0.5 font-mono-tabular whitespace-nowrap shrink-0 text-slate-200"
              >
                {dayState.isNight ? (
                  <Moon className="w-3 h-3 text-indigo-300 shrink-0" />
                ) : (
                  <Sun className="w-3 h-3 text-amber-300 shrink-0" />
                )}
                <span className="font-semibold">{localSolar}</span>
              </span>

              <span
                title={`Lighthouse NPC Position: ${latStr}, ${lonStr} · Ground ${groundRounded.toLocaleString('en-US')} m · View Height ${isWalking ? 'Walk 0m' : `+${formatAglDistance(snap.agl)}`}`}
                className="hidden md:inline-flex items-center gap-1 font-mono-tabular whitespace-nowrap shrink-0"
              >
                <span className="text-sky-200 font-semibold">
                  {groundRounded.toLocaleString('en-US')}m
                </span>
                <span className={isWalking ? 'text-emerald-300 font-semibold' : 'text-amber-200'}>
                  {isWalking ? '0m' : `+${formatAglDistance(snap.agl)}`}
                </span>
              </span>

              <button
                type="button"
                title={telemetryExpanded ? 'Hide extra telemetry' : 'Full weather, solar & NPC telemetry'}
                onClick={(e) => {
                  setLocationMenuOpen(false);
                  setTelemetryExpanded((p) => !p);
                  blurOnDone(e);
                }}
                className="p-0.5 rounded-full hover:bg-slate-800 text-slate-300 cursor-pointer shrink-0"
              >
                {telemetryExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {telemetryExpanded && (
                <div className="fixed right-2 top-[80px] z-50 w-[min(340px,calc(100vw-16px))] bg-[#0a101d]/96 border border-slate-400/25 rounded-2xl p-3 shadow-2xl space-y-2 text-[11px] text-slate-300">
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

              {locationMenuOpen && (
                <div
                  role="menu"
                  aria-label="Observer location and Lighthouse options"
                  className="fixed right-2 top-[80px] z-50 w-64 max-w-[calc(100vw-16px)] p-2 bg-[#0a101d]/98 border border-slate-400/35 rounded-xl shadow-2xl backdrop-blur-md text-[11px] space-y-1.5"
                >
                  <div className="flex items-center justify-between px-1 pb-1 border-b border-slate-700/70">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-200">
                      <LighthouseIcon className="w-3 h-3 text-amber-300" />
                      Location &amp; Views
                    </span>
                    <span className="text-[9.5px] font-mono-tabular text-slate-400">
                      {snap.eyeView ? 'Eye View' : 'Orbit'}
                    </span>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={(e) => {
                      onToggleEyeView();
                      setLocationMenuOpen(false);
                      blurOnDone(e);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg border text-[10.5px] font-semibold cursor-pointer ${
                      snap.eyeView
                        ? 'bg-emerald-500/25 border-emerald-400/75 text-emerald-100'
                        : 'bg-slate-800/85 border-slate-700/70 text-slate-100 hover:border-amber-400/65'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <LighthouseIcon className="w-3.5 h-3.5 shrink-0" />
                      {snap.eyeView ? 'Exit Lighthouse → Orbit Map' : 'Enter Lighthouse View'}
                    </span>
                  </button>
                  <div className="grid grid-cols-3 gap-1">
                    {VIEW_ALTITUDE_PRESETS.slice(0, 6).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        role="menuitem"
                        onClick={(e) => {
                          onToggleEyeAltitudePreset(p.id);
                          setLocationMenuOpen(false);
                          blurOnDone(e);
                        }}
                        className="px-1.5 py-1 rounded-md border border-slate-700/70 bg-slate-800/80 hover:border-amber-400/60 text-[10px] font-semibold text-slate-200 truncate cursor-pointer"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  {onActivateVisionDome && (
                    <div className="pt-1 border-t border-slate-700/70 space-y-1">
                      <div className="text-[9.5px] font-semibold uppercase tracking-wider text-cyan-300 px-0.5">
                        Atmospheric Vision Domes
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={(e) => {
                            onActivateVisionDome('unionGlacier', { datePreset: 'dec14' });
                            setLocationMenuOpen(false);
                            blurOnDone(e);
                          }}
                          className="px-2 py-1 rounded-md border border-cyan-400/55 bg-cyan-500/15 hover:bg-cyan-500/25 text-[10px] font-semibold text-cyan-100 cursor-pointer"
                        >
                          Union Glacier
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={(e) => {
                            onActivateVisionDome('puntaArenas', { phase: 'sunrise' });
                            setLocationMenuOpen(false);
                            blurOnDone(e);
                          }}
                          className="px-2 py-1 rounded-md border border-amber-400/55 bg-amber-500/15 hover:bg-amber-500/25 text-[10px] font-semibold text-amber-100 cursor-pointer"
                        >
                          Punta Arenas
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-1 pt-1 border-t border-slate-700/70">
                    {onUseMyGps && (
                      <button
                        type="button"
                        role="menuitem"
                        disabled={gpsBusy}
                        onClick={(e) => {
                          onUseMyGps();
                          setLocationMenuOpen(false);
                          blurOnDone(e);
                        }}
                        className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded-md border border-slate-700/70 bg-slate-800/80 hover:border-sky-400/60 text-[10px] font-semibold text-sky-200 cursor-pointer disabled:opacity-50"
                      >
                        <LocateFixed className="w-3 h-3 shrink-0" />
                        {gpsBusy ? 'Locating…' : 'My GPS'}
                      </button>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={(e) => {
                        setLocationMenuOpen(false);
                        setJumpOpen(true);
                        blurOnDone(e);
                      }}
                      className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded-md border border-slate-700/70 bg-slate-800/80 hover:border-amber-400/60 text-[10px] font-semibold text-slate-200 cursor-pointer"
                    >
                      <Search className="w-3 h-3 shrink-0" />
                      Search…
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
          </div>

          {/* Pinned Row 2 Minimize & Close */}
          <div className="inline-flex items-center gap-1 pl-1 border-l border-slate-700/70 shrink-0">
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
