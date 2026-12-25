import React, { useEffect, useRef, useState } from 'react';
import {
  Anchor,
  ArrowUp,
  Cable,
  Check,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Compass,
  Copy,
  Eye,
  EyeOff,
  Flag,
  Flame,
  Footprints,
  Gamepad2,
  Globe2,
  Grid3x3,
  Info,
  Landmark,
  Layers,
  LayoutGrid,
  LocateFixed,
  Magnet,
  MapPin,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  Mountain,
  Move,
  Navigation,
  Orbit,
  Pause,
  Plane,
  Play,
  Plus,
  RefreshCw,
  Rewind,
  Ruler,
  ScrollText,
  Snowflake,
  Sparkles,
  Square,
  Sun,
  Trash2,
  Undo2,
  Video,
  Waves,
  X,
} from 'lucide-react';
import { ANTARCTICA_STATIONS } from '../data/antarcticaStations';
import { KOBAYASHI_MAP_REFERENCE, KOBAYASHI_OUTER_LANDS } from '../data/kobayashiLands';
import { WORLD_PYRAMIDS } from '../data/pyramids';
import { makeRecordKey, RACE_TRACK_METAS } from '../data/raceTracks';
import {
  EARTH_RADIUS_KM,
  NPC_MOON_AGL_M,
  NPC_SUN_AGL_M,
  WIREFRAME_COLOR_SWATCHES,
  aglToSliderValue,
  haversineKm,
  sliderValueToAgl,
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
import { HISTORICAL_MAPS } from '../engine/historicalMaps';
import { useDraggablePanel } from '../hooks/useDraggablePanel';
import {
  CernMagneticMode,
  CityPairEndpoint,
  ContextMenuState,
  EclipseCauseMode,
  EngineSnapshot,
  EyeAltitudePreset,
  FlipAxis,
  HistoricalMapId,
  LayerToggles,
  MagneticFlowMode,
  MagneticPresetId,
  RaceCameraMode,
  RaceDifficulty,
  RaceTrackId,
  TerrainMode,
  VisionDomeStationId,
  WasdTarget,
} from '../types/earth';
import { BottomNavTab, SkySubTab } from './IosBottomDock';
import { LighthouseIcon } from './LighthouseIcon';
import { CelestialMotionKind } from './SunTravelBar';

interface ContextMenuProps {
  menu: ContextMenuState;
  snap: EngineSnapshot;
  drawerOpen: boolean;
  mainBarVisible: boolean;
  bottomNavVisible: boolean;
  activeBottomTab: BottomNavTab | null;
  flightHudOpen: boolean;
  yachtHudOpen: boolean;
  weatherPanelOpen: boolean;
  issHudOpen: boolean;
  kugelOpen: boolean;
  onClose: () => void;
  onMoveLighthouse: (u: number, v: number) => void;
  onStartRuler: (lat: number, lon: number, alt: number) => void;
  onMeasureFromLighthouse: (lat: number, lon: number, alt: number) => void;
  onAddWaypoint: (lat: number, lon: number, alt: number) => void;
  onUndoWaypoint: () => void;
  onClearRuler: () => void;
  onToggleMode: (mode: TerrainMode) => void;
  onSetExaggeration: (v: number) => void;
  onSetBandStep: (v: number) => void;
  onSetMeshDetail: (d: number) => void;
  onSetAutoMeshLod: (enabled: boolean) => void;
  onSetWireframeColor: (hex: string) => void;
  onSetMagnetismEnabled: (enabled: boolean) => void;
  onSetMagneticPreset: (preset: MagneticPresetId) => void;
  onSetMagneticFlowMode: (mode: MagneticFlowMode) => void;
  onReversePolarity: () => void;
  onSetMagDotScale: (scale: number) => void;
  onSetMagLineWidth: (width: number) => void;
  onSetAuroraIntensity: (intensity: number) => void;
  onSetCernActive: (active: boolean) => void;
  onSetCernMode: (mode: CernMagneticMode) => void;
  onSetHistoryMap: (id: HistoricalMapId) => void;
  onSetHistoryMapOpacity: (opacity: number) => void;
  onSetLayer: <K extends keyof LayerToggles>(key: K, val: LayerToggles[K]) => void;
  onSetSubseaCableOptions: (opts: { seabedMode?: boolean; showPulses?: boolean }) => void;
  onZoomStep: (factor: number) => void;
  onRotateStep: (deltaDeg: number) => void;
  onCameraPresetView: (v: 'top' | 'tilt' | 'edge') => void;
  onToggleEyeView: () => void;
  onToggleEyeAltitudePreset: (preset: EyeAltitudePreset) => void;
  onSetWasdTarget: (target: WasdTarget) => void;
  onSetAgl: (agl: number) => void;
  onSetFlipAxis: (axis: FlipAxis) => void;
  onStartCelestialMotion: (kind: CelestialMotionKind) => void;
  onSetTimePlayback: (action: 'play' | 'pause' | 'reverse') => void;
  onSetTimeWarpSpeed: (speedMag: number) => void;
  onJumpYears: (years: number) => void;
  onNow: () => void;
  onAnalemmaPreset: (opts?: {
    target?: 'sun' | 'moon' | 'both';
    viewPreset?: 'top' | 'oblique' | 'groundUp' | 'horizon' | 'fromEurope' | 'foregroundSpin';
    heightKey?: 'ground' | '1km' | '10km' | '50km' | '400km' | 'space';
    clearDistractions?: boolean;
  }) => void;
  onViewConstellationHemisphere: (hemi: 'north' | 'south') => void;
  onOpenTfeUnion?: () => void;
  onActivateVisionDome?: (
    station: VisionDomeStationId,
    opts?: {
      phase?: 'sunrise' | 'noon' | 'sunset' | 'midnight' | 'now';
      datePreset?: 'today' | 'equinox' | 'dec14' | 'solstice';
      eyeView?: boolean;
    }
  ) => void;
  onOpenSkySubTab: (subTab: SkySubTab) => void;
  onSetDomeParams?: (opts: {
    height?: number;
    convexity?: number;
    shape?: FirmamentShapeMode;
    waterIor?: number;
    shellThickness?: number;
  }) => void;
  onJumpTfeCheckpoint: (utcHour: 0 | 6 | 12 | 18, solsticeDec21?: boolean) => void;
  onJumpLunarPhase: (elongDeg: number, offsetDays?: number, lookAtSky?: boolean) => void;
  onFocusMoonSky: (opts?: {
    utcIso?: string;
    lat?: number;
    lon?: number;
    placeLabel?: string;
    fovDeg?: number;
    lookAtSky?: boolean;
    target?: 'moon' | 'sun';
  }) => void;
  onSetEclipseCauseMode: (mode: EclipseCauseMode) => void;
  onTogglePolarBeam: () => void;
  onSetCityPairStart: (stop: CityPairEndpoint) => void;
  onAddCityPairStop: (stop: CityPairEndpoint) => void;
  onSetCityPairDrawMode: (active: boolean) => void;
  onStartCityPairFlight: () => void;
  onClearCityPair: () => void;
  onFocusAntarcticaOverview: () => void;
  onFocusKobayashiOverview?: () => void;
  onSelectAntarcticaStation?: (id: string, opts?: { eyeView?: boolean; frameCamera?: boolean }) => void;
  onSelectKobayashiLand?: (id: number, opts?: { eyeView?: boolean; frameCamera?: boolean }) => void;
  onFocusWanderingStar?: (id: string) => void;
  onToggleStripDaylight?: (en: boolean) => void;
  onSetAnalemmaForegroundLock?: (en: boolean) => void;
  onSetAnalemmaEarthSpinAuto?: (en: boolean) => void;
  onEnterLocalGround?: (lat: number, lon: number, label: string) => void;
  onUseMyGps?: () => void;
  onFocusPyramid?: (lat: number, lon: number, label: string, isUnderwater?: boolean) => void;
  onSetCameraHeading?: (deg: number) => void;
  onSetCameraTilt?: (deg: number) => void;
  onSetCameraRoll?: (deg: number) => void;
  onSetDisasterFilters?: (opts: {
    ringOfFire?: boolean;
    earthquakes?: boolean;
    volcanoes?: boolean;
  }) => void;
  onRefreshDisasters?: () => void;
  onRefreshWeather?: () => void;
  onToggleFlip: () => void;
  onToggleGlobe: () => void;
  onToggleMainBar: () => void;
  onToggleBottomNav: () => void;
  onSelectBottomTab: (tab: BottomNavTab | null) => void;
  onToggleDrawer: () => void;
  onToggleFlightHud: () => void;
  onToggleCockpitView: () => void;
  onToggleYachtHud: () => void;
  onToggleBowView: () => void;
  onToggleWeatherPanel: () => void;
  onToggleIssHud: () => void;
  onToggleIssCupola: () => void;
  onToggleKugel: () => void;
  onOpenImpressum: () => void;
  onFocusRingOfFire: () => void;
  onInspectBottomCables: () => void;
  onToggleRuler: () => void;
  onFocusIssOverview: (
    subject: 'flights' | 'yachts' | 'iss' | 'cables' | 'weather' | 'disasters'
  ) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onZenMode: () => void;
  onStartRace: (trackId: RaceTrackId, subRouteId?: string) => void;
  onOpenContinentPicker?: () => void;
  onStopRace: () => void;
  onSetRaceCameraMode: (mode: RaceCameraMode) => void;
  onSetRaceDifficulty: (diff: RaceDifficulty) => void;
  onSetRaceSteerAssist: (enabled: boolean) => void;
  onOpenDiversionHistory?: () => void;
}

type FlyoutKey =
  | 'info'
  | 'maps'
  | 'inspect'
  | 'viewpoint'
  | 'craft'
  | 'race'
  | 'sun'
  | 'magnetism'
  | 'surface'
  | 'panels';

const INSPECTION_MODES: Array<{ id: TerrainMode; label: string }> = [
  { id: 'terrain', label: 'Terrain' },
  { id: 'infrared', label: 'Infrared' },
  { id: 'bathymetry', label: 'Sea Depths' },
  { id: 'lidarXray', label: 'LiDAR X-Ray' },
  { id: 'reliefSlope', label: 'Slope Relief' },
  { id: 'seasons', label: 'Seasons (Snow/Melt)' },
  { id: 'weather', label: 'Weather & Clouds' },
  { id: 'sight', label: 'Eye of Sight' },
  { id: 'twilight', label: 'Twilight (Dämmerung)' },
  { id: 'magneticOnly', label: 'Magnetic Only' },
];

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
  {
    id: 'stratos35km',
    label: '35 km',
    title: 'Felix Baumgartner Stratos Height (35 km AGL)',
    agl: 35000,
  },
  { id: 'iss', label: 'ISS 400k', title: 'ISS Orbital View (400 km AGL)', agl: 400000 },
  { id: 'moon', label: 'Moon', title: 'Moon Orbit Height (~4,003 km AGL)', agl: NPC_MOON_AGL_M },
  { id: 'sun', label: 'Sun', title: 'Sun Orbit Height (~4,804 km AGL)', agl: NPC_SUN_AGL_M },
];

const LIVE_OVERLAY_LAYERS: Array<[keyof LayerToggles, string]> = [
  ['flightRoutes', 'Flight Routes & Planes'],
  ['flightRadar', 'Flight Radar (Yellow Planes)'],
  ['yachtRoutes', 'World-Record Yachts'],
  ['weatherClouds', 'Live Weather & Clouds'],
  ['issOrbit', 'ISS Orbit & Trail'],
  ['subseaCables', 'Subsea Telecom Cables'],
  ['disasters', 'Quakes & Volcanoes'],
];

const MAGNETISM_CHECKBOX_LAYERS: Array<[keyof LayerToggles, string]> = [
  ['magDots', 'Moving Pole Dots'],
  ['magLines', 'Field Lines'],
  ['magRings', 'Ring Magnet Sources'],
  ['aurora', 'Arctic Northern Lights'],
  ['seaDots', 'Sea Depth Dots'],
  ['seaLines', 'Sea Depth Lines'],
];

const MAG_PRESETS: Array<{ id: MagneticPresetId; label: string }> = [
  { id: 'kobayashiOuterRing', label: 'Kobayashi Outer' },
  { id: 'twoRing', label: '2 Rings' },
  { id: 'equatorRing', label: '1 Equator' },
  { id: 'fourPoleDielectric', label: '4×90° Funnel' },
  { id: 'planeOfInertia', label: 'Big Apple' },
  { id: 'birkelandHelix', label: 'Birkeland' },
  { id: 'doubleTorusCell', label: 'Ferrocell' },
];

const SKY_CYCLER_VIEWS = [
  { id: 'live', label: 'Live Sky & Tracks' },
  { id: 'sunAna', label: 'Sun Analemma' },
  { id: 'moonAna', label: 'Moon Analemma' },
  { id: 'tfe', label: 'Union Glacier TFE 24h' },
  { id: 'lunar', label: 'Lunar Eyepiece' },
  { id: 'northStars', label: 'North Stars (Polaris)' },
  { id: 'southStars', label: 'South Stars (Crux)' },
] as const;

const SURFACE_LAYERS: Array<[keyof LayerToggles, string]> = [
  ['water', 'Water Surface'],
  ['flatOceans', 'Flat Oceans'],
  ['seasonalSnow', 'Seasonal Snow'],
  ['graticule', 'Lat / Lon Grid'],
  ['dayNight', 'Day / Night'],
  ['terminatorLine', 'Terminator Line'],
  ['altitudeSlice', 'Altitude Slice'],
  ['faceted', 'Faceted Mesh'],
];

const LABELS_AND_OPTICS_LAYERS: Array<[keyof LayerToggles, string]> = [
  ['sunTrack', 'Sun Analemma'],
  ['tropicLabels', 'Tropics & Equator Text'],
  ['moonTrack', 'Moon Analemma'],
  ['radialTimeZones', 'Radial Zones (Flat)'],
  ['actualTimeZones', 'Actual Time Zones'],
  ['constellations', 'Constellations (N & S)'],
  ['wanderingStars', 'Wandering Stars (5)'],
  ['coffeeCup', 'Coffee Cup'],
  ['secondSunCusp', '2nd Sun Cusp'],
  ['kobayashiOuter', 'Kobayashi 32 Lands'],
  ['antarcticaPins', 'Antarctica Stations (34)'],
  ['visionDome', 'Atmospheric Vision Dome'],
  ['cityLabels', 'City Names (Walk & Map)'],
  ['historyNames', 'Antique & History Names'],
  ['lidarLabels', 'LiDAR Sites'],
  ['peakLabels', 'Peak Names'],
  ['trenchLabels', 'Trenches'],
  ['geoLabels', 'Regions'],
  ['autoCullZoomLabels', 'Auto-Hide Zoomed Labels'],
  ['legend', 'Legend'],
];

function formatAglReadout(agl: number): string {
  if (agl >= 10000) return `${Math.round(agl / 1000).toLocaleString('en-US')} km`;
  if (agl >= 1000) {
    const km = agl / 1000;
    return `${km % 1 === 0 ? km.toFixed(0) : km.toFixed(1)} km`;
  }
  return `${Math.round(agl).toLocaleString('en-US')} m`;
}

function formatSolarClock(simTimeMs: number, lonDeg: number): string {
  const localMs = simTimeMs + (lonDeg / 15) * 3600 * 1000;
  const d = new Date(localMs);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

const FLYOUT_TITLES: Record<FlyoutKey, string> = {
  info: 'Location Info, Telemetry & Guide',
  maps: 'World Maps, Outer Lands & Antarctica',
  inspect: 'Inspect Modes, Relief & Mesh',
  viewpoint: 'Views, Tilt, Globe & 28m HD',
  craft: 'Flights, Yachts, Wx, Cables & ISS',
  race: 'World Geography Race (~60s)',
  sun: 'Sun, Moon, Dome Optics & Stars',
  magnetism: 'Magnetism, Aurora & CERN',
  surface: 'Surface, Optics & All Labels',
  panels: 'Workspace, Trays & Screen',
};

export const ContextMenu: React.FC<ContextMenuProps> = ({
  menu,
  snap,
  drawerOpen,
  mainBarVisible,
  bottomNavVisible,
  activeBottomTab,
  flightHudOpen,
  yachtHudOpen,
  weatherPanelOpen,
  issHudOpen,
  kugelOpen,
  onClose,
  onMoveLighthouse,
  onStartRuler,
  onMeasureFromLighthouse,
  onAddWaypoint,
  onUndoWaypoint,
  onClearRuler,
  onToggleMode,
  onSetExaggeration,
  onSetBandStep,
  onSetMeshDetail,
  onSetAutoMeshLod,
  onSetWireframeColor,
  onSetMagnetismEnabled,
  onSetMagneticPreset,
  onSetMagneticFlowMode,
  onReversePolarity,
  onSetMagDotScale,
  onSetMagLineWidth,
  onSetAuroraIntensity,
  onSetCernActive,
  onSetCernMode,
  onSetHistoryMap,
  onSetHistoryMapOpacity,
  onSetLayer,
  onSetSubseaCableOptions,
  onZoomStep,
  onRotateStep,
  onCameraPresetView,
  onToggleEyeView,
  onToggleEyeAltitudePreset,
  onSetWasdTarget,
  onSetAgl,
  onSetFlipAxis,
  onStartCelestialMotion,
  onSetTimePlayback,
  onSetTimeWarpSpeed,
  onJumpYears,
  onNow,
  onAnalemmaPreset,
  onViewConstellationHemisphere,
  onOpenTfeUnion,
  onActivateVisionDome,
  onOpenSkySubTab,
  onSetDomeParams,
  onJumpTfeCheckpoint,
  onJumpLunarPhase,
  onFocusMoonSky,
  onSetEclipseCauseMode,
  onTogglePolarBeam,
  onSetCityPairStart,
  onAddCityPairStop,
  onSetCityPairDrawMode,
  onStartCityPairFlight,
  onClearCityPair,
  onFocusAntarcticaOverview,
  onFocusKobayashiOverview,
  onSelectAntarcticaStation,
  onSelectKobayashiLand,
  onFocusWanderingStar,
  onToggleStripDaylight,
  onSetAnalemmaForegroundLock,
  onSetAnalemmaEarthSpinAuto,
  onEnterLocalGround,
  onUseMyGps,
  onFocusPyramid,
  onSetCameraHeading,
  onSetCameraTilt,
  onSetCameraRoll,
  onSetDisasterFilters,
  onRefreshDisasters,
  onRefreshWeather,
  onToggleFlip,
  onToggleGlobe,
  onToggleMainBar,
  onToggleBottomNav,
  onSelectBottomTab,
  onToggleDrawer,
  onToggleFlightHud,
  onToggleCockpitView,
  onToggleYachtHud,
  onToggleBowView,
  onToggleWeatherPanel,
  onToggleIssHud,
  onToggleIssCupola,
  onToggleKugel,
  onOpenImpressum,
  onFocusRingOfFire,
  onInspectBottomCables,
  onToggleRuler,
  onFocusIssOverview,
  isFullscreen,
  onToggleFullscreen,
  onZenMode,
  onStartRace,
  onOpenContinentPicker,
  onStopRace,
  onSetRaceCameraMode,
  onSetRaceDifficulty,
  onSetRaceSteerAssist,
  onOpenDiversionHistory,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeFlyout, setActiveFlyout] = useState<FlyoutKey | null>(null);
  const [wirePaletteOpen, setWirePaletteOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [flyoutMinimized, setFlyoutMinimized] = useState(false);
  const [copiedCoords, setCopiedCoords] = useState(false);
  const [skyCycleIdx, setSkyCycleIdx] = useState(0);
  const [selectedRaceTrack, setSelectedRaceTrack] = useState<RaceTrackId>(snap.race.trackId);
  const [selectedRaceSubMap, setSelectedRaceSubMap] = useState<Record<string, string>>({});

  const { setPanelRef, dragStyle, isDragging, resetPosition, dragHandleProps } =
    useDraggablePanel({ disabled: !menu.open });

  useEffect(() => {
    if (menu.open) {
      resetPosition();
      setMinimized(false);
      setCopiedCoords(false);
      setSelectedRaceTrack(snap.race.trackId);
    } else {
      setActiveFlyout(null);
      setWirePaletteOpen(false);
      setMinimized(false);
      setFlyoutMinimized(false);
      setCopiedCoords(false);
    }
  }, [menu.open, menu.x, menu.y, resetPosition, snap.race.trackId]);

  useEffect(() => {
    if (!menu.open) return;
    const handleOutside = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeFlyout) setActiveFlyout(null);
        else onClose();
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [menu.open, activeFlyout, onClose]);

  if (!menu.open) return null;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  const isMobile = vw < 640;

  const menuW = Math.min(296, vw - 20);
  const menuH = Math.min(610, vh - 20);
  const menuLeft = Math.max(10, Math.min(menu.x, vw - menuW - 10));
  const menuTop = Math.max(10, Math.min(menu.y, Math.max(10, vh - menuH - 10)));

  const flyoutW = 306;
  const canOpenRight = menuLeft + menuW + 8 + flyoutW <= vw - 10;
  const flyoutLeft = canOpenRight
    ? menuLeft + menuW + 8
    : Math.max(10, menuLeft - flyoutW - 8);
  const flyoutTop = Math.max(10, Math.min(menuTop, Math.max(10, vh - 520)));

  const activeModeIdx = Math.max(
    0,
    INSPECTION_MODES.findIndex((m) => m.id === snap.mode)
  );
  const activeModeLabel = INSPECTION_MODES[activeModeIdx]?.label ?? snap.mode;

  const activeMagIdx = Math.max(
    0,
    MAG_PRESETS.findIndex((m) => m.id === snap.magneticPreset)
  );
  const activeMagLabel = MAG_PRESETS[activeMagIdx]?.label ?? snap.magneticPreset;

  // Map projection options list for arrow cycler: Modern Disk -> Kobayashi 1907 -> 8 Antique Maps
  const mapCycleItems: Array<{ id: string; label: string; activate: () => void }> = [
    {
      id: 'modern',
      label: 'Modern Flat Disk',
      activate: () => {
        onSetLayer('historyMap', false);
        onSetLayer('kobayashiOuter', false);
      },
    },
    {
      id: 'kobayashi1907',
      label: 'Kobayashi 1907 (32 Lands)',
      activate: () => {
        onSetLayer('historyMap', false);
        onSetLayer('kobayashiOuter', true);
        onFocusKobayashiOverview?.();
      },
    },
    ...HISTORICAL_MAPS.map((hm) => ({
      id: hm.id,
      label: hm.shortLabel,
      activate: () => {
        onSetLayer('historyMap', true);
        onSetHistoryMap(hm.id);
      },
    })),
  ];

  const activeMapCycleIdx = snap.layers.historyMap
    ? Math.max(
        2,
        mapCycleItems.findIndex((m) => m.id === snap.historyMapId)
      )
    : snap.layers.kobayashiOuter
      ? 1
      : 0;
  const activeMapLabel = mapCycleItems[activeMapCycleIdx]?.label ?? 'Kobayashi 1907';

  const activeViewIdx = (() => {
    if (snap.globeMode) return -1;
    if (!snap.eyeView) return 2;
    const found = EYE_ALT_PRESETS.findIndex((p) => {
      const tol = p.agl >= 1000000 ? 200000 : p.agl >= 10000 ? 2000 : 120;
      return p.id === 'diver'
        ? snap.mode === 'bathymetry' && snap.obsGroundAlt < -100 && Math.abs(snap.agl - 25) < 40
        : p.id === 'ground'
          ? snap.agl < 10 && snap.mode !== 'bathymetry'
          : Math.abs(snap.agl - p.agl) < tol;
    });
    return found >= 0 ? found : 2;
  })();
  const activeViewLabel = snap.globeMode
    ? 'Globus 3D'
    : snap.eyeView
      ? (EYE_ALT_PRESETS[activeViewIdx]?.label ?? formatAglReadout(snap.agl))
      : 'Orbit Map';

  const isPaused = snap.speedValue === '0';
  const isPlayingForward = !isPaused && snap.timeDir > 0;
  const isPlayingReverse = !isPaused && snap.timeDir < 0;

  const toggleFlyout = (key: FlyoutKey) => {
    setActiveFlyout((prev) => (prev === key ? null : key));
  };

  const stepInspectMode = (dir: -1 | 1) => {
    const nextIdx = (activeModeIdx + dir + INSPECTION_MODES.length) % INSPECTION_MODES.length;
    onToggleMode(INSPECTION_MODES[nextIdx].id);
  };

  const stepMapChoice = (dir: -1 | 1) => {
    const nextIdx = (activeMapCycleIdx + dir + mapCycleItems.length) % mapCycleItems.length;
    mapCycleItems[nextIdx].activate();
  };

  const stepMagPreset = (dir: -1 | 1) => {
    const nextIdx = (activeMagIdx + dir + MAG_PRESETS.length) % MAG_PRESETS.length;
    if (!snap.magnetismEnabled) onSetMagnetismEnabled(true);
    onSetMagneticPreset(MAG_PRESETS[nextIdx].id);
  };

  const stepViewPreset = (dir: -1 | 1) => {
    const cur = activeViewIdx < 0 ? 1 : activeViewIdx;
    const nextIdx = (cur + dir + EYE_ALT_PRESETS.length) % EYE_ALT_PRESETS.length;
    onToggleEyeAltitudePreset(EYE_ALT_PRESETS[nextIdx].id);
  };

  const stepSkyView = (dir: -1 | 1) => {
    const nextIdx = (skyCycleIdx + dir + SKY_CYCLER_VIEWS.length) % SKY_CYCLER_VIEWS.length;
    setSkyCycleIdx(nextIdx);
    const view = SKY_CYCLER_VIEWS[nextIdx];
    if (view.id === 'live') {
      onSetLayer('sunMoon', true);
      onSetLayer('sunTrack', true);
      onSetLayer('moonTrack', false);
    } else if (view.id === 'sunAna') {
      onAnalemmaPreset({ target: 'sun', viewPreset: 'oblique', clearDistractions: true });
    } else if (view.id === 'moonAna') {
      onAnalemmaPreset({ target: 'moon', viewPreset: 'oblique', clearDistractions: true });
    } else if (view.id === 'tfe') {
      onOpenTfeUnion?.();
    } else if (view.id === 'lunar') {
      onOpenSkySubTab('lunar');
    } else if (view.id === 'northStars') {
      onViewConstellationHemisphere('north');
    } else if (view.id === 'southStars') {
      onViewConstellationHemisphere('south');
    }
  };

  const handleCopyCoords = () => {
    if (!menu.hitValid) return;
    const text = `${menu.lat.toFixed(4)}, ${menu.lon.toFixed(4)}`;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedCoords(true);
    window.setTimeout(() => setCopiedCoords(false), 1400);
  };

  const buildClickedStop = (): CityPairEndpoint => ({
    id: `custom:${Date.now()}:${snap.cityPair.stops.length + 1}`,
    name: `${menu.lat.toFixed(1)}°, ${menu.lon.toFixed(1)}°`,
    lat: menu.lat,
    lon: menu.lon,
    meta: 'Map Pin',
  });

  const clickedPoleKm = menu.hitValid
    ? Math.round(((90 - menu.lat) / 180) * Math.PI * EARTH_RADIUS_KM)
    : 0;
  const clickedFromNpcKm = menu.hitValid
    ? Math.round(haversineKm(snap.obsLat, snap.obsLon, menu.lat, menu.lon))
    : 0;
  const clickedSolar = menu.hitValid ? formatSolarClock(snap.simTimeMs, menu.lon) : '';
  const clickedLatStr = `${Math.abs(menu.lat).toFixed(2)}°${menu.lat >= 0 ? 'N' : 'S'}`;
  const clickedLonStr = `${Math.abs(menu.lon).toFixed(2)}°${menu.lon >= 0 ? 'E' : 'W'}`;

  const curAntIdx = Math.max(
    0,
    ANTARCTICA_STATIONS.findIndex((s) => s.id === snap.selectedAntarcticaStationId)
  );
  const curAntStation = ANTARCTICA_STATIONS[curAntIdx] ?? ANTARCTICA_STATIONS[0];
  const curKobaIdx = Math.max(
    0,
    KOBAYASHI_OUTER_LANDS.findIndex((l) => l.id === snap.selectedKobayashiLandId)
  );
  const curKobaLand = KOBAYASHI_OUTER_LANDS[curKobaIdx] ?? KOBAYASHI_OUTER_LANDS[0];

  const renderCheckboxGrid = (list: Array<[keyof LayerToggles, string]>, cols: 1 | 2 = 1) => (
    <div className={`grid ${cols === 2 ? 'grid-cols-2' : 'grid-cols-1'} gap-1`}>
      {list.map(([k, lbl]) => (
        <label
          key={k}
          className="flex items-center gap-2 px-2 py-1 rounded bg-slate-900/65 hover:bg-slate-800/90 border border-slate-700/45 cursor-pointer select-none min-w-0"
        >
          <input
            type="checkbox"
            checked={snap.layers[k]}
            onChange={(e) => onSetLayer(k, e.target.checked)}
            className="accent-sky-400 rounded cursor-pointer shrink-0"
          />
          <span
            className={`text-[10.5px] truncate ${
              snap.layers[k] ? 'text-slate-100 font-medium' : 'text-slate-300'
            }`}
          >
            {lbl}
          </span>
        </label>
      ))}
    </div>
  );

  const renderFlyoutBody = (key: FlyoutKey) => {
    if (key === 'info') {
      return (
        <div className="space-y-2">
          {/* Clicked Spot Details */}
          <div className="rounded-lg bg-slate-900/80 border border-sky-400/35 p-2 space-y-1">
            <div className="text-[10px] uppercase tracking-wider font-semibold text-sky-300">
              {menu.hitValid ? 'Clicked Map Point' : 'Space / Rim Pointer'}
            </div>
            {menu.hitValid ? (
              <div className="grid grid-cols-2 gap-1 text-[10px] font-mono-tabular">
                <span className="text-slate-200">{clickedLatStr}, {clickedLonStr}</span>
                <span className={menu.alt >= 0 ? 'text-emerald-300 text-right' : 'text-cyan-300 text-right'}>
                  {menu.alt >= 0 ? `+${Math.round(menu.alt)} m` : `${Math.round(menu.alt)} m sea`}
                </span>
                <span className="text-slate-400">N.Pole: {clickedPoleKm.toLocaleString('en-US')} km</span>
                <span className="text-amber-300 text-right">Solar {clickedSolar}</span>
                <span className="text-slate-400 col-span-2">
                  From Lighthouse: {clickedFromNpcKm.toLocaleString('en-US')} km
                </span>
              </div>
            ) : (
              <div className="text-[10px] text-slate-400">
                Right-click any landmass or ocean to inspect elevation, local solar time, and distance from the North Pole.
              </div>
            )}
          </div>

          {/* Lighthouse NPC & Sky Telemetry */}
          <div className="rounded-lg bg-slate-900/80 border border-amber-400/35 p-2 space-y-1">
            <div className="flex items-center justify-between text-[10px] font-semibold text-amber-200">
              <span>Lighthouse NPC · {snap.obsLocationLabel}</span>
              <span className="font-mono-tabular text-amber-300">{formatAglReadout(snap.agl)} AGL</span>
            </div>
            <div className="grid grid-cols-2 gap-1 text-[10px] font-mono-tabular text-slate-300">
              <span>☉ Alt {snap.obsSunAlt.toFixed(1)}° · Az {Math.round(snap.obsSunAz)}°</span>
              <span className="text-right">☾ {Math.round(snap.moonIllumPct)}% · Alt {snap.obsMoonAlt.toFixed(1)}°</span>
              <span className="text-emerald-300 col-span-2 truncate">Vit-D: {snap.vitDWindowLabel}</span>
              <span className="text-slate-400 col-span-2 truncate">Wx: {snap.obsWeather.wmoLabel}</span>
            </div>
          </div>

          {/* Active Optics, Polar Vortex & Kobayashi Reference */}
          <div className="rounded-lg bg-slate-900/80 border border-cyan-400/35 p-2 space-y-1">
            <div className="text-[10px] uppercase tracking-wider font-semibold text-cyan-300">
              Dome Optics &amp; World Reference
            </div>
            <div className="grid grid-cols-2 gap-1 text-[10px] font-mono-tabular text-slate-300">
              <span>H: {snap.domeHeight} u</span>
              <span className="text-right">Convexity n: {snap.domeConvexity.toFixed(2)}</span>
              <span>Water IOR: {snap.firmamentWaterIor.toFixed(3)}</span>
              <span className="text-right">TIR: {snap.domeTirBounceCount} · Crit {snap.domeCriticalAngleDeg.toFixed(1)}°</span>
              <span className="text-cyan-200 col-span-2">
                Caustic Radius: {snap.domeCausticRadiusKm.toLocaleString('en-US')} km
              </span>
            </div>
            <div className="pt-1 border-t border-slate-800 text-[9.5px] text-teal-200/90 leading-snug">
              <strong className="text-teal-100">{KOBAYASHI_MAP_REFERENCE.shortTitle}</strong> —{' '}
              {KOBAYASHI_MAP_REFERENCE.newspapers}.
            </div>
          </div>

          {/* Controls & Shortcuts */}
          <div className="rounded-lg bg-slate-900/75 border border-slate-700/55 p-2 space-y-1 text-[10px] text-slate-300">
            <div className="font-semibold text-slate-200">Quick Controls</div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9.5px] text-slate-400">
              <span>WASD / Arrows</span>
              <span className="text-slate-200 text-right">Move NPC / Pan</span>
              <span>Space / C</span>
              <span className="text-slate-200 text-right">Climb / Descend</span>
              <span>Right-Drag</span>
              <span className="text-slate-200 text-right">Pan Map Plane</span>
              <span>⌘K / H</span>
              <span className="text-slate-200 text-right">Jump / Settings</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onOpenImpressum();
              onClose();
            }}
            className="w-full py-1.5 px-2 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-[10.5px] font-semibold text-sky-100 cursor-pointer"
          >
            Open Full Impressum &amp; Data Credentials
          </button>
        </div>
      );
    }

    if (key === 'maps') {
      return (
        <div className="space-y-2">
          {/* Map & Projection Grid */}
          <div className="rounded bg-slate-900/75 border border-slate-700/55 p-1.5 space-y-1.5">
            <div className="flex items-center justify-between gap-1.5">
              <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-amber-200">
                <ScrollText className="w-3 h-3" />
                World &amp; Antique Maps
              </span>
              <div className="flex items-center gap-1">
                {onOpenDiversionHistory && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenDiversionHistory();
                      onClose();
                    }}
                    className="px-1.5 py-0.5 rounded text-[9.5px] border bg-rose-500/20 border-rose-400/50 text-rose-200 hover:border-rose-300 cursor-pointer"
                  >
                    Diversions
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onSelectBottomTab('antiqueMaps');
                    onClose();
                  }}
                  className="px-1.5 py-0.5 rounded text-[9.5px] border bg-slate-800 border-amber-400/40 text-amber-200 hover:border-amber-300 cursor-pointer"
                >
                  Full Atlas
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => {
                  onSetLayer('historyMap', false);
                  onSetLayer('kobayashiOuter', true);
                  onFocusKobayashiOverview?.();
                }}
                className={`px-1.5 py-1 rounded text-[9.5px] border truncate text-left cursor-pointer ${
                  !snap.layers.historyMap && snap.layers.kobayashiOuter
                    ? 'bg-teal-500/30 text-teal-100 border-teal-400 font-semibold'
                    : 'bg-slate-800/80 text-slate-300 border-slate-700/50 hover:border-teal-400/60'
                }`}
              >
                Kobayashi 1907 (32)
              </button>
              <button
                type="button"
                onClick={() => {
                  onSetLayer('historyMap', false);
                  onSetLayer('kobayashiOuter', false);
                }}
                className={`px-1.5 py-1 rounded text-[9.5px] border truncate text-left cursor-pointer ${
                  !snap.layers.historyMap && !snap.layers.kobayashiOuter
                    ? 'bg-sky-500/30 text-sky-100 border-sky-400 font-semibold'
                    : 'bg-slate-800/80 text-slate-300 border-slate-700/50 hover:border-sky-400/60'
                }`}
              >
                Modern Flat Disk
              </button>
              {HISTORICAL_MAPS.map((hm) => (
                <button
                  key={hm.id}
                  type="button"
                  onClick={() => {
                    if (!snap.layers.historyMap) onSetLayer('historyMap', true);
                    onSetHistoryMap(hm.id);
                  }}
                  className={`px-1.5 py-1 rounded text-[9.5px] border truncate text-left cursor-pointer ${
                    snap.historyMapId === hm.id && snap.layers.historyMap
                      ? 'bg-amber-600/80 text-white border-amber-400 font-semibold'
                      : 'bg-slate-800/80 text-slate-300 border-slate-700/50 hover:border-amber-400/60'
                  }`}
                >
                  {hm.shortLabel}
                </button>
              ))}
            </div>

            {snap.layers.historyMap && (
              <div>
                <div className="flex justify-between text-[9.5px] text-slate-400">
                  <span>Antique Overlay Opacity</span>
                  <span className="font-mono-tabular text-amber-300">
                    {Math.round(snap.historyMapOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Antique map opacity"
                  min={0.15}
                  max={1}
                  step={0.05}
                  value={snap.historyMapOpacity}
                  onChange={(e) => onSetHistoryMapOpacity(Number(e.target.value))}
                  className="w-full h-1.5 accent-amber-400 cursor-pointer"
                />
              </div>
            )}
          </div>

          {/* Kobayashi 32 Outer Lands Explorer */}
          <div className="rounded bg-slate-900/75 border border-teal-500/35 p-1.5 space-y-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] font-semibold text-teal-200">
                Kobayashi Outer Lands (32)
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onSetLayer('kobayashiOuter', !snap.layers.kobayashiOuter)}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-semibold border cursor-pointer ${
                    snap.layers.kobayashiOuter
                      ? 'bg-teal-500 text-slate-950 border-teal-300'
                      : 'bg-slate-800 text-slate-300 border-slate-700'
                  }`}
                >
                  {snap.layers.kobayashiOuter ? 'On' : 'Off'}
                </button>
                {onFocusKobayashiOverview && (
                  <button
                    type="button"
                    onClick={() => {
                      onFocusKobayashiOverview();
                      onClose();
                    }}
                    className="px-1.5 py-0.5 rounded text-[9px] border bg-slate-800 border-teal-400/45 text-teal-200 cursor-pointer"
                  >
                    Overview
                  </button>
                )}
              </div>
            </div>
            {onSelectKobayashiLand && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Previous Kobayashi land"
                  onClick={() => {
                    const prev =
                      KOBAYASHI_OUTER_LANDS[
                        (curKobaIdx - 1 + KOBAYASHI_OUTER_LANDS.length) %
                          KOBAYASHI_OUTER_LANDS.length
                      ];
                    onSelectKobayashiLand(prev.id, { frameCamera: true });
                  }}
                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-teal-200 cursor-pointer"
                >
                  <ChevronLeft className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onSelectKobayashiLand(curKobaLand.id, { frameCamera: true })
                  }
                  className="flex-1 px-2 py-1 rounded bg-slate-950/75 border border-slate-700/60 text-left text-[10px] text-teal-100 truncate cursor-pointer hover:border-teal-400"
                >
                  #{String(curKobaLand.id).padStart(2, '0')} · {curKobaLand.name} ({curKobaLand.belt})
                </button>
                <button
                  type="button"
                  aria-label="Next Kobayashi land"
                  onClick={() => {
                    const next =
                      KOBAYASHI_OUTER_LANDS[(curKobaIdx + 1) % KOBAYASHI_OUTER_LANDS.length];
                    onSelectKobayashiLand(next.id, { frameCamera: true });
                  }}
                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-teal-200 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>

          {/* Antarctica 34 Stations Explorer */}
          <div className="rounded bg-slate-900/75 border border-sky-500/35 p-1.5 space-y-1">
            <div className="flex items-center justify-between gap-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-200">
                <Snowflake className="w-3 h-3" />
                Antarctica Stations (34)
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onSetLayer('antarcticaPins', !snap.layers.antarcticaPins)}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-semibold border cursor-pointer ${
                    snap.layers.antarcticaPins
                      ? 'bg-sky-500 text-slate-950 border-sky-300'
                      : 'bg-slate-800 text-slate-300 border-slate-700'
                  }`}
                >
                  {snap.layers.antarcticaPins ? 'Pins On' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onFocusAntarcticaOverview();
                    onSelectBottomTab('antarctica');
                    onClose();
                  }}
                  className="px-1.5 py-0.5 rounded text-[9px] border bg-slate-800 border-sky-400/45 text-sky-200 cursor-pointer"
                >
                  All 34 Tab
                </button>
              </div>
            </div>
            {onSelectAntarcticaStation && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Previous Antarctica station"
                  onClick={() => {
                    const prev =
                      ANTARCTICA_STATIONS[
                        (curAntIdx - 1 + ANTARCTICA_STATIONS.length) %
                          ANTARCTICA_STATIONS.length
                      ];
                    onSelectAntarcticaStation(prev.id, { frameCamera: true });
                  }}
                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-sky-200 cursor-pointer"
                >
                  <ChevronLeft className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onSelectAntarcticaStation(curAntStation.id, { frameCamera: true })
                  }
                  className="flex-1 px-2 py-1 rounded bg-slate-950/75 border border-slate-700/60 text-left text-[10px] text-sky-100 truncate cursor-pointer hover:border-sky-400"
                >
                  {curAntStation.flag} {curAntStation.shortName} · {curAntStation.country}
                </button>
                <button
                  type="button"
                  aria-label="Next Antarctica station"
                  onClick={() => {
                    const next =
                      ANTARCTICA_STATIONS[(curAntIdx + 1) % ANTARCTICA_STATIONS.length];
                    onSelectAntarcticaStation(next.id, { frameCamera: true });
                  }}
                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-sky-200 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>

          {/* World Pyramids Quick Focus */}
          {onFocusPyramid && (
            <div className="rounded bg-slate-900/75 border border-amber-500/30 p-1.5 space-y-1">
              <div className="flex items-center justify-between text-[10px] font-semibold text-amber-200">
                <span className="inline-flex items-center gap-1">
                  <Landmark className="w-3 h-3" />
                  World Pyramids ({WORLD_PYRAMIDS.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onSelectBottomTab('antiqueMaps');
                    onClose();
                  }}
                  className="text-[9.5px] text-sky-300 hover:underline cursor-pointer"
                >
                  All Sites →
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {WORLD_PYRAMIDS.slice(0, 6).map((pyr) => (
                  <button
                    key={pyr.id}
                    type="button"
                    onClick={() => {
                      onFocusPyramid(pyr.lat, pyr.lon, pyr.name, pyr.category === 'underwater');
                      onClose();
                    }}
                    className="px-1.5 py-1 rounded text-[9.5px] text-left truncate bg-slate-800/80 hover:border-amber-400 border border-slate-700/60 text-slate-200 cursor-pointer"
                  >
                    {pyr.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    }

    if (key === 'inspect') {
      return (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-1">
            {INSPECTION_MODES.map((m) => {
              const active = snap.mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleMode(m.id)}
                  className={`px-2 py-1.5 rounded text-[10.5px] text-left border cursor-pointer transition-colors ${
                    active
                      ? 'bg-emerald-500 text-slate-950 border-emerald-300 font-semibold'
                      : 'bg-slate-900/75 text-slate-200 border-slate-700/60 hover:border-emerald-400/60'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          {/* Wireframe Mesh Box + Color Swatches */}
          <div className="rounded-lg bg-slate-900/75 border border-slate-700/60 p-2 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                aria-pressed={snap.layers.wireframe}
                onClick={() => onSetLayer('wireframe', !snap.layers.wireframe)}
                className={`inline-flex items-center gap-1.5 px-2 py-1 rounded border text-[10.5px] font-medium cursor-pointer ${
                  snap.layers.wireframe
                    ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                    : 'bg-slate-800 border-slate-700 text-slate-300'
                }`}
              >
                <Grid3x3 className="w-3 h-3" />
                Wireframe {snap.layers.wireframe ? 'On' : 'Off'}
              </button>

              <button
                type="button"
                aria-expanded={wirePaletteOpen}
                onClick={() => setWirePaletteOpen((p) => !p)}
                className="inline-flex items-center gap-1 px-1.5 py-1 rounded bg-slate-800 border border-slate-600/60 hover:border-sky-400 cursor-pointer"
              >
                <span
                  className="w-3.5 h-3.5 rounded-sm border border-slate-400/70 inline-block"
                  style={{ backgroundColor: snap.wireframeColor }}
                />
                <ChevronRight
                  className={`w-3 h-3 text-slate-300 transition-transform ${
                    wirePaletteOpen ? 'rotate-90' : ''
                  }`}
                />
              </button>
            </div>

            {wirePaletteOpen && (
              <div className="grid grid-cols-5 gap-1 p-1.5 rounded bg-slate-950/90 border border-slate-700/60">
                {WIREFRAME_COLOR_SWATCHES.map((sw) => {
                  const selected = snap.wireframeColor.toLowerCase() === sw.hex.toLowerCase();
                  return (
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
                        selected ? 'border-sky-300 ring-1 ring-sky-300' : 'border-slate-700'
                      }`}
                    />
                  );
                })}
                <input
                  type="color"
                  aria-label="Custom wireframe mesh color"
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

          <div className="p-2 rounded-lg bg-slate-900/70 border border-slate-700/55 space-y-2">
            <div>
              <div className="flex justify-between text-[10.5px] text-slate-300">
                <span>Vertical Exaggeration</span>
                <span className="font-mono-tabular text-amber-300 font-semibold">
                  {snap.exaggeration}×
                </span>
              </div>
              <input
                type="range"
                aria-label="Context menu vertical exaggeration slider"
                min={10}
                max={500}
                value={snap.exaggeration}
                onChange={(e) => onSetExaggeration(Number(e.target.value))}
                className="w-full h-1.5 accent-amber-400 cursor-pointer"
              />
            </div>

            {snap.mode === 'infrared' && (
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] text-slate-400">IR Band</span>
                <div className="flex gap-1">
                  {[250, 500, 1000, 2000].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onSetBandStep(st)}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono-tabular border cursor-pointer ${
                        snap.bandStep === st
                          ? 'bg-amber-500 text-slate-950 border-amber-300 font-semibold'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      {st}m
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] text-slate-400">Mesh Detail</span>
              <div className="flex gap-1">
                <button
                  type="button"
                  aria-pressed={snap.autoMeshLod}
                  title="Auto-increase mesh triangles when zooming in"
                  onClick={() => onSetAutoMeshLod(!snap.autoMeshLod)}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                    snap.autoMeshLod
                      ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                      : 'bg-slate-800 text-slate-300 border-slate-700'
                  }`}
                >
                  Auto
                </button>
                {[512, 1024, 1536, 2048].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onSetMeshDetail(d)}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono-tabular border cursor-pointer ${
                      snap.meshDetail === d
                        ? snap.autoMeshLod
                          ? 'bg-sky-500/45 text-sky-100 border-sky-400 font-semibold'
                          : 'bg-sky-500 text-white border-sky-300 font-semibold'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (key === 'viewpoint') {
      return (
        <div className="space-y-2">
          {/* Travel / Altitude Presets */}
          <div className="space-y-1">
            <div className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
              Walk · Plane · ISS Travel Views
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
                    className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-0.5 rounded text-[9.5px] font-medium border cursor-pointer ${
                      active
                        ? p.id === 'diver'
                          ? 'bg-cyan-400 text-slate-950 border-cyan-200 font-semibold'
                          : 'bg-amber-500 text-slate-950 border-amber-300 font-semibold'
                        : 'bg-slate-900/75 text-slate-200 border-slate-700/60 hover:border-amber-400/60'
                    }`}
                  >
                    {p.id === 'diver' && <Waves className="w-3 h-3 shrink-0" />}
                    {p.id === 'ground' && <Footprints className="w-3 h-3 shrink-0" />}
                    {p.id === 'lighthouse' && <LighthouseIcon className="w-3 h-3 shrink-0" />}
                    {p.id === 'airliner' && <Plane className="w-3 h-3 shrink-0" />}
                    {p.id === 'stratos35km' && <ArrowUp className="w-3 h-3 shrink-0" />}
                    {p.id === 'iss' && <Orbit className="w-3 h-3 shrink-0" />}
                    {p.id === 'moon' && <Moon className="w-3 h-3 shrink-0" />}
                    {p.id === 'sun' && <Sun className="w-3 h-3 shrink-0" />}
                    <span className="truncate w-full text-center">{p.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 28m HD Local Terrain & GPS */}
          {(onEnterLocalGround || onUseMyGps) && (
            <div className="pt-1.5 border-t border-slate-700/55 grid grid-cols-2 gap-1">
              {onEnterLocalGround && menu.hitValid && (
                <button
                  type="button"
                  onClick={() => {
                    onEnterLocalGround(menu.lat, menu.lon, `HD ${clickedLatStr} ${clickedLonStr}`);
                    onClose();
                  }}
                  className="inline-flex items-center justify-center gap-1 py-1.5 px-1.5 rounded text-[10px] font-semibold bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-100 cursor-pointer truncate"
                >
                  <Mountain className="w-3 h-3 shrink-0" />
                  28m HD Here
                </button>
              )}
              {onUseMyGps && (
                <button
                  type="button"
                  onClick={() => {
                    onUseMyGps();
                    onClose();
                  }}
                  className={`inline-flex items-center justify-center gap-1 py-1.5 px-1.5 rounded text-[10px] font-semibold bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-sky-100 cursor-pointer truncate ${
                    !(onEnterLocalGround && menu.hitValid) ? 'col-span-2' : ''
                  }`}
                >
                  <LocateFixed className="w-3 h-3 shrink-0" />
                  My GPS (28m HD)
                </button>
              )}
            </div>
          )}

          {/* Globe, Disk Camera & Attitude Tilt/Roll */}
          <div className="space-y-1.5 pt-1.5 border-t border-slate-700/55">
            <div className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
              Globe, Tilt &amp; Disk Orientation
            </div>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                aria-pressed={snap.globeMode}
                onClick={onToggleGlobe}
                className={`inline-flex items-center justify-center gap-1 py-1.5 rounded text-[10px] font-semibold border cursor-pointer ${
                  snap.globeMode
                    ? 'bg-sky-500 text-slate-950 border-sky-300'
                    : 'bg-slate-900/80 text-slate-200 border-slate-700/60 hover:border-sky-400'
                }`}
              >
                <Globe2 className="w-3 h-3" />
                {snap.globeMode ? 'Plane' : 'Globus'}
              </button>
              <button
                type="button"
                disabled={snap.globeMode}
                onClick={onToggleFlip}
                className={`col-span-2 inline-flex items-center justify-center gap-1 py-1.5 rounded text-[10px] border ${
                  snap.globeMode
                    ? 'bg-slate-900/40 text-slate-600 border-slate-800 cursor-not-allowed'
                    : snap.flipped
                      ? 'bg-purple-600/85 text-white border-purple-400 font-semibold cursor-pointer'
                      : 'bg-slate-900/80 text-slate-200 border-slate-700/60 hover:border-purple-400 cursor-pointer'
                }`}
              >
                <RefreshCw className="w-3 h-3" />
                {snap.flipped ? 'Underside Flip On' : 'Flip Disk Underside'}
              </button>
            </div>

            <div className="grid grid-cols-6 gap-1">
              {(['top', 'tilt', 'edge'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => onCameraPresetView(v)}
                  className="py-1 rounded text-[10px] bg-slate-900/80 text-slate-200 border border-slate-700/60 hover:border-amber-400 capitalize cursor-pointer"
                >
                  {v}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onZoomStep(0.72)}
                className="py-1 rounded text-[10px] bg-slate-900/80 text-slate-200 border border-slate-700/60 hover:border-sky-400 cursor-pointer"
              >
                Z+
              </button>
              <button
                type="button"
                onClick={() => onZoomStep(1.38)}
                className="py-1 rounded text-[10px] bg-slate-900/80 text-slate-200 border border-slate-700/60 hover:border-sky-400 cursor-pointer"
              >
                Z−
              </button>
              <button
                type="button"
                onClick={() => onRotateStep(90)}
                className="py-1 rounded text-[10px] bg-slate-900/80 text-slate-200 border border-slate-700/60 hover:border-sky-400 cursor-pointer"
              >
                +90°
              </button>
            </div>

            {onSetCameraTilt && onSetCameraRoll && onSetCameraHeading && (
              <div className="space-y-1 px-2 py-1.5 rounded bg-slate-900/70 border border-slate-700/55">
                <div className="flex items-center justify-between text-[10px] text-slate-300">
                  <span>Camera Tilt ({Math.round(snap.gyroPitchDeg)}°)</span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => onSetCameraHeading(0)}
                      className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 text-[9px] cursor-pointer"
                    >
                      North 0°
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetCameraRoll(0)}
                      className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 text-[9px] cursor-pointer"
                    >
                      Level Roll
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  aria-label="Context menu camera tilt"
                  min={-89}
                  max={88}
                  step={1}
                  value={Math.round(snap.gyroPitchDeg)}
                  onChange={(e) => onSetCameraTilt(Number(e.target.value))}
                  className="w-full h-1.5 accent-amber-400 cursor-pointer"
                />
              </div>
            )}

            {!snap.globeMode && (
              <div className="grid grid-cols-2 gap-1">
                {(['x', 'z'] as const).map((ax) => (
                  <button
                    key={ax}
                    type="button"
                    onClick={() => onSetFlipAxis(ax)}
                    className={`py-1 rounded text-[10px] uppercase border cursor-pointer ${
                      snap.flipAxis === ax
                        ? 'bg-purple-600/80 text-white border-purple-400 font-semibold'
                        : 'bg-slate-900/75 text-slate-300 border-slate-700/60'
                    }`}
                  >
                    Flip Axis {ax}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Flat Sea & Ocean Surface Tabs */}
          <div className="pt-1.5 border-t border-slate-700/55 space-y-1">
            <div className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-semibold text-cyan-300">
              <Waves className="w-3 h-3" />
              Flat Sea &amp; Ocean Relief
            </div>
            <div className="grid grid-cols-2 gap-1">
              {(
                [
                  {
                    id: 'flat-water',
                    label: 'Flat Sea · Water',
                    active:
                      snap.mode !== 'bathymetry' && snap.layers.flatOceans && snap.layers.water,
                    onSelect: () => {
                      if (snap.mode === 'bathymetry') onToggleMode('terrain');
                      onSetLayer('flatOceans', true);
                      onSetLayer('water', true);
                    },
                  },
                  {
                    id: 'flat-clear',
                    label: 'Flat Sea · Clear',
                    active:
                      snap.mode !== 'bathymetry' && snap.layers.flatOceans && !snap.layers.water,
                    onSelect: () => {
                      if (snap.mode === 'bathymetry') onToggleMode('terrain');
                      onSetLayer('flatOceans', true);
                      onSetLayer('water', false);
                    },
                  },
                  {
                    id: 'relief-water',
                    label: '3D Ocean · Water',
                    active:
                      snap.mode !== 'bathymetry' && !snap.layers.flatOceans && snap.layers.water,
                    onSelect: () => {
                      if (snap.mode === 'bathymetry') onToggleMode('terrain');
                      onSetLayer('flatOceans', false);
                      onSetLayer('water', true);
                    },
                  },
                  {
                    id: 'drained-seabed',
                    label: 'Drained Seabed',
                    active:
                      snap.mode !== 'bathymetry' && !snap.layers.flatOceans && !snap.layers.water,
                    onSelect: () => {
                      if (snap.mode === 'bathymetry') onToggleMode('terrain');
                      onSetLayer('flatOceans', false);
                      onSetLayer('water', false);
                    },
                  },
                ] as const
              ).map((sea) => (
                <button
                  key={sea.id}
                  type="button"
                  aria-pressed={sea.active}
                  onClick={sea.onSelect}
                  className={`py-1 px-1.5 rounded text-[10px] font-semibold border cursor-pointer truncate ${
                    sea.active
                      ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                      : 'bg-slate-900/75 text-slate-200 border-slate-700/60 hover:border-cyan-400/60'
                  }`}
                >
                  {sea.label}
                </button>
              ))}
            </div>
          </div>

          {/* WASD, Lighthouse Height & Kugel */}
          <div className="pt-1.5 border-t border-slate-700/55 space-y-1.5">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10.5px] text-slate-300">WASD Target</span>
              <div className="inline-flex rounded bg-slate-900/90 border border-slate-700/60 p-0.5 gap-0.5">
                <button
                  type="button"
                  onClick={() => onSetWasdTarget('lighthouse')}
                  className={`px-2 py-0.5 rounded text-[10px] font-medium cursor-pointer ${
                    snap.wasdTarget === 'lighthouse'
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Lighthouse
                </button>
                <button
                  type="button"
                  onClick={() => onSetWasdTarget('map')}
                  className={`px-2 py-0.5 rounded text-[10px] font-medium cursor-pointer ${
                    snap.wasdTarget === 'map'
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Map Pan
                </button>
              </div>
            </div>

            <div className="px-2 py-1.5 rounded bg-slate-900/70 border border-slate-700/55">
              <div className="flex justify-between text-[10.5px] text-slate-300">
                <span>Lighthouse Height (Z)</span>
                <span className="font-mono-tabular text-amber-300">
                  {formatAglReadout(snap.agl)}
                </span>
              </div>
              <input
                type="range"
                aria-label="Context menu Lighthouse height slider"
                min={0}
                max={1000}
                step={1}
                value={aglToSliderValue(snap.agl)}
                onChange={(e) => onSetAgl(sliderValueToAgl(Number(e.target.value)))}
                className="w-full h-1.5 accent-amber-400 cursor-pointer"
              />
            </div>

            <button
              type="button"
              onClick={onToggleKugel}
              className={`w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded text-[10.5px] font-semibold border cursor-pointer ${
                kugelOpen
                  ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                  : 'bg-slate-900/80 text-cyan-200 border-cyan-500/45 hover:border-cyan-400'
              }`}
            >
              <Orbit className="w-3.5 h-3.5" />
              {kugelOpen ? '3D Steuerungskugel + Compass · ON' : 'Open Steuerungskugel + Compass'}
            </button>
          </div>
        </div>
      );
    }

    if (key === 'craft') {
      return (
        <div className="space-y-2">
          {renderCheckboxGrid(LIVE_OVERLAY_LAYERS)}

          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={onToggleCockpitView}
              className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded text-[10px] font-medium border cursor-pointer truncate ${
                snap.flight.cockpitView
                  ? 'bg-sky-500 text-slate-950 border-sky-300 font-semibold'
                  : 'bg-slate-900/75 text-sky-200 border-sky-500/40 hover:border-sky-400'
              }`}
            >
              <Video className="w-3 h-3 shrink-0" />
              Cockpit
            </button>
            <button
              type="button"
              onClick={onToggleBowView}
              className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded text-[10px] font-medium border cursor-pointer truncate ${
                snap.yacht.bowView
                  ? 'bg-teal-500 text-slate-950 border-teal-300 font-semibold'
                  : 'bg-slate-900/75 text-teal-200 border-teal-500/40 hover:border-teal-400'
              }`}
            >
              <Anchor className="w-3 h-3 shrink-0" />
              Bow Ride
            </button>
            <button
              type="button"
              onClick={onToggleIssCupola}
              className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded text-[10px] font-medium border cursor-pointer truncate ${
                snap.iss.cockpitView
                  ? 'bg-cyan-400 text-slate-950 border-cyan-200 font-semibold'
                  : 'bg-slate-900/75 text-cyan-200 border-cyan-500/40 hover:border-cyan-400'
              }`}
            >
              <Orbit className="w-3 h-3 shrink-0" />
              Cupola
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1">
            {(
              [
                ['flights', 'ISS Flights'],
                ['yachts', 'ISS Yachts'],
                ['iss', 'ISS Orbit'],
                ['cables', 'ISS Cables'],
                ['weather', 'ISS Wx'],
                ['disasters', 'ISS Quakes'],
              ] as const
            ).map(([subj, lbl]) => (
              <button
                key={subj}
                type="button"
                title={`Tilted ISS overview for ${lbl}`}
                onClick={() => {
                  onFocusIssOverview(subj);
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-1 py-1 px-1 rounded border border-cyan-400/45 bg-cyan-500/15 hover:bg-cyan-500/30 text-cyan-100 text-[9.5px] font-semibold cursor-pointer truncate"
              >
                <Orbit className="w-2.5 h-2.5 shrink-0" />
                <span className="truncate">{lbl}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => {
                onInspectBottomCables();
                onClose();
              }}
              className={`py-1 px-2 rounded border text-[10px] cursor-pointer ${
                snap.layers.subseaCables && snap.mode === 'bathymetry'
                  ? 'bg-purple-500/30 border-purple-400 text-purple-100 font-semibold'
                  : 'bg-slate-900/75 border-slate-700/60 text-purple-200 hover:border-purple-400'
              }`}
            >
              Bottom Sea Relief
            </button>
            <button
              type="button"
              onClick={() => {
                onToggleRuler();
                onClose();
              }}
              className={`py-1 px-2 rounded border text-[10px] cursor-pointer ${
                snap.ruler.active
                  ? 'bg-teal-500 border-teal-300 text-slate-950 font-semibold'
                  : 'bg-slate-900/75 border-slate-700/60 text-teal-200 hover:border-teal-400'
              }`}
            >
              Measure Distance
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => {
                if (!snap.layers.subseaCables) onSetLayer('subseaCables', true);
                onSetSubseaCableOptions({ seabedMode: !snap.cables.seabedMode });
              }}
              className={`py-1 px-2 rounded border text-[10px] cursor-pointer ${
                snap.cables.seabedMode
                  ? 'bg-sky-500/25 border-sky-400 text-sky-100 font-semibold'
                  : 'bg-slate-900/75 border-slate-700/60 text-slate-300'
              }`}
            >
              Cables Seabed Trace
            </button>
            <button
              type="button"
              onClick={() => {
                if (!snap.layers.subseaCables) onSetLayer('subseaCables', true);
                onSetSubseaCableOptions({ showPulses: !snap.cables.showPulses });
              }}
              className={`py-1 px-2 rounded border text-[10px] cursor-pointer ${
                snap.cables.showPulses
                  ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100 font-semibold'
                  : 'bg-slate-900/75 border-slate-700/60 text-slate-300'
              }`}
            >
              Cable Data Pulses
            </button>
          </div>

          {onSetDisasterFilters && (
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => {
                  if (!snap.layers.disasters) onSetLayer('disasters', true);
                  onSetDisasterFilters({ earthquakes: !snap.disasters.showEarthquakes });
                }}
                className={`py-1 px-1 rounded text-[9.5px] border cursor-pointer ${
                  snap.disasters.showEarthquakes
                    ? 'bg-orange-500/25 border-orange-400 text-orange-100 font-semibold'
                    : 'bg-slate-900/75 border-slate-700 text-slate-400'
                }`}
              >
                Quakes
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!snap.layers.disasters) onSetLayer('disasters', true);
                  onSetDisasterFilters({ volcanoes: !snap.disasters.showVolcanoes });
                }}
                className={`py-1 px-1 rounded text-[9.5px] border cursor-pointer ${
                  snap.disasters.showVolcanoes
                    ? 'bg-rose-500/25 border-rose-400 text-rose-100 font-semibold'
                    : 'bg-slate-900/75 border-slate-700 text-slate-400'
                }`}
              >
                Volcanoes
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!snap.layers.disasters) onSetLayer('disasters', true);
                  onSetDisasterFilters({ ringOfFire: !snap.disasters.showRingOfFire });
                }}
                className={`py-1 px-1 rounded text-[9.5px] border cursor-pointer ${
                  snap.disasters.showRingOfFire
                    ? 'bg-amber-500/25 border-amber-400 text-amber-100 font-semibold'
                    : 'bg-slate-900/75 border-slate-700 text-slate-400'
                }`}
              >
                Ring of Fire
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => {
                onFocusRingOfFire();
                onClose();
              }}
              className="py-1.5 px-2 rounded bg-orange-600/25 border border-orange-400/50 text-orange-100 hover:bg-orange-600/40 text-[10px] font-medium cursor-pointer truncate"
            >
              Focus Ring of Fire
            </button>
            {(onRefreshWeather || onRefreshDisasters) && (
              <button
                type="button"
                onClick={() => {
                  onRefreshWeather?.();
                  onRefreshDisasters?.();
                }}
                className="py-1.5 px-2 rounded bg-sky-600/25 border border-sky-400/50 text-sky-100 hover:bg-sky-600/40 text-[10px] font-medium cursor-pointer truncate"
              >
                Refresh Live Wx / USGS
              </button>
            )}
          </div>
        </div>
      );
    }

    if (key === 'race') {
      const activeMeta =
        RACE_TRACK_METAS.find((m) => m.id === selectedRaceTrack) ?? RACE_TRACK_METAS[0];
      const subId = selectedRaceSubMap[activeMeta.id] || activeMeta.defaultSubRouteId;
      const recKey = makeRecordKey(activeMeta.id, subId, snap.race.difficulty);
      const bestSec = snap.race.recordsByTrack[recKey];

      return (
        <div className="space-y-2">
          <div className="grid grid-cols-1 gap-1">
            {RACE_TRACK_METAS.map((track) => {
              const isSel = selectedRaceTrack === track.id;
              const isLive = snap.race.active && snap.race.trackId === track.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => {
                    setSelectedRaceTrack(track.id);
                    if (track.id === 'continent-circle' && onOpenContinentPicker) {
                      onOpenContinentPicker();
                      onClose();
                    }
                  }}
                  className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded text-left border cursor-pointer ${
                    isSel
                      ? 'bg-amber-500/20 border-amber-400 text-amber-100 font-semibold'
                      : 'bg-slate-900/75 border-slate-700/60 text-slate-200 hover:border-amber-400/60'
                  }`}
                >
                  <span className="text-[10.5px] truncate">{track.title}</span>
                  <span className="text-[9.5px] font-mono-tabular text-amber-300 shrink-0">
                    {isLive ? 'LIVE' : track.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5 pt-1 border-t border-slate-700/55">
            <select
              aria-label="Race sub-route"
              value={subId}
              onChange={(e) =>
                setSelectedRaceSubMap((prev) => ({
                  ...prev,
                  [activeMeta.id]: e.target.value,
                }))
              }
              className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[10.5px] text-slate-100 cursor-pointer"
            >
              {activeMeta.subRoutes.map((sr) => (
                <option key={sr.id} value={sr.id}>
                  {sr.label} ({sr.lengthKm.toLocaleString('en-US')} km)
                </option>
              ))}
            </select>

            <div className="grid grid-cols-2 gap-1">
              <select
                aria-label="Race camera mode"
                value={snap.race.cameraMode}
                onChange={(e) => onSetRaceCameraMode(e.target.value as RaceCameraMode)}
                className="bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-[10px] text-slate-100 cursor-pointer"
              >
                <option value="high10km">10 km Panoramic</option>
                <option value="chase15m">Chase View</option>
                <option value="spotter">Wide Continent</option>
                <option value="moon">Moon Orbit</option>
                <option value="cockpit">Cockpit / Deck</option>
                <option value="overhead">Overhead</option>
              </select>

              <select
                aria-label="Race difficulty"
                value={snap.race.difficulty}
                onChange={(e) => onSetRaceDifficulty(e.target.value as RaceDifficulty)}
                className="bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-[10px] text-slate-100 cursor-pointer"
              >
                <option value="chill">Chill</option>
                <option value="standard">Standard (60s)</option>
                <option value="turbo">Turbo Pro</option>
              </select>
            </div>

            <div className="flex items-center justify-between gap-1.5">
              <button
                type="button"
                onClick={() => onSetRaceSteerAssist(!snap.race.steerAssist)}
                className={`px-2 py-1 rounded text-[10px] border cursor-pointer ${
                  snap.race.steerAssist
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200 font-semibold'
                    : 'bg-slate-900 border-slate-700 text-slate-300'
                }`}
              >
                Steer Assist: {snap.race.steerAssist ? 'ON' : 'OFF'}
              </button>
              {bestSec !== undefined && (
                <span className="font-mono-tabular text-[10px] text-amber-300">
                  Best: {bestSec.toFixed(1)}s
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {snap.race.active && (
                <button
                  type="button"
                  onClick={() => {
                    onStopRace();
                    onClose();
                  }}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-[10.5px] font-semibold text-white cursor-pointer"
                >
                  <Square className="w-3 h-3" />
                  Stop
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onStartRace(activeMeta.id, subId);
                  onClose();
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded bg-amber-500 hover:bg-amber-400 border border-amber-300 text-slate-950 font-bold text-[11px] cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                {snap.race.active ? 'Restart Race' : 'Start 1-Min Race'}
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (key === 'sun') {
      return (
        <div className="space-y-2">
          <div className="grid grid-cols-5 gap-1">
            {(
              [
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
                className={`py-1 rounded text-[10px] font-mono-tabular border cursor-pointer ${
                  !isPaused && Math.abs(snap.timeSpeed) === mag
                    ? 'bg-sky-500 text-white border-sky-400 font-semibold'
                    : 'bg-slate-900/75 text-slate-300 border-slate-700/55 hover:border-sky-400'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => onStartCelestialMotion('sunDay')}
              className="px-2 py-1 rounded text-[10.5px] text-left bg-slate-900/75 border border-slate-700/50 text-amber-200 hover:border-amber-400 cursor-pointer"
            >
              Sun Day (1h/s)
            </button>
            <button
              type="button"
              onClick={() => onStartCelestialMotion('moonCycle')}
              className="px-2 py-1 rounded text-[10.5px] text-left bg-slate-900/75 border border-slate-700/50 text-indigo-200 hover:border-indigo-400 cursor-pointer"
            >
              Moon 29.5d (1d/s)
            </button>
            <button
              type="button"
              onClick={() => onStartCelestialMotion('tropicsYear')}
              className="px-2 py-1 rounded text-[10.5px] text-left bg-slate-900/75 border border-slate-700/50 text-sky-200 hover:border-sky-400 cursor-pointer"
            >
              Tropics (30d/s)
            </button>
            <button
              type="button"
              onClick={() => onStartCelestialMotion('sarosMultiYear')}
              className="px-2 py-1 rounded text-[10.5px] text-left bg-slate-900/75 border border-slate-700/50 text-teal-200 hover:border-teal-400 cursor-pointer"
            >
              Multi-Year (1.1y/s)
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={() => onJumpYears(-1)}
              className="py-1 rounded text-[10.5px] bg-slate-900/75 border border-slate-700/50 text-slate-200 hover:border-slate-400 cursor-pointer"
            >
              −1 Year
            </button>
            <button
              type="button"
              onClick={() => onNow()}
              className="py-1 rounded text-[10.5px] bg-slate-900/75 border border-slate-700/50 text-amber-300 hover:border-amber-400 cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => onJumpYears(1)}
              className="py-1 rounded text-[10.5px] bg-slate-900/75 border border-slate-700/50 text-slate-200 hover:border-slate-400 cursor-pointer"
            >
              +1 Year
            </button>
          </div>

          {/* Constellations & 5 Wandering Stars */}
          <div className="pt-1.5 border-t border-slate-700/50 space-y-1.5">
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => onViewConstellationHemisphere('north')}
                className="px-1.5 py-1 rounded text-[9.5px] font-semibold bg-indigo-950/75 border border-indigo-400/55 text-indigo-100 hover:bg-indigo-900 cursor-pointer truncate"
              >
                ★ North Sky
              </button>
              <button
                type="button"
                onClick={() => onViewConstellationHemisphere('south')}
                className="px-1.5 py-1 rounded text-[9.5px] font-semibold bg-sky-950/75 border border-sky-400/55 text-sky-100 hover:bg-sky-900 cursor-pointer truncate"
              >
                ★ South Sky
              </button>
              {onToggleStripDaylight && (
                <button
                  type="button"
                  onClick={() => onToggleStripDaylight(!snap.stripDaylightForStars)}
                  className={`px-1.5 py-1 rounded text-[9.5px] font-semibold border cursor-pointer truncate ${
                    snap.stripDaylightForStars
                      ? 'bg-indigo-500 text-white border-indigo-300'
                      : 'bg-slate-800 text-slate-300 border-slate-700'
                  }`}
                >
                  Night Stars
                </button>
              )}
            </div>

            {snap.wanderingStars.length > 0 && onFocusWanderingStar && (
              <div className="grid grid-cols-5 gap-1">
                {snap.wanderingStars.map((ws) => (
                  <button
                    key={ws.id}
                    type="button"
                    title={`${ws.name}: Alt ${ws.obsAltDeg.toFixed(1)}°, Az ${Math.round(ws.obsAzDeg)}°`}
                    onClick={() => {
                      if (!snap.layers.wanderingStars) onSetLayer('wanderingStars', true);
                      onFocusWanderingStar(ws.id);
                    }}
                    className="py-0.5 px-1 rounded text-[9px] font-semibold bg-slate-900/80 border border-indigo-400/40 text-indigo-100 hover:border-indigo-300 cursor-pointer truncate"
                  >
                    {ws.symbol} {ws.name.slice(0, 3)}
                  </button>
                ))}
              </div>
            )}

            {/* TFE Union Glacier 24h Sun & Aqueous Firmament Dome Optics */}
            <div className="rounded bg-slate-900/75 border border-cyan-500/35 p-1.5 space-y-1">
              <div className="flex items-center justify-between gap-1">
                {onOpenTfeUnion ? (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenTfeUnion();
                      onClose();
                    }}
                    className={`flex-1 px-2 py-1 rounded text-[10px] font-semibold border cursor-pointer text-left transition-colors ${
                      snap.tfeUnionMode
                        ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                        : 'bg-cyan-950/75 border-cyan-400/55 text-cyan-100 hover:bg-cyan-900'
                    }`}
                  >
                    ☀ Union Glacier Dec 14 TFE
                  </button>
                ) : (
                  <span className="text-[10px] font-semibold text-cyan-200">TFE 24h Sun</span>
                )}
                <button
                  type="button"
                  onClick={() => onSetLayer('secondSunCusp', !snap.layers.secondSunCusp)}
                  className={`px-1.5 py-1 rounded text-[9.5px] font-semibold border cursor-pointer ${
                    snap.layers.secondSunCusp
                      ? 'bg-amber-500 text-slate-950 border-amber-300'
                      : 'bg-slate-800 text-slate-300 border-slate-700'
                  }`}
                >
                  2nd Sun Rays
                </button>
              </div>
              {onActivateVisionDome && (
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onActivateVisionDome('unionGlacier', { datePreset: 'dec14' });
                      onClose();
                    }}
                    className={`py-1 px-1.5 rounded text-[9.5px] font-semibold border cursor-pointer ${
                      snap.tfeUnionMode && snap.tfeStationId === 'unionGlacier'
                        ? 'bg-cyan-500/30 border-cyan-400 text-cyan-100'
                        : 'bg-slate-800/85 border-slate-700 text-cyan-200 hover:border-cyan-400/60'
                    }`}
                  >
                    Union Vision Dome
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onActivateVisionDome('puntaArenas', { phase: 'sunrise' });
                      onClose();
                    }}
                    className={`py-1 px-1.5 rounded text-[9.5px] font-semibold border cursor-pointer ${
                      snap.tfeUnionMode && snap.tfeStationId === 'puntaArenas'
                        ? 'bg-amber-500/30 border-amber-400 text-amber-100'
                        : 'bg-slate-800/85 border-slate-700 text-amber-200 hover:border-amber-400/60'
                    }`}
                  >
                    Punta Arenas Dome
                  </button>
                </div>
              )}
              <div className="grid grid-cols-5 gap-1">
                {(
                  [
                    [6, false, '06h S'],
                    [12, false, '12h E'],
                    [18, false, '18h N'],
                    [0, false, '00h W'],
                    [12, true, 'Dec 21'],
                  ] as const
                ).map(([h, sol, lbl]) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => onJumpTfeCheckpoint(h, sol)}
                    className="py-0.5 rounded text-[9px] font-mono-tabular bg-slate-800/85 hover:border-cyan-400 border border-slate-700 text-cyan-100 cursor-pointer"
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              {onSetDomeParams && (
                <div className="pt-1 border-t border-slate-700/50 space-y-1">
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      onClick={() => onSetDomeParams({ shape: 'waterSphere' })}
                      className={`py-0.5 px-1 rounded text-[9px] font-semibold border cursor-pointer ${
                        snap.firmamentShape === 'waterSphere'
                          ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      Water Sphere
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetDomeParams({ shape: 'upperCap' })}
                      className={`py-0.5 px-1 rounded text-[9px] font-semibold border cursor-pointer ${
                        snap.firmamentShape === 'upperCap'
                          ? 'bg-amber-500 text-slate-950 border-amber-300'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      Upper Cap
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetLayer('wanderingStars', !snap.layers.wanderingStars)}
                      className={`py-0.5 px-1 rounded text-[9px] font-semibold border cursor-pointer ${
                        snap.layers.wanderingStars
                          ? 'bg-indigo-500 text-white border-indigo-300'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      ☿ Planets
                    </button>
                  </div>
                  <div>
                    <div className="flex justify-between text-[9px] text-slate-300">
                      <span>Firmament Height H</span>
                      <span className="font-mono-tabular text-cyan-300">{snap.domeHeight} u</span>
                    </div>
                    <input
                      type="range"
                      aria-label="Context menu Firmament Height"
                      min={MIN_DOME_HEIGHT}
                      max={MAX_DOME_HEIGHT}
                      step={25}
                      value={snap.domeHeight}
                      onChange={(e) => onSetDomeParams({ height: Number(e.target.value) })}
                      className="w-full h-1 accent-cyan-400 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[9px] text-slate-300">
                      <span>Sphere Convexity n</span>
                      <span className="font-mono-tabular text-cyan-300">
                        {snap.domeConvexity.toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="Context menu Sphere Convexity"
                      min={MIN_DOME_CONVEXITY}
                      max={MAX_DOME_CONVEXITY}
                      step={0.05}
                      value={snap.domeConvexity}
                      onChange={(e) => onSetDomeParams({ convexity: Number(e.target.value) })}
                      className="w-full h-1 accent-sky-400 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[9px] text-slate-300">
                      <span>Water IOR n_w ({snap.domeTirBounceCount} TIR)</span>
                      <span className="font-mono-tabular text-cyan-300">
                        {snap.firmamentWaterIor.toFixed(3)}
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="Context menu Water IOR"
                      min={MIN_WATER_IOR}
                      max={MAX_WATER_IOR}
                      step={0.005}
                      value={snap.firmamentWaterIor}
                      onChange={(e) => onSetDomeParams({ waterIor: Number(e.target.value) })}
                      className="w-full h-1 accent-cyan-400 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[9px] text-slate-300">
                      <span>Water Shell Thickness</span>
                      <span className="font-mono-tabular text-cyan-300">
                        {snap.firmamentShellThickness} u
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="Context menu Water Shell Thickness"
                      min={MIN_SHELL_THICKNESS}
                      max={MAX_SHELL_THICKNESS}
                      step={5}
                      value={snap.firmamentShellThickness}
                      onChange={(e) => onSetDomeParams({ shellThickness: Number(e.target.value) })}
                      className="w-full h-1 accent-teal-400 cursor-pointer"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Lunar Phases & Eclipses */}
            <div className="rounded bg-slate-900/75 border border-indigo-400/35 p-1.5 space-y-1">
              <div className="flex items-center justify-between gap-1 text-[9.5px]">
                <span className="font-semibold text-indigo-200 truncate">
                  ☾ {snap.moonPhaseName} · {Math.round(snap.moonIllumPct)}%
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onOpenSkySubTab('lunar');
                    onClose();
                  }}
                  className="text-sky-300 hover:underline font-medium shrink-0 cursor-pointer"
                >
                  Eyepiece →
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    [0, 'New'],
                    [90, '1st Qtr'],
                    [180, 'Full'],
                    [270, 'Last Qtr'],
                  ] as const
                ).map(([deg, lbl]) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => onJumpLunarPhase(deg, 0, false)}
                    className="py-0.5 rounded text-[9.5px] bg-slate-800/85 hover:border-indigo-400 border border-slate-700 text-indigo-100 cursor-pointer"
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onFocusMoonSky({
                      utcIso: '2019-01-21T05:12:00Z',
                      lat: 48.2082,
                      lon: 16.3738,
                      placeLabel: 'Vienna · 2019 Blood Moon',
                      fovDeg: 18,
                      lookAtSky: true,
                      target: 'moon',
                    });
                    onClose();
                  }}
                  className="py-1 px-1.5 rounded text-[9.5px] font-semibold bg-rose-500/15 border border-rose-400/45 text-rose-200 hover:bg-rose-500/25 cursor-pointer truncate"
                >
                  2019 Blood Moon
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onFocusMoonSky({
                      utcIso: '2026-08-12T17:47:00Z',
                      lat: 64.9631,
                      lon: -23.7,
                      placeLabel: 'Iceland · 2026 Solar Eclipse',
                      fovDeg: 22,
                      lookAtSky: true,
                      target: 'sun',
                    });
                    onClose();
                  }}
                  className="py-1 px-1.5 rounded text-[9.5px] font-semibold bg-amber-500/15 border border-amber-400/45 text-amber-200 hover:bg-amber-500/25 cursor-pointer truncate"
                >
                  2026 Solar Eclipse
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() =>
                    onSetEclipseCauseMode(
                      snap.eclipseCauseMode === 'globeUmbra' ? 'polarVortex' : 'globeUmbra'
                    )
                  }
                  className="py-0.5 px-1.5 rounded text-[9.5px] bg-slate-800 border border-slate-700 hover:border-indigo-400 text-slate-200 cursor-pointer truncate"
                >
                  Cause: {snap.eclipseCauseMode === 'polarVortex' ? 'Polar Vortex' : 'Globe Umbra'}
                </button>
                <button
                  type="button"
                  onClick={onTogglePolarBeam}
                  className={`py-0.5 px-1.5 rounded text-[9.5px] border cursor-pointer truncate ${
                    snap.layers.polarEclipseBeam
                      ? 'bg-amber-500/25 border-amber-400 text-amber-100 font-semibold'
                      : 'bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  Sun–Pole–Moon Beam
                </button>
              </div>
            </div>

            {/* Analemma Presets & Spin/Lock */}
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() =>
                  onAnalemmaPreset({ target: 'sun', viewPreset: 'oblique', clearDistractions: true })
                }
                className="py-1 px-2 rounded text-[10px] font-semibold bg-amber-500/20 border border-amber-400/60 text-amber-100 hover:bg-amber-500/30 cursor-pointer"
              >
                ☀ Sun Analemma
              </button>
              <button
                type="button"
                onClick={() =>
                  onAnalemmaPreset({
                    target: 'moon',
                    viewPreset: 'oblique',
                    clearDistractions: true,
                  })
                }
                className="py-1 px-2 rounded text-[10px] font-semibold bg-sky-500/20 border border-sky-400/60 text-sky-100 hover:bg-sky-500/30 cursor-pointer"
              >
                ☾ Moon Analemma
              </button>
              <button
                type="button"
                onClick={() =>
                  onAnalemmaPreset({ viewPreset: 'fromEurope', clearDistractions: true })
                }
                className="py-1 px-2 rounded text-[10px] font-semibold bg-slate-800 border border-slate-600/60 text-amber-100 hover:border-amber-400 cursor-pointer"
              >
                From Europe ↑
              </button>
              <button
                type="button"
                onClick={() =>
                  onAnalemmaPreset({ viewPreset: 'foregroundSpin', clearDistractions: true })
                }
                className="py-1 px-2 rounded text-[10px] font-semibold bg-slate-800 border border-slate-600/60 text-cyan-200 hover:border-cyan-400 cursor-pointer"
              >
                Spin Earth ⟳
              </button>
              {onSetAnalemmaForegroundLock && (
                <button
                  type="button"
                  onClick={() => onSetAnalemmaForegroundLock(!snap.analemmaForegroundLock)}
                  className={`py-1 px-2 rounded text-[9.5px] font-semibold border cursor-pointer ${
                    snap.analemmaForegroundLock
                      ? 'bg-amber-500 text-slate-950 border-amber-300'
                      : 'bg-slate-800 text-slate-300 border-slate-700'
                  }`}
                >
                  Foreground Lock
                </button>
              )}
              {onSetAnalemmaEarthSpinAuto && (
                <button
                  type="button"
                  onClick={() => onSetAnalemmaEarthSpinAuto(!snap.analemmaEarthSpinAuto)}
                  className={`py-1 px-2 rounded text-[9.5px] font-semibold border cursor-pointer ${
                    snap.analemmaEarthSpinAuto
                      ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                      : 'bg-slate-800 text-slate-300 border-slate-700'
                  }`}
                >
                  Auto-Spin Earth
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    if (key === 'magnetism') {
      return (
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-1">
            {MAG_PRESETS.map((mp) => (
              <button
                key={mp.id}
                type="button"
                onClick={() => {
                  if (!snap.magnetismEnabled) onSetMagnetismEnabled(true);
                  onSetMagneticPreset(mp.id);
                }}
                className={`px-1.5 py-1 rounded text-[10px] border truncate cursor-pointer ${
                  snap.magneticPreset === mp.id
                    ? 'bg-sky-600/85 text-white border-sky-400 font-semibold'
                    : 'bg-slate-900/70 text-slate-300 border-slate-700/50 hover:border-sky-400/60'
                }`}
              >
                {mp.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-1">
            <div className="inline-flex rounded bg-slate-900/90 border border-slate-700/60 p-0.5 gap-0.5">
              {(['dc', 'ac'] as const).map((fm) => (
                <button
                  key={fm}
                  type="button"
                  onClick={() => onSetMagneticFlowMode(fm)}
                  className={`flex-1 py-0.5 rounded text-[10px] uppercase cursor-pointer ${
                    snap.magneticFlowMode === fm
                      ? 'bg-indigo-500 text-white font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {fm} Flow
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onReversePolarity}
              className="py-1 px-2 rounded text-[10px] font-medium bg-slate-900/80 border border-slate-700/60 hover:border-rose-400 text-slate-200 cursor-pointer"
            >
              Polarity ({snap.polarityDir > 0 ? 'N→S' : 'S→N'})
            </button>
          </div>

          {renderCheckboxGrid(MAGNETISM_CHECKBOX_LAYERS, 2)}

          <div className="space-y-1.5 px-2 py-1.5 rounded bg-slate-900/70 border border-slate-700/50">
            <div>
              <div className="flex justify-between text-[10px] text-slate-300">
                <span>Dot Size</span>
                <span className="font-mono-tabular text-sky-300">
                  {snap.magDotScale.toFixed(2)}×
                </span>
              </div>
              <input
                type="range"
                aria-label="Context menu magnetic dot size"
                min={0.3}
                max={2.5}
                step={0.05}
                value={snap.magDotScale}
                onChange={(e) => {
                  if (!snap.layers.magDots) onSetLayer('magDots', true);
                  onSetMagDotScale(Number(e.target.value));
                }}
                className="w-full h-1.5 accent-sky-400 cursor-pointer"
              />
            </div>
            <div>
              <div className="flex justify-between text-[10px] text-slate-300">
                <span>Line Thickness</span>
                <span className="font-mono-tabular text-sky-300">
                  {snap.magLineWidth.toFixed(1)}×
                </span>
              </div>
              <input
                type="range"
                aria-label="Context menu magnetic line thickness"
                min={0.4}
                max={3.5}
                step={0.1}
                value={snap.magLineWidth}
                onChange={(e) => {
                  if (!snap.layers.magLines) onSetLayer('magLines', true);
                  onSetMagLineWidth(Number(e.target.value));
                }}
                className="w-full h-1.5 accent-indigo-400 cursor-pointer"
              />
            </div>
            <div>
              <div className="flex justify-between text-[10px] text-slate-300">
                <span>Aurora Intensity</span>
                <span className="font-mono-tabular text-teal-300">
                  {snap.auroraIntensity.toFixed(1)}×
                </span>
              </div>
              <input
                type="range"
                aria-label="Context menu aurora intensity"
                min={0.1}
                max={2.5}
                step={0.1}
                value={snap.auroraIntensity}
                onChange={(e) => {
                  if (!snap.layers.aurora) onSetLayer('aurora', true);
                  onSetAuroraIntensity(Number(e.target.value));
                }}
                className="w-full h-1.5 accent-teal-400 cursor-pointer"
              />
            </div>
          </div>

          {/* CERN LHC */}
          <div className="rounded bg-slate-900/75 border border-slate-700/55 p-1.5 space-y-1">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10.5px] font-semibold text-fuchsia-200">CERN LHC Ring</span>
              <button
                type="button"
                onClick={() => onSetCernActive(!snap.cernActive)}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                  snap.cernActive
                    ? 'bg-fuchsia-600/85 text-white border-fuchsia-400'
                    : 'bg-slate-800 text-slate-300 border-slate-600/60'
                }`}
              >
                {snap.cernActive ? 'On' : 'Off'}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  ['oneRing', '1 Ring'],
                  ['twoNested', '2 Nested'],
                  ['fourPole', '4×90°'],
                ] as const
              ).map(([cm, lbl]) => (
                <button
                  key={cm}
                  type="button"
                  onClick={() => {
                    if (!snap.cernActive) onSetCernActive(true);
                    onSetCernMode(cm);
                  }}
                  className={`py-0.5 rounded text-[10px] border cursor-pointer ${
                    snap.cernActive && snap.cernMode === cm
                      ? 'bg-fuchsia-600/80 text-white border-fuchsia-400 font-semibold'
                      : 'bg-slate-800/80 text-slate-300 border-slate-700/50 hover:border-fuchsia-400/60'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (key === 'surface') {
      return (
        <div className="space-y-2">
          {renderCheckboxGrid(SURFACE_LAYERS, 2)}

          <div className="pt-1 border-t border-slate-700/50">
            <div className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400 mb-1">
              <Sparkles className="w-3 h-3 text-amber-300" />
              Optics &amp; All Map Labels
            </div>
            {renderCheckboxGrid(LABELS_AND_OPTICS_LAYERS, 2)}
          </div>
        </div>
      );
    }

    // 'panels'
    return (
      <div className="space-y-1.5">
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={onToggleMainBar}
            className={`py-1.5 px-2 rounded text-[10.5px] border cursor-pointer ${
              mainBarVisible
                ? 'bg-sky-600/80 text-white border-sky-400 font-semibold'
                : 'bg-slate-900/75 text-slate-300 border-slate-700/60'
            }`}
          >
            Top Info Bar
          </button>
          <button
            type="button"
            onClick={onToggleBottomNav}
            className={`py-1.5 px-2 rounded text-[10.5px] border cursor-pointer ${
              bottomNavVisible
                ? 'bg-emerald-600/80 text-white border-emerald-400 font-semibold'
                : 'bg-slate-900/75 text-slate-300 border-slate-700/60'
            }`}
          >
            Bottom Navbar
          </button>
          <button
            type="button"
            onClick={() => onSelectBottomTab(activeBottomTab === 'views' ? null : 'views')}
            className={`py-1.5 px-2 rounded text-[10.5px] border cursor-pointer ${
              activeBottomTab === 'views'
                ? 'bg-amber-600/80 text-white border-amber-400 font-semibold'
                : 'bg-slate-900/75 text-slate-300 border-slate-700/60'
            }`}
          >
            Views Tray
          </button>
          <button
            type="button"
            onClick={() => onSelectBottomTab(activeBottomTab === 'inspect' ? null : 'inspect')}
            className={`py-1.5 px-2 rounded text-[10.5px] border cursor-pointer ${
              activeBottomTab === 'inspect'
                ? 'bg-emerald-600/80 text-white border-emerald-400 font-semibold'
                : 'bg-slate-900/75 text-slate-300 border-slate-700/60'
            }`}
          >
            Inspect Tray
          </button>
          <button
            type="button"
            onClick={() => onSelectBottomTab(activeBottomTab === 'layers' ? null : 'layers')}
            className={`py-1.5 px-2 rounded text-[10.5px] border cursor-pointer ${
              activeBottomTab === 'layers'
                ? 'bg-cyan-600/80 text-white border-cyan-400 font-semibold'
                : 'bg-slate-900/75 text-slate-300 border-slate-700/60'
            }`}
          >
            Layers Tray
          </button>
          <button
            type="button"
            onClick={() => onSelectBottomTab(activeBottomTab === 'flightRadar' ? null : 'flightRadar')}
            className={`py-1.5 px-2 rounded text-[10.5px] border cursor-pointer ${
              activeBottomTab === 'flightRadar'
                ? 'bg-yellow-500 text-slate-950 border-yellow-300 font-semibold'
                : 'bg-slate-900/75 text-yellow-200 border-slate-700/60'
            }`}
          >
            Radar Tray
          </button>
          <button
            type="button"
            onClick={() => onSelectBottomTab(activeBottomTab === 'magnetism' ? null : 'magnetism')}
            className={`py-1.5 px-2 rounded text-[10.5px] border cursor-pointer ${
              activeBottomTab === 'magnetism'
                ? 'bg-sky-600/80 text-white border-sky-400 font-semibold'
                : 'bg-slate-900/75 text-slate-300 border-slate-700/60'
            }`}
          >
            Magnetism Tray
          </button>
          <button
            type="button"
            onClick={() =>
              onSelectBottomTab(activeBottomTab === 'antiqueMaps' ? null : 'antiqueMaps')
            }
            className={`py-1.5 px-2 rounded text-[10.5px] border cursor-pointer ${
              activeBottomTab === 'antiqueMaps'
                ? 'bg-amber-600/80 text-white border-amber-400 font-semibold'
                : 'bg-slate-900/75 text-slate-300 border-slate-700/60'
            }`}
          >
            History · Maps/Pyramids
          </button>
          <button
            type="button"
            onClick={() => onSelectBottomTab(activeBottomTab === 'sky' ? null : 'sky')}
            className={`py-1.5 px-2 rounded text-[10.5px] border cursor-pointer ${
              activeBottomTab === 'sky'
                ? 'bg-amber-600/80 text-white border-amber-400 font-semibold'
                : 'bg-slate-900/75 text-slate-300 border-slate-700/60'
            }`}
          >
            Sun, Moon &amp; TFE
          </button>
          <button
            type="button"
            onClick={() => {
              if (activeBottomTab === 'antarctica') {
                onSelectBottomTab(null);
              } else {
                onFocusAntarcticaOverview();
                onSelectBottomTab('antarctica');
              }
            }}
            className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded text-[10.5px] border cursor-pointer ${
              activeBottomTab === 'antarctica'
                ? 'bg-cyan-500 text-slate-950 border-cyan-300 font-semibold'
                : 'bg-slate-900/75 text-cyan-200 border-slate-700/60'
            }`}
          >
            <Snowflake className="w-3 h-3" />
            Antarctica (34)
          </button>
          <button
            type="button"
            onClick={() => onSelectBottomTab(activeBottomTab === 'move' ? null : 'move')}
            className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded text-[10.5px] border cursor-pointer ${
              activeBottomTab === 'move'
                ? 'bg-sky-500 text-slate-950 border-sky-300 font-semibold'
                : 'bg-slate-900/75 text-slate-300 border-slate-700/60'
            }`}
          >
            <Gamepad2 className="w-3 h-3" />
            Move Pad Tray
          </button>
          <button
            type="button"
            onClick={() => onSelectBottomTab(activeBottomTab === 'race' ? null : 'race')}
            className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded text-[10.5px] border cursor-pointer ${
              activeBottomTab === 'race'
                ? 'bg-amber-500 text-slate-950 border-amber-300 font-semibold'
                : 'bg-slate-900/75 text-amber-200 border-slate-700/60'
            }`}
          >
            <Flag className="w-3 h-3" />
            Race Game Tray
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleDrawer}
          className={`w-full py-1.5 px-2 rounded text-[10.5px] border cursor-pointer ${
            drawerOpen
              ? 'bg-indigo-600/80 text-white border-indigo-400 font-semibold'
              : 'bg-slate-900/75 text-slate-300 border-slate-700/60 hover:border-indigo-400'
          }`}
        >
          All Settings Drawer
        </button>

        <button
          type="button"
          onClick={onToggleKugel}
          className={`w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded text-[10.5px] font-semibold border cursor-pointer ${
            kugelOpen
              ? 'bg-cyan-500 text-slate-950 border-cyan-300'
              : 'bg-slate-900/80 text-cyan-200 border-cyan-500/45 hover:border-cyan-400'
          }`}
        >
          <Orbit className="w-3.5 h-3.5" />
          3D Steuerungskugel + Compass · {kugelOpen ? 'ON' : 'OFF'}
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenImpressum();
            onClose();
          }}
          className="w-full py-1.5 px-2 rounded bg-slate-900/80 border border-slate-700/60 hover:border-sky-400 text-[10.5px] text-slate-200 cursor-pointer"
        >
          About &amp; Data Credentials (Impressum)
        </button>
      </div>
    );
  };

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-40 pointer-events-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Main Draggable Context Menu Box */}
      <div
        ref={setPanelRef}
        style={{
          left: menuLeft,
          top: menuTop,
          width: menuW,
          ...dragStyle,
        }}
        className={`fixed max-h-[calc(100vh-20px)] overflow-y-auto drawer-scroll bg-[#0a101d]/95 border border-slate-400/25 rounded-xl shadow-2xl text-xs text-slate-200 pointer-events-auto ${
          isDragging ? 'ring-1 ring-sky-400/75' : ''
        }`}
        onPointerDown={(e) => e.stopPropagation()}
      >
        {/* Sticky Draggable Header + Info + Minimize & Red X */}
        <div
          {...dragHandleProps}
          className="sticky top-0 z-10 bg-[#0a101d]/98 border-b border-slate-400/20 px-3 py-2 pr-20 cursor-grab active:cursor-grabbing select-none"
        >
          <div className="flex items-center justify-between gap-2">
            {isMobile && activeFlyout ? (
              <button
                type="button"
                onClick={() => setActiveFlyout(null)}
                className="inline-flex items-center gap-1 font-semibold text-sky-300 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Back · {FLYOUT_TITLES[activeFlyout]}
              </button>
            ) : (
              <>
                <span className="font-semibold text-slate-100 inline-flex items-center gap-1.5">
                  <Move className="w-3 h-3 text-slate-400 shrink-0" />
                  {snap.eyeView ? (
                    <LighthouseIcon className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  ) : (
                    <Compass className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  )}
                  {snap.eyeView ? 'Lighthouse Options' : 'Map Options'}
                </span>
                <span className="font-mono-tabular text-[10px] text-slate-400 truncate">
                  {snap.eyeView
                    ? `${snap.obsLocationLabel}`
                    : menu.hitValid
                      ? `${menu.lat.toFixed(1)}°, ${menu.lon.toFixed(1)}°`
                      : 'Space View'}
                </span>
              </>
            )}
          </div>
          <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
            <button
              type="button"
              title="Point Info, Telemetry & Guide"
              aria-label="Toggle Info Panel"
              onClick={() => toggleFlyout('info')}
              className={`p-1 rounded-md border cursor-pointer transition-colors ${
                activeFlyout === 'info'
                  ? 'bg-sky-500 border-sky-300 text-slate-950'
                  : 'bg-slate-800/85 hover:bg-slate-700 border-slate-600/60 text-sky-300'
              }`}
            >
              <Info className="w-3 h-3" />
            </button>
            <button
              type="button"
              title={minimized ? 'Expand Map Options' : 'Minimize Map Options'}
              aria-label={minimized ? 'Expand Map Options' : 'Minimize Map Options'}
              onClick={() => setMinimized((prev) => !prev)}
              className="p-1 rounded-md bg-slate-800/85 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer transition-colors"
            >
              {minimized ? <Maximize2 className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
            </button>
            <button
              type="button"
              title="Close Menu"
              aria-label="Close Context Menu"
              onClick={onClose}
              className="p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>

        {!minimized &&
          (isMobile && activeFlyout ? (
            <div className="p-2">{renderFlyoutBody(activeFlyout)}</div>
          ) : (
            <div className="p-2 space-y-1.5">
              {/* Point & Telemetry Info Strip */}
              <div className="rounded-lg bg-slate-950/80 border border-slate-700/55 px-2 py-1.5 space-y-1">
                {menu.hitValid ? (
                  <div className="flex items-center justify-between gap-1.5 text-[10px] font-mono-tabular">
                    <span className="text-slate-200 truncate">
                      {clickedLatStr} {clickedLonStr} ·{' '}
                      <strong className={menu.alt >= 0 ? 'text-emerald-300' : 'text-cyan-300'}>
                        {menu.alt >= 0 ? `+${Math.round(menu.alt)}m` : `${Math.round(menu.alt)}m`}
                      </strong>
                    </span>
                    <span className="text-amber-300 shrink-0">
                      ☉ {clickedSolar} · {clickedFromNpcKm}km
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-1.5 text-[10px] font-mono-tabular text-slate-300">
                    <span className="truncate">
                      {new Date(snap.simTimeMs).toISOString().slice(0, 16).replace('T', ' ')} UTC
                    </span>
                    <span className="text-sky-300 shrink-0">{activeModeLabel}</span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-1.5 text-[9.5px] font-mono-tabular text-slate-400">
                  <span className="truncate">
                    ☉ {snap.obsSunAlt.toFixed(0)}° · ☾ {Math.round(snap.moonIllumPct)}%{' '}
                    {snap.moonPhaseName}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleFlyout('info')}
                    className="text-sky-300 hover:text-sky-200 font-semibold cursor-pointer shrink-0"
                  >
                    More Info ▸
                  </button>
                </div>
              </div>

              {/* Quick Lighthouse View Bar when inside Eye View */}
              {snap.eyeView && (
                <div className="rounded-lg bg-emerald-950/35 border border-emerald-400/40 p-1.5 space-y-1">
                  <div className="flex items-center justify-between text-[9.5px] font-semibold uppercase tracking-wider text-emerald-300">
                    <span>Lighthouse Quick Actions</span>
                    <span className="font-mono-tabular text-slate-300">
                      {formatAglReadout(snap.agl)} AGL
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onToggleEyeView();
                        onClose();
                      }}
                      className="col-span-2 py-1 px-1.5 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/55 text-[9.5px] font-semibold text-emerald-100 cursor-pointer"
                    >
                      Exit to Orbit
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetAgl(0)}
                      className="py-1 px-1 rounded bg-slate-800/85 hover:border-amber-400 border border-slate-700 text-[9.5px] font-mono-tabular text-slate-200 cursor-pointer"
                    >
                      0m
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetAgl(1000)}
                      className="py-1 px-1 rounded bg-slate-800/85 hover:border-amber-400 border border-slate-700 text-[9.5px] font-mono-tabular text-slate-200 cursor-pointer"
                    >
                      1km
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetAgl(10000)}
                      className="py-1 px-1 rounded bg-slate-800/85 hover:border-amber-400 border border-slate-700 text-[9.5px] font-mono-tabular text-slate-200 cursor-pointer"
                    >
                      10km
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSetLayer('visionDome', !snap.layers.visionDome)}
                    className={`w-full py-1 px-2 rounded border text-[9.5px] font-semibold cursor-pointer ${
                      snap.layers.visionDome
                        ? 'bg-cyan-500/30 border-cyan-400 text-cyan-100'
                        : 'bg-slate-900/75 border-slate-700 text-slate-300 hover:border-cyan-400/60'
                    }`}
                  >
                    {snap.layers.visionDome ? 'Atmospheric Vision Dome · ON' : 'Show Atmospheric Vision Dome'}
                  </button>
                </div>
              )}

              {/* Clicked Spot Actions (Set NPC, 28m HD, Route, Ruler, Copy) */}
              {(menu.hitValid ||
                snap.ruler.points.length > 0 ||
                snap.cityPair.stops.length > 0 ||
                snap.cityPair.drawOnMapMode) && (
                <div className="rounded-lg bg-slate-900/70 border border-slate-700/60 p-1.5 space-y-1">
                  {menu.hitValid && (
                    <>
                      <div className="grid grid-cols-2 gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onMoveLighthouse(menu.u, menu.v);
                            onClose();
                          }}
                          className="flex items-center justify-center gap-1 px-1.5 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 text-[10px] font-semibold cursor-pointer truncate"
                        >
                          <MapPin className="w-3 h-3 shrink-0" />
                          Set NPC Here
                        </button>
                        {onEnterLocalGround ? (
                          <button
                            type="button"
                            onClick={() => {
                              onEnterLocalGround(
                                menu.lat,
                                menu.lon,
                                `HD ${clickedLatStr} ${clickedLonStr}`
                              );
                              onClose();
                            }}
                            className="flex items-center justify-center gap-1 px-1.5 py-1 rounded bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-100 text-[10px] font-semibold cursor-pointer truncate"
                          >
                            <Mountain className="w-3 h-3 shrink-0" />
                            28m HD Here
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleCopyCoords}
                            className="flex items-center justify-center gap-1 px-1.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-slate-200 text-[10px] cursor-pointer truncate"
                          >
                            <Copy className="w-3 h-3 shrink-0" />
                            {copiedCoords ? 'Copied' : 'Coords'}
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onSetCityPairStart(buildClickedStop());
                            onClose();
                          }}
                          className="flex items-center justify-center gap-1 px-1.5 py-1 rounded bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-100 text-[10px] font-semibold cursor-pointer truncate"
                        >
                          <Navigation className="w-3 h-3 shrink-0" />
                          From (Here)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onAddCityPairStop(buildClickedStop());
                            onClose();
                          }}
                          className="flex items-center justify-center gap-1 px-1.5 py-1 rounded bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-100 text-[10px] font-semibold cursor-pointer truncate"
                        >
                          <Plus className="w-3 h-3 shrink-0" />
                          + Destination
                        </button>
                      </div>
                    </>
                  )}

                  {(snap.cityPair.stops.length > 0 || snap.cityPair.drawOnMapMode) && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onSetCityPairDrawMode(!snap.cityPair.drawOnMapMode);
                          if (!snap.cityPair.drawOnMapMode) onClose();
                        }}
                        className={`flex-1 flex items-center justify-center gap-1 px-1.5 py-1 rounded border text-[9.5px] font-semibold cursor-pointer ${
                          snap.cityPair.drawOnMapMode
                            ? 'bg-amber-500 text-slate-950 border-amber-300'
                            : 'bg-slate-800 hover:bg-slate-700 border-amber-400/40 text-amber-200'
                        }`}
                      >
                        <MapPin className="w-3 h-3" />
                        {snap.cityPair.drawOnMapMode ? 'Done Drawing' : 'Draw Path'}
                      </button>
                      {snap.cityPair.stops.length >= 2 && (
                        <button
                          type="button"
                          onClick={() => {
                            onStartCityPairFlight();
                            onClose();
                          }}
                          className="flex-1 flex items-center justify-center gap-1 px-1.5 py-1 rounded bg-gradient-to-r from-cyan-400 to-sky-500 text-slate-950 font-bold text-[9.5px] cursor-pointer"
                        >
                          <Play className="w-2.5 h-2.5 fill-current" />
                          Fly ({snap.cityPair.stops.length})
                        </button>
                      )}
                      {snap.cityPair.stops.length > 0 && (
                        <button
                          type="button"
                          title="Clear Path"
                          onClick={() => onClearCityPair()}
                          className="p-1 rounded bg-rose-950/60 border border-rose-500/40 text-rose-200 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}

                  {menu.hitValid && (
                    <div className="grid grid-cols-3 gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onMeasureFromLighthouse(menu.lat, menu.lon, menu.alt);
                          onClose();
                        }}
                        className="flex items-center justify-center gap-1 px-1 py-1 rounded bg-teal-500/15 hover:bg-teal-500/25 border border-teal-400/30 text-teal-200 text-[9.5px] cursor-pointer truncate"
                      >
                        <Ruler className="w-2.5 h-2.5 shrink-0" />
                        From NPC
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (snap.ruler.points.length > 0) {
                            onAddWaypoint(menu.lat, menu.lon, menu.alt);
                          } else {
                            onStartRuler(menu.lat, menu.lon, menu.alt);
                          }
                          onClose();
                        }}
                        className="flex items-center justify-center gap-1 px-1 py-1 rounded bg-teal-500/15 hover:bg-teal-500/25 border border-teal-400/30 text-teal-200 text-[9.5px] cursor-pointer truncate"
                      >
                        <Ruler className="w-2.5 h-2.5 shrink-0" />
                        {snap.ruler.points.length > 0 ? '+ Waypt' : 'Ruler'}
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyCoords}
                        className="flex items-center justify-center gap-1 px-1 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-slate-200 text-[9.5px] cursor-pointer truncate"
                      >
                        {copiedCoords ? (
                          <>
                            <Check className="w-2.5 h-2.5 text-emerald-300 shrink-0" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-2.5 h-2.5 shrink-0" />
                            Coords
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {snap.ruler.points.length > 0 && (
                    <div className="grid grid-cols-2 gap-1 pt-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          onUndoWaypoint();
                          onClose();
                        }}
                        className="flex items-center justify-center gap-1 px-2 py-1 rounded bg-slate-800 border border-slate-600/50 text-slate-200 text-[10px] cursor-pointer"
                      >
                        <Undo2 className="w-3 h-3" />
                        Undo
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClearRuler();
                          onClose();
                        }}
                        className="flex items-center justify-center gap-1 px-2 py-1 rounded bg-rose-950/60 border border-rose-500/40 text-rose-200 text-[10px] cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        Clear
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Section 1: Organized Arrow Switcher Rows (Maps · Inspect · Views · Sky · Magnetism) */}
              <div className="rounded-lg bg-slate-900/65 border border-slate-700/60 p-1.5 space-y-1.5">
                {/* 1A. Maps Arrow Switcher (Kobayashi + All 8 Antique Maps + Modern) */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Open Maps & Regions submenu"
                    onClick={() => toggleFlyout('maps')}
                    className={`inline-flex items-center gap-1 px-1.5 py-1 rounded text-[10px] font-semibold border shrink-0 cursor-pointer ${
                      activeFlyout === 'maps'
                        ? 'bg-teal-500 text-slate-950 border-teal-300'
                        : 'bg-teal-500/15 text-teal-200 border-teal-400/45 hover:border-teal-300'
                    }`}
                  >
                    <ScrollText className="w-3 h-3" />
                    Maps
                  </button>
                  <button
                    type="button"
                    title="Previous map"
                    aria-label="Previous map"
                    onClick={() => stepMapChoice(-1)}
                    className="p-1 rounded bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer shrink-0"
                  >
                    <ChevronLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFlyout('maps')}
                    className="flex-1 px-1.5 py-1 rounded bg-slate-950/70 border border-slate-700/70 text-[10px] font-medium text-teal-100 truncate text-center cursor-pointer hover:border-teal-400/60"
                  >
                    {activeMapLabel}
                  </button>
                  <button
                    type="button"
                    title="Next map"
                    aria-label="Next map"
                    onClick={() => stepMapChoice(1)}
                    className="p-1 rounded bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer shrink-0"
                  >
                    <ChevronRight className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    aria-expanded={activeFlyout === 'maps'}
                    onClick={() => toggleFlyout('maps')}
                    className={`p-1 rounded border cursor-pointer shrink-0 ${
                      activeFlyout === 'maps'
                        ? 'bg-teal-500/25 border-teal-400 text-teal-100'
                        : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:border-teal-400'
                    }`}
                  >
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>

                {/* 1B. Inspect Mode Arrow Switcher */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Open Inspect submenu"
                    onClick={() => toggleFlyout('inspect')}
                    className={`inline-flex items-center gap-1 px-1.5 py-1 rounded text-[10px] font-semibold border shrink-0 cursor-pointer ${
                      activeFlyout === 'inspect'
                        ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                        : 'bg-emerald-500/15 text-emerald-200 border-emerald-400/45 hover:border-emerald-300'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    Inspect
                  </button>
                  <button
                    type="button"
                    title="Previous inspect mode"
                    aria-label="Previous inspect mode"
                    onClick={() => stepInspectMode(-1)}
                    className="p-1 rounded bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer shrink-0"
                  >
                    <ChevronLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFlyout('inspect')}
                    className="flex-1 px-1.5 py-1 rounded bg-slate-950/70 border border-slate-700/70 text-[10px] font-medium text-emerald-100 truncate text-center cursor-pointer hover:border-emerald-400/60"
                  >
                    {activeModeLabel}
                  </button>
                  <button
                    type="button"
                    title="Next inspect mode"
                    aria-label="Next inspect mode"
                    onClick={() => stepInspectMode(1)}
                    className="p-1 rounded bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer shrink-0"
                  >
                    <ChevronRight className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    aria-expanded={activeFlyout === 'inspect'}
                    onClick={() => toggleFlyout('inspect')}
                    className={`p-1 rounded border cursor-pointer shrink-0 ${
                      activeFlyout === 'inspect'
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                        : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:border-emerald-400'
                    }`}
                  >
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>

                {/* 1C. Views / Altitude Arrow Switcher */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-pressed={snap.eyeView}
                    onClick={onToggleEyeView}
                    title="Toggle Lighthouse Eye View"
                    className={`inline-flex items-center gap-1 px-1.5 py-1 rounded text-[10px] font-semibold border shrink-0 cursor-pointer ${
                      snap.eyeView
                        ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                        : 'bg-amber-500/20 text-amber-200 border-amber-400/45 hover:border-amber-300'
                    }`}
                  >
                    <LighthouseIcon className="w-3 h-3" />
                    Views
                  </button>
                  <button
                    type="button"
                    title="Previous view preset"
                    aria-label="Previous view preset"
                    onClick={() => stepViewPreset(-1)}
                    className="p-1 rounded bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer shrink-0"
                  >
                    <ChevronLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFlyout('viewpoint')}
                    className="flex-1 px-1.5 py-1 rounded bg-slate-950/70 border border-slate-700/70 text-[10px] font-medium text-amber-100 truncate text-center cursor-pointer hover:border-amber-400/60"
                  >
                    {activeViewLabel}
                  </button>
                  <button
                    type="button"
                    title="Next view preset"
                    aria-label="Next view preset"
                    onClick={() => stepViewPreset(1)}
                    className="p-1 rounded bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer shrink-0"
                  >
                    <ChevronRight className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    aria-expanded={activeFlyout === 'viewpoint'}
                    onClick={() => toggleFlyout('viewpoint')}
                    className={`p-1 rounded border cursor-pointer shrink-0 ${
                      activeFlyout === 'viewpoint'
                        ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                        : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:border-amber-400'
                    }`}
                  >
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>

                {/* 1D. Sky & Dome Arrow Switcher */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onSetLayer('sunMoon', !snap.layers.sunMoon)}
                    title="Toggle Sun & Moon"
                    className={`inline-flex items-center gap-1 px-1.5 py-1 rounded text-[10px] font-semibold border shrink-0 cursor-pointer ${
                      snap.layers.sunMoon
                        ? 'bg-amber-500/20 text-amber-200 border-amber-400/60'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    <Sun className="w-3 h-3 text-amber-300" />
                    Sky
                  </button>
                  <button
                    type="button"
                    title="Previous sky view"
                    aria-label="Previous sky view"
                    onClick={() => stepSkyView(-1)}
                    className="p-1 rounded bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer shrink-0"
                  >
                    <ChevronLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFlyout('sun')}
                    className="flex-1 px-1.5 py-1 rounded bg-slate-950/70 border border-slate-700/70 text-[10px] font-medium text-amber-100 truncate text-center cursor-pointer hover:border-amber-400/60"
                  >
                    {SKY_CYCLER_VIEWS[skyCycleIdx].label}
                  </button>
                  <button
                    type="button"
                    title="Next sky view"
                    aria-label="Next sky view"
                    onClick={() => stepSkyView(1)}
                    className="p-1 rounded bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer shrink-0"
                  >
                    <ChevronRight className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    aria-expanded={activeFlyout === 'sun'}
                    onClick={() => toggleFlyout('sun')}
                    className={`p-1 rounded border cursor-pointer shrink-0 ${
                      activeFlyout === 'sun'
                        ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                        : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:border-amber-400'
                    }`}
                  >
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>

                {/* 1E. Magnetism Arrow Switcher */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onSetMagnetismEnabled(!snap.magnetismEnabled)}
                    title="Toggle Magnetism Layer"
                    className={`inline-flex items-center gap-1 px-1.5 py-1 rounded text-[10px] font-semibold border shrink-0 cursor-pointer ${
                      snap.magnetismEnabled
                        ? 'bg-sky-500/25 text-sky-200 border-sky-400/70'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    <Magnet className="w-3 h-3" />
                    Mag
                  </button>
                  <button
                    type="button"
                    title="Previous magnetic preset"
                    aria-label="Previous magnetic preset"
                    onClick={() => stepMagPreset(-1)}
                    className="p-1 rounded bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer shrink-0"
                  >
                    <ChevronLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFlyout('magnetism')}
                    className="flex-1 px-1.5 py-1 rounded bg-slate-950/70 border border-slate-700/70 text-[10px] font-medium text-sky-100 truncate text-center cursor-pointer hover:border-sky-400/60"
                  >
                    {activeMagLabel}
                  </button>
                  <button
                    type="button"
                    title="Next magnetic preset"
                    aria-label="Next magnetic preset"
                    onClick={() => stepMagPreset(1)}
                    className="p-1 rounded bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer shrink-0"
                  >
                    <ChevronRight className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    aria-expanded={activeFlyout === 'magnetism'}
                    onClick={() => toggleFlyout('magnetism')}
                    className={`p-1 rounded border cursor-pointer shrink-0 ${
                      activeFlyout === 'magnetism'
                        ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                        : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:border-sky-400'
                    }`}
                  >
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Section 2: Quick Toggles (Playback, Wireframe, Surface & Labels, Sea, Antarctica, Stars) */}
              <div className="rounded-lg bg-slate-900/65 border border-slate-700/60 p-1.5 space-y-1.5">
                <div className="flex items-center justify-between gap-1">
                  <div className="inline-flex items-center gap-0.5 p-0.5 rounded bg-slate-950/90 border border-slate-700/60">
                    <button
                      type="button"
                      title="Reverse"
                      onClick={() => onSetTimePlayback('reverse')}
                      className={`p-1 rounded cursor-pointer ${
                        isPlayingReverse
                          ? 'bg-indigo-500 text-white'
                          : 'text-indigo-200 hover:bg-slate-800'
                      }`}
                    >
                      <Rewind className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      title="Pause"
                      onClick={() => onSetTimePlayback('pause')}
                      className={`p-1 rounded cursor-pointer ${
                        isPaused ? 'bg-rose-600 text-white' : 'text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      <Pause className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      title="Play"
                      onClick={() => onSetTimePlayback('play')}
                      className={`p-1 rounded cursor-pointer ${
                        isPlayingForward
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-emerald-200 hover:bg-slate-800'
                      }`}
                    >
                      <Play className="w-3 h-3" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSetLayer('secondSunCusp', !snap.layers.secondSunCusp)}
                    className={`px-1.5 py-1 rounded text-[9.5px] font-semibold border cursor-pointer ${
                      snap.layers.secondSunCusp
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    2nd Sun
                  </button>

                  <button
                    type="button"
                    onClick={() => onSetLayer('constellations', !snap.layers.constellations)}
                    className={`px-1.5 py-1 rounded text-[9.5px] font-semibold border cursor-pointer ${
                      snap.layers.constellations
                        ? 'bg-indigo-500 text-white border-indigo-300'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    ★ Stars
                  </button>

                  <button
                    type="button"
                    onClick={onNow}
                    className="px-1.5 py-1 rounded text-[9.5px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-amber-300 cursor-pointer"
                  >
                    Now
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-1">
                  <button
                    type="button"
                    onClick={() => onSetLayer('wireframe', !snap.layers.wireframe)}
                    className={`inline-flex items-center justify-center gap-0.5 py-1 px-1 rounded text-[9.5px] border cursor-pointer ${
                      snap.layers.wireframe
                        ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/70 font-semibold'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    <Grid3x3 className="w-2.5 h-2.5" />
                    Wire
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetLayer('flatOceans', !snap.layers.flatOceans)}
                    className={`py-1 px-1 rounded text-[9.5px] border cursor-pointer truncate ${
                      snap.layers.flatOceans
                        ? 'bg-cyan-500 text-slate-950 border-cyan-300 font-semibold'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    Flat Sea
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetLayer('antarcticaPins', !snap.layers.antarcticaPins)}
                    className={`py-1 px-1 rounded text-[9.5px] border cursor-pointer truncate ${
                      snap.layers.antarcticaPins
                        ? 'bg-sky-500/25 text-sky-100 border-sky-400/70 font-semibold'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    Ant 34
                  </button>
                  <button
                    type="button"
                    aria-expanded={activeFlyout === 'surface'}
                    onClick={() => toggleFlyout('surface')}
                    className={`inline-flex items-center justify-center gap-0.5 py-1 px-1 rounded text-[9.5px] border cursor-pointer ${
                      activeFlyout === 'surface'
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-semibold'
                        : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-emerald-400'
                    }`}
                  >
                    Labels ▸
                  </button>
                </div>

                {/* Quick Explore Overlay Toggles (Remove/Restore Cities, Analemma, Tropics/Equator Text & Grid) */}
                <div className="grid grid-cols-4 gap-1">
                  <button
                    type="button"
                    title="Show or remove city cones, flags & names"
                    onClick={() => onSetLayer('cityLabels', !snap.layers.cityLabels)}
                    className={`py-1 px-1 rounded text-[9.5px] border cursor-pointer truncate ${
                      snap.layers.cityLabels
                        ? 'bg-pink-500/25 text-pink-100 border-pink-400/70 font-semibold'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    Cities
                  </button>
                  <button
                    type="button"
                    title="Show or remove Sun Analemma & sky tropic rings"
                    onClick={() => onSetLayer('sunTrack', !snap.layers.sunTrack)}
                    className={`py-1 px-1 rounded text-[9.5px] border cursor-pointer truncate ${
                      snap.layers.sunTrack
                        ? 'bg-amber-500/25 text-amber-100 border-amber-400/70 font-semibold'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    Analemma
                  </button>
                  <button
                    type="button"
                    title="Show or remove Cancer, Capricorn & Equator text"
                    onClick={() => onSetLayer('tropicLabels', !snap.layers.tropicLabels)}
                    className={`py-1 px-1 rounded text-[9.5px] border cursor-pointer truncate ${
                      snap.layers.tropicLabels
                        ? 'bg-cyan-500/25 text-cyan-100 border-cyan-400/70 font-semibold'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    Tropics Txt
                  </button>
                  <button
                    type="button"
                    title="Show or remove Equator, Tropics & Lat/Lon lines"
                    onClick={() => onSetLayer('graticule', !snap.layers.graticule)}
                    className={`py-1 px-1 rounded text-[9.5px] border cursor-pointer truncate ${
                      snap.layers.graticule
                        ? 'bg-sky-500/25 text-sky-100 border-sky-400/70 font-semibold'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    Grid/Eq
                  </button>
                </div>
              </div>

              {/* Section 3: Live Earth, Craft & 1-Min Race */}
              <div className="rounded-lg bg-slate-900/65 border border-slate-700/60 p-1.5 space-y-1">
                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onClick={onToggleFlightHud}
                    className={`inline-flex items-center justify-center gap-1 py-1 rounded text-[10px] border cursor-pointer ${
                      flightHudOpen || snap.layers.flightRoutes
                        ? 'bg-sky-500 text-slate-950 border-sky-300 font-semibold'
                        : 'bg-slate-800/75 text-sky-200 border-slate-700/60 hover:border-sky-400'
                    }`}
                  >
                    <Plane className="w-2.5 h-2.5" />
                    Flights
                  </button>
                  <button
                    type="button"
                    onClick={onToggleYachtHud}
                    className={`inline-flex items-center justify-center gap-1 py-1 rounded text-[10px] border cursor-pointer ${
                      yachtHudOpen || snap.layers.yachtRoutes
                        ? 'bg-teal-500 text-slate-950 border-teal-300 font-semibold'
                        : 'bg-slate-800/75 text-teal-200 border-slate-700/60 hover:border-teal-400'
                    }`}
                  >
                    <Anchor className="w-2.5 h-2.5" />
                    Yachts
                  </button>
                  <button
                    type="button"
                    onClick={onToggleWeatherPanel}
                    className={`inline-flex items-center justify-center gap-1 py-1 rounded text-[10px] border cursor-pointer ${
                      weatherPanelOpen || snap.layers.weatherClouds
                        ? 'bg-cyan-500 text-slate-950 border-cyan-300 font-semibold'
                        : 'bg-slate-800/75 text-cyan-200 border-slate-700/60 hover:border-cyan-400'
                    }`}
                  >
                    <Cloud className="w-2.5 h-2.5" />
                    Weather
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetLayer('subseaCables', !snap.layers.subseaCables)}
                    className={`inline-flex items-center justify-center gap-1 py-1 rounded text-[10px] border cursor-pointer ${
                      snap.layers.subseaCables
                        ? 'bg-sky-400 text-slate-950 border-sky-200 font-semibold'
                        : 'bg-slate-800/75 text-sky-200 border-slate-700/60 hover:border-sky-400'
                    }`}
                  >
                    <Cable className="w-2.5 h-2.5" />
                    Cables
                  </button>
                  <button
                    type="button"
                    onClick={onToggleIssHud}
                    className={`inline-flex items-center justify-center gap-1 py-1 rounded text-[10px] border cursor-pointer ${
                      issHudOpen || snap.layers.issOrbit
                        ? 'bg-cyan-400 text-slate-950 border-cyan-200 font-semibold'
                        : 'bg-slate-800/75 text-cyan-200 border-slate-700/60 hover:border-cyan-400'
                    }`}
                  >
                    <Orbit className="w-2.5 h-2.5" />
                    ISS
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetLayer('disasters', !snap.layers.disasters)}
                    className={`inline-flex items-center justify-center gap-1 py-1 rounded text-[10px] border cursor-pointer ${
                      snap.layers.disasters
                        ? 'bg-orange-500 text-slate-950 border-orange-300 font-semibold'
                        : 'bg-slate-800/75 text-orange-200 border-slate-700/60 hover:border-orange-400'
                    }`}
                  >
                    <Flame className="w-2.5 h-2.5" />
                    Quakes
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    aria-expanded={activeFlyout === 'craft'}
                    onClick={() => toggleFlyout('craft')}
                    className={`flex items-center justify-between gap-1 px-2 py-1 rounded border text-[10px] cursor-pointer ${
                      activeFlyout === 'craft'
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100 font-semibold'
                        : 'bg-slate-800/75 border-slate-700/60 text-cyan-200 hover:border-cyan-400'
                    }`}
                  >
                    <span>ISS / Cables Opts</span>
                    <ChevronRight className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    aria-expanded={activeFlyout === 'race'}
                    onClick={() => toggleFlyout('race')}
                    className={`flex items-center justify-between gap-1 px-2 py-1 rounded border text-[10px] cursor-pointer ${
                      snap.race.active || activeFlyout === 'race'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-100 font-semibold'
                        : 'bg-slate-800/75 border-slate-700/60 text-amber-200 hover:border-amber-400'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1 truncate">
                      <Flag className="w-2.5 h-2.5 shrink-0" />
                      1-Min Race
                    </span>
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Section 4: Workspace, Fullscreen, Info & Screen */}
              <div className="rounded-lg bg-slate-900/65 border border-slate-700/60 p-1.5 space-y-1">
                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onClick={onToggleFullscreen}
                    className={`inline-flex items-center justify-center gap-1 py-1 px-1 rounded text-[9.5px] font-semibold border cursor-pointer ${
                      isFullscreen
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-slate-800/80 text-slate-200 border-slate-700/60 hover:border-sky-400'
                    }`}
                  >
                    {isFullscreen ? (
                      <Minimize2 className="w-2.5 h-2.5" />
                    ) : (
                      <Maximize2 className="w-2.5 h-2.5" />
                    )}
                    Full
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onZenMode();
                      onClose();
                    }}
                    className="inline-flex items-center justify-center gap-1 py-1 px-1 rounded text-[9.5px] font-semibold bg-slate-800/80 border border-slate-700/60 hover:border-rose-400 text-rose-200 cursor-pointer"
                  >
                    <EyeOff className="w-2.5 h-2.5" />
                    Zen
                  </button>
                  <button
                    type="button"
                    aria-expanded={activeFlyout === 'panels'}
                    onClick={() => toggleFlyout('panels')}
                    className={`inline-flex items-center justify-center gap-1 py-1 px-1 rounded text-[9.5px] font-semibold border cursor-pointer ${
                      activeFlyout === 'panels'
                        ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                        : 'bg-slate-800/80 border-slate-700/60 text-sky-200 hover:border-sky-400'
                    }`}
                  >
                    <LayoutGrid className="w-2.5 h-2.5" />
                    Panels ▸
                  </button>
                </div>
              </div>
            </div>
          ))}
      </div>

      {/* Desktop / Tablet Side-Expanding Flyout Box */}
      {!isMobile && activeFlyout && (
        <div
          style={{
            left: flyoutLeft,
            top: flyoutTop,
            width: flyoutW,
            transform: dragStyle?.transform,
          }}
          className="fixed max-h-[calc(100vh-20px)] overflow-y-auto drawer-scroll bg-[#0a101d]/95 border border-slate-400/25 rounded-xl shadow-2xl text-xs text-slate-200 pointer-events-auto"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="sticky top-0 z-10 flex items-center justify-between gap-2 px-3 py-2 bg-[#0a101d]/98 border-b border-slate-400/20">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-100 truncate">
              <Layers className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              <span className="truncate">{FLYOUT_TITLES[activeFlyout]}</span>
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                title={flyoutMinimized ? 'Expand side submenu' : 'Minimize side submenu'}
                aria-label={flyoutMinimized ? 'Expand side submenu' : 'Minimize side submenu'}
                onClick={() => setFlyoutMinimized((prev) => !prev)}
                className="p-1 rounded-md bg-slate-800/85 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer transition-colors"
              >
                {flyoutMinimized ? (
                  <Maximize2 className="w-3 h-3" />
                ) : (
                  <Minus className="w-3 h-3" />
                )}
              </button>
              <button
                type="button"
                title="Close side submenu"
                aria-label="Close side submenu"
                onClick={() => setActiveFlyout(null)}
                className="p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer shrink-0 transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>
          {!flyoutMinimized && <div className="p-2.5">{renderFlyoutBody(activeFlyout)}</div>}
        </div>
      )}
    </div>
  );
};
