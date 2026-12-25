import React, { useEffect, useRef, useState } from 'react';
import {
  Anchor,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Bus,
  Cable,
  Calendar,
  ChevronDown,
  Cloud,
  Compass,
  Crosshair,
  EyeOff,
  FastForward,
  Flag,
  Flame,
  Footprints,
  Gamepad2,
  Gauge,
  Globe2,
  Grid3x3,
  Info,
  Landmark,
  Layers,
  Magnet,
  MapPin,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  Mountain,
  Orbit,
  PanelLeft,
  PanelRight,
  Pause,
  Plane,
  Play,
  Plus,
  RefreshCw,
  Rewind,
  RotateCcw,
  RotateCw,
  Route,
  Ruler,
  ScrollText,
  Search,
  SlidersHorizontal,
  Sparkles,
  Square,
  Sun,
  Trophy,
  Waves,
  X,
  ZoomIn,
} from 'lucide-react';
import { COMMERCIAL_FLIGHTS } from '../data/flights';
import { RADAR_AIRPORTS } from '../data/flightRadarSchedule';
import {
  ANTARCTICA_COUNTRY_GROUPS,
  ANTARCTICA_STATIONS,
  AntarcticaStation,
} from '../data/antarcticaStations';
import { EMERGENCY_DIVERSION_CASES } from '../data/emergencyDiversions';
import {
  KOBAYASHI_MAP_REFERENCE,
  KOBAYASHI_OUTER_LANDS,
} from '../data/kobayashiLands';
import { PyramidContinentFilter, WORLD_PYRAMIDS } from '../data/pyramids';
import { makeRecordKey, RACE_TRACK_METAS } from '../data/raceTracks';
import { WORLD_RECORD_YACHTS } from '../data/yachts';
import { DiversionRouteComparator } from './DiversionRouteComparator';
import {
  NPC_MOON_AGL_M,
  NPC_SUN_AGL_M,
  WIREFRAME_COLOR_SWATCHES,
  aglToSliderValue,
  astro,
  azAlt,
  formatSimUtc,
  formatTimeSpeedLabel,
  ratioFromWarpSpeed,
  sliderValueToAgl,
  warpSpeedFromRatio,
} from '../engine/astronomy';
import { describeSubsolarClock } from '../engine/solarClock';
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
import { HISTORICAL_NAMES, HistoricalNameEntry } from '../data/historicalNames';
import {
  CernMagneticMode,
  CityPairEndpoint,
  EclipseCauseMode,
  EngineSnapshot,
  EyeAltitudePreset,
  FlightRadarMode,
  FlightRadarPlane,
  FlipAxis,
  HistoricalMapId,
  LayerToggles,
  MagneticFlowMode,
  MagneticPresetId,
  RaceCameraMode,
  RaceDifficulty,
  RaceTrackId,
  RideSpeedMode,
  SphereControlMode,
  TerrainMode,
  WasdTarget,
} from '../types/earth';
import { LighthouseIcon } from './LighthouseIcon';
import { LunarEyepiecePanel } from './LunarEyepiecePanel';
import { CelestialMotionKind } from './SunTravelBar';

export type SkySubTab = 'sky' | 'lunar' | 'analemma' | 'tfe';

export type BottomNavTab =
  | 'views'
  | 'inspect'
  | 'layers'
  | 'flightRadar'
  | 'magnetism'
  | 'antiqueMaps'
  | 'sky'
  | 'antarctica'
  | 'move'
  | 'race';

interface IosBottomDockProps {
  visible: boolean;
  activeTab: BottomNavTab | null;
  drawerOpen: boolean;
  snap: EngineSnapshot;
  flightHudOpen: boolean;
  yachtHudOpen: boolean;
  weatherPanelOpen: boolean;
  issHudOpen: boolean;
  kugelOpen: boolean;
  mainBarVisible: boolean;
  onSelectTab: (tab: BottomNavTab | null) => void;
  onToggleDrawer: () => void;
  onToggleKugel: () => void;
  onToggleMainBar: () => void;
  onHideNavbar: () => void;
  onShowNavbar: () => void;
  onToggleMode: (mode: TerrainMode) => void;
  onToggleEyeView: () => void;
  onToggleEyeAltitudePreset: (preset: EyeAltitudePreset) => void;
  onToggleGlobe: () => void;
  onToggleFlip: () => void;
  onCameraPresetView: (v: 'top' | 'tilt' | 'edge') => void;
  onGlobeBodyView: (which: 'moon' | 'sun') => void;
  onSetWasdTarget: (target: WasdTarget) => void;
  onSetAgl: (agl: number) => void;
  onSetExaggeration: (v: number) => void;
  onSetBandStep: (v: number) => void;
  onSetMeshDetail: (d: number) => void;
  onSetAutoMeshLod: (enabled: boolean) => void;
  onSetWireframeColor: (hex: string) => void;
  onSetLayer: <K extends keyof LayerToggles>(key: K, val: LayerToggles[K]) => void;
  onSetSubseaCableOptions: (opts: { seabedMode?: boolean; showPulses?: boolean }) => void;
  onInspectBottomCables: () => void;
  onToggleRuler: () => void;
  onFocusRingOfFire: () => void;
  onToggleFlightHud: () => void;
  onToggleYachtHud: () => void;
  onToggleWeatherPanel: () => void;
  onToggleIssHud: () => void;
  onToggleCockpitView: () => void;
  onToggleBowView: () => void;
  onToggleIssCupola: () => void;
  onSelectFlightRoute: (routeId: string) => void;
  onSelectYachtRoute: (routeId: string) => void;
  onSetIssTrailEnabled: (enabled: boolean) => void;
  onFocusIssOverview: (subject: 'flights' | 'yachts' | 'iss' | 'cables' | 'weather' | 'disasters') => void;
  onSetMagnetismEnabled: (en: boolean) => void;
  onSetMagneticPreset: (p: MagneticPresetId) => void;
  onSetMagneticFlowMode: (fm: MagneticFlowMode) => void;
  onReversePolarity: () => void;
  onSetMagDotScale: (s: number) => void;
  onSetMagLineWidth: (w: number) => void;
  onSetAuroraIntensity: (v: number) => void;
  onSetCernActive: (active: boolean) => void;
  onSetCernMode: (mode: CernMagneticMode) => void;
  onSetHistoryMap: (id: HistoricalMapId) => void;
  onSetHistoryMapOpacity: (opacity: number) => void;
  onFocusHistoryLandmark?: (lat: number, lon: number, label: string) => void;
  onSelectHistoryName?: (entry: HistoricalNameEntry) => void;
  onFocusPyramid?: (lat: number, lon: number, label: string, isUnderwater?: boolean) => void;
  onSetActiveDiversion?: (id: string | null) => void;
  getMinimapCanvas?: () => HTMLCanvasElement | null;
  diversionHistorySignal?: number;
  onStartRide: (mode: Exclude<RideSpeedMode, null>) => void;
  onStopRide: () => void;
  onToggleSunMoon: (enabled: boolean) => void;
  onToggleSecondSun: (enabled: boolean) => void;
  onSetTimeWarpSpeed: (speedMag: number, dir?: 1 | -1) => void;
  onSetTimePlayback: (action: 'play' | 'pause' | 'reverse') => void;
  onJumpHours: (hours: number) => void;
  onJumpYears: (years: number) => void;
  onSetYearDate: (isoDate: string) => void;
  onStartCelestialMotion: (kind: CelestialMotionKind) => void;
  onNow: () => void;
  onDayOfYear: (doy: number) => void;
  onSeason: (s: 'mar' | 'jun' | 'sep' | 'dec') => void;
  onAnalemmaPreset: (opts?: {
    target?: 'sun' | 'moon' | 'both';
    viewPreset?:
      | 'top'
      | 'oblique'
      | 'groundUp'
      | 'horizon'
      | 'fromEurope'
      | 'foregroundSpin'
      | 'globeShowcase';
    heightKey?: 'ground' | '1km' | '10km' | '50km' | '400km' | 'space';
    clearDistractions?: boolean;
  }) => void;
  onJumpToVitDPeak?: (mode: 'localNoon' | 'summerNoon') => void;
  onSetAnalemmaStepSpeed: (kind: 'ana' | 'moonAna') => void;
  onMoveAnalemmaLon: (targetLonDeg: number, targetKind?: 'sun' | 'moon') => void;
  onSetAnalemmaForegroundLock: (enabled: boolean) => void;
  onSetAnalemmaEarthSpinDeg: (deg: number) => void;
  onSetAnalemmaEarthSpinAuto: (enabled: boolean) => void;
  onViewConstellationHemisphere: (hemi: 'north' | 'south') => void;
  onOpenTfeUnion?: () => void;
  onActivateVisionDome?: (
    station: import('../types/earth').VisionDomeStationId,
    opts?: {
      phase?: 'sunrise' | 'noon' | 'sunset' | 'midnight' | 'now';
      datePreset?: 'today' | 'equinox' | 'dec14' | 'solstice';
      eyeView?: boolean;
    }
  ) => void;
  onJumpTfeCheckpoint?: (utcHour: 0 | 6 | 12 | 18, solsticeDec21?: boolean) => void;
  onSetDomeParams?: (opts: {
    height?: number;
    convexity?: number;
    shape?: FirmamentShapeMode;
    waterIor?: number;
    shellThickness?: number;
  }) => void;
  onFocusWanderingStar?: (id: string) => void;
  onToggleStripDaylight?: (enabled: boolean) => void;
  skySubTabSignal?: { subTab: SkySubTab; nonce: number } | null;
  onFocusAntarcticaOverview?: (enablePins?: boolean) => void;
  onSelectAntarcticaStation?: (
    stationId: string,
    opts?: { eyeView?: boolean; frameCamera?: boolean }
  ) => void;
  onOpenAntarcticaDetails?: () => void;
  onFocusKobayashiOverview?: () => void;
  onSelectKobayashiLand?: (
    landId: number,
    opts?: { eyeView?: boolean; frameCamera?: boolean }
  ) => void;
  onSetCityPairStart?: (stop: CityPairEndpoint) => void;
  onAddCityPairStop?: (stop: CityPairEndpoint) => void;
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
  onNudgeWasd: (code: 'KeyW' | 'KeyA' | 'KeyS' | 'KeyD', fast?: boolean) => void;
  onVirtualKey: (code: string, down: boolean) => void;
  onSetZoomDistance: (dist: number) => void;
  onZoomStep: (factor: number) => void;
  onSetDiskRotationDeg: (deg: number) => void;
  onRotateStep: (deltaDeg: number) => void;
  onSetDiskFlipDeg: (deg: number) => void;
  onFlipStep: (deltaDeg: number) => void;
  onSetFlipAxis: (axis: FlipAxis) => void;
  onApplySphere: (
    dx: number,
    dy: number,
    dz: number,
    mode: SphereControlMode,
    speedMult: number,
    dtSec: number
  ) => void;
  onOpenImpressum: () => void;
  onZenMode: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onStartRace: (trackId: RaceTrackId, subRouteId?: string) => void;
  onFastSwapOrbit?: (trackId: RaceTrackId, subRouteId?: string) => void;
  onOpenContinentPicker?: () => void;
  onStopRace: () => void;
  onSetRaceCameraMode: (mode: RaceCameraMode) => void;
  onSetRaceDifficulty: (diff: RaceDifficulty) => void;
  onSetRaceSteerAssist: (enabled: boolean) => void;
  onSetFlightRadarMode?: (mode: FlightRadarMode) => void;
  onRefreshFlightRadar?: () => void;
  onSetFlightRadarTrails?: (show: boolean) => void;
  onFocusFlightRadarPlane?: (plane: FlightRadarPlane) => void;
  onClearFlightRadarSelection?: () => void;
  onFocusFlightRadarHub?: (lat: number, lon: number, label: string) => void;
  getFlightRadarPlanes?: (query?: string, limit?: number) => FlightRadarPlane[];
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
  { id: 'twilight', label: 'Twilight / Dämmerung', title: 'Darkened night & civil/nautical/astronomical Dämmerung glow' },
  { id: 'magneticOnly', label: 'Mag Only', title: 'Hide Earth surface and isolate magnetic flux' },
];

const TRAVEL_ALTITUDES: Array<{
  id: EyeAltitudePreset;
  label: string;
  title: string;
  agl: number;
}> = [
  { id: 'diver', label: 'Diver', title: 'Ocean depths seabed diver (~25 m above seafloor)', agl: 25 },
  { id: 'ground', label: 'Walk 0m', title: 'Ground surface walk (0 m AGL)', agl: 0 },
  { id: 'lighthouse', label: '1 km', title: '1 km Lighthouse lookout height', agl: 1000 },
  { id: 'airliner', label: '10 km', title: 'Commercial airliner altitude (10 km)', agl: 10000 },
  { id: 'stratos35km', label: '35 km', title: 'Felix Baumgartner Stratos jump height (35 km AGL)', agl: 35000 },
  { id: 'iss', label: 'ISS 400k', title: 'ISS orbital height (400 km)', agl: 400000 },
  { id: 'moon', label: 'Moon', title: 'Moon orbit height (~4,003 km AGL)', agl: NPC_MOON_AGL_M },
  { id: 'sun', label: 'Sun', title: 'Sun orbit height (~4,804 km AGL)', agl: NPC_SUN_AGL_M },
];

const MAG_PRESETS: Array<{ id: MagneticPresetId; label: string }> = [
  { id: 'twoRing', label: '2 Rings' },
  { id: 'equatorRing', label: '1 Equator' },
  { id: 'fourPoleDielectric', label: '4×90° Funnel' },
  { id: 'planeOfInertia', label: 'Big Apple' },
  { id: 'birkelandHelix', label: 'Birkeland' },
  { id: 'doubleTorusCell', label: 'Ferrocell' },
  { id: 'kobayashiOuterRing', label: 'Kobayashi Outer' },
];

const SURFACE_SWITCHES: Array<[keyof LayerToggles, string]> = [
  ['water', 'Water'],
  ['flatOceans', 'Flat Seas'],
  ['seasonalSnow', 'Snow'],
  ['graticule', 'Grid'],
  ['dayNight', 'Day/Night'],
  ['terminatorLine', 'Terminator Line'],
  ['altitudeSlice', 'Alt Slice'],
  ['faceted', 'Faceted'],
];

const LABEL_OPTIC_SWITCHES: Array<[keyof LayerToggles, string]> = [
  ['autoCullZoomLabels', 'Auto-Hide Zoomed Labels'],
  ['cityLabels', 'City Names'],
  ['historyNames', 'History Names'],
  ['peakLabels', 'Peak Names'],
  ['lidarLabels', 'LiDAR Sites'],
  ['trenchLabels', 'Trenches'],
  ['geoLabels', 'Regions'],
  ['sunTrack', 'Sun Track'],
  ['constellations', 'Constellations'],
  ['wanderingStars', 'Wandering Stars'],
  ['coffeeCup', 'Coffee Cup'],
  ['kobayashiOuter', 'Kobayashi 32 Lands'],
  ['antarcticaPins', 'Antarctica Stations'],
  ['legend', 'Legend'],
];

const TAB_TITLES: Record<BottomNavTab, string> = {
  views: 'Views, Lighthouse & Projection',
  inspect: 'Inspect Surface, Relief & Wireframe',
  layers: 'Flights, Yachts, Weather, Cables & ISS',
  flightRadar: 'Flight Radar · Live ADS-B & 24h Airline Wave',
  magnetism: 'Magnetism, Sub-Layers, Aurora & CERN',
  antiqueMaps: 'History · Antique Maps, World Pyramids & Cartography',
  sky: 'Sun & Moon · Sky, Eclipses, Analemma & TFE 24h',
  antarctica: 'Antarctica · 34 Research Stations & Polar 24h Sun',
  move: 'Compass Ring, Steuerungskugel XYZ & Pan',
  race: 'World Geography Race (~60s Sprint)',
};

const MIN_DIST = 15;
const MAX_DIST = 4500;
const LOG_SPAN = Math.log(MAX_DIST / MIN_DIST);

function formatAglShort(agl: number): string {
  if (agl >= 10000) return `${Math.round(agl / 1000).toLocaleString('en-US')} km`;
  if (agl >= 1000) {
    const km = agl / 1000;
    return `${km % 1 === 0 ? km.toFixed(0) : km.toFixed(1)} km`;
  }
  return `${Math.round(agl).toLocaleString('en-US')} m`;
}

export const IosBottomDock: React.FC<IosBottomDockProps> = ({
  visible,
  activeTab,
  drawerOpen,
  snap,
  flightHudOpen,
  yachtHudOpen,
  weatherPanelOpen,
  issHudOpen,
  kugelOpen,
  mainBarVisible,
  onSelectTab,
  onToggleDrawer,
  onToggleKugel,
  onToggleMainBar,
  onHideNavbar,
  onShowNavbar,
  onToggleMode,
  onToggleEyeView,
  onToggleEyeAltitudePreset,
  onToggleGlobe,
  onToggleFlip,
  onCameraPresetView,
  onGlobeBodyView,
  onSetWasdTarget,
  onSetAgl,
  onSetExaggeration,
  onSetBandStep,
  onSetMeshDetail,
  onSetAutoMeshLod,
  onSetWireframeColor,
  onSetLayer,
  onSetSubseaCableOptions,
  onInspectBottomCables,
  onToggleRuler,
  onFocusRingOfFire,
  onToggleFlightHud,
  onToggleYachtHud,
  onToggleWeatherPanel,
  onToggleIssHud,
  onToggleCockpitView,
  onToggleBowView,
  onToggleIssCupola,
  onSelectFlightRoute,
  onSelectYachtRoute,
  onSetIssTrailEnabled,
  onFocusIssOverview,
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
  onFocusHistoryLandmark,
  onSelectHistoryName,
  onFocusPyramid,
  onSetActiveDiversion,
  getMinimapCanvas,
  diversionHistorySignal,
  onStartRide,
  onStopRide,
  onToggleSunMoon,
  onToggleSecondSun,
  onSetTimeWarpSpeed,
  onSetTimePlayback,
  onJumpHours,
  onJumpYears,
  onSetYearDate,
  onStartCelestialMotion,
  onNow,
  onDayOfYear,
  onSeason,
  onAnalemmaPreset,
  onJumpToVitDPeak,
  onSetAnalemmaStepSpeed,
  onMoveAnalemmaLon,
  onSetAnalemmaForegroundLock,
  onSetAnalemmaEarthSpinDeg,
  onSetAnalemmaEarthSpinAuto,
  onViewConstellationHemisphere,
  onOpenTfeUnion,
  onActivateVisionDome,
  onJumpTfeCheckpoint,
  onSetDomeParams,
  onFocusWanderingStar,
  onToggleStripDaylight,
  skySubTabSignal,
  onFocusAntarcticaOverview,
  onSelectAntarcticaStation,
  onOpenAntarcticaDetails,
  onFocusKobayashiOverview,
  onSelectKobayashiLand,
  onSetCityPairStart,
  onAddCityPairStop,
  onJumpLunarPhase,
  onFocusMoonSky,
  onSetEclipseCauseMode,
  onTogglePolarBeam,
  onNudgeWasd,
  onVirtualKey,
  onSetZoomDistance,
  onZoomStep,
  onSetDiskRotationDeg,
  onRotateStep,
  onSetDiskFlipDeg,
  onFlipStep,
  onSetFlipAxis,
  onApplySphere,
  onOpenImpressum,
  onZenMode,
  isFullscreen,
  onToggleFullscreen,
  onStartRace,
  onFastSwapOrbit,
  onOpenContinentPicker,
  onStopRace,
  onSetRaceCameraMode,
  onSetRaceDifficulty,
  onSetRaceSteerAssist,
  onSetFlightRadarMode,
  onRefreshFlightRadar,
  onSetFlightRadarTrails,
  onFocusFlightRadarPlane,
  onClearFlightRadarSelection,
  onFocusFlightRadarHub,
  getFlightRadarPlanes,
}) => {
  const [wirePaletteOpen, setWirePaletteOpen] = useState(false);
  const [radarSearch, setRadarSearch] = useState('');
  const [antiqueSubView, setAntiqueSubView] = useState<'atlas' | 'names' | 'pyramids' | 'diversions' | 'cartography'>('atlas');
  const [historyNameKind, setHistoryNameKind] = useState<'all' | 'city' | 'country'>('all');
  const [historyNameQuery, setHistoryNameQuery] = useState('');
  const [pyramidFilter, setPyramidFilter] = useState<PyramidContinentFilter>('all');
  const [skySubTab, setSkySubTab] = useState<SkySubTab>('sky');
  const [antCountryFilter, setAntCountryFilter] = useState<'All' | AntarcticaStation['countryGroup']>('All');
  const [kobaBeltFilter, setKobaBeltFilter] = useState<'all' | 1 | 2>('all');

  useEffect(() => {
    if (skySubTabSignal) {
      setSkySubTab(skySubTabSignal.subTab);
    }
  }, [skySubTabSignal]);

  useEffect(() => {
    if (diversionHistorySignal && diversionHistorySignal > 0) {
      setAntiqueSubView('diversions');
    }
  }, [diversionHistorySignal]);
  const [openLayerDropdown, setOpenLayerDropdown] = useState<
    'flights' | 'yachts' | 'iss' | 'weather' | 'cables' | 'disasters' | null
  >(null);
  const [trayMinimized, setTrayMinimized] = useState(false);
  const [desktopSide, setDesktopSide] = useState<'left' | 'right'>('left');
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [fastShift, setFastShift] = useState(false);
  const keyDownTsRef = useRef<number>(0);
  const [selectedRaceTrack, setSelectedRaceTrack] = useState<RaceTrackId>(
    () => snap.race.trackId
  );
  const [selectedRaceSubMap, setSelectedRaceSubMap] = useState<Record<RaceTrackId, string>>({
    'tropics-bus': 'equator-tour',
    'emergency-flights': 'emergency-16-world-tour',
    'history-wonders': '10-wonders-grand',
    'pyramid-circuit': 'pyramid-global-tour',
    'analemma-africa': 'africa-analemma-plane',
    'eclipse-chase': 'eclipse-2027-luxor',
    'antarctica-circle': 'antarctica-665',
    'continent-circle': 'australia-circle',
    'subsea-trenches': 'pacific-7-trenches',
    'telecom-cables': 'seamewe-6',
    'yacht-current': 'jules-verne',
    'river-current': 'river-nile',
    'iss-orbit': 'iss-eurasia-pacific',
  });

  useEffect(() => {
    setTrayMinimized(false);
  }, [activeTab]);

  useEffect(() => {
    if (!visible || activeTab !== 'move') {
      if (activeKey) {
        onVirtualKey(activeKey, false);
        setActiveKey(null);
      }
      if (fastShift) {
        onVirtualKey('ShiftLeft', false);
        setFastShift(false);
      }
    }
  }, [visible, activeTab, activeKey, fastShift, onVirtualKey]);

  const blurOnDone = (e: React.SyntheticEvent<HTMLElement>) => {
    (e.currentTarget as HTMLElement).blur();
  };

  if (!visible) {
    return (
      <div
        className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-30 pointer-events-auto"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={(e) => {
            onShowNavbar();
            blurOnDone(e);
          }}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-1.5 rounded-xl bg-[#0a101d]/94 border border-sky-400/40 text-xs font-semibold text-slate-100 shadow-2xl hover:border-sky-300 cursor-pointer"
        >
          <Compass className="w-3.5 h-3.5 text-sky-300" />
          <span>Controls</span>
        </button>
      </div>
    );
  }

  const holdKey = (code: 'KeyW' | 'KeyA' | 'KeyS' | 'KeyD') => {
    keyDownTsRef.current = performance.now();
    setActiveKey(code);
    if (fastShift) onVirtualKey('ShiftLeft', true);
    onVirtualKey(code, true);
  };

  const releaseKey = (code: 'KeyW' | 'KeyA' | 'KeyS' | 'KeyD', allowNudge = false) => {
    const heldMs = performance.now() - keyDownTsRef.current;
    if (activeKey === code) {
      setActiveKey(null);
      onVirtualKey(code, false);
      if (allowNudge && heldMs < 190) {
        onNudgeWasd(code, fastShift);
      }
    } else {
      onVirtualKey(code, false);
    }
  };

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
  const activeBodyIsMoon = !snap.layers.sunTrack && snap.layers.moonTrack;
  const activeAnalemmaLon = Math.round(activeBodyIsMoon ? snap.moonLon : snap.sunLon);

  const localActive = snap.localGround.active;
  const effMinDist = localActive ? 15 : MIN_DIST;
  const effMaxDist = localActive ? 22000 : MAX_DIST;
  const effLogSpan = Math.log(effMaxDist / effMinDist);
  const clampedDist = Math.max(
    effMinDist,
    Math.min(effMaxDist, (localActive ? snap.localGround.eyeAglM : snap.camDist) || effMinDist)
  );
  const sliderVal = Math.round((Math.log(clampedDist / effMinDist) / effLogSpan) * 1000);
  const zoomInSliderVal = 1000 - sliderVal;
  const normFlipDeg = ((snap.flipDeg % 360) + 360) % 360;
  const isFlipped = normFlipDeg > 90 && normFlipDeg < 270;

  const handleZoomSlider = (val: number) => {
    const t = (1000 - val) / 1000;
    onSetZoomDistance(effMinDist * Math.exp(t * effLogSpan));
  };

  const activeLayersCount =
    Number(flightHudOpen || snap.layers.flightRoutes) +
    Number(snap.layers.flightRadar) +
    Number(yachtHudOpen || snap.layers.yachtRoutes) +
    Number(weatherPanelOpen || snap.layers.weatherClouds) +
    Number(snap.layers.subseaCables) +
    Number(issHudOpen || snap.layers.issOrbit) +
    Number(snap.layers.disasters);

  const activeMagPartsCount =
    Number(snap.layers.magDots) +
    Number(snap.layers.magLines) +
    Number(snap.layers.magRings) +
    Number(snap.layers.aurora) +
    Number(snap.layers.seaDots) +
    Number(snap.layers.seaLines);

  const navItems: Array<{
    id: BottomNavTab | 'places';
    label: string;
    active: boolean;
    badge?: string;
    accentClass: string;
    activeBgClass: string;
    renderIcon: (cls: string) => React.ReactNode;
  }> = [
    {
      id: 'race',
      label: 'Race',
      active: activeTab === 'race' || snap.race.active,
      badge: snap.race.active ? 'LIVE' : undefined,
      accentClass: 'text-amber-300',
      activeBgClass: 'bg-amber-500/25 border-amber-400/70 text-amber-100',
      renderIcon: (cls) => <Flag className={cls} />,
    },
    {
      id: 'views',
      label: 'Views',
      active: activeTab === 'views',
      accentClass: snap.eyeView ? 'text-emerald-300' : 'text-amber-300',
      activeBgClass: 'bg-amber-500/20 border-amber-400/60 text-amber-100',
      renderIcon: (cls) => <LighthouseIcon className={cls} />,
    },
    {
      id: 'inspect',
      label: 'Inspect',
      active: activeTab === 'inspect',
      accentClass: 'text-emerald-300',
      activeBgClass: 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100',
      renderIcon: (cls) => <Layers className={cls} />,
    },
    {
      id: 'layers',
      label: 'Layers',
      active: activeTab === 'layers',
      badge: activeLayersCount > 0 ? String(activeLayersCount) : undefined,
      accentClass: 'text-cyan-300',
      activeBgClass: 'bg-cyan-500/20 border-cyan-400/60 text-cyan-100',
      renderIcon: (cls) => <Orbit className={cls} />,
    },
    {
      id: 'flightRadar',
      label: 'Radar',
      active: activeTab === 'flightRadar' || snap.layers.flightRadar,
      badge: snap.layers.flightRadar
        ? snap.flightRadar.loading
          ? '…'
          : snap.flightRadar.count > 0
            ? String(snap.flightRadar.count)
            : 'ON'
        : undefined,
      accentClass: 'text-yellow-300',
      activeBgClass: 'bg-yellow-400/20 border-yellow-400/75 text-yellow-100',
      renderIcon: (cls) => <Plane className={cls} />,
    },
    {
      id: 'magnetism',
      label: 'Magnetism',
      active: activeTab === 'magnetism',
      badge: snap.magnetismEnabled && activeMagPartsCount > 0 ? String(activeMagPartsCount) : undefined,
      accentClass: snap.magnetismEnabled ? 'text-sky-300' : 'text-slate-400',
      activeBgClass: 'bg-sky-500/20 border-sky-400/60 text-sky-100',
      renderIcon: (cls) => <Magnet className={cls} />,
    },
    {
      id: 'antiqueMaps',
      label: 'History',
      active: activeTab === 'antiqueMaps',
      badge: snap.layers.historyMap || snap.layers.historyNames ? 'ON' : undefined,
      accentClass: snap.layers.historyMap || snap.layers.historyNames ? 'text-amber-300' : 'text-amber-200/80',
      activeBgClass: 'bg-amber-500/20 border-amber-400/60 text-amber-100',
      renderIcon: (cls) => <ScrollText className={cls} />,
    },
    {
      id: 'sky',
      label: 'Sun & Sky',
      active: activeTab === 'sky',
      badge:
        snap.lunarEclipseKind !== 'none'
          ? '☾'
          : snap.tfeUnionMode
            ? '24h'
            : snap.layers.constellations
              ? '★'
              : undefined,
      accentClass: 'text-amber-300',
      activeBgClass: 'bg-amber-500/20 border-amber-400/60 text-amber-100',
      renderIcon: (cls) => <Sun className={cls} />,
    },
    {
      id: 'antarctica',
      label: 'Antarctica',
      active: activeTab === 'antarctica',
      badge: snap.layers.antarcticaPins ? `${ANTARCTICA_STATIONS.length}` : undefined,
      accentClass: snap.layers.antarcticaPins ? 'text-cyan-300' : 'text-sky-200',
      activeBgClass: 'bg-cyan-500/20 border-cyan-400/60 text-cyan-100',
      renderIcon: (cls) => <Compass className={cls} />,
    },
    {
      id: 'move',
      label: 'Move',
      active: activeTab === 'move',
      accentClass: 'text-sky-300',
      activeBgClass: 'bg-sky-500/20 border-sky-400/60 text-sky-100',
      renderIcon: (cls) => <Gamepad2 className={cls} />,
    },
    {
      id: 'places',
      label: 'All Settings',
      active: drawerOpen,
      accentClass: 'text-indigo-300',
      activeBgClass: 'bg-indigo-500/25 border-indigo-400/65 text-indigo-100',
      renderIcon: (cls) => <SlidersHorizontal className={cls} />,
    },
  ];

  const handleNavTap = (id: BottomNavTab | 'places') => {
    if (id === 'places') {
      if (!drawerOpen && activeTab !== null) onSelectTab(null);
      onToggleDrawer();
      return;
    }
    onSelectTab(activeTab === id ? null : id);
  };

  return (
    <>
      {/* Desktop: Compact Side-Docked Options Drawer (keeps center viewport free) · Mobile: Compact Bottom Sheet */}
      {activeTab && (
        <section
          aria-label={TAB_TITLES[activeTab]}
          onPointerDown={(e) => e.stopPropagation()}
          className={`pointer-events-auto fixed z-30 flex flex-col bg-[#0a101d]/92 backdrop-blur-md border border-slate-400/25 rounded-2xl shadow-2xl overflow-hidden text-[11px] text-slate-200 left-2 right-2 bottom-[62px] ${
            trayMinimized ? '' : 'max-h-[36vh]'
          } md:bottom-auto md:w-[322px] lg:w-[344px] ${
            desktopSide === 'left' ? 'md:left-2.5 md:right-auto' : 'md:right-2.5 md:left-auto'
          } ${mainBarVisible ? 'md:top-[102px]' : 'md:top-3'} ${
            trayMinimized ? 'md:max-h-none' : 'md:max-h-[calc(100vh-166px)]'
          }`}
        >
          {/* Compact Tray Header with Side Switch (L/R), Minimize (−) and Close (×) */}
          <div className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 bg-slate-900/80 border-b border-slate-700/60 shrink-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="inline-block w-6 h-1 rounded-full bg-slate-500/70 shrink-0 md:hidden" />
              <span className="font-semibold text-slate-100 truncate text-[11px]">
                {TAB_TITLES[activeTab]}
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                title={desktopSide === 'left' ? 'Dock panel on right side' : 'Dock panel on left side'}
                aria-label="Switch panel side"
                onClick={(e) => {
                  setDesktopSide((s) => (s === 'left' ? 'right' : 'left'));
                  blurOnDone(e);
                }}
                className="hidden md:inline-flex items-center justify-center p-1 rounded-md bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-sky-300 cursor-pointer transition-colors"
              >
                {desktopSide === 'left' ? (
                  <PanelRight className="w-3 h-3" />
                ) : (
                  <PanelLeft className="w-3 h-3" />
                )}
              </button>
              <button
                type="button"
                title={trayMinimized ? 'Expand tray' : 'Minimize tray'}
                aria-label={trayMinimized ? 'Expand options panel' : 'Minimize options panel'}
                onClick={(e) => {
                  setTrayMinimized((p) => !p);
                  blurOnDone(e);
                }}
                className="p-1 rounded-md bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer transition-colors"
              >
                {trayMinimized ? <Maximize2 className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
              </button>
              <button
                type="button"
                title="Close panel"
                aria-label="Close options panel"
                onClick={(e) => {
                  onSelectTab(null);
                  blurOnDone(e);
                }}
                className="p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Compact Scrollable Body */}
          {!trayMinimized && (
          <div className="p-2 flex-1 min-h-0 overflow-y-auto drawer-scroll space-y-2">
            {/* ==================== TAB 1: VIEWS ==================== */}
            {activeTab === 'views' && (
              <>
                <div className="flex flex-wrap items-center gap-1">
                  {/* Prominent Lighthouse Moving (Green) vs Map View Toggle */}
                  <button
                    type="button"
                    aria-pressed={snap.eyeView}
                    title={
                      snap.eyeView
                        ? 'Lighthouse Moving POV is ON — click to switch back to Map view'
                        : 'Map view active — click to enter Lighthouse Moving POV'
                    }
                    onClick={(e) => {
                      onToggleEyeView();
                      blurOnDone(e);
                    }}
                    className={`inline-flex items-center gap-1 min-h-[30px] px-2 py-1 rounded-lg border text-[10.5px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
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
                    <span>{snap.eyeView ? 'Lighthouse · ON' : 'Map'}</span>
                  </button>

                  {TRAVEL_ALTITUDES.map((p) => {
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
                            : 'bg-slate-800/85 text-slate-200 border-slate-600/55 hover:border-amber-400/60'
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
                        <span>{p.label}</span>
                      </button>
                    );
                  })}

                  <span aria-hidden="true" className="hidden" />

                  {/* Globe / Disk Projection & Orientation */}
                  <button
                    type="button"
                    aria-pressed={snap.globeMode}
                    onClick={(e) => {
                      onToggleGlobe();
                      blurOnDone(e);
                    }}
                    className={`inline-flex items-center gap-1 min-h-[30px] px-2 py-1 rounded-lg border text-[10.5px] font-semibold whitespace-nowrap cursor-pointer ${
                      snap.globeMode
                        ? 'bg-sky-500 text-slate-950 border-sky-300'
                        : 'bg-slate-800/85 text-slate-200 border-slate-600/55 hover:border-sky-400'
                    }`}
                  >
                    <Globe2 className="w-3 h-3 shrink-0" />
                    <span>{snap.globeMode ? 'Earth plane view' : 'Globus view'}</span>
                  </button>

                  {!snap.globeMode && (
                    <button
                      type="button"
                      aria-pressed={isFlipped}
                      onClick={(e) => {
                        onToggleFlip();
                        blurOnDone(e);
                      }}
                      className={`inline-flex items-center gap-1 min-h-[30px] px-2 py-1 rounded-lg border text-[10.5px] font-semibold whitespace-nowrap cursor-pointer ${
                        isFlipped
                          ? 'bg-indigo-600/85 text-white border-indigo-400'
                          : 'bg-slate-800/85 text-slate-200 border-slate-600/55 hover:border-indigo-400'
                      }`}
                    >
                      <RefreshCw className="w-3 h-3 shrink-0" />
                      <span>Flip Seabed</span>
                    </button>
                  )}

                  {snap.globeMode ? (
                    <>
                      <button
                        type="button"
                        onClick={(e) => {
                          onGlobeBodyView('sun');
                          blurOnDone(e);
                        }}
                        className="min-h-[30px] px-2 py-1 rounded-lg border text-[10.5px] font-medium bg-slate-800/85 text-amber-200 border-slate-600/55 hover:border-amber-400 cursor-pointer"
                      >
                        Sun View
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          onGlobeBodyView('moon');
                          blurOnDone(e);
                        }}
                        className="min-h-[30px] px-2 py-1 rounded-lg border text-[10.5px] font-medium bg-slate-800/85 text-indigo-200 border-slate-600/55 hover:border-indigo-400 cursor-pointer"
                      >
                        Moon View
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          onCameraPresetView('top');
                          blurOnDone(e);
                        }}
                        className="min-h-[30px] px-2 py-1 rounded-lg border text-[10.5px] font-medium bg-slate-800/85 text-slate-200 border-slate-600/55 hover:border-sky-400 cursor-pointer"
                      >
                        Top
                      </button>
                    </>
                  ) : (
                    (['top', 'tilt', 'edge'] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={(e) => {
                          onCameraPresetView(v);
                          blurOnDone(e);
                        }}
                        className="min-h-[30px] px-2 py-1 rounded-lg border text-[10.5px] font-medium bg-slate-800/85 text-slate-200 border-slate-600/55 hover:border-amber-400 capitalize cursor-pointer"
                      >
                        {v}
                      </button>
                    ))
                  )}
                </div>

                {/* Flat Sea & Ocean Surface Tabs */}
                <div className="flex flex-wrap items-center gap-1 pt-1.5 border-t border-slate-700/50">
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-cyan-300 mr-1 whitespace-nowrap">
                    <Waves className="w-3.5 h-3.5 shrink-0" />
                    Flat Sea:
                  </span>
                  {(
                    [
                      {
                        id: 'flat-water',
                        label: 'Flat Sea · Water',
                        title: 'Level 0 m flat ocean surface with water shading',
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
                        title: 'Level 0 m flat ocean shelf without water tint',
                        active:
                          snap.mode !== 'bathymetry' &&
                          snap.layers.flatOceans &&
                          !snap.layers.water,
                        onSelect: () => {
                          if (snap.mode === 'bathymetry') onToggleMode('terrain');
                          onSetLayer('flatOceans', true);
                          onSetLayer('water', false);
                        },
                      },
                      {
                        id: 'relief-water',
                        label: '3D Ocean · Water',
                        title: 'Natural 3D ocean depths & trenches beneath water',
                        active:
                          snap.mode !== 'bathymetry' &&
                          !snap.layers.flatOceans &&
                          snap.layers.water,
                        onSelect: () => {
                          if (snap.mode === 'bathymetry') onToggleMode('terrain');
                          onSetLayer('flatOceans', false);
                          onSetLayer('water', true);
                        },
                      },
                      {
                        id: 'drained-seabed',
                        label: 'Drained Seabed',
                        title: 'Remove ocean water to inspect bare 3D trenches from above',
                        active:
                          snap.mode !== 'bathymetry' &&
                          !snap.layers.flatOceans &&
                          !snap.layers.water,
                        onSelect: () => {
                          if (snap.mode === 'bathymetry') onToggleMode('terrain');
                          onSetLayer('flatOceans', false);
                          onSetLayer('water', false);
                        },
                      },
                      {
                        id: 'bathy-flip',
                        label: 'Sea Depths Flip',
                        title: 'Bathymetry ridge & deep-trench underside view',
                        active: snap.mode === 'bathymetry',
                        onSelect: () => onToggleMode('bathymetry'),
                      },
                    ] as const
                  ).map((seaTab) => (
                    <button
                      key={seaTab.id}
                      type="button"
                      aria-pressed={seaTab.active}
                      title={seaTab.title}
                      onClick={(e) => {
                        seaTab.onSelect();
                        blurOnDone(e);
                      }}
                      className={`inline-flex items-center gap-1 min-h-[28px] px-2 py-0.5 rounded-lg border text-[10px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        seaTab.active
                          ? seaTab.id === 'bathy-flip'
                            ? 'bg-indigo-500 text-white border-indigo-300'
                            : 'bg-cyan-500 text-slate-950 border-cyan-300'
                          : 'bg-slate-800/85 text-slate-200 border-slate-600/55 hover:border-cyan-400/60'
                      }`}
                    >
                      <span>{seaTab.label}</span>
                    </button>
                  ))}

                  <label
                    title="Show or hide City Names on Map & Orbit views (hidden in Lighthouse View)"
                    className={`inline-flex items-center gap-1 min-h-[28px] px-2 py-0.5 rounded-lg border text-[10px] font-semibold cursor-pointer select-none whitespace-nowrap transition-colors ${
                      snap.layers.cityLabels
                        ? 'bg-sky-500/20 border-sky-400/75 text-sky-100'
                        : 'bg-slate-900/80 border-slate-700/60 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={snap.layers.cityLabels}
                      onChange={(e) => onSetLayer('cityLabels', e.target.checked)}
                      className="accent-sky-400 rounded cursor-pointer"
                    />
                    <span>City Names</span>
                  </label>
                </div>

                {/* Footer Row: WASD Target + Eye Altitude AGL Slider */}
                <div className="grid grid-cols-1 gap-2 pt-1.5 border-t border-slate-700/50 items-center">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] text-slate-300 font-medium">WASD / Arrow Target</span>
                    <div className="inline-flex rounded-lg bg-slate-900/90 border border-slate-700/60 p-0.5 gap-1">
                      <button
                        type="button"
                        onClick={() => onSetWasdTarget('lighthouse')}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                          snap.wasdTarget === 'lighthouse'
                            ? 'bg-emerald-500 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        Lighthouse NPC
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

                  <div className="flex items-center gap-2">
                    <span className="text-[10.5px] text-slate-300 whitespace-nowrap shrink-0">
                      Eye Height AGL
                    </span>
                    <input
                      type="range"
                      aria-label="Lighthouse Eye Altitude AGL"
                      min={0}
                      max={1000}
                      step={1}
                      value={aglToSliderValue(snap.agl)}
                      onChange={(e) => onSetAgl(sliderValueToAgl(Number(e.target.value)))}
                      onPointerUp={blurOnDone}
                      className="w-full accent-amber-400 h-1.5 cursor-pointer"
                    />
                    <span className="font-mono-tabular text-[10.5px] text-amber-300 font-semibold min-w-[48px] text-right shrink-0">
                      {formatAglShort(snap.agl)}
                    </span>
                  </div>
                </div>
              </>
            )}

            {/* ==================== TAB 2: INSPECT ==================== */}
            {activeTab === 'inspect' && (
              <>
                <div className="flex flex-wrap items-center gap-1">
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
                        className={`min-h-[28px] px-2 py-0.5 rounded-lg border text-[10.5px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                          active
                            ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow'
                            : 'bg-slate-800/85 text-slate-200 border-slate-600/55 hover:border-emerald-400/70'
                        }`}
                      >
                        {m.label}
                      </button>
                    );

                    if (m.id === 'infrared') {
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
                            className={`min-h-[28px] px-2 py-0.5 rounded-lg border text-[10.5px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                              snap.layers.sunTrack
                                ? 'bg-amber-500 text-slate-950 border-amber-300 shadow'
                                : 'bg-slate-800/85 text-amber-200 border-amber-500/40 hover:border-amber-400'
                            }`}
                          >
                            Analemma
                          </button>
                        </React.Fragment>
                      );
                    }
                    return btn;
                  })}
                </div>

                {/* Relief, Wireframe & Mesh Detail */}
                <div className="grid grid-cols-1 gap-2 pt-1.5 border-t border-slate-700/50 items-center">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-300 whitespace-nowrap shrink-0">
                      Exaggeration
                    </span>
                    <input
                      type="range"
                      aria-label="Vertical relief exaggeration"
                      min={10}
                      max={500}
                      value={snap.exaggeration}
                      onChange={(e) => onSetExaggeration(Number(e.target.value))}
                      onPointerUp={blurOnDone}
                      className="w-full accent-amber-400 h-2 cursor-pointer"
                    />
                    <span className="font-mono-tabular text-amber-300 font-semibold min-w-[38px] text-right">
                      {snap.exaggeration}×
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={snap.layers.wireframe}
                      onClick={(e) => {
                        onSetLayer('wireframe', !snap.layers.wireframe);
                        blurOnDone(e);
                      }}
                      className={`inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer ${
                        snap.layers.wireframe
                          ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                          : 'bg-slate-800/85 border-slate-600/55 text-slate-300'
                      }`}
                    >
                      <Grid3x3 className="w-3.5 h-3.5" />
                      Wireframe {snap.layers.wireframe ? 'On' : 'Off'}
                    </button>

                    <button
                      type="button"
                      aria-expanded={wirePaletteOpen}
                      onClick={(e) => {
                        setWirePaletteOpen((p) => !p);
                        blurOnDone(e);
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[34px] px-2 py-1 rounded-lg bg-slate-800/90 border border-slate-600/60 hover:border-sky-400 cursor-pointer text-[10.5px]"
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-sm border border-slate-400/70 inline-block"
                        style={{ backgroundColor: snap.wireframeColor }}
                      />
                      <span>Color</span>
                    </button>

                    <div className="flex items-center gap-1 ml-auto">
                      <span className="text-[10.5px] text-slate-400">Mesh:</span>
                      <button
                        type="button"
                        aria-pressed={snap.autoMeshLod}
                        title="Automatically increase terrain mesh triangles as you zoom in"
                        onClick={() => onSetAutoMeshLod(!snap.autoMeshLod)}
                        className={`px-1.5 py-1 rounded text-[10px] font-semibold border cursor-pointer ${
                          snap.autoMeshLod
                            ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                            : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-emerald-400'
                        }`}
                      >
                        Auto
                      </button>
                      {[512, 1024, 1536, 2048].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => onSetMeshDetail(d)}
                          className={`px-1.5 py-1 rounded text-[10px] font-mono-tabular border cursor-pointer ${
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

                  {/* Quick Surface & City Label Checkboxes */}
                  <div className="flex flex-wrap items-center gap-1">
                    <label
                      title="Show or hide City Names on Map & Orbit views"
                      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer select-none transition-colors ${
                        snap.layers.cityLabels
                          ? 'bg-sky-500/25 border-sky-400/80 text-sky-100'
                          : 'bg-slate-900/80 border-slate-700/60 text-slate-300 hover:text-white'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={snap.layers.cityLabels}
                        onChange={(e) => onSetLayer('cityLabels', e.target.checked)}
                        className="accent-sky-400 rounded cursor-pointer"
                      />
                      <span>City Names</span>
                    </label>
                    {SURFACE_SWITCHES.map(([k, lbl]) => (
                      <button
                        key={k}
                        type="button"
                        aria-pressed={snap.layers[k]}
                        onClick={() => onSetLayer(k, !snap.layers[k])}
                        className={`px-2 py-1 rounded-lg border text-[10.5px] font-medium cursor-pointer transition-colors ${
                          snap.layers[k]
                            ? 'bg-sky-500/25 border-sky-400/75 text-sky-100'
                            : 'bg-slate-900/75 border-slate-700/60 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                    {!snap.globeMode && (
                      <button
                        type="button"
                        aria-pressed={isFlipped}
                        onClick={() => onToggleFlip()}
                        className={`px-2 py-1 rounded-lg border text-[10.5px] font-medium cursor-pointer transition-colors ${
                          isFlipped
                            ? 'bg-indigo-500/35 border-indigo-400 text-indigo-100'
                            : 'bg-slate-900/75 border-slate-700/60 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        Flip Seabed
                      </button>
                    )}
                  </div>
                </div>

                {wirePaletteOpen && (
                  <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl bg-slate-950/85 border border-slate-700/60">
                    <span className="text-[10.5px] text-slate-400 mr-1">Mesh Color:</span>
                    {WIREFRAME_COLOR_SWATCHES.map((sw) => {
                      const selected = snap.wireframeColor.toLowerCase() === sw.hex.toLowerCase();
                      return (
                        <button
                          key={sw.hex}
                          type="button"
                          title={sw.label}
                          onClick={(e) => {
                            if (!snap.layers.wireframe) onSetLayer('wireframe', true);
                            onSetWireframeColor(sw.hex);
                            blurOnDone(e);
                          }}
                          style={{ backgroundColor: sw.hex }}
                          className={`w-7 h-6 rounded border cursor-pointer ${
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
                      className="w-8 h-6 rounded border border-slate-600/70 bg-transparent cursor-pointer p-0"
                    />
                  </div>
                )}

                {snap.mode === 'infrared' && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-700/40">
                    <span className="text-[11px] text-amber-200 font-medium">Infrared Band Step:</span>
                    {[250, 500, 1000, 2000].map((step) => (
                      <button
                        key={step}
                        type="button"
                        onClick={() => onSetBandStep(step)}
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-mono-tabular border cursor-pointer ${
                          snap.bandStep === step
                            ? 'bg-amber-500 text-slate-950 border-amber-300 font-semibold'
                            : 'bg-slate-800 text-slate-300 border-slate-700'
                        }`}
                      >
                        {step} m
                      </button>
                    ))}
                  </div>
                )}
                {/* NPC Sun Shadow & Vitamin D Production Monitor */}
                <div className="p-2 rounded-xl bg-slate-900/75 border border-slate-700/60 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[10.5px]">
                    <span className="font-semibold text-slate-100 inline-flex items-center gap-1">
                      <Sun className="w-3.5 h-3.5 text-amber-300" />
                      NPC Shadow &amp; Vitamin D
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold font-mono-tabular ${
                        snap.obsSunAlt <= 0.1
                          ? 'bg-slate-800 text-slate-300'
                          : snap.vitDActive
                            ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/50'
                            : 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                      }`}
                    >
                      {snap.obsSunAlt <= 0.1
                        ? 'Night · 0%'
                        : snap.vitDActive
                          ? `Vit-D ON · ${snap.vitDRatePct}%`
                          : 'Shadow > NPC · No Vit-D'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular text-slate-300">
                    <span>
                      Shadow:{' '}
                      <strong className={snap.vitDActive ? 'text-emerald-300' : 'text-amber-300'}>
                        {snap.obsSunAlt <= 0.1 ? 'Night' : `${snap.obsShadowRatio.toFixed(2)}× NPC`}
                      </strong>
                    </span>
                    <span>Sun Alt: {snap.obsSunAlt.toFixed(1)}°</span>
                  </div>

                  <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        snap.vitDActive ? 'bg-emerald-400' : 'bg-amber-400/80'
                      }`}
                      style={{
                        width: `${
                          snap.obsSunAlt <= 0.1
                            ? 0
                            : Math.max(8, Math.min(100, Math.round((1 / Math.max(0.25, snap.obsShadowRatio)) * 50)))
                        }%`,
                      }}
                    />
                  </div>
                  <div className="text-[9.5px] text-slate-400 leading-tight">
                    Rule: UV-B synthesis starts when sun ≥ 45° (shadow ≤ 1.0× tower height).{' '}
                    <span className="text-slate-300">{snap.vitDWindowLabel}</span>
                  </div>

                  {onJumpToVitDPeak && (
                    <div className="grid grid-cols-2 gap-1 pt-0.5">
                      <button
                        type="button"
                        onClick={() => onJumpToVitDPeak('localNoon')}
                        className="px-2 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/60 text-emerald-100 text-[10px] font-semibold cursor-pointer"
                      >
                        Fast Vit-D Noon
                      </button>
                      <button
                        type="button"
                        onClick={() => onJumpToVitDPeak('summerNoon')}
                        className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/60 text-amber-100 text-[10px] font-semibold cursor-pointer"
                      >
                        Summer Peak Sun
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* ==================== TAB 3: LAYERS (CRAFT, WEATHER, CABLES & LABELS) ==================== */}
            {activeTab === 'layers' && (
              <>
                <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1">
                      {/* Unified Flights Button + Dropdown */}
                      <div
                        className={`inline-flex items-stretch rounded-lg border overflow-hidden ${
                          flightHudOpen || snap.layers.flightRoutes
                            ? 'border-sky-300 bg-sky-500 text-slate-950'
                            : 'border-slate-600/60 bg-slate-800/85 text-sky-200'
                        }`}
                      >
                        <button
                          type="button"
                          aria-pressed={flightHudOpen || snap.layers.flightRoutes}
                          onClick={onToggleFlightHud}
                          className="inline-flex items-center gap-1 min-h-[30px] pl-2 pr-1.5 py-0.5 text-[10.5px] font-semibold cursor-pointer"
                        >
                          <Plane className="w-3 h-3" />
                          <span>Flights</span>
                          {snap.flight.cockpitView && (
                            <span className="text-[9.5px] opacity-80">· Cockpit</span>
                          )}
                        </button>
                        <button
                          type="button"
                          title="Flights options, Cockpit View & ISS Route View"
                          aria-expanded={openLayerDropdown === 'flights'}
                          onClick={() =>
                            setOpenLayerDropdown((p) => (p === 'flights' ? null : 'flights'))
                          }
                          className={`px-2 flex items-center border-l cursor-pointer ${
                            flightHudOpen || snap.layers.flightRoutes
                              ? 'border-slate-950/20 hover:bg-sky-400'
                              : 'border-slate-700/70 hover:bg-slate-700/70'
                          }`}
                        >
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform ${
                              openLayerDropdown === 'flights' ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      </div>

                      {/* Quick Yellow-Plane Live Radar Toggle */}
                      <button
                        type="button"
                        aria-pressed={snap.layers.flightRadar}
                        onClick={() => onSetLayer('flightRadar', !snap.layers.flightRadar)}
                        className={`inline-flex items-center gap-1 min-h-[30px] px-2 py-0.5 rounded-lg border text-[10.5px] font-semibold cursor-pointer ${
                          snap.layers.flightRadar
                            ? 'border-yellow-300 bg-yellow-400 text-slate-950'
                            : 'border-slate-600/60 bg-slate-800/85 text-yellow-200 hover:border-yellow-400/60'
                        }`}
                      >
                        <Plane className="w-3 h-3" />
                        <span>Radar {snap.layers.flightRadar ? `(${snap.flightRadar.count})` : ''}</span>
                      </button>

                      {/* Unified Yachts Button + Dropdown (replaces redundant Yacht + Bow Ride pair) */}
                      <div
                        className={`inline-flex items-stretch rounded-lg border overflow-hidden ${
                          yachtHudOpen || snap.layers.yachtRoutes
                            ? 'border-teal-300 bg-teal-500 text-slate-950'
                            : 'border-slate-600/60 bg-slate-800/85 text-teal-200'
                        }`}
                      >
                        <button
                          type="button"
                          aria-pressed={yachtHudOpen || snap.layers.yachtRoutes}
                          onClick={onToggleYachtHud}
                          className="inline-flex items-center gap-1 min-h-[30px] pl-2 pr-1.5 py-0.5 text-[10.5px] font-semibold cursor-pointer"
                        >
                          <Anchor className="w-3 h-3" />
                          <span>Yachts</span>
                          {snap.yacht.bowView && (
                            <span className="text-[9.5px] opacity-80">· Bow</span>
                          )}
                        </button>
                        <button
                          type="button"
                          title="Yacht route options, Bow Ride checkbox & ISS Route View"
                          aria-expanded={openLayerDropdown === 'yachts'}
                          onClick={() =>
                            setOpenLayerDropdown((p) => (p === 'yachts' ? null : 'yachts'))
                          }
                          className={`px-1.5 flex items-center border-l cursor-pointer ${
                            yachtHudOpen || snap.layers.yachtRoutes
                              ? 'border-slate-950/20 hover:bg-teal-400'
                              : 'border-slate-700/70 hover:bg-slate-700/70'
                          }`}
                        >
                          <ChevronDown
                            className={`w-3 h-3 transition-transform ${
                              openLayerDropdown === 'yachts' ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      </div>

                      {/* Unified ISS Button + Dropdown */}
                      <div
                        className={`inline-flex items-stretch rounded-lg border overflow-hidden ${
                          issHudOpen || snap.layers.issOrbit
                            ? 'border-cyan-200 bg-cyan-400 text-slate-950'
                            : 'border-slate-600/60 bg-slate-800/85 text-cyan-200'
                        }`}
                      >
                        <button
                          type="button"
                          aria-pressed={issHudOpen || snap.layers.issOrbit}
                          onClick={onToggleIssHud}
                          className="inline-flex items-center gap-1 min-h-[30px] pl-2 pr-1.5 py-0.5 text-[10.5px] font-semibold cursor-pointer"
                        >
                          <Orbit className="w-3 h-3" />
                          <span>ISS</span>
                          {snap.iss.cockpitView && (
                            <span className="text-[9.5px] opacity-80">· Cupola</span>
                          )}
                        </button>
                        <button
                          type="button"
                          title="ISS Cupola checkbox, Orbit Trail & ISS Orbit View"
                          aria-expanded={openLayerDropdown === 'iss'}
                          onClick={() =>
                            setOpenLayerDropdown((p) => (p === 'iss' ? null : 'iss'))
                          }
                          className={`px-1.5 flex items-center border-l cursor-pointer ${
                            issHudOpen || snap.layers.issOrbit
                              ? 'border-slate-950/20 hover:bg-cyan-300'
                              : 'border-slate-700/70 hover:bg-slate-700/70'
                          }`}
                        >
                          <ChevronDown
                            className={`w-3 h-3 transition-transform ${
                              openLayerDropdown === 'iss' ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      </div>

                      {/* Unified Cables Button + Dropdown */}
                      <div
                        className={`inline-flex items-stretch rounded-lg border overflow-hidden ${
                          snap.layers.subseaCables
                            ? 'border-sky-200 bg-sky-400 text-slate-950'
                            : 'border-slate-600/60 bg-slate-800/85 text-sky-200'
                        }`}
                      >
                        <button
                          type="button"
                          aria-pressed={snap.layers.subseaCables}
                          onClick={() => onSetLayer('subseaCables', !snap.layers.subseaCables)}
                          className="inline-flex items-center gap-1 min-h-[30px] pl-2 pr-1.5 py-0.5 text-[10.5px] font-semibold cursor-pointer"
                        >
                          <Cable className="w-3 h-3" />
                          <span>Cables</span>
                        </button>
                        <button
                          type="button"
                          title="Subsea cable seabed options & ISS Cable View"
                          aria-expanded={openLayerDropdown === 'cables'}
                          onClick={() =>
                            setOpenLayerDropdown((p) => (p === 'cables' ? null : 'cables'))
                          }
                          className={`px-1.5 flex items-center border-l cursor-pointer ${
                            snap.layers.subseaCables
                              ? 'border-slate-950/20 hover:bg-sky-300'
                              : 'border-slate-700/70 hover:bg-slate-700/70'
                          }`}
                        >
                          <ChevronDown
                            className={`w-3 h-3 transition-transform ${
                              openLayerDropdown === 'cables' ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      </div>

                      {/* Unified Weather 3D Button + Dropdown */}
                      <div
                        className={`inline-flex items-stretch rounded-lg border overflow-hidden ${
                          weatherPanelOpen || snap.layers.weatherClouds
                            ? 'border-cyan-300 bg-cyan-500 text-slate-950'
                            : 'border-slate-600/60 bg-slate-800/85 text-cyan-200'
                        }`}
                      >
                        <button
                          type="button"
                          aria-pressed={weatherPanelOpen || snap.layers.weatherClouds}
                          onClick={onToggleWeatherPanel}
                          className="inline-flex items-center gap-1 min-h-[30px] pl-2 pr-1.5 py-0.5 text-[10.5px] font-semibold cursor-pointer"
                        >
                          <Cloud className="w-3 h-3" />
                          <span>Weather</span>
                        </button>
                        <button
                          type="button"
                          title="Weather options & ISS Weather View"
                          aria-expanded={openLayerDropdown === 'weather'}
                          onClick={() =>
                            setOpenLayerDropdown((p) => (p === 'weather' ? null : 'weather'))
                          }
                          className={`px-1.5 flex items-center border-l cursor-pointer ${
                            weatherPanelOpen || snap.layers.weatherClouds
                              ? 'border-slate-950/20 hover:bg-cyan-400'
                              : 'border-slate-700/70 hover:bg-slate-700/70'
                          }`}
                        >
                          <ChevronDown
                            className={`w-3 h-3 transition-transform ${
                              openLayerDropdown === 'weather' ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      </div>

                      {/* Unified Quakes & Volcanoes Button + Dropdown */}
                      <div
                        className={`inline-flex items-stretch rounded-lg border overflow-hidden ${
                          snap.layers.disasters
                            ? 'border-orange-300 bg-orange-500 text-slate-950'
                            : 'border-slate-600/60 bg-slate-800/85 text-orange-200'
                        }`}
                      >
                        <button
                          type="button"
                          aria-pressed={snap.layers.disasters}
                          onClick={() => onSetLayer('disasters', !snap.layers.disasters)}
                          className="inline-flex items-center gap-1 min-h-[30px] pl-2 pr-1.5 py-0.5 text-[10.5px] font-semibold cursor-pointer"
                        >
                          <Flame className="w-3 h-3" />
                          <span>Quakes</span>
                        </button>
                        <button
                          type="button"
                          title="Quakes options & ISS Tectonic View"
                          aria-expanded={openLayerDropdown === 'disasters'}
                          onClick={() =>
                            setOpenLayerDropdown((p) => (p === 'disasters' ? null : 'disasters'))
                          }
                          className={`px-1.5 flex items-center border-l cursor-pointer ${
                            snap.layers.disasters
                              ? 'border-slate-950/20 hover:bg-orange-400'
                              : 'border-slate-700/70 hover:bg-slate-700/70'
                          }`}
                        >
                          <ChevronDown
                            className={`w-3 h-3 transition-transform ${
                              openLayerDropdown === 'disasters' ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={onToggleRuler}
                        className={`inline-flex items-center gap-1 min-h-[30px] px-2 py-0.5 rounded-lg border text-[10.5px] font-semibold cursor-pointer ${
                          snap.ruler.active
                            ? 'bg-teal-500 text-slate-950 border-teal-300'
                            : 'bg-slate-900/80 border-slate-700/60 text-teal-200 hover:border-teal-400'
                        }`}
                      >
                        <Ruler className="w-3 h-3" />
                        <span>Ruler</span>
                      </button>

                      <label
                        title="Show or hide City Names on Map & Orbit views"
                        className={`inline-flex items-center gap-1 min-h-[30px] px-2 py-0.5 rounded-lg border text-[10.5px] font-semibold cursor-pointer select-none ${
                          snap.layers.cityLabels
                            ? 'bg-sky-500/20 border-sky-400/75 text-sky-100'
                            : 'bg-slate-900/80 border-slate-700/60 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={snap.layers.cityLabels}
                          onChange={(e) => onSetLayer('cityLabels', e.target.checked)}
                          className="accent-sky-400 rounded cursor-pointer"
                        />
                        <span>City Names</span>
                      </label>
                    </div>

                    {/* Expanded Layer Dropdown Panel with Checkboxes + ISS Tilted Route Overview */}
                    {openLayerDropdown === 'flights' && (
                      <div className="flex flex-wrap items-center gap-2 p-2 rounded-xl bg-slate-950/85 border border-sky-400/40 text-[11px]">
                        <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700/60 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={snap.flight.cockpitView}
                            onChange={() => onToggleCockpitView()}
                            className="accent-sky-400 rounded cursor-pointer"
                          />
                          <span className="font-semibold text-sky-100">Cockpit View</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => onFocusIssOverview('flights')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/60 text-amber-100 font-semibold cursor-pointer"
                        >
                          <Orbit className="w-3.5 h-3.5 text-amber-300" />
                          ISS Flight Route View
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAntiqueSubView('diversions');
                            onSelectTab('antiqueMaps');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/60 text-rose-100 font-semibold cursor-pointer"
                        >
                          <Plane className="w-3.5 h-3.5 text-rose-300" />
                          Planned vs Diverted ({EMERGENCY_DIVERSION_CASES.length})
                        </button>
                        <select
                          aria-label="Flight route selection"
                          value={snap.flight.activeRouteId}
                          onChange={(e) => {
                            if (!snap.layers.flightRoutes) onSetLayer('flightRoutes', true);
                            onSelectFlightRoute(e.target.value);
                          }}
                          className="w-full min-w-0 bg-slate-900 text-slate-100 border border-slate-600/60 rounded-lg px-2 py-1 text-[10.5px] cursor-pointer"
                        >
                          {COMMERCIAL_FLIGHTS.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.code} — {r.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {openLayerDropdown === 'yachts' && (
                      <div className="flex flex-wrap items-center gap-2 p-2 rounded-xl bg-slate-950/85 border border-teal-400/40 text-[11px]">
                        <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700/60 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={snap.yacht.bowView}
                            onChange={() => onToggleBowView()}
                            className="accent-teal-400 rounded cursor-pointer"
                          />
                          <span className="font-semibold text-teal-100">Bow Ride View</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => onFocusIssOverview('yachts')}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/60 text-amber-100 font-semibold cursor-pointer"
                        >
                          <Orbit className="w-3.5 h-3.5 text-amber-300" />
                          ISS Yacht Route View
                        </button>
                        <select
                          aria-label="Yacht route selection"
                          value={snap.yacht.activeRouteId}
                          onChange={(e) => {
                            if (!snap.layers.yachtRoutes) onSetLayer('yachtRoutes', true);
                            onSelectYachtRoute(e.target.value);
                          }}
                          className="w-full min-w-0 bg-slate-900 text-slate-100 border border-slate-600/60 rounded-lg px-2 py-1 text-[10.5px] cursor-pointer"
                        >
                          {WORLD_RECORD_YACHTS.map((y) => (
                            <option key={y.id} value={y.id}>
                              {y.code} — {y.name} ({y.recordTime})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {openLayerDropdown === 'iss' && (
                      <div className="flex flex-wrap items-center gap-2 p-2 rounded-xl bg-slate-950/85 border border-cyan-400/40 text-[11px]">
                        <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700/60 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={snap.iss.cockpitView}
                            onChange={() => onToggleIssCupola()}
                            className="accent-cyan-400 rounded cursor-pointer"
                          />
                          <span className="font-semibold text-cyan-100">Cupola Window View</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700/60 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={snap.iss.trailEnabled}
                            onChange={(e) => onSetIssTrailEnabled(e.target.checked)}
                            className="accent-cyan-400 rounded cursor-pointer"
                          />
                          <span className="font-semibold text-slate-200">Trail Lines</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => onFocusIssOverview('iss')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/60 text-amber-100 font-semibold cursor-pointer"
                        >
                          <Orbit className="w-3.5 h-3.5 text-amber-300" />
                          ISS Orbit Tilted View
                        </button>
                      </div>
                    )}

                    {openLayerDropdown === 'cables' && (
                      <div className="flex flex-wrap items-center gap-2 p-2 rounded-xl bg-slate-950/85 border border-sky-400/40 text-[11px]">
                        <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700/60 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={snap.cables.seabedMode}
                            onChange={(e) => {
                              if (!snap.layers.subseaCables) onSetLayer('subseaCables', true);
                              onSetSubseaCableOptions({ seabedMode: e.target.checked });
                            }}
                            className="accent-sky-400 rounded cursor-pointer"
                          />
                          <span className="font-semibold text-sky-100">Seabed Trace</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700/60 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={snap.cables.showPulses}
                            onChange={(e) => {
                              if (!snap.layers.subseaCables) onSetLayer('subseaCables', true);
                              onSetSubseaCableOptions({ showPulses: e.target.checked });
                            }}
                            className="accent-cyan-400 rounded cursor-pointer"
                          />
                          <span className="font-semibold text-slate-200">Data Pulses</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => onFocusIssOverview('cables')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/60 text-amber-100 font-semibold cursor-pointer"
                        >
                          <Orbit className="w-3.5 h-3.5 text-amber-300" />
                          ISS Cables View
                        </button>
                        <button
                          type="button"
                          onClick={onInspectBottomCables}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-500/25 hover:bg-purple-500/40 border border-purple-400/60 text-purple-100 font-semibold cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Bottom Seabed View
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            onStartRace('telecom-cables', 'aus-nz-cable-ring');
                            onSelectTab(null);
                            blurOnDone(e);
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/60 text-cyan-100 font-semibold cursor-pointer"
                        >
                          <Flag className="w-3.5 h-3.5 text-cyan-300" />
                          Aus–NZ Cable Race
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            onStartRace('telecom-cables', 'greenland-north-atlantic-cables');
                            onSelectTab(null);
                            blurOnDone(e);
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/60 text-emerald-100 font-semibold cursor-pointer"
                        >
                          <Flag className="w-3.5 h-3.5 text-emerald-300" />
                          Arctic Cable Race
                        </button>
                      </div>
                    )}

                    {openLayerDropdown === 'weather' && (
                      <div className="flex flex-wrap items-center gap-2 p-2 rounded-xl bg-slate-950/85 border border-cyan-400/40 text-[11px]">
                        <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700/60 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={snap.layers.weatherClouds}
                            onChange={(e) => onSetLayer('weatherClouds', e.target.checked)}
                            className="accent-cyan-400 rounded cursor-pointer"
                          />
                          <span className="font-semibold text-cyan-100">3D Clouds &amp; Wind</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => onFocusIssOverview('weather')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/60 text-amber-100 font-semibold cursor-pointer"
                        >
                          <Orbit className="w-3.5 h-3.5 text-amber-300" />
                          ISS Weather View
                        </button>
                      </div>
                    )}

                    {openLayerDropdown === 'disasters' && (
                      <div className="flex flex-wrap items-center gap-2 p-2 rounded-xl bg-slate-950/85 border border-orange-400/40 text-[11px]">
                        <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700/60 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={snap.layers.disasters}
                            onChange={(e) => onSetLayer('disasters', e.target.checked)}
                            className="accent-orange-400 rounded cursor-pointer"
                          />
                          <span className="font-semibold text-orange-100">Quakes &amp; Volcanoes</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => onFocusIssOverview('disasters')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/60 text-amber-100 font-semibold cursor-pointer"
                        >
                          <Orbit className="w-3.5 h-3.5 text-amber-300" />
                          ISS Quakes View
                        </button>
                        <button
                          type="button"
                          onClick={onFocusRingOfFire}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600/25 hover:bg-orange-600/40 border border-orange-400/60 text-orange-100 font-semibold cursor-pointer"
                        >
                          <Flame className="w-3.5 h-3.5 text-orange-300" />
                          Ring of Fire
                        </button>
                      </div>
                    )}
                    {/* Labels, Auto-Hide on Zoom & Surface Optics */}
                    <div className="flex flex-wrap items-center gap-1 pt-2 border-t border-slate-700/45">
                      <span className="inline-flex items-center gap-1 text-[10.5px] text-slate-400 mr-1">
                        <Sparkles className="w-3 h-3 text-amber-300" />
                        Labels &amp; Optics:
                      </span>
                      {LABEL_OPTIC_SWITCHES.map(([k, lbl]) => (
                        <label
                          key={k}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10.5px] font-medium cursor-pointer select-none ${
                            snap.layers[k]
                              ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                              : 'bg-slate-900/75 border-slate-700/60 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={snap.layers[k]}
                            onChange={(e) => onSetLayer(k, e.target.checked)}
                            className="accent-sky-400 rounded cursor-pointer"
                          />
                          <span>{lbl}</span>
                        </label>
                      ))}
                    </div>
                  </div>
              </>
            )}

            {/* ==================== TAB 3A: FLIGHT RADAR (LIVE ADS-B + 24H GLOBAL WAVE) ==================== */}
            {activeTab === 'flightRadar' && (() => {
              const radar = snap.flightRadar;
              const sel = radar.selectedPlane;
              const feedList = getFlightRadarPlanes ? getFlightRadarPlanes(radarSearch, 28) : [];
              const featuredAirports = [
                ...RADAR_AIRPORTS.filter((a) => a.iata === 'ANC' || a.iata === 'KEF'),
                ...RADAR_AIRPORTS.filter((a) => a.hub && a.iata !== 'ANC' && a.iata !== 'KEF'),
              ].slice(0, 18);
              const updatedStr = radar.updatedAt
                ? new Date(radar.updatedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })
                : null;

              return (
                <div data-testid="radar-tab-panel" className="space-y-2">
                  {/* Master Toggle + Live/24h Mode Switch */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="radar-tab-toggle-layer"
                      aria-pressed={snap.layers.flightRadar}
                      onClick={() => onSetLayer('flightRadar', !snap.layers.flightRadar)}
                      className={`inline-flex items-center gap-1 min-h-[28px] px-2.5 py-0.5 rounded-lg border text-[10.5px] font-bold cursor-pointer ${
                        snap.layers.flightRadar
                          ? 'bg-yellow-400 text-slate-950 border-yellow-200 shadow'
                          : 'bg-slate-800 text-yellow-200 border-slate-600/60 hover:border-yellow-400/60'
                      }`}
                    >
                      <Plane className="w-3.5 h-3.5" />
                      <span>Yellow Planes {snap.layers.flightRadar ? 'ON' : 'OFF'}</span>
                    </button>

                    <div className="inline-flex rounded-lg border border-slate-700/70 bg-slate-900/90 p-0.5">
                      <button
                        type="button"
                        data-testid="radar-tab-mode-live"
                        onClick={() => {
                          if (!snap.layers.flightRadar) onSetLayer('flightRadar', true);
                          onSetFlightRadarMode?.('live');
                        }}
                        className={`rounded-md px-2 py-1 text-[10px] font-semibold cursor-pointer transition ${
                          radar.mode === 'live'
                            ? 'bg-yellow-400 text-slate-950 shadow'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        Live ADS-B
                      </button>
                      <button
                        type="button"
                        data-testid="radar-tab-mode-day24"
                        onClick={() => {
                          if (!snap.layers.flightRadar) onSetLayer('flightRadar', true);
                          onSetFlightRadarMode?.('day24');
                        }}
                        className={`rounded-md px-2 py-1 text-[10px] font-semibold cursor-pointer transition ${
                          radar.mode === 'day24'
                            ? 'bg-yellow-400 text-slate-950 shadow'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        24h Day ({radar.totalDailyFlights.toLocaleString()})
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (!snap.layers.flightRadar) onSetLayer('flightRadar', true);
                        onRefreshFlightRadar?.();
                      }}
                      disabled={radar.loading}
                      className="inline-flex items-center gap-1 min-h-[28px] px-2 py-0.5 rounded-lg border border-slate-600/60 bg-slate-800/85 hover:bg-slate-700 text-slate-100 text-[10px] font-medium cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3 h-3 ${radar.loading ? 'animate-spin' : ''}`} />
                      Sync
                    </button>

                    <button
                      type="button"
                      onClick={() => onSetFlightRadarTrails?.(!radar.showTrails)}
                      className={`inline-flex items-center gap-1 min-h-[28px] px-2 py-0.5 rounded-lg border text-[10px] font-medium cursor-pointer ${
                        radar.showTrails
                          ? 'bg-yellow-400/20 border-yellow-400/60 text-yellow-200'
                          : 'bg-slate-900/75 border-slate-700/60 text-slate-300'
                      }`}
                    >
                      <Route className="w-3 h-3" />
                      Trails
                    </button>
                  </div>

                  {/* Live Feed Status & Mode Info */}
                  <div className="rounded-xl border border-yellow-400/25 bg-slate-900/75 px-2.5 py-1.5 text-[10px] text-slate-300">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="font-semibold text-yellow-200">
                        {radar.loading
                          ? 'Scanning global ADS-B transponders…'
                          : `${radar.count.toLocaleString()} airborne · ${radar.sourceLabel}`}
                      </span>
                      <span className="font-mono-tabular text-[9.5px] text-slate-400">
                        {radar.mode === 'live'
                          ? radar.sourceLabel.toLowerCase().includes('global')
                            ? `Global live${updatedStr ? ` · ${updatedStr}` : ''}`
                            : `${radar.hubsOk}/${radar.hubsTotal} hubs${updatedStr ? ` · ${updatedStr}` : ''}`
                          : utcFmt.timeDisplay}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[9.5px] text-cyan-200/85">
                      True MSL altitude scaled {Math.round(snap.exaggeration)}× · 3D Globe great-circle → Flat Plane
                    </div>
                    {radar.error && (
                      <div className="mt-1 text-amber-300">{radar.error}</div>
                    )}
                  </div>

                  {/* 24h Day Wave Time Controls */}
                  <div className="rounded-xl border border-slate-700/55 bg-slate-900/70 px-2 py-1.5 space-y-1">
                    <div className="flex items-center justify-between text-[9.5px] text-slate-400">
                      <span>24h Wave Clock Speed</span>
                      <span className="font-mono-tabular text-amber-200">{speedBadge}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onSetTimePlayback(isPaused ? 'play' : 'pause')}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-600/60 bg-slate-800/90 hover:bg-slate-700 text-slate-100 text-[10px] font-semibold cursor-pointer"
                      >
                        {isPaused ? <Play className="w-3 h-3 text-emerald-300" /> : <Pause className="w-3 h-3 text-amber-300" />}
                        {isPaused ? 'Play' : 'Pause'}
                      </button>
                      {[
                        { label: '1×', mag: 1 },
                        { label: '15m/s', mag: 900 },
                        { label: '1h/s', mag: 3600 },
                        { label: '6h/s', mag: 21600 },
                      ].map((sp) => (
                        <button
                          key={sp.label}
                          type="button"
                          onClick={() => {
                            onStopRide();
                            onSetTimeWarpSpeed(sp.mag, 1);
                          }}
                          className={`px-2 py-1 rounded-md border text-[10px] font-mono-tabular cursor-pointer ${
                            !isPaused && snap.timeSpeedMag === sp.mag
                              ? 'bg-amber-400/25 border-amber-400 text-amber-100 font-semibold'
                              : 'bg-slate-900 border-slate-700/60 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          {sp.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => onJumpHours(-6)}
                        className="px-1.5 py-1 rounded-md border border-slate-700/60 bg-slate-900 text-slate-300 hover:text-white text-[10px] font-mono-tabular cursor-pointer"
                      >
                        -6h
                      </button>
                      <button
                        type="button"
                        onClick={() => onJumpHours(6)}
                        className="px-1.5 py-1 rounded-md border border-slate-700/60 bg-slate-900 text-slate-300 hover:text-white text-[10px] font-mono-tabular cursor-pointer"
                      >
                        +6h
                      </button>
                      <button
                        type="button"
                        onClick={onNow}
                        className="px-2 py-1 rounded-md border border-sky-500/45 bg-sky-500/15 text-sky-200 hover:bg-sky-500/30 text-[10px] font-semibold cursor-pointer"
                      >
                        Now
                      </button>
                    </div>
                  </div>

                  {/* Selected Plane Card */}
                  {sel && (
                    <div className="rounded-xl border border-yellow-400/45 bg-slate-950/90 p-2 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-yellow-300">{sel.callsign}</span>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                                sel.isLive ? 'bg-emerald-500/20 text-emerald-300' : 'bg-sky-500/20 text-sky-300'
                              }`}
                            >
                              {sel.isLive ? 'Live' : '24h Sim'}
                            </span>
                            {Math.abs(sel.lat) >= 66.5 && (
                              <span className="rounded px-1.5 py-0.5 text-[9px] font-bold uppercase bg-cyan-500/20 text-cyan-200">
                                Polar
                              </span>
                            )}
                          </div>
                          <div className="truncate text-[10px] text-slate-300">
                            {sel.origin && sel.dest ? `${sel.origin} → ${sel.dest} · ` : ''}
                            {sel.typeCode || 'Aircraft'}
                            {sel.reg ? ` · ${sel.reg}` : ''}
                            {sel.hex ? ` · ${sel.hex.toUpperCase()}` : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onClearFlightRadarSelection?.()}
                          className="p-0.5 rounded text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                          aria-label="Clear plane selection"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-1 text-[10px] font-mono-tabular">
                        <div className="rounded bg-black/40 px-1.5 py-1">
                          <div className="text-[9px] text-slate-400">ALT</div>
                          <div className="font-semibold text-white">{sel.altFt.toLocaleString()} ft</div>
                        </div>
                        <div className="rounded bg-black/40 px-1.5 py-1">
                          <div className="text-[9px] text-slate-400">SPD</div>
                          <div className="font-semibold text-white">{sel.speedKt} kt</div>
                        </div>
                        <div className="rounded bg-black/40 px-1.5 py-1">
                          <div className="text-[9px] text-slate-400">HDG</div>
                          <div className="font-semibold text-white">{Math.round(sel.headingDeg)}°</div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[9.5px] text-slate-400">
                        <span>
                          {sel.lat.toFixed(2)}°, {sel.lon.toFixed(2)}° · SQK {sel.squawk || '—'}
                        </span>
                        <button
                          type="button"
                          onClick={() => onFocusFlightRadarPlane?.(sel)}
                          className="inline-flex items-center gap-1 rounded-md bg-yellow-400 px-2 py-0.5 text-[10px] font-bold text-slate-950 hover:bg-yellow-300 cursor-pointer"
                        >
                          <Crosshair className="w-3 h-3" />
                          Focus
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Major Global Airport Hubs */}
                  <div className="space-y-1">
                    <div className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                      Scan & Focus Radar Hubs
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        data-testid="radar-hub-north-pole"
                        onClick={() => onFocusFlightRadarHub?.(89.5, 0, 'North Pole (90°N)')}
                        className="px-2 py-0.5 rounded-md border border-cyan-400/60 bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-100 font-semibold text-[10px] cursor-pointer"
                        title="Center view on North Pole (90°N) & Arctic polar flight tracks"
                      >
                        POL · North Pole
                      </button>
                      {featuredAirports.map((ap) => (
                        <button
                          key={ap.iata}
                          type="button"
                          onClick={() => onFocusFlightRadarHub?.(ap.lat, ap.lon, `${ap.city} (${ap.iata})`)}
                          className="px-2 py-0.5 rounded-md border border-slate-700/65 bg-slate-900/85 hover:border-yellow-400/65 hover:text-yellow-200 text-[10px] text-slate-200 cursor-pointer"
                          title={`Center map on ${ap.city} (${ap.iata}) & scan live ADS-B`}
                        >
                          {ap.iata} · {ap.city}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Searchable Airborne Aircraft Feed */}
                  <div className="space-y-1.5 pt-1 border-t border-slate-700/50">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={radarSearch}
                        onChange={(e) => setRadarSearch(e.target.value)}
                        placeholder="Filter callsign, aircraft type, reg or airport…"
                        className="w-full pl-7 pr-2 py-1 rounded-lg bg-slate-950/90 border border-slate-700/70 text-[10.5px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-yellow-400/70"
                      />
                    </div>
                    <div className="max-h-[168px] overflow-y-auto space-y-1 pr-0.5">
                      {feedList.length === 0 ? (
                        <div className="text-[10px] text-slate-400 px-1 py-2 text-center">
                          {snap.layers.flightRadar
                            ? radar.loading
                              ? 'Loading live flights…'
                              : 'No matching airborne flights right now.'
                            : 'Turn Yellow Planes ON above to load flights.'}
                        </div>
                      ) : (
                        feedList.map((pl) => {
                          const isSel = sel?.id === pl.id;
                          return (
                            <button
                              key={pl.id}
                              type="button"
                              onClick={() => onFocusFlightRadarPlane?.(pl)}
                              className={`w-full text-left flex items-center justify-between gap-2 px-2 py-1 rounded-lg border text-[10px] cursor-pointer transition ${
                                isSel
                                  ? 'bg-yellow-400/20 border-yellow-400 text-yellow-100'
                                  : 'bg-slate-900/75 border-slate-800 hover:border-yellow-400/50 text-slate-200'
                              }`}
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                <Plane className="w-3 h-3 text-yellow-300 shrink-0" />
                                <span className="font-bold text-yellow-200 shrink-0">{pl.callsign}</span>
                                <span className="truncate text-slate-400">
                                  {pl.origin && pl.dest ? `${pl.origin}→${pl.dest}` : pl.typeCode || pl.reg || 'ADS-B'}
                                </span>
                                {Math.abs(pl.lat) >= 66.5 && (
                                  <span className="rounded px-1 py-0.2 bg-cyan-500/20 text-cyan-200 text-[8.5px] font-bold uppercase shrink-0">
                                    Polar
                                  </span>
                                )}
                              </div>
                              <span className="font-mono-tabular text-[9.5px] text-slate-300 shrink-0">
                                {Math.round(pl.altFt / 100)}FL · {pl.speedKt}kt
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* ==================== TAB 3B: MAGNETISM (DEDICATED iOS NAV TAB) ==================== */}
            {activeTab === 'magnetism' && (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    aria-pressed={snap.magnetismEnabled}
                    onClick={() => onSetMagnetismEnabled(!snap.magnetismEnabled)}
                    className={`inline-flex items-center gap-1 min-h-[28px] px-2 py-0.5 rounded-lg border text-[10.5px] font-semibold cursor-pointer ${
                      snap.magnetismEnabled
                        ? 'bg-sky-500 text-slate-950 border-sky-300'
                        : 'bg-slate-800 border-slate-700 text-slate-300'
                    }`}
                  >
                    <Magnet className="w-3 h-3" />
                    Magnetism {snap.magnetismEnabled ? 'ON' : 'OFF'}
                  </button>

                  {MAG_PRESETS.map((mp) => (
                    <button
                      key={mp.id}
                      type="button"
                      onClick={() => {
                        if (!snap.magnetismEnabled) onSetMagnetismEnabled(true);
                        onSetMagneticPreset(mp.id);
                      }}
                      className={`min-h-[28px] px-2 py-0.5 rounded-lg text-[10px] border cursor-pointer ${
                        snap.magneticPreset === mp.id
                          ? 'bg-sky-600/85 text-white border-sky-400 font-semibold'
                          : 'bg-slate-900/75 text-slate-300 border-slate-700/60 hover:border-sky-400/60'
                      }`}
                    >
                      {mp.label}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => onSetMagneticFlowMode(snap.magneticFlowMode === 'dc' ? 'ac' : 'dc')}
                    className="min-h-[28px] px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-indigo-500/25 border border-indigo-400/60 text-indigo-100 cursor-pointer uppercase"
                  >
                    {snap.magneticFlowMode} Flow
                  </button>

                  <button
                    type="button"
                    onClick={onReversePolarity}
                    className="min-h-[28px] px-2 py-0.5 rounded-lg text-[10px] bg-slate-800/85 border border-slate-600/60 text-amber-200 cursor-pointer"
                  >
                    Polarity {snap.polarityDir > 0 ? 'N → S' : 'S → N'}
                  </button>
                </div>

                {/* Individual Part On/Off Toggles (Remove/Isolate dots, lines, rings, aurora, sea flows, CERN) */}
                <div className="flex flex-wrap items-center gap-1 pt-1.5 border-t border-slate-700/45">
                  <span className="text-[10px] text-slate-400 mr-0.5">Field:</span>
                  {(
                    [
                      ['magDots', 'Pole Dots'],
                      ['magLines', 'Field Lines'],
                      ['magRings', 'Magnet Rings'],
                      ['aurora', 'Arctic Aurora'],
                      ['seaDots', 'Sea Depth Dots'],
                      ['seaLines', 'Sea Depth Lines'],
                      ['polarEclipseBeam', 'Sun–Pole–Moon Beam'],
                    ] as Array<[keyof LayerToggles, string]>
                  ).map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={snap.layers[k]}
                      onClick={() => onSetLayer(k, !snap.layers[k])}
                      className={`min-h-[26px] px-2 py-0.5 rounded-md border text-[10px] font-medium cursor-pointer transition-colors ${
                        snap.layers[k]
                          ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                          : 'bg-slate-900/75 border-slate-700/60 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {snap.layers[k] ? '✓ ' : ''}
                      {lbl}
                    </button>
                  ))}

                  <button
                    type="button"
                    aria-pressed={snap.cernActive}
                    onClick={() => onSetCernActive(!snap.cernActive)}
                    className={`min-h-[26px] px-2 py-0.5 rounded-md border text-[10px] font-semibold cursor-pointer ${
                      snap.cernActive
                        ? 'bg-fuchsia-600/80 border-fuchsia-400 text-white'
                        : 'bg-slate-900/75 border-slate-700/60 text-fuchsia-200'
                    }`}
                  >
                    CERN LHC {snap.cernActive ? 'ON' : 'OFF'}
                  </button>

                  {snap.cernActive &&
                    (
                      [
                        ['oneRing', '1 Ring'],
                        ['twoNested', '2 Nested'],
                        ['fourPole', '4×90°'],
                      ] as const
                    ).map(([cm, lbl]) => (
                      <button
                        key={cm}
                        type="button"
                        onClick={() => onSetCernMode(cm)}
                        className={`min-h-[26px] px-2 py-0.5 rounded-md text-[10px] border cursor-pointer ${
                          snap.cernMode === cm
                            ? 'bg-fuchsia-500 text-white border-fuchsia-300 font-semibold'
                            : 'bg-slate-800 text-slate-300 border-slate-700'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                </div>

                {/* Sliders Row */}
                <div className="grid grid-cols-1 gap-1.5 items-center pt-1.5 border-t border-slate-700/45">
                  <div className="flex items-center gap-2">
                    <span className="text-[10.5px] text-slate-300 shrink-0">Dot Size</span>
                    <input
                      type="range"
                      aria-label="Magnetic dot size"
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
                    <span className="font-mono-tabular text-[10.5px] text-sky-300 min-w-[34px] text-right">
                      {snap.magDotScale.toFixed(1)}×
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10.5px] text-slate-300 shrink-0">Line Width</span>
                    <input
                      type="range"
                      aria-label="Magnetic line thickness"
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
                    <span className="font-mono-tabular text-[10.5px] text-indigo-300 min-w-[34px] text-right">
                      {snap.magLineWidth.toFixed(1)}×
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10.5px] text-slate-300 shrink-0">Aurora</span>
                    <input
                      type="range"
                      aria-label="Aurora glow intensity"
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
                    <span className="font-mono-tabular text-[10.5px] text-teal-300 min-w-[34px] text-right">
                      {snap.auroraIntensity.toFixed(1)}×
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* ==================== TAB 3C: ANTIQUE MAPS & CARTOGRAPHY KNOWLEDGE ==================== */}
            {activeTab === 'antiqueMaps' && (() => {
              const activeMap =
                HISTORICAL_MAPS.find((m) => m.id === snap.historyMapId) ?? HISTORICAL_MAPS[0];
              return (
                <div className="space-y-2">
                  {/* Top Action Row: Toggle Layer, Opacity, Compare Earth Plane/Globus, Sub-View Switch */}
                  <div className="flex flex-wrap items-center gap-2 pb-1.5 border-b border-slate-700/50">
                    <button
                      type="button"
                      aria-pressed={snap.layers.historyMap}
                      onClick={() => onSetLayer('historyMap', !snap.layers.historyMap)}
                      className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                        snap.layers.historyMap
                          ? 'bg-amber-500 text-slate-950 border-amber-300'
                          : 'bg-slate-800 text-amber-200 border-slate-600/60'
                      }`}
                    >
                      <ScrollText className="w-3.5 h-3.5" />
                      Antique Overlay {snap.layers.historyMap ? 'ON' : 'OFF'}
                    </button>

                    <button
                      type="button"
                      aria-pressed={snap.layers.historyNames}
                      onClick={() => {
                        const next = !snap.layers.historyNames;
                        onSetLayer('historyNames', next);
                        if (next) setAntiqueSubView('names');
                      }}
                      className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                        snap.layers.historyNames
                          ? 'bg-amber-400 text-slate-950 border-amber-200'
                          : 'bg-slate-800 text-amber-200 border-amber-500/45 hover:border-amber-400'
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      Old Names {snap.layers.historyNames ? 'ON' : 'OFF'}
                    </button>

                    <div className="inline-flex flex-wrap rounded-xl bg-slate-900/90 border border-slate-700/60 p-0.5 gap-1">
                      <button
                        type="button"
                        onClick={() => setAntiqueSubView('atlas')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-semibold cursor-pointer ${
                          antiqueSubView === 'atlas'
                            ? 'bg-amber-500 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <ScrollText className="w-3 h-3" />
                        Antique Maps ({HISTORICAL_MAPS.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAntiqueSubView('names');
                          if (!snap.layers.historyNames) onSetLayer('historyNames', true);
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-semibold cursor-pointer ${
                          antiqueSubView === 'names'
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-amber-200 hover:text-white'
                        }`}
                      >
                        <BookOpen className="w-3 h-3" />
                        Old Names ({HISTORICAL_NAMES.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setAntiqueSubView('pyramids')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-semibold cursor-pointer ${
                          antiqueSubView === 'pyramids'
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-amber-200 hover:text-white'
                        }`}
                      >
                        <Landmark className="w-3 h-3" />
                        Pyramids ({WORLD_PYRAMIDS.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setAntiqueSubView('diversions')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-semibold cursor-pointer ${
                          antiqueSubView === 'diversions'
                            ? 'bg-sky-400 text-slate-950'
                            : 'text-sky-200 hover:text-white'
                        }`}
                      >
                        <Plane className="w-3 h-3" />
                        Diversions ({EMERGENCY_DIVERSION_CASES.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setAntiqueSubView('cartography')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-semibold cursor-pointer ${
                          antiqueSubView === 'cartography'
                            ? 'bg-sky-500 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <BookOpen className="w-3 h-3" />
                        Cartography
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={onToggleGlobe}
                      className={`inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer ${
                        snap.globeMode
                          ? 'bg-sky-500 text-slate-950 border-sky-300'
                          : 'bg-slate-800/85 text-sky-200 border-slate-600/60 hover:border-sky-400'
                      }`}
                    >
                      <Globe2 className="w-3.5 h-3.5" />
                      {snap.globeMode ? 'Earth plane view' : 'Globus view'}
                    </button>

                    <label
                      title="Show or hide City Names over the map"
                      className={`inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer select-none ${
                        snap.layers.cityLabels
                          ? 'bg-sky-500/20 border-sky-400/75 text-sky-100'
                          : 'bg-slate-900/80 border-slate-700/60 text-slate-300'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={snap.layers.cityLabels}
                        onChange={(e) => onSetLayer('cityLabels', e.target.checked)}
                        className="accent-sky-400 rounded cursor-pointer"
                      />
                      <span>City Names</span>
                    </label>

                    <div className="flex items-center gap-2 w-full">
                      <span className="text-[10.5px] text-slate-300">Opacity</span>
                      <input
                        type="range"
                        aria-label="Antique map opacity"
                        min={0.15}
                        max={1}
                        step={0.05}
                        value={snap.historyMapOpacity}
                        onChange={(e) => {
                          if (!snap.layers.historyMap) onSetLayer('historyMap', true);
                          onSetHistoryMapOpacity(Number(e.target.value));
                        }}
                        className="w-full h-1.5 accent-amber-400 cursor-pointer"
                      />
                      <span className="font-mono-tabular text-[10px] text-amber-300 min-w-[32px] text-right">
                        {Math.round(snap.historyMapOpacity * 100)}%
                      </span>
                    </div>
                  </div>

                  {antiqueSubView === 'atlas' ? (
                    <div className="space-y-1.5">
                      {/* Selector Buttons for all 8 Classic Maps */}
                      <div className="flex flex-wrap gap-1">
                        {HISTORICAL_MAPS.map((hm) => {
                          const selected = snap.historyMapId === hm.id;
                          return (
                            <button
                              key={hm.id}
                              type="button"
                              onClick={() => {
                                if (!snap.layers.historyMap) onSetLayer('historyMap', true);
                                onSetHistoryMap(hm.id);
                              }}
                              className={`min-h-[28px] px-2 py-0.5 rounded-lg border text-[10px] font-medium cursor-pointer transition-colors ${
                                selected && snap.layers.historyMap
                                  ? 'bg-amber-600/85 text-white border-amber-300 font-semibold shadow'
                                  : selected
                                    ? 'bg-amber-500/20 text-amber-100 border-amber-400/60'
                                    : 'bg-slate-900/75 text-slate-300 border-slate-700/60 hover:border-amber-400/60'
                              }`}
                            >
                              {hm.shortLabel}
                            </button>
                          );
                        })}
                      </div>

                      {/* Explicit Kobayashi Map (Jan 1907) Reference Banner */}
                      <div className="rounded-lg bg-teal-950/35 border border-teal-400/40 p-2 flex items-center justify-between gap-2">
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-[10.5px] font-bold text-teal-200 truncate">
                            {KOBAYASHI_MAP_REFERENCE.shortTitle} · 32 Outer Ring Lands
                          </div>
                          <div className="text-[9.5px] text-slate-300 leading-tight">
                            {KOBAYASHI_MAP_REFERENCE.title} — {KOBAYASHI_MAP_REFERENCE.newspapers}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onSetLayer('kobayashiOuter', true);
                            onFocusKobayashiOverview?.();
                            setSkySubTab('tfe');
                            onSelectTab('sky');
                          }}
                          className="px-2 py-1 rounded-lg bg-teal-400 hover:bg-teal-300 text-slate-950 text-[10px] font-bold shrink-0 cursor-pointer"
                        >
                          Explore 32
                        </button>
                      </div>

                      {/* Cartographic Spec & Landmark Inspection Card */}
                      <div className="grid grid-cols-1 gap-2 pt-1.5 border-t border-slate-700/45">
                        <div className="rounded-lg bg-slate-900/70 border border-slate-700/55 p-2 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[11px] text-amber-200">
                              {activeMap.title}
                            </span>
                            <span className="font-mono-tabular text-[10px] text-amber-300 shrink-0">
                              {activeMap.year} · {activeMap.projectionFamily}
                            </span>
                          </div>
                          <div className="text-[10px] text-sky-300">
                            {activeMap.cartographer}
                          </div>
                          <p className="text-[10px] text-slate-300 leading-snug">
                            <strong className="text-slate-100">Breakthrough:</strong>{' '}
                            {activeMap.cartographyBreakthrough}
                          </p>
                          <p className="text-[10px] text-slate-400 leading-snug">
                            <strong className="text-slate-300">Scale Distortion:</strong>{' '}
                            {activeMap.scaleDistortion}
                          </p>
                          <ul className="text-[10px] text-slate-300/90 space-y-0.5 pt-0.5 list-disc list-inside">
                            {activeMap.cartographyFacts.map((fact, idx) => (
                              <li key={idx}>{fact}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="rounded-lg bg-slate-900/70 border border-slate-700/55 p-2 space-y-1.5">
                          <div className="text-[10.5px] font-semibold text-amber-300">
                            Inspect Period Landmarks on Live Relief
                          </div>
                          <div className="grid grid-cols-1 gap-1">
                            {activeMap.landmarks.map((lm) => (
                              <button
                                key={lm.id}
                                type="button"
                                onClick={() => {
                                  if (!snap.layers.historyMap) onSetLayer('historyMap', true);
                                  onFocusHistoryLandmark?.(
                                    lm.lat,
                                    lm.lon,
                                    `${activeMap.shortLabel} · ${lm.name}`
                                  );
                                }}
                                className="text-left px-2 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/60 hover:border-amber-400/70 cursor-pointer"
                              >
                                <div className="flex items-center justify-between gap-1 text-[10.5px] font-semibold text-amber-100">
                                  <span className="inline-flex items-center gap-1 truncate">
                                    <MapPin className="w-3 h-3 text-amber-300 shrink-0" />
                                    {lm.name}
                                  </span>
                                  <span className="font-mono-tabular text-[9.5px] text-slate-400 shrink-0">
                                    {lm.lat.toFixed(0)}°,{lm.lon.toFixed(0)}°
                                  </span>
                                </div>
                                <div className="text-[9.5px] text-slate-400 line-clamp-2 mt-0.5">
                                  {lm.note}
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : antiqueSubView === 'pyramids' ? (
                    (() => {
                      const filteredPyramids = WORLD_PYRAMIDS.filter((p) => {
                        if (pyramidFilter === 'all') return true;
                        if (pyramidFilter === 'underwater') return p.category === 'underwater';
                        if (pyramidFilter === 'africa') return p.continent.toLowerCase().includes('africa');
                        if (pyramidFilter === 'asia') return p.continent.toLowerCase().includes('asia');
                        return p.continent.toLowerCase().includes('americas');
                      });
                      const maxH = 146.6;
                      return (
                        <div className="space-y-2">
                          <div className="rounded-lg bg-amber-950/35 border border-amber-500/40 p-2 flex flex-wrap items-center justify-between gap-1.5">
                            <div>
                              <div className="text-[11px] font-bold text-amber-200">
                                World &amp; Underwater Pyramids Archive
                              </div>
                              <div className="text-[9.5px] text-slate-300">
                                Height, build duration, epochs &amp; sunken seabed sites
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onStartRace('pyramid-circuit', 'pyramid-global-tour');
                                  onSelectTab(null);
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-bold cursor-pointer"
                              >
                                <Flag className="w-3 h-3" />
                                Pyramid Race
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onStartRace('pyramid-circuit', 'pyramid-underwater-express');
                                  onSelectTab(null);
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-600/85 hover:bg-cyan-500 text-white text-[10px] font-semibold cursor-pointer"
                              >
                                <Waves className="w-3 h-3" />
                                Underwater 95s
                              </button>
                            </div>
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
                                className={`px-2 py-0.5 rounded-lg border text-[10px] font-semibold cursor-pointer ${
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

                          <div className="grid grid-cols-1 gap-1.5">
                            {filteredPyramids.map((p) => {
                              const pct = Math.max(4, Math.min(100, Math.round((p.heightM / maxH) * 100)));
                              const isUw = p.category === 'underwater';
                              return (
                                <div
                                  key={p.id}
                                  className={`rounded-lg border p-2 space-y-1.5 ${
                                    isUw
                                      ? 'bg-cyan-950/30 border-cyan-500/45'
                                      : 'bg-slate-900/75 border-slate-700/60'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="font-bold text-[11px] text-amber-100">
                                          {p.name}
                                        </span>
                                        <span
                                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                                            isUw
                                              ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50'
                                              : 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                                          }`}
                                        >
                                          {isUw ? `Underwater ${p.siteElevationM} m` : p.continent}
                                        </span>
                                      </div>
                                      <div className="text-[9.5px] text-slate-400">
                                        {p.location} · {p.lat.toFixed(2)}°, {p.lon.toFixed(2)}°
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onFocusPyramid?.(p.lat, p.lon, p.name, isUw)
                                      }
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-amber-400/55 text-[9.5px] font-semibold text-amber-200 cursor-pointer shrink-0"
                                    >
                                      <MapPin className="w-3 h-3" />
                                      Inspect
                                    </button>
                                  </div>

                                  <div>
                                    <div className="flex items-center justify-between text-[9.5px] mb-0.5">
                                      <span className="text-slate-300 font-semibold">
                                        Height: <span className="text-amber-300 font-mono-tabular">{p.heightLabel}</span>
                                      </span>
                                      <span className="font-mono-tabular text-slate-400">
                                        {p.heightM} m / 146.6 m
                                      </span>
                                    </div>
                                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                                      <div
                                        className={`h-full rounded-full ${
                                          isUw ? 'bg-cyan-400' : 'bg-amber-400'
                                        }`}
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9.5px] bg-slate-950/60 rounded p-1.5 border border-slate-800/80">
                                    <div>
                                      <span className="text-slate-400">Years to Build: </span>
                                      <span className="text-emerald-200 font-semibold">{p.yearsToBuild}</span>
                                    </div>
                                    <div>
                                      <span className="text-slate-400">Built: </span>
                                      <span className="text-amber-200 font-mono-tabular">{p.builtDate}</span>
                                    </div>
                                    <div className="col-span-2">
                                      <span className="text-slate-400">Epoch: </span>
                                      <span className="text-sky-200">{p.epoch}</span>
                                    </div>
                                    <div>
                                      <span className="text-slate-400">Base: </span>
                                      <span className="text-slate-200 font-mono-tabular">{p.baseFootprint}</span>
                                    </div>
                                    <div>
                                      <span className="text-slate-400">Volume: </span>
                                      <span className="text-slate-200 font-mono-tabular">{p.volumeLabel}</span>
                                    </div>
                                    <div className="col-span-2">
                                      <span className="text-slate-400">Builder: </span>
                                      <span className="text-slate-200">{p.builder}</span>
                                    </div>
                                    <div className="col-span-2">
                                      <span className="text-slate-400">Material: </span>
                                      <span className="text-slate-300">{p.material}</span>
                                    </div>
                                  </div>

                                  <p className="text-[9.5px] text-slate-300 leading-snug">
                                    {p.summary}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()
                  ) : antiqueSubView === 'names' ? (
                    (() => {
                      const q = historyNameQuery.trim().toLowerCase();
                      const filtered = HISTORICAL_NAMES.filter((h) => {
                        if (historyNameKind !== 'all' && h.kind !== historyNameKind) return false;
                        if (!q) return true;
                        return (
                          h.modernName.toLowerCase().includes(q) ||
                          h.antiqueName.toLowerCase().includes(q) ||
                          h.explanation.toLowerCase().includes(q) ||
                          h.nameMeaning.toLowerCase().includes(q) ||
                          h.region.toLowerCase().includes(q)
                        );
                      });
                      return (
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {(['all', 'city', 'country'] as const).map((k) => (
                              <button
                                key={k}
                                type="button"
                                onClick={() => setHistoryNameKind(k)}
                                className={`px-2 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer ${
                                  historyNameKind === k
                                    ? 'bg-amber-400 text-slate-950 border-amber-200'
                                    : 'bg-slate-800/80 text-slate-300 border-slate-600/60 hover:border-amber-400/60'
                                }`}
                              >
                                {k === 'all' ? `All (${HISTORICAL_NAMES.length})` : k === 'city' ? 'Cities' : 'Countries'}
                              </button>
                            ))}
                            <input
                              type="text"
                              value={historyNameQuery}
                              onChange={(e) => setHistoryNameQuery(e.target.value)}
                              placeholder="Search Vindobona, LA, Myanmar, Persia…"
                              className="flex-1 min-w-[160px] px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-700/70 text-[11px] text-amber-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-[210px] overflow-y-auto drawer-scroll pr-0.5">
                            {filtered.map((h) => (
                              <button
                                key={h.id}
                                type="button"
                                onClick={() => {
                                  if (!snap.layers.historyNames) onSetLayer('historyNames', true);
                                  onSelectHistoryName?.(h);
                                }}
                                className="rounded-lg bg-[#19130c]/95 hover:bg-[#261c11] border border-amber-500/35 hover:border-amber-400 p-2 text-left cursor-pointer transition-colors"
                              >
                                <div className="flex items-center justify-between gap-1 text-[9.5px] uppercase tracking-wider text-amber-300/85">
                                  <span>{h.flag} {h.kind === 'country' ? 'Country' : 'City'}</span>
                                  <span className="font-mono-tabular text-stone-400 truncate">{h.eraLabel}</span>
                                </div>
                                <div className="font-serif italic font-bold text-[12px] text-amber-100 truncate mt-0.5">
                                  {h.antiqueName}
                                </div>
                                <div className="text-[10px] text-stone-300 truncate">
                                  → {h.modernName} · {h.nameMeaning}
                                </div>
                              </button>
                            ))}
                            {filtered.length === 0 && (
                              <div className="col-span-full py-4 text-center text-[11px] text-slate-400">
                                No matching antique names found.
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()
                  ) : antiqueSubView === 'diversions' ? (
                    <DiversionRouteComparator
                      activeDiversionId={snap.activeDiversionId}
                      getMinimapCanvas={getMinimapCanvas}
                      onToggleDiversionOnEarth={(id) => onSetActiveDiversion?.(id)}
                      onFocusStop={(lat, lon, lbl) => onFocusHistoryLandmark?.(lat, lon, lbl)}
                      onStartEmergencyRace={(subRouteId) => {
                        onStartRace('emergency-flights', subRouteId);
                        onSelectTab(null);
                      }}
                    />
                  ) : (
                    /* Cartography Knowledge Grid */
                    <div className="grid grid-cols-1 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setAntiqueSubView('diversions')}
                        className="rounded-lg bg-sky-950/45 hover:bg-sky-900/55 border border-sky-400/45 p-2 text-left cursor-pointer flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-[11px] font-bold text-sky-200 flex items-center gap-1.5">
                            <Plane className="w-3.5 h-3.5 text-rose-300" />
                            Flight Diversions · Great Circle vs Flat AE Chord
                          </div>
                          <div className="text-[9.5px] text-slate-300">
                            Compare real Qantas, Emirates, China Airlines &amp; Air France routes where Globe &amp; Flat Plane deviate
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-sky-500 text-slate-950 text-[10px] font-bold shrink-0">
                          Open Diff
                        </span>
                      </button>
                      <div className="rounded-lg bg-teal-950/35 border border-teal-400/40 p-2 flex items-center justify-between gap-2">
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-[10.5px] font-bold text-teal-200">
                            {KOBAYASHI_MAP_REFERENCE.shortTitle} ({KOBAYASHI_MAP_REFERENCE.year})
                          </div>
                          <div className="text-[9.5px] text-slate-300 leading-snug">
                            {KOBAYASHI_MAP_REFERENCE.title} · {KOBAYASHI_MAP_REFERENCE.newspapers}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onSetLayer('kobayashiOuter', true);
                            onFocusKobayashiOverview?.();
                            setSkySubTab('tfe');
                            onSelectTab('sky');
                          }}
                          className="px-2 py-1 rounded-lg bg-teal-400 hover:bg-teal-300 text-slate-950 text-[10px] font-bold shrink-0 cursor-pointer"
                        >
                          32 Lands
                        </button>
                      </div>
                      {CARTOGRAPHY_KNOWLEDGE.map((topic) => (
                        <div
                          key={topic.id}
                          className="rounded-lg bg-slate-900/75 border border-slate-700/60 p-2 space-y-0.5"
                        >
                          <div className="font-semibold text-[11px] text-sky-200">
                            {topic.title}
                          </div>
                          <div className="font-mono-tabular text-[9.5px] text-amber-300 leading-snug">
                            {topic.formulaOrRule}
                          </div>
                          <p className="text-[10px] text-slate-300 leading-snug">
                            {topic.summary}
                          </p>
                          <p className="text-[10px] text-emerald-200/90 leading-snug">
                            {topic.keyTakeaway}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* ==================== TAB 4: CONSOLIDATED SUN, MOON, ANALEMMA & TFE 24H ==================== */}
            {activeTab === 'sky' && (
              <div className="space-y-2">
                {/* Unified 4-Section Sun & Moon Sub-Switcher */}
                <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-900/90 border border-slate-700/60">
                  {(
                    [
                      ['sky', 'Sun & Sky'],
                      ['lunar', 'Moon · Eclipse'],
                      ['analemma', 'Analemma'],
                      ['tfe', '2nd Sun · TFE'],
                    ] as const
                  ).map(([subId, lbl]) => (
                    <button
                      key={subId}
                      type="button"
                      onClick={(e) => {
                        setSkySubTab(subId);
                        blurOnDone(e);
                      }}
                      className={`py-1.5 px-1 rounded-lg text-[10px] font-semibold border cursor-pointer truncate ${
                        skySubTab === subId
                          ? subId === 'lunar'
                            ? 'bg-indigo-500 text-white border-indigo-300'
                            : subId === 'tfe'
                              ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                              : 'bg-amber-500 text-slate-950 border-amber-300'
                          : 'bg-transparent text-slate-300 border-transparent hover:bg-slate-800/70'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                {/* Live Sun & Moon Telemetry Strip */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900/80 border border-slate-700/55 font-mono-tabular text-[10px]">
                  <span className="text-amber-200 font-semibold">
                    ☉ {snap.obsSunAlt.toFixed(1)}° · Az {Math.round(snap.obsSunAz)}°
                  </span>
                  <span className="text-indigo-200">
                    ☾ {snap.moonPhaseName} ({snap.moonIllumPct}%) · {snap.obsMoonAlt.toFixed(0)}°
                  </span>
                </div>

                {/* SUB-TAB 1: SUN & SKY (Bodies, Playback, Warp, Time Zones, Dates, Seasons, Orbit Views, Stars) */}
                {skySubTab === 'sky' && (
                  <div className="space-y-2">
                    {/* Prominent Primary Transport Bar (Default 1h/s) */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-900/95 border border-emerald-500/40 shadow-md">
                        <button
                          type="button"
                          onClick={() => onSetTimePlayback('reverse')}
                          className={`inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 text-[11px] font-semibold rounded-lg cursor-pointer ${
                            isPlayingReverse ? 'bg-indigo-500 text-white' : 'text-indigo-200 hover:bg-slate-800'
                          }`}
                        >
                          <Rewind className="w-3.5 h-3.5" />
                          <span>Rev</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSetTimePlayback('pause')}
                          className={`inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 text-[11px] font-semibold rounded-lg cursor-pointer ${
                            isPaused ? 'bg-rose-600 text-white' : 'text-slate-200 hover:bg-slate-800'
                          }`}
                        >
                          <Pause className="w-3.5 h-3.5" />
                          <span>Pause</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSetTimePlayback('play')}
                          className={`inline-flex items-center gap-1.5 min-h-[34px] px-4 py-1 text-[11.5px] font-bold rounded-lg cursor-pointer shadow ${
                            isPlayingForward
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-emerald-500/25 text-emerald-100 border border-emerald-400/70 hover:bg-emerald-500 hover:text-slate-950'
                          }`}
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>{isPlayingForward ? `Playing · ${speedBadge}` : 'Play (1h/s)'}</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        aria-pressed={snap.layers.sunMoon}
                        onClick={(e) => {
                          onToggleSunMoon(!snap.layers.sunMoon);
                          blurOnDone(e);
                        }}
                        className={`inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 rounded-xl border text-[10.5px] font-semibold cursor-pointer ${
                          snap.layers.sunMoon
                            ? 'bg-amber-500/20 text-amber-200 border-amber-400/75'
                            : 'bg-slate-900/85 text-slate-400 border-slate-600/60'
                        }`}
                      >
                        <Sun className="w-3.5 h-3.5 text-amber-300" />
                        <Moon className="w-3.5 h-3.5 text-indigo-300" />
                        <span>{snap.layers.sunMoon ? 'Bodies On' : 'Off'}</span>
                      </button>

                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onJumpHours(-6)}
                          className="px-2 py-1 text-[10.5px] bg-slate-800/85 text-slate-200 border border-slate-600/55 rounded-lg hover:border-slate-400 cursor-pointer"
                        >
                          −6h
                        </button>
                        <button
                          type="button"
                          onClick={onNow}
                          className="px-2 py-1 text-[10.5px] font-semibold bg-slate-800/85 text-amber-200 border border-slate-600/55 rounded-lg hover:border-amber-400 cursor-pointer"
                        >
                          Now
                        </button>
                        <button
                          type="button"
                          onClick={() => onJumpHours(6)}
                          className="inline-flex items-center gap-0.5 px-2 py-1 text-[10.5px] bg-slate-800/85 text-slate-200 border border-slate-600/55 rounded-lg hover:border-slate-400 cursor-pointer"
                        >
                          +6h
                          <FastForward className="w-2.5 h-2.5" />
                        </button>
                        <button
                          type="button"
                          title="Real-time 24h Sun Clock (1× · 15°/h · ~1,670 km/h at Equator)"
                          onClick={() => onStartRide('real')}
                          className={`px-2 py-1 text-[10.5px] rounded-lg border cursor-pointer ${
                            snap.ride === 'real'
                              ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                              : 'bg-slate-800/85 text-slate-200 border-slate-600/55'
                          }`}
                        >
                          1× Clock
                        </button>
                        <button
                          type="button"
                          onClick={() => onStartRide('day')}
                          className={`px-2 py-1 text-[10.5px] rounded-lg border cursor-pointer ${
                            snap.ride === 'day'
                              ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                              : 'bg-slate-800/85 text-slate-200 border-slate-600/55'
                          }`}
                        >
                          1d/30s
                        </button>
                        {snap.ride && (
                          <button
                            type="button"
                            onClick={onStopRide}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-semibold rounded-lg bg-rose-500 text-white border border-rose-400 cursor-pointer"
                          >
                            <Square className="w-2.5 h-2.5 fill-current" />
                            Stop
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Sun & Sky Time Zones Map: Flat-Earth Radial Solar Zones vs Overlayed Actual Political Zones */}
                    <div className="p-2 rounded-xl bg-slate-900/80 border border-cyan-500/35 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[10.5px]">
                        <span className="font-semibold text-amber-200 inline-flex items-center gap-1">
                          <Compass className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                          Time Zones Map (Flat Radial vs Actual)
                        </span>
                        {(snap.layers.radialTimeZones || snap.layers.actualTimeZones) && (
                          <button
                            type="button"
                            onClick={() => {
                              onSetLayer('radialTimeZones', false);
                              onSetLayer('actualTimeZones', false);
                            }}
                            className="px-1.5 py-0.5 rounded border border-slate-600/60 text-[9.5px] text-slate-300 hover:text-white cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        <button
                          type="button"
                          aria-pressed={snap.layers.radialTimeZones}
                          onClick={() => onSetLayer('radialTimeZones', !snap.layers.radialTimeZones)}
                          className={`min-h-[30px] px-2 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer truncate ${
                            snap.layers.radialTimeZones
                              ? 'bg-amber-500 text-slate-950 border-amber-300 shadow'
                              : 'bg-slate-800/85 text-amber-200 border-amber-500/40 hover:border-amber-400'
                          }`}
                        >
                          Radial (Flat 15°)
                        </button>
                        <button
                          type="button"
                          aria-pressed={snap.layers.actualTimeZones}
                          onClick={() => onSetLayer('actualTimeZones', !snap.layers.actualTimeZones)}
                          className={`min-h-[30px] px-2 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer truncate ${
                            snap.layers.actualTimeZones
                              ? 'bg-cyan-400 text-slate-950 border-cyan-200 shadow'
                              : 'bg-slate-800/85 text-cyan-200 border-cyan-500/40 hover:border-cyan-400'
                          }`}
                        >
                          Actual Zones
                        </button>
                        <button
                          type="button"
                          aria-pressed={snap.layers.radialTimeZones && snap.layers.actualTimeZones}
                          onClick={() => {
                            const bothOn = snap.layers.radialTimeZones && snap.layers.actualTimeZones;
                            onSetLayer('radialTimeZones', !bothOn);
                            onSetLayer('actualTimeZones', !bothOn);
                          }}
                          className={`min-h-[30px] px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer truncate ${
                            snap.layers.radialTimeZones && snap.layers.actualTimeZones
                              ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow'
                              : 'bg-slate-800/85 text-emerald-200 border-emerald-500/45 hover:border-emerald-400'
                          }`}
                        >
                          Compare Both
                        </button>
                      </div>
                      {(() => {
                        const subsolar = describeSubsolarClock(snap.sunLon, snap.sunLat);
                        return (
                          <div className="space-y-0.5 text-[9.5px] leading-snug">
                            <div className="text-amber-200 font-medium">
                              ☀ 12:00 Solar Noon right now: {subsolar.flag} {subsolar.placeLabel} ({subsolar.utcZoneLabel}) · Real Sun speed: 15°/h (~{subsolar.groundSpeedKmh.toLocaleString('en-US')} km/h)
                            </div>
                            <div className="text-slate-400">
                              Amber 15° radial wedges + live 12:00 Solar Noon ray vs cyan/coral actual zones (China +8, CET +1, India +5:30, Kiribati +14 Date Line).
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    {/* Sun & Moon Orbit Views + Globe Analemma Showcase */}
                    <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-700/50">
                      <button
                        type="button"
                        onClick={() => onToggleEyeAltitudePreset('sun')}
                        className="inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg border border-amber-400/55 bg-amber-500/15 hover:bg-amber-500/25 text-amber-100 text-[10.5px] font-semibold cursor-pointer"
                      >
                        <Sun className="w-3.5 h-3.5 text-amber-300" />
                        Sun Orbit View
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleEyeAltitudePreset('moon')}
                        className="inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg border border-indigo-400/55 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-100 text-[10.5px] font-semibold cursor-pointer"
                      >
                        <Moon className="w-3.5 h-3.5 text-indigo-300" />
                        Moon Orbit View
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSkySubTab('analemma');
                          onAnalemmaPreset({ target: 'sun', viewPreset: 'globeShowcase', clearDistractions: true });
                        }}
                        className={`col-span-2 inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg border text-[10.5px] font-bold cursor-pointer ${
                          snap.globeMode && snap.layers.sunTrack && snap.analemmaForegroundLock
                            ? 'bg-cyan-400 text-slate-950 border-cyan-200 shadow'
                            : 'border-cyan-400/55 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-100'
                        }`}
                      >
                        <Globe2 className="w-3.5 h-3.5 shrink-0" />
                        Globe Analemma Showcase (Sun Locked · Earth Rotates)
                      </button>
                      {snap.globeMode && (
                        <>
                          <button
                            type="button"
                            onClick={() => onGlobeBodyView('sun')}
                            className="py-1 px-2 rounded-lg border border-slate-600/60 bg-slate-800/85 text-amber-200 hover:border-amber-400 text-[10px] font-medium cursor-pointer"
                          >
                            Globe · Face Sun
                          </button>
                          <button
                            type="button"
                            onClick={() => onGlobeBodyView('moon')}
                            className="py-1 px-2 rounded-lg border border-slate-600/60 bg-slate-800/85 text-indigo-200 hover:border-indigo-400 text-[10px] font-medium cursor-pointer"
                          >
                            Globe · Face Moon
                          </button>
                        </>
                      )}
                    </div>

                    {/* Time Speed Warp + Seasons / Date */}
                    <div className="grid grid-cols-1 gap-2 pt-1.5 border-t border-slate-700/50">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[10.5px]">
                          <span className="inline-flex items-center gap-1 text-sky-300 font-semibold">
                            <Gauge className="w-3.5 h-3.5" />
                            Speed: {speedBadge}
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {(
                              [
                                ['3600', '1h/s'],
                                ['86400', '1d/s'],
                                ['2592000', '30d/s'],
                                ['34713360', '1.1y/s'],
                                ['31557600000', '1000y/s'],
                              ] as const
                            ).map(([val, lbl]) => (
                              <button
                                key={val}
                                type="button"
                                onClick={() => onSetTimeWarpSpeed(Number(val))}
                                className={`px-1.5 py-0.5 text-[10px] font-mono-tabular rounded border cursor-pointer ${
                                  !isPaused && Math.abs(snap.timeSpeed) === Number(val)
                                    ? 'bg-sky-500 text-white border-sky-400 font-semibold'
                                    : 'bg-slate-800/85 text-slate-200 border-slate-600/50'
                                }`}
                              >
                                {lbl}
                              </button>
                            ))}
                          </div>
                        </div>
                        <input
                          type="range"
                          aria-label="Time warp speed"
                          min={0}
                          max={1000}
                          step={1}
                          value={warpSliderVal}
                          onChange={(e) => onSetTimeWarpSpeed(warpSpeedFromRatio(Number(e.target.value) / 1000))}
                          onPointerUp={blurOnDone}
                          className="w-full accent-sky-400 h-2 cursor-pointer"
                        />
                        <div className="grid grid-cols-4 gap-1">
                          {(
                            [
                              ['sunDay', 'Sun Day'],
                              ['moonCycle', 'Moon 29.5d'],
                              ['tropicsYear', 'Tropics / Yr'],
                              ['sarosMultiYear', 'Multi-Year'],
                            ] as const
                          ).map(([kind, lbl]) => (
                            <button
                              key={kind}
                              type="button"
                              onClick={() => onStartCelestialMotion(kind)}
                              className="py-1 px-1 rounded-lg bg-slate-800/85 border border-slate-600/55 text-slate-200 hover:border-indigo-400 text-[10px] cursor-pointer truncate"
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10.5px]">
                          <span className="inline-flex items-center gap-1 text-amber-200 font-mono-tabular">
                            <Calendar className="w-3.5 h-3.5 text-sky-300" />
                            Day {snap.dayOfYear}/365 · {utcFmt.fullUtc}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onJumpYears(-1)}
                              className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600/50 text-slate-200 text-[10px] font-mono-tabular cursor-pointer"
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
                              className="bg-slate-950 text-slate-100 border border-slate-600/50 rounded px-1.5 py-0.5 text-[10px] font-mono-tabular cursor-pointer"
                            />
                            <button
                              type="button"
                              onClick={() => onJumpYears(1)}
                              className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600/50 text-slate-200 text-[10px] font-mono-tabular cursor-pointer"
                            >
                              +1y
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="range"
                            aria-label="Day of year"
                            min={1}
                            max={365}
                            value={snap.dayOfYear}
                            onChange={(e) => onDayOfYear(Number(e.target.value))}
                            onPointerUp={blurOnDone}
                            className="w-full accent-amber-400 h-2 cursor-pointer"
                          />
                          <input
                            type="range"
                            aria-label="Year timeline"
                            min={1950}
                            max={2050}
                            value={clampedYear}
                            onChange={(e) => onSetYearDate(`${Number(e.target.value)}-${utcFmt.inputDateValue.slice(5)}`)}
                            onPointerUp={blurOnDone}
                            className="w-full accent-sky-400 h-2 cursor-pointer"
                          />
                        </div>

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
                              onClick={() => onSeason(id)}
                              className="py-1 text-[10.5px] bg-slate-800/85 text-slate-200 border border-slate-600/50 rounded-lg hover:border-amber-400/70 hover:text-amber-200 cursor-pointer"
                            >
                              {label}
                            </button>
                          ))}
                        </div>

                        {onJumpToVitDPeak && (
                          <div className="grid grid-cols-2 gap-1 pt-0.5">
                            <button
                              type="button"
                              onClick={() => onJumpToVitDPeak('localNoon')}
                              className="py-1 px-2 text-[10px] font-semibold rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/60 text-emerald-100 cursor-pointer"
                            >
                              ☀ Fast Vit-D Noon ({snap.vitDActive ? `${snap.vitDRatePct}%` : `${snap.obsShadowRatio.toFixed(1)}×`})
                            </button>
                            <button
                              type="button"
                              onClick={() => onJumpToVitDPeak('summerNoon')}
                              className="py-1 px-2 text-[10px] font-semibold rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/60 text-amber-100 cursor-pointer"
                            >
                              ☀ Summer Vit-D Peak
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Constellations & Night-Sky Daylight Strip */}
                    <div className="pt-1.5 border-t border-slate-700/50 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        aria-pressed={snap.layers.constellations}
                        onClick={() => onSetLayer('constellations', !snap.layers.constellations)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[10.5px] font-semibold cursor-pointer transition-colors ${
                          snap.layers.constellations
                            ? 'bg-sky-500 text-slate-950 border-sky-300'
                            : 'bg-slate-900/85 text-sky-200 border-sky-500/45 hover:border-sky-400'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{snap.layers.constellations ? 'Constellations On' : 'Constellations'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onViewConstellationHemisphere('north')}
                        className="px-2.5 py-1.5 rounded-lg border bg-indigo-500/20 hover:bg-indigo-500/35 border-indigo-400/60 text-indigo-100 text-[10.5px] font-semibold cursor-pointer"
                      >
                        ★ North Sky
                      </button>

                      <button
                        type="button"
                        onClick={() => onViewConstellationHemisphere('south')}
                        className="px-2.5 py-1.5 rounded-lg border bg-amber-500/20 hover:bg-amber-500/35 border-amber-400/60 text-amber-100 text-[10.5px] font-semibold cursor-pointer"
                      >
                        ★ South Sky
                      </button>

                      {onToggleStripDaylight && (
                        <button
                          type="button"
                          aria-pressed={snap.stripDaylightForStars}
                          onClick={() => onToggleStripDaylight(!snap.stripDaylightForStars)}
                          className={`px-2.5 py-1.5 rounded-lg border text-[10.5px] font-semibold cursor-pointer ${
                            snap.stripDaylightForStars
                              ? 'bg-indigo-600 text-white border-indigo-300'
                              : 'bg-slate-800/85 text-slate-200 border-slate-600/60'
                          }`}
                        >
                          {snap.stripDaylightForStars ? 'Stars Glare Strip On' : 'Strip Daylight'}
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* SUB-TAB 2: MOON PHASES, SKY LOOKUP & SOLAR/LUNAR ECLIPSES */}
                {skySubTab === 'lunar' && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-4 gap-1">
                      {(
                        [
                          [0, 'New Moon'],
                          [90, '1st Qtr'],
                          [180, 'Full Moon'],
                          [270, 'Last Qtr'],
                        ] as const
                      ).map(([deg, lbl]) => (
                        <button
                          key={deg}
                          type="button"
                          onClick={() => onJumpLunarPhase(deg, 0, true)}
                          className="py-1 px-1 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/30 border border-indigo-400/45 text-indigo-100 text-[10px] font-semibold cursor-pointer truncate"
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          onFocusMoonSky({
                            utcIso: '2026-08-12T17:47:00Z',
                            lat: 64.96,
                            lon: -23.7,
                            placeLabel: '2026 Iceland Total Solar Eclipse',
                            fovDeg: 22,
                            lookAtSky: true,
                            target: 'sun',
                          })
                        }
                        className="py-1 px-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-amber-100 text-[10px] font-semibold cursor-pointer"
                      >
                        ☉ 2026 Total Solar Eclipse
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onFocusMoonSky({
                            utcIso: '2027-08-02T10:07:00Z',
                            lat: 25.69,
                            lon: 32.64,
                            placeLabel: '2027 Luxor Total Solar Eclipse',
                            fovDeg: 22,
                            lookAtSky: true,
                            target: 'sun',
                          })
                        }
                        className="py-1 px-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/50 text-rose-100 text-[10px] font-semibold cursor-pointer"
                      >
                        ☉ 2027 Luxor Solar Eclipse
                      </button>
                    </div>

                    <LunarEyepiecePanel
                      snap={snap}
                      compact
                      onJumpLunarPhase={onJumpLunarPhase}
                      onFocusMoonSky={onFocusMoonSky}
                      onSetEclipseCauseMode={onSetEclipseCauseMode}
                      onTogglePolarBeam={onTogglePolarBeam}
                    />
                  </div>
                )}

                {/* SUB-TAB 3: SUN & MOON ANALEMMA (8-FIGURE, GLOBE SHOWCASE, LONGITUDE MOVE, SPIN EARTH, TILT & SPEED) */}
                {skySubTab === 'analemma' && (
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onAnalemmaPreset({ target: 'sun', viewPreset: 'globeShowcase', clearDistractions: true })
                      }
                      className={`w-full inline-flex items-center justify-center gap-1.5 min-h-[34px] px-2.5 py-1 rounded-xl font-bold text-[11px] border shadow cursor-pointer ${
                        snap.globeMode && snap.layers.sunTrack && snap.analemmaForegroundLock
                          ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                          : 'bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-100 border-cyan-400/65'
                      }`}
                    >
                      <Globe2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Globe Analemma Showcase (Sun Focused · Earth Spins)</span>
                    </button>

                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          onAnalemmaPreset({ target: 'sun', viewPreset: 'oblique', clearDistractions: true })
                        }
                        className={`inline-flex items-center justify-center gap-1 min-h-[28px] px-2 py-0.5 rounded-lg font-bold text-[10.5px] border shadow cursor-pointer ${
                          !snap.globeMode && snap.layers.sunTrack && !snap.layers.moonTrack
                            ? 'bg-amber-500 text-slate-950 border-amber-300'
                            : 'bg-amber-500/20 hover:bg-amber-500/35 text-amber-100 border-amber-400/60'
                        }`}
                      >
                        <Sun className="w-3 h-3" />
                        <span>Flat Sun Analemma</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onAnalemmaPreset({ target: 'moon', viewPreset: 'oblique', clearDistractions: true })
                        }
                        className={`inline-flex items-center justify-center gap-1 min-h-[28px] px-2 py-0.5 rounded-lg font-bold text-[10.5px] border shadow cursor-pointer ${
                          snap.layers.moonTrack && !snap.layers.sunTrack
                            ? 'bg-sky-400 text-slate-950 border-sky-200'
                            : 'bg-sky-500/20 hover:bg-sky-500/35 text-sky-100 border-sky-400/60'
                        }`}
                      >
                        <Moon className="w-3 h-3" />
                        <span>Moon Analemma</span>
                      </button>

                      <button
                        type="button"
                        aria-pressed={snap.layers.sunTrack}
                        onClick={() => onSetLayer('sunTrack', !snap.layers.sunTrack)}
                        className={`min-h-[26px] px-1.5 py-0.5 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                          snap.layers.sunTrack
                            ? 'bg-yellow-400/25 border-yellow-300 text-yellow-100'
                            : 'bg-slate-900/80 border-slate-700 text-slate-300'
                        }`}
                      >
                        {snap.layers.sunTrack ? 'Sun 8: ON' : 'Sun 8: OFF'}
                      </button>

                      <button
                        type="button"
                        aria-pressed={snap.layers.moonTrack}
                        onClick={() => onSetLayer('moonTrack', !snap.layers.moonTrack)}
                        className={`min-h-[26px] px-1.5 py-0.5 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                          snap.layers.moonTrack
                            ? 'bg-sky-400/25 border-sky-300 text-sky-100'
                            : 'bg-slate-900/80 border-slate-700 text-slate-300'
                        }`}
                      >
                        {snap.layers.moonTrack ? 'Moon 8: ON' : 'Moon 8: OFF'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onSetAnalemmaStepSpeed('ana')}
                        className={`inline-flex items-center justify-center gap-1 min-h-[26px] px-1.5 py-0.5 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                          snap.speedValue === 'ana'
                            ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                            : 'bg-slate-800/90 text-emerald-200 border-emerald-500/45 hover:border-emerald-400'
                        }`}
                      >
                        <Play className="w-2.5 h-2.5 fill-current" />
                        <span>Sun 24h Step</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onSetAnalemmaStepSpeed('moonAna')}
                        className={`inline-flex items-center justify-center gap-1 min-h-[26px] px-1.5 py-0.5 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                          snap.speedValue === 'moonAna'
                            ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                            : 'bg-slate-800/90 text-cyan-200 border-cyan-500/45 hover:border-cyan-400'
                        }`}
                      >
                        <Play className="w-2.5 h-2.5 fill-current" />
                        <span>Moon 24h50m Step</span>
                      </button>
                    </div>

                    <div className="p-1.5 rounded-lg bg-slate-900/80 border border-slate-700/60 space-y-1">
                      <div className="flex items-center justify-between gap-1 text-[10px]">
                        <span className="text-slate-300 truncate">{snap.analemmaTropicPhase}</span>
                        <span className="font-mono-tabular text-amber-200 shrink-0">
                          {snap.analemmaFlashDateLabel ||
                            (snap.sunLat >= 0
                              ? `${snap.sunLat.toFixed(1)}°N`
                              : `${Math.abs(snap.sunLat).toFixed(1)}°S`)}
                          {' · '}
                          EoT {snap.solarEotMin >= 0 ? `+${snap.solarEotMin.toFixed(1)}` : snap.solarEotMin.toFixed(1)}m
                        </span>
                      </div>
                      <div className="text-[9.5px] text-slate-400 leading-tight">
                        Height = 23.4° axial tilt · Width = elliptical orbit speed (Equation of Time).
                      </div>
                    </div>

                    {/* Rotate Analemma Meridian & Spin Earth Under Fixed Analemma */}
                    <div className="grid grid-cols-1 gap-1.5 pt-1 border-t border-slate-700/50">
                      <div className="p-1.5 rounded-lg bg-slate-900/75 border border-slate-700/60 space-y-1">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-semibold text-amber-200 inline-flex items-center gap-1">
                            <Orbit className="w-3 h-3 text-amber-300" />
                            Move {activeBodyIsMoon ? 'Moon' : 'Sun'} Analemma
                          </span>
                          <span className="font-mono-tabular text-amber-300 font-bold">
                            {Math.abs(activeAnalemmaLon)}°{activeAnalemmaLon >= 0 ? 'E' : 'W'}
                          </span>
                        </div>
                        <input
                          type="range"
                          aria-label="Rotate Analemma Longitude"
                          min={-180}
                          max={180}
                          step={1}
                          value={activeAnalemmaLon}
                          onChange={(e) => onMoveAnalemmaLon(Number(e.target.value))}
                          className="w-full accent-amber-400 h-1.5 cursor-pointer"
                        />
                        <div className="flex flex-wrap gap-1">
                          <button
                            type="button"
                            onClick={() => onAnalemmaPreset({ viewPreset: 'fromEurope', clearDistractions: true })}
                            className="px-1.5 py-0.5 rounded bg-amber-500/25 hover:bg-amber-500/40 border border-amber-400/60 text-[9.5px] font-semibold text-amber-100 cursor-pointer"
                          >
                            From Europe ↑
                          </button>
                          {(
                            [
                              [15, 'Europe 15°E'],
                              [20, 'Africa 20°E'],
                              [100, 'Asia 100°E'],
                              [-85, 'Americas 85°W'],
                            ] as const
                          ).map(([lon, lbl]) => (
                            <button
                              key={lbl}
                              type="button"
                              onClick={() => onMoveAnalemmaLon(lon)}
                              className="px-1.5 py-0.5 rounded bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-[9.5px] text-slate-200 cursor-pointer"
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="p-1.5 rounded-lg bg-slate-900/75 border border-slate-700/60 space-y-1">
                        <div className="flex items-center justify-between gap-1 text-[10px]">
                          <span className="font-semibold text-cyan-200 inline-flex items-center gap-1 truncate">
                            <RefreshCw className={`w-3 h-3 text-cyan-300 shrink-0 ${snap.analemmaEarthSpinAuto ? 'animate-spin' : ''}`} />
                            Spin Earth (Analemma Fixed)
                          </span>
                          <span className="font-mono-tabular text-cyan-300 font-bold shrink-0">
                            {snap.analemmaEarthSpinDeg}°
                          </span>
                        </div>
                        <input
                          type="range"
                          aria-label="Rotate Earth Under Foreground Analemma"
                          min={0}
                          max={360}
                          step={1}
                          value={snap.analemmaEarthSpinDeg}
                          onChange={(e) => onSetAnalemmaEarthSpinDeg(Number(e.target.value))}
                          className="w-full accent-cyan-400 h-1.5 cursor-pointer"
                        />
                        <div className="flex flex-wrap items-center gap-1">
                          <button
                            type="button"
                            aria-pressed={snap.analemmaForegroundLock}
                            onClick={() => onSetAnalemmaForegroundLock(!snap.analemmaForegroundLock)}
                            className={`px-1.5 py-0.5 rounded border text-[9.5px] font-semibold cursor-pointer ${
                              snap.analemmaForegroundLock
                                ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                                : 'bg-slate-800 text-cyan-200 border-cyan-500/45'
                            }`}
                          >
                            {snap.analemmaForegroundLock ? 'Lock: ON' : 'Lock Analemma'}
                          </button>
                          <button
                            type="button"
                            aria-pressed={snap.analemmaEarthSpinAuto}
                            onClick={() =>
                              snap.analemmaEarthSpinAuto
                                ? onSetAnalemmaEarthSpinAuto(false)
                                : onAnalemmaPreset({ viewPreset: 'foregroundSpin', clearDistractions: true })
                            }
                            className={`px-1.5 py-0.5 rounded border text-[9.5px] font-semibold cursor-pointer ${
                              snap.analemmaEarthSpinAuto
                                ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                                : 'bg-slate-800 text-emerald-200 border-emerald-500/45'
                            }`}
                          >
                            {snap.analemmaEarthSpinAuto ? 'Spin ⏸' : 'Auto-Spin ⟳'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onSetAnalemmaEarthSpinDeg(snap.analemmaEarthSpinDeg - 30)}
                            className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-[9.5px] font-mono-tabular text-slate-200 cursor-pointer"
                          >
                            −30°
                          </button>
                          <button
                            type="button"
                            onClick={() => onSetAnalemmaEarthSpinDeg(snap.analemmaEarthSpinDeg + 30)}
                            className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-[9.5px] font-mono-tabular text-slate-200 cursor-pointer"
                          >
                            +30°
                          </button>
                          {snap.analemmaEarthSpinDeg !== 0 && (
                            <button
                              type="button"
                              onClick={() => onSetAnalemmaForegroundLock(false)}
                              className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-[9.5px] text-rose-200 cursor-pointer"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Tilt Presets + Observation Heights */}
                    <div className="grid grid-cols-2 gap-1 pt-1 border-t border-slate-700/50">
                      {(
                        [
                          ['top', 'Top-Down'],
                          ['oblique', '45° Oblique'],
                          ['groundUp', 'Ground Look ↑'],
                          ['horizon', 'Horizon Edge'],
                        ] as const
                      ).map(([vp, lbl]) => (
                        <button
                          key={vp}
                          type="button"
                          onClick={() => onAnalemmaPreset({ viewPreset: vp, clearDistractions: true })}
                          className="min-h-[26px] px-1.5 py-0.5 rounded-lg bg-slate-800/85 hover:bg-slate-700 border border-slate-600/60 hover:border-sky-400 text-[10px] font-semibold text-slate-100 cursor-pointer"
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          ['ground', '0 m'],
                          ['1km', '1 km'],
                          ['10km', '10 km'],
                          ['50km', '50 km'],
                          ['400km', '400 km'],
                          ['space', 'Space'],
                        ] as const
                      ).map(([hk, lbl]) => (
                        <button
                          key={hk}
                          type="button"
                          onClick={() => onAnalemmaPreset({ heightKey: hk, clearDistractions: true })}
                          className="min-h-[24px] px-1.5 py-0.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700/70 hover:border-amber-400 text-[10px] font-mono-tabular font-semibold text-amber-100 cursor-pointer"
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* SUB-TAB 4: 2ND SUN RAYTRACER, AQUEOUS SPHERE SLIDERS & WANDERING STARS */}
                {skySubTab === 'tfe' && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-3 gap-1">
                      <button
                        type="button"
                        aria-pressed={snap.layers.secondSunCusp}
                        onClick={() => onToggleSecondSun(!snap.layers.secondSunCusp)}
                        className={`py-1.5 px-1.5 rounded-lg border text-[10px] font-semibold cursor-pointer truncate ${
                          snap.layers.secondSunCusp
                            ? 'bg-yellow-400/25 text-yellow-100 border-yellow-300/75'
                            : 'bg-slate-800/85 text-slate-200 border-slate-600/60'
                        }`}
                      >
                        {snap.layers.secondSunCusp ? '☀ Rays On' : '☀ Rays Off'}
                      </button>

                      <button
                        type="button"
                        aria-pressed={snap.layers.kobayashiOuter}
                        onClick={() => onSetLayer('kobayashiOuter', !snap.layers.kobayashiOuter)}
                        className={`py-1.5 px-1.5 rounded-lg border text-[10px] font-semibold cursor-pointer truncate ${
                          snap.layers.kobayashiOuter
                            ? 'bg-cyan-500/25 text-cyan-100 border-cyan-400/75'
                            : 'bg-slate-800/85 text-slate-200 border-slate-600/60'
                        }`}
                      >
                        {snap.layers.kobayashiOuter ? 'Sphere On' : 'Sphere Off'}
                      </button>

                      <button
                        type="button"
                        aria-pressed={snap.layers.wanderingStars}
                        onClick={() => onSetLayer('wanderingStars', !snap.layers.wanderingStars)}
                        className={`py-1.5 px-1.5 rounded-lg border text-[10px] font-semibold cursor-pointer truncate ${
                          snap.layers.wanderingStars
                            ? 'bg-indigo-500/30 text-indigo-100 border-indigo-400/75'
                            : 'bg-slate-800/85 text-slate-200 border-slate-600/60'
                        }`}
                      >
                        {snap.layers.wanderingStars ? '☿ Planets On' : '☿ Planets Off'}
                      </button>
                    </div>

                    {onSetDomeParams && (
                      <div className="p-2 rounded-lg bg-slate-900/80 border border-slate-700/60 space-y-2">
                        <div className="flex items-center justify-between text-[10px] font-mono-tabular text-slate-300">
                          <span>Aqueous Firmament Optics</span>
                          <span className="text-cyan-300">
                            {snap.domeHotspotBounceCount}B · {snap.domeTirBounceCount} TIR · {snap.domeCausticRadiusKm.toLocaleString('en-US')} km
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          <button
                            type="button"
                            aria-pressed={snap.firmamentShape === 'waterSphere'}
                            onClick={() => onSetDomeParams({ shape: 'waterSphere' })}
                            className={`py-1 px-1.5 rounded border text-[10px] font-semibold cursor-pointer ${
                              snap.firmamentShape === 'waterSphere'
                                ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                                : 'bg-slate-800/90 text-slate-300 border-slate-700/60'
                            }`}
                          >
                            Full Water Sphere
                          </button>
                          <button
                            type="button"
                            aria-pressed={snap.firmamentShape === 'upperCap'}
                            onClick={() => onSetDomeParams({ shape: 'upperCap' })}
                            className={`py-1 px-1.5 rounded border text-[10px] font-semibold cursor-pointer ${
                              snap.firmamentShape === 'upperCap'
                                ? 'bg-amber-500 text-slate-950 border-amber-300'
                                : 'bg-slate-800/90 text-slate-300 border-slate-700/60'
                            }`}
                          >
                            Upper Cap Dome
                          </button>
                        </div>
                        <div>
                          <div className="flex justify-between text-[10px] text-slate-300">
                            <span>Firmament Height H</span>
                            <span className="font-mono-tabular text-amber-300">{snap.domeHeight.toFixed(0)}</span>
                          </div>
                          <input
                            type="range"
                            aria-label="Dome height H"
                            min={MIN_DOME_HEIGHT}
                            max={MAX_DOME_HEIGHT}
                            step={10}
                            value={snap.domeHeight}
                            onChange={(e) => onSetDomeParams({ height: Number(e.target.value) })}
                            className="w-full h-1.5 accent-amber-400 cursor-pointer"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-[10px] text-slate-300">
                            <span>Convexity Power p</span>
                            <span className="font-mono-tabular text-cyan-300">{snap.domeConvexity.toFixed(2)}</span>
                          </div>
                          <input
                            type="range"
                            aria-label="Dome convexity p"
                            min={MIN_DOME_CONVEXITY}
                            max={MAX_DOME_CONVEXITY}
                            step={0.05}
                            value={snap.domeConvexity}
                            onChange={(e) => onSetDomeParams({ convexity: Number(e.target.value) })}
                            className="w-full h-1.5 accent-cyan-400 cursor-pointer"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-[10px] text-slate-300">
                            <span>Water IOR (n_w) · θc {snap.domeCriticalAngleDeg.toFixed(1)}°</span>
                            <span className="font-mono-tabular text-cyan-300">
                              {snap.firmamentWaterIor.toFixed(3)} · R {snap.domeAvgFresnelPct.toFixed(0)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            aria-label="Firmament water IOR"
                            min={MIN_WATER_IOR}
                            max={MAX_WATER_IOR}
                            step={0.005}
                            value={snap.firmamentWaterIor}
                            onChange={(e) => onSetDomeParams({ waterIor: Number(e.target.value) })}
                            className="w-full h-1.5 accent-cyan-400 cursor-pointer"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-[10px] text-slate-300">
                            <span>Water Shell Thickness</span>
                            <span className="font-mono-tabular text-teal-300">{Math.round(snap.firmamentShellThickness)} u</span>
                          </div>
                          <input
                            type="range"
                            aria-label="Water shell thickness"
                            min={MIN_SHELL_THICKNESS}
                            max={MAX_SHELL_THICKNESS}
                            step={10}
                            value={snap.firmamentShellThickness}
                            onChange={(e) => onSetDomeParams({ shellThickness: Number(e.target.value) })}
                            className="w-full h-1.5 accent-teal-400 cursor-pointer"
                          />
                        </div>
                      </div>
                    )}

                    {snap.wanderingStars.length > 0 && (
                      <div className="p-2 rounded-lg bg-slate-900/80 border border-indigo-400/35 space-y-1.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-semibold text-indigo-200">
                            Wandering Stars in Firmament Shell
                          </span>
                          <span className="font-mono-tabular text-slate-400">Click to focus</span>
                        </div>
                        <div className="grid grid-cols-5 gap-1">
                          {snap.wanderingStars.map((w) => (
                            <button
                              key={w.id}
                              type="button"
                              title={`${w.name} · Dec ${w.decDeg.toFixed(1)}° · Elong ${Math.round(w.elongDeg)}°${w.isRetrograde ? ' · Retrograde' : ''}`}
                              onClick={() => onFocusWanderingStar?.(w.id)}
                              className="py-1 px-1 rounded bg-slate-800/90 hover:border-cyan-400 border border-slate-700/70 text-center cursor-pointer"
                            >
                              <div className="text-[11px] font-bold text-slate-100 leading-none">
                                {w.symbol}
                                {w.isRetrograde && (
                                  <span className="text-amber-300 text-[9px] ml-0.5">℞</span>
                                )}
                              </div>
                              <div className="text-[8.5px] text-slate-300 truncate mt-0.5">{w.name}</div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {onOpenTfeUnion && (
                      <div className="p-2 rounded-lg bg-slate-900/80 border border-slate-700/60 space-y-1.5">
                        <button
                          type="button"
                          aria-pressed={snap.tfeUnionMode}
                          onClick={onOpenTfeUnion}
                          className={`w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                            snap.tfeUnionMode
                              ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                              : 'bg-cyan-500/20 hover:bg-cyan-500/35 border-cyan-400/60 text-cyan-100'
                          }`}
                        >
                          <Compass className="w-3.5 h-3.5" />
                          <span>Union Glacier Dec 14 · 24h TFE Sun</span>
                        </button>

                        {onActivateVisionDome && (
                          <div className="grid grid-cols-2 gap-1">
                            <button
                              type="button"
                              onClick={() => onSetLayer('visionDome', !snap.layers.visionDome)}
                              className={`py-1 px-1.5 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                                snap.layers.visionDome
                                  ? 'bg-cyan-500/30 border-cyan-400 text-cyan-100'
                                  : 'bg-slate-800/85 border-slate-600/60 text-slate-200 hover:border-cyan-400/60'
                              }`}
                            >
                              {snap.layers.visionDome ? 'Vision Dome · ON' : 'Vision Dome 3D'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onActivateVisionDome('puntaArenas', { phase: 'sunrise' })
                              }
                              className="py-1 px-1.5 rounded-lg border border-amber-400/55 bg-amber-500/15 hover:bg-amber-500/25 text-[10px] font-semibold text-amber-100 cursor-pointer"
                            >
                              Punta Arenas Dome
                            </button>
                          </div>
                        )}

                        {onJumpTfeCheckpoint && (
                          <div className="grid grid-cols-5 gap-1">
                            {(
                              [
                                [6, false, '06h S'],
                                [12, false, '12h E'],
                                [18, false, '18h N'],
                                [0, false, '00h W'],
                                [18, true, 'Dec 21'],
                              ] as const
                            ).map(([hr, isSolstice, lbl]) => (
                              <button
                                key={lbl}
                                type="button"
                                onClick={() => onJumpTfeCheckpoint(hr, isSolstice)}
                                className="py-1 px-1 rounded bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-[9.5px] font-mono-tabular text-cyan-100 cursor-pointer"
                              >
                                {lbl}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* KOBAYASHI MAP (JANUARY 1907) · 32 OUTER LANDS EXPLORER */}
                    {(() => {
                      const belt1Count = KOBAYASHI_OUTER_LANDS.filter((l) => l.belt === 1).length;
                      const belt2Count = KOBAYASHI_OUTER_LANDS.filter((l) => l.belt === 2).length;
                      const filteredLands =
                        kobaBeltFilter === 'all'
                          ? KOBAYASHI_OUTER_LANDS
                          : KOBAYASHI_OUTER_LANDS.filter((l) => l.belt === kobaBeltFilter);
                      const selectedLand =
                        KOBAYASHI_OUTER_LANDS.find((l) => l.id === snap.selectedKobayashiLandId) ??
                        filteredLands[0] ??
                        KOBAYASHI_OUTER_LANDS[0];
                      return (
                        <div className="p-2 rounded-lg bg-slate-900/85 border border-teal-400/45 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-[11px] font-bold text-teal-200 flex items-center gap-1.5">
                                <Compass className="w-3.5 h-3.5 text-teal-300 shrink-0" />
                                <span>{KOBAYASHI_MAP_REFERENCE.shortTitle} · 32 Outer Lands</span>
                              </div>
                              <div className="text-[9.5px] text-slate-300 leading-snug mt-0.5">
                                {KOBAYASHI_MAP_REFERENCE.title} —{' '}
                                <span className="text-teal-200/90">{KOBAYASHI_MAP_REFERENCE.newspapers}</span>
                              </div>
                            </div>
                            {onFocusKobayashiOverview && (
                              <button
                                type="button"
                                onClick={onFocusKobayashiOverview}
                                className="px-2 py-1 rounded-md bg-teal-400 hover:bg-teal-300 text-slate-950 text-[9.5px] font-bold shrink-0 cursor-pointer"
                              >
                                Overview All 32
                              </button>
                            )}
                          </div>

                          {/* Belt Filter Row */}
                          <div className="grid grid-cols-3 gap-1">
                            {(
                              [
                                ['all', `All (${KOBAYASHI_OUTER_LANDS.length})`],
                                [1, `Belt 1 (${belt1Count})`],
                                [2, `Belt 2 (${belt2Count})`],
                              ] as const
                            ).map(([bKey, bLbl]) => (
                              <button
                                key={String(bKey)}
                                type="button"
                                onClick={() => setKobaBeltFilter(bKey)}
                                className={`py-1 px-1.5 rounded-md border text-[10px] font-semibold cursor-pointer ${
                                  kobaBeltFilter === bKey
                                    ? 'bg-teal-500/25 text-teal-100 border-teal-400'
                                    : 'bg-slate-800/80 text-slate-300 border-slate-700/60 hover:border-teal-400/50'
                                }`}
                              >
                                {bLbl}
                              </button>
                            ))}
                          </div>

                          {/* Active Selected Island Detail Card */}
                          <div className="p-2 rounded-lg bg-slate-950/75 border border-slate-700/65 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span
                                  className="w-2.5 h-2.5 rounded-sm shrink-0 border border-white/30"
                                  style={{ backgroundColor: selectedLand.accentHex }}
                                />
                                <span className="font-bold text-[11px] text-slate-100 truncate">
                                  #{selectedLand.id} {selectedLand.name}
                                </span>
                              </div>
                              <span className="font-mono-tabular text-[9.5px] text-teal-300 shrink-0">
                                Belt {selectedLand.belt} · {selectedLand.biomeLabel}
                              </span>
                            </div>

                            <div className="grid grid-cols-3 gap-1 text-[9.5px] font-mono-tabular bg-slate-900/75 rounded px-1.5 py-1 border border-slate-800">
                              <div>
                                <span className="text-slate-400">Elev </span>
                                <span className="text-amber-300 font-semibold">
                                  {selectedLand.elevationM.toLocaleString('en-US')} m
                                </span>
                              </div>
                              <div>
                                <span className="text-slate-400">R </span>
                                <span className="text-sky-300 font-semibold">
                                  {selectedLand.radiusKm.toLocaleString('en-US')} km
                                </span>
                              </div>
                              <div>
                                <span className="text-slate-400">Az </span>
                                <span className="text-teal-200 font-semibold">
                                  {Math.round(selectedLand.azDeg)}°
                                </span>
                              </div>
                            </div>

                            <p className="text-[9.5px] text-slate-300 leading-snug">
                              {selectedLand.summary}
                            </p>

                            {onSelectKobayashiLand && (
                              <div className="grid grid-cols-2 gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onSelectKobayashiLand(selectedLand.id, {
                                      eyeView: false,
                                      frameCamera: true,
                                    })
                                  }
                                  className="py-1 px-2 rounded-md bg-slate-800 hover:bg-slate-700 border border-teal-400/55 text-[10px] font-semibold text-teal-100 cursor-pointer"
                                >
                                  Focus Island
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onSelectKobayashiLand(selectedLand.id, {
                                      eyeView: true,
                                    })
                                  }
                                  className="py-1 px-2 rounded-md bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/60 text-[10px] font-semibold text-emerald-100 cursor-pointer"
                                >
                                  Walk 0m · Watch Sky
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Scrollable 32-Island Selector List */}
                          <div className="max-h-[164px] overflow-y-auto drawer-scroll space-y-1 pr-0.5">
                            {filteredLands.map((land) => {
                              const isSel = snap.selectedKobayashiLandId === land.id;
                              return (
                                <button
                                  key={land.id}
                                  type="button"
                                  onClick={() =>
                                    onSelectKobayashiLand?.(land.id, {
                                      eyeView: false,
                                      frameCamera: true,
                                    })
                                  }
                                  className={`w-full flex items-center justify-between gap-2 px-2 py-1 rounded-md border text-left cursor-pointer transition-colors ${
                                    isSel
                                      ? 'bg-teal-500/25 border-teal-300 text-teal-50'
                                      : 'bg-slate-950/60 hover:bg-slate-800/80 border-slate-800 text-slate-200'
                                  }`}
                                >
                                  <span className="inline-flex items-center gap-1.5 min-w-0 text-[10px]">
                                    <span
                                      className="w-2 h-2 rounded-sm shrink-0"
                                      style={{ backgroundColor: land.accentHex }}
                                    />
                                    <span className="font-mono-tabular text-slate-400 shrink-0">
                                      #{land.id}
                                    </span>
                                    <span className="font-semibold truncate">{land.name}</span>
                                  </span>
                                  <span className="font-mono-tabular text-[9.5px] text-slate-400 shrink-0">
                                    B{land.belt} · {land.radiusKm.toLocaleString('en-US')} km
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            )}

            {/* ==================== TAB 4B: ANTARCTICA STATIONS & 24H SUN EXPLORER ==================== */}
            {activeTab === 'antarctica' && (() => {
              const filteredStations =
                antCountryFilter === 'All'
                  ? ANTARCTICA_STATIONS
                  : ANTARCTICA_STATIONS.filter((s) => s.countryGroup === antCountryFilter);
              const selectedStation =
                ANTARCTICA_STATIONS.find((s) => s.id === snap.selectedAntarcticaStationId) ??
                filteredStations[0] ??
                ANTARCTICA_STATIONS[0];
              const aNow = astro(snap.simTimeMs);
              const selSun = azAlt(selectedStation.lat, selectedStation.lon, aNow.sLat, aNow.sLon);

              return (
                <div className="space-y-2">
                  {/* Top Overview Actions */}
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      aria-pressed={snap.layers.antarcticaPins}
                      onClick={(e) => {
                        onSetLayer('antarcticaPins', !snap.layers.antarcticaPins);
                        blurOnDone(e);
                      }}
                      className={`inline-flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                        snap.layers.antarcticaPins
                          ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                          : 'bg-slate-800/85 text-cyan-200 border-cyan-500/45'
                      }`}
                    >
                      <MapPin className="w-3 h-3" />
                      {snap.layers.antarcticaPins ? 'Pins On' : 'Show Pins'}
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        onFocusAntarcticaOverview?.(true);
                        blurOnDone(e);
                      }}
                      className="inline-flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-lg border border-sky-400/50 bg-sky-500/15 hover:bg-sky-500/25 text-sky-100 text-[10px] font-semibold cursor-pointer"
                    >
                      <Globe2 className="w-3 h-3" />
                      Overview
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        if (onOpenTfeUnion) onOpenTfeUnion();
                        blurOnDone(e);
                      }}
                      className={`inline-flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                        snap.tfeUnionMode
                          ? 'bg-amber-500 text-slate-950 border-amber-300'
                          : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/50 text-amber-100'
                      }`}
                    >
                      <Sun className="w-3 h-3" />
                      TFE Dec 14
                    </button>
                  </div>

                  {/* Owner Nation Filter Row */}
                  <div className="flex flex-wrap gap-1">
                    {ANTARCTICA_COUNTRY_GROUPS.map((grp) => (
                      <button
                        key={grp.id}
                        type="button"
                        onClick={() => setAntCountryFilter(grp.id)}
                        className={`px-1.5 py-0.5 rounded-md border text-[9.5px] font-semibold cursor-pointer ${
                          antCountryFilter === grp.id
                            ? 'bg-sky-500 text-slate-950 border-sky-300'
                            : 'bg-slate-900/80 text-slate-300 border-slate-700/60 hover:border-sky-400/60'
                        }`}
                      >
                        {grp.label}
                      </button>
                    ))}
                  </div>

                  {/* Selected Station Telemetry & Explore Actions */}
                  <div className="p-2 rounded-lg bg-slate-900/85 border border-slate-700/70 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-[11.5px] text-slate-100 truncate">
                          {selectedStation.flag} {selectedStation.name}
                        </div>
                        <div className="text-[10px] text-slate-300 truncate">
                          {selectedStation.country} · {selectedStation.operator}
                        </div>
                      </div>
                      <span
                        className="font-mono-tabular text-[10px] font-semibold shrink-0"
                        style={{ color: selectedStation.countryColor }}
                      >
                        {selectedStation.elevationM} m
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono-tabular text-[10px] text-slate-300">
                      <span>
                        {Math.abs(selectedStation.lat).toFixed(2)}°S,{' '}
                        {Math.abs(selectedStation.lon).toFixed(2)}°
                        {selectedStation.lon >= 0 ? 'E' : 'W'}
                      </span>
                      <span>·</span>
                      <span>Est. {selectedStation.foundedYear}</span>
                      <span>·</span>
                      <span>{selectedStation.season}</span>
                      <span>·</span>
                      <span className={selSun.alt >= 0 ? 'text-amber-300 font-semibold' : 'text-indigo-300'}>
                        ☉ {selSun.alt.toFixed(1)}° Az {Math.round(selSun.az)}°
                      </span>
                    </div>

                    <div className="text-[10px] text-cyan-200/90 leading-snug">
                      {selectedStation.midnightSunWindow} — {selectedStation.researchFocus}
                    </div>

                    <div className="grid grid-cols-2 gap-1 pt-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          onSelectAntarcticaStation?.(selectedStation.id, {
                            frameCamera: true,
                            eyeView: false,
                          })
                        }
                        className="py-1 px-2 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/55 text-sky-100 text-[10px] font-semibold cursor-pointer"
                      >
                        Focus Station Pin
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onSelectAntarcticaStation?.(selectedStation.id, { eyeView: true })
                        }
                        className="py-1 px-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/55 text-emerald-100 text-[10px] font-semibold cursor-pointer"
                      >
                        Walk 0m · Watch Sky
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectAntarcticaStation?.(selectedStation.id, { frameCamera: true });
                          onOpenAntarcticaDetails?.();
                        }}
                        className="col-span-2 py-1 px-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/55 text-cyan-100 text-[10px] font-semibold cursor-pointer"
                      >
                        View Station Details · Live Cam &amp; Website
                      </button>
                      {onSetCityPairStart && (
                        <button
                          type="button"
                          onClick={() =>
                            onSetCityPairStart({
                              id: `ant-${selectedStation.id}`,
                              name: selectedStation.shortName,
                              lat: selectedStation.lat,
                              lon: selectedStation.lon,
                              meta: selectedStation.country,
                            })
                          }
                          className="py-1 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-slate-200 text-[10px] font-semibold cursor-pointer"
                        >
                          Set Path Start
                        </button>
                      )}
                      {onAddCityPairStop && (
                        <button
                          type="button"
                          onClick={() =>
                            onAddCityPairStop({
                              id: `ant-${selectedStation.id}`,
                              name: selectedStation.shortName,
                              lat: selectedStation.lat,
                              lon: selectedStation.lon,
                              meta: selectedStation.country,
                            })
                          }
                          className="py-1 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-cyan-200 text-[10px] font-semibold cursor-pointer"
                        >
                          + Add to Route
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Scrollable Station Directory */}
                  <div className="max-h-[168px] overflow-y-auto drawer-scroll space-y-1 pr-0.5">
                    {filteredStations.map((st) => {
                      const isSel = selectedStation.id === st.id;
                      const sAzAlt = azAlt(st.lat, st.lon, aNow.sLat, aNow.sLon);
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() =>
                            onSelectAntarcticaStation?.(st.id, { frameCamera: true, eyeView: false })
                          }
                          className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg border text-left cursor-pointer transition-colors ${
                            isSel
                              ? 'bg-cyan-500/20 border-cyan-400 text-slate-100'
                              : 'bg-slate-900/70 border-slate-700/50 text-slate-200 hover:border-slate-500'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-[10.5px] truncate">
                              {st.flag} {st.shortName}
                            </div>
                            <div className="text-[9.5px] text-slate-400 truncate">
                              {st.country} · {st.season} · {st.elevationM} m
                            </div>
                          </div>
                          <div className="text-right font-mono-tabular text-[9.5px] shrink-0">
                            <div className={sAzAlt.alt >= 0 ? 'text-amber-300 font-semibold' : 'text-indigo-300'}>
                              ☉ {sAzAlt.alt.toFixed(0)}°
                            </div>
                            <div className="text-slate-400">{Math.abs(st.lat).toFixed(1)}°S</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* ==================== TAB 5: MOVE (STEUERUNGSKUGEL XYZ + D-PAD + ALTITUDE + TRANSFORM) ==================== */}
            {activeTab === 'move' && (
              <div className="grid grid-cols-1 gap-2 items-stretch">
                {/* Col 1: Bottom-right corner Steuerungskreis toggle (single instance) */}
                <div className="flex items-center justify-between gap-2 bg-slate-900/65 border border-cyan-400/35 rounded-xl p-2.5">
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-200">
                      <Orbit className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                      Steuerungskreis · Plane of Inertia
                    </span>
                    <div className="text-[10px] text-slate-400 truncate">
                      Live minimap joystick pinned in bottom-right corner
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-pressed={kugelOpen}
                    onClick={onToggleKugel}
                    className={`px-2.5 py-1 rounded-md border text-[10px] font-semibold shrink-0 cursor-pointer transition-colors ${
                      kugelOpen
                        ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                        : 'bg-slate-800 text-cyan-200 border-cyan-400/50 hover:border-cyan-300'
                    }`}
                  >
                    {kugelOpen ? '✓ Shown' : 'Show Kugel'}
                  </button>
                </div>

                {/* Col 2: Thumb D-Pad + Target + Keyboard Quick Steps */}
                <div className="flex flex-col justify-between gap-2 bg-slate-900/65 border border-slate-700/55 rounded-xl p-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="text-[10.5px] font-semibold text-amber-200 truncate">
                        {snap.wasdTarget === 'lighthouse' ? 'Move Lighthouse' : 'Pan Map Plane'}
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="inline-flex rounded-lg bg-slate-950/85 border border-slate-700/60 p-0.5 gap-0.5">
                          <button
                            type="button"
                            onClick={() => onSetWasdTarget('lighthouse')}
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                              snap.wasdTarget === 'lighthouse'
                                ? 'bg-amber-500 text-slate-950'
                                : 'text-slate-300'
                            }`}
                          >
                            NPC
                          </button>
                          <button
                            type="button"
                            onClick={() => onSetWasdTarget('map')}
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                              snap.wasdTarget === 'map'
                                ? 'bg-sky-500 text-slate-950'
                                : 'text-slate-300'
                            }`}
                          >
                            Map
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const next = !fastShift;
                            setFastShift(next);
                            onVirtualKey('ShiftLeft', next);
                          }}
                          className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold cursor-pointer ${
                            fastShift
                              ? 'bg-amber-500/30 border-amber-400 text-amber-200'
                              : 'bg-slate-800/80 border-slate-600/55 text-slate-300'
                          }`}
                        >
                          {fastShift ? '3×' : '1×'}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1 w-[132px] shrink-0">
                      <div />
                      <button
                        type="button"
                        aria-label="Move Forward (W)"
                        onPointerDown={() => holdKey('KeyW')}
                        onPointerUp={() => releaseKey('KeyW', true)}
                        onPointerLeave={() => releaseKey('KeyW', false)}
                        onPointerCancel={() => releaseKey('KeyW', false)}
                        className={`h-10 rounded-lg border flex items-center justify-center cursor-pointer select-none touch-none ${
                          activeKey === 'KeyW'
                            ? 'bg-amber-500 text-slate-950 border-amber-300'
                            : 'bg-slate-800/90 text-slate-100 border-slate-600/60'
                        }`}
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <div />
                      <button
                        type="button"
                        aria-label="Move Left (A)"
                        onPointerDown={() => holdKey('KeyA')}
                        onPointerUp={() => releaseKey('KeyA', true)}
                        onPointerLeave={() => releaseKey('KeyA', false)}
                        onPointerCancel={() => releaseKey('KeyA', false)}
                        className={`h-10 rounded-lg border flex items-center justify-center cursor-pointer select-none touch-none ${
                          activeKey === 'KeyA'
                            ? 'bg-amber-500 text-slate-950 border-amber-300'
                            : 'bg-slate-800/90 text-slate-100 border-slate-600/60'
                        }`}
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Reset North Top View"
                        onClick={() => {
                          onSetDiskRotationDeg(0);
                          onCameraPresetView('top');
                        }}
                        className="h-10 rounded-lg border bg-slate-900 border-slate-600/60 text-[10px] font-bold text-amber-300 cursor-pointer"
                      >
                        Top
                      </button>
                      <button
                        type="button"
                        aria-label="Move Right (D)"
                        onPointerDown={() => holdKey('KeyD')}
                        onPointerUp={() => releaseKey('KeyD', true)}
                        onPointerLeave={() => releaseKey('KeyD', false)}
                        onPointerCancel={() => releaseKey('KeyD', false)}
                        className={`h-10 rounded-lg border flex items-center justify-center cursor-pointer select-none touch-none ${
                          activeKey === 'KeyD'
                            ? 'bg-amber-500 text-slate-950 border-amber-300'
                            : 'bg-slate-800/90 text-slate-100 border-slate-600/60'
                        }`}
                      >
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <div />
                      <button
                        type="button"
                        aria-label="Move Back (S)"
                        onPointerDown={() => holdKey('KeyS')}
                        onPointerUp={() => releaseKey('KeyS', true)}
                        onPointerLeave={() => releaseKey('KeyS', false)}
                        onPointerCancel={() => releaseKey('KeyS', false)}
                        className={`h-10 rounded-lg border flex items-center justify-center cursor-pointer select-none touch-none ${
                          activeKey === 'KeyS'
                            ? 'bg-amber-500 text-slate-950 border-amber-300'
                            : 'bg-slate-800/90 text-slate-100 border-slate-600/60'
                        }`}
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <div />
                    </div>
                  </div>

                  {/* Quick Rotation & Zoom Triggers */}
                  <div className="grid grid-cols-4 gap-1 pt-1.5 border-t border-slate-700/45 text-[10px]">
                    <button
                      type="button"
                      onClick={() => onRotateStep(-30)}
                      className="py-1 rounded bg-slate-800/85 border border-slate-600/50 text-slate-200 hover:border-amber-400 cursor-pointer"
                    >
                      Q ↺30°
                    </button>
                    <button
                      type="button"
                      onClick={() => onRotateStep(30)}
                      className="py-1 rounded bg-slate-800/85 border border-slate-600/50 text-slate-200 hover:border-amber-400 cursor-pointer"
                    >
                      E ↻30°
                    </button>
                    <button
                      type="button"
                      onClick={() => onZoomStep(0.74)}
                      className="py-1 rounded bg-slate-800/85 border border-slate-600/50 text-sky-200 hover:border-sky-400 cursor-pointer"
                    >
                      R +In
                    </button>
                    <button
                      type="button"
                      onClick={() => onZoomStep(1.35)}
                      className="py-1 rounded bg-slate-800/85 border border-slate-600/50 text-sky-200 hover:border-sky-400 cursor-pointer"
                    >
                      F −Out
                    </button>
                  </div>
                </div>

                {/* Col 3: Z-Axis Altitude Presets, Eye Height Slider & Camera Framing */}
                <div className="flex flex-col justify-between gap-2 bg-slate-900/65 border border-slate-700/55 rounded-xl p-2.5">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <button
                        type="button"
                        aria-pressed={snap.eyeView}
                        onClick={onToggleEyeView}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10.5px] font-bold cursor-pointer ${
                          snap.eyeView
                            ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                            : 'bg-sky-500/20 text-sky-100 border-sky-400/55 hover:border-emerald-400'
                        }`}
                      >
                        {snap.eyeView ? (
                          <LighthouseIcon className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Globe2 className="w-3.5 h-3.5 shrink-0" />
                        )}
                        {snap.eyeView ? 'Lighthouse ON' : 'Map'}
                      </button>
                      <span className="font-mono-tabular text-[11px] text-amber-300 font-semibold">
                        Z {formatAglShort(snap.agl)}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-1">
                      {TRAVEL_ALTITUDES.map((p) => {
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
                                : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-amber-400/60'
                            }`}
                          >
                            {p.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Descend Z altitude"
                        title="Descend NPC height (or press C)"
                        onClick={() =>
                          onSetAgl(sliderValueToAgl(Math.max(0, aglToSliderValue(snap.agl) - 45)))
                        }
                        className="px-1.5 py-1 rounded bg-slate-800 border border-slate-600/55 text-[10px] cursor-pointer"
                      >
                        −Z
                      </button>
                      <input
                        type="range"
                        aria-label="Eye Altitude Z height slider"
                        min={0}
                        max={1000}
                        step={1}
                        value={aglToSliderValue(snap.agl)}
                        onChange={(e) => onSetAgl(sliderValueToAgl(Number(e.target.value)))}
                        className="w-full accent-amber-400 h-2 cursor-pointer"
                      />
                      <button
                        type="button"
                        aria-label="Climb Z altitude"
                        title="Climb NPC height (or press Space)"
                        onClick={() =>
                          onSetAgl(sliderValueToAgl(Math.min(1000, aglToSliderValue(snap.agl) + 45)))
                        }
                        className="px-1.5 py-1 rounded bg-slate-800 border border-slate-600/55 text-[10px] cursor-pointer"
                      >
                        +Z
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-1 pt-1.5 border-t border-slate-700/45">
                    {(['top', 'tilt', 'edge'] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => onCameraPresetView(v)}
                        className="py-1 rounded border bg-slate-800/80 border-slate-600/50 hover:border-amber-400 text-[10px] capitalize cursor-pointer"
                      >
                        {v}
                      </button>
                    ))}
                    <button
                      type="button"
                      aria-pressed={snap.globeMode}
                      onClick={onToggleGlobe}
                      className={`py-1 rounded border text-[10px] font-semibold cursor-pointer ${
                        snap.globeMode
                          ? 'bg-sky-500 text-slate-950 border-sky-300'
                          : 'bg-slate-800/80 border-slate-600/50 text-sky-200 hover:border-sky-400'
                      }`}
                    >
                      {snap.globeMode ? 'Earth plane view' : 'Globus view'}
                    </button>
                  </div>
                </div>

                {/* Col 4: Zoom, Disk Rotate, Flip Plate & HUD Actions */}
                <div className="flex flex-col justify-between gap-2 bg-slate-900/65 border border-slate-700/55 rounded-xl p-2.5">
                  <div className="space-y-1.5">
                    <div className="space-y-0.5">
                      <div className="flex justify-between text-[10.5px]">
                        <span className="inline-flex items-center gap-1 text-sky-300 font-semibold">
                          <ZoomIn className="w-3 h-3" />
                          Zoom Distance
                        </span>
                        <span className="font-mono-tabular text-amber-300">
                          {localActive
                            ? `${
                                snap.localGround.eyeAglM >= 1000
                                  ? `${(snap.localGround.eyeAglM / 1000).toFixed(1)} km`
                                  : `${Math.round(snap.localGround.eyeAglM)} m`
                              } AGL`
                            : `~${Math.round(snap.camDist * 20).toLocaleString('en-US')} km`}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label="Zoom out"
                          onClick={() => onZoomStep(1.35)}
                          className="p-1 rounded bg-slate-800 border border-slate-600/55 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <input
                          type="range"
                          aria-label="Zoom distance"
                          min={0}
                          max={1000}
                          value={zoomInSliderVal}
                          onChange={(e) => handleZoomSlider(Number(e.target.value))}
                          className="w-full accent-sky-400 h-1.5 cursor-pointer"
                        />
                        <button
                          type="button"
                          aria-label="Zoom in"
                          onClick={() => onZoomStep(0.74)}
                          className="p-1 rounded bg-slate-800 border border-slate-600/55 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-0.5">
                      <div className="flex justify-between text-[10.5px]">
                        <span className="inline-flex items-center gap-1 text-amber-200 font-semibold">
                          <RotateCw className="w-3 h-3" />
                          Rotate Disk
                        </span>
                        <span className="font-mono-tabular text-amber-300">{snap.camRotDeg}°</span>
                      </div>
                      <input
                        type="range"
                        aria-label="Disk rotation degrees"
                        min={0}
                        max={360}
                        value={snap.camRotDeg}
                        onChange={(e) => onSetDiskRotationDeg(Number(e.target.value))}
                        className="w-full accent-amber-400 h-1.5 cursor-pointer"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[10.5px]">
                        <span className="inline-flex items-center gap-1 text-indigo-300 font-semibold">
                          <RefreshCw className="w-3 h-3" />
                          Flip Plate
                        </span>
                        <span className="font-mono-tabular text-indigo-200">
                          {snap.globeMode ? 'Globe lock' : `${normFlipDeg}°`}
                        </span>
                      </div>
                      <input
                        type="range"
                        aria-label="Flip disk 360 degrees"
                        disabled={snap.globeMode}
                        min={0}
                        max={360}
                        value={normFlipDeg}
                        onChange={(e) => onSetDiskFlipDeg(Number(e.target.value))}
                        className="w-full accent-indigo-400 h-1.5 cursor-pointer disabled:opacity-40"
                      />
                      <div className="grid grid-cols-4 gap-1">
                        <button
                          type="button"
                          disabled={snap.globeMode}
                          onClick={() => onSetDiskFlipDeg(0)}
                          className={`py-0.5 rounded border text-[9.5px] cursor-pointer disabled:opacity-40 ${
                            !snap.flipped && !snap.globeMode
                              ? 'bg-sky-600/80 text-white border-sky-400'
                              : 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          0°
                        </button>
                        <button
                          type="button"
                          disabled={snap.globeMode}
                          onClick={() => onSetDiskFlipDeg(180)}
                          className={`py-0.5 rounded border text-[9.5px] cursor-pointer disabled:opacity-40 ${
                            snap.flipped && !snap.globeMode
                              ? 'bg-indigo-600/85 text-white border-indigo-400'
                              : 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          180°
                        </button>
                        <button
                          type="button"
                          disabled={snap.globeMode}
                          onClick={() => onSetFlipAxis('x')}
                          className={`py-0.5 rounded border text-[9.5px] cursor-pointer disabled:opacity-40 ${
                            snap.flipAxis === 'x'
                              ? 'bg-amber-500/25 text-amber-200 border-amber-400'
                              : 'bg-slate-800 text-slate-400 border-slate-700'
                          }`}
                        >
                          Axis X
                        </button>
                        <button
                          type="button"
                          disabled={snap.globeMode}
                          onClick={() => onSetFlipAxis('z')}
                          className={`py-0.5 rounded border text-[9.5px] cursor-pointer disabled:opacity-40 ${
                            snap.flipAxis === 'z'
                              ? 'bg-amber-500/25 text-amber-200 border-amber-400'
                              : 'bg-slate-800 text-slate-400 border-slate-700'
                          }`}
                        >
                          Axis Z
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-700/45">
                    <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-800/80 border border-slate-600/55 text-[10px] font-medium text-slate-200 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={snap.layers.cityLabels}
                        onChange={(e) => onSetLayer('cityLabels', e.target.checked)}
                        className="accent-sky-400 rounded cursor-pointer"
                      />
                      <span>City Names</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-800/80 border border-slate-600/55 text-[10px] font-medium text-slate-200 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={snap.layers.geoLabels}
                        onChange={(e) => onSetLayer('geoLabels', e.target.checked)}
                        className="accent-sky-400 rounded cursor-pointer"
                      />
                      <span>Regions</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-3 gap-1 pt-1 border-t border-slate-700/45">
                    <button
                      type="button"
                      onClick={onToggleMainBar}
                      className={`py-1 rounded-lg border text-[10px] cursor-pointer ${
                        mainBarVisible
                          ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                          : 'bg-slate-800/85 border-slate-600/55 text-slate-300'
                      }`}
                    >
                      Top Bar
                    </button>
                    <button
                      type="button"
                      onClick={onOpenImpressum}
                      className="inline-flex items-center justify-center gap-1 py-1 rounded-lg bg-slate-800/85 border border-slate-600/55 text-[10px] text-sky-200 hover:border-sky-400 cursor-pointer"
                    >
                      <Info className="w-3 h-3" />
                      About
                    </button>
                    <button
                      type="button"
                      onClick={onZenMode}
                      className="inline-flex items-center justify-center gap-1 py-1 rounded-lg bg-slate-800/85 border border-slate-600/55 text-[10px] text-rose-200 hover:border-rose-400 cursor-pointer"
                    >
                      <EyeOff className="w-3 h-3" />
                      Zen
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* RACE: Playful 1-Minute World Geography Race Launcher & Options */}
            {activeTab === 'race' && (() => {
              const activeMeta =
                RACE_TRACK_METAS.find((m) => m.id === selectedRaceTrack) ?? RACE_TRACK_METAS[0];
              const subId = selectedRaceSubMap[activeMeta.id] || activeMeta.defaultSubRouteId;
              const recKey = makeRecordKey(activeMeta.id, subId, snap.race.difficulty);
              const bestSec = snap.race.recordsByTrack[recKey];

              return (
                <div className="space-y-2">
                  <div className="grid grid-cols-1 gap-1.5">
                    {RACE_TRACK_METAS.map((track) => {
                      const isSel = selectedRaceTrack === track.id;
                      const isLive = snap.race.active && snap.race.trackId === track.id;
                      const trackBestKey = makeRecordKey(
                        track.id,
                        selectedRaceSubMap[track.id] || track.defaultSubRouteId,
                        snap.race.difficulty
                      );
                      const trackBest = snap.race.recordsByTrack[trackBestKey];
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={(e) => {
                            setSelectedRaceTrack(track.id);
                            if (track.id === 'continent-circle' && onOpenContinentPicker) {
                              onOpenContinentPicker();
                            }
                            blurOnDone(e);
                          }}
                          className={`text-left rounded-lg border p-2 cursor-pointer transition-colors ${
                            isSel
                              ? 'bg-amber-500/18 border-amber-400 text-slate-100'
                              : 'bg-slate-900/75 border-slate-700/80 text-slate-300 hover:border-sky-400/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white truncate">
                              {track.id === 'tropics-bus' && (
                                <Bus className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                              )}
                              {track.id === 'emergency-flights' && (
                                <Plane className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                              )}
                              {track.id === 'history-wonders' && (
                                <Bus className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                              )}
                              {track.id === 'pyramid-circuit' && (
                                <Landmark className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                              )}
                              {track.id === 'analemma-africa' && (
                                <Plane className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                              )}
                              {track.id === 'eclipse-chase' && (
                                <Sun className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                              )}
                              {track.id === 'antarctica-circle' && (
                                <Mountain className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                              )}
                              {track.id === 'continent-circle' && (
                                <Globe2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                              )}
                              {track.id === 'subsea-trenches' && (
                                <Waves className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                              )}
                              {track.id === 'telecom-cables' && (
                                <Cable className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                              )}
                              {track.id === 'yacht-current' && (
                                <Anchor className="w-3.5 h-3.5 text-teal-300 shrink-0" />
                              )}
                              {track.id === 'river-current' && (
                                <Waves className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                              )}
                              {track.id === 'iss-orbit' && (
                                <Orbit className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                              )}
                              <span className="truncate">{track.title}</span>
                            </span>
                            {isLive ? (
                              <span className="text-[10px] font-bold text-emerald-300 shrink-0">
                                Active
                              </span>
                            ) : trackBest ? (
                              <span className="inline-flex items-center gap-0.5 font-mono-tabular text-[10px] text-amber-300 shrink-0">
                                <Trophy className="w-2.5 h-2.5" />
                                {trackBest.toFixed(1)}s
                              </span>
                            ) : null}
                          </div>
                          <p className="text-[10.5px] text-slate-300 mt-1 line-clamp-2 leading-snug">
                            {track.subtitle}
                          </p>
                          <div className="text-[9.5px] text-cyan-300 mt-1 truncate">
                            {track.surfaceNote}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Quick-Launch Tourist Bus Solar Belts, Continent Loops & Celestial Races */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-700/45">
                    <span className="text-[10px] uppercase tracking-wider font-semibold text-rose-300 mr-1">
                      Fast Orbits &amp; Races:
                    </span>
                    {(
                      [
                        ['emergency-16-world-tour', '16 Emergency Landings Plane (Below Road)', 'emergency-flights'],
                        ['emergency-sfo-moscow-dubai', 'EK226: SFO → Moscow → Dubai', 'emergency-flights'],
                        ['emergency-qf64-perth', 'QF64: JNB → Perth → SYD', 'emergency-flights'],
                        ['emergency-qantas-southern', 'QF28: SCL → Christchurch → SYD', 'emergency-flights'],
                        ['pyramid-global-tour', 'Pyramids World Race (Japan→Giza→Americas)', 'pyramid-circuit'],
                        ['pyramid-underwater-express', 'Underwater Pyramids 95s', 'pyramid-circuit'],
                        ['10-wonders-grand', '10 Wonders 3m Bus (10m Seabed)', 'history-wonders'],
                        ['10-wonders-90s', '10 Wonders 90s Express', 'history-wonders'],
                        ['equator-tour', 'Equator 0° Bus', 'tropics-bus'],
                        ['cancer-tour', 'Cancer 23.4°N Bus', 'tropics-bus'],
                        ['capricorn-tour', 'Capricorn 23.4°S Bus', 'tropics-bus'],
                        ['triple-belt-grand', '3-Belt Bus Tour', 'tropics-bus'],
                        ['africa-analemma-plane', 'Africa Analemma Plane', 'analemma-africa'],
                        ['eclipse-2027-luxor', '2027 Luxor Eclipse', 'eclipse-chase'],
                        ['eclipse-2026-greenland', '2026 Arctic Eclipse', 'eclipse-chase'],
                        ['antarctica-665', 'Antarctica Ring', 'antarctica-circle'],
                        ['new-zealand-circle', 'Zealandia -3km → NZ → Aus', 'continent-circle'],
                        ['australia-circle', 'Australia Loop', 'continent-circle'],
                        ['asia-circle', 'Asia Loop', 'continent-circle'],
                        ['europe-circle', 'Europe Loop', 'continent-circle'],
                        ['africa-circle', 'Africa Coast', 'continent-circle'],
                        ['north-america-circle', 'North America', 'continent-circle'],
                        ['south-america-circle', 'South America', 'continent-circle'],
                        ['greenland-circle', 'Greenland Loop', 'continent-circle'],
                        ['river-nile', 'Nile River (Africa 6,650km)', 'river-current'],
                        ['river-amazon', 'Amazon River (S. America 6,400km)', 'river-current'],
                        ['river-yangtze', 'Yangtze River (Asia 6,300km)', 'river-current'],
                        ['river-mississippi', 'Mississippi–Missouri (N. America)', 'river-current'],
                        ['river-volga', 'Volga River (Europe 3,530km)', 'river-current'],
                        ['river-murray-darling', 'Murray–Darling (Australia)', 'river-current'],
                      ] as Array<[string, string, RaceTrackId]>
                    ).map(([routeId, label, trackKind]) => {
                      const activeQuick =
                        snap.race.active && snap.race.subRouteId === routeId;
                      return (
                        <button
                          key={routeId}
                          type="button"
                          onClick={(e) => {
                            setSelectedRaceTrack(trackKind);
                            setSelectedRaceSubMap((prev) => ({
                              ...prev,
                              [trackKind]: routeId,
                            }));
                            if (snap.race.active && onFastSwapOrbit) {
                              onFastSwapOrbit(trackKind, routeId);
                            } else {
                              onStartRace(trackKind, routeId);
                            }
                            onSelectTab(null);
                            blurOnDone(e);
                          }}
                          className={`px-2 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer transition-colors ${
                            activeQuick
                              ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                              : trackKind === 'river-current'
                                ? 'bg-cyan-950/75 border-cyan-400/60 text-cyan-200 hover:border-cyan-300'
                                : trackKind === 'emergency-flights'
                                  ? 'bg-sky-950/75 border-sky-400/60 text-sky-200 hover:border-sky-300'
                                  : trackKind === 'eclipse-chase'
                                    ? 'bg-purple-950/70 border-purple-500/60 text-purple-200 hover:border-purple-300'
                                    : trackKind === 'analemma-africa'
                                      ? 'bg-amber-950/60 border-amber-500/60 text-amber-200 hover:border-amber-300'
                                      : 'bg-slate-900/85 border-slate-600/70 text-emerald-200 hover:border-emerald-400'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Track Sub-Route + Options + Start / Fullscreen Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-700/50">
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label="Choose circuit or corridor"
                        value={subId}
                        onChange={(e) => {
                          const nextVal = e.target.value;
                          setSelectedRaceSubMap((prev) => ({
                            ...prev,
                            [activeMeta.id]: nextVal,
                          }));
                          e.currentTarget.blur();
                        }}
                        className="w-full min-w-0 bg-slate-900 border border-slate-600/70 rounded-lg px-2 py-1 text-[10.5px] text-slate-100 cursor-pointer"
                      >
                        {activeMeta.subRoutes.map((sr) => (
                          <option key={sr.id} value={sr.id}>
                            {sr.label} ({sr.lengthKm.toLocaleString('en-US')} km)
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label="Race camera distance"
                        value={snap.race.cameraMode}
                        onChange={(e) => {
                          onSetRaceCameraMode(e.target.value as RaceCameraMode);
                          e.currentTarget.blur();
                        }}
                        className="bg-slate-900 border border-slate-600/70 rounded-lg px-2 py-1 text-[11px] text-slate-100 cursor-pointer"
                      >
                        <option value="high10km">10 km Panoramic Start</option>
                        <option value="chase15m">Chase View</option>
                        <option value="spotter">Wide Continent View</option>
                        <option value="moon">Moon Orbit View</option>
                        <option value="cockpit">Open-Deck / Cockpit</option>
                        <option value="overhead">Plane Overview</option>
                      </select>

                      <select
                        aria-label="Race difficulty"
                        value={snap.race.difficulty}
                        onChange={(e) => {
                          onSetRaceDifficulty(e.target.value as RaceDifficulty);
                          e.currentTarget.blur();
                        }}
                        className="bg-slate-900 border border-slate-600/70 rounded-lg px-2 py-1 text-[11px] text-slate-100 cursor-pointer"
                      >
                        <option value="chill">Chill Pace</option>
                        <option value="standard">Standard (~60s)</option>
                        <option value="turbo">Turbo Pro</option>
                      </select>

                      <button
                        type="button"
                        onClick={(e) => {
                          onSetRaceSteerAssist(!snap.race.steerAssist);
                          blurOnDone(e);
                        }}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                          snap.race.steerAssist
                            ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                            : 'bg-slate-800 border-slate-600 text-slate-300'
                        }`}
                      >
                        Steer Assist: {snap.race.steerAssist ? 'ON' : 'OFF'}
                      </button>

                      {bestSec !== undefined && (
                        <span className="font-mono-tabular text-[11px] text-amber-300 font-semibold">
                          Record: {bestSec.toFixed(1)}s
                        </span>
                      )}
                      {activeMeta.id === 'emergency-flights' && (
                        <button
                          type="button"
                          onClick={() => {
                            setAntiqueSubView('diversions');
                            onSelectTab('antiqueMaps');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-400/55 bg-rose-500/20 hover:bg-rose-500/35 text-rose-100 text-[10.5px] font-semibold cursor-pointer"
                        >
                          <Plane className="w-3 h-3" />
                          Route Diff &amp; Headlines in History
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          onToggleFullscreen();
                          blurOnDone(e);
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                          isFullscreen
                            ? 'bg-amber-500/85 border-amber-300 text-slate-950'
                            : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-100'
                        }`}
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

                      {snap.race.active && (
                        <button
                          type="button"
                          onClick={(e) => {
                            onStopRace();
                            blurOnDone(e);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-[11px] font-semibold text-white cursor-pointer"
                        >
                          <Square className="w-3 h-3" />
                          Stop
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          onStartRace(activeMeta.id, subId);
                          onSelectTab(null);
                          blurOnDone(e);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 border border-amber-300 text-slate-950 font-bold text-xs cursor-pointer shadow"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        {snap.race.active && snap.race.trackId === activeMeta.id
                          ? 'Restart Race'
                          : 'Start 1-Min Race'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
          )}
        </section>
      )}

      {/* Compact Centered Bottom Navigation Bar on Desktop · Full-Width on Mobile */}
      <div
        className="fixed bottom-2 left-2 right-2 z-30 flex justify-center pointer-events-none"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <nav
          aria-label="iOS Observatory Bottom Navigation"
          className="pointer-events-auto w-full md:w-auto md:max-w-[850px] bg-[#0a101d]/92 backdrop-blur-md border border-slate-400/22 rounded-2xl shadow-2xl px-1.5 py-1 flex items-center gap-1"
        >
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar sm:grid sm:grid-cols-11 sm:gap-1 flex-1 min-w-0">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={item.active}
                onClick={(e) => {
                  handleNavTap(item.id);
                  blurOnDone(e);
                }}
                className={`relative shrink-0 min-w-[62px] sm:min-w-[64px] flex flex-col items-center justify-center gap-0.5 min-h-[42px] sm:min-h-[38px] px-1.5 py-0.5 rounded-xl border text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  item.active
                    ? `${item.activeBgClass} shadow`
                    : 'bg-slate-900/40 border-transparent text-slate-300 hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                {item.renderIcon(`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${item.active ? 'text-white' : item.accentClass}`)}
                <span className="truncate leading-none">{item.label}</span>
                {item.badge && (
                  <span className="absolute top-0.5 right-0.5 min-w-[13px] h-[13px] px-1 rounded-full bg-cyan-400 text-slate-950 font-mono-tabular text-[8px] font-bold flex items-center justify-center leading-none">
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-1 shrink-0 pl-0.5">
            <button
              type="button"
              title="Minimize bottom navbar"
              aria-label="Minimize bottom navbar"
              onClick={(e) => {
                onHideNavbar();
                blurOnDone(e);
              }}
              className="flex items-center justify-center w-7 h-[20px] sm:h-[36px] sm:w-7 rounded-lg bg-slate-800/85 hover:bg-slate-700 text-slate-200 border border-slate-600/55 cursor-pointer shrink-0 transition-colors"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="Close bottom navbar & clean view"
              aria-label="Close bottom navbar"
              onClick={(e) => {
                onZenMode();
                blurOnDone(e);
              }}
              className="flex items-center justify-center w-7 h-[20px] sm:h-[36px] sm:w-7 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white border border-rose-400 cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </nav>
      </div>
    </>
  );
};
