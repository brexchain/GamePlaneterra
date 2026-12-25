import React, { useMemo, useState } from 'react';
import {
  Activity,
  Anchor,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Cable,
  Calendar,
  ChevronDown,
  ChevronRight,
  Cloud,
  CloudOff,
  Compass,
  Eclipse,
  Eye,
  EyeOff,
  FastForward,
  Flame,
  Footprints,
  Gamepad2,
  Gauge,
  Globe2,
  Grid3x3,
  Info,
  Landmark,
  Layers,
  LocateFixed,
  Magnet,
  MapPin,
  Maximize2,
  Minus,
  Moon,
  Mountain,
  Move,
  Orbit,
  Pause,
  Plane,
  Play,
  Plus,
  RefreshCw,
  Rewind,
  RotateCcw,
  RotateCw,
  Ruler,
  ScrollText,
  SlidersHorizontal,
  Sparkles,
  Square,
  Sun,
  Trash2,
  Trophy,
  Video,
  Waves,
  X,
  ZoomIn,
} from 'lucide-react';
import { useDraggablePanel } from '../hooks/useDraggablePanel';
import { LighthouseIcon } from './LighthouseIcon';
import { ECLIPSES } from '../data/eclipses';
import { EMERGENCY_DIVERSION_CASES } from '../data/emergencyDiversions';
import { COMMERCIAL_FLIGHTS } from '../data/flights';
import { LIDAR_ARCHAEOLOGY_SITES } from '../data/lidarSites';
import { CITIES_BY_CONTINENT, PEAKS, PRESETS, TRENCHES } from '../data/places';
import { PyramidContinentFilter, WORLD_PYRAMIDS } from '../data/pyramids';
import { SUBSEA_CABLES } from '../data/subseaCables';
import { WORLD_RECORDS, WorldRecordCategory } from '../data/worldRecords';
import { WORLD_RECORD_YACHTS } from '../data/yachts';
import { DiversionRouteComparator } from './DiversionRouteComparator';
import {
  NPC_MOON_AGL_M,
  NPC_SUN_AGL_M,
  WIREFRAME_COLOR_SWATCHES,
  aglToSliderValue,
  formatSimUtc,
  formatTimeSpeedLabel,
  ratioFromWarpSpeed,
  sliderValueToAgl,
  warpSpeedFromRatio,
} from '../engine/astronomy';
import {
  FirmamentShapeMode,
  MAX_DOME_CONVEXITY,
  MAX_DOME_HEIGHT,
  MAX_SHELL_THICKNESS,
  MAX_WATER_IOR,
  MIN_DOME_CONVEXITY,
  MIN_DOME_HEIGHT,
  MIN_SHELL_THICKNESS,
  MIN_WATER_IOR,
} from '../engine/domeRaytracer';
import { CARTOGRAPHY_KNOWLEDGE, HISTORICAL_MAPS } from '../engine/historicalMaps';
import { ISS_TRAIL_COLORS } from '../engine/issOrbit';
import {
  CernMagneticMode,
  EclipseCauseMode,
  EclipseEntry,
  EngineSnapshot,
  EyeAltitudePreset,
  FlipAxis,
  HistoricalMapId,
  LayerToggles,
  MagneticFlowMode,
  MagneticPresetId,
  RaceTrackId,
  RideSpeedMode,
  SphereControlMode,
  SubseaCableSnapshot,
  TerrainMode,
  WasdTarget,
} from '../types/earth';
import { BottomNavTab, SkySubTab } from './IosBottomDock';
import { LunarEyepiecePanel } from './LunarEyepiecePanel';
import { NasaLidarScanCard } from './NasaLidarScanCard';
import { PWAInstallButton } from './PWAInstallButton';
import { CelestialMotionKind } from './SunTravelBar';

interface ControlDrawerProps {
  open: boolean;
  hideCollapsedHandle?: boolean;
  onToggleOpen: () => void;
  snap: EngineSnapshot;
  flightHudOpen: boolean;
  yachtHudOpen: boolean;
  weatherPanelOpen: boolean;
  issHudOpen: boolean;
  kugelOpen: boolean;
  mainBarVisible: boolean;
  bottomNavVisible: boolean;
  onToggleKugel: () => void;
  onToggleMainBar: () => void;
  onToggleBottomNav: () => void;
  onZenMode: () => void;
  onSelectBottomTab: (tab: BottomNavTab | null) => void;
  onOpenSkySubTab?: (subTab: SkySubTab) => void;
  onTogglePointWeather: () => void;
  onApplySphere: (
    dx: number,
    dy: number,
    dz: number,
    mode: SphereControlMode,
    speedMult: number,
    dtSec: number
  ) => void;
  onSetWasdTarget: (target: WasdTarget) => void;
  onToggleEyeAltitudePreset: (preset: EyeAltitudePreset) => void;
  onSetZoomDistance: (dist: number) => void;
  onZoomStep: (factor: number) => void;
  onSetDiskRotationDeg: (deg: number) => void;
  onRotateStep: (deltaDeg: number) => void;
  onSetDiskFlipDeg: (deg: number) => void;
  onFlipStep: (deltaDeg: number) => void;
  onSetFlipAxis: (axis: FlipAxis) => void;
  onNudgeWasd: (code: 'KeyW' | 'KeyA' | 'KeyS' | 'KeyD', fast?: boolean) => void;
  onVirtualKey: (code: string, down: boolean) => void;
  onSelectFlightRoute: (routeId: string) => void;
  onSelectYachtRoute: (routeId: string) => void;
  onToggleCockpitView: () => void;
  onToggleBowView: () => void;
  onRefreshWeather: () => void;
  onSetWeatherFilters: (opts: {
    low?: boolean;
    mid?: boolean;
    high?: boolean;
    precip?: boolean;
  }) => void;
  onSetWeatherRealAlt: (realAlt: boolean) => void;
  onSetTimePlayback: (action: 'play' | 'pause' | 'reverse') => void;
  onSetTimeWarpSpeed: (speedMag: number, dir?: 1 | -1) => void;
  onJumpHours: (hours: number) => void;
  onJumpYears: (years: number) => void;
  onSetYearDate: (isoDate: string) => void;
  onStartCelestialMotion: (kind: CelestialMotionKind) => void;
  onNow: () => void;
  onDayOfYear: (doy: number) => void;
  onSeason: (s: 'mar' | 'jun' | 'sep' | 'dec') => void;
  onStartRide: (mode: Exclude<RideSpeedMode, null>) => void;
  onStopRide: () => void;
  onAnalemmaPreset: (opts?: {
    target?: 'sun' | 'moon' | 'both';
    viewPreset?: 'top' | 'oblique' | 'groundUp' | 'horizon' | 'fromEurope' | 'foregroundSpin';
    heightKey?: 'ground' | '1km' | '10km' | '50km' | '400km' | 'space';
    clearDistractions?: boolean;
  }) => void;
  onViewConstellationHemisphere: (hemi: 'north' | 'south') => void;
  onToggleFlightHud: () => void;
  onToggleYachtHud: () => void;
  onToggleWeatherPanel: () => void;
  onToggleIssHud: () => void;
  onToggleIssCupola: () => void;
  onFocusIssOverview: (subject: 'flights' | 'yachts' | 'iss' | 'cables' | 'weather' | 'disasters') => void;
  onSetIssPlaying: (playing: boolean) => void;
  onSetIssSpeed: (mult: number) => void;
  onSetIssTrailEnabled: (enabled: boolean) => void;
  onSetIssTrailColor: (hex: string) => void;
  onSetIssTrailThickness: (px: number) => void;
  onSetIssShowFutureArc: (show: boolean) => void;
  onClearIssTrail: () => void;
  onSetSubseaCableOptions: (
    opts: Partial<
      Pick<
        SubseaCableSnapshot,
        | 'enabled'
        | 'showPulses'
        | 'showStations'
        | 'showTransatlantic'
        | 'showTranspacific'
        | 'showEurasiaAfrica'
        | 'showAmericasPolar'
        | 'seabedMode'
        | 'selectedCableId'
      >
    >
  ) => void;
  onFocusSubseaCable: (cableId: string) => void;
  onInspectBottomCables: () => void;
  onToggleRuler: () => void;
  onTraceCableOnRuler: (cableId?: string) => void;
  onLaunchYachtRecord: (routeId: string, bowView?: boolean) => void;
  onLaunchFlightRecord: (routeId: string, cockpitView?: boolean) => void;
  onSelectPlace: (placeId: string) => void;
  onApplyPreset: (presetId: string) => void;
  onSelectEclipse: (eclipse: EclipseEntry) => void;
  onJumpLunarPhase: (targetElongDeg: number, offsetDays?: number, lookAtSky?: boolean) => void;
  onFocusMoonSky: (opts?: {
    utcIso?: string;
    lat?: number;
    lon?: number;
    placeLabel?: string;
    fovDeg?: number;
    lookAtSky?: boolean;
    target?: 'moon' | 'sun';
  }) => void;
  onSetEclipseCauseMode?: (mode: EclipseCauseMode) => void;
  onTogglePolarBeam?: () => void;
  onSetMode: (mode: TerrainMode) => void;
  onSetMagnetismEnabled: (enabled: boolean) => void;
  onSetMagneticPreset: (preset: MagneticPresetId) => void;
  onSetMagneticFlowMode: (mode: MagneticFlowMode) => void;
  onSetMagDotScale: (scale: number) => void;
  onSetMagLineWidth: (width: number) => void;
  onSetAuroraIntensity: (intensity: number) => void;
  onSetHistoryMap: (id: HistoricalMapId) => void;
  onSetHistoryMapOpacity: (opacity: number) => void;
  onFocusHistoryLandmark: (lat: number, lon: number, label: string) => void;
  onFocusPyramid?: (lat: number, lon: number, label: string, isUnderwater?: boolean) => void;
  onSetActiveDiversion?: (id: string | null) => void;
  getMinimapCanvas?: () => HTMLCanvasElement | null;
  diversionHistorySignal?: number;
  onStartRace?: (trackId: RaceTrackId, subRouteId?: string) => void;
  onSetCernActive: (active: boolean) => void;
  onSetCernMode: (mode: CernMagneticMode) => void;
  onSetExaggeration: (v: number) => void;
  onSetBandStep: (v: number) => void;
  onSetAgl: (v: number) => void;
  onSetMeshDetail: (detail: number) => void;
  onSetAutoMeshLod: (enabled: boolean) => void;
  onSetWireframeColor: (hex: string) => void;
  onSetLayer: <K extends keyof LayerToggles>(key: K, val: LayerToggles[K]) => void;
  onSetDomeParams?: (opts: {
    height?: number;
    convexity?: number;
    shape?: FirmamentShapeMode;
    waterIor?: number;
    shellThickness?: number;
  }) => void;
  onToggleFlip: () => void;
  onToggleGlobe: () => void;
  onGlobeBodyView: (which: 'moon' | 'sun') => void;
  onCameraPresetView: (v: 'top' | 'tilt' | 'edge') => void;
  onToggleEyeView: () => void;
  onReversePolarity: () => void;
  onOpenImpressum: () => void;
  onRefreshDisasters: () => void;
  onSetDisasterFilters: (opts: { ringOfFire?: boolean; earthquakes?: boolean; volcanoes?: boolean }) => void;
  onSelectDisaster: (id: string) => void;
  onFocusRingOfFire: () => void;
  onActivateVisionDome?: (
    station: import('../types/earth').VisionDomeStationId,
    opts?: {
      phase?: 'sunrise' | 'noon' | 'sunset' | 'midnight' | 'now';
      datePreset?: 'today' | 'equinox' | 'dec14' | 'solstice';
      eyeView?: boolean;
    }
  ) => void;
  onUseMyGps?: () => void;
  gpsBusy?: boolean;
}

const EYE_ALT_PRESETS: Array<{
  id: EyeAltitudePreset;
  label: string;
  title: string;
  agl: number;
}> = [
  { id: 'diver', label: 'Diver', title: 'Ocean depths seabed diver (~25 m above seafloor)', agl: 25 },
  { id: 'ground', label: 'Walk 0m', title: 'Ground Walk (0 m AGL)', agl: 0 },
  { id: 'lighthouse', label: '1 km', title: 'Lighthouse Height (1,000 m AGL)', agl: 1000 },
  { id: 'airliner', label: '10 km', title: 'Plane View (10 km AGL)', agl: 10000 },
  { id: 'stratos35km', label: '35 km', title: 'Felix Baumgartner Stratos Height (35 km AGL)', agl: 35000 },
  { id: 'iss', label: 'ISS 400k', title: 'ISS Orbital View (400 km AGL)', agl: 400000 },
  { id: 'moon', label: 'Moon', title: 'Moon Orbit Height (~4,003 km AGL)', agl: NPC_MOON_AGL_M },
  { id: 'sun', label: 'Sun', title: 'Sun Orbit Height (~4,804 km AGL)', agl: NPC_SUN_AGL_M },
];

function formatAglLabel(agl: number): string {
  if (agl >= 10000) return `${Math.round(agl / 1000).toLocaleString('en-US')} km`;
  if (agl >= 1000) {
    const km = agl / 1000;
    return `${km % 1 === 0 ? km.toFixed(0) : km.toFixed(1)} km`;
  }
  return `${Math.round(agl).toLocaleString('en-US')} m`;
}

function formatDayOfYearLabel(doy: number): string {
  const dt = new Date(Date.UTC(2025, 0, doy));
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

const ISS_SPEED_MIN = 1;
const ISS_SPEED_MAX = 3600;
const ISS_SPEED_LOG = Math.log(ISS_SPEED_MAX / ISS_SPEED_MIN);
function issSpeedToNorm(speed: number): number {
  const clamped = Math.max(ISS_SPEED_MIN, Math.min(ISS_SPEED_MAX, speed));
  return Math.log(clamped / ISS_SPEED_MIN) / ISS_SPEED_LOG;
}
function normToIssSpeed(norm: number): number {
  const val = ISS_SPEED_MIN * Math.exp(Math.max(0, Math.min(1, norm)) * ISS_SPEED_LOG);
  return val < 10 ? Math.max(1, Math.round(val)) : Math.round(val / 5) * 5;
}

export const ControlDrawer: React.FC<ControlDrawerProps> = ({
  open,
  hideCollapsedHandle = false,
  onToggleOpen,
  snap,
  flightHudOpen,
  yachtHudOpen,
  weatherPanelOpen,
  issHudOpen,
  kugelOpen,
  mainBarVisible,
  bottomNavVisible,
  onToggleKugel,
  onToggleMainBar,
  onToggleBottomNav,
  onZenMode,
  onSelectBottomTab,
  onOpenSkySubTab,
  onTogglePointWeather,
  onApplySphere,
  onSetWasdTarget,
  onToggleEyeAltitudePreset,
  onSetZoomDistance,
  onZoomStep,
  onSetDiskRotationDeg,
  onRotateStep,
  onSetDiskFlipDeg,
  onFlipStep,
  onSetFlipAxis,
  onNudgeWasd,
  onVirtualKey,
  onSelectFlightRoute,
  onSelectYachtRoute,
  onToggleCockpitView,
  onToggleBowView,
  onRefreshWeather,
  onSetWeatherFilters,
  onSetWeatherRealAlt,
  onSetTimePlayback,
  onSetTimeWarpSpeed,
  onJumpHours,
  onJumpYears,
  onSetYearDate,
  onStartCelestialMotion,
  onNow,
  onDayOfYear,
  onSeason,
  onStartRide,
  onStopRide,
  onAnalemmaPreset,
  onViewConstellationHemisphere,
  onToggleFlightHud,
  onToggleYachtHud,
  onToggleWeatherPanel,
  onToggleIssHud,
  onToggleIssCupola,
  onFocusIssOverview,
  onSetIssPlaying,
  onSetIssSpeed,
  onSetIssTrailEnabled,
  onSetIssTrailColor,
  onSetIssTrailThickness,
  onSetIssShowFutureArc,
  onClearIssTrail,
  onSetSubseaCableOptions,
  onFocusSubseaCable,
  onInspectBottomCables,
  onToggleRuler,
  onTraceCableOnRuler,
  onLaunchYachtRecord,
  onLaunchFlightRecord,
  onSelectPlace,
  onApplyPreset,
  onSelectEclipse,
  onJumpLunarPhase,
  onFocusMoonSky,
  onSetEclipseCauseMode,
  onTogglePolarBeam,
  onSetMode,
  onSetMagnetismEnabled,
  onSetMagneticPreset,
  onSetMagneticFlowMode,
  onSetMagDotScale,
  onSetMagLineWidth,
  onSetAuroraIntensity,
  onSetHistoryMap,
  onSetHistoryMapOpacity,
  onFocusHistoryLandmark,
  onFocusPyramid,
  onSetActiveDiversion,
  getMinimapCanvas,
  diversionHistorySignal,
  onStartRace,
  onSetCernActive,
  onSetCernMode,
  onSetExaggeration,
  onSetBandStep,
  onSetAgl,
  onSetMeshDetail,
  onSetAutoMeshLod,
  onSetWireframeColor,
  onSetLayer,
  onSetDomeParams,
  onToggleFlip,
  onToggleGlobe,
  onGlobeBodyView,
  onCameraPresetView,
  onToggleEyeView,
  onReversePolarity,
  onOpenImpressum,
  onRefreshDisasters,
  onSetDisasterFilters,
  onSelectDisaster,
  onFocusRingOfFire,
  onActivateVisionDome,
  onUseMyGps,
  gpsBusy = false,
}) => {
  const [activeTab, setActiveTab] = useState<
    | 'explore'
    | 'presets'
    | 'sky'
    | 'move'
    | 'layers'
    | 'iss'
    | 'cables'
    | 'records'
    | 'disasters'
    | 'history'
    | 'eclipses'
    | 'lunar'
  >('explore');
  const [presetTab, setPresetTab] = useState<'scenic' | 'antarctica' | 'phenomena' | 'eclipse'>('scenic');
  const [recordFilter, setRecordFilter] = useState<'all' | WorldRecordCategory>('all');
  const [eclipseKindFilter, setEclipseKindFilter] = useState<'all' | 'solar' | 'lunar'>('all');
  const [historySubView, setHistorySubView] = useState<'maps' | 'pyramids' | 'diversions' | 'cartography'>('maps');
  const [pyramidFilter, setPyramidFilter] = useState<PyramidContinentFilter>('all');

  React.useEffect(() => {
    if (diversionHistorySignal && diversionHistorySignal > 0) {
      setActiveTab('history');
      setHistorySubView('diversions');
    }
  }, [diversionHistorySignal]);
  const [disasterListFilter, setDisasterListFilter] = useState<'all' | 'earthquake' | 'volcano' | 'ringOfFire'>('all');
  const [wirePaletteOpen, setWirePaletteOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);

  const blurOnDone = (e: React.SyntheticEvent<HTMLElement>) => {
    (e.currentTarget as HTMLElement).blur();
  };

  const { setPanelRef, dragStyle, isDragging, dragHandleProps } = useDraggablePanel({
    disabled: !open,
  });

  // All hooks must run unconditionally BEFORE any early return to prevent React Error #310 when closing the drawer
  const disasterItems = useMemo(() => {
    const combined = [...snap.disasters.earthquakes, ...snap.disasters.volcanoes];
    return combined.filter((ev) => {
      if (disasterListFilter === 'earthquake') return ev.kind === 'earthquake';
      if (disasterListFilter === 'volcano') return ev.kind === 'volcano';
      if (disasterListFilter === 'ringOfFire') return ev.ringOfFire;
      return true;
    });
  }, [snap.disasters.earthquakes, snap.disasters.volcanoes, disasterListFilter]);

  const filteredRecords = useMemo(() => {
    if (recordFilter === 'all') return WORLD_RECORDS;
    return WORLD_RECORDS.filter((r) => r.category === recordFilter);
  }, [recordFilter]);

  if (!open) {
    if (hideCollapsedHandle) return null;
    return (
      <div
        className="fixed top-[126px] sm:top-[88px] left-0 z-20 flex flex-col items-start gap-3 pointer-events-auto"
        onPointerDown={(e) => e.stopPropagation()}
      >
          <button
            type="button"
            title="Open All Settings · Earth Disk Controller (H)"
            onClick={(e) => {
              onToggleOpen();
              blurOnDone(e);
            }}
            className="inline-flex items-center gap-2 sm:gap-1.5 min-h-[44px] sm:min-h-0 pl-3 pr-3.5 py-2.5 sm:pl-2 sm:pr-2.5 sm:py-1.5 bg-[#0a101d]/92 backdrop-blur-md text-slate-100 border border-l-0 border-amber-400/45 rounded-r-xl text-xs sm:text-[11px] font-semibold hover:border-amber-300 shadow-xl cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-amber-300 shrink-0" />
            <span>All Settings</span>
            <ChevronRight className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-amber-300 shrink-0" />
          </button>
      </div>
    );
  }

  const scenicPresets = PRESETS.filter((p) => p.group === 'scenic');
  const antarcticaPresets = PRESETS.filter((p) => p.group === 'antarctica');
  const phenomPresets = PRESETS.filter((p) => p.group === 'phenomena');
  const eclipsePresets = PRESETS.filter((p) => p.group === 'eclipse');
  const activePresetList =
    presetTab === 'scenic'
      ? scenicPresets
      : presetTab === 'antarctica'
        ? antarcticaPresets
        : presetTab === 'phenomena'
          ? phenomPresets
          : eclipsePresets;

  const filteredEclipses = ECLIPSES.filter((el) =>
    eclipseKindFilter === 'all' ? true : el.kind === eclipseKindFilter
  );
  const futureEclipses = filteredEclipses.filter((e) => e.era === 'future');
  const historicalEclipses = filteredEclipses.filter((e) => e.era === 'historical');

  const inInvisibleZone = snap.sunMoonSepDeg < 14;
  const phaseAngleDeg = snap.lunarElongDeg;

  return (
    <aside
      ref={setPanelRef}
      style={dragStyle}
      className={`fixed top-[96px] left-2 sm:left-3 z-20 w-[min(332px,calc(100vw-16px))] max-h-[calc(100vh-184px)] flex flex-col bg-[#0a101d]/88 backdrop-blur-xl border border-slate-400/20 rounded-2xl shadow-2xl pointer-events-auto ${
        isDragging ? 'ring-1 ring-amber-400/70' : ''
      }`}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Draggable Header */}
      <div
        {...dragHandleProps}
        className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-slate-400/15 shrink-0 cursor-grab active:cursor-grabbing select-none"
      >
        <div className="min-w-0 flex items-center gap-2">
          <Move className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-slate-100 truncate">All Settings</h1>
            <div className="text-[10.5px] text-slate-400 truncate">
              Earth Disk Controller · Drag header · H
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            title="Impressum, Data Sources & Credentials"
            onClick={(e) => {
              onOpenImpressum();
              blurOnDone(e);
            }}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs text-sky-200 bg-slate-800/70 border border-slate-600/40 rounded-md hover:border-sky-400/70 cursor-pointer"
          >
            <Info className="w-3.5 h-3.5 text-sky-300" />
          </button>
          <button
            type="button"
            title={minimized ? 'Expand Controls Drawer' : 'Minimize Controls Drawer'}
            aria-label={minimized ? 'Expand Controls Drawer' : 'Minimize Controls Drawer'}
            onClick={(e) => {
              setMinimized((prev) => !prev);
              blurOnDone(e);
            }}
            className="inline-flex items-center justify-center p-1 text-xs bg-slate-800/85 hover:bg-slate-700 border border-slate-600/60 text-slate-200 rounded-md cursor-pointer transition-colors"
          >
            {minimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            title="Collapse Controls to left edge (H)"
            aria-label="Close Controls Menu"
            onClick={(e) => {
              onToggleOpen();
              blurOnDone(e);
            }}
            className="inline-flex items-center justify-center p-1 text-xs bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white rounded-md cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!minimized && (
        <>
      {/* Primary Menu Tabs: 4×3 Earth Disk Controller Grid */}
      <div className="grid grid-cols-4 gap-1 p-1.5 border-b border-slate-400/15 bg-slate-900/50 shrink-0">
        <button
          type="button"
          onClick={(e) => {
            setActiveTab('explore');
            blurOnDone(e);
          }}
          className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'explore'
              ? 'bg-sky-600/85 text-white border border-sky-400/70'
              : 'text-slate-300 hover:text-white border border-transparent hover:bg-slate-800/60'
          }`}
        >
          <Globe2 className="w-3 h-3 shrink-0" />
          Explore
        </button>
        <button
          type="button"
          onClick={(e) => {
            setActiveTab('presets');
            blurOnDone(e);
          }}
          className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'presets'
              ? 'bg-emerald-600/85 text-white border border-emerald-400/70'
              : 'text-slate-300 hover:text-white border border-transparent hover:bg-slate-800/60'
          }`}
        >
          <Sparkles className="w-3 h-3 shrink-0" />
          Presets
        </button>
        <button
          type="button"
          onClick={(e) => {
            setActiveTab('sky');
            blurOnDone(e);
          }}
          className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'sky'
              ? 'bg-amber-500 text-slate-950 border border-amber-300'
              : 'text-slate-300 hover:text-white border border-transparent hover:bg-slate-800/60'
          }`}
        >
          <Sun className="w-3 h-3 shrink-0" />
          Sun &amp; Sky
        </button>
        <button
          type="button"
          onClick={(e) => {
            setActiveTab('move');
            blurOnDone(e);
          }}
          className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'move'
              ? 'bg-cyan-500 text-slate-950 border border-cyan-300'
              : 'text-slate-300 hover:text-white border border-transparent hover:bg-slate-800/60'
          }`}
        >
          <Gamepad2 className="w-3 h-3 shrink-0" />
          Move &amp; XYZ
        </button>
        <button
          type="button"
          onClick={(e) => {
            setActiveTab('layers');
            blurOnDone(e);
          }}
          className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'layers'
              ? 'bg-indigo-500 text-white border border-indigo-300'
              : 'text-slate-300 hover:text-white border border-transparent hover:bg-slate-800/60'
          }`}
        >
          <Layers className="w-3 h-3 shrink-0" />
          Layers
        </button>
        <button
          type="button"
          onClick={(e) => {
            setActiveTab('iss');
            if (!snap.layers.issOrbit) {
              onSetLayer('issOrbit', true);
            }
            blurOnDone(e);
          }}
          className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'iss'
              ? 'bg-cyan-500 text-slate-950 border border-cyan-300'
              : 'text-slate-300 hover:text-white border border-transparent hover:bg-slate-800/60'
          }`}
        >
          <Orbit className="w-3 h-3 shrink-0" />
          ISS
        </button>
        <button
          type="button"
          onClick={(e) => {
            setActiveTab('cables');
            if (!snap.layers.subseaCables) {
              onSetLayer('subseaCables', true);
            }
            blurOnDone(e);
          }}
          className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'cables'
              ? 'bg-sky-600/90 text-white border border-sky-300'
              : 'text-slate-300 hover:text-white border border-transparent hover:bg-slate-800/60'
          }`}
        >
          <Cable className="w-3 h-3 shrink-0" />
          Cables
        </button>
        <button
          type="button"
          onClick={(e) => {
            setActiveTab('records');
            blurOnDone(e);
          }}
          className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'records'
              ? 'bg-teal-600/85 text-white border border-teal-400/70'
              : 'text-slate-300 hover:text-white border border-transparent hover:bg-slate-800/60'
          }`}
        >
          <Trophy className="w-3 h-3 shrink-0" />
          Records
        </button>
        <button
          type="button"
          onClick={(e) => {
            setActiveTab('disasters');
            if (!snap.layers.disasters) {
              onSetLayer('disasters', true);
            }
            blurOnDone(e);
          }}
          className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'disasters'
              ? 'bg-orange-600/90 text-white border border-orange-400/80'
              : 'text-slate-300 hover:text-white border border-transparent hover:bg-slate-800/60'
          }`}
        >
          <Flame className="w-3 h-3 shrink-0" />
          Quakes
        </button>
        <button
          type="button"
          onClick={(e) => {
            setActiveTab('history');
            blurOnDone(e);
          }}
          className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'history'
              ? 'bg-amber-600/90 text-white border border-amber-400/70'
              : 'text-slate-300 hover:text-white border border-transparent hover:bg-slate-800/60'
          }`}
        >
          <ScrollText className="w-3 h-3 shrink-0" />
          History
        </button>
        <button
          type="button"
          onClick={(e) => {
            setActiveTab('eclipses');
            blurOnDone(e);
          }}
          className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'eclipses'
              ? 'bg-amber-500 text-slate-950 border border-amber-300'
              : 'text-slate-300 hover:text-white border border-transparent hover:bg-slate-800/60'
          }`}
        >
          <Eclipse className="w-3 h-3 shrink-0" />
          Eclipses
        </button>
        <button
          type="button"
          onClick={(e) => {
            setActiveTab('lunar');
            blurOnDone(e);
          }}
          className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'lunar'
              ? 'bg-indigo-500 text-white border border-indigo-300'
              : 'text-slate-300 hover:text-white border border-transparent hover:bg-slate-800/60'
          }`}
        >
          <Moon className="w-3 h-3 shrink-0" />
          Lunar
        </button>
      </div>

      {/* Tab Body */}
      {activeTab === 'sky' ? (
        <div className="overflow-y-auto drawer-scroll px-3.5 py-3 space-y-3 text-xs">
          {/* Clock & Point Weather Header */}
          <div className="p-2.5 rounded-lg bg-slate-900/85 border border-amber-400/35 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold">
                  Simulation UTC &amp; Sun Travel
                </div>
                <div className="font-mono-tabular text-[11.5px] font-bold text-slate-100 mt-0.5">
                  {formatSimUtc(snap.simTimeMs).fullUtc}
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  onTogglePointWeather();
                  blurOnDone(e);
                }}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-semibold cursor-pointer ${
                  snap.obsWeather.status !== 'idle'
                    ? 'bg-sky-500 text-slate-950 border-sky-300'
                    : 'bg-slate-800 text-slate-300 border-slate-600/60 hover:border-sky-400'
                }`}
              >
                {snap.obsWeather.status === 'idle' ? (
                  <CloudOff className="w-3 h-3" />
                ) : (
                  <Cloud className="w-3 h-3" />
                )}
                {snap.obsWeather.status === 'idle' ? 'Wx Off' : 'Wx Live'}
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono-tabular text-slate-300">
              <span>
                Sun {snap.obsSunAlt.toFixed(1)}° alt · {snap.sunLat.toFixed(1)}°
              </span>
              <span>
                {snap.moonPhaseName} ({snap.moonIllumPct}%)
              </span>
              <span className="text-amber-300">{formatTimeSpeedLabel(snap.timeSpeed)}</span>
            </div>
          </div>

          {/* Transport Controls */}
          <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 space-y-2">
            <div className="grid grid-cols-4 gap-1">
              <button
                type="button"
                onClick={() => onSetTimePlayback('reverse')}
                className={`inline-flex items-center justify-center gap-1 py-1.5 rounded border text-[10.5px] font-semibold cursor-pointer ${
                  snap.speedValue !== '0' && snap.timeDir < 0
                    ? 'bg-indigo-500 text-white border-indigo-300'
                    : 'bg-slate-900/80 text-indigo-200 border-slate-700/60 hover:border-indigo-400'
                }`}
              >
                <Rewind className="w-3 h-3" />
                Rev
              </button>
              <button
                type="button"
                onClick={() => onSetTimePlayback('pause')}
                className={`inline-flex items-center justify-center gap-1 py-1.5 rounded border text-[10.5px] font-semibold cursor-pointer ${
                  snap.speedValue === '0'
                    ? 'bg-rose-600 text-white border-rose-400'
                    : 'bg-slate-900/80 text-slate-200 border-slate-700/60 hover:border-rose-400'
                }`}
              >
                <Pause className="w-3 h-3" />
                Pause
              </button>
              <button
                type="button"
                onClick={() => onSetTimePlayback('play')}
                className={`inline-flex items-center justify-center gap-1 py-1.5 rounded border text-[10.5px] font-semibold cursor-pointer ${
                  snap.speedValue !== '0' && snap.timeDir > 0
                    ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                    : 'bg-slate-900/80 text-emerald-200 border-slate-700/60 hover:border-emerald-400'
                }`}
              >
                <Play className="w-3 h-3" />
                Play
              </button>
              <button
                type="button"
                onClick={onNow}
                className="py-1.5 rounded border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 text-[10.5px] font-semibold cursor-pointer"
              >
                Today
              </button>
            </div>

            <div className="grid grid-cols-4 gap-1">
              <button
                type="button"
                onClick={() => onJumpHours(-6)}
                className="py-1 rounded border border-slate-700/60 bg-slate-900/80 text-slate-200 hover:border-sky-400 text-[10px] font-mono-tabular cursor-pointer"
              >
                −6h
              </button>
              <button
                type="button"
                onClick={() => onJumpHours(6)}
                className="py-1 rounded border border-slate-700/60 bg-slate-900/80 text-slate-200 hover:border-sky-400 text-[10px] font-mono-tabular cursor-pointer"
              >
                +6h
              </button>
              <button
                type="button"
                onClick={() => onJumpYears(-1)}
                className="py-1 rounded border border-slate-700/60 bg-slate-900/80 text-slate-200 hover:border-sky-400 text-[10px] font-mono-tabular cursor-pointer"
              >
                −1y
              </button>
              <button
                type="button"
                onClick={() => onJumpYears(1)}
                className="py-1 rounded border border-slate-700/60 bg-slate-900/80 text-slate-200 hover:border-sky-400 text-[10px] font-mono-tabular cursor-pointer"
              >
                +1y
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="inline-flex items-center gap-1 text-[10.5px] text-slate-300 shrink-0">
                <Calendar className="w-3 h-3 text-amber-300" />
                Jump Date
              </span>
              <input
                type="date"
                aria-label="Earth Disk Controller jump to UTC date"
                value={new Date(snap.simTimeMs).toISOString().slice(0, 10)}
                onChange={(e) => {
                  if (e.target.value) onSetYearDate(e.target.value);
                }}
                className="bg-slate-900/95 text-slate-100 border border-slate-600/60 rounded px-2 py-0.5 text-[10.5px] font-mono-tabular cursor-pointer"
              />
            </div>
          </div>

          {/* Time Warp Slider & Presets */}
          <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 space-y-2">
            <div className="flex justify-between text-[10.5px] text-slate-200">
              <span className="inline-flex items-center gap-1 font-semibold">
                <FastForward className="w-3.5 h-3.5 text-sky-300" />
                Time Warp Speed
              </span>
              <span className="font-mono-tabular text-sky-300 font-semibold">
                {formatTimeSpeedLabel(snap.timeSpeed)}
              </span>
            </div>
            <input
              type="range"
              aria-label="Time warp speed slider"
              min={0}
              max={1}
              step={0.01}
              value={ratioFromWarpSpeed(snap.timeSpeedMag)}
              onChange={(e) => onSetTimeWarpSpeed(warpSpeedFromRatio(Number(e.target.value)))}
              onPointerUp={blurOnDone}
              className="w-full h-1.5 accent-sky-400 cursor-pointer"
            />
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  [1, '1×'],
                  [60, '1m/s'],
                  [3600, '1h/s'],
                  [86400, '1d/s'],
                  [2592000, '30d/s'],
                  [34713360, '1.1y/s'],
                  [31557600000, '1000y/s'],
                ] as const
              ).map(([mag, lbl]) => (
                <button
                  key={mag}
                  type="button"
                  onClick={() => onSetTimeWarpSpeed(mag)}
                  className={`py-1 rounded border text-[10px] font-mono-tabular cursor-pointer ${
                    snap.speedValue !== '0' && Math.abs(snap.timeSpeedMag - mag) <= Math.max(0.5, mag * 0.1)
                      ? 'bg-sky-500 text-slate-950 border-sky-300 font-semibold'
                      : 'bg-slate-900/75 border-slate-700/60 text-slate-300 hover:border-sky-400'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Seasonal Orbit & Solstices */}
          <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 space-y-2">
            <div className="flex justify-between text-[10.5px] text-slate-200">
              <span className="font-semibold text-sky-200">Day of Year / Season Snow</span>
              <span className="font-mono-tabular text-amber-300">
                Day {snap.dayOfYear} ({formatDayOfYearLabel(snap.dayOfYear)})
              </span>
            </div>
            <input
              type="range"
              aria-label="Day of year season slider"
              min={1}
              max={365}
              value={snap.dayOfYear}
              onChange={(e) => onDayOfYear(Number(e.target.value))}
              onPointerUp={blurOnDone}
              className="w-full h-1.5 accent-amber-400 cursor-pointer"
            />
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  ['mar', 'Mar Eq'],
                  ['jun', 'Cancer'],
                  ['sep', 'Sep Eq'],
                  ['dec', 'Capri'],
                ] as const
              ).map(([s, lbl]) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onSeason(s)}
                  className="py-1 rounded border border-slate-700/60 bg-slate-900/80 hover:border-amber-400 text-slate-200 text-[10px] font-medium cursor-pointer"
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Celestial Rides & Sun/Moon Optics */}
          <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 space-y-2">
            <div className="text-[10.5px] font-semibold text-slate-300">
              Celestial Motions &amp; Sky Rides
            </div>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => onStartCelestialMotion('sunDay')}
                className="px-2 py-1 rounded border border-slate-700/60 bg-slate-900/75 hover:border-amber-400 text-amber-200 text-[10.5px] text-left cursor-pointer"
              >
                Sun Day Cycle (1h/s)
              </button>
              <button
                type="button"
                onClick={() => onStartCelestialMotion('moonCycle')}
                className="px-2 py-1 rounded border border-slate-700/60 bg-slate-900/75 hover:border-indigo-400 text-indigo-200 text-[10.5px] text-left cursor-pointer"
              >
                Moon 29.5d (1d/s)
              </button>
              <button
                type="button"
                onClick={() => onStartCelestialMotion('tropicsYear')}
                className="px-2 py-1 rounded border border-slate-700/60 bg-slate-900/75 hover:border-sky-400 text-sky-200 text-[10.5px] text-left cursor-pointer"
              >
                Seasons Year (30d/s)
              </button>
              <button
                type="button"
                onClick={() => onStartCelestialMotion('sarosMultiYear')}
                className="px-2 py-1 rounded border border-slate-700/60 bg-slate-900/75 hover:border-teal-400 text-teal-200 text-[10.5px] text-left cursor-pointer"
              >
                Saros 18.6y (1.1y/s)
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  ['real', 'Ride 1×'],
                  ['day', '1d/30s'],
                  ['ana', 'Analemma'],
                ] as const
              ).map(([r, lbl]) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => (snap.ride === r ? onStopRide() : onStartRide(r))}
                  className={`py-1 rounded border text-[10px] font-semibold cursor-pointer ${
                    snap.ride === r
                      ? 'bg-amber-500 text-slate-950 border-amber-300'
                      : 'bg-slate-900/80 border-slate-700/60 text-slate-200 hover:border-amber-400'
                  }`}
                >
                  {lbl}
                </button>
              ))}
              <button
                type="button"
                onClick={onStopRide}
                className="py-1 rounded border border-slate-700/60 bg-slate-900/80 hover:border-rose-400 text-rose-200 text-[10px] cursor-pointer"
              >
                Stop Ride
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-700/40">
              {(
                [
                  ['sunMoon', 'Sun & Moon'],
                  ['dayNight', 'Day / Night'],
                  ['terminatorLine', 'Terminator line'],
                  ['seasonalSnow', 'Seasonal Snow'],
                  ['sunTrack', 'Sun Analemma'],
                  ['moonTrack', 'Moon Analemma'],
                  ['radialTimeZones', 'Radial Zones (Flat)'],
                  ['actualTimeZones', 'Actual Time Zones'],
                  ['constellations', 'Constellations (N & S)'],
                  ['wanderingStars', 'Wandering Stars (5)'],
                  ['secondSunCusp', '2nd Sun Cusp'],
                  ['kobayashiOuter', 'Kobayashi 32 Lands'],
                  ['antarcticaPins', 'Antarctica Stations'],
                  ['coffeeCup', 'Cup Caustic'],
                ] as Array<[keyof LayerToggles, string]>
              ).map(([k, lbl]) => (
                <label key={k} className="inline-flex items-center gap-1.5 cursor-pointer select-none text-[10.5px] text-slate-300">
                  <input
                    type="checkbox"
                    checked={snap.layers[k]}
                    onChange={(e) => onSetLayer(k, e.target.checked)}
                    className="accent-amber-400 rounded cursor-pointer"
                  />
                  <span className="truncate">{lbl}</span>
                </label>
              ))}
            </div>

            {onSetDomeParams && (
              <div className="pt-2 border-t border-slate-700/40 space-y-2">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-semibold text-cyan-200 uppercase tracking-wider">
                    Aqueous Firmament &amp; TIR Optics
                  </span>
                  <span className="font-mono text-cyan-300">
                    r≈{Math.round(snap.domeCausticRadiusKm).toLocaleString('en-US')} km · {snap.domeHotspotBounceCount}B / {snap.domeTirBounceCount} TIR
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    aria-pressed={snap.firmamentShape === 'waterSphere'}
                    onClick={() => onSetDomeParams({ shape: 'waterSphere' })}
                    className={`py-1 px-2 rounded border text-[10px] font-semibold cursor-pointer ${
                      snap.firmamentShape === 'waterSphere'
                        ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                        : 'bg-slate-900/70 text-slate-300 border-slate-700/60'
                    }`}
                  >
                    Full Water Sphere
                  </button>
                  <button
                    type="button"
                    aria-pressed={snap.firmamentShape === 'upperCap'}
                    onClick={() => onSetDomeParams({ shape: 'upperCap' })}
                    className={`py-1 px-2 rounded border text-[10px] font-semibold cursor-pointer ${
                      snap.firmamentShape === 'upperCap'
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-slate-900/70 text-slate-300 border-slate-700/60'
                    }`}
                  >
                    Upper Cap Dome
                  </button>
                </div>
                <label className="block space-y-0.5">
                  <div className="flex items-center justify-between text-[10px] text-slate-300">
                    <span>Firmament Height (H)</span>
                    <span className="font-mono text-amber-200">{Math.round(snap.domeHeight)} u</span>
                  </div>
                  <input
                    type="range"
                    min={MIN_DOME_HEIGHT}
                    max={MAX_DOME_HEIGHT}
                    step={20}
                    value={snap.domeHeight}
                    onChange={(e) => onSetDomeParams({ height: Number(e.target.value) })}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </label>
                <label className="block space-y-0.5">
                  <div className="flex items-center justify-between text-[10px] text-slate-300">
                    <span>Sphere Convexity (p)</span>
                    <span className="font-mono text-amber-200">p = {snap.domeConvexity.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={MIN_DOME_CONVEXITY}
                    max={MAX_DOME_CONVEXITY}
                    step={0.05}
                    value={snap.domeConvexity}
                    onChange={(e) => onSetDomeParams({ convexity: Number(e.target.value) })}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </label>
                <label className="block space-y-0.5">
                  <div className="flex items-center justify-between text-[10px] text-slate-300">
                    <span>Water Index (n_w) · θc {snap.domeCriticalAngleDeg.toFixed(1)}°</span>
                    <span className="font-mono text-cyan-300">
                      {snap.firmamentWaterIor.toFixed(3)} · R {snap.domeAvgFresnelPct.toFixed(0)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={MIN_WATER_IOR}
                    max={MAX_WATER_IOR}
                    step={0.005}
                    value={snap.firmamentWaterIor}
                    onChange={(e) => onSetDomeParams({ waterIor: Number(e.target.value) })}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </label>
                <label className="block space-y-0.5">
                  <div className="flex items-center justify-between text-[10px] text-slate-300">
                    <span>Water Shell Thickness</span>
                    <span className="font-mono text-teal-200">{Math.round(snap.firmamentShellThickness)} u</span>
                  </div>
                  <input
                    type="range"
                    min={MIN_SHELL_THICKNESS}
                    max={MAX_SHELL_THICKNESS}
                    step={10}
                    value={snap.firmamentShellThickness}
                    onChange={(e) => onSetDomeParams({ shellThickness: Number(e.target.value) })}
                    className="w-full accent-teal-400 cursor-pointer"
                  />
                </label>
              </div>
            )}

            <div className="pt-2 border-t border-slate-700/40 space-y-1.5">
              <div className="text-[10px] font-semibold text-indigo-200 uppercase tracking-wider">
                Celestial Night Sky Presets
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    onViewConstellationHemisphere('north');
                    blurOnDone(e);
                  }}
                  className="py-1.5 px-2 rounded border border-indigo-400/50 bg-indigo-950/60 hover:bg-indigo-900/70 text-indigo-100 text-[10.5px] font-semibold cursor-pointer text-left"
                >
                  ★ Northern Night Sky
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    onViewConstellationHemisphere('south');
                    blurOnDone(e);
                  }}
                  className="py-1.5 px-2 rounded border border-sky-400/50 bg-sky-950/60 hover:bg-sky-900/70 text-sky-100 text-[10.5px] font-semibold cursor-pointer text-left"
                >
                  ★ Southern Night Sky
                </button>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  onApplyPreset('union');
                  blurOnDone(e);
                }}
                className={`w-full py-1.5 px-2 rounded border text-[10.5px] font-semibold cursor-pointer text-left transition-colors ${
                  snap.tfeUnionMode
                    ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                    : 'border-cyan-400/55 bg-cyan-950/55 hover:bg-cyan-900/65 text-cyan-100'
                }`}
              >
                ☀ Union Glacier Dec 14 TFE · 24h Sun vs Flat Disk
              </button>
              {onActivateVisionDome && (
                <button
                  type="button"
                  onClick={(e) => {
                    onActivateVisionDome('puntaArenas', { phase: 'sunrise' });
                    blurOnDone(e);
                  }}
                  className={`w-full py-1.5 px-2 rounded border text-[10.5px] font-semibold cursor-pointer text-left transition-colors ${
                    snap.tfeUnionMode && snap.tfeStationId === 'puntaArenas'
                      ? 'bg-amber-400 text-slate-950 border-amber-200'
                      : 'border-amber-400/55 bg-amber-950/45 hover:bg-amber-900/60 text-amber-100'
                  }`}
                >
                  ◐ Punta Arenas · Atmospheric Vision Dome (Rise / Set)
                </button>
              )}
            </div>

            <div className="pt-2 border-t border-slate-700/40 space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-semibold text-amber-200 uppercase tracking-wider">
                  Clean Analemma &amp; Tilt
                </span>
                <button
                  type="button"
                  onClick={() => (onOpenSkySubTab ? onOpenSkySubTab('analemma') : onSelectBottomTab('sky'))}
                  className="text-[10px] text-amber-300 hover:underline cursor-pointer"
                >
                  Open Tab →
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    onAnalemmaPreset({ target: 'sun', viewPreset: 'oblique', clearDistractions: true });
                    blurOnDone(e);
                  }}
                  className="py-1.5 px-2 rounded border border-amber-400/60 bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 text-[10.5px] font-semibold cursor-pointer"
                >
                  ☀ Sun Analemma
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    onAnalemmaPreset({ target: 'moon', viewPreset: 'oblique', clearDistractions: true });
                    blurOnDone(e);
                  }}
                  className="py-1.5 px-2 rounded border border-sky-400/60 bg-sky-500/20 hover:bg-sky-500/30 text-sky-100 text-[10.5px] font-semibold cursor-pointer"
                >
                  ☾ Moon Analemma
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    ['top', 'Top'],
                    ['oblique', '45°'],
                    ['groundUp', 'Up ↑'],
                    ['horizon', 'Edge'],
                    ['fromEurope', 'From Europe'],
                    ['foregroundSpin', 'Spin Earth ⟳'],
                  ] as const
                ).map(([vp, lbl]) => (
                  <button
                    key={vp}
                    type="button"
                    onClick={() => onAnalemmaPreset({ viewPreset: vp, clearDistractions: true })}
                    className="py-1 rounded border border-slate-700/60 bg-slate-900/80 hover:border-amber-400 text-slate-200 text-[10px] cursor-pointer"
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : activeTab === 'move' ? (
        <div className="overflow-y-auto drawer-scroll px-3.5 py-3 space-y-3 text-xs">
          {/* Steuerungskreis lives exclusively in the bottom-right corner */}
          <div className="p-2.5 rounded-lg bg-slate-900/85 border border-cyan-400/40 flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold text-cyan-300 uppercase tracking-wider">
                Steuerungskreis (Bottom-Right)
              </div>
              <div className="text-[10px] text-slate-400">
                Live Plane-of-Inertia minimap joystick stays pinned bottom-right
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                onToggleKugel();
                blurOnDone(e);
              }}
              className={`px-2.5 py-1 rounded border text-[10px] font-semibold shrink-0 cursor-pointer ${
                kugelOpen
                  ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                  : 'bg-slate-800 text-cyan-200 border-cyan-400/50 hover:border-cyan-300'
              }`}
            >
              {kugelOpen ? 'Shown' : 'Show Kugel'}
            </button>
          </div>

          {/* WASD Target & D-Pad */}
          <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-200">WASD Moves</span>
              <div className="inline-flex rounded bg-slate-900/90 border border-slate-700/60 p-0.5 gap-0.5">
                <button
                  type="button"
                  onClick={() => onSetWasdTarget('lighthouse')}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                    snap.wasdTarget === 'lighthouse'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Lighthouse
                </button>
                <button
                  type="button"
                  onClick={() => onSetWasdTarget('map')}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                    snap.wasdTarget === 'map'
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Map
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1 max-w-[190px] mx-auto">
              <button
                type="button"
                title="Rotate Counter-Clockwise (Q)"
                onClick={() => onRotateStep(-25)}
                className="py-1.5 rounded border border-slate-700/60 bg-slate-900/80 hover:border-sky-400 text-slate-200 inline-flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Move Forward (W)"
                onPointerDown={() => onVirtualKey('KeyW', true)}
                onPointerUp={() => onVirtualKey('KeyW', false)}
                onPointerLeave={() => onVirtualKey('KeyW', false)}
                onClick={() => onNudgeWasd('KeyW', false)}
                className="py-1.5 rounded border border-amber-400/50 bg-amber-500/20 hover:bg-amber-500/35 text-amber-100 inline-flex items-center justify-center cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Rotate Clockwise (E)"
                onClick={() => onRotateStep(25)}
                className="py-1.5 rounded border border-slate-700/60 bg-slate-900/80 hover:border-sky-400 text-slate-200 inline-flex items-center justify-center cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Strafe Left (A)"
                onPointerDown={() => onVirtualKey('KeyA', true)}
                onPointerUp={() => onVirtualKey('KeyA', false)}
                onPointerLeave={() => onVirtualKey('KeyA', false)}
                onClick={() => onNudgeWasd('KeyA', false)}
                className="py-1.5 rounded border border-amber-400/50 bg-amber-500/20 hover:bg-amber-500/35 text-amber-100 inline-flex items-center justify-center cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Toggle Lighthouse Eye View"
                onClick={onToggleEyeView}
                className={`py-1.5 rounded border inline-flex items-center justify-center cursor-pointer ${
                  snap.eyeView
                    ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                    : 'bg-slate-900/80 border-slate-700/60 text-amber-300'
                }`}
              >
                <LighthouseIcon className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Strafe Right (D)"
                onPointerDown={() => onVirtualKey('KeyD', true)}
                onPointerUp={() => onVirtualKey('KeyD', false)}
                onPointerLeave={() => onVirtualKey('KeyD', false)}
                onClick={() => onNudgeWasd('KeyD', false)}
                className="py-1.5 rounded border border-amber-400/50 bg-amber-500/20 hover:bg-amber-500/35 text-amber-100 inline-flex items-center justify-center cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Lower Eye / Zoom In (F)"
                onClick={() => onZoomStep(0.75)}
                className="py-1.5 rounded border border-slate-700/60 bg-slate-900/80 hover:border-sky-400 text-slate-200 inline-flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Move Back (S)"
                onPointerDown={() => onVirtualKey('KeyS', true)}
                onPointerUp={() => onVirtualKey('KeyS', false)}
                onPointerLeave={() => onVirtualKey('KeyS', false)}
                onClick={() => onNudgeWasd('KeyS', false)}
                className="py-1.5 rounded border border-amber-400/50 bg-amber-500/20 hover:bg-amber-500/35 text-amber-100 inline-flex items-center justify-center cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Raise Eye / Zoom Out (R)"
                onClick={() => onZoomStep(1.33)}
                className="py-1.5 rounded border border-slate-700/60 bg-slate-900/80 hover:border-sky-400 text-slate-200 inline-flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Eye Z Altitude & Camera Angles */}
          <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[10.5px] font-semibold text-slate-200">
                Eye Z Altitude Presets &amp; Camera
              </div>
              <span className="text-[9.5px] text-slate-400">Space / C = Up / Down</span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {EYE_ALT_PRESETS.map((p) => {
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
                    title={p.title}
                    onClick={() => onToggleEyeAltitudePreset(p.id)}
                    className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-0.5 rounded border text-[9.5px] font-semibold cursor-pointer ${
                      active
                        ? p.id === 'diver'
                          ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                          : 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-slate-900/80 border-slate-700/60 text-slate-200 hover:border-amber-400'
                    }`}
                  >
                    {p.id === 'diver' && <Waves className="w-3 h-3" />}
                    {p.id === 'ground' && <Footprints className="w-3 h-3" />}
                    {p.id === 'lighthouse' && <LighthouseIcon className="w-3 h-3" />}
                    {p.id === 'airliner' && <Plane className="w-3 h-3" />}
                    {p.id === 'stratos35km' && <ArrowUp className="w-3 h-3" />}
                    {p.id === 'iss' && <Orbit className="w-3 h-3" />}
                    {p.id === 'moon' && <Moon className="w-3 h-3" />}
                    {p.id === 'sun' && <Sun className="w-3 h-3" />}
                    <span className="truncate w-full text-center">{p.label}</span>
                  </button>
                );
              })}
            </div>

            <div>
              <div className="flex justify-between text-[10.5px] text-slate-300 mb-0.5">
                <span>Lighthouse Height (Z · 0m – 6,000 km)</span>
                <span className="font-mono-tabular text-amber-300">{formatAglLabel(snap.agl)}</span>
              </div>
              <input
                type="range"
                aria-label="Move tab Lighthouse Z height slider"
                min={0}
                max={1000}
                step={1}
                value={aglToSliderValue(snap.agl)}
                onChange={(e) => onSetAgl(sliderValueToAgl(Number(e.target.value)))}
                onPointerUp={blurOnDone}
                className="w-full h-1.5 accent-amber-400 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-4 gap-1">
              {(['top', 'tilt', 'edge'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => onCameraPresetView(v)}
                  className="py-1 rounded border border-slate-700/60 bg-slate-900/80 hover:border-sky-400 text-slate-200 text-[10px] capitalize cursor-pointer"
                >
                  {v}
                </button>
              ))}
              <button
                type="button"
                onClick={onToggleGlobe}
                className={`py-1 rounded border text-[10px] font-semibold cursor-pointer ${
                  snap.globeMode
                    ? 'bg-sky-500 text-slate-950 border-sky-300'
                    : 'bg-slate-900/80 border-slate-700/60 text-sky-200 hover:border-sky-400'
                }`}
              >
                {snap.globeMode ? 'Earth plane view' : 'Globus view'}
              </button>
            </div>
          </div>

          {/* Zoom, Rotation & Underside Flip */}
          <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 space-y-2">
            <div>
              <div className="flex justify-between text-[10.5px] text-slate-300 mb-0.5">
                <span className="inline-flex items-center gap-1">
                  <ZoomIn className="w-3 h-3 text-sky-300" />
                  Zoom Distance
                </span>
                <span className="font-mono-tabular text-sky-300">{Math.round(snap.camDist)}</span>
              </div>
              <input
                type="range"
                aria-label="Zoom distance slider"
                min={5}
                max={3800}
                step={5}
                value={Math.min(3800, Math.max(5, Math.round(snap.camDist)))}
                onChange={(e) => onSetZoomDistance(Number(e.target.value))}
                onPointerUp={blurOnDone}
                className="w-full h-1.5 accent-sky-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-[10.5px] text-slate-300 mb-0.5">
                <span>Disk Rotation</span>
                <span className="font-mono-tabular text-amber-300">{Math.round(snap.camRotDeg)}°</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onRotateStep(-45)}
                  className="px-1.5 py-0.5 rounded border border-slate-700/60 bg-slate-900/80 text-[10px] text-slate-200 cursor-pointer"
                >
                  −45°
                </button>
                <input
                  type="range"
                  aria-label="Disk rotation slider"
                  min={0}
                  max={360}
                  value={Math.round(((snap.camRotDeg % 360) + 360) % 360)}
                  onChange={(e) => onSetDiskRotationDeg(Number(e.target.value))}
                  onPointerUp={blurOnDone}
                  className="flex-1 h-1.5 accent-amber-400 cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => onRotateStep(45)}
                  className="px-1.5 py-0.5 rounded border border-slate-700/60 bg-slate-900/80 text-[10px] text-slate-200 cursor-pointer"
                >
                  +45°
                </button>
              </div>
            </div>

            {!snap.globeMode && (
              <div className="space-y-1.5 pt-1 border-t border-slate-700/40">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] text-slate-300">
                    Plate Flip ({Math.round(snap.flipDeg)}°)
                  </span>
                  <div className="inline-flex gap-1">
                    {(['x', 'z'] as const).map((ax) => (
                      <button
                        key={ax}
                        type="button"
                        onClick={() => onSetFlipAxis(ax)}
                        className={`px-2 py-0.5 rounded border text-[10px] uppercase cursor-pointer ${
                          snap.flipAxis === ax
                            ? 'bg-purple-600/85 border-purple-400 text-white font-semibold'
                            : 'bg-slate-900/75 border-slate-700/60 text-slate-300'
                        }`}
                      >
                        Axis {ax}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onFlipStep(-45)}
                    className="px-1.5 py-0.5 rounded border border-slate-700/60 bg-slate-900/80 text-[10px] text-slate-200 cursor-pointer"
                  >
                    −45°
                  </button>
                  <input
                    type="range"
                    aria-label="Disk flip angle slider"
                    min={0}
                    max={360}
                    value={Math.round(((snap.flipDeg % 360) + 360) % 360)}
                    onChange={(e) => onSetDiskFlipDeg(Number(e.target.value))}
                    onPointerUp={blurOnDone}
                    className="flex-1 h-1.5 accent-purple-400 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={onToggleFlip}
                    className="px-1.5 py-0.5 rounded border border-purple-400/60 bg-purple-600/30 text-[10px] text-purple-100 cursor-pointer"
                  >
                    {snap.flipped ? '0°' : '180°'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* HUD & Bottom Tray Launchers */}
          <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 space-y-2">
            <div className="text-[10.5px] font-semibold text-slate-300">
              Screen HUD, Trays &amp; Window Controls
            </div>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={onToggleMainBar}
                className={`py-1 rounded border text-[10px] font-semibold cursor-pointer ${
                  mainBarVisible
                    ? 'bg-sky-600/80 border-sky-400 text-white'
                    : 'bg-slate-900/75 border-slate-700/60 text-slate-300'
                }`}
              >
                Top Bar
              </button>
              <button
                type="button"
                onClick={onToggleBottomNav}
                className={`py-1 rounded border text-[10px] font-semibold cursor-pointer ${
                  bottomNavVisible
                    ? 'bg-emerald-600/80 border-emerald-400 text-white'
                    : 'bg-slate-900/75 border-slate-700/60 text-slate-300'
                }`}
              >
                Bottom Nav
              </button>
              <button
                type="button"
                onClick={onZenMode}
                className="inline-flex items-center justify-center gap-1 py-1 rounded border border-rose-500/50 bg-rose-950/40 hover:bg-rose-900/60 text-rose-200 text-[10px] font-semibold cursor-pointer"
              >
                <EyeOff className="w-3 h-3" />
                Zen
              </button>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1">
              {(
                [
                  ['views', 'Views'],
                  ['inspect', 'Inspect'],
                  ['layers', 'Layers'],
                  ['sky', 'Sun & Moon'],
                  ['antarctica', 'Antarctica'],
                  ['move', 'Move'],
                ] as const
              ).map(([tab, lbl]) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => onSelectBottomTab(tab)}
                  className="py-1 rounded border border-slate-700/60 bg-slate-900/80 hover:border-amber-400 text-slate-200 text-[10px] cursor-pointer"
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : activeTab === 'layers' ? (
        <div className="overflow-y-auto drawer-scroll px-3.5 py-3 space-y-3 text-xs">
          {/* Live Overlays & Craft Routes */}
          <div className="p-2.5 rounded-lg bg-slate-900/85 border border-indigo-400/35 space-y-2">
            <div className="text-[11px] font-semibold text-indigo-200 uppercase tracking-wider">
              Live Overlays, Flights, Yachts &amp; Weather
            </div>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={onToggleFlightHud}
                className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded border text-[10px] font-semibold cursor-pointer ${
                  flightHudOpen || snap.layers.flightRoutes
                    ? 'bg-sky-500 text-slate-950 border-sky-300'
                    : 'bg-slate-800/80 border-slate-700/60 text-sky-200 hover:border-sky-400'
                }`}
              >
                <Plane className="w-3 h-3" />
                Flights
              </button>
              <button
                type="button"
                onClick={onToggleYachtHud}
                className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded border text-[10px] font-semibold cursor-pointer ${
                  yachtHudOpen || snap.layers.yachtRoutes
                    ? 'bg-teal-500 text-slate-950 border-teal-300'
                    : 'bg-slate-800/80 border-slate-700/60 text-teal-200 hover:border-teal-400'
                }`}
              >
                <Anchor className="w-3 h-3" />
                Yachts
              </button>
              <button
                type="button"
                onClick={onToggleWeatherPanel}
                className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded border text-[10px] font-semibold cursor-pointer ${
                  weatherPanelOpen || snap.layers.weatherClouds
                    ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                    : 'bg-slate-800/80 border-slate-700/60 text-cyan-200 hover:border-cyan-400'
                }`}
              >
                <Cloud className="w-3 h-3" />
                Weather
              </button>
              <button
                type="button"
                onClick={() => onSetLayer('subseaCables', !snap.layers.subseaCables)}
                className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded border text-[10px] font-semibold cursor-pointer ${
                  snap.layers.subseaCables
                    ? 'bg-sky-400 text-slate-950 border-sky-200'
                    : 'bg-slate-800/80 border-slate-700/60 text-sky-200 hover:border-sky-400'
                }`}
              >
                <Cable className="w-3 h-3" />
                Cables
              </button>
              <button
                type="button"
                onClick={onToggleIssHud}
                className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded border text-[10px] font-semibold cursor-pointer ${
                  issHudOpen || snap.layers.issOrbit
                    ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                    : 'bg-slate-800/80 border-slate-700/60 text-cyan-200 hover:border-cyan-400'
                }`}
              >
                <Orbit className="w-3 h-3" />
                ISS
              </button>
              <button
                type="button"
                onClick={() => onSetLayer('disasters', !snap.layers.disasters)}
                className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded border text-[10px] font-semibold cursor-pointer ${
                  snap.layers.disasters
                    ? 'bg-orange-500 text-slate-950 border-orange-300'
                    : 'bg-slate-800/80 border-slate-700/60 text-orange-200 hover:border-orange-400'
                }`}
              >
                <Flame className="w-3 h-3" />
                Quakes
              </button>
            </div>

            {/* Flight Route & Cockpit */}
            <div className="space-y-1 pt-1 border-t border-slate-700/45">
              <div className="flex items-center justify-between gap-1.5">
                <select
                  aria-label="Flight route selector"
                  value={snap.flight.activeRouteId}
                  onChange={(e) => {
                    if (!snap.layers.flightRoutes) onSetLayer('flightRoutes', true);
                    onSelectFlightRoute(e.target.value);
                  }}
                  className="flex-1 min-w-0 bg-slate-900/95 text-slate-100 border border-slate-600/60 rounded px-2 py-1 text-[10.5px] cursor-pointer"
                >
                  {COMMERCIAL_FLIGHTS.map((fl) => (
                    <option key={fl.id} value={fl.id}>
                      ✈ {fl.code}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={onToggleCockpitView}
                  className={`px-2 py-1 rounded border text-[10px] font-semibold shrink-0 cursor-pointer ${
                    snap.flight.cockpitView
                      ? 'bg-sky-500 text-slate-950 border-sky-300'
                      : 'bg-slate-800 text-sky-200 border-sky-400/50'
                  }`}
                >
                  Cockpit
                </button>
                <button
                  type="button"
                  onClick={() => onFocusIssOverview('flights')}
                  className="px-2 py-1 rounded border border-cyan-400/45 bg-cyan-500/15 text-cyan-200 text-[10px] font-semibold shrink-0 cursor-pointer"
                >
                  ISS
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('history');
                  setHistorySubView('diversions');
                }}
                className="w-full py-1 px-2 rounded border border-rose-400/50 bg-rose-500/15 hover:bg-rose-500/25 text-rose-100 text-[10px] font-semibold cursor-pointer text-center"
              >
                Compare Planned vs Diverted Routes &amp; Headlines (Globe &amp; Flat)
              </button>

              {/* Yacht Route & Bow Ride */}
              <div className="flex items-center justify-between gap-1.5">
                <select
                  aria-label="Yacht voyage selector"
                  value={snap.yacht.activeRouteId}
                  onChange={(e) => {
                    if (!snap.layers.yachtRoutes) onSetLayer('yachtRoutes', true);
                    onSelectYachtRoute(e.target.value);
                  }}
                  className="flex-1 min-w-0 bg-slate-900/95 text-slate-100 border border-slate-600/60 rounded px-2 py-1 text-[10.5px] cursor-pointer"
                >
                  {WORLD_RECORD_YACHTS.map((yt) => (
                    <option key={yt.id} value={yt.id}>
                      ⛵ {yt.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={onToggleBowView}
                  className={`px-2 py-1 rounded border text-[10px] font-semibold shrink-0 cursor-pointer ${
                    snap.yacht.bowView
                      ? 'bg-teal-500 text-slate-950 border-teal-300'
                      : 'bg-slate-800 text-teal-200 border-teal-400/50'
                  }`}
                >
                  Bow Ride
                </button>
                <button
                  type="button"
                  onClick={() => onFocusIssOverview('yachts')}
                  className="px-2 py-1 rounded border border-cyan-400/45 bg-cyan-500/15 text-cyan-200 text-[10px] font-semibold shrink-0 cursor-pointer"
                >
                  ISS
                </button>
              </div>
            </div>

            {/* Weather 3D Filters */}
            <div className="space-y-1.5 pt-1 border-t border-slate-700/45">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10.5px] font-semibold text-cyan-200">
                  Weather 3D Cloud Decks
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onSetWeatherRealAlt(!snap.weather.realAltMode)}
                    className={`px-1.5 py-0.5 rounded border text-[10px] cursor-pointer ${
                      snap.weather.realAltMode
                        ? 'bg-cyan-500 text-slate-950 border-cyan-300 font-semibold'
                        : 'bg-slate-800 border-slate-700 text-slate-300'
                    }`}
                  >
                    {snap.weather.realAltMode ? 'Real Alt' : 'Exag Alt'}
                  </button>
                  <button
                    type="button"
                    onClick={onRefreshWeather}
                    className="px-1.5 py-0.5 rounded border border-cyan-400/50 bg-cyan-500/15 text-cyan-200 text-[10px] cursor-pointer"
                  >
                    Sync
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    ['showLowClouds', 'low', 'Low'],
                    ['showMidClouds', 'mid', 'Mid'],
                    ['showHighClouds', 'high', 'High'],
                    ['showPrecip', 'precip', 'Precip'],
                  ] as const
                ).map(([field, optKey, lbl]) => {
                  const active = snap.weather[field];
                  return (
                    <button
                      key={field}
                      type="button"
                      onClick={() => onSetWeatherFilters({ [optKey]: !active })}
                      className={`py-1 rounded border text-[10px] font-medium cursor-pointer ${
                        active
                          ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                          : 'bg-slate-900/75 border-slate-700/60 text-slate-400'
                      }`}
                    >
                      {lbl}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Complete Layer Checklist + Wireframe Colors */}
          <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 space-y-2">
            <div className="text-[11px] font-semibold text-slate-200">
              All Surface, Seafloor &amp; Label Layers
            </div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-[10.5px] text-slate-300">
              {(
                [
                  ['water', 'Water surface'],
                  ['flatOceans', 'Flat oceans'],
                  ['graticule', 'Lat/lon grid'],
                  ['dayNight', 'Day / night'],
                  ['terminatorLine', 'Terminator line'],
                  ['sunMoon', 'Sun & moon'],
                  ['seasonalSnow', 'Seasonal snow'],
                  ['sunTrack', 'Sun year track'],
                  ['radialTimeZones', 'Radial time zones'],
                  ['actualTimeZones', 'Actual time zones'],
                  ['constellations', 'Constellations'],
                  ['magDots', 'Magnetic dots'],
                  ['magLines', 'Magnetic lines'],
                  ['magRings', 'Ring magnets'],
                  ['aurora', 'Arctic aurora'],
                  ['historyMap', 'History map'],
                  ['seaDots', 'Sea depth dots'],
                  ['seaLines', 'Sea depth lines'],
                  ['issOrbit', 'ISS orbit & trail'],
                  ['subseaCables', 'Subsea cables'],
                  ['flightRoutes', 'Flight routes'],
                  ['flightRadar', 'Flight Radar (Yellow Planes)'],
                  ['yachtRoutes', 'World yachts'],
                  ['weatherClouds', 'Weather clouds'],
                  ['disasters', 'Quakes & Volcanoes'],
                  ['legend', 'Dynamic legend'],
                  ['cityLabels', 'City labels'],
                  ['historyNames', 'Antique & history names'],
                  ['lidarLabels', 'LiDAR sites'],
                  ['peakLabels', 'Peak labels'],
                  ['trenchLabels', 'Trench labels'],
                  ['geoLabels', 'Region names'],
                  ['autoCullZoomLabels', 'Auto-hide zoomed labels'],
                  ['altitudeSlice', 'Altitude plane'],
                  ['navRig', 'Compass nav rig'],
                  ['coffeeCup', 'Cup caustic'],
                  ['secondSunCusp', '2nd Sun cusp'],
                  ['wanderingStars', 'Wandering Stars (5)'],
                  ['kobayashiOuter', 'Kobayashi 32 Lands'],
                  ['antarcticaPins', 'Antarctica Stations'],
                  ['faceted', 'Faceted mesh'],
                  ['wireframe', 'Wireframe'],
                ] as Array<[keyof LayerToggles, string]>
              ).map(([key, label]) => (
                <label key={key} className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={snap.layers[key]}
                    onChange={(e) => {
                      onSetLayer(key, e.target.checked);
                      e.currentTarget.blur();
                    }}
                    className="accent-sky-400 rounded cursor-pointer"
                  />
                  <span className="truncate">{label}</span>
                </label>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-700/50 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[10.5px] text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <Grid3x3 className="w-3.5 h-3.5 text-sky-300" />
                  Wireframe Mesh Color
                </span>
                <span className="font-mono-tabular text-slate-400">{snap.wireframeColor}</span>
              </div>
              <div className="grid grid-cols-5 gap-1 p-1.5 rounded-md bg-slate-900/90 border border-slate-600/50">
                {WIREFRAME_COLOR_SWATCHES.map((sw) => (
                  <button
                    key={sw.hex}
                    type="button"
                    title={sw.label}
                    onClick={() => {
                      if (!snap.layers.wireframe) onSetLayer('wireframe', true);
                      onSetWireframeColor(sw.hex);
                    }}
                    style={{ backgroundColor: sw.hex }}
                    className={`h-5 rounded border cursor-pointer ${
                      snap.wireframeColor.toLowerCase() === sw.hex.toLowerCase()
                        ? 'border-sky-300 ring-1 ring-sky-300 scale-105'
                        : 'border-slate-700 opacity-85 hover:opacity-100'
                    }`}
                  />
                ))}
                <input
                  type="color"
                  aria-label="Layers tab wireframe color"
                  value={snap.wireframeColor}
                  onChange={(e) => {
                    if (!snap.layers.wireframe) onSetLayer('wireframe', true);
                    onSetWireframeColor(e.target.value);
                  }}
                  className="w-full h-5 rounded border border-slate-600/70 bg-transparent cursor-pointer p-0"
                />
              </div>
            </div>
          </div>
        </div>
      ) : activeTab === 'iss' ? (
        <div className="overflow-y-auto drawer-scroll px-3.5 py-3 space-y-3 text-xs">
          {/* ISS Header + Layer Toggle */}
          <div className="p-2.5 rounded-lg bg-slate-900/85 border border-cyan-400/40 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold text-cyan-300 uppercase tracking-wider inline-flex items-center gap-1.5">
                  <Orbit className="w-3.5 h-3.5" />
                  ISS Orbital Ride &amp; Cupola
                </div>
                <div className="text-[10.5px] text-slate-300 mt-0.5 leading-snug">
                  Look out the circular ISS Cupola window and draw persistent ground-track lines across Earth plane or 3D Globus.
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  onSetLayer('issOrbit', !snap.layers.issOrbit);
                  blurOnDone(e);
                }}
                className={`px-2 py-1 rounded border text-[10.5px] font-semibold shrink-0 cursor-pointer ${
                  snap.layers.issOrbit
                    ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                    : 'bg-slate-800 text-cyan-200 border-cyan-400/50'
                }`}
              >
                {snap.layers.issOrbit ? '✓ Active' : 'Enable'}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  onToggleIssCupola();
                  blurOnDone(e);
                }}
                className={`inline-flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-md border text-[10.5px] font-semibold cursor-pointer transition-colors ${
                  snap.iss.cockpitView
                    ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                    : 'bg-cyan-500/20 text-cyan-100 border-cyan-400/55 hover:bg-cyan-500/35'
                }`}
              >
                <Video className="w-3 h-3 shrink-0" />
                {snap.iss.cockpitView ? 'Exit Cupola' : 'Cupola'}
              </button>
              <button
                type="button"
                title="Tilted ISS overview of orbital ground tracks"
                onClick={(e) => {
                  onFocusIssOverview('iss');
                  blurOnDone(e);
                }}
                className="inline-flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-md border border-cyan-400/50 bg-slate-900/80 text-cyan-200 hover:border-cyan-300 text-[10.5px] font-semibold cursor-pointer"
              >
                <Orbit className="w-3 h-3 shrink-0" />
                ISS View
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onToggleGlobe();
                  blurOnDone(e);
                }}
                className={`inline-flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-md border text-[10.5px] font-semibold cursor-pointer ${
                  snap.globeMode
                    ? 'bg-sky-600/85 border-sky-400 text-white'
                    : 'bg-slate-800/80 border-slate-600/50 text-slate-200 hover:border-sky-400'
                }`}
              >
                <Globe2 className="w-3 h-3 shrink-0" />
                {snap.globeMode ? 'Earth plane view' : 'Globus view'}
              </button>
            </div>

            <button
              type="button"
              onClick={(e) => {
                onToggleIssHud();
                blurOnDone(e);
              }}
              className={`w-full py-1 px-2 rounded border text-[10.5px] font-medium cursor-pointer ${
                issHudOpen
                  ? 'bg-slate-800 text-cyan-200 border-cyan-400/60'
                  : 'bg-slate-800/70 text-slate-300 border-slate-600/50 hover:border-cyan-400/60'
              }`}
            >
              {issHudOpen ? 'Floating ISS Deck Open (Click to Hide)' : 'Pop Out Floating ISS Deck'}
            </button>
          </div>

          {/* Timelapse Speed Slider */}
          <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-200">
                <Gauge className="w-3.5 h-3.5 text-cyan-300" />
                Orbit Timelapse Speed
              </span>
              <div className="flex items-center gap-1.5">
                <span className="font-mono-tabular text-[11px] font-semibold text-cyan-300">
                  {snap.iss.speedMult.toLocaleString('en-US')}×
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    onSetIssPlaying(!snap.iss.playing);
                    blurOnDone(e);
                  }}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10.5px] font-semibold cursor-pointer ${
                    snap.iss.playing
                      ? 'bg-amber-500/90 border-amber-300 text-slate-950'
                      : 'bg-emerald-600 border-emerald-400 text-white'
                  }`}
                >
                  {snap.iss.playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  {snap.iss.playing ? 'Pause' : 'Play'}
                </button>
              </div>
            </div>
            <input
              type="range"
              aria-label="ISS Drawer Timelapse Speed"
              min={0}
              max={1}
              step={0.01}
              value={issSpeedToNorm(snap.iss.speedMult)}
              onChange={(e) => onSetIssSpeed(normToIssSpeed(Number(e.target.value)))}
              onPointerUp={blurOnDone}
              className="w-full h-1.5 accent-cyan-400 cursor-pointer"
            />
            <div className="grid grid-cols-5 gap-1">
              {([1, 30, 180, 600, 1800] as const).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={(e) => {
                    onSetIssSpeed(sp);
                    blurOnDone(e);
                  }}
                  className={`py-0.5 rounded border text-[10px] font-mono-tabular cursor-pointer ${
                    Math.abs(snap.iss.speedMult - sp) <= Math.max(2, sp * 0.1)
                      ? 'bg-cyan-500 text-slate-950 border-cyan-300 font-semibold'
                      : 'bg-slate-900/75 border-slate-600/50 text-slate-300 hover:border-cyan-400'
                  }`}
                >
                  {sp === 1 ? 'Real 1×' : `${sp}×`}
                </button>
              ))}
            </div>
          </div>

          {/* Orbit Ground-Track Trail Controls */}
          <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-200">
                Ground-Track Trail Lines
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    onSetIssTrailEnabled(!snap.iss.trailEnabled);
                    blurOnDone(e);
                  }}
                  className={`px-2 py-0.5 rounded border text-[10.5px] font-semibold cursor-pointer ${
                    snap.iss.trailEnabled
                      ? 'bg-emerald-600/85 border-emerald-400 text-white'
                      : 'bg-slate-900/80 border-slate-600/60 text-slate-400'
                  }`}
                >
                  {snap.iss.trailEnabled ? 'Trail On' : 'Trail Off'}
                </button>
                <button
                  type="button"
                  title="Clear accumulated ISS ground track"
                  onClick={(e) => {
                    onClearIssTrail();
                    blurOnDone(e);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-rose-500/50 bg-rose-950/50 hover:bg-rose-900/60 text-rose-200 text-[10.5px] cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  Clear
                </button>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[10.5px] text-slate-300 mb-1">
                <span>Trail Color</span>
                <span className="font-mono-tabular text-slate-400">{snap.iss.trailColor}</span>
              </div>
              <div className="flex items-center gap-1.5">
                {ISS_TRAIL_COLORS.map((c) => {
                  const selected = snap.iss.trailColor.toLowerCase() === c.hex.toLowerCase();
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.label}
                      onClick={(e) => {
                        onSetIssTrailColor(c.hex);
                        blurOnDone(e);
                      }}
                      style={{ backgroundColor: c.hex }}
                      className={`h-5 flex-1 rounded border cursor-pointer ${
                        selected
                          ? 'border-white ring-1 ring-white scale-105'
                          : 'border-slate-700 opacity-85 hover:opacity-100'
                      }`}
                    />
                  );
                })}
                <input
                  type="color"
                  aria-label="ISS custom trail color"
                  value={snap.iss.trailColor}
                  onChange={(e) => onSetIssTrailColor(e.target.value)}
                  className="w-7 h-5 rounded border border-slate-600 bg-transparent cursor-pointer p-0 shrink-0"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[10.5px] text-slate-300 mb-0.5">
                <span>Line Thickness</span>
                <span className="font-mono-tabular text-cyan-300">
                  {snap.iss.trailThickness.toFixed(1)} px
                </span>
              </div>
              <input
                type="range"
                aria-label="ISS Drawer Trail Thickness"
                min={1}
                max={7}
                step={0.2}
                value={snap.iss.trailThickness}
                onChange={(e) => onSetIssTrailThickness(Number(e.target.value))}
                onPointerUp={blurOnDone}
                className="w-full h-1.5 accent-cyan-400 cursor-pointer"
              />
            </div>

            <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer select-none pt-0.5">
              <input
                type="checkbox"
                checked={snap.iss.showFutureArc}
                onChange={(e) => onSetIssShowFutureArc(e.target.checked)}
                className="accent-cyan-400 rounded cursor-pointer"
              />
              <span>Show predicted next-orbit dashed arc</span>
            </label>
          </div>

          {/* Live ISS Orbital Telemetry */}
          <div className="p-2.5 rounded-lg bg-slate-900/75 border border-slate-700/60 grid grid-cols-2 gap-1.5 font-mono-tabular text-[10.5px] text-slate-300">
            <div>
              <div className="text-[9.5px] text-slate-400 font-sans">Sub-satellite Point</div>
              <div className="text-slate-100 font-semibold">
                {Math.abs(snap.iss.curLat).toFixed(1)}°{snap.iss.curLat >= 0 ? 'N' : 'S'},{' '}
                {Math.abs(snap.iss.curLon).toFixed(1)}°{snap.iss.curLon >= 0 ? 'E' : 'W'}
              </div>
            </div>
            <div>
              <div className="text-[9.5px] text-slate-400 font-sans">Altitude &amp; Velocity</div>
              <div className="text-cyan-300 font-semibold">
                {snap.iss.altKm} km · {snap.iss.speedKmh.toLocaleString('en-US')} km/h
              </div>
            </div>
            <div>
              <div className="text-[9.5px] text-slate-400 font-sans">Accumulated Track</div>
              <div className="text-slate-100">
                Orbit #{snap.iss.orbitCount} · {snap.iss.trailPoints.toLocaleString('en-US')} pts
              </div>
            </div>
            <div>
              <div className="text-[9.5px] text-slate-400 font-sans">Illumination</div>
              <div className={snap.iss.isDaylit ? 'text-amber-300 font-semibold' : 'text-indigo-300 font-semibold'}>
                {snap.iss.isDaylit ? 'Daylit Side' : 'Orbital Eclipse'}
              </div>
            </div>
          </div>
        </div>
      ) : activeTab === 'cables' ? (
        <div className="overflow-y-auto drawer-scroll px-3.5 py-3 space-y-3 text-xs">
          {/* Subsea Cables Header + Master On/Off */}
          <div className="p-2.5 rounded-lg bg-slate-900/85 border border-sky-400/40 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold text-sky-300 uppercase tracking-wider inline-flex items-center gap-1.5">
                  <Cable className="w-3.5 h-3.5" />
                  Underwater Telecom Cables
                </div>
                <div className="text-[10.5px] text-slate-300 mt-0.5 leading-snug">
                  Simple black fiber-optic cables ({SUBSEA_CABLES.length} routes) laid on the bottom sea-depths relief.
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  onSetSubseaCableOptions({ enabled: !snap.cables.enabled });
                  blurOnDone(e);
                }}
                className={`px-2.5 py-1 rounded border text-[10.5px] font-semibold shrink-0 cursor-pointer ${
                  snap.cables.enabled
                    ? 'bg-sky-500 text-slate-950 border-sky-300'
                    : 'bg-slate-800 text-sky-200 border-sky-400/50 hover:border-sky-300'
                }`}
              >
                {snap.cables.enabled ? '✓ Layer On' : 'Turn On'}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                title="Tilted ISS overview of all subsea telecom cables"
                onClick={(e) => {
                  onFocusIssOverview('cables');
                  blurOnDone(e);
                }}
                className="inline-flex items-center justify-center gap-1 py-1.5 px-1.5 rounded border border-cyan-400/55 bg-cyan-500/15 hover:bg-cyan-500/30 text-cyan-100 text-[10.5px] font-semibold cursor-pointer"
              >
                <Orbit className="w-3 h-3 shrink-0" />
                ISS View
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onInspectBottomCables();
                  blurOnDone(e);
                }}
                className={`inline-flex items-center justify-center gap-1 py-1.5 px-1.5 rounded border text-[10.5px] font-semibold cursor-pointer ${
                  snap.layers.subseaCables && snap.flipped
                    ? 'bg-purple-600/80 border-purple-300 text-white'
                    : 'border-purple-400/50 bg-purple-600/20 hover:bg-purple-600/35 text-purple-100'
                }`}
              >
                <RefreshCw className="w-3 h-3 shrink-0" />
                Bottom Sea
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onToggleRuler();
                  blurOnDone(e);
                }}
                className={`inline-flex items-center justify-center gap-1 py-1.5 px-1.5 rounded border text-[10.5px] font-semibold cursor-pointer ${
                  snap.ruler.active
                    ? 'bg-teal-500 text-slate-950 border-teal-300'
                    : 'bg-slate-800/80 border-teal-500/45 text-teal-200 hover:border-teal-400'
                }`}
              >
                <Ruler className="w-3 h-3 shrink-0" />
                {snap.ruler.active ? 'Ruler…' : 'Distance'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  onSetSubseaCableOptions({
                    enabled: true,
                    seabedMode: !snap.cables.seabedMode,
                  });
                  blurOnDone(e);
                }}
                className={`py-1 px-2 rounded border text-[10.5px] font-medium cursor-pointer ${
                  snap.cables.seabedMode
                    ? 'bg-indigo-600/80 border-indigo-400 text-white'
                    : 'bg-slate-800/80 border-slate-600/50 text-slate-200 hover:border-sky-400'
                }`}
              >
                {snap.cables.seabedMode ? '✓ Seabed Relief' : 'Ocean Surface'}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  if (!snap.globeMode) onToggleFlip();
                  else onToggleGlobe();
                  blurOnDone(e);
                }}
                className="py-1 px-2 rounded border border-slate-600/50 bg-slate-800/80 hover:border-purple-400 text-slate-200 text-[10.5px] cursor-pointer"
              >
                {snap.globeMode ? 'Switch to Disk' : snap.flipped ? 'Flip Top Side' : 'Flip Bottom Side'}
              </button>
            </div>

            {snap.cables.selectedCableId && (
              <button
                type="button"
                onClick={(e) => {
                  onTraceCableOnRuler(snap.cables.selectedCableId ?? undefined);
                  blurOnDone(e);
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded border border-teal-400/55 bg-teal-500/20 hover:bg-teal-500/35 text-teal-100 text-[10.5px] font-semibold cursor-pointer"
              >
                <Ruler className="w-3 h-3" />
                Measure Selected Cable on Seabed Relief
              </button>
            )}

            <div className="grid grid-cols-2 gap-1.5">
              <label className="flex items-center gap-2 px-2 py-1 rounded bg-slate-800/75 border border-slate-700/50 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={snap.cables.showStations}
                  onChange={(e) =>
                    onSetSubseaCableOptions({ enabled: true, showStations: e.target.checked })
                  }
                  className="accent-sky-400 rounded cursor-pointer"
                />
                <span className="text-[10.5px] text-slate-200">Landing Dots</span>
              </label>
              <label className="flex items-center gap-2 px-2 py-1 rounded bg-slate-800/75 border border-slate-700/50 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={snap.cables.showPulses}
                  onChange={(e) =>
                    onSetSubseaCableOptions({ enabled: true, showPulses: e.target.checked })
                  }
                  className="accent-sky-400 rounded cursor-pointer"
                />
                <span className="text-[10.5px] text-slate-200">Data Pulses</span>
              </label>
            </div>
          </div>

          {/* Ocean Corridor Region Toggles */}
          <div className="p-2.5 rounded-lg bg-slate-800/65 border border-slate-600/40 space-y-1.5">
            <div className="text-[10.5px] font-semibold text-slate-300 uppercase tracking-wider">
              Submarine Corridors ({snap.cables.activeCount} routes visible)
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ['showTransatlantic', 'Trans-Atlantic'],
                  ['showTranspacific', 'Trans-Pacific'],
                  ['showEurasiaAfrica', 'Eurasia–Africa'],
                  ['showAmericasPolar', 'Americas & Polar'],
                ] as const
              ).map(([field, label]) => {
                const active = snap.cables[field];
                return (
                  <button
                    key={field}
                    type="button"
                    onClick={(e) => {
                      onSetSubseaCableOptions({ enabled: true, [field]: !active });
                      blurOnDone(e);
                    }}
                    className={`flex items-center gap-1.5 px-2 py-1 rounded border text-[10.5px] font-medium cursor-pointer ${
                      active
                        ? 'bg-slate-900/90 border-sky-400/70 text-slate-100'
                        : 'bg-slate-900/40 border-slate-700/50 text-slate-400'
                    }`}
                  >
                    <span className="w-3 h-0.5 bg-black ring-1 ring-slate-400/60 shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clickable Submarine Cables Directory */}
          <div className="space-y-1.5 max-h-[340px] overflow-y-auto drawer-scroll pr-0.5">
            {SUBSEA_CABLES.map((cable) => {
              const isSel = snap.cables.selectedCableId === cable.id;
              return (
                <button
                  key={cable.id}
                  type="button"
                  onClick={(e) => {
                    onFocusSubseaCable(cable.id);
                    blurOnDone(e);
                  }}
                  className={`w-full text-left p-2 rounded-lg border transition-colors cursor-pointer ${
                    isSel
                      ? 'bg-sky-500/20 border-sky-400 text-white'
                      : 'bg-slate-800/65 border-slate-600/40 text-slate-200 hover:border-sky-400/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[11px] min-w-0">
                      <span className="w-3.5 h-0.5 bg-black ring-1 ring-slate-400/70 shrink-0" />
                      <span className="truncate">{cable.name}</span>
                    </span>
                    <span className="font-mono-tabular text-[10px] text-sky-300 shrink-0">
                      {cable.lengthKm.toLocaleString('en-US')} km
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 mt-0.5">
                    <span className="truncate">{cable.hubs.join(' ↔ ')}</span>
                    <span className="font-mono-tabular text-amber-300 shrink-0 ml-2">
                      {cable.capacityTbps} Tbps · {cable.year}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : activeTab === 'presets' ? (
        <div className="overflow-y-auto drawer-scroll px-3.5 py-3 space-y-3 text-xs">
          <div className="p-2 rounded-lg bg-slate-900/80 border border-emerald-400/35 space-y-1">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
              Presets &amp; Featured Views
            </div>
            <div className="text-[10.5px] text-slate-400">
              Instant scenery, Antarctica elevation relief, magnetic optics, and solar/lunar eclipses.
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1 bg-slate-900/80 p-1 rounded-lg border border-slate-700/60">
            {(
              [
                ['scenic', 'Scenery'],
                ['antarctica', 'Antarctica'],
                ['phenomena', 'Optics/Mag'],
                ['eclipse', 'Eclipses'],
              ] as const
            ).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={(e) => {
                  setPresetTab(id);
                  blurOnDone(e);
                }}
                className={`py-1.5 px-1 rounded text-[10.5px] font-semibold transition-colors cursor-pointer truncate ${
                  presetTab === id
                    ? id === 'antarctica'
                      ? 'bg-pink-500/85 text-white border border-pink-300/70'
                      : id === 'eclipse'
                        ? 'bg-amber-500/85 text-slate-950 border border-amber-300/70'
                        : id === 'phenomena'
                          ? 'bg-sky-600/90 text-white border border-sky-400/70'
                          : 'bg-emerald-600/85 text-white border border-emerald-400/70'
                    : 'text-slate-300 hover:text-white border border-transparent hover:bg-slate-800/70'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {presetTab === 'antarctica' && (
            <div className="px-2.5 py-1.5 rounded bg-pink-950/35 border border-pink-400/30 text-[10.5px] text-pink-100/90 leading-snug">
              White-to-pink topographic relief showing Antarctic domes, ridges &amp; shelves as seen on the globe.
            </div>
          )}

          <div className="grid grid-cols-2 gap-1.5">
            {activePresetList.map((p) => {
              const isSelected =
                snap.activePresetLabel === p.label ||
                (p.group === 'eclipse' && snap.activePresetLabel.includes(p.label.slice(0, 12)));
              return (
                <button
                  key={p.id}
                  type="button"
                  title={p.subtitle}
                  onClick={(e) => {
                    onApplyPreset(p.id);
                    blurOnDone(e);
                  }}
                  className={`text-left px-2 py-2 rounded-md border transition-colors cursor-pointer ${
                    isSelected
                      ? p.group === 'antarctica'
                        ? 'bg-pink-500/20 border-pink-400/80 text-pink-100'
                        : p.group === 'phenomena'
                          ? 'bg-sky-500/20 border-sky-400/70 text-sky-100'
                          : 'bg-amber-500/20 border-amber-400/70 text-amber-100'
                      : 'bg-slate-800/65 border-slate-600/40 text-slate-200 hover:border-slate-400'
                  }`}
                >
                  <div className="font-medium text-[11px] leading-tight truncate">{p.label}</div>
                  <div className="text-[10px] text-slate-400 truncate mt-0.5">{p.subtitle}</div>
                </button>
              );
            })}
          </div>
        </div>
      ) : activeTab === 'records' ? (
        <div className="overflow-y-auto drawer-scroll px-3.5 py-3 space-y-3 text-xs">
          {/* Yacht Bow Ride & World Records Header */}
          <div className="p-2.5 rounded-lg bg-slate-900/85 border border-teal-400/40 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold text-teal-300 uppercase tracking-wider inline-flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5" />
                  World Records &amp; Yacht Voyages
                </div>
                <div className="text-[10.5px] text-slate-300 mt-0.5 leading-snug">
                  Sail iconic nonstop ocean yacht records from the bowsprit, or jump straight to global aviation &amp; elevation extremes.
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  onToggleYachtHud();
                  blurOnDone(e);
                }}
                className={`px-2 py-1 rounded border text-[10.5px] font-semibold shrink-0 cursor-pointer ${
                  yachtHudOpen
                    ? 'bg-teal-600 text-white border-teal-300'
                    : 'bg-slate-800 text-teal-200 border-teal-400/50 hover:border-teal-300'
                }`}
              >
                {yachtHudOpen ? 'Yacht HUD On' : 'Open Yachts'}
              </button>
            </div>

            <div className="grid grid-cols-5 gap-1">
              {(
                [
                  ['all', 'All'],
                  ['sailing', 'Yachts'],
                  ['aviation', 'Flights'],
                  ['extremes', 'Extremes'],
                  ['endurance', 'Ocean'],
                ] as const
              ).map(([cat, lbl]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={(e) => {
                    setRecordFilter(cat);
                    blurOnDone(e);
                  }}
                  className={`py-1 px-1 rounded border text-[10px] font-semibold cursor-pointer ${
                    recordFilter === cat
                      ? 'bg-teal-600/85 border-teal-300 text-white'
                      : 'bg-slate-800/70 border-slate-600/40 text-slate-300 hover:border-slate-400'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* All 7 World-Record Yacht Routes Quick Launch */}
          {(recordFilter === 'all' || recordFilter === 'sailing') && (
            <section className="space-y-1.5">
              <div className="text-[11px] font-semibold text-teal-300 uppercase tracking-wider inline-flex items-center gap-1.5">
                <Anchor className="w-3.5 h-3.5" />
                Ocean Yacht Record Routes ({WORLD_RECORD_YACHTS.length})
              </div>
              <div className="space-y-1.5">
                {WORLD_RECORD_YACHTS.map((y) => {
                  const active = snap.layers.yachtRoutes && snap.yacht.activeRouteId === y.id;
                  return (
                    <div
                      key={y.id}
                      className={`p-2 rounded-lg border transition-colors ${
                        active
                          ? 'bg-teal-500/18 border-teal-400 text-teal-50'
                          : 'bg-slate-800/70 border-slate-600/40 text-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-[11.5px] leading-snug">{y.name}</div>
                          <div className="text-[10px] font-mono-tabular text-teal-300 mt-0.5">
                            {y.yachtName} · {y.recordTime} ({y.avgKnots} kn)
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              onLaunchYachtRecord(y.id, false);
                              blurOnDone(e);
                            }}
                            className="px-2 py-1 rounded bg-slate-900/90 border border-slate-600/60 text-[10px] text-slate-100 hover:border-teal-400 cursor-pointer"
                          >
                            Track
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              onLaunchYachtRecord(y.id, true);
                              blurOnDone(e);
                            }}
                            className="px-2 py-1 rounded bg-teal-600/85 border border-teal-400 text-[10px] font-semibold text-white hover:bg-teal-500 cursor-pointer"
                          >
                            Bow View
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Highlighted Global Records List */}
          <section className="space-y-1.5">
            <div className="text-[11px] font-semibold text-amber-300 uppercase tracking-wider">
              Global Benchmarks ({filteredRecords.length})
            </div>
            <div className="space-y-1.5">
              {filteredRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 space-y-1"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-[11.5px] text-slate-100 leading-snug">
                        {rec.title}
                      </div>
                      <div className="text-[10.5px] text-sky-300">{rec.holder}</div>
                    </div>
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 font-mono-tabular text-[10px] font-semibold shrink-0">
                      {rec.metric}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-[10px] text-slate-400 truncate">
                      {rec.locationLabel} · {rec.year}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        if (rec.actionKind === 'yacht') {
                          onLaunchYachtRecord(rec.actionId, rec.actionLabel.includes('Bow'));
                        } else if (rec.actionKind === 'flight') {
                          onLaunchFlightRecord(rec.actionId, rec.actionLabel.includes('Cockpit'));
                        } else if (rec.actionKind === 'place') {
                          onSelectPlace(rec.actionId);
                        } else {
                          onApplyPreset(rec.actionId);
                        }
                        blurOnDone(e);
                      }}
                      className="px-2 py-0.5 rounded bg-sky-600/75 hover:bg-sky-500 border border-sky-400 text-[10px] font-semibold text-white cursor-pointer shrink-0"
                    >
                      {rec.actionLabel}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : activeTab === 'disasters' ? (
        <div className="overflow-y-auto drawer-scroll px-3.5 py-3 space-y-3 text-xs">
          {/* Header & Live USGS Status */}
          <div className="p-2.5 rounded-lg bg-slate-900/85 border border-orange-500/40 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold text-orange-300 uppercase tracking-wider">
                  World Disasters &amp; Ring of Fire
                </div>
                <div className="text-[10.5px] font-mono-tabular text-slate-400 mt-0.5">
                  {snap.disasters.status === 'live'
                    ? `USGS Live M4.5+ · ${snap.disasters.earthquakes.length} quakes · ${snap.disasters.volcanoes.length} volcanoes`
                    : snap.disasters.status === 'loading'
                      ? 'Fetching live USGS GeoJSON feed…'
                      : snap.disasters.status === 'error'
                        ? 'USGS feed unavailable'
                        : 'Click Enable to load live seismic feed'}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  title="Refresh live USGS earthquakes"
                  onClick={(e) => {
                    onRefreshDisasters();
                    blurOnDone(e);
                  }}
                  className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-orange-200 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${snap.disasters.status === 'loading' ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    onSetLayer('disasters', !snap.layers.disasters);
                    blurOnDone(e);
                  }}
                  className={`px-2 py-1 rounded-md border text-[10.5px] font-semibold cursor-pointer ${
                    snap.layers.disasters
                      ? 'bg-orange-500 text-slate-950 border-orange-300'
                      : 'bg-slate-800 text-slate-200 border-slate-600/60'
                  }`}
                >
                  {snap.layers.disasters ? '✓ Layer On' : 'Enable'}
                </button>
              </div>
            </div>

            {snap.disasters.status === 'error' && (
              <div className="p-2 rounded bg-rose-950/60 border border-rose-400/50 text-[10.5px] text-rose-100">
                {snap.disasters.errorText ?? 'Could not fetch USGS earthquakes.'}
              </div>
            )}

            {/* 3D Sub-layer toggles */}
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={(e) => {
                  onSetDisasterFilters({ ringOfFire: !snap.disasters.showRingOfFire });
                  blurOnDone(e);
                }}
                className={`py-1 px-1.5 rounded border text-[10px] font-medium cursor-pointer truncate ${
                  snap.disasters.showRingOfFire
                    ? 'bg-orange-600/35 border-orange-400 text-orange-100'
                    : 'bg-slate-800/70 border-slate-600/40 text-slate-400'
                }`}
              >
                {snap.disasters.showRingOfFire ? '✓ ' : ''}Ring of Fire
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onSetDisasterFilters({ earthquakes: !snap.disasters.showEarthquakes });
                  blurOnDone(e);
                }}
                className={`py-1 px-1.5 rounded border text-[10px] font-medium cursor-pointer truncate ${
                  snap.disasters.showEarthquakes
                    ? 'bg-amber-600/35 border-amber-400 text-amber-100'
                    : 'bg-slate-800/70 border-slate-600/40 text-slate-400'
                }`}
              >
                {snap.disasters.showEarthquakes ? '✓ ' : ''}Quakes ◆
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onSetDisasterFilters({ volcanoes: !snap.disasters.showVolcanoes });
                  blurOnDone(e);
                }}
                className={`py-1 px-1.5 rounded border text-[10px] font-medium cursor-pointer truncate ${
                  snap.disasters.showVolcanoes
                    ? 'bg-rose-600/35 border-rose-400 text-rose-100'
                    : 'bg-slate-800/70 border-slate-600/40 text-slate-400'
                }`}
              >
                {snap.disasters.showVolcanoes ? '✓ ' : ''}Volcanoes ▲
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                title="Tilted ISS overview of Pacific Ring & seismic belts"
                onClick={(e) => {
                  onFocusIssOverview('disasters');
                  blurOnDone(e);
                }}
                className="inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded border border-cyan-400/55 bg-cyan-500/15 text-cyan-100 hover:bg-cyan-500/30 text-[10.5px] font-semibold cursor-pointer"
              >
                <Orbit className="w-3 h-3 shrink-0" />
                ISS View
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onFocusRingOfFire();
                  blurOnDone(e);
                }}
                className="py-1 px-1.5 rounded border border-orange-400/60 bg-orange-500/20 text-orange-100 hover:bg-orange-500/30 text-[10.5px] font-semibold cursor-pointer truncate"
              >
                Pacific Ring
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onToggleGlobe();
                  blurOnDone(e);
                }}
                className={`py-1 px-1.5 rounded border text-[10.5px] font-semibold cursor-pointer truncate ${
                  snap.globeMode
                    ? 'bg-sky-600/80 border-sky-400 text-white'
                    : 'bg-slate-800/80 border-slate-600/50 text-slate-200 hover:border-sky-400'
                }`}
              >
                {snap.globeMode ? 'Earth plane view' : 'Globus view'}
              </button>
            </div>
          </div>

          {/* 3D Map Symbol Legend */}
          <div className="px-2.5 py-2 rounded-lg bg-slate-900/60 border border-slate-700/50 text-[10.5px] text-slate-300 space-y-1">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5">
                <span className="text-amber-300 font-bold">◆</span> M4.5–5.9 ·{' '}
                <span className="text-orange-400 font-bold">◆</span> M6+ ·{' '}
                <span className="text-rose-400 font-bold">◆</span> M7+
              </span>
              <span className="text-slate-400">Click marker for details</span>
            </div>
            <div className="flex items-center justify-between text-slate-400">
              <span>
                <span className="text-orange-500 font-bold">▲</span> Active Volcano Caldera
              </span>
              <span>
                <span className="text-orange-400">──</span> Ring of Fire Arc
              </span>
            </div>
          </div>

          {/* List Filter */}
          <div className="grid grid-cols-4 gap-1">
            {(
              [
                ['all', 'All'],
                ['earthquake', 'Quakes'],
                ['volcano', 'Volcanoes'],
                ['ringOfFire', 'Pacific Ring'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={(e) => {
                  setDisasterListFilter(k);
                  blurOnDone(e);
                }}
                className={`py-1 px-1 rounded border text-[10px] font-medium cursor-pointer truncate ${
                  disasterListFilter === k
                    ? 'bg-orange-500/30 border-orange-400 text-orange-100 font-semibold'
                    : 'bg-slate-800/70 border-slate-600/40 text-slate-400 hover:text-slate-200'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {/* Scrollable Events List */}
          <div className="space-y-1.5 max-h-[340px] overflow-y-auto drawer-scroll pr-0.5">
            {disasterItems.map((ev) => {
              const isSel = snap.disasters.selectedId === ev.id;
              const isQuake = ev.kind === 'earthquake';
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={(e) => {
                    onSelectDisaster(ev.id);
                    blurOnDone(e);
                  }}
                  className={`w-full text-left p-2 rounded-lg border transition-colors cursor-pointer ${
                    isSel
                      ? 'bg-orange-500/20 border-orange-400 text-white'
                      : 'bg-slate-800/65 border-slate-600/40 text-slate-200 hover:border-orange-400/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-[11px] leading-snug inline-flex items-center gap-1.5 min-w-0">
                      {isQuake ? (
                        <Activity className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      ) : (
                        <Flame className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                      )}
                      <span className="truncate">{ev.title}</span>
                    </span>
                    {ev.tsunami && (
                      <span title="Tsunami alert" className="shrink-0">
                        <Waves className="w-3.5 h-3.5 text-sky-300" />
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[10px] font-mono-tabular text-sky-300">
                    <span>{ev.dateLabel}</span>
                    <span className={ev.ringOfFire ? 'text-orange-300 font-sans' : 'text-slate-400 font-sans'}>
                      {ev.ringOfFire ? 'Ring of Fire' : 'Global Belt'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                    {ev.statusText} · {ev.lat.toFixed(1)}°, {ev.lon.toFixed(1)}°
                  </div>
                </button>
              );
            })}
            {disasterItems.length === 0 && (
              <div className="text-center py-4 text-[11px] text-slate-400">
                {snap.disasters.status === 'loading'
                  ? 'Loading live USGS global earthquakes…'
                  : 'No disaster events match this filter.'}
              </div>
            )}
          </div>
        </div>
      ) : activeTab === 'history' ? (
        <div className="overflow-y-auto drawer-scroll px-3.5 py-3 space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-900/90 border border-slate-700/60">
            <button
              type="button"
              onClick={() => setHistorySubView('maps')}
              className={`py-1 px-1.5 rounded text-[10.5px] font-semibold cursor-pointer ${
                historySubView === 'maps'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Antique Maps
            </button>
            <button
              type="button"
              onClick={() => setHistorySubView('pyramids')}
              className={`py-1 px-1.5 rounded text-[10.5px] font-semibold cursor-pointer ${
                historySubView === 'pyramids'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-amber-200 hover:text-white'
              }`}
            >
              Pyramids ({WORLD_PYRAMIDS.length})
            </button>
            <button
              type="button"
              onClick={() => setHistorySubView('diversions')}
              className={`py-1 px-1.5 rounded text-[10.5px] font-semibold cursor-pointer ${
                historySubView === 'diversions'
                  ? 'bg-sky-400 text-slate-950'
                  : 'text-sky-200 hover:text-white'
              }`}
            >
              Diversions ({EMERGENCY_DIVERSION_CASES.length})
            </button>
            <button
              type="button"
              onClick={() => setHistorySubView('cartography')}
              className={`py-1 px-1.5 rounded text-[10.5px] font-semibold cursor-pointer ${
                historySubView === 'cartography'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Cartography
            </button>
          </div>
          {(() => {
            const activeMap =
              HISTORICAL_MAPS.find((m) => m.id === snap.historyMapId) ?? HISTORICAL_MAPS[0];
            if (historySubView === 'pyramids') {
              const filteredPyramids = WORLD_PYRAMIDS.filter((p) => {
                if (pyramidFilter === 'all') return true;
                if (pyramidFilter === 'underwater') return p.category === 'underwater';
                if (pyramidFilter === 'africa') return p.continent.toLowerCase().includes('africa');
                if (pyramidFilter === 'asia') return p.continent.toLowerCase().includes('asia');
                return p.continent.toLowerCase().includes('americas');
              });
              const maxH = 146.6;
              return (
                <>
                  <div className="p-2.5 rounded-lg bg-amber-950/35 border border-amber-500/40 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-bold text-amber-200">
                          World &amp; Underwater Pyramids
                        </div>
                        <div className="text-[10px] text-slate-300">
                          Height, years to build, epoch &amp; seabed relief
                        </div>
                      </div>
                      <Landmark className="w-4 h-4 text-amber-300 shrink-0" />
                    </div>
                    {onStartRace && (
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            onStartRace('pyramid-circuit', 'pyramid-global-tour');
                            blurOnDone(e);
                          }}
                          className="py-1.5 px-2 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10.5px] cursor-pointer"
                        >
                          Pyramid Race (165s)
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            onStartRace('pyramid-circuit', 'pyramid-underwater-express');
                            blurOnDone(e);
                          }}
                          className="py-1.5 px-2 rounded bg-cyan-600/85 hover:bg-cyan-500 text-white font-semibold text-[10.5px] cursor-pointer"
                        >
                          Underwater 95s
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        ['all', `All (${WORLD_PYRAMIDS.length})`],
                        ['underwater', 'Underwater'],
                        ['africa', 'Africa'],
                        ['asia', 'Asia'],
                        ['americas', 'Americas'],
                      ] as Array<[PyramidContinentFilter, string]>
                    ).map(([fId, fLabel]) => (
                      <button
                        key={fId}
                        type="button"
                        onClick={() => setPyramidFilter(fId)}
                        className={`px-2 py-0.5 rounded border text-[10px] font-semibold cursor-pointer ${
                          pyramidFilter === fId
                            ? fId === 'underwater'
                              ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                              : 'bg-amber-500 text-slate-950 border-amber-300'
                            : 'bg-slate-900/80 text-slate-300 border-slate-700/60 hover:border-amber-400/60'
                        }`}
                      >
                        {fLabel}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2">
                    {filteredPyramids.map((p) => {
                      const pct = Math.max(4, Math.min(100, Math.round((p.heightM / maxH) * 100)));
                      const isUw = p.category === 'underwater';
                      return (
                        <div
                          key={p.id}
                          className={`p-2.5 rounded-lg border space-y-1.5 ${
                            isUw
                              ? 'bg-cyan-950/30 border-cyan-500/45'
                              : 'bg-slate-800/65 border-slate-600/45'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-1.5">
                            <div className="min-w-0">
                              <div className="font-semibold text-[11.5px] text-amber-100 leading-tight">
                                {p.name}
                              </div>
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                {p.location} · {isUw ? `Seabed ${p.siteElevationM} m` : p.continent}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                onFocusPyramid?.(p.lat, p.lon, p.name, isUw);
                                blurOnDone(e);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 hover:bg-slate-700 border border-amber-400/55 text-[10px] font-semibold text-amber-200 cursor-pointer shrink-0"
                            >
                              <MapPin className="w-3 h-3" />
                              Inspect
                            </button>
                          </div>

                          <div>
                            <div className="flex justify-between text-[10px] mb-0.5">
                              <span className="text-amber-300 font-semibold">{p.heightLabel}</span>
                              <span className="font-mono-tabular text-slate-400">{p.heightM} m</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${isUw ? 'bg-cyan-400' : 'bg-amber-400'}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          <div className="space-y-0.5 text-[10px] bg-slate-950/55 rounded p-1.5 border border-slate-700/40">
                            <div>
                              <span className="text-slate-400">Years to Build: </span>
                              <span className="text-emerald-200 font-semibold">{p.yearsToBuild}</span>
                            </div>
                            <div>
                              <span className="text-slate-400">Epoch: </span>
                              <span className="text-sky-200">{p.epoch}</span>
                            </div>
                            <div>
                              <span className="text-slate-400">Built: </span>
                              <span className="text-amber-200 font-mono-tabular">{p.builtDate}</span>
                            </div>
                            <div>
                              <span className="text-slate-400">Base: </span>
                              <span className="text-slate-200 font-mono-tabular">{p.baseFootprint}</span>
                              <span className="text-slate-400"> · Vol: </span>
                              <span className="text-slate-200 font-mono-tabular">{p.volumeLabel}</span>
                            </div>
                            <div>
                              <span className="text-slate-400">Material: </span>
                              <span className="text-slate-300">{p.material}</span>
                            </div>
                          </div>

                          <p className="text-[10px] text-slate-300 leading-snug">{p.summary}</p>
                        </div>
                      );
                    })}
                  </div>
                </>
              );
            }
            if (historySubView === 'diversions') {
              return (
                <DiversionRouteComparator
                  compact={true}
                  activeDiversionId={snap.activeDiversionId}
                  getMinimapCanvas={getMinimapCanvas}
                  onToggleDiversionOnEarth={(id) => onSetActiveDiversion?.(id)}
                  onFocusStop={(lat, lon, lbl) => onFocusHistoryLandmark(lat, lon, lbl)}
                  onStartEmergencyRace={
                    onStartRace
                      ? (subRouteId) => onStartRace('emergency-flights', subRouteId)
                      : undefined
                  }
                />
              );
            }
            if (historySubView === 'cartography') {
              return (
                <section className="p-2.5 rounded-lg bg-slate-900/70 border border-amber-500/25 space-y-2">
                  <div className="text-[11px] font-semibold text-amber-200 uppercase tracking-wider">
                    Cartography Foundations &amp; Projections
                  </div>
                  <button
                    type="button"
                    onClick={() => setHistorySubView('diversions')}
                    className="w-full py-1.5 px-2 rounded bg-sky-950/60 hover:bg-sky-900/60 border border-sky-400/45 text-left text-[10px] font-semibold text-sky-200 cursor-pointer"
                  >
                    ✈ Compare Flight Diversions (Globe Great Circle vs Flat AE) →
                  </button>
                  <div className="space-y-1.5">
                    {CARTOGRAPHY_KNOWLEDGE.map((topic) => (
                      <div
                        key={topic.id}
                        className="p-2 rounded bg-slate-950/75 border border-slate-700/55 space-y-1"
                      >
                        <div className="text-[11px] font-semibold text-slate-100">
                          {topic.title}
                        </div>
                        <div className="text-[9.5px] font-mono-tabular text-sky-300">
                          {topic.formulaOrRule}
                        </div>
                        <p className="text-[10px] text-slate-300 leading-snug">{topic.summary}</p>
                        <p className="text-[10px] text-amber-200/90 leading-snug">
                          {topic.keyTakeaway}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              );
            }
            return (
              <>
                <div className="p-2.5 rounded-lg bg-slate-900/85 border border-amber-500/35 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-semibold text-amber-300 uppercase tracking-wider">
                        Cartographic Accuracy Layer
                      </div>
                      <div className="text-[11px] text-slate-300 mt-0.5">
                        1:1 azimuthal overlay on live DEM relief
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        onSetLayer('historyMap', !snap.layers.historyMap);
                        blurOnDone(e);
                      }}
                      className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                        snap.layers.historyMap
                          ? 'bg-amber-500 text-slate-950 border-amber-300'
                          : 'bg-slate-800 text-slate-200 border-slate-600/60 hover:border-amber-400'
                      }`}
                    >
                      {snap.layers.historyMap ? '✓ Active' : 'Enable Layer'}
                    </button>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] text-slate-300 mb-0.5">
                      <span>Map Layer Opacity</span>
                      <span className="font-mono-tabular text-amber-300">
                        {Math.round(snap.historyMapOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      step={5}
                      value={Math.round(snap.historyMapOpacity * 100)}
                      onChange={(e) => onSetHistoryMapOpacity(Number(e.target.value) / 100)}
                      onPointerUp={blurOnDone}
                      className="w-full accent-amber-400 h-1.5 cursor-pointer"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        onToggleGlobe();
                        blurOnDone(e);
                      }}
                      className={`py-1 px-2 rounded border text-[11px] font-medium cursor-pointer ${
                        snap.globeMode
                          ? 'bg-sky-600/80 border-sky-400 text-white'
                          : 'bg-slate-800/80 border-slate-600/50 text-slate-200 hover:border-sky-400'
                      }`}
                    >
                      {snap.globeMode ? 'Earth plane view' : 'Globus view'}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        onSetLayer('graticule', !snap.layers.graticule);
                        blurOnDone(e);
                      }}
                      className={`py-1 px-2 rounded border text-[11px] font-medium cursor-pointer ${
                        snap.layers.graticule
                          ? 'bg-emerald-600/30 border-emerald-400/60 text-emerald-100'
                          : 'bg-slate-800/80 border-slate-600/50 text-slate-300'
                      }`}
                    >
                      {snap.layers.graticule ? '✓ Lat/Lon Grid' : 'Lat/Lon Grid'}
                    </button>
                  </div>
                </div>

                {/* Antique Maps Atlas Selector */}
                <section className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-300">
                    Antique &amp; Famous World Maps ({HISTORICAL_MAPS.length})
                  </div>
                  <div className="space-y-1.5">
                    {HISTORICAL_MAPS.map((m) => {
                      const selected = snap.historyMapId === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={(e) => {
                            if (!snap.layers.historyMap) onSetLayer('historyMap', true);
                            onSetHistoryMap(m.id);
                            blurOnDone(e);
                          }}
                          className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                            selected
                              ? 'bg-amber-500/18 border-amber-400 text-amber-50'
                              : 'bg-slate-800/65 border-slate-600/40 text-slate-200 hover:border-amber-400/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[11.5px]">{m.title}</span>
                            <span className="font-mono-tabular text-[10px] text-amber-300 shrink-0">
                              {m.year}
                            </span>
                          </div>
                          <div className="text-[10.5px] text-sky-300 mt-0.5">{m.cartographer}</div>
                          <div className="text-[10px] text-amber-200/85 mt-0.5">
                            {m.projectionFamily}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                            {m.projectionNote}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Active Map Cartographic Notes & Clickable Accuracy Landmarks */}
                <section className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-600/40 space-y-2">
                  <div className="text-[11px] font-semibold text-amber-300">
                    {activeMap.shortLabel} · Cartography &amp; Relief Check
                  </div>
                  <div className="text-[10px] text-sky-200/90 leading-snug">
                    <span className="font-semibold text-slate-200">Breakthrough:</span>{' '}
                    {activeMap.cartographyBreakthrough}
                  </div>
                  <div className="text-[10px] text-slate-400 leading-snug">
                    <span className="font-semibold text-slate-300">Scale &amp; Distortion:</span>{' '}
                    {activeMap.scaleDistortion}
                  </div>
                  <p className="text-[10.5px] text-slate-300 leading-relaxed">
                    {activeMap.accuracySummary}
                  </p>
                  {activeMap.cartographyFacts.length > 0 && (
                    <ul className="space-y-1 text-[10px] text-slate-300 list-disc pl-4">
                      {activeMap.cartographyFacts.map((fact) => (
                        <li key={fact}>{fact}</li>
                      ))}
                    </ul>
                  )}
                  <div className="space-y-1 pt-1">
                    {activeMap.landmarks.map((lm) => (
                      <button
                        key={lm.id}
                        type="button"
                        onClick={(e) => {
                          onFocusHistoryLandmark(lm.lat, lm.lon, `${activeMap.shortLabel} · ${lm.name}`);
                          blurOnDone(e);
                        }}
                        className="w-full text-left px-2 py-1.5 rounded bg-slate-900/75 border border-slate-600/40 hover:border-amber-400/70 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-1.5 text-[11px] font-semibold text-amber-100">
                          <span className="inline-flex items-center gap-1 truncate">
                            <MapPin className="w-3 h-3 text-amber-300 shrink-0" />
                            {lm.name}
                          </span>
                          <span className="font-mono-tabular text-[10px] text-slate-400 shrink-0">
                            {lm.lat.toFixed(1)}°, {lm.lon.toFixed(1)}°
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                          {lm.note}
                        </div>
                      </button>
                    ))}
                  </div>
                </section>

                {/* Essential Cartography Knowledge */}
                <section className="p-2.5 rounded-lg bg-slate-900/70 border border-amber-500/25 space-y-2">
                  <div className="text-[11px] font-semibold text-amber-200 uppercase tracking-wider">
                    Cartography Foundations &amp; Projections
                  </div>
                  <div className="space-y-1.5">
                    {CARTOGRAPHY_KNOWLEDGE.map((topic) => (
                      <div
                        key={topic.id}
                        className="p-2 rounded bg-slate-950/75 border border-slate-700/55 space-y-1"
                      >
                        <div className="text-[11px] font-semibold text-slate-100">
                          {topic.title}
                        </div>
                        <div className="text-[9.5px] font-mono-tabular text-sky-300">
                          {topic.formulaOrRule}
                        </div>
                        <p className="text-[10px] text-slate-300 leading-snug">{topic.summary}</p>
                        <p className="text-[10px] text-amber-200/90 leading-snug">
                          {topic.keyTakeaway}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            );
          })()}
        </div>
      ) : activeTab === 'lunar' ? (
        <div className="overflow-y-auto drawer-scroll px-3.5 py-3 space-y-3.5 text-xs">
          {/* Interactive Dual Moon/Sun Eyepiece, P900 IR Filter, Polar Vortex Telemetry & Cause Switcher */}
          <LunarEyepiecePanel
            snap={snap}
            onJumpLunarPhase={onJumpLunarPhase}
            onFocusMoonSky={onFocusMoonSky}
            onSetEclipseCauseMode={onSetEclipseCauseMode}
            onTogglePolarBeam={onTogglePolarBeam}
          />

          {/* Live Lunar Cycle Card */}
          <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-600/40 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold text-indigo-300 uppercase tracking-wider">
                  Current Lunar State
                </div>
                <div className="text-sm font-bold text-slate-100 mt-0.5">
                  {snap.moonPhaseName}
                </div>
              </div>
              <div className="text-right font-mono-tabular">
                <div className="text-sm font-bold text-amber-300">{snap.moonIllumPct}% lit</div>
                <div className="text-[10.5px] text-slate-400">
                  Day {snap.lunarAgeDays.toFixed(1)} / 29.5
                </div>
              </div>
            </div>

            {/* Elongation Bar highlighting the Invisible New Moon Window */}
            <div>
              <div className="flex justify-between text-[10.5px] font-mono-tabular text-slate-300 mb-1">
                <span>Sun–Moon Sep: {snap.sunMoonSepDeg.toFixed(1)}°</span>
                <span>Cycle {phaseAngleDeg.toFixed(0)}°</span>
              </div>
              <div className="relative h-2.5 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                {/* Highlighted Invisible New Moon Zones near 0° and 360° */}
                <div
                  className="absolute inset-y-0 left-0 bg-rose-500/40"
                  style={{ width: '5%' }}
                  title="New Moon Invisible Zone (< 14°)"
                />
                <div
                  className="absolute inset-y-0 right-0 bg-rose-500/40"
                  style={{ width: '5%' }}
                  title="New Moon Invisible Zone (< 14°)"
                />
                <div
                  className="absolute inset-y-0 w-1.5 bg-amber-300 rounded-full -ml-0.5"
                  style={{ left: `${(phaseAngleDeg / 360) * 100}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                <span>New (0°)</span>
                <span>1st Q</span>
                <span>Full (180°)</span>
                <span>Last Q</span>
                <span>New</span>
              </div>
            </div>

            {inInvisibleZone && (
              <div className="p-2 rounded bg-rose-950/60 border border-rose-400/40 text-[11px] text-rose-200 leading-snug">
                Currently inside the <span className="font-semibold">New Moon Invisible Window</span>{' '}
                (elongation &lt; 14°). From Earth&apos;s surface, solar glare hides the dark lunar disc.
              </div>
            )}
          </div>

          {/* Explanation: Why We Don't See the Moon for a Few Days Around New Moon */}
          <section className="p-2.5 rounded-lg bg-slate-800/65 border border-slate-600/40 space-y-2">
            <div className="text-[11.5px] font-semibold text-amber-300">
              Why the Moon Disappears for ~2–4 Days Going Into New Moon
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Every ~29.5 days, the Moon passes between Earth and the Sun. For roughly 2 to 4 days centered on New Moon, it becomes invisible to the naked eye for three physical reasons:
            </p>
            <ul className="space-y-1.5 text-[11px] text-slate-300 leading-snug">
              <li>
                <span className="font-semibold text-slate-100">1. Dark Side Faces Earth:</span> Sunlight hits the far side away from us, leaving the Earth-facing hemisphere completely unlit.
              </li>
              <li>
                <span className="font-semibold text-slate-100">2. Lost in Solar Atmospheric Glare:</span> Because the Moon lies within 0°–15° of the Sun, it travels across the bright daytime sky and sits inside blinding horizon twilight when the Sun sets or rises.
              </li>
              <li>
                <span className="font-semibold text-slate-100">3. Danjon Crescent Limit (&lt; 7°):</span> Closer than ~7° to the Sun, lunar mountains shadow the razor-thin limb (&lt; 0.5% lit), breaking any visible crescent arc.
              </li>
            </ul>
          </section>

          {/* Dedicated Scenery Preset Launch */}
          <section className="space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-300">
              Invisible Moon Scenario & Sky View
            </div>
            <button
              type="button"
              onClick={(e) => {
                onApplyPreset('newMoonWindow');
                blurOnDone(e);
              }}
              className="w-full py-2 px-2.5 rounded-lg bg-amber-500/20 border border-amber-400/70 text-amber-100 font-semibold hover:bg-amber-500/30 cursor-pointer text-left"
            >
              <div>Open &quot;New Moon Invisible Window&quot; Preset</div>
              <div className="text-[10px] font-normal text-amber-200/80 mt-0.5">
                Mauna Kea sunset (−1.25d before New Moon, 1h/s running)
              </div>
            </button>
            <button
              type="button"
              disabled={snap.globeMode}
              onClick={(e) => {
                onJumpLunarPhase(0, 0, true);
                blurOnDone(e);
              }}
              className={`w-full py-1.5 px-2.5 rounded-lg border font-medium text-left ${
                snap.globeMode
                  ? 'bg-slate-900/40 text-slate-600 border-slate-800 cursor-not-allowed'
                  : 'bg-indigo-600/30 border-indigo-400/60 text-indigo-100 hover:bg-indigo-600/45 cursor-pointer'
              }`}
            >
              Look Up at New Moon From Lighthouse (Eye View)
            </button>
          </section>

          {/* Jump to Any Phase or Around New Moon Window */}
          <section className="space-y-1.5 pt-1 border-t border-slate-400/15">
            <div className="text-[11px] font-semibold text-slate-300">
              Step Through the Invisible Window & Phases
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { label: '−3d Last Crescent', elong: 0, off: -3.0, sub: 'Dawn eastern sky' },
                { label: '−1.2d Vanishing', elong: 0, off: -1.2, sub: 'Entering solar glare' },
                { label: 'New Moon (0%)', elong: 0, off: 0, sub: 'Dark face to Earth' },
                { label: '+1.2d Hidden', elong: 0, off: 1.2, sub: '< 2% · glare limit' },
                { label: '+2.5d Young Crescent', elong: 0, off: 2.5, sub: 'Dusk western sky' },
                { label: 'First Quarter (50%)', elong: 90, off: 0, sub: '90° east of Sun' },
                { label: 'Full Moon (100%)', elong: 180, off: 0, sub: 'Opposite the Sun' },
                { label: 'Last Quarter (50%)', elong: 270, off: 0, sub: '90° west of Sun' },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={(e) => {
                    onJumpLunarPhase(item.elong, item.off, false);
                    blurOnDone(e);
                  }}
                  className="text-left px-2 py-1.5 rounded-md bg-slate-800/70 border border-slate-600/40 text-slate-200 hover:border-indigo-400/70 cursor-pointer"
                >
                  <div className="font-medium text-[11px] leading-tight truncate">{item.label}</div>
                  <div className="text-[10px] text-slate-400 truncate mt-0.5">{item.sub}</div>
                </button>
              ))}
            </div>
          </section>
        </div>
      ) : activeTab === 'eclipses' ? (
        <div className="overflow-y-auto drawer-scroll px-3.5 py-3 space-y-3 text-xs">
          {/* Live Angular Alignment & Polar Vortex Pinch Card */}
          <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-600/40 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-amber-300">
              <span>Live Sun–Moon &amp; North Pole Line</span>
              <span className="font-mono-tabular">
                Sep {snap.sunMoonSepDeg.toFixed(1)}° · Pole {snap.polarVortexMissKm.toLocaleString('en-US')} km
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-300 font-mono-tabular">
              <span>
                {snap.moonPhaseName} ({snap.moonIllumPct}%)
              </span>
              <span className="text-[10px] text-cyan-300">
                Lat sum {snap.polarVortexLatSumDeg >= 0 ? '+' : ''}
                {snap.polarVortexLatSumDeg.toFixed(1)}°
              </span>
            </div>
            <div className="text-[10px] text-slate-400">
              Total lunar eclipses align within 1–20 km of the North Pole vortex (Lat sum ≈ 0°); non-eclipsed full moons pass offset.
            </div>
            {(onTogglePolarBeam || onSetEclipseCauseMode) && (
              <div className="grid grid-cols-3 gap-1 pt-0.5">
                {onTogglePolarBeam && (
                  <button
                    type="button"
                    onClick={(e) => {
                      onTogglePolarBeam();
                      blurOnDone(e);
                    }}
                    className={`py-1 px-1.5 rounded border text-[10px] font-semibold cursor-pointer ${
                      snap.layers.polarEclipseBeam
                        ? 'bg-rose-500/25 border-rose-400/80 text-rose-100'
                        : 'bg-slate-800/80 border-slate-700 text-slate-300'
                    }`}
                  >
                    3D Beam {snap.layers.polarEclipseBeam ? 'ON' : 'OFF'}
                  </button>
                )}
                {onSetEclipseCauseMode && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        onSetEclipseCauseMode('globeUmbra');
                        blurOnDone(e);
                      }}
                      className={`py-1 px-1.5 rounded border text-[10px] font-semibold cursor-pointer ${
                        snap.eclipseCauseMode === 'globeUmbra'
                          ? 'bg-sky-600/35 border-sky-400 text-sky-100'
                          : 'bg-slate-800/80 border-slate-700 text-slate-300'
                      }`}
                    >
                      Globe Umbra
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        onSetEclipseCauseMode('polarVortex');
                        blurOnDone(e);
                      }}
                      className={`py-1 px-1.5 rounded border text-[10px] font-semibold cursor-pointer ${
                        snap.eclipseCauseMode === 'polarVortex'
                          ? 'bg-orange-600/35 border-orange-400 text-orange-100'
                          : 'bg-slate-800/80 border-slate-700 text-slate-300'
                      }`}
                    >
                      Polar Vortex
                    </button>
                  </>
                )}
              </div>
            )}
            <div className="grid grid-cols-1 gap-1 pt-1">
              <button
                type="button"
                onClick={(e) => {
                  onFocusMoonSky({
                    utcIso: '2019-01-21T04:43:00Z',
                    lat: 48.21,
                    lon: 16.37,
                    placeLabel: 'Vienna',
                    fovDeg: 30,
                    lookAtSky: true,
                    target: 'moon',
                  });
                  blurOnDone(e);
                }}
                className="w-full py-1.5 px-2.5 rounded-lg bg-orange-600/25 hover:bg-orange-500/35 border border-orange-400/75 text-orange-100 font-semibold text-[11px] cursor-pointer text-left flex items-center justify-between"
              >
                <span>2019-01-21 Super Blood Wolf Moon · Vienna</span>
                <span className="font-mono-tabular text-[10px] text-orange-300">04:43 UTC</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onFocusMoonSky({
                    utcIso: '2021-06-10T10:34:00Z',
                    lat: 48.21,
                    lon: 16.37,
                    placeLabel: 'Vienna',
                    fovDeg: 22,
                    lookAtSky: true,
                    target: 'sun',
                  });
                  blurOnDone(e);
                }}
                className="w-full py-1.5 px-2.5 rounded-lg bg-rose-600/25 hover:bg-rose-500/35 border border-rose-400/75 text-rose-100 font-semibold text-[11px] cursor-pointer text-left flex items-center justify-between"
              >
                <span>2021-06-10 Solar &quot;Devil&apos;s Horns&quot; IR · Vienna</span>
                <span className="font-mono-tabular text-[10px] text-rose-300">10:34 UTC</span>
              </button>
            </div>
          </div>

          {/* Kind Filter */}
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                ['all', 'All (100%)'],
                ['solar', 'Solar Total'],
                ['lunar', 'Lunar Total'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={(e) => {
                  setEclipseKindFilter(k);
                  blurOnDone(e);
                }}
                className={`py-1 px-2 rounded-md border text-[11px] font-medium cursor-pointer ${
                  eclipseKindFilter === k
                    ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                    : 'bg-slate-800/70 border-slate-600/40 text-slate-300 hover:border-slate-400'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {/* Future 100% Total Eclipses */}
          <section className="space-y-1.5">
            <div className="text-[11px] font-semibold text-emerald-300 uppercase tracking-wider">
              Future Total Eclipses ({futureEclipses.length})
            </div>
            <div className="space-y-1.5">
              {futureEclipses.map((ec) => {
                const active = snap.activeEclipseId === ec.id;
                return (
                  <button
                    key={ec.id}
                    type="button"
                    onClick={(e) => {
                      onSelectEclipse(ec);
                      blurOnDone(e);
                    }}
                    className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-500/20 border-amber-400 text-amber-50'
                        : 'bg-slate-800/70 border-slate-600/40 text-slate-200 hover:border-amber-400/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-[11.5px] leading-snug inline-flex items-center gap-1.5">
                        {ec.kind === 'solar' ? (
                          <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        ) : (
                          <Moon className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                        )}
                        {ec.title}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10.5px] font-mono-tabular text-sky-300">
                      <span>{ec.dateLabel}</span>
                      <span className="text-amber-300">{ec.duration}</span>
                    </div>
                    <div className="text-[10.5px] text-slate-300 mt-0.5">{ec.region}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">{ec.summary}</div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Historical 100% Total Eclipses */}
          <section className="space-y-1.5 pt-2 border-t border-slate-400/15">
            <div className="text-[11px] font-semibold text-sky-300 uppercase tracking-wider">
              Historical Total Eclipses ({historicalEclipses.length})
            </div>
            <div className="space-y-1.5">
              {historicalEclipses.map((ec) => {
                const active = snap.activeEclipseId === ec.id;
                return (
                  <button
                    key={ec.id}
                    type="button"
                    onClick={(e) => {
                      onSelectEclipse(ec);
                      blurOnDone(e);
                    }}
                    className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-500/20 border-amber-400 text-amber-50'
                        : 'bg-slate-800/70 border-slate-600/40 text-slate-200 hover:border-sky-400/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-[11.5px] leading-snug inline-flex items-center gap-1.5">
                        {ec.kind === 'solar' ? (
                          <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        ) : (
                          <Moon className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                        )}
                        {ec.title}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10.5px] font-mono-tabular text-sky-300">
                      <span>{ec.dateLabel}</span>
                      <span className="text-amber-300">{ec.duration}</span>
                    </div>
                    <div className="text-[10.5px] text-slate-300 mt-0.5">{ec.region}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">{ec.summary}</div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        <div className="overflow-y-auto drawer-scroll px-3.5 py-3 space-y-4 text-xs">
          {/* Inspection & Filter Modes (Promoted to top of Control Menu) */}
          <section className="space-y-2 pb-2 border-b border-slate-400/15">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
              <Eye className="w-3.5 h-3.5 text-sky-300" />
              Inspection Mode
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ['terrain', 'Terrain'],
                  ['infrared', 'Infrared Bands'],
                  ['bathymetry', 'Sea Depths'],
                  ['lidarXray', 'LiDAR X-Ray'],
                  ['reliefSlope', 'Slope Relief'],
                  ['seasons', 'Seasons (Snow/Melt)'],
                  ['weather', 'Weather & Clouds'],
                  ['sight', 'Eye of Sight'],
                  ['twilight', 'Twilight / Dämmerung'],
                  ['magneticOnly', 'Magnetic Only'],
                ] as const
              ).map(([m, lbl]) => (
                <button
                  key={m}
                  type="button"
                  onClick={(e) => {
                    onSetMode(m);
                    blurOnDone(e);
                  }}
                  className={`py-1.5 px-2 rounded-md border font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    snap.mode === m
                      ? m === 'magneticOnly'
                        ? 'bg-sky-600/85 text-white border-sky-400'
                        : m === 'seasons'
                          ? 'bg-sky-500/90 text-slate-950 font-semibold border-sky-300'
                          : m === 'weather'
                            ? 'bg-cyan-600/90 text-white border-cyan-400'
                            : m === 'lidarXray'
                              ? 'bg-teal-600/90 text-white border-teal-400'
                              : m === 'bathymetry'
                                ? 'bg-indigo-600/90 text-white border-indigo-400'
                                : 'bg-emerald-600/85 text-white border-emerald-400'
                      : 'bg-slate-800/70 text-slate-200 border-slate-600/40 hover:border-slate-400'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            {/* Sliders */}
            <div className="space-y-2 pt-1">
              <div>
                <div className="flex justify-between text-[11px] text-slate-300 mb-0.5">
                  <span>Vertical Exaggeration</span>
                  <span className="font-mono-tabular text-amber-300">{snap.exaggeration}×</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={500}
                  value={snap.exaggeration}
                  onChange={(e) => onSetExaggeration(Number(e.target.value))}
                  onPointerUp={blurOnDone}
                  className="w-full accent-amber-400 h-1.5 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-slate-300 mb-0.5">
                  <span>Lighthouse Eye Height (Z)</span>
                  <span className="font-mono-tabular text-amber-300">{formatAglLabel(snap.agl)}</span>
                </div>
                <input
                  type="range"
                  aria-label="Camera tab Lighthouse Z height slider"
                  min={0}
                  max={1000}
                  step={1}
                  value={aglToSliderValue(snap.agl)}
                  onChange={(e) => onSetAgl(sliderValueToAgl(Number(e.target.value)))}
                  onPointerUp={blurOnDone}
                  className="w-full accent-amber-400 h-1.5 cursor-pointer"
                />
                <div className="grid grid-cols-4 gap-1 pt-1.5">
                  {EYE_ALT_PRESETS.map((p) => {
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
                        title={p.title}
                        onClick={() => onToggleEyeAltitudePreset(p.id)}
                        className={`py-1 px-0.5 rounded border text-[9.5px] font-semibold truncate cursor-pointer ${
                          active
                            ? p.id === 'diver'
                              ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                              : 'bg-amber-500 text-slate-950 border-amber-300'
                            : 'bg-slate-900/75 text-slate-300 border-slate-700/60 hover:border-amber-400'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {snap.mode === 'infrared' && (
                <div>
                  <div className="flex justify-between text-[11px] text-slate-300 mb-0.5">
                    <span>Infrared Color Step</span>
                    <span className="font-mono-tabular text-amber-300">{snap.bandStep} m</span>
                  </div>
                  <input
                    type="range"
                    min={100}
                    max={2000}
                    step={100}
                    value={snap.bandStep}
                    onChange={(e) => onSetBandStep(Number(e.target.value))}
                    onPointerUp={blurOnDone}
                    className="w-full accent-amber-400 h-1.5 cursor-pointer"
                  />
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-300 whitespace-nowrap">Mesh Detail</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-pressed={snap.autoMeshLod}
                    title="Automatically adjust terrain mesh resolution based on camera zoom distance"
                    onClick={() => onSetAutoMeshLod(!snap.autoMeshLod)}
                    className={`px-2 py-1 rounded border text-[10.5px] font-semibold cursor-pointer ${
                      snap.autoMeshLod
                        ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                        : 'bg-slate-800 text-slate-300 border-slate-600/50 hover:border-emerald-400'
                    }`}
                  >
                    Auto
                  </button>
                  <select
                    aria-label="Terrain mesh resolution"
                    value={snap.meshDetail}
                    onChange={(e) => {
                      onSetMeshDetail(Number(e.target.value));
                      e.currentTarget.blur();
                    }}
                    className="bg-slate-900/95 text-slate-100 border border-slate-600/50 rounded px-2 py-1 text-[11px] cursor-pointer"
                  >
                    <option value={512}>512² (Grid Start)</option>
                    <option value={768}>Medium (768²)</option>
                    <option value={1024}>Standard (1024²)</option>
                    <option value={1536}>High (1536²)</option>
                    <option value={2048}>Ultra (2048²)</option>
                  </select>
                </div>
              </div>
            </div>

            {snap.mode === 'lidarXray' && (
              <NasaLidarScanCard
                obsLat={snap.obsLat}
                obsLon={snap.obsLon}
                obsLocationLabel={snap.obsLocationLabel}
                onSelectSite={onSelectPlace}
              />
            )}
          </section>

          {/* Projection & Camera */}
          <section className="space-y-2">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  onToggleGlobe();
                  blurOnDone(e);
                }}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md border font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  snap.globeMode
                    ? 'bg-sky-600/90 text-white border-sky-400'
                    : 'bg-slate-800/80 text-slate-100 border-slate-600/50 hover:border-sky-400/60'
                }`}
              >
                <Globe2 className="w-3.5 h-3.5" />
                {snap.globeMode ? 'Earth plane view' : 'Globus view'}
              </button>
              <button
                type="button"
                disabled={snap.globeMode}
                onClick={(e) => {
                  onToggleFlip();
                  blurOnDone(e);
                }}
                className={`px-2.5 py-1.5 rounded-md border font-medium whitespace-nowrap transition-colors ${
                  snap.globeMode
                    ? 'bg-slate-900/40 text-slate-600 border-slate-800 cursor-not-allowed'
                    : snap.flipped
                      ? 'bg-purple-700/80 text-white border-purple-400 cursor-pointer'
                      : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-purple-400/60 cursor-pointer'
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5 inline mr-1" />
                Flip
              </button>
              {!snap.globeMode && (
                <button
                  type="button"
                  title="Switch Flip Axis between X and Z"
                  onClick={() => onSetFlipAxis(snap.flipAxis === 'x' ? 'z' : 'x')}
                  className="px-2 py-1.5 rounded-md border border-purple-400/45 bg-purple-950/40 text-purple-200 text-[10.5px] font-semibold uppercase cursor-pointer"
                >
                  {snap.flipAxis}
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 px-2 py-1 rounded-md bg-slate-900/70 border border-slate-700/50">
              <span className="text-[10.5px] text-slate-300">3D Steuerungskugel (XYZ Ball)</span>
              <button
                type="button"
                onClick={onToggleKugel}
                className={`px-2 py-0.5 rounded border text-[10px] font-semibold cursor-pointer ${
                  kugelOpen
                    ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                    : 'bg-slate-800 text-cyan-200 border-cyan-400/50'
                }`}
              >
                {kugelOpen ? 'ON' : 'Open Ball'}
              </button>
            </div>

            {snap.globeMode && (
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    onGlobeBodyView('moon');
                    blurOnDone(e);
                  }}
                  className="flex-1 py-1 bg-slate-800/80 text-slate-200 border border-slate-600/50 rounded-md hover:border-sky-400/60 cursor-pointer whitespace-nowrap"
                >
                  Earth–Moon View
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    onGlobeBodyView('sun');
                    blurOnDone(e);
                  }}
                  className="flex-1 py-1 bg-slate-800/80 text-slate-200 border border-slate-600/50 rounded-md hover:border-amber-400/60 cursor-pointer whitespace-nowrap"
                >
                  Sun View
                </button>
              </div>
            )}

            <div className="grid grid-cols-4 gap-1.5">
              {(['top', 'tilt', 'edge'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={(e) => {
                    onCameraPresetView(v);
                    blurOnDone(e);
                  }}
                  className="py-1 bg-slate-800/70 text-slate-200 border border-slate-600/40 rounded-md hover:border-slate-400 capitalize cursor-pointer whitespace-nowrap"
                >
                  {v}
                </button>
              ))}
              <button
                type="button"
                onClick={(e) => {
                  onToggleEyeView();
                  blurOnDone(e);
                }}
                className={`inline-flex items-center justify-center gap-1 py-1 rounded-md border font-semibold whitespace-nowrap cursor-pointer ${
                  snap.eyeView
                    ? 'bg-emerald-600 text-white border-emerald-400'
                    : 'bg-sky-500/20 text-sky-100 border-sky-400/50 hover:border-emerald-400'
                }`}
              >
                {snap.eyeView ? (
                  <LighthouseIcon className="w-3 h-3 shrink-0" />
                ) : (
                  <Globe2 className="w-3 h-3 shrink-0" />
                )}
                {snap.eyeView ? 'Lighthouse On' : 'Map'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  onToggleFlightHud();
                  blurOnDone(e);
                }}
                className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors ${
                  flightHudOpen || snap.flight.cockpitView
                    ? 'bg-sky-600/85 border-sky-400 text-white'
                    : 'bg-slate-800/80 border-sky-500/45 text-sky-200 hover:border-sky-400'
                }`}
              >
                <Plane className="w-3.5 h-3.5" />
                {flightHudOpen ? 'Flights On' : 'Flights & Cockpit'}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onToggleYachtHud();
                  blurOnDone(e);
                }}
                className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors ${
                  yachtHudOpen || snap.yacht.bowView
                    ? 'bg-teal-600/85 border-teal-400 text-white'
                    : 'bg-slate-800/80 border-teal-500/45 text-teal-200 hover:border-teal-400'
                }`}
              >
                <Anchor className="w-3.5 h-3.5" />
                {yachtHudOpen ? 'Yachts On' : 'Yachts & Bow'}
              </button>
            </div>
            <button
              type="button"
              onClick={(e) => {
                onToggleWeatherPanel();
                blurOnDone(e);
              }}
              className={`w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors ${
                weatherPanelOpen || snap.mode === 'weather'
                  ? 'bg-cyan-600/85 border-cyan-400 text-white'
                  : 'bg-slate-800/80 border-cyan-500/45 text-cyan-200 hover:border-cyan-400'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              {weatherPanelOpen ? 'Live Weather & Clouds Panel Open' : 'Live Weather & 3D Clouds Panel'}
            </button>
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  ['flights', 'ISS Flights'],
                  ['yachts', 'ISS Yachts'],
                  ['iss', 'ISS Orbit'],
                  ['weather', 'ISS Wx'],
                ] as const
              ).map(([subj, lbl]) => (
                <button
                  key={subj}
                  type="button"
                  title={`Tilted ISS overview for ${lbl}`}
                  onClick={(e) => {
                    onFocusIssOverview(subj);
                    blurOnDone(e);
                  }}
                  className="inline-flex items-center justify-center gap-0.5 py-1 px-1 rounded border border-cyan-400/45 bg-cyan-500/15 hover:bg-cyan-500/30 text-cyan-100 text-[10px] font-semibold cursor-pointer truncate"
                >
                  <Orbit className="w-2.5 h-2.5 shrink-0" />
                  <span className="truncate">{lbl}</span>
                </button>
              ))}
            </div>

            {/* Local Ground Detail HD (Mountains, Hills, Rivers & Offline Packs) */}
            <div className="p-2 rounded-lg bg-emerald-950/35 border border-emerald-400/40 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-200">
                  <Mountain className="w-3.5 h-3.5 text-emerald-300" />
                  Ground Detail HD
                </span>
                <span className="text-[10px] font-mono-tabular text-emerald-300/90">
                  ~28m · Rivers · Offline
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    onApplyPreset('localGroundHd');
                    blurOnDone(e);
                  }}
                  className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors ${
                    snap.localGround.active
                      ? 'bg-emerald-600/90 border-emerald-300 text-white'
                      : 'bg-slate-900/80 border-emerald-500/50 text-emerald-200 hover:border-emerald-300'
                  }`}
                >
                  <Mountain className="w-3 h-3" />
                  <span>{snap.localGround.active ? 'HD Active' : 'Open Area HD'}</span>
                </button>
                {onUseMyGps && (
                  <button
                    type="button"
                    disabled={gpsBusy}
                    onClick={(e) => {
                      onUseMyGps();
                      blurOnDone(e);
                    }}
                    className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-md border border-sky-400/55 bg-sky-600/80 hover:bg-sky-500 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-60"
                  >
                    <LocateFixed className={`w-3 h-3 ${gpsBusy ? 'animate-spin' : ''}`} />
                    <span>{gpsBusy ? 'Locating…' : 'My GPS HD'}</span>
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Go To Cities, Archaeological Sites, Peaks & Trenches */}
          <section className="space-y-1.5">
            <label
              htmlFor="place-select"
              className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-300"
            >
              <MapPin className="w-3.5 h-3.5 text-amber-300" />
              Go to City, LiDAR Site, Peak, or Trench
            </label>
            <select
              id="place-select"
              value=""
              onChange={(e) => {
                if (e.target.value) {
                  onSelectPlace(e.target.value);
                  e.currentTarget.value = '';
                }
                e.currentTarget.blur();
              }}
              className="w-full bg-slate-900/95 text-slate-100 border border-slate-600/50 rounded-md px-2.5 py-1.5 text-xs focus:outline-none focus:border-amber-400 cursor-pointer"
            >
              <option value="" disabled>
                Select city, LiDAR site, peak, or trench…
              </option>
              <optgroup label="Archaeological Sites (LiDAR)">
                {LIDAR_ARCHAEOLOGY_SITES.map((site) => (
                  <option key={site.id} value={site.id}>
                    ❖ {site.name} ({site.surveyYear})
                  </option>
                ))}
              </optgroup>
              {(
                Object.entries(CITIES_BY_CONTINENT) as Array<
                  [string, Array<[string, number, number]>]
                >
              ).map(([continent, cities]) => (
                <optgroup
                  key={continent}
                  label={
                    continent === 'Antarctica'
                      ? 'Antarctica Stations & Domes'
                      : `${continent} Cities`
                  }
                >
                  {cities.map(([name]) => (
                    <option key={`${continent}-${name}`} value={`city:${continent}:${name}`}>
                      ● {name}
                    </option>
                  ))}
                </optgroup>
              ))}
              <optgroup label="Mountain Peaks">
                {PEAKS.map(([name, , , alt]) => (
                  <option key={name} value={`pk:${name}`}>
                    ▲ {name} ({alt.toLocaleString('en-US')} m)
                  </option>
                ))}
              </optgroup>
              <optgroup label="Ocean Trenches (Auto-Flip)">
                {TRENCHES.map(([name, , , alt]) => (
                  <option key={name} value={`tr:${name}`}>
                    ▼ {name} ({alt.toLocaleString('en-US')} m)
                  </option>
                ))}
              </optgroup>
            </select>
          </section>

          {/* Presets promoted to dedicated top tab right next to Explore */}
          <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-emerald-950/35 border border-emerald-400/30">
            <span className="text-[11px] text-emerald-200 font-medium">
              Scenery, Antarctica &amp; Optics Presets
            </span>
            <button
              type="button"
              onClick={(e) => {
                setActiveTab('presets');
                blurOnDone(e);
              }}
              className="px-2 py-0.5 rounded bg-emerald-600/85 hover:bg-emerald-500 text-white text-[10.5px] font-semibold cursor-pointer"
            >
              Open Presets Tab
            </button>
          </div>

          {/* Magnetism Controls */}
          <section className="space-y-2 pt-2 border-t border-slate-400/15">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
                <Magnet className="w-3.5 h-3.5 text-sky-400" />
                Magnetic Field
              </span>
              <span className="text-[10px] font-mono-tabular text-slate-400">
                <span className="text-sky-400">N Blue</span> · <span className="text-rose-400">S Red</span>
              </span>
            </div>

            {/* Magnetism Display: Moving Dots (Std) / Lines / Off / Reverse */}
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  onSetLayer('magDots', !snap.layers.magDots);
                  blurOnDone(e);
                }}
                className={`py-1.5 px-2 rounded-md border font-semibold cursor-pointer ${
                  snap.layers.magDots
                    ? 'bg-sky-600/85 text-white border-sky-400'
                    : 'bg-slate-800/75 text-slate-300 border-slate-600/40 hover:border-slate-400'
                }`}
              >
                {snap.layers.magDots ? '✓ Dots' : 'Dots'}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onSetLayer('magLines', !snap.layers.magLines);
                  blurOnDone(e);
                }}
                className={`py-1.5 px-2 rounded-md border font-semibold cursor-pointer ${
                  snap.layers.magLines
                    ? 'bg-sky-600/85 text-white border-sky-400'
                    : 'bg-slate-800/75 text-slate-300 border-slate-600/40 hover:border-slate-400'
                }`}
              >
                {snap.layers.magLines ? '✓ Lines' : 'Lines'}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onSetMagnetismEnabled(!snap.magnetismEnabled);
                  blurOnDone(e);
                }}
                className={`py-1.5 px-2 rounded-md border font-semibold cursor-pointer ${
                  !snap.magnetismEnabled
                    ? 'bg-rose-600/80 text-white border-rose-400'
                    : 'bg-slate-800/75 text-slate-300 border-slate-600/40 hover:border-slate-400'
                }`}
              >
                {snap.magnetismEnabled ? 'Mag Off' : 'Off'}
              </button>
            </div>

            {/* Flow Mode & Polarity */}
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  ['dc', 'DC Torus'],
                  ['ac', 'AC Up/Dn'],
                ] as const
              ).map(([fm, lbl]) => (
                <button
                  key={fm}
                  type="button"
                  onClick={(e) => {
                    onSetMagneticFlowMode(fm);
                    blurOnDone(e);
                  }}
                  className={`py-1 px-1.5 rounded border text-[10.5px] font-medium cursor-pointer transition-colors ${
                    snap.magneticFlowMode === fm
                      ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                      : 'bg-slate-800/70 border-slate-600/40 text-slate-300 hover:border-slate-400'
                  }`}
                >
                  {lbl}
                </button>
              ))}
              <button
                type="button"
                onClick={(e) => {
                  onReversePolarity();
                  blurOnDone(e);
                }}
                className="py-1 px-1.5 bg-slate-800/80 text-slate-100 border border-slate-600/50 rounded hover:border-sky-400/70 font-medium text-[10.5px] cursor-pointer whitespace-nowrap"
              >
                {snap.polarityDir > 0 ? 'N → S' : 'S → N'}
              </button>
            </div>

            {/* Dot Size & Line Thickness Customization */}
            <div className="space-y-1.5 pt-1">
              <div>
                <div className="flex justify-between text-[10.5px] text-slate-300 mb-0.5">
                  <span>Dot Size / Density</span>
                  <span className="font-mono-tabular text-sky-300">
                    {snap.magDotScale.toFixed(1)}×
                    {snap.camDist >= 1350 ? ' · 30k km crisp' : ''}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.3}
                  max={2.5}
                  step={0.1}
                  value={snap.magDotScale}
                  onChange={(e) => onSetMagDotScale(Number(e.target.value))}
                  onPointerUp={blurOnDone}
                  className="w-full accent-sky-400 h-1.5 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-[10.5px] text-slate-300 mb-0.5">
                  <span>Line Thickness</span>
                  <span className="font-mono-tabular text-sky-300">
                    {snap.magLineWidth.toFixed(1)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={3.5}
                  step={0.1}
                  value={snap.magLineWidth}
                  onChange={(e) => onSetMagLineWidth(Number(e.target.value))}
                  onPointerUp={blurOnDone}
                  className="w-full accent-sky-400 h-1.5 cursor-pointer"
                />
              </div>
            </div>

            {/* Magnetic Field Presets (6 Field Solutions incl. Big Apple Plane of Inertia) */}
            <div className="space-y-1">
              <div className="text-[10.5px] text-slate-400">Field Geometry Configuration</div>
              <div className="grid grid-cols-2 gap-1">
                {(
                  [
                    ['twoRing', '2 Rings (Coaxial)'],
                    ['equatorRing', '1 Equator Ring'],
                    ['fourPoleDielectric', '4×90° Funnel'],
                    ['planeOfInertia', 'Big Apple (Inertia)'],
                    ['birkelandHelix', 'Birkeland Helix'],
                    ['doubleTorusCell', 'Ferrocell 8-Lobe'],
                    ['kobayashiOuterRing', 'Kobayashi Outer Ring'],
                  ] as const
                ).map(([id, lbl]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={(e) => {
                      onSetMagneticPreset(id);
                      blurOnDone(e);
                    }}
                    className={`py-1 px-1.5 rounded border text-[10.5px] font-medium cursor-pointer truncate ${
                      snap.magneticPreset === id
                        ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                        : 'bg-slate-800/70 border-slate-600/40 text-slate-300 hover:border-slate-400'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            {/* Northern Lights (Arctic Aurora Oval synced with Magnetic Dots) */}
            <div className="space-y-1.5 pt-1.5 border-t border-slate-700/40">
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-emerald-300">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
                  Northern Lights (Aurora)
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    onSetLayer('aurora', !snap.layers.aurora);
                    blurOnDone(e);
                  }}
                  className={`px-2 py-0.5 rounded border text-[10px] font-semibold cursor-pointer ${
                    snap.layers.aurora
                      ? 'bg-emerald-600/85 border-emerald-400 text-white'
                      : 'bg-slate-800/75 border-slate-600/50 text-slate-300 hover:border-emerald-400/70'
                  }`}
                >
                  {snap.layers.aurora ? 'Active' : 'Off'}
                </button>
              </div>
              <div>
                <div className="flex justify-between text-[10.5px] text-slate-300 mb-0.5">
                  <span>Arctic Oval Storm</span>
                  <span className="font-mono-tabular text-emerald-300">
                    {snap.auroraMinLatDeg}°N–{snap.auroraMaxLatDeg}°N
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={2.0}
                  step={0.1}
                  value={snap.auroraIntensity}
                  onChange={(e) => onSetAuroraIntensity(Number(e.target.value))}
                  onPointerUp={blurOnDone}
                  className="w-full accent-emerald-400 h-1.5 cursor-pointer"
                />
                <div className="text-[10px] text-slate-400 mt-0.5">
                  Colors sync with {snap.polarityDir > 0 ? 'N Blue → S Red' : 'S Red → N Blue'} &amp; White dot collisions
                </div>
              </div>
            </div>

            {/* CERN LHC Localized Magnetic Engine */}
            <div className="space-y-1.5 pt-1.5 border-t border-slate-700/40">
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[10.5px] font-medium text-sky-200">
                  CERN LHC Ring (Middle N-Pole)
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    if (snap.cernActive) onSetCernActive(false);
                    else onApplyPreset('cernLhc');
                    blurOnDone(e);
                  }}
                  className={`px-2 py-0.5 rounded border text-[10px] font-semibold cursor-pointer ${
                    snap.cernActive
                      ? 'bg-sky-600/85 border-sky-400 text-white'
                      : 'bg-slate-800/75 border-slate-600/50 text-slate-300 hover:border-sky-400/70'
                  }`}
                >
                  {snap.cernActive ? 'Active (Geneva)' : 'Focus CERN'}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    ['oneRing', '1 Ring'],
                    ['twoNested', '2 Nested'],
                    ['fourPole', '4×90° N-Pole'],
                  ] as const
                ).map(([id, lbl]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={(e) => {
                      onSetCernMode(id);
                      blurOnDone(e);
                    }}
                    className={`py-1 px-1 rounded border text-[10px] font-medium cursor-pointer truncate ${
                      snap.cernActive && snap.cernMode === id
                        ? 'bg-sky-500/30 border-sky-400 text-sky-100'
                        : 'bg-slate-800/70 border-slate-600/40 text-slate-300 hover:border-slate-400'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Layer Toggles */}
          <section className="space-y-1.5 pt-2 border-t border-slate-400/15">
            <div className="text-[11px] font-semibold text-slate-300 mb-1">Layers &amp; Labels</div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-[11px] text-slate-300">
              {(
                [
                  ['water', 'Water surface'],
                  ['flatOceans', 'Flat oceans'],
                  ['graticule', 'Lat/lon grid'],
                  ['dayNight', 'Day / night'],
                  ['terminatorLine', 'Terminator line'],
                  ['sunMoon', 'Sun & moon'],
                  ['seasonalSnow', 'Seasonal snow'],
                  ['sunTrack', 'Sun year track'],
                  ['magDots', 'Magnetic dots'],
                  ['magLines', 'Magnetic lines'],
                  ['magRings', 'Ring magnets'],
                  ['aurora', 'Arctic aurora'],
                  ['historyMap', 'History map layer'],
                  ['seaDots', 'Sea depth dots'],
                  ['seaLines', 'Sea depth lines'],
                  ['issOrbit', 'ISS orbit & trail'],
                  ['subseaCables', 'Subsea cables'],
                  ['flightRoutes', 'Flight routes'],
                  ['flightRadar', 'Flight Radar (Yellow Planes)'],
                  ['yachtRoutes', 'World-record yachts'],
                  ['weatherClouds', 'Live weather & clouds'],
                  ['disasters', 'Quakes & Volcanoes'],
                  ['legend', 'Dynamic legend'],
                  ['cityLabels', 'City labels'],
                  ['lidarLabels', 'LiDAR sites'],
                  ['peakLabels', 'Peak labels'],
                  ['trenchLabels', 'Trench labels'],
                  ['geoLabels', 'Region names'],
                  ['autoCullZoomLabels', 'Auto-hide zoomed labels'],
                  ['altitudeSlice', 'Altitude plane'],
                  ['navRig', 'Compass nav rig'],
                  ['coffeeCup', 'Cup caustic'],
                  ['secondSunCusp', '2nd Sun cusp'],
                  ['wanderingStars', 'Wandering Stars (5)'],
                  ['kobayashiOuter', 'Kobayashi 32 Lands'],
                  ['antarcticaPins', 'Antarctica Stations'],
                  ['polarEclipseBeam', 'Sun–Pole–Moon beam'],
                  ['faceted', 'Faceted mesh'],
                  ['wireframe', 'Wireframe'],
                ] as Array<[keyof LayerToggles, string]>
              ).map(([key, label]) => (
                <label key={key} className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={snap.layers[key]}
                    onChange={(e) => {
                      onSetLayer(key, e.target.checked);
                      e.currentTarget.blur();
                    }}
                    className="accent-sky-400 rounded cursor-pointer"
                  />
                  <span className="truncate">{label}</span>
                </label>
              ))}
            </div>
            <div className="mt-2 pt-2 border-t border-slate-700/50 space-y-1.5 text-[11px] text-slate-300">
              <div className="flex items-center justify-between gap-2">
                <span>Wireframe Color</span>
                <button
                  type="button"
                  title="Choose wireframe color"
                  aria-label="Toggle wireframe color palette"
                  aria-expanded={wirePaletteOpen}
                  onClick={(e) => {
                    setWirePaletteOpen((prev) => !prev);
                    blurOnDone(e);
                  }}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800/85 border border-slate-600/55 hover:border-sky-400 cursor-pointer"
                >
                  <span
                    className="w-3 h-3 rounded-sm border border-slate-400/70 inline-block"
                    style={{ backgroundColor: snap.wireframeColor }}
                  />
                  {wirePaletteOpen ? (
                    <ChevronDown className="w-3 h-3 text-slate-300" />
                  ) : (
                    <ChevronRight className="w-3 h-3 text-slate-300" />
                  )}
                </button>
              </div>
              {wirePaletteOpen && (
                <div className="grid grid-cols-5 gap-1 p-1.5 rounded-md bg-slate-900/90 border border-slate-600/50">
                  {WIREFRAME_COLOR_SWATCHES.map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      title={sw.label}
                      aria-label={`Wireframe color ${sw.label}`}
                      onClick={(e) => {
                        if (!snap.layers.wireframe) onSetLayer('wireframe', true);
                        onSetWireframeColor(sw.hex);
                        (e.currentTarget as HTMLElement).blur();
                      }}
                      style={{ backgroundColor: sw.hex }}
                      className={`h-5 rounded border cursor-pointer ${
                        snap.wireframeColor.toLowerCase() === sw.hex.toLowerCase()
                          ? 'border-sky-300 ring-1 ring-sky-300 scale-105'
                          : 'border-slate-700 opacity-85 hover:opacity-100'
                      }`}
                    />
                  ))}
                  <input
                    type="color"
                    aria-label="Drawer custom wireframe color"
                    title="Custom color"
                    value={snap.wireframeColor}
                    onChange={(e) => {
                      if (!snap.layers.wireframe) onSetLayer('wireframe', true);
                      onSetWireframeColor(e.target.value);
                    }}
                    className="w-full h-5 rounded border border-slate-600/70 bg-transparent cursor-pointer p-0"
                  />
                </div>
              )}
            </div>
          </section>

          {/* Observer & Astronomy Telemetry */}
          <section className="pt-2 border-t border-slate-400/15 space-y-1 text-[11px] text-slate-300 font-mono-tabular">
            <div className="flex items-center gap-1.5 text-amber-300 font-sans font-semibold">
              <Compass className="w-3.5 h-3.5" />
              Lighthouse Observer
            </div>
            <div>
              Pos: {snap.obsLat.toFixed(2)}°, {snap.obsLon.toFixed(2)}° · Alt{' '}
              <span className="text-slate-100 font-semibold">{snap.obsAlt.toFixed(0)} m</span>
            </div>
            <div>
              ☾ {snap.moonPhaseName} ({snap.moonIllumPct}%) · alt {snap.obsMoonAlt.toFixed(0)}°
            </div>
            <div className="text-slate-400 font-sans pt-1">
              WASD / Arrows pan · Q/E rotate · R/F zoom · Shift fast · Right-click map for ruler & toggles
            </div>
            <div className="pt-1.5 space-y-1.5">
              <PWAInstallButton />
              <button
                type="button"
                onClick={(e) => {
                  onOpenImpressum();
                  blurOnDone(e);
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-md bg-slate-800/80 border border-slate-600/50 text-sky-200 hover:border-sky-400/70 font-sans font-medium cursor-pointer"
              >
                <Info className="w-3.5 h-3.5 text-sky-300" />
                Impressum, Data Sources &amp; Credentials
              </button>
            </div>
          </section>
        </div>
      )}
        </>
      )}
    </aside>
  );
};
