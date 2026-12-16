import React, { useEffect, useRef, useState } from 'react';
import {
  Anchor,
  ArrowUp,
  Bus,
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
  Landmark,
  Layers,
  LayoutGrid,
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
  Pencil,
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
  Trophy,
  Undo2,
  Video,
  Waves,
  X,
} from 'lucide-react';
import { makeRecordKey, RACE_TRACK_METAS } from '../data/raceTracks';
import {
  NPC_MOON_AGL_M,
  NPC_SUN_AGL_M,
  WIREFRAME_COLOR_SWATCHES,
  aglToSliderValue,
  sliderValueToAgl,
} from '../engine/astronomy';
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
  onOpenSkySubTab: (subTab: SkySubTab) => void;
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
  onFocusIssOverview: (subject: 'flights' | 'yachts' | 'iss' | 'cables' | 'weather' | 'disasters') => void;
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
  { id: 'stratos35km', label: '35 km', title: 'Felix Baumgartner Stratos Height (35 km AGL)', agl: 35000 },
  { id: 'iss', label: 'ISS 400k', title: 'ISS Orbital View (400 km AGL)', agl: 400000 },
  { id: 'moon', label: 'Moon', title: 'Moon Orbit Height (~4,003 km AGL)', agl: NPC_MOON_AGL_M },
  { id: 'sun', label: 'Sun', title: 'Sun Orbit Height (~4,804 km AGL)', agl: NPC_SUN_AGL_M },
];

const LIVE_OVERLAY_LAYERS: Array<[keyof LayerToggles, string]> = [
  ['flightRoutes', 'Flight Routes & Planes'],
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
  { id: 'twoRing', label: '2 Rings' },
  { id: 'equatorRing', label: '1 Equator' },
  { id: 'fourPoleDielectric', label: '4×90° Funnel' },
  { id: 'planeOfInertia', label: 'Big Apple' },
  { id: 'birkelandHelix', label: 'Birkeland' },
  { id: 'doubleTorusCell', label: 'Ferrocell' },
  { id: 'kobayashiOuterRing', label: 'Kobayashi Outer' },
];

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
  ['moonTrack', 'Moon Analemma'],
  ['constellations', 'Constellations (N & S)'],
  ['coffeeCup', 'Coffee Cup'],
  ['secondSunCusp', '2nd Sun Cusp'],
  ['kobayashiOuter', 'Kobayashi 32 Lands'],
  ['antarcticaPins', 'Antarctica Stations (34)'],
  ['cityLabels', 'City Names (Walk & Map)'],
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

const FLYOUT_TITLES: Record<FlyoutKey, string> = {
  inspect: 'Inspect Modes & Mesh',
  viewpoint: 'Views, Globe & Flat Sea',
  craft: 'Flights, Yachts, Wx, Cables & ISS',
  race: 'World Geography Race (~60s)',
  sun: 'Sun, Moon, Eclipses & TFE',
  magnetism: 'Magnetism, Aurora & CERN',
  surface: 'Wireframe, Surface & Antique Maps',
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
  onOpenSkySubTab,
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
  const [selectedRaceTrack, setSelectedRaceTrack] = useState<RaceTrackId>(snap.race.trackId);
  const [selectedRaceSubMap, setSelectedRaceSubMap] = useState<Record<string, string>>({});

  const { setPanelRef, dragStyle, isDragging, resetPosition, dragHandleProps } =
    useDraggablePanel({ disabled: !menu.open });

  // Reset drag & flyout state on open position change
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

  const menuW = Math.min(280, vw - 20);
  const menuH = Math.min(580, vh - 20);
  const menuLeft = Math.max(10, Math.min(menu.x, vw - menuW - 10));
  const menuTop = Math.max(10, Math.min(menu.y, Math.max(10, vh - menuH - 10)));

  const flyoutW = 290;
  const canOpenRight = menuLeft + menuW + 8 + flyoutW <= vw - 10;
  const flyoutLeft = canOpenRight
    ? menuLeft + menuW + 8
    : Math.max(10, menuLeft - flyoutW - 8);
  const flyoutTop = Math.max(10, Math.min(menuTop, Math.max(10, vh - 500)));

  const activeModeLabel = INSPECTION_MODES.find((m) => m.id === snap.mode)?.label ?? snap.mode;
  const isPaused = snap.speedValue === '0';
  const isPlayingForward = !isPaused && snap.timeDir > 0;
  const isPlayingReverse = !isPaused && snap.timeDir < 0;

  const toggleFlyout = (key: FlyoutKey) => {
    setActiveFlyout((prev) => (prev === key ? null : key));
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

          {/* Wireframe Mesh Box + Minimal Color Square */}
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
          {/* Separated Travel / Altitude Presets */}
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

          {/* Separated Globe & Disk Camera Controls */}
          <div className="space-y-1.5 pt-1.5 border-t border-slate-700/55">
            <div className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
              Globe &amp; Disk Orientation
            </div>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                aria-pressed={snap.globeMode}
                onClick={onToggleGlobe}
                className={`inline-flex items-center justify-center gap-1 py-1.5 rounded text-[10.5px] font-semibold border cursor-pointer ${
                  snap.globeMode
                    ? 'bg-sky-500 text-slate-950 border-sky-300'
                    : 'bg-slate-900/80 text-slate-200 border-slate-700/60 hover:border-sky-400'
                }`}
              >
                <Globe2 className="w-3 h-3" />
                {snap.globeMode ? 'Earth plane view' : 'Globus view'}
              </button>
              <button
                type="button"
                disabled={snap.globeMode}
                onClick={onToggleFlip}
                className={`col-span-2 inline-flex items-center justify-center gap-1 py-1.5 rounded text-[10.5px] border ${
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
                    active: snap.mode !== 'bathymetry' && snap.layers.flatOceans && snap.layers.water,
                    onSelect: () => {
                      if (snap.mode === 'bathymetry') onToggleMode('terrain');
                      onSetLayer('flatOceans', true);
                      onSetLayer('water', true);
                    },
                  },
                  {
                    id: 'flat-clear',
                    label: 'Flat Sea · Clear',
                    active: snap.mode !== 'bathymetry' && snap.layers.flatOceans && !snap.layers.water,
                    onSelect: () => {
                      if (snap.mode === 'bathymetry') onToggleMode('terrain');
                      onSetLayer('flatOceans', true);
                      onSetLayer('water', false);
                    },
                  },
                  {
                    id: 'relief-water',
                    label: '3D Ocean · Water',
                    active: snap.mode !== 'bathymetry' && !snap.layers.flatOceans && snap.layers.water,
                    onSelect: () => {
                      if (snap.mode === 'bathymetry') onToggleMode('terrain');
                      onSetLayer('flatOceans', false);
                      onSetLayer('water', true);
                    },
                  },
                  {
                    id: 'drained-seabed',
                    label: 'Drained Seabed',
                    active: snap.mode !== 'bathymetry' && !snap.layers.flatOceans && !snap.layers.water,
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

          {/* WASD, Map Label Checkboxes & Eye Height */}
          <div className="pt-1.5 border-t border-slate-700/55 space-y-1.5">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10.5px] text-slate-300">Steuerung / WASD</span>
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

            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  ['cityLabels', 'Cities'],
                  ['peakLabels', 'Peaks'],
                  ['geoLabels', 'Regions'],
                ] as Array<[keyof LayerToggles, string]>
              ).map(([k, lbl]) => (
                <label
                  key={k}
                  className={`flex items-center gap-1.5 px-1.5 py-1 rounded border text-[10px] font-medium cursor-pointer select-none ${
                    snap.layers[k]
                      ? 'bg-sky-500/20 border-sky-400/70 text-sky-100'
                      : 'bg-slate-900/75 border-slate-700/60 text-slate-400'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={snap.layers[k]}
                    onChange={(e) => onSetLayer(k, e.target.checked)}
                    className="accent-sky-400 rounded cursor-pointer shrink-0"
                  />
                  <span className="truncate">{lbl}</span>
                </label>
              ))}
            </div>

            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  ['flights', 'Flights'],
                  ['yachts', 'Yachts'],
                  ['iss', 'ISS'],
                  ['cables', 'Cables'],
                ] as const
              ).map(([subj, lbl]) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => {
                    onFocusIssOverview(subj);
                    onClose();
                  }}
                  className="py-1 px-1 rounded text-[9.5px] font-semibold bg-cyan-500/15 hover:bg-cyan-500/30 border border-cyan-400/45 text-cyan-100 cursor-pointer truncate"
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="px-2 py-1.5 rounded bg-slate-900/70 border border-slate-700/55">
              <div className="flex justify-between text-[10.5px] text-slate-300">
                <span>Lighthouse Height (Z)</span>
                <span className="font-mono-tabular text-amber-300">{formatAglReadout(snap.agl)}</span>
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

          <button
            type="button"
            onClick={() => {
              onFocusRingOfFire();
              onClose();
            }}
            className="w-full py-1.5 px-2 rounded bg-orange-600/25 border border-orange-400/50 text-orange-100 hover:bg-orange-600/40 text-[10.5px] font-medium cursor-pointer"
          >
            Focus Pacific Ring of Fire (Quakes &amp; Volcanoes)
          </button>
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
                      : 'bg-slate-900/75 border-slate-700/60 text-slate-200 hover:border-amber-400/50'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 text-[10.5px] truncate">
                    {track.id === 'tropics-bus' && (
                      <Bus className="w-3 h-3 text-rose-300 shrink-0" />
                    )}
                    {track.id === 'emergency-flights' && (
                      <Plane className="w-3 h-3 text-sky-300 shrink-0" />
                    )}
                    {track.id === 'history-wonders' && (
                      <Bus className="w-3 h-3 text-amber-300 shrink-0" />
                    )}
                    {track.id === 'pyramid-circuit' && (
                      <Landmark className="w-3 h-3 text-amber-300 shrink-0" />
                    )}
                    {track.id === 'analemma-africa' && (
                      <Plane className="w-3 h-3 text-amber-300 shrink-0" />
                    )}
                    {track.id === 'eclipse-chase' && (
                      <Sun className="w-3 h-3 text-purple-300 shrink-0" />
                    )}
                    {track.id === 'antarctica-circle' && (
                      <Mountain className="w-3 h-3 text-amber-300 shrink-0" />
                    )}
                    {track.id === 'continent-circle' && (
                      <Globe2 className="w-3 h-3 text-emerald-300 shrink-0" />
                    )}
                    {track.id === 'subsea-trenches' && (
                      <Waves className="w-3 h-3 text-purple-300 shrink-0" />
                    )}
                    {track.id === 'telecom-cables' && (
                      <Cable className="w-3 h-3 text-cyan-300 shrink-0" />
                    )}
                    {track.id === 'yacht-current' && (
                      <Anchor className="w-3 h-3 text-teal-300 shrink-0" />
                    )}
                    {track.id === 'iss-orbit' && (
                      <Orbit className="w-3 h-3 text-sky-300 shrink-0" />
                    )}
                    <span className="truncate">{track.title}</span>
                  </span>
                  {isLive ? (
                    <span className="text-[9.5px] text-emerald-300 font-bold shrink-0">Active</span>
                  ) : (
                    <span className="text-[9.5px] text-slate-400 truncate max-w-[90px]">
                      {track.subRoutes[0]?.lengthKm.toLocaleString('en-US')} km
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-1">
            {(
              [
                ['emergency-16-world-tour', '16 Landings Plane', 'emergency-flights'],
                ['pyramid-global-tour', 'Pyramids World', 'pyramid-circuit'],
                ['10-wonders-grand', '10 Wonders 3m Bus', 'history-wonders'],
                ['equator-tour', 'Equator 0°', 'tropics-bus'],
                ['cancer-tour', 'Cancer 23°N', 'tropics-bus'],
                ['capricorn-tour', 'Capricorn 23°S', 'tropics-bus'],
                ['africa-analemma-plane', 'Africa Analemma', 'analemma-africa'],
                ['eclipse-2027-luxor', '2027 Eclipse', 'eclipse-chase'],
                ['new-zealand-circle', 'Zealandia → NZ/Aus', 'continent-circle'],
                ['asia-circle', 'Asia Loop', 'continent-circle'],
                ['north-america-circle', 'N. America', 'continent-circle'],
              ] as Array<[string, string, RaceTrackId]>
            ).map(([routeId, label, tKind]) => (
              <button
                key={routeId}
                type="button"
                onClick={() => {
                  onStartRace(tKind, routeId);
                  onClose();
                }}
                className={`px-1.5 py-1 rounded border text-[10px] font-semibold cursor-pointer truncate ${
                  tKind === 'tropics-bus'
                    ? 'bg-rose-500/15 hover:bg-rose-500/30 border-rose-400/50 text-rose-200'
                    : tKind === 'emergency-flights'
                      ? 'bg-sky-500/15 hover:bg-sky-500/30 border-sky-400/50 text-sky-200'
                      : tKind === 'eclipse-chase'
                        ? 'bg-purple-500/15 hover:bg-purple-500/30 border-purple-400/50 text-purple-200'
                        : tKind === 'analemma-africa'
                          ? 'bg-amber-500/15 hover:bg-amber-500/30 border-amber-400/50 text-amber-200'
                          : 'bg-emerald-500/15 hover:bg-emerald-500/30 border-emerald-400/50 text-emerald-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="space-y-1.5 p-2 rounded-lg bg-slate-900/75 border border-slate-700/55">
            <select
              aria-label="Race route variant"
              value={subId}
              onChange={(e) =>
                setSelectedRaceSubMap((prev) => ({
                  ...prev,
                  [activeMeta.id]: e.target.value,
                }))
              }
              className="w-full bg-slate-950 text-slate-100 border border-slate-600/70 rounded px-2 py-1 text-[10.5px] cursor-pointer"
            >
              {activeMeta.subRoutes.map((sr) => (
                <option key={sr.id} value={sr.id}>
                  {sr.label} ({sr.lengthKm.toLocaleString('en-US')} km)
                </option>
              ))}
            </select>

            <div className="grid grid-cols-2 gap-1">
              <select
                aria-label="Race camera distance"
                value={snap.race.cameraMode}
                onChange={(e) => onSetRaceCameraMode(e.target.value as RaceCameraMode)}
                className="bg-slate-950 text-slate-100 border border-slate-600/70 rounded px-1.5 py-1 text-[10px] cursor-pointer"
              >
                <option value="high10km">10 km Panoramic</option>
                <option value="chase15m">Chase View</option>
                <option value="spotter">Wide Continent</option>
                <option value="moon">Moon Orbit View</option>
                <option value="cockpit">Open-Deck / Cockpit</option>
                <option value="overhead">Plane Overview</option>
              </select>

              <select
                aria-label="Race pace"
                value={snap.race.difficulty}
                onChange={(e) => onSetRaceDifficulty(e.target.value as RaceDifficulty)}
                className="bg-slate-950 text-slate-100 border border-slate-600/70 rounded px-1.5 py-1 text-[10px] cursor-pointer"
              >
                <option value="chill">Chill Pace</option>
                <option value="standard">Standard (~60s)</option>
                <option value="turbo">Turbo Pro</option>
              </select>
            </div>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <label className="inline-flex items-center gap-1.5 text-[10.5px] text-slate-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={snap.race.steerAssist}
                  onChange={(e) => onSetRaceSteerAssist(e.target.checked)}
                  className="accent-emerald-400 rounded cursor-pointer"
                />
                <span>Steer Assist</span>
              </label>

              {bestSec !== undefined && (
                <span className="inline-flex items-center gap-1 font-mono-tabular text-[10px] text-amber-300 font-semibold">
                  <Trophy className="w-3 h-3" />
                  {bestSec.toFixed(1)}s
                </span>
              )}
            </div>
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
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 border border-amber-300 text-slate-950 font-bold text-[11px] cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
              {snap.race.active && snap.race.trackId === activeMeta.id
                ? 'Restart Race'
                : 'Start 1-Min Race'}
            </button>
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

          <div className="pt-1.5 border-t border-slate-700/50 space-y-1.5">
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => onViewConstellationHemisphere('north')}
                className="px-2 py-1 rounded text-[10px] font-semibold bg-indigo-950/75 border border-indigo-400/55 text-indigo-100 hover:bg-indigo-900 cursor-pointer"
              >
                ★ North Night Sky
              </button>
              <button
                type="button"
                onClick={() => onViewConstellationHemisphere('south')}
                className="px-2 py-1 rounded text-[10px] font-semibold bg-sky-950/75 border border-sky-400/55 text-sky-100 hover:bg-sky-900 cursor-pointer"
              >
                ★ South Night Sky
              </button>
            </div>

            {/* TFE Union Glacier 24h Sun & 2nd Sun Dome Checkpoints */}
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
            </div>

            {/* Lunar Phases & Eclipses Quick Controls */}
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

            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => onAnalemmaPreset({ target: 'sun', viewPreset: 'oblique', clearDistractions: true })}
                className="py-1 px-2 rounded text-[10px] font-semibold bg-amber-500/20 border border-amber-400/60 text-amber-100 hover:bg-amber-500/30 cursor-pointer"
              >
                ☀ Sun Analemma
              </button>
              <button
                type="button"
                onClick={() => onAnalemmaPreset({ target: 'moon', viewPreset: 'oblique', clearDistractions: true })}
                className="py-1 px-2 rounded text-[10px] font-semibold bg-sky-500/20 border border-sky-400/60 text-sky-100 hover:bg-sky-500/30 cursor-pointer"
              >
                ☾ Moon Analemma
              </button>
              <button
                type="button"
                onClick={() => onAnalemmaPreset({ viewPreset: 'fromEurope', clearDistractions: true })}
                className="py-1 px-2 rounded text-[10px] font-semibold bg-slate-800 border border-slate-600/60 text-amber-100 hover:border-amber-400 cursor-pointer"
              >
                From Europe ↑
              </button>
              <button
                type="button"
                onClick={() => onAnalemmaPreset({ viewPreset: 'foregroundSpin', clearDistractions: true })}
                className="py-1 px-2 rounded text-[10px] font-semibold bg-slate-800 border border-slate-600/60 text-cyan-200 hover:border-cyan-400 cursor-pointer"
              >
                Spin Earth ⟳
              </button>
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
                <span className="font-mono-tabular text-sky-300">{snap.magDotScale.toFixed(2)}×</span>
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
                <span className="font-mono-tabular text-sky-300">{snap.magLineWidth.toFixed(1)}×</span>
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
                <span className="font-mono-tabular text-teal-300">{snap.auroraIntensity.toFixed(1)}×</span>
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

          {/* Antique Maps (8 Famous World Charts) */}
          <div className="rounded bg-slate-900/75 border border-slate-700/55 p-1.5 space-y-1.5">
            <div className="flex items-center justify-between gap-1.5">
              <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-amber-200">
                <ScrollText className="w-3 h-3" />
                Antique Maps ({HISTORICAL_MAPS.length})
              </span>
              <div className="flex items-center gap-1">
                {onFocusKobayashiOverview && (
                  <button
                    type="button"
                    onClick={() => {
                      onFocusKobayashiOverview();
                      onOpenSkySubTab('tfe');
                      onClose();
                    }}
                    className="px-1.5 py-0.5 rounded text-[9.5px] border bg-teal-500/20 border-teal-400/50 text-teal-100 hover:border-teal-300 cursor-pointer"
                  >
                    Kobayashi 1907
                  </button>
                )}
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
                  Atlas
                </button>
                <button
                  type="button"
                  onClick={() => onSetLayer('historyMap', !snap.layers.historyMap)}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                    snap.layers.historyMap
                      ? 'bg-amber-500 text-slate-950 border-amber-300'
                      : 'bg-slate-800 text-slate-300 border-slate-600/60'
                  }`}
                >
                  {snap.layers.historyMap ? 'On' : 'Off'}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1">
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
            {(() => {
              const curMap =
                HISTORICAL_MAPS.find((m) => m.id === snap.historyMapId) ?? HISTORICAL_MAPS[0];
              return (
                <div className="rounded bg-slate-950/75 border border-amber-500/25 px-2 py-1 text-[9.5px] text-slate-300 leading-snug">
                  <div className="font-semibold text-amber-200 truncate">
                    {curMap.projectionFamily}
                  </div>
                  <div className="text-slate-400 line-clamp-2 mt-0.5">
                    {curMap.cartographyBreakthrough}
                  </div>
                </div>
              );
            })()}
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
          </div>

          <div className="pt-1 border-t border-slate-700/50">
            <div className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400 mb-1">
              <Sparkles className="w-3 h-3 text-amber-300" />
              Optics &amp; Map Labels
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
            onClick={() => onSelectBottomTab(activeBottomTab === 'antiqueMaps' ? null : 'antiqueMaps')}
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

        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={onToggleFullscreen}
            className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded text-[10.5px] font-semibold border cursor-pointer ${
              isFullscreen
                ? 'bg-amber-500 text-slate-950 border-amber-300'
                : 'bg-slate-900/80 text-slate-200 border-slate-700/60 hover:border-sky-400'
            }`}
          >
            {isFullscreen ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
            {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          </button>
          <button
            type="button"
            onClick={() => {
              onZenMode();
              onClose();
            }}
            className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded text-[10.5px] font-semibold bg-slate-900/80 border border-slate-700/60 hover:border-rose-400 text-rose-200 cursor-pointer"
          >
            <EyeOff className="w-3 h-3" />
            Zen Clean Mode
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
        {/* Sticky Draggable Header + Minimize & Red X */}
        <div
          {...dragHandleProps}
          className="sticky top-0 z-10 bg-[#0a101d]/98 border-b border-slate-400/20 px-3 py-2 pr-14 cursor-grab active:cursor-grabbing select-none"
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
                  <Compass className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  Map Options
                </span>
                <span className="font-mono-tabular text-[10px] text-slate-400 truncate">
                  {menu.hitValid
                    ? `${menu.lat.toFixed(1)}°, ${menu.lon.toFixed(1)}°`
                    : 'Space View'}
                </span>
              </>
            )}
          </div>
          <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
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

        {/* Mobile inline flyout fallback */}
        {!minimized && (isMobile && activeFlyout ? (
          <div className="p-2">{renderFlyoutBody(activeFlyout)}</div>
        ) : (
          <div className="p-2 space-y-2">
            {/* Live Overview Strip + TFE / Lunar / Antarctica Shortcuts */}
            <div className="rounded-lg bg-slate-950/75 border border-slate-700/55 p-1.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2 px-0.5 text-[10px] font-mono-tabular text-slate-300">
                <span className="truncate">
                  {new Date(snap.simTimeMs).toISOString().slice(0, 16).replace('T', ' ')} UTC
                </span>
                <span className="text-sky-300 shrink-0">{activeModeLabel}</span>
              </div>
              <div className="flex items-center justify-between gap-1.5 px-0.5 text-[10px] font-mono-tabular text-slate-400">
                <span>
                  ☉ {snap.obsSunAlt.toFixed(0)}° · ☾ {Math.round(snap.moonIllumPct)}% {snap.moonPhaseName}
                </span>
                <span className={snap.cityPair.stops.length >= 2 ? 'text-emerald-300' : 'text-slate-500'}>
                  {snap.cityPair.stops.length > 0 ? `${snap.cityPair.stops.length} stops` : 'No route'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onOpenTfeUnion?.();
                    onClose();
                  }}
                  className={`inline-flex items-center justify-center gap-1 py-1 px-1 rounded text-[9.5px] font-semibold border cursor-pointer truncate ${
                    snap.tfeUnionMode
                      ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                      : 'bg-cyan-950/60 border-cyan-400/45 text-cyan-100 hover:bg-cyan-900/70'
                  }`}
                >
                  <Sun className="w-2.5 h-2.5 shrink-0" />
                  TFE 24h
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenSkySubTab('lunar');
                    onClose();
                  }}
                  className="inline-flex items-center justify-center gap-1 py-1 px-1 rounded text-[9.5px] font-semibold bg-indigo-950/60 border border-indigo-400/45 text-indigo-100 hover:bg-indigo-900/70 cursor-pointer truncate"
                >
                  <Moon className="w-2.5 h-2.5 shrink-0" />
                  Lunar · Ecl
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onFocusAntarcticaOverview();
                    onSelectBottomTab('antarctica');
                    onClose();
                  }}
                  className={`inline-flex items-center justify-center gap-1 py-1 px-1 rounded text-[9.5px] font-semibold border cursor-pointer truncate ${
                    snap.layers.antarcticaPins || activeBottomTab === 'antarctica'
                      ? 'bg-sky-500 text-slate-950 border-sky-300'
                      : 'bg-slate-800/80 border-slate-600/60 text-sky-100 hover:border-sky-400'
                  }`}
                >
                  <Snowflake className="w-2.5 h-2.5 shrink-0" />
                  Antarctica
                </button>
              </div>
              {onFocusKobayashiOverview && (
                <button
                  type="button"
                  onClick={() => {
                    onFocusKobayashiOverview();
                    onOpenSkySubTab('tfe');
                    onClose();
                  }}
                  className={`w-full inline-flex items-center justify-between gap-1.5 py-1 px-2 rounded text-[9.5px] font-semibold border cursor-pointer ${
                    snap.layers.kobayashiOuter
                      ? 'bg-teal-500/20 border-teal-400/60 text-teal-100 hover:bg-teal-500/30'
                      : 'bg-slate-800/80 border-slate-600/60 text-teal-200 hover:border-teal-400'
                  }`}
                >
                  <span className="inline-flex items-center gap-1 truncate">
                    <Compass className="w-3 h-3 text-teal-300 shrink-0" />
                    Kobayashi Map (Jan 1907) · Explore 32 Lands
                  </span>
                  <span className="font-mono-tabular text-[9px] text-teal-300 shrink-0">
                    {snap.selectedKobayashiLandId ? `#${snap.selectedKobayashiLandId}` : '32'}
                  </span>
                </button>
              )}
            </div>

            {/* Section 1: Location, Custom Route Flight & Measure */}
            {(menu.hitValid ||
              snap.ruler.points.length > 0 ||
              snap.cityPair.stops.length > 0 ||
              snap.cityPair.drawOnMapMode) && (
              <div className="rounded-lg bg-slate-900/70 border border-slate-700/60 p-1.5 space-y-1">
                <div className="flex items-center justify-between px-1 text-[9px] uppercase tracking-wider font-semibold text-amber-300/90">
                  <span>Location, Route &amp; Measure</span>
                  {snap.cityPair.stops.length > 0 && (
                    <span className="font-mono-tabular text-sky-300 normal-case">
                      {snap.cityPair.stops.length} stop{snap.cityPair.stops.length === 1 ? '' : 's'}
                    </span>
                  )}
                </div>
                {menu.hitValid && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onMoveLighthouse(menu.u, menu.v);
                        onClose();
                      }}
                      className="w-full flex items-center justify-center gap-1.5 px-2 py-1.5 rounded bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 text-[10.5px] font-medium cursor-pointer"
                    >
                      <MapPin className="w-3 h-3 shrink-0" />
                      Set Lighthouse / NPC Here
                    </button>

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
                        Path Start (Here)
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
                        Add Destination
                      </button>
                    </div>
                  </>
                )}

                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onSetCityPairDrawMode(!snap.cityPair.drawOnMapMode);
                      onClose();
                    }}
                    className={`flex items-center justify-center gap-1 px-1.5 py-1 rounded text-[10px] font-semibold border cursor-pointer truncate ${
                      snap.cityPair.drawOnMapMode
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-slate-800/80 hover:border-amber-400/60 border-slate-700 text-amber-200'
                    }`}
                  >
                    <Pencil className="w-3 h-3 shrink-0" />
                    {snap.cityPair.drawOnMapMode ? 'Drawing…' : 'Draw Path'}
                  </button>
                  <button
                    type="button"
                    disabled={snap.cityPair.stops.length < 2}
                    onClick={() => {
                      onStartCityPairFlight();
                      onClose();
                    }}
                    className={`flex items-center justify-center gap-1 px-1.5 py-1 rounded text-[10px] font-semibold border truncate ${
                      snap.cityPair.stops.length >= 2
                        ? 'bg-sky-500 hover:bg-sky-400 border-sky-300 text-slate-950 cursor-pointer'
                        : 'bg-slate-900/50 border-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Plane className="w-3 h-3 shrink-0" />
                    Fly Route
                  </button>
                  <button
                    type="button"
                    disabled={snap.cityPair.stops.length === 0 && !snap.cityPair.drawOnMapMode}
                    onClick={() => {
                      onClearCityPair();
                      onClose();
                    }}
                    className={`flex items-center justify-center gap-1 px-1.5 py-1 rounded text-[10px] border truncate ${
                      snap.cityPair.stops.length > 0 || snap.cityPair.drawOnMapMode
                        ? 'bg-rose-950/60 hover:bg-rose-900/70 border-rose-500/45 text-rose-200 cursor-pointer'
                        : 'bg-slate-900/50 border-slate-800 text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    <Trash2 className="w-3 h-3 shrink-0" />
                    Clear Path
                  </button>
                </div>

                {menu.hitValid && (
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onMeasureFromLighthouse(menu.lat, menu.lon, menu.alt);
                        onClose();
                      }}
                      className="flex items-center justify-center gap-1 px-1.5 py-1 rounded bg-teal-500/15 hover:bg-teal-500/25 border border-teal-400/30 text-teal-200 text-[10px] cursor-pointer truncate"
                    >
                      <Ruler className="w-3 h-3 shrink-0" />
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
                      className="flex items-center justify-center gap-1 px-1.5 py-1 rounded bg-teal-500/15 hover:bg-teal-500/25 border border-teal-400/30 text-teal-200 text-[10px] cursor-pointer truncate"
                    >
                      <Ruler className="w-3 h-3 shrink-0" />
                      {snap.ruler.points.length > 0 ? '+ Waypt' : 'Ruler'}
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyCoords}
                      className="flex items-center justify-center gap-1 px-1.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-slate-200 text-[10px] cursor-pointer truncate"
                    >
                      {copiedCoords ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-300 shrink-0" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 shrink-0" />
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

            {/* Section 2: Views & Ocean Surface */}
            <div className="rounded-lg bg-slate-900/65 border border-slate-700/60 p-1.5 space-y-1">
              <div className="px-1 text-[9px] uppercase tracking-wider font-semibold text-sky-300/90">
                Views &amp; Sea Surface
              </div>
              <button
                type="button"
                aria-pressed={snap.eyeView}
                onClick={onToggleEyeView}
                className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md border font-semibold cursor-pointer transition-colors ${
                  snap.eyeView
                    ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                    : 'bg-amber-500/20 text-amber-100 border-amber-400/50 hover:border-amber-300'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <LighthouseIcon className="w-4 h-4 shrink-0" />
                  {snap.eyeView ? 'Lighthouse View · ON' : 'Lighthouse View'}
                </span>
                <span className="text-[9.5px] font-mono-tabular opacity-85">
                  {snap.eyeView ? 'EXIT' : 'ENTER'}
                </span>
              </button>

              <button
                type="button"
                aria-expanded={activeFlyout === 'viewpoint'}
                onClick={() => toggleFlyout('viewpoint')}
                className={`w-full flex items-center justify-between gap-2 px-2 py-1 rounded transition-colors cursor-pointer ${
                  activeFlyout === 'viewpoint' ? 'bg-amber-500/15 text-amber-200' : 'hover:bg-slate-800/80'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-200">
                  <Globe2 className="w-3.5 h-3.5 text-sky-300" />
                  Globe · Flat Sea · Walk · ISS
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
            </div>

            {/* Section 3: Surface, Inspect & Map Labels */}
            <div className="rounded-lg bg-slate-900/65 border border-slate-700/60 p-1.5 space-y-1">
              <div className="px-1 text-[9px] uppercase tracking-wider font-semibold text-emerald-300/90">
                Inspect, Surface &amp; Labels
              </div>
              <button
                type="button"
                aria-expanded={activeFlyout === 'inspect'}
                onClick={() => toggleFlyout('inspect')}
                className={`w-full flex items-center justify-between gap-2 px-2 py-1 rounded transition-colors cursor-pointer ${
                  activeFlyout === 'inspect' ? 'bg-emerald-500/20 text-emerald-200' : 'hover:bg-slate-800/80'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                  <Eye className="w-3.5 h-3.5" />
                  Inspect Mode
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-mono-tabular text-slate-300">
                  {activeModeLabel}
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                </span>
              </button>

              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={() => onSetLayer('wireframe', !snap.layers.wireframe)}
                  className={`inline-flex items-center gap-1.5 px-2 py-1 rounded text-[10.5px] font-medium border cursor-pointer ${
                    snap.layers.wireframe
                      ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/70'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  <Grid3x3 className="w-3 h-3" />
                  Wireframe {snap.layers.wireframe ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  aria-expanded={activeFlyout === 'surface'}
                  onClick={() => toggleFlyout('surface')}
                  className={`inline-flex items-center gap-0.5 px-2 py-1 rounded text-[10px] border cursor-pointer ${
                    activeFlyout === 'surface'
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                      : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:border-emerald-400'
                  }`}
                >
                  <span>Surface &amp; Maps</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1 pt-0.5">
                {(
                  [
                    ['cityLabels', 'Cities'],
                    ['peakLabels', 'Peaks'],
                    ['geoLabels', 'Regions'],
                  ] as Array<[keyof LayerToggles, string]>
                ).map(([k, lbl]) => (
                  <label
                    key={k}
                    className={`flex items-center gap-1 px-1.5 py-1 rounded border text-[10px] font-medium cursor-pointer select-none ${
                      snap.layers[k]
                        ? 'bg-sky-500/20 border-sky-400/70 text-sky-100'
                        : 'bg-slate-900/75 border-slate-700/60 text-slate-400'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={snap.layers[k]}
                      onChange={(e) => onSetLayer(k, e.target.checked)}
                      className="accent-sky-400 rounded cursor-pointer shrink-0"
                    />
                    <span className="truncate">{lbl}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Section 4: Live Earth & World Geography Race */}
            <div className="rounded-lg bg-slate-900/65 border border-slate-700/60 p-1.5 space-y-1.5">
              <div className="px-1 text-[9px] uppercase tracking-wider font-semibold text-cyan-300/90">
                Live Earth &amp; Race Game
              </div>
              <button
                type="button"
                aria-expanded={activeFlyout === 'craft'}
                onClick={() => toggleFlyout('craft')}
                className={`w-full flex items-center justify-between gap-2 px-2 py-1 rounded transition-colors cursor-pointer ${
                  activeFlyout === 'craft' ? 'bg-cyan-500/15 text-cyan-200' : 'hover:bg-slate-800/80'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-200">
                  <Orbit className="w-3.5 h-3.5 text-cyan-300" />
                  Flights, Wx, Cables &amp; ISS
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>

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

              <button
                type="button"
                aria-expanded={activeFlyout === 'race'}
                onClick={() => toggleFlyout('race')}
                className={`w-full flex items-center justify-between gap-2 px-2 py-1 rounded border transition-colors cursor-pointer ${
                  snap.race.active
                    ? 'bg-amber-500/20 border-amber-400/65 text-amber-200 font-semibold'
                    : activeFlyout === 'race'
                      ? 'bg-amber-500/15 border-amber-400/50 text-amber-200'
                      : 'bg-slate-800/75 border-slate-700/60 text-amber-200 hover:border-amber-400/60'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold">
                  <Flag className="w-3.5 h-3.5 text-amber-300" />
                  1-Min Geography Race
                </span>
                <span className="inline-flex items-center gap-1 text-[10px]">
                  {snap.race.active ? 'Live' : `${RACE_TRACK_METAS.length} Tracks`}
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                </span>
              </button>
            </div>

            {/* Section 5: Sky, Sun & Magnetism */}
            <div className="rounded-lg bg-slate-900/65 border border-slate-700/60 p-1.5 space-y-1.5">
              <div className="px-1 text-[9px] uppercase tracking-wider font-semibold text-indigo-300/90">
                Sky, Sun &amp; Magnetism
              </div>
              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={() => onSetLayer('sunMoon', !snap.layers.sunMoon)}
                  className={`inline-flex items-center gap-1 px-1.5 py-1 rounded text-[10.5px] font-semibold border cursor-pointer ${
                    snap.layers.sunMoon
                      ? 'bg-amber-500/20 text-amber-200 border-amber-400/70'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  <Sun className="w-3 h-3 text-amber-300" />
                  <Moon className="w-3 h-3 text-indigo-300" />
                  {snap.layers.sunMoon ? 'On' : 'Off'}
                </button>

                <div className="inline-flex items-center gap-0.5 p-0.5 rounded bg-slate-950/90 border border-slate-700/60">
                  <button
                    type="button"
                    title="Reverse"
                    onClick={() => onSetTimePlayback('reverse')}
                    className={`p-1 rounded cursor-pointer ${
                      isPlayingReverse ? 'bg-indigo-500 text-white' : 'text-indigo-200 hover:bg-slate-800'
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
                      isPlayingForward ? 'bg-emerald-500 text-slate-950' : 'text-emerald-200 hover:bg-slate-800'
                    }`}
                  >
                    <Play className="w-3 h-3" />
                  </button>
                </div>

                <button
                  type="button"
                  aria-expanded={activeFlyout === 'sun'}
                  onClick={() => toggleFlyout('sun')}
                  className={`inline-flex items-center gap-0.5 px-1.5 py-1 rounded text-[10px] border cursor-pointer ${
                    activeFlyout === 'sun'
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:border-amber-400'
                  }`}
                >
                  <span>Sun</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onSetMagnetismEnabled(!snap.magnetismEnabled)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10.5px] font-semibold border cursor-pointer ${
                      snap.magnetismEnabled
                        ? 'bg-sky-500/25 text-sky-200 border-sky-400/75'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    <Magnet className="w-3 h-3" />
                    Mag {snap.magnetismEnabled ? 'On' : 'Off'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetLayer('aurora', !snap.layers.aurora)}
                    className={`px-1.5 py-1 rounded text-[10px] border cursor-pointer ${
                      snap.layers.aurora
                        ? 'bg-teal-500/25 text-teal-200 border-teal-400/75'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    Aurora
                  </button>
                </div>
                <button
                  type="button"
                  aria-expanded={activeFlyout === 'magnetism'}
                  onClick={() => toggleFlyout('magnetism')}
                  className={`inline-flex items-center gap-0.5 px-1.5 py-1 rounded text-[10px] border cursor-pointer ${
                    activeFlyout === 'magnetism'
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                      : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:border-sky-400'
                  }`}
                >
                  <span>Opts</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Section 6: Workspace & Screen */}
            <div className="rounded-lg bg-slate-900/65 border border-slate-700/60 p-1.5 space-y-1">
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={onToggleFullscreen}
                  className={`inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded text-[10px] font-semibold border cursor-pointer ${
                    isFullscreen
                      ? 'bg-amber-500 text-slate-950 border-amber-300'
                      : 'bg-slate-800/80 text-slate-200 border-slate-700/60 hover:border-sky-400'
                  }`}
                >
                  {isFullscreen ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
                  {isFullscreen ? 'Exit Full' : 'Fullscreen'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onZenMode();
                    onClose();
                  }}
                  className="inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded text-[10px] font-semibold bg-slate-800/80 border border-slate-700/60 hover:border-rose-400 text-rose-200 cursor-pointer"
                >
                  <EyeOff className="w-3 h-3" />
                  Zen Mode
                </button>
              </div>

              <button
                type="button"
                aria-expanded={activeFlyout === 'panels'}
                onClick={() => toggleFlyout('panels')}
                className={`w-full flex items-center justify-between gap-2 px-2 py-1 rounded transition-colors cursor-pointer ${
                  activeFlyout === 'panels' ? 'bg-sky-500/15 text-sky-200' : 'hover:bg-slate-800/80'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-200">
                  <LayoutGrid className="w-3.5 h-3.5 text-sky-300" />
                  All Panels, Trays &amp; Kugel
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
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
                {flyoutMinimized ? <Maximize2 className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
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
