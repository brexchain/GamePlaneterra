import React, { useState } from 'react';
import {
  Activity,
  Anchor,
  ArrowUp,
  Cable,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Compass,
  Eye,
  Flame,
  Footprints,
  Gamepad2,
  Globe2,
  Grid3x3,
  Layers,
  Magnet,
  Maximize2,
  Minus,
  Moon,
  Move,
  Orbit,
  Plane,
  RefreshCw,
  Ruler,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Video,
  Waves,
  X,
} from 'lucide-react';
import {
  NPC_MOON_AGL_M,
  NPC_SUN_AGL_M,
  WIREFRAME_COLOR_SWATCHES,
  aglToSliderValue,
  formatAglDistance,
  sliderValueToAgl,
} from '../engine/astronomy';
import { useDraggablePanel } from '../hooks/useDraggablePanel';
import {
  EngineSnapshot,
  EyeAltitudePreset,
  LayerToggles,
  TerrainMode,
  WasdTarget,
} from '../types/earth';
import { LighthouseIcon } from './LighthouseIcon';

interface SideWorkspaceDockProps {
  visible: boolean;
  onShow: () => void;
  onHide: () => void;
  snap: EngineSnapshot;
  drawerOpen: boolean;
  navRigOpen: boolean;
  sunBarVisible: boolean;
  flightHudOpen: boolean;
  yachtHudOpen: boolean;
  weatherPanelOpen: boolean;
  issHudOpen: boolean;
  mobilePadOpen: boolean;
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
  onSetWireframeColor: (hex: string) => void;
  onSetMagnetismEnabled: (en: boolean) => void;
  onSetLayer: <K extends keyof LayerToggles>(key: K, val: LayerToggles[K]) => void;
  onSetSubseaCableOptions: (opts: { seabedMode?: boolean; showPulses?: boolean }) => void;
  onToggleFlightHud: () => void;
  onToggleYachtHud: () => void;
  onToggleWeatherPanel: () => void;
  onToggleIssHud: () => void;
  onToggleCockpitView: () => void;
  onToggleBowView: () => void;
  onToggleIssCupola: () => void;
  onToggleSunBar: () => void;
  onToggleDrawer: () => void;
  onToggleNavRig: () => void;
  onToggleMobilePad: () => void;
  onInspectBottomCables: () => void;
  onToggleRuler: () => void;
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

const TRAVEL_ALTITUDES: Array<{
  id: EyeAltitudePreset;
  label: string;
  title: string;
  agl: number;
}> = [
  { id: 'diver', label: 'Diver', title: 'Ocean depths seabed diver (~25 m above seafloor)', agl: 25 },
  { id: 'ground', label: 'Walk 0m', title: 'Ground surface walk (0 m AGL)', agl: 0 },
  { id: 'lighthouse', label: '1 km', title: '1 km elevated look', agl: 1000 },
  { id: 'airliner', label: '10 km', title: 'Commercial airliner altitude (10 km)', agl: 10000 },
  { id: 'stratos35km', label: '35 km', title: 'Felix Baumgartner Stratos jump height (35 km)', agl: 35000 },
  { id: 'iss', label: 'ISS 400k', title: 'ISS orbital height (400 km)', agl: 400000 },
  { id: 'moon', label: 'Moon', title: 'Moon orbit height (~4,003 km AGL)', agl: NPC_MOON_AGL_M },
  { id: 'sun', label: 'Sun', title: 'Sun orbit height (~4,804 km AGL)', agl: NPC_SUN_AGL_M },
];

export const SideWorkspaceDock: React.FC<SideWorkspaceDockProps> = ({
  visible,
  onShow,
  onHide,
  snap,
  drawerOpen,
  navRigOpen,
  sunBarVisible,
  flightHudOpen,
  yachtHudOpen,
  weatherPanelOpen,
  issHudOpen,
  mobilePadOpen,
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
  onSetWireframeColor,
  onSetMagnetismEnabled,
  onSetLayer,
  onSetSubseaCableOptions,
  onToggleFlightHud,
  onToggleYachtHud,
  onToggleWeatherPanel,
  onToggleIssHud,
  onToggleCockpitView,
  onToggleBowView,
  onToggleIssCupola,
  onToggleSunBar,
  onToggleDrawer,
  onToggleNavRig,
  onToggleMobilePad,
  onInspectBottomCables,
  onToggleRuler,
}) => {
  const [inspectBoxOpen, setInspectBoxOpen] = useState(true);
  const [inspectOptsOpen, setInspectOptsOpen] = useState(false);
  const [wirePaletteOpen, setWirePaletteOpen] = useState(false);

  const [viewpointBoxOpen, setViewpointBoxOpen] = useState(true);
  const [viewpointOptsOpen, setViewpointOptsOpen] = useState(false);

  const [craftBoxOpen, setCraftBoxOpen] = useState(true);
  const [craftOptsOpen, setCraftOptsOpen] = useState(false);

  const { setPanelRef, dragStyle, isDragging, dragHandleProps } = useDraggablePanel({
    disabled: !visible,
  });

  const blurOnDone = (e: React.SyntheticEvent<HTMLElement>) => {
    (e.currentTarget as HTMLElement).blur();
  };

  if (!visible) {
    return (
      <div
        className="fixed top-[126px] sm:top-[88px] right-0 z-20 flex flex-col items-end gap-4 sm:gap-2 pointer-events-auto"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          title="Expand Right Workspace Boxes (Inspect, Viewpoint, Layers)"
          onClick={(e) => {
            onShow();
            blurOnDone(e);
          }}
          className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 pl-3.5 pr-3 py-2.5 sm:pl-2 sm:pr-2 sm:py-1.5 bg-[#0a101d]/94 border border-r-0 border-emerald-400/50 rounded-l-xl text-xs sm:text-[11px] font-semibold text-emerald-200 hover:border-emerald-300 shadow-xl cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-emerald-300 shrink-0" />
          <Layers className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-emerald-300 shrink-0" />
          <span className="sm:hidden">Panel</span>
          <span className="hidden sm:inline">Workspace</span>
        </button>

        <button
          type="button"
          title={mobilePadOpen ? 'Close Touch D-Pad' : 'Open Touch D-Pad for walking'}
          onClick={(e) => {
            onToggleMobilePad();
            blurOnDone(e);
          }}
          className={`inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 pl-3.5 pr-3 py-2.5 sm:pl-2 sm:pr-2 sm:py-1.5 border border-r-0 rounded-l-xl text-xs sm:text-[11px] font-semibold shadow-lg cursor-pointer ${
            mobilePadOpen
              ? 'bg-amber-500 text-slate-950 border-amber-300'
              : 'bg-[#0a101d]/94 text-slate-200 border-slate-400/30 hover:border-amber-400'
          }`}
        >
          <Gamepad2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
          <span>Pad</span>
        </button>
      </div>
    );
  }

  const activeLayersCount =
    Number(flightHudOpen || snap.layers.flightRoutes) +
    Number(yachtHudOpen || snap.layers.yachtRoutes) +
    Number(weatherPanelOpen || snap.layers.weatherClouds) +
    Number(snap.layers.subseaCables) +
    Number(issHudOpen || snap.layers.issOrbit) +
    Number(snap.layers.disasters);

  return (
    <aside
      ref={setPanelRef}
      aria-label="Inspect, Viewpoint & Craft Side Boxes"
      style={dragStyle}
      className={`fixed top-[124px] sm:top-[88px] right-2 sm:right-3 z-20 w-[min(276px,calc(100vw-16px))] max-h-[calc(100vh-136px)] sm:max-h-[calc(100vh-100px)] overflow-y-auto drawer-scroll bg-[#0a101d]/94 border border-slate-400/20 rounded-xl shadow-2xl pointer-events-auto text-xs text-slate-200 ${
        isDragging ? 'ring-1 ring-emerald-400/70' : ''
      }`}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Draggable Panel Header (Double-click resets position) */}
      <div
        {...dragHandleProps}
        className="flex items-center justify-between gap-2 px-3 py-1.5 bg-slate-900/70 border-b border-slate-700/60 cursor-grab active:cursor-grabbing select-none"
      >
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-100">
          <Move className="w-3 h-3 text-slate-400 shrink-0" />
          <Layers className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>Workspace Boxes</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            title={
              inspectBoxOpen && viewpointBoxOpen && craftBoxOpen
                ? 'Collapse all boxes'
                : 'Expand all boxes'
            }
            onClick={(e) => {
              const allOpen = inspectBoxOpen && viewpointBoxOpen && craftBoxOpen;
              setInspectBoxOpen(!allOpen);
              setViewpointBoxOpen(!allOpen);
              setCraftBoxOpen(!allOpen);
              blurOnDone(e);
            }}
            aria-label={
              inspectBoxOpen && viewpointBoxOpen && craftBoxOpen
                ? 'Minimize all boxes'
                : 'Expand all boxes'
            }
            className="p-1 rounded-md bg-slate-800/85 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer transition-colors"
          >
            {inspectBoxOpen && viewpointBoxOpen && craftBoxOpen ? (
              <Minus className="w-3 h-3" />
            ) : (
              <Maximize2 className="w-3 h-3 text-emerald-300" />
            )}
          </button>
          <button
            type="button"
            title="Collapse Workspace to right edge"
            aria-label="Close Workspace Boxes"
            onClick={(e) => {
              onHide();
              blurOnDone(e);
            }}
            className="p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>

      <div className="p-2 space-y-2">
        {/* ==================== BOX 1: INSPECT ==================== */}
        <section className="rounded-lg bg-slate-900/65 border border-slate-700/60 overflow-hidden">
          <div className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 bg-slate-800/45">
            <button
              type="button"
              onClick={(e) => {
                setInspectBoxOpen((p) => !p);
                blurOnDone(e);
              }}
              className="flex items-center gap-1.5 text-left min-w-0 flex-1 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="text-[11px] font-semibold text-emerald-300">Inspect</span>
              <span className="text-[10px] font-mono-tabular text-slate-400 truncate">
                · {INSPECT_MODES.find((m) => m.id === snap.mode)?.label ?? snap.mode}
              </span>
              {inspectBoxOpen ? (
                <ChevronDown className="w-3 h-3 text-slate-400 ml-auto shrink-0" />
              ) : (
                <ChevronRight className="w-3 h-3 text-slate-400 ml-auto shrink-0" />
              )}
            </button>

            <button
              type="button"
              title="Toggle Inspect mesh & wireframe options"
              aria-expanded={inspectOptsOpen}
              onClick={(e) => {
                setInspectBoxOpen(true);
                setInspectOptsOpen((p) => !p);
                blurOnDone(e);
              }}
              className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border text-[10px] cursor-pointer shrink-0 ${
                inspectOptsOpen
                  ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                  : 'bg-slate-800/80 border-slate-600/50 text-slate-300 hover:border-sky-400'
              }`}
            >
              <span>Opts</span>
              {inspectOptsOpen ? (
                <ChevronDown className="w-2.5 h-2.5" />
              ) : (
                <ChevronRight className="w-2.5 h-2.5" />
              )}
            </button>
          </div>

          {inspectBoxOpen && (
            <div className="p-2 space-y-2 border-t border-slate-700/50">
              <div className="flex flex-wrap gap-1">
                {INSPECT_MODES.map((m) => {
                  const active = snap.mode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      title={
                        active && m.id !== 'terrain'
                          ? `${m.title} (Click again to switch back to Terrain)`
                          : m.title
                      }
                      aria-pressed={active}
                      onClick={(e) => {
                        onToggleMode(m.id);
                        blurOnDone(e);
                      }}
                      className={`px-2 py-1 rounded-md text-[10.5px] font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-500 text-slate-950 border-emerald-300 font-semibold shadow-sm'
                          : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-emerald-400/60'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>

              {inspectOptsOpen && (
                <div className="pt-1.5 border-t border-slate-700/50 space-y-2">
                  {/* Wireframe Mesh On/Off + Minimal Color Square */}
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      aria-pressed={snap.layers.wireframe}
                      onClick={(e) => {
                        onSetLayer('wireframe', !snap.layers.wireframe);
                        blurOnDone(e);
                      }}
                      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded border text-[10.5px] font-medium cursor-pointer ${
                        snap.layers.wireframe
                          ? 'bg-sky-500/20 border-sky-400/75 text-sky-100'
                          : 'bg-slate-800/80 border-slate-600/50 text-slate-300'
                      }`}
                    >
                      <Grid3x3 className="w-3 h-3" />
                      Wireframe {snap.layers.wireframe ? 'On' : 'Off'}
                    </button>

                    <button
                      type="button"
                      title="Wireframe color palette"
                      aria-expanded={wirePaletteOpen}
                      onClick={(e) => {
                        setWirePaletteOpen((p) => !p);
                        blurOnDone(e);
                      }}
                      className="inline-flex items-center gap-1 px-1.5 py-1 rounded bg-slate-800/90 border border-slate-600/60 hover:border-sky-400 cursor-pointer"
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-sm border border-slate-400/70 inline-block"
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
                    <div className="grid grid-cols-5 gap-1 p-1.5 rounded bg-slate-950/80 border border-slate-700/60">
                      {WIREFRAME_COLOR_SWATCHES.map((sw) => {
                        const selected =
                          snap.wireframeColor.toLowerCase() === sw.hex.toLowerCase();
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
                            className={`h-5 rounded border cursor-pointer ${
                              selected
                                ? 'border-sky-300 ring-1 ring-sky-300'
                                : 'border-slate-700 opacity-85 hover:opacity-100'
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

                  {/* Vertical Exaggeration */}
                  <div>
                    <div className="flex justify-between text-[10.5px] text-slate-300">
                      <span>Relief Exaggeration</span>
                      <span className="font-mono-tabular text-amber-300">
                        {snap.exaggeration}×
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="Inspect vertical exaggeration"
                      min={10}
                      max={500}
                      value={snap.exaggeration}
                      onChange={(e) => onSetExaggeration(Number(e.target.value))}
                      onPointerUp={blurOnDone}
                      className="w-full accent-amber-400 h-1.5 cursor-pointer"
                    />
                  </div>

                  {/* Infrared Band Step */}
                  {snap.mode === 'infrared' && (
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">IR Band</span>
                      <div className="flex gap-1">
                        {[250, 500, 1000, 2000].map((step) => (
                          <button
                            key={step}
                            type="button"
                            onClick={() => onSetBandStep(step)}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-mono-tabular border cursor-pointer ${
                              snap.bandStep === step
                                ? 'bg-amber-500 text-slate-950 border-amber-300 font-semibold'
                                : 'bg-slate-800 text-slate-300 border-slate-700'
                            }`}
                          >
                            {step}m
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Mesh Detail */}
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] text-slate-400">Mesh</span>
                    <div className="flex gap-1">
                      {[512, 1024, 1536, 2048].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => onSetMeshDetail(d)}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono-tabular border cursor-pointer ${
                            snap.meshDetail === d
                              ? 'bg-sky-500/80 text-white border-sky-300 font-semibold'
                              : 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* ==================== BOX 2: VIEWPOINT (LIGHTHOUSE + GLOBE + TRAVEL VIEWS) ==================== */}
        <section className="rounded-lg bg-slate-900/65 border border-slate-700/60 overflow-hidden">
          <div className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 bg-slate-800/45">
            <button
              type="button"
              onClick={(e) => {
                setViewpointBoxOpen((p) => !p);
                blurOnDone(e);
              }}
              className="flex items-center gap-1.5 text-left min-w-0 flex-1 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="text-[11px] font-semibold text-amber-200">Viewpoint</span>
              <span className="text-[10px] font-mono-tabular text-slate-400 truncate">
                · {snap.eyeView ? 'Lighthouse' : snap.globeMode ? 'Globus' : 'Earth plane'}
              </span>
              {viewpointBoxOpen ? (
                <ChevronDown className="w-3 h-3 text-slate-400 ml-auto shrink-0" />
              ) : (
                <ChevronRight className="w-3 h-3 text-slate-400 ml-auto shrink-0" />
              )}
            </button>

            <button
              type="button"
              title="Toggle Viewpoint height & WASD options"
              aria-expanded={viewpointOptsOpen}
              onClick={(e) => {
                setViewpointBoxOpen(true);
                setViewpointOptsOpen((p) => !p);
                blurOnDone(e);
              }}
              className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border text-[10px] cursor-pointer shrink-0 ${
                viewpointOptsOpen
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                  : 'bg-slate-800/80 border-slate-600/50 text-slate-300 hover:border-amber-400'
              }`}
            >
              <span>Opts</span>
              {viewpointOptsOpen ? (
                <ChevronDown className="w-2.5 h-2.5" />
              ) : (
                <ChevronRight className="w-2.5 h-2.5" />
              )}
            </button>
          </div>

          {viewpointBoxOpen && (
            <div className="p-2 space-y-2 border-t border-slate-700/50">
              {/* Featured Lighthouse View Button (Most Detailed Close-Up View) */}
              <button
                type="button"
                aria-pressed={snap.eyeView}
                title={
                  snap.eyeView
                    ? 'Exit Lighthouse View back to orbital camera'
                    : 'Enter Lighthouse View — closest terrain inspection with WASD NPC movement'
                }
                onClick={(e) => {
                  onToggleEyeView();
                  blurOnDone(e);
                }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                  snap.eyeView
                    ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow-lg'
                    : 'bg-sky-500/15 border-sky-400/50 text-sky-100 hover:border-emerald-400'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {snap.eyeView ? (
                    <LighthouseIcon className="w-4 h-4 shrink-0" />
                  ) : (
                    <Globe2 className="w-4 h-4 shrink-0" />
                  )}
                  <div className="text-left min-w-0">
                    <div className="text-[11.5px] font-bold leading-tight truncate">
                      {snap.eyeView ? 'Lighthouse · ON' : 'Map'}
                    </div>
                    <div
                      className={`text-[9.5px] truncate ${
                        snap.eyeView ? 'text-slate-900 font-medium' : 'text-slate-300'
                      }`}
                    >
                      {snap.eyeView
                        ? 'Closest ground relief · WASD NPC walk'
                        : 'Orbital map view · Click for Lighthouse POV'}
                    </div>
                  </div>
                </div>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono-tabular font-bold shrink-0 ${
                    snap.eyeView
                      ? 'bg-slate-950/20 text-slate-950'
                      : 'bg-amber-400/20 text-amber-200'
                  }`}
                >
                  {snap.eyeView ? 'OFF' : 'ENTER'}
                </span>
              </button>

              {/* Separated Section A: Globe & Disk Projection */}
              <div className="space-y-1">
                <div className="text-[9.5px] uppercase tracking-wider font-semibold text-slate-400">
                  Globe &amp; Projection
                </div>
                <div className="grid grid-cols-5 gap-1">
                  <button
                    type="button"
                    aria-pressed={snap.globeMode}
                    title={snap.globeMode ? 'Switch back to Earth plane view' : 'Switch to 3D Globus view'}
                    onClick={(e) => {
                      onToggleGlobe();
                      blurOnDone(e);
                    }}
                    className={`col-span-2 inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded border text-[10.5px] font-semibold cursor-pointer ${
                      snap.globeMode
                        ? 'bg-sky-500 text-slate-950 border-sky-300'
                        : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-sky-400'
                    }`}
                  >
                    <Globe2 className="w-3 h-3 shrink-0" />
                    {snap.globeMode ? 'Earth plane view' : 'Globus view'}
                  </button>

                  {snap.globeMode ? (
                    <>
                      <button
                        type="button"
                        onClick={(e) => {
                          onGlobeBodyView('sun');
                          blurOnDone(e);
                        }}
                        className="py-1 rounded border text-[10px] font-medium bg-slate-800/80 text-amber-200 border-slate-600/50 hover:border-amber-400 cursor-pointer"
                      >
                        Sun
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          onGlobeBodyView('moon');
                          blurOnDone(e);
                        }}
                        className="py-1 rounded border text-[10px] font-medium bg-slate-800/80 text-indigo-200 border-slate-600/50 hover:border-indigo-400 cursor-pointer"
                      >
                        Moon
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          onCameraPresetView('top');
                          blurOnDone(e);
                        }}
                        className="py-1 rounded border text-[10px] font-medium bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-sky-400 cursor-pointer"
                      >
                        Top
                      </button>
                    </>
                  ) : (
                    <>
                      {(['top', 'tilt', 'edge'] as const).map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={(e) => {
                            onCameraPresetView(v);
                            blurOnDone(e);
                          }}
                          className="py-1 rounded border text-[10px] font-medium bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-amber-400 capitalize cursor-pointer"
                        >
                          {v}
                        </button>
                      ))}
                    </>
                  )}
                </div>

                {!snap.globeMode && (
                  <button
                    type="button"
                    aria-pressed={snap.flipped}
                    onClick={(e) => {
                      onToggleFlip();
                      blurOnDone(e);
                    }}
                    className={`w-full inline-flex items-center justify-center gap-1.5 py-1 rounded border text-[10px] font-medium cursor-pointer ${
                      snap.flipped
                        ? 'bg-indigo-600/85 text-white border-indigo-400 font-semibold'
                        : 'bg-slate-800/75 text-slate-300 border-slate-600/50 hover:border-indigo-400'
                    }`}
                  >
                    <RefreshCw className="w-3 h-3" />
                    {snap.flipped ? 'Underside Flip · ON' : 'Flip Disk Underside'}
                  </button>
                )}
              </div>

              {/* Separated Section B: Walk / Plane / ISS Travel Presets */}
              <div className="space-y-1 pt-1 border-t border-slate-700/45">
                <div className="text-[9.5px] uppercase tracking-wider font-semibold text-slate-400">
                  Walk · Plane · ISS Heights (Click = On / Off)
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
                        aria-pressed={active}
                        title={active ? `${p.title} — click to turn Off` : p.title}
                        onClick={(e) => {
                          onToggleEyeAltitudePreset(p.id);
                          blurOnDone(e);
                        }}
                        className={`flex flex-col items-center justify-center gap-0.5 py-1 px-0.5 rounded border text-[9.5px] font-medium cursor-pointer transition-colors ${
                          active
                            ? p.id === 'diver'
                              ? 'bg-cyan-400 text-slate-950 border-cyan-200 font-semibold'
                              : 'bg-amber-500 text-slate-950 border-amber-300 font-semibold'
                            : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-amber-400/60'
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

              {viewpointOptsOpen && (
                <div className="pt-1.5 border-t border-slate-700/50 space-y-1.5">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[10px] text-slate-300">WASD Target</span>
                    <div className="inline-flex rounded bg-slate-950/80 border border-slate-700/60 p-0.5 gap-0.5">
                      <button
                        type="button"
                        onClick={() => onSetWasdTarget('lighthouse')}
                        className={`px-2 py-0.5 rounded text-[10px] cursor-pointer ${
                          snap.wasdTarget === 'lighthouse'
                            ? 'bg-amber-500 text-slate-950 font-semibold'
                            : 'text-slate-300'
                        }`}
                      >
                        Lighthouse
                      </button>
                      <button
                        type="button"
                        onClick={() => onSetWasdTarget('map')}
                        className={`px-2 py-0.5 rounded text-[10px] cursor-pointer ${
                          snap.wasdTarget === 'map'
                            ? 'bg-sky-500 text-slate-950 font-semibold'
                            : 'text-slate-300'
                        }`}
                      >
                        Map
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[10px] text-slate-300">
                      <span>Eye Altitude AGL</span>
                      <span className="font-mono-tabular text-amber-300">
                        {formatAglDistance(snap.agl)}
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="Viewpoint eye altitude AGL"
                      min={0}
                      max={1000}
                      step={1}
                      value={aglToSliderValue(snap.agl)}
                      onChange={(e) => onSetAgl(sliderValueToAgl(Number(e.target.value)))}
                      onPointerUp={blurOnDone}
                      className="w-full accent-amber-400 h-1.5 cursor-pointer"
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* ==================== BOX 3: FLIGHTS · YACHTS · WEATHER · CABLES · ISS ==================== */}
        <section className="rounded-lg bg-slate-900/65 border border-slate-700/60 overflow-hidden">
          <div className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 bg-slate-800/45">
            <button
              type="button"
              onClick={(e) => {
                setCraftBoxOpen((p) => !p);
                blurOnDone(e);
              }}
              className="flex items-center gap-1.5 text-left min-w-0 flex-1 cursor-pointer"
            >
              <Orbit className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              <span className="text-[11px] font-semibold text-cyan-200 truncate">
                Flights, Weather, Cables &amp; ISS
              </span>
              <span className="text-[10px] font-mono-tabular text-slate-400 shrink-0">
                {activeLayersCount}/6
              </span>
              {craftBoxOpen ? (
                <ChevronDown className="w-3 h-3 text-slate-400 ml-auto shrink-0" />
              ) : (
                <ChevronRight className="w-3 h-3 text-slate-400 ml-auto shrink-0" />
              )}
            </button>

            <button
              type="button"
              title="Toggle cockpit rides & cable options"
              aria-expanded={craftOptsOpen}
              onClick={(e) => {
                setCraftBoxOpen(true);
                setCraftOptsOpen((p) => !p);
                blurOnDone(e);
              }}
              className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border text-[10px] cursor-pointer shrink-0 ${
                craftOptsOpen
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                  : 'bg-slate-800/80 border-slate-600/50 text-slate-300 hover:border-cyan-400'
              }`}
            >
              <span>Opts</span>
              {craftOptsOpen ? (
                <ChevronDown className="w-2.5 h-2.5" />
              ) : (
                <ChevronRight className="w-2.5 h-2.5" />
              )}
            </button>
          </div>

          {craftBoxOpen && (
            <div className="p-2 space-y-2 border-t border-slate-700/50">
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  aria-pressed={flightHudOpen || snap.layers.flightRoutes}
                  onClick={(e) => {
                    onToggleFlightHud();
                    blurOnDone(e);
                  }}
                  className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded border text-[10.5px] font-medium cursor-pointer transition-colors ${
                    flightHudOpen || snap.layers.flightRoutes
                      ? 'bg-sky-500 text-slate-950 border-sky-300 font-semibold'
                      : 'bg-slate-800/80 text-sky-200 border-slate-600/50 hover:border-sky-400'
                  }`}
                >
                  <Plane className="w-3 h-3 shrink-0" />
                  Flights
                </button>

                <button
                  type="button"
                  aria-pressed={yachtHudOpen || snap.layers.yachtRoutes}
                  onClick={(e) => {
                    onToggleYachtHud();
                    blurOnDone(e);
                  }}
                  className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded border text-[10.5px] font-medium cursor-pointer transition-colors ${
                    yachtHudOpen || snap.layers.yachtRoutes
                      ? 'bg-teal-500 text-slate-950 border-teal-300 font-semibold'
                      : 'bg-slate-800/80 text-teal-200 border-slate-600/50 hover:border-teal-400'
                  }`}
                >
                  <Anchor className="w-3 h-3 shrink-0" />
                  Yachts
                </button>

                <button
                  type="button"
                  aria-pressed={weatherPanelOpen || snap.layers.weatherClouds}
                  onClick={(e) => {
                    onToggleWeatherPanel();
                    blurOnDone(e);
                  }}
                  className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded border text-[10.5px] font-medium cursor-pointer transition-colors ${
                    weatherPanelOpen || snap.layers.weatherClouds
                      ? 'bg-cyan-500 text-slate-950 border-cyan-300 font-semibold'
                      : 'bg-slate-800/80 text-cyan-200 border-slate-600/50 hover:border-cyan-400'
                  }`}
                >
                  <Cloud className="w-3 h-3 shrink-0" />
                  Weather
                </button>

                <button
                  type="button"
                  aria-pressed={snap.layers.subseaCables}
                  onClick={(e) => {
                    onSetLayer('subseaCables', !snap.layers.subseaCables);
                    blurOnDone(e);
                  }}
                  className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded border text-[10.5px] font-medium cursor-pointer transition-colors ${
                    snap.layers.subseaCables
                      ? 'bg-sky-400 text-slate-950 border-sky-200 font-semibold'
                      : 'bg-slate-800/80 text-sky-200 border-slate-600/50 hover:border-sky-400'
                  }`}
                >
                  <Cable className="w-3 h-3 shrink-0" />
                  Cables
                </button>

                <button
                  type="button"
                  aria-pressed={issHudOpen || snap.layers.issOrbit}
                  onClick={(e) => {
                    onToggleIssHud();
                    blurOnDone(e);
                  }}
                  className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded border text-[10.5px] font-medium cursor-pointer transition-colors ${
                    issHudOpen || snap.layers.issOrbit
                      ? 'bg-cyan-400 text-slate-950 border-cyan-200 font-semibold'
                      : 'bg-slate-800/80 text-cyan-200 border-slate-600/50 hover:border-cyan-400'
                  }`}
                >
                  <Orbit className="w-3 h-3 shrink-0" />
                  ISS
                </button>

                <button
                  type="button"
                  aria-pressed={snap.layers.disasters}
                  onClick={(e) => {
                    onSetLayer('disasters', !snap.layers.disasters);
                    blurOnDone(e);
                  }}
                  className={`inline-flex items-center justify-center gap-1 py-1.5 px-1 rounded border text-[10.5px] font-medium cursor-pointer transition-colors ${
                    snap.layers.disasters
                      ? 'bg-orange-500 text-slate-950 border-orange-300 font-semibold'
                      : 'bg-slate-800/80 text-orange-200 border-slate-600/50 hover:border-orange-400'
                  }`}
                >
                  <Flame className="w-3 h-3 shrink-0" />
                  Quakes
                </button>
              </div>

              {craftOptsOpen && (
                <div className="pt-1.5 border-t border-slate-700/50 space-y-1.5">
                  {/* First-Person Ride Views (On/Off toggles) */}
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      aria-pressed={snap.flight.cockpitView}
                      onClick={(e) => {
                        onToggleCockpitView();
                        blurOnDone(e);
                      }}
                      className={`inline-flex items-center justify-center gap-1 py-1 px-1 rounded border text-[10px] font-medium cursor-pointer ${
                        snap.flight.cockpitView
                          ? 'bg-sky-500 text-slate-950 border-sky-300 font-semibold'
                          : 'bg-slate-800/80 text-sky-200 border-slate-600/50 hover:border-sky-400'
                      }`}
                    >
                      <Video className="w-2.5 h-2.5 shrink-0" />
                      Cockpit
                    </button>
                    <button
                      type="button"
                      aria-pressed={snap.yacht.bowView}
                      onClick={(e) => {
                        onToggleBowView();
                        blurOnDone(e);
                      }}
                      className={`inline-flex items-center justify-center gap-1 py-1 px-1 rounded border text-[10px] font-medium cursor-pointer ${
                        snap.yacht.bowView
                          ? 'bg-teal-500 text-slate-950 border-teal-300 font-semibold'
                          : 'bg-slate-800/80 text-teal-200 border-slate-600/50 hover:border-teal-400'
                      }`}
                    >
                      <Anchor className="w-2.5 h-2.5 shrink-0" />
                      Bow Ride
                    </button>
                    <button
                      type="button"
                      aria-pressed={snap.iss.cockpitView}
                      onClick={(e) => {
                        onToggleIssCupola();
                        blurOnDone(e);
                      }}
                      className={`inline-flex items-center justify-center gap-1 py-1 px-1 rounded border text-[10px] font-medium cursor-pointer ${
                        snap.iss.cockpitView
                          ? 'bg-cyan-400 text-slate-950 border-cyan-200 font-semibold'
                          : 'bg-slate-800/80 text-cyan-200 border-slate-600/50 hover:border-cyan-400'
                      }`}
                    >
                      <Orbit className="w-2.5 h-2.5 shrink-0" />
                      Cupola
                    </button>
                  </div>

                  {/* Cables, Bottom Relief & Distance Ruler */}
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      aria-pressed={snap.layers.subseaCables && snap.mode === 'bathymetry'}
                      onClick={(e) => {
                        onInspectBottomCables();
                        blurOnDone(e);
                      }}
                      className={`inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded border text-[10px] cursor-pointer ${
                        snap.layers.subseaCables && snap.mode === 'bathymetry'
                          ? 'bg-purple-500/30 border-purple-400 text-purple-100 font-semibold'
                          : 'bg-slate-800/75 border-slate-600/50 text-slate-300 hover:border-purple-400'
                      }`}
                    >
                      <RefreshCw className="w-2.5 h-2.5" />
                      Bottom Seabed
                    </button>
                    <button
                      type="button"
                      aria-pressed={snap.ruler.active}
                      onClick={(e) => {
                        onToggleRuler();
                        blurOnDone(e);
                      }}
                      className={`inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded border text-[10px] cursor-pointer ${
                        snap.ruler.active
                          ? 'bg-teal-500 text-slate-950 border-teal-300 font-semibold'
                          : 'bg-slate-800/75 border-slate-600/50 text-teal-200 hover:border-teal-400'
                      }`}
                    >
                      <Ruler className="w-2.5 h-2.5" />
                      Measure
                    </button>
                  </div>

                  {/* Cables & Natural Earth Toggles */}
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      aria-pressed={snap.cables.seabedMode}
                      onClick={(e) => {
                        if (!snap.layers.subseaCables) onSetLayer('subseaCables', true);
                        onSetSubseaCableOptions({ seabedMode: !snap.cables.seabedMode });
                        blurOnDone(e);
                      }}
                      className={`inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded border text-[10px] cursor-pointer ${
                        snap.cables.seabedMode
                          ? 'bg-sky-500/25 border-sky-400 text-sky-100 font-semibold'
                          : 'bg-slate-800/75 border-slate-600/50 text-slate-300'
                      }`}
                    >
                      <Activity className="w-2.5 h-2.5" />
                      Seabed Trace
                    </button>
                    <button
                      type="button"
                      aria-pressed={snap.layers.sunMoon}
                      onClick={(e) => {
                        onSetLayer('sunMoon', !snap.layers.sunMoon);
                        blurOnDone(e);
                      }}
                      className={`inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded border text-[10px] cursor-pointer ${
                        snap.layers.sunMoon
                          ? 'bg-amber-500/20 border-amber-400/70 text-amber-100 font-semibold'
                          : 'bg-slate-800/75 border-slate-600/50 text-slate-400'
                      }`}
                    >
                      <Sun className="w-2.5 h-2.5 text-amber-300" />
                      <Moon className="w-2.5 h-2.5 text-indigo-300" />
                      Sun/Moon
                    </button>
                    <button
                      type="button"
                      aria-pressed={snap.layers.aurora}
                      onClick={(e) => {
                        onSetLayer('aurora', !snap.layers.aurora);
                        blurOnDone(e);
                      }}
                      className={`inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded border text-[10px] cursor-pointer ${
                        snap.layers.aurora
                          ? 'bg-teal-500/25 border-teal-400 text-teal-100 font-semibold'
                          : 'bg-slate-800/75 border-slate-600/50 text-slate-400'
                      }`}
                    >
                      <Sparkles className="w-2.5 h-2.5" />
                      Aurora
                    </button>
                    <button
                      type="button"
                      aria-pressed={snap.magnetismEnabled}
                      onClick={(e) => {
                        onSetMagnetismEnabled(!snap.magnetismEnabled);
                        blurOnDone(e);
                      }}
                      className={`inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded border text-[10px] cursor-pointer ${
                        snap.magnetismEnabled
                          ? 'bg-indigo-500/25 border-indigo-400 text-indigo-100 font-semibold'
                          : 'bg-slate-800/75 border-slate-600/50 text-slate-400'
                      }`}
                    >
                      <Magnet className="w-2.5 h-2.5" />
                      Magnetism
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* ==================== SIDE QUICK LAUNCHER STRIP (REPLACES BOTTOM BAR) ==================== */}
        <div className="grid grid-cols-4 gap-1 pt-0.5">
          <button
            type="button"
            aria-pressed={sunBarVisible}
            title="Toggle Sun & Time Travel panel"
            onClick={(e) => {
              onToggleSunBar();
              blurOnDone(e);
            }}
            className={`inline-flex items-center justify-center gap-1 py-1 px-1 rounded-md border text-[10px] font-medium cursor-pointer ${
              sunBarVisible
                ? 'bg-amber-500 text-slate-950 border-amber-300 font-semibold'
                : 'bg-slate-900/80 text-amber-200 border-slate-700/60 hover:border-amber-400'
            }`}
          >
            <Sun className="w-3 h-3 shrink-0" />
            <span className="truncate">Sun</span>
          </button>

          <button
            type="button"
            aria-pressed={navRigOpen && snap.layers.navRig}
            title="Toggle Left Navigator"
            onClick={(e) => {
              onToggleNavRig();
              blurOnDone(e);
            }}
            className={`inline-flex items-center justify-center gap-1 py-1 px-1 rounded-md border text-[10px] font-medium cursor-pointer ${
              navRigOpen && snap.layers.navRig
                ? 'bg-sky-500 text-slate-950 border-sky-300 font-semibold'
                : 'bg-slate-900/80 text-sky-200 border-slate-700/60 hover:border-sky-400'
            }`}
          >
            <Compass className="w-3 h-3 shrink-0" />
            <span className="truncate">Nav</span>
          </button>

          <button
            type="button"
            aria-pressed={drawerOpen}
            title="Toggle Full Left Controls Drawer"
            onClick={(e) => {
              onToggleDrawer();
              blurOnDone(e);
            }}
            className={`inline-flex items-center justify-center gap-1 py-1 px-1 rounded-md border text-[10px] font-medium cursor-pointer ${
              drawerOpen
                ? 'bg-emerald-500 text-slate-950 border-emerald-300 font-semibold'
                : 'bg-slate-900/80 text-slate-200 border-slate-700/60 hover:border-emerald-400'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3 shrink-0" />
            <span className="truncate">Full</span>
          </button>

          <button
            type="button"
            aria-pressed={mobilePadOpen}
            title="Toggle Touch D-Pad for mobile walking"
            onClick={(e) => {
              onToggleMobilePad();
              blurOnDone(e);
            }}
            className={`inline-flex items-center justify-center gap-1 py-1 px-1 rounded-md border text-[10px] font-medium cursor-pointer ${
              mobilePadOpen
                ? 'bg-amber-400 text-slate-950 border-amber-200 font-semibold'
                : 'bg-slate-900/80 text-slate-200 border-slate-700/60 hover:border-amber-400'
            }`}
          >
            <Gamepad2 className="w-3 h-3 shrink-0" />
            <span className="truncate">Pad</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
