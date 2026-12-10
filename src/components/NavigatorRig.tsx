import React, { useEffect, useRef, useState } from 'react';
import {
  Anchor,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Cable,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Cloud,
  Compass,
  Grid3x3,
  Magnet,
  Minus,
  Mountain,
  Move,
  Orbit,
  Plane,
  Plus,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Sun,
  X,
  ZoomIn,
} from 'lucide-react';
import { WIREFRAME_COLOR_SWATCHES } from '../engine/astronomy';
import { useDraggablePanel } from '../hooks/useDraggablePanel';
import { LighthouseIcon } from './LighthouseIcon';
import {
  FlipAxis,
  LayerToggles,
  MagneticFlowMode,
  MagneticPresetId,
  TerrainMode,
  WasdTarget,
} from '../types/earth';

interface NavigatorRigProps {
  visible: boolean;
  minimized: boolean;
  drawerOpen: boolean;
  sunBarVisible: boolean;
  flightHudOpen: boolean;
  yachtHudOpen: boolean;
  weatherPanelOpen: boolean;
  issHudOpen: boolean;
  wasdTarget: WasdTarget;
  exaggeration: number;
  agl: number;
  flipped: boolean;
  flipDeg: number;
  flipAxis: FlipAxis;
  globeMode: boolean;
  camDist: number;
  camRotDeg: number;
  eyeView: boolean;
  mode: TerrainMode;
  magnetismEnabled: boolean;
  magneticPreset: MagneticPresetId;
  magneticFlowMode: MagneticFlowMode;
  polarityDir: number;
  magDotScale: number;
  magLineWidth: number;
  auroraIntensity: number;
  cernActive: boolean;
  wireframeColor: string;
  layers: LayerToggles;
  onHidePanel: () => void;
  onShowPanel: () => void;
  onToggleMinimize: () => void;
  onToggleSunBar: () => void;
  onToggleFlightHud: () => void;
  onToggleYachtHud: () => void;
  onToggleWeatherPanel: () => void;
  onToggleIssHud: () => void;
  onSetWasdTarget: (target: WasdTarget) => void;
  onNudgeWasd: (code: 'KeyW' | 'KeyA' | 'KeyS' | 'KeyD', fast?: boolean) => void;
  onSetExaggeration: (v: number) => void;
  onSetAgl: (v: number) => void;
  onSetWireframeColor: (hex: string) => void;
  onSetDiskFlipDeg: (deg: number) => void;
  onFlipStep: (deltaDeg: number) => void;
  onSetFlipAxis: (axis: FlipAxis) => void;
  onSetZoomDistance: (dist: number) => void;
  onZoomStep: (factor: number) => void;
  onSetDiskRotationDeg: (deg: number) => void;
  onRotateStep: (deltaDeg: number) => void;
  onResetTop: () => void;
  onVirtualKey: (code: string, down: boolean) => void;
  onSetMode: (m: TerrainMode) => void;
  onSetMagnetismEnabled: (en: boolean) => void;
  onSetMagneticPreset: (p: MagneticPresetId) => void;
  onSetMagneticFlowMode: (fm: MagneticFlowMode) => void;
  onReversePolarity: () => void;
  onSetMagDotScale: (s: number) => void;
  onSetMagLineWidth: (w: number) => void;
  onSetAuroraIntensity: (v: number) => void;
  onSetCernActive: (active: boolean) => void;
  onSetLayer: <K extends keyof LayerToggles>(key: K, val: LayerToggles[K]) => void;
}

const MIN_DIST = 15;
const MAX_DIST = 4500;
const LOG_SPAN = Math.log(MAX_DIST / MIN_DIST);

const MAG_PRESETS: Array<{ id: MagneticPresetId; label: string }> = [
  { id: 'twoRing', label: '2 Rings' },
  { id: 'equatorRing', label: '1 Equator' },
  { id: 'fourPoleDielectric', label: '4×90° Funnel' },
  { id: 'planeOfInertia', label: 'Big Apple' },
  { id: 'birkelandHelix', label: 'Birkeland Helix' },
  { id: 'doubleTorusCell', label: 'Ferrocell 8-Lobe' },
];

export const NavigatorRig: React.FC<NavigatorRigProps> = ({
  visible,
  minimized,
  drawerOpen,
  sunBarVisible,
  flightHudOpen,
  yachtHudOpen,
  weatherPanelOpen,
  issHudOpen,
  wasdTarget,
  exaggeration,
  agl,
  flipped,
  flipDeg,
  flipAxis,
  globeMode,
  camDist,
  camRotDeg,
  eyeView,
  mode,
  magnetismEnabled,
  magneticPreset,
  magneticFlowMode,
  polarityDir,
  magDotScale,
  magLineWidth,
  auroraIntensity,
  cernActive,
  wireframeColor,
  layers,
  onHidePanel,
  onShowPanel,
  onToggleMinimize,
  onToggleSunBar,
  onToggleFlightHud,
  onToggleYachtHud,
  onToggleWeatherPanel,
  onToggleIssHud,
  onSetWasdTarget,
  onNudgeWasd,
  onSetExaggeration,
  onSetAgl,
  onSetWireframeColor,
  onSetDiskFlipDeg,
  onFlipStep,
  onSetFlipAxis,
  onSetZoomDistance,
  onZoomStep,
  onSetDiskRotationDeg,
  onRotateStep,
  onResetTop,
  onVirtualKey,
  onSetMode,
  onSetMagnetismEnabled,
  onSetMagneticPreset,
  onSetMagneticFlowMode,
  onReversePolarity,
  onSetMagDotScale,
  onSetMagLineWidth,
  onSetAuroraIntensity,
  onSetCernActive,
  onSetLayer,
}) => {
  const [navTab, setNavTab] = useState<'nav' | 'magnetism'>('nav');
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [fastShift, setFastShift] = useState(false);
  const [wirePaletteOpen, setWirePaletteOpen] = useState(false);
  const keyDownTsRef = useRef<number>(0);

  const { setPanelRef, dragStyle, isDragging, dragHandleProps } = useDraggablePanel({
    disabled: !visible,
  });

  // Release any held virtual keys if hidden or minimized
  useEffect(() => {
    if (!visible || minimized) {
      if (activeKey) {
        onVirtualKey(activeKey, false);
        setActiveKey(null);
      }
      if (fastShift) {
        onVirtualKey('ShiftLeft', false);
        setFastShift(false);
      }
    }
  }, [visible, minimized, activeKey, fastShift, onVirtualKey]);

  if (!visible) {
    return (
      <button
        type="button"
        title="Expand Left Navigator Panel"
        onClick={(e) => {
          onShowPanel();
          (e.currentTarget as HTMLElement).blur();
        }}
        onPointerDown={(e) => e.stopPropagation()}
        className="fixed top-[188px] sm:top-[132px] left-0 z-20 inline-flex items-center gap-2 sm:gap-1 min-h-[44px] sm:min-h-0 pl-3 pr-3.5 py-2.5 sm:pl-2 sm:pr-2 sm:py-1.5 bg-[#0a101d]/92 backdrop-blur-md border border-l-0 border-sky-400/45 rounded-r-xl text-xs sm:text-[11px] font-semibold text-sky-200 hover:border-sky-300 shadow-xl pointer-events-auto cursor-pointer"
      >
        <Compass className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-sky-300 shrink-0" />
        <span className="sm:hidden">Nav</span>
        <span className="hidden sm:inline">Navigator</span>
        <ChevronRight className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-sky-300 shrink-0" />
      </button>
    );
  }

  const clampedDist = Math.max(MIN_DIST, Math.min(MAX_DIST, camDist || MIN_DIST));
  const sliderVal = Math.round((Math.log(clampedDist / MIN_DIST) / LOG_SPAN) * 1000);
  // Higher slider = Zoom IN (right), Lower slider = Zoom OUT (left), intuitive for users
  const zoomInSliderVal = 1000 - sliderVal;

  const handleZoomSlider = (val: number) => {
    const t = (1000 - val) / 1000;
    const targetDist = MIN_DIST * Math.exp(t * LOG_SPAN);
    onSetZoomDistance(targetDist);
  };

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

  const approxKm = eyeView ? `${Math.round(camDist * 20)} m eye` : `~${Math.round(camDist * 20).toLocaleString('en-US')} km`;

  const normFlipDeg = ((flipDeg % 360) + 360) % 360;
  const flipFaceLabel = globeMode
    ? 'Globus lock'
    : normFlipDeg > 90 && normFlipDeg < 270
      ? 'Underside'
      : normFlipDeg === 90 || normFlipDeg === 270
        ? 'Edge-on'
        : 'Top Face';

  return (
    <section
      ref={setPanelRef}
      aria-label="Left Compass Navigator Controls"
      style={dragStyle}
      className={`fixed top-[124px] sm:top-[128px] z-20 w-[min(242px,calc(100vw-20px))] max-h-[calc(100vh-138px)] sm:max-h-[calc(100vh-142px)] overflow-y-auto drawer-scroll bg-[#0a101d]/86 backdrop-blur-md border border-slate-400/20 rounded-xl shadow-2xl pointer-events-auto text-xs text-slate-200 transition-[left] duration-150 ${
        drawerOpen ? 'left-2 md:left-[348px]' : 'left-2 sm:left-3'
      } ${isDragging ? 'ring-1 ring-sky-400/70' : ''}`}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Draggable Header + Collapse / Close */}
      <div
        {...dragHandleProps}
        className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-900/65 border-b border-slate-700/60 cursor-grab active:cursor-grabbing select-none"
      >
        <div className="inline-flex items-center gap-1.5 font-semibold text-slate-100 text-[11.5px]">
          <Move className="w-3 h-3 text-slate-400 shrink-0" />
          <Compass className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span>Navigator</span>
        </div>
        <div className="flex items-center gap-1">
          {minimized && (
            <span className="font-mono-tabular text-[10px] text-amber-300">{camRotDeg}°</span>
          )}
          <button
            type="button"
            title={minimized ? 'Expand navigator controls' : 'Collapse navigator'}
            onClick={(e) => {
              onToggleMinimize();
              (e.currentTarget as HTMLElement).blur();
            }}
            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600/50 text-[10.5px] text-slate-300 hover:text-white hover:border-sky-400 cursor-pointer"
          >
            {minimized ? (
              <>
                <ChevronRight className="w-3 h-3" />
                Open
              </>
            ) : (
              <>
                <ChevronLeft className="w-3 h-3" />
                Min
              </>
            )}
          </button>
          <button
            type="button"
            title="Collapse Navigator to left edge"
            aria-label="Close Navigator panel"
            onClick={(e) => {
              onHidePanel();
              (e.currentTarget as HTMLElement).blur();
            }}
            className="inline-flex items-center p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Navigator Sub-Tabs + Multi-Fold Controls */}
      {!minimized && (
        <>
          <div className="grid grid-cols-2 border-b border-slate-700/60 bg-slate-900/40">
            <button
              type="button"
              onClick={(e) => {
                setNavTab('nav');
                (e.currentTarget as HTMLElement).blur();
              }}
              className={`py-1.5 text-[11px] font-semibold inline-flex items-center justify-center gap-1 border-b-2 transition-colors cursor-pointer ${
                navTab === 'nav'
                  ? 'border-sky-400 text-sky-200 bg-sky-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Compass className="w-3 h-3" />
              Nav
            </button>
            <button
              type="button"
              onClick={(e) => {
                setNavTab('magnetism');
                (e.currentTarget as HTMLElement).blur();
              }}
              className={`py-1.5 text-[11px] font-semibold inline-flex items-center justify-center gap-1 border-b-2 transition-colors cursor-pointer ${
                navTab === 'magnetism'
                  ? 'border-cyan-400 text-cyan-200 bg-cyan-500/12'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Magnet className="w-3 h-3" />
              Magnetism
            </button>
          </div>

          {navTab === 'magnetism' ? (
            <div className="divide-y divide-slate-700/50">
              {/* Polarity & Master State */}
              <div className="px-3 py-2 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-sky-400 inline-block" />
                    N (+1)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-rose-400 inline-block" />
                    S (−1)
                  </span>
                  <span className="inline-flex items-center gap-1 text-white font-medium">
                    <span className="w-2 h-2 rounded-full bg-white inline-block" />
                    Cross Node
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      onSetMagnetismEnabled(!magnetismEnabled);
                      (e.currentTarget as HTMLElement).blur();
                    }}
                    className={`px-2 py-1 rounded border text-[10.5px] font-medium cursor-pointer ${
                      magnetismEnabled
                        ? 'bg-sky-600/35 border-sky-400 text-sky-100'
                        : 'bg-rose-900/50 border-rose-500/60 text-rose-200'
                    }`}
                  >
                    {magnetismEnabled ? 'Mag: ON' : 'Mag: OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      onReversePolarity();
                      (e.currentTarget as HTMLElement).blur();
                    }}
                    className="px-2 py-1 rounded border bg-slate-800/80 border-slate-600/50 text-[10.5px] font-medium text-amber-200 hover:border-amber-400 cursor-pointer"
                  >
                    {polarityDir > 0 ? 'Flip: N → S' : 'Flip: S → N'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      onSetMagneticFlowMode('dc');
                      (e.currentTarget as HTMLElement).blur();
                    }}
                    className={`px-2 py-1 rounded border text-[10.5px] font-medium cursor-pointer ${
                      magneticFlowMode === 'dc'
                        ? 'bg-cyan-600/35 border-cyan-400 text-cyan-100'
                        : 'bg-slate-800/75 border-slate-600/50 text-slate-300'
                    }`}
                  >
                    DC Flow
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      onSetMagneticFlowMode('ac');
                      (e.currentTarget as HTMLElement).blur();
                    }}
                    className={`px-2 py-1 rounded border text-[10.5px] font-medium cursor-pointer ${
                      magneticFlowMode === 'ac'
                        ? 'bg-amber-600/35 border-amber-400 text-amber-100'
                        : 'bg-slate-800/75 border-slate-600/50 text-slate-300'
                    }`}
                  >
                    AC Osc Up-Dn
                  </button>
                </div>
              </div>

              {/* Field Geometry Presets */}
              <div className="px-3 py-2 space-y-1.5">
                <div className="text-[10.5px] font-semibold uppercase tracking-wider text-sky-300">
                  Field Geometry
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {MAG_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={(e) => {
                        if (!magnetismEnabled) onSetMagnetismEnabled(true);
                        onSetMagneticPreset(p.id);
                        (e.currentTarget as HTMLElement).blur();
                      }}
                      className={`px-1.5 py-1 rounded border text-[10px] font-medium truncate cursor-pointer ${
                        magneticPreset === p.id
                          ? 'bg-sky-600/75 border-sky-300 text-white'
                          : 'bg-slate-800/75 border-slate-600/45 text-slate-300 hover:border-sky-400'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Layer Checkboxes */}
              <div className="px-3 py-2 space-y-1">
                <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  Field Layers
                </div>
                {(
                  [
                    ['magDots', 'Moving Pole Dots'],
                    ['magLines', 'N/S Field Lines'],
                    ['magRings', 'Ring Magnet Sources'],
                    ['aurora', 'Arctic Northern Lights'],
                    ['seaDots', 'Sea Depth Dots'],
                    ['seaLines', 'Sea Depth Lines'],
                  ] as Array<[keyof LayerToggles, string]>
                ).map(([k, lbl]) => (
                  <label
                    key={k}
                    className="flex items-center justify-between gap-2 px-1.5 py-0.5 rounded hover:bg-slate-800/70 cursor-pointer select-none"
                  >
                    <span className="text-[11px] text-slate-200">{lbl}</span>
                    <input
                      type="checkbox"
                      checked={layers[k]}
                      onChange={(e) => onSetLayer(k, e.target.checked)}
                      className="accent-sky-400 cursor-pointer"
                    />
                  </label>
                ))}
              </div>

              {/* Thickness & Aurora Sliders */}
              <div className="px-3 py-2 space-y-2">
                <div>
                  <div className="flex justify-between text-[10.5px] text-slate-300">
                    <span>Dot Size / Nodes</span>
                    <span className="font-mono-tabular text-sky-300">{magDotScale.toFixed(2)}×</span>
                  </div>
                  <input
                    type="range"
                    aria-label="Navigator Magnetic Dot Size Slider"
                    min={0.3}
                    max={2.5}
                    step={0.05}
                    value={magDotScale}
                    onChange={(e) => {
                      if (!layers.magDots) onSetLayer('magDots', true);
                      onSetMagDotScale(Number(e.target.value));
                    }}
                    onPointerUp={(e) => (e.currentTarget as HTMLElement).blur()}
                    className="w-full h-1.5 accent-sky-400 cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10.5px] text-slate-300">
                    <span>Line Thickness</span>
                    <span className="font-mono-tabular text-indigo-300">{magLineWidth.toFixed(1)}×</span>
                  </div>
                  <input
                    type="range"
                    aria-label="Navigator Magnetic Line Width Slider"
                    min={0.4}
                    max={3.5}
                    step={0.1}
                    value={magLineWidth}
                    onChange={(e) => {
                      if (!layers.magLines) onSetLayer('magLines', true);
                      onSetMagLineWidth(Number(e.target.value));
                    }}
                    onPointerUp={(e) => (e.currentTarget as HTMLElement).blur()}
                    className="w-full h-1.5 accent-indigo-400 cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10.5px] text-slate-300">
                    <span>Arctic Aurora Glow</span>
                    <span className="font-mono-tabular text-emerald-300">{Math.round(auroraIntensity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    aria-label="Navigator Aurora Intensity Slider"
                    min={0}
                    max={2}
                    step={0.05}
                    value={auroraIntensity}
                    onChange={(e) => onSetAuroraIntensity(Number(e.target.value))}
                    onPointerUp={(e) => (e.currentTarget as HTMLElement).blur()}
                    className="w-full h-1.5 accent-emerald-400 cursor-pointer"
                  />
                </div>
              </div>

              {/* Quick Modes: Mag Only + CERN LHC */}
              <div className="px-3 py-2 grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    onSetMode(mode === 'magneticOnly' ? 'terrain' : 'magneticOnly');
                    (e.currentTarget as HTMLElement).blur();
                  }}
                  className={`px-2 py-1 rounded border text-[10.5px] font-medium cursor-pointer ${
                    mode === 'magneticOnly'
                      ? 'bg-indigo-600/80 border-indigo-300 text-white'
                      : 'bg-slate-800/80 border-slate-600/50 text-slate-200 hover:border-indigo-400'
                  }`}
                >
                  {mode === 'magneticOnly' ? 'Show Earth' : 'Mag Only'}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    onSetCernActive(!cernActive);
                    (e.currentTarget as HTMLElement).blur();
                  }}
                  className={`px-2 py-1 rounded border text-[10.5px] font-medium cursor-pointer ${
                    cernActive
                      ? 'bg-amber-600/75 border-amber-300 text-white'
                      : 'bg-slate-800/80 border-slate-600/50 text-slate-200 hover:border-amber-400'
                  }`}
                >
                  {cernActive ? 'CERN: ON' : 'CERN LHC'}
                </button>
              </div>
            </div>
          ) : (
        <div className="divide-y divide-slate-700/50">
          {/* Fold 1 (Above Zoom): Vertical Exaggeration & Lighthouse Eye Height Sliders */}
          <div className="px-3 py-2 space-y-2">
            <div>
              <div className="flex items-center justify-between text-[11px] mb-0.5">
                <span className="inline-flex items-center gap-1 font-medium text-slate-200">
                  <Mountain className="w-3 h-3 text-amber-300" />
                  Vertical Exaggeration
                </span>
                <span className="font-mono-tabular text-[10.5px] text-amber-300">{exaggeration}×</span>
              </div>
              <input
                type="range"
                aria-label="Vertical exaggeration slider"
                min={10}
                max={500}
                value={exaggeration}
                onChange={(e) => onSetExaggeration(Number(e.target.value))}
                onPointerUp={(e) => (e.currentTarget as HTMLElement).blur()}
                className="w-full accent-amber-400 h-1.5 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] mb-0.5">
                <span className="inline-flex items-center gap-1 font-medium text-amber-200">
                  <LighthouseIcon className="w-3.5 h-3.5 text-amber-300" />
                  Lighthouse Height
                </span>
                <span className="font-mono-tabular text-[10.5px] text-amber-300">
                  {agl >= 1000
                    ? `${agl >= 10000 ? Math.round(agl / 1000).toLocaleString('en-US') : (agl / 1000).toFixed(1)} km`
                    : `${agl} m`}
                </span>
              </div>
              <input
                type="range"
                aria-label="Lighthouse eye height slider"
                min={0}
                max={15000}
                step={100}
                value={Math.min(15000, agl)}
                onChange={(e) => onSetAgl(Number(e.target.value))}
                onPointerUp={(e) => (e.currentTarget as HTMLElement).blur()}
                className="w-full accent-amber-400 h-1.5 cursor-pointer"
              />
            </div>

            {/* Minimalistic Wireframe Mesh Toggle & Arrow Color Palette */}
            <div className="pt-1 border-t border-slate-700/50 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={layers.wireframe}
                    onChange={(e) => {
                      onSetLayer('wireframe', e.target.checked);
                      e.currentTarget.blur();
                    }}
                    className="accent-amber-400 cursor-pointer"
                  />
                  <Grid3x3 className="w-3 h-3 text-slate-300" />
                  <span>Wireframe Mesh</span>
                </label>
                <button
                  type="button"
                  title="Choose wireframe color"
                  aria-label="Toggle wireframe color palette"
                  aria-expanded={wirePaletteOpen}
                  onClick={(e) => {
                    setWirePaletteOpen((prev) => !prev);
                    (e.currentTarget as HTMLElement).blur();
                  }}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800/85 border border-slate-600/55 hover:border-sky-400 cursor-pointer"
                >
                  <span
                    className="w-3 h-3 rounded-sm border border-slate-400/70 inline-block"
                    style={{ backgroundColor: wireframeColor }}
                  />
                  {wirePaletteOpen ? (
                    <ChevronDown className="w-3 h-3 text-slate-300" />
                  ) : (
                    <ChevronRight className="w-3 h-3 text-slate-300" />
                  )}
                </button>
              </div>
              {wirePaletteOpen && (
                <div className="p-1.5 rounded-md bg-slate-900/90 border border-slate-600/50 grid grid-cols-5 gap-1">
                  {WIREFRAME_COLOR_SWATCHES.map((sw) => {
                    const selected = wireframeColor.toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        title={sw.label}
                        aria-label={`Wireframe color ${sw.label}`}
                        onClick={(e) => {
                          if (!layers.wireframe) onSetLayer('wireframe', true);
                          onSetWireframeColor(sw.hex);
                          (e.currentTarget as HTMLElement).blur();
                        }}
                        style={{ backgroundColor: sw.hex }}
                        className={`h-5 rounded border transition-transform cursor-pointer ${
                          selected
                            ? 'border-sky-300 ring-1 ring-sky-300 scale-105'
                            : 'border-slate-700 opacity-85 hover:opacity-100'
                        }`}
                      />
                    );
                  })}
                  <input
                    type="color"
                    aria-label="Custom wireframe mesh color"
                    title="Custom color"
                    value={wireframeColor}
                    onChange={(e) => {
                      if (!layers.wireframe) onSetLayer('wireframe', true);
                      onSetWireframeColor(e.target.value);
                    }}
                    className="w-full h-5 rounded border border-slate-600/70 bg-transparent cursor-pointer p-0"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Fold 2: Zoom In & Out Slider */}
          <div className="px-3 py-2 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 font-medium text-slate-200">
                <ZoomIn className="w-3 h-3 text-sky-300" />
                Zoom
              </span>
              <span className="font-mono-tabular text-[10.5px] text-amber-300">{approxKm}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                title="Zoom Out"
                onClick={(e) => {
                  onZoomStep(1.35);
                  (e.currentTarget as HTMLElement).blur();
                }}
                className="p-1 rounded bg-slate-800/85 border border-slate-600/50 text-slate-200 hover:border-sky-400 cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <input
                type="range"
                aria-label="Zoom distance slider"
                min={0}
                max={1000}
                value={zoomInSliderVal}
                onChange={(e) => handleZoomSlider(Number(e.target.value))}
                onPointerUp={(e) => (e.currentTarget as HTMLElement).blur()}
                className="w-full accent-sky-400 h-1.5 cursor-pointer"
              />
              <button
                type="button"
                title="Zoom In"
                onClick={(e) => {
                  onZoomStep(0.74);
                  (e.currentTarget as HTMLElement).blur();
                }}
                className="p-1 rounded bg-slate-800/85 border border-slate-600/50 text-slate-200 hover:border-sky-400 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Fold 3 (Below Zoom): Flip Disk 360° Horizontal / Vertical-Screen Axis Slider */}
          <div className="px-3 py-2 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 font-medium text-slate-200">
                <RefreshCw className="w-3 h-3 text-indigo-300" />
                Flip Plate
              </span>
              <span className="font-mono-tabular text-[10.5px] text-indigo-300">
                {globeMode ? 'Globus lock' : `${normFlipDeg}° · ${flipFaceLabel}`}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={globeMode}
                title="Flip −45°"
                onClick={(e) => {
                  onFlipStep(-45);
                  (e.currentTarget as HTMLElement).blur();
                }}
                className="p-1 rounded bg-slate-800/85 border border-slate-600/50 text-slate-200 hover:border-indigo-400 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
              <input
                type="range"
                aria-label="Flip plate 360 degrees"
                disabled={globeMode}
                min={0}
                max={360}
                value={normFlipDeg}
                onChange={(e) => onSetDiskFlipDeg(Number(e.target.value))}
                onPointerUp={(e) => (e.currentTarget as HTMLElement).blur()}
                className="w-full accent-indigo-400 h-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              />
              <button
                type="button"
                disabled={globeMode}
                title="Flip +45°"
                onClick={(e) => {
                  onFlipStep(45);
                  (e.currentTarget as HTMLElement).blur();
                }}
                className="p-1 rounded bg-slate-800/85 border border-slate-600/50 text-slate-200 hover:border-indigo-400 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <RotateCw className="w-3 h-3" />
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1">
              <button
                type="button"
                disabled={globeMode}
                title={globeMode ? 'Switch to Earth plane view to flip' : 'Set to 0° (Top Face)'}
                onClick={(e) => {
                  onSetDiskFlipDeg(0);
                  (e.currentTarget as HTMLElement).blur();
                }}
                className={`py-0.5 px-1 rounded border text-[10px] font-medium cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                  !flipped && !globeMode
                    ? 'bg-sky-600/80 border-sky-400 text-white'
                    : 'bg-slate-800/75 border-slate-600/45 text-slate-200 hover:border-sky-400'
                }`}
              >
                0° Top
              </button>
              <button
                type="button"
                disabled={globeMode}
                title={globeMode ? 'Switch to Earth plane view to flip' : 'Set to 180° (Underside)'}
                onClick={(e) => {
                  onSetDiskFlipDeg(180);
                  (e.currentTarget as HTMLElement).blur();
                }}
                className={`py-0.5 px-1 rounded border text-[10px] font-medium cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                  flipped && !globeMode
                    ? 'bg-indigo-600/85 border-indigo-400 text-white'
                    : 'bg-slate-800/75 border-slate-600/45 text-slate-200 hover:border-indigo-400'
                }`}
              >
                180°
              </button>
              <button
                type="button"
                disabled={globeMode}
                title="Front-to-back vertical plate flip (X axis)"
                onClick={(e) => {
                  onSetFlipAxis('x');
                  (e.currentTarget as HTMLElement).blur();
                }}
                className={`py-0.5 px-1 rounded border text-[10px] font-medium cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                  flipAxis === 'x'
                    ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                    : 'bg-slate-800/75 border-slate-600/45 text-slate-400 hover:text-slate-200'
                }`}
              >
                Axis X
              </button>
              <button
                type="button"
                disabled={globeMode}
                title="Side-to-side roll flip (Z axis)"
                onClick={(e) => {
                  onSetFlipAxis('z');
                  (e.currentTarget as HTMLElement).blur();
                }}
                className={`py-0.5 px-1 rounded border text-[10px] font-medium cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                  flipAxis === 'z'
                    ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                    : 'bg-slate-800/75 border-slate-600/45 text-slate-400 hover:text-slate-200'
                }`}
              >
                Axis Z
              </button>
            </div>
          </div>

          {/* Fold 2: Disk Rotation Slider */}
          <div className="px-3 py-2 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 font-medium text-slate-200">
                <RotateCw className="w-3 h-3 text-amber-300" />
                Rotate Disk
              </span>
              <span className="font-mono-tabular text-[10.5px] text-amber-300">{camRotDeg}°</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                title="Rotate −45°"
                onClick={(e) => {
                  onRotateStep(-45);
                  (e.currentTarget as HTMLElement).blur();
                }}
                className="p-1 rounded bg-slate-800/85 border border-slate-600/50 text-slate-200 hover:border-amber-400 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
              <input
                type="range"
                aria-label="Disk rotation angle"
                min={0}
                max={360}
                value={camRotDeg}
                onChange={(e) => onSetDiskRotationDeg(Number(e.target.value))}
                onPointerUp={(e) => (e.currentTarget as HTMLElement).blur()}
                className="w-full accent-amber-400 h-1.5 cursor-pointer"
              />
              <button
                type="button"
                title="Rotate +45°"
                onClick={(e) => {
                  onRotateStep(45);
                  (e.currentTarget as HTMLElement).blur();
                }}
                className="p-1 rounded bg-slate-800/85 border border-slate-600/50 text-slate-200 hover:border-amber-400 cursor-pointer"
              >
                <RotateCw className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Fold 3: WASD Target Selector (Lighthouse NPC vs Map Pan) + Arrow Pad */}
          <div className="px-3 py-2 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-slate-200">WASD Target</span>
              <button
                type="button"
                onClick={(e) => {
                  const next = !fastShift;
                  setFastShift(next);
                  onVirtualKey('ShiftLeft', next);
                  (e.currentTarget as HTMLElement).blur();
                }}
                className={`px-1.5 py-0.5 rounded border text-[10px] font-medium cursor-pointer ${
                  fastShift
                    ? 'bg-amber-500/30 border-amber-400 text-amber-200'
                    : 'bg-slate-800/70 border-slate-600/50 text-slate-400 hover:text-slate-200'
                }`}
              >
                Fast 3×
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1 bg-slate-900/80 p-0.5 rounded-md border border-slate-700/55">
              <button
                type="button"
                title="WASD steers the Lighthouse NPC across Earth"
                onClick={(e) => {
                  onSetWasdTarget('lighthouse');
                  (e.currentTarget as HTMLElement).blur();
                }}
                className={`py-1 px-1 rounded text-[10px] font-semibold cursor-pointer transition-colors ${
                  wasdTarget === 'lighthouse'
                    ? 'bg-amber-500/90 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Lighthouse NPC
              </button>
              <button
                type="button"
                title="WASD nudges the map view incrementally"
                onClick={(e) => {
                  onSetWasdTarget('map');
                  (e.currentTarget as HTMLElement).blur();
                }}
                className={`py-1 px-1 rounded text-[10px] font-semibold cursor-pointer transition-colors ${
                  wasdTarget === 'map'
                    ? 'bg-sky-500/90 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Map Pan
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1 w-[142px] mx-auto">
              <div />
              <button
                type="button"
                aria-label="Move Up (W)"
                onPointerDown={() => holdKey('KeyW')}
                onPointerUp={() => releaseKey('KeyW', true)}
                onPointerLeave={() => releaseKey('KeyW', false)}
                onPointerCancel={() => releaseKey('KeyW', false)}
                className={`h-7 rounded border flex items-center justify-center gap-0.5 cursor-pointer select-none ${
                  activeKey === 'KeyW'
                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                    : 'bg-slate-800/85 text-slate-200 border-slate-600/50 hover:border-sky-400'
                }`}
              >
                <ArrowUp className="w-3.5 h-3.5" />
                <span className="text-[9.5px] font-mono-tabular">W</span>
              </button>
              <div />

              <button
                type="button"
                aria-label="Move Left (A)"
                onPointerDown={() => holdKey('KeyA')}
                onPointerUp={() => releaseKey('KeyA', true)}
                onPointerLeave={() => releaseKey('KeyA', false)}
                onPointerCancel={() => releaseKey('KeyA', false)}
                className={`h-7 rounded border flex items-center justify-center gap-0.5 cursor-pointer select-none ${
                  activeKey === 'KeyA'
                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                    : 'bg-slate-800/85 text-slate-200 border-slate-600/50 hover:border-sky-400'
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="text-[9.5px] font-mono-tabular">A</span>
              </button>
              <button
                type="button"
                title="Reset to North Top View"
                onClick={(e) => {
                  onSetDiskRotationDeg(0);
                  onResetTop();
                  (e.currentTarget as HTMLElement).blur();
                }}
                className="h-7 rounded border bg-slate-900/90 border-slate-600/50 text-[10px] font-semibold text-amber-300 hover:border-amber-400 cursor-pointer"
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
                className={`h-7 rounded border flex items-center justify-center gap-0.5 cursor-pointer select-none ${
                  activeKey === 'KeyD'
                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                    : 'bg-slate-800/85 text-slate-200 border-slate-600/50 hover:border-sky-400'
                }`}
              >
                <span className="text-[9.5px] font-mono-tabular">D</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <div />
              <button
                type="button"
                aria-label="Move Down (S)"
                onPointerDown={() => holdKey('KeyS')}
                onPointerUp={() => releaseKey('KeyS', true)}
                onPointerLeave={() => releaseKey('KeyS', false)}
                onPointerCancel={() => releaseKey('KeyS', false)}
                className={`h-7 rounded border flex items-center justify-center gap-0.5 cursor-pointer select-none ${
                  activeKey === 'KeyS'
                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                    : 'bg-slate-800/85 text-slate-200 border-slate-600/50 hover:border-sky-400'
                }`}
              >
                <ArrowDown className="w-3.5 h-3.5" />
                <span className="text-[9.5px] font-mono-tabular">S</span>
              </button>
              <div />
            </div>
            <div className="text-[9.5px] text-slate-400 text-center">
              Tap for subtle step · Hold to glide ({wasdTarget === 'lighthouse' ? 'NPC' : 'Map'})
            </div>
          </div>

          {/* Fold Below Pan/WASD Pad: Quick Side Toggles */}
          <div className="px-3 py-2 space-y-1.5">
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={(e) => {
                  onToggleSunBar();
                  (e.currentTarget as HTMLElement).blur();
                }}
                className={`inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded border text-[10.5px] font-medium cursor-pointer transition-colors ${
                  sunBarVisible
                    ? 'bg-amber-500/25 border-amber-400/75 text-amber-200'
                    : 'bg-slate-800/80 border-slate-600/50 text-slate-300 hover:border-amber-400'
                }`}
              >
                <Sun className="w-3 h-3 text-amber-300" />
                Sun Travel
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onToggleIssHud();
                  (e.currentTarget as HTMLElement).blur();
                }}
                className={`inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded border text-[10.5px] font-medium cursor-pointer transition-colors ${
                  issHudOpen || layers.issOrbit
                    ? 'bg-cyan-500 text-slate-950 border-cyan-300 font-semibold'
                    : 'bg-slate-800/80 border-slate-600/50 text-cyan-200 hover:border-cyan-400'
                }`}
              >
                <Orbit className="w-3 h-3" />
                ISS Ride
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onToggleFlightHud();
                  (e.currentTarget as HTMLElement).blur();
                }}
                className={`inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded border text-[10.5px] font-medium cursor-pointer transition-colors ${
                  flightHudOpen || layers.flightRoutes
                    ? 'bg-sky-600/85 border-sky-400 text-white font-semibold'
                    : 'bg-slate-800/80 border-slate-600/50 text-sky-200 hover:border-sky-400'
                }`}
              >
                <Plane className="w-3 h-3" />
                Flights
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onToggleYachtHud();
                  (e.currentTarget as HTMLElement).blur();
                }}
                className={`inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded border text-[10.5px] font-medium cursor-pointer transition-colors ${
                  yachtHudOpen || layers.yachtRoutes
                    ? 'bg-teal-600/85 border-teal-400 text-white font-semibold'
                    : 'bg-slate-800/80 border-slate-600/50 text-teal-200 hover:border-teal-400'
                }`}
              >
                <Anchor className="w-3 h-3" />
                Yachts
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onToggleWeatherPanel();
                  (e.currentTarget as HTMLElement).blur();
                }}
                className={`inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded border text-[10.5px] font-medium cursor-pointer transition-colors ${
                  weatherPanelOpen || layers.weatherClouds
                    ? 'bg-cyan-600/85 border-cyan-400 text-white font-semibold'
                    : 'bg-slate-800/80 border-slate-600/50 text-cyan-200 hover:border-cyan-400'
                }`}
              >
                <Cloud className="w-3 h-3" />
                Weather
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onSetLayer('subseaCables', !layers.subseaCables);
                  (e.currentTarget as HTMLElement).blur();
                }}
                className={`inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded border text-[10.5px] font-medium cursor-pointer transition-colors ${
                  layers.subseaCables
                    ? 'bg-sky-600/85 border-sky-300 text-white font-semibold'
                    : 'bg-slate-800/80 border-slate-600/50 text-sky-200 hover:border-sky-400'
                }`}
              >
                <Cable className="w-3 h-3" />
                Cables
              </button>
            </div>
          </div>
        </div>
          )}
        </>
      )}
    </section>
  );
};
