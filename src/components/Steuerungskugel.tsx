import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Anchor,
  Bus,
  Cable,
  ChevronUp,
  Compass,
  Flag,
  Footprints,
  Globe2,
  Layers,
  Maximize2,
  Minus,
  Moon,
  Mountain,
  Move,
  Orbit,
  Plane,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Sparkles,
  Sun,
  Waves,
  X,
} from 'lucide-react';
import { DISK_RAD, lonLatToPlaneXY } from '../engine/astronomy';
import { useDraggablePanel } from '../hooks/useDraggablePanel';
import { EngineSnapshot, RaceTrackId, SphereControlMode, WasdTarget } from '../types/earth';

type CraftPresetSubject = 'flights' | 'yachts' | 'iss' | 'cables';

const KUGEL_ORBIT_CYCLE: Array<{
  trackId: RaceTrackId;
  subRouteId: string;
  label: string;
}> = [
  { trackId: 'tropics-bus', subRouteId: 'equator-tour', label: 'Eq 0°' },
  { trackId: 'tropics-bus', subRouteId: 'cancer-tour', label: '23°N' },
  { trackId: 'tropics-bus', subRouteId: 'capricorn-tour', label: '23°S' },
  { trackId: 'tropics-bus', subRouteId: 'triple-belt-grand', label: '3-Belt' },
  { trackId: 'emergency-flights', subRouteId: 'emergency-16-world-tour', label: '16 Landings' },
  { trackId: 'pyramid-circuit', subRouteId: 'pyramid-global-tour', label: 'Pyramids' },
  { trackId: 'history-wonders', subRouteId: '10-wonders-grand', label: '10 Wonders' },
  { trackId: 'analemma-africa', subRouteId: 'africa-analemma-plane', label: 'Analemma' },
  { trackId: 'eclipse-chase', subRouteId: 'eclipse-2027-luxor', label: 'Eclipse' },
  { trackId: 'antarctica-circle', subRouteId: 'antarctica-665', label: 'Antarc' },
  { trackId: 'continent-circle', subRouteId: 'greenland-circle', label: 'Greenld' },
  { trackId: 'continent-circle', subRouteId: 'new-zealand-circle', label: 'NZ' },
  { trackId: 'river-current', subRouteId: 'river-nile', label: 'Rivers' },
];

export type KugelViewPresetId = 'walk' | 'plane' | 'moon' | 'sun' | 'edge' | 'sky';

const KUGEL_VIEW_PRESETS: Array<{
  id: KugelViewPresetId;
  label: string;
  title: string;
  activeClass: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'walk',
    label: 'Walk',
    title: 'Walk at ground level with horizontal horizon tilt',
    activeClass: 'bg-emerald-500 text-slate-950 border-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.5)]',
    icon: <Footprints className="w-3 h-3 shrink-0" />,
  },
  {
    id: 'plane',
    label: 'Plane',
    title: 'Flat Plane of Inertia top-down overview',
    activeClass: 'bg-cyan-500 text-slate-950 border-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.5)]',
    icon: <Layers className="w-3 h-3 shrink-0" />,
  },
  {
    id: 'moon',
    label: 'Moon',
    title: 'Zoomed-out tilted Moon overview across the plane',
    activeClass: 'bg-indigo-400 text-slate-950 border-indigo-200 shadow-[0_0_10px_rgba(129,140,248,0.5)]',
    icon: <Moon className="w-3 h-3 shrink-0" />,
  },
  {
    id: 'sun',
    label: 'Sun',
    title: 'Zoomed-out tilted Sun overview across the plane',
    activeClass: 'bg-amber-400 text-slate-950 border-amber-200 shadow-[0_0_10px_rgba(251,191,36,0.5)]',
    icon: <Sun className="w-3 h-3 shrink-0" />,
  },
  {
    id: 'edge',
    label: 'Edge',
    title: 'Low tilted outer rim & ice wall horizon view',
    activeClass: 'bg-sky-400 text-slate-950 border-sky-200 shadow-[0_0_10px_rgba(56,189,248,0.5)]',
    icon: <Mountain className="w-3 h-3 shrink-0" />,
  },
  {
    id: 'sky',
    label: 'Sky',
    title: 'Walk & tilt skyward toward firmament, stars & 2nd sun',
    activeClass: 'bg-purple-400 text-slate-950 border-purple-200 shadow-[0_0_10px_rgba(192,132,252,0.5)]',
    icon: <Sparkles className="w-3 h-3 shrink-0" />,
  },
];

interface SteuerungskugelProps {
  open: boolean;
  snap: EngineSnapshot;
  variant?: 'floating' | 'embedded';
  dockVisible?: boolean;
  getMinimapCanvas?: () => HTMLCanvasElement | null;
  onClose?: () => void;
  onApplySphere: (
    dx: number,
    dy: number,
    dz: number,
    mode: SphereControlMode,
    speedMult: number,
    dtSec: number
  ) => void;
  onSelectViewPreset?: (preset: KugelViewPresetId) => void;
  onSetDiskRotationDeg?: (deg: number) => void;
  onRotateStep?: (deg: number) => void;
  onSetWasdTarget?: (target: WasdTarget) => void;
  onFlightStick?: (steer: number, throttleDelta: number) => void;
  onFocusIssOverview?: (subject: CraftPresetSubject) => void;
  onStartRace?: (trackId: RaceTrackId, subRouteId?: string) => void;
  onFastSwapOrbit?: (trackId: RaceTrackId, subRouteId?: string) => void;
  onResetTop?: () => void;
}

const COMPASS_TICKS = Array.from({ length: 24 }, (_, i) => i * 15);

function tryHaptic(ms = 8) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // Ignore unsupported or blocked haptics
  }
}

function drawPlaneOfInertiaMinimap(
  canvas: HTMLCanvasElement,
  sizeCss: number,
  snap: EngineSnapshot,
  minimapSource: HTMLCanvasElement | null,
  options: { compact?: boolean; vecX?: number; vecY?: number; speedMult?: number; active?: boolean }
) {
  const dpr = Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
  const pxSize = Math.max(1, Math.round(sizeCss * dpr));
  if (canvas.width !== pxSize || canvas.height !== pxSize) {
    canvas.width = pxSize;
    canvas.height = pxSize;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, sizeCss, sizeCss);

  const cx = sizeCss / 2;
  const cy = sizeCss / 2;
  const R = sizeCss / 2 - 1;
  const rotRad = (snap.camRotDeg * Math.PI) / 180;
  const isCompact = Boolean(options.compact);

  // Clip everything cleanly inside the crystal disk
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();

  // Deep radial space-ocean background
  const bg = ctx.createRadialGradient(cx, cy, R * 0.08, cx, cy, R);
  bg.addColorStop(0, '#0f2847');
  bg.addColorStop(0.55, '#07142a');
  bg.addColorStop(1, '#020612');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, sizeCss, sizeCss);

  // Rotate flat disk to match camera orientation (UP = forward on screen)
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotRad);

  // Live Earth Disk texture
  if (minimapSource) {
    ctx.globalAlpha = isCompact ? 0.9 : 0.88;
    ctx.drawImage(minimapSource, -R, -R, R * 2, R * 2);
    ctx.globalAlpha = 1;
  } else {
    // Fallback crisp latitude grid before DEM finishes loading
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.lineWidth = isCompact ? 0.6 : 0.8;
    for (const frac of [0.25, 0.5, 0.75]) {
      ctx.beginPath();
      ctx.arc(0, 0, R * frac, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Subtle dark tint vignette so neon Plane-of-Inertia rings and live dots pop clearly
  const vig = ctx.createRadialGradient(0, 0, R * 0.4, 0, 0, R);
  vig.addColorStop(0, 'rgba(4, 12, 26, 0.05)');
  vig.addColorStop(0.82, 'rgba(4, 10, 24, 0.26)');
  vig.addColorStop(1, 'rgba(2, 6, 16, 0.62)');
  ctx.fillStyle = vig;
  ctx.fillRect(-R, -R, R * 2, R * 2);

  // Tropics (Cancer 23.44°N & Capricorn 23.44°S) as subtle dashed golden orbits
  const rCancer = ((90 - 23.44) / 180) * R;
  const rCapricorn = ((90 + 23.44) / 180) * R;
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
  ctx.lineWidth = isCompact ? 0.55 : 0.75;
  ctx.setLineDash(isCompact ? [1.5, 1.5] : [2.5, 2.5]);
  for (const rt of [rCancer, rCapricorn]) {
    ctx.beginPath();
    ctx.arc(0, 0, rt, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Plane of Inertia Equator Ring (luminous cyan torus cross-section)
  const rInertia = R * 0.5;
  ctx.save();
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.92)';
  ctx.lineWidth = isCompact ? 1.15 : 1.7;
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = isCompact ? 4 : 7;
  ctx.beginPath();
  ctx.arc(0, 0, rInertia, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Outer ice wall / Kobayashi outer world aura rim
  ctx.strokeStyle = snap.layers.kobayashiOuter
    ? 'rgba(250, 204, 21, 0.62)'
    : 'rgba(186, 230, 253, 0.45)';
  ctx.lineWidth = isCompact ? 0.8 : 1.25;
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.96, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle North Polar Axis crosshair
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.34)';
  ctx.lineWidth = isCompact ? 0.5 : 0.7;
  ctx.beginPath();
  ctx.moveTo(-R * 0.85, 0);
  ctx.lineTo(R * 0.85, 0);
  ctx.moveTo(0, -R * 0.85);
  ctx.lineTo(0, R * 0.85);
  ctx.stroke();

  // North Center pip (plane of inertia hub)
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(0, 0, isCompact ? 1.2 : 2.1, 0, Math.PI * 2);
  ctx.fill();

  // Helper matching EarthEngine buildMinimapCanvas orientation:
  // lon = 0° (Prime Meridian / Europe) sits at the top edge (-y).
  const toDiskPx = (lon: number, lat: number): [number, number] => {
    const [px, py] = lonLatToPlaneXY(lon, lat);
    return [(px / DISK_RAD) * R, (py / DISK_RAD) * R];
  };

  // Faint line linking Sun and Moon along the celestial band
  const [sx, sy] = toDiskPx(snap.sunLon, snap.sunLat);
  const [mx, my] = toDiskPx(snap.moonLon, snap.moonLat);
  if (!isCompact) {
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.28)';
    ctx.lineWidth = 0.8;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(mx, my);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Live Moon pip
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = isCompact ? 0.6 : 0.9;
  ctx.beginPath();
  ctx.arc(mx, my, isCompact ? 1.7 : 2.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Live Sun pip (radiating gold)
  const sunGlow = ctx.createRadialGradient(sx, sy, 0, sx, sy, isCompact ? 4.8 : 9);
  sunGlow.addColorStop(0, 'rgba(254, 240, 138, 0.98)');
  sunGlow.addColorStop(0.45, 'rgba(251, 191, 36, 0.65)');
  sunGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sx, sy, isCompact ? 4.8 : 9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fef08a';
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = isCompact ? 0.5 : 0.9;
  ctx.beginPath();
  ctx.arc(sx, sy, isCompact ? 1.9 : 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Active GTAiroplane 6 target quest beacon & player aircraft marker
  if (snap.freeFlight?.active) {
    const [qx, qy] = toDiskPx(snap.freeFlight.targetLon, snap.freeFlight.targetLat);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.9)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(qx, qy, 4.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(qx, qy, 2.0, 0, Math.PI * 2);
    ctx.fill();

    const [fx, fy] = toDiskPx(snap.freeFlight.curLon, snap.freeFlight.curLat);
    ctx.fillStyle = '#34d399';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    const fr = 3.2;
    ctx.moveTo(fx, fy - fr * 1.25);
    ctx.lineTo(fx + fr, fy + fr * 0.9);
    ctx.lineTo(fx - fr, fy + fr * 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Live Player / NPC Lighthouse marker
    const [ox, oy] = toDiskPx(snap.obsLon, snap.obsLat);
    ctx.fillStyle = snap.wasdTarget === 'map' ? '#22d3ee' : '#fb7185';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = isCompact ? 0.7 : 1.15;
    ctx.beginPath();
    const pr = isCompact ? 2.2 : 3.6;
    ctx.moveTo(ox, oy - pr * 1.15);
    ctx.lineTo(ox + pr, oy + pr * 0.85);
    ctx.lineTo(ox - pr, oy + pr * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore(); // undo disk rotation

  // Active game joystick thrust vector wedge in screen space (only when dragging / moving)
  const vx = options.vecX ?? 0;
  const vy = options.vecY ?? 0;
  const vMag = Math.min(1, Math.hypot(vx, vy));
  if (!isCompact && vMag > 0.04) {
    const dirAngle = Math.atan2(-vy, vx);
    const boostColor =
      options.speedMult === 8
        ? 'rgba(244, 63, 94, '
        : options.speedMult === 3
          ? 'rgba(251, 191, 36, '
          : 'rgba(56, 189, 248, ';

    const wedge = ctx.createRadialGradient(cx, cy, 4, cx, cy, R);
    wedge.addColorStop(0, `${boostColor}${0.08 + vMag * 0.14})`);
    wedge.addColorStop(1, `${boostColor}${0.22 + vMag * 0.3})`);
    ctx.fillStyle = wedge;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, R, dirAngle - 0.38, dirAngle + 0.38);
    ctx.closePath();
    ctx.fill();

    // Crisp thrust beam
    const tipX = cx + vx * (R * 0.68);
    const tipY = cy - vy * (R * 0.68);
    ctx.strokeStyle = `${boostColor}0.95)`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
  }

  // Subtle 3D glass sphere specular highlight (gives crystal ball depth)
  const spec = ctx.createRadialGradient(
    cx - R * 0.34,
    cy - R * 0.38,
    R * 0.04,
    cx - R * 0.15,
    cy - R * 0.15,
    R * 0.92
  );
  spec.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
  spec.addColorStop(0.28, 'rgba(186, 230, 253, 0.08)');
  spec.addColorStop(0.75, 'rgba(2, 6, 23, 0)');
  spec.addColorStop(1, 'rgba(2, 6, 23, 0.35)');
  ctx.fillStyle = spec;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export const Steuerungskugel: React.FC<SteuerungskugelProps> = ({
  open,
  snap,
  variant = 'floating',
  dockVisible = true,
  getMinimapCanvas,
  onClose,
  onApplySphere,
  onSelectViewPreset,
  onSetDiskRotationDeg,
  onRotateStep,
  onSetWasdTarget,
  onFlightStick,
  onFocusIssOverview,
  onStartRace,
  onFastSwapOrbit,
  onResetTop,
}) => {
  const [panelView, setPanelView] = useState<'collapsed' | 'circle' | 'expanded'>('circle');
  const minimized = panelView !== 'expanded';
  const [controlMode, setControlMode] = useState<SphereControlMode>('move');
  const [kugelTab, setKugelTab] = useState<'races' | 'crafts'>('races');
  const [speedMult, setSpeedMult] = useState<1 | 3 | 8>(1);
  const [activeViewPreset, setActiveViewPreset] = useState<KugelViewPresetId | null>(null);
  const [sphereActive, setSphereActive] = useState(false);

  const [vecXYZ, setVecXYZ] = useState<{ x: number; y: number; z: number }>({
    x: 0,
    y: 0,
    z: 0,
  });
  const [compassDragging, setCompassDragging] = useState(false);

  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const sphereDraggingRef = useRef(false);
  const sliderDraggingRef = useRef<{ x: boolean; y: boolean; z: boolean }>({
    x: false,
    y: false,
    z: false,
  });
  const compassDraggingRef = useRef(false);
  const compassStateRef = useRef<{
    cx: number;
    cy: number;
    startPointerDeg: number;
    startRotDeg: number;
    moved: boolean;
  }>({ cx: 0, cy: 0, startPointerDeg: 0, startRotDeg: 0, moved: false });

  const sphereOriginRef = useRef<{ cx: number; cy: number; radius: number }>({
    cx: 0,
    cy: 0,
    radius: 54,
  });
  const vecRef = useRef({ x: 0, y: 0, z: 0 });
  const modeRef = useRef<SphereControlMode>(controlMode);
  const speedRef = useRef<number>(speedMult);
  const minimizedRef = useRef<boolean>(minimized);
  const applyRef = useRef(onApplySphere);
  modeRef.current = controlMode;
  speedRef.current = speedMult;
  minimizedRef.current = minimized;
  applyRef.current = onApplySphere;

  const { setPanelRef, dragStyle, isDragging, dragHandleProps } = useDraggablePanel({
    disabled: variant === 'embedded' || !open,
  });

  useEffect(() => {
    if (!open) return;
    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.005, (now - lastTs) / 1000));
      lastTs = now;
      const v = vecRef.current;
      const anySliderActive =
        sliderDraggingRef.current.x ||
        sliderDraggingRef.current.y ||
        sliderDraggingRef.current.z;
      const active =
        sphereDraggingRef.current ||
        anySliderActive ||
        Math.abs(v.x) > 0.015 ||
        Math.abs(v.y) > 0.015 ||
        Math.abs(v.z) > 0.015;

      if (active) {
        hadFlightStickRef.current = true;
        if (snapRef.current.freeFlight?.active && flightStickRef.current) {
          flightStickRef.current(v.x, -v.y);
        } else {
          const effMode: SphereControlMode = minimizedRef.current ? 'move' : modeRef.current;
          const effSpeed = minimizedRef.current ? 1 : speedRef.current;
          applyRef.current(v.x, v.y, v.z, effMode, effSpeed, dt);
        }
      } else if (hadFlightStickRef.current) {
        hadFlightStickRef.current = false;
        if (snapRef.current.freeFlight?.active && flightStickRef.current) {
          flightStickRef.current(0, 0);
        }
      }

      if (sphereDraggingRef.current || anySliderActive) {
        rafId = requestAnimationFrame(step);
      } else if (
        Math.abs(v.x) > 0.005 ||
        Math.abs(v.y) > 0.005 ||
        Math.abs(v.z) > 0.005
      ) {
        const decay = Math.exp(-15 * dt);
        vecRef.current = {
          x: v.x * decay,
          y: v.y * decay,
          z: v.z * decay,
        };
        setVecXYZ({ ...vecRef.current });
        rafId = requestAnimationFrame(step);
      } else {
        vecRef.current = { x: 0, y: 0, z: 0 };
        setVecXYZ({ x: 0, y: 0, z: 0 });
      }
    };

    const kickLoop = () => {
      cancelAnimationFrame(rafId);
      lastTs = performance.now();
      rafId = requestAnimationFrame(step);
    };

    (kickLoopRef as React.MutableRefObject<() => void>).current = kickLoop;
    return () => cancelAnimationFrame(rafId);
  }, [open]);

  const kickLoopRef = useRef<() => void>(() => {});
  const hadFlightStickRef = useRef(false);
  const snapRef = useRef(snap);
  snapRef.current = snap;
  const flightStickRef = useRef(onFlightStick);
  flightStickRef.current = onFlightStick;

  const isCompact = variant === 'embedded' || (variant === 'floating' && minimized);
  const ringBoxPx = isCompact ? 108 : 168;
  const sphereBoxPx = isCompact ? 78 : 120;
  const compassR = ringBoxPx / 2 - (isCompact ? 9 : 12);

  // Render live Plane-of-Inertia flat-earth minimap inside the crystal sphere (always active)
  useEffect(() => {
    if (!open || (variant === 'floating' && panelView === 'collapsed')) return;
    const cv = minimapCanvasRef.current;
    if (!cv) return;
    const src = getMinimapCanvas?.() ?? null;
    drawPlaneOfInertiaMinimap(cv, sphereBoxPx, snap, src, {
      compact: false,
      vecX: vecXYZ.x,
      vecY: vecXYZ.y,
      speedMult: minimized ? 1 : speedMult,
      active: sphereActive,
    });
  }, [
    open,
    variant,
    panelView,
    minimized,
    sphereBoxPx,
    getMinimapCanvas,
    snap.loaded,
    snap.loadingText,
    snap.camRotDeg,
    snap.sunLon,
    snap.sunLat,
    snap.moonLon,
    snap.moonLat,
    snap.obsLon,
    snap.obsLat,
    snap.wasdTarget,
    snap.layers.kobayashiOuter,
    vecXYZ.x,
    vecXYZ.y,
    speedMult,
    sphereActive,
  ]);

  const handleSpherePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      tryHaptic(8);
      // Compact mode always steers the NPC directly across the Plane of Inertia
      if (minimizedRef.current && snap.wasdTarget !== 'lighthouse' && onSetWasdTarget) {
        onSetWasdTarget('lighthouse');
      }
      e.currentTarget.setPointerCapture(e.pointerId);
      const rect = e.currentTarget.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const radius = Math.max(26, rect.width * 0.44);
      sphereOriginRef.current = { cx, cy, radius };
      sphereDraggingRef.current = true;
      setSphereActive(true);

      const rx = (e.clientX - cx) / radius;
      const ry = -(e.clientY - cy) / radius;
      const mag = Math.hypot(rx, ry);
      const scale = mag > 1 ? 1 / mag : 1;
      vecRef.current = { ...vecRef.current, x: rx * scale, y: ry * scale };
      setVecXYZ({ ...vecRef.current });
      kickLoopRef.current();
    },
    [onSetWasdTarget, snap.wasdTarget]
  );

  const handleSpherePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!sphereDraggingRef.current) return;
    e.stopPropagation();
    const { cx, cy, radius } = sphereOriginRef.current;
    const rx = (e.clientX - cx) / radius;
    const ry = -(e.clientY - cy) / radius;
    const mag = Math.hypot(rx, ry);
    const clampedMag = Math.min(1, mag);
    const scale = mag > 1e-4 ? clampedMag / mag : 0;
    vecRef.current = { ...vecRef.current, x: rx * scale, y: ry * scale };
    setVecXYZ({ ...vecRef.current });
  }, []);

  const handleSpherePointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!sphereDraggingRef.current) return;
    e.stopPropagation();
    sphereDraggingRef.current = false;
    setSphereActive(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if capture already lost
    }
    kickLoopRef.current();
  }, []);

  // Rotatable Compass Ring Bezel pointer gestures
  const handleCompassPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      tryHaptic(6);
      e.currentTarget.setPointerCapture(e.pointerId);
      const rect = e.currentTarget.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const startPointerDeg = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
      compassStateRef.current = {
        cx,
        cy,
        startPointerDeg,
        startRotDeg: snap.camRotDeg,
        moved: false,
      };
      compassDraggingRef.current = true;
      setCompassDragging(true);
    },
    [snap.camRotDeg]
  );

  const handleCompassPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!compassDraggingRef.current) return;
      e.stopPropagation();
      const { cx, cy, startPointerDeg, startRotDeg } = compassStateRef.current;
      const curPointerDeg = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
      let delta = curPointerDeg - startPointerDeg;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      if (Math.abs(delta) > 2) compassStateRef.current.moved = true;
      const targetDeg = (((startRotDeg + delta) % 360) + 360) % 360;
      if (onSetDiskRotationDeg) {
        onSetDiskRotationDeg(targetDeg);
      } else if (onRotateStep) {
        onRotateStep(delta);
        compassStateRef.current.startPointerDeg = curPointerDeg;
        compassStateRef.current.startRotDeg = targetDeg;
      }
    },
    [onSetDiskRotationDeg, onRotateStep]
  );

  const handleCompassPointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!compassDraggingRef.current) return;
    e.stopPropagation();
    compassDraggingRef.current = false;
    setCompassDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if capture already lost
    }
  }, []);

  const kickSliderAxis = useCallback((axis: 'x' | 'y' | 'z', value: number, hold: boolean) => {
    sliderDraggingRef.current[axis] = hold;
    vecRef.current = { ...vecRef.current, [axis]: Math.max(-1, Math.min(1, value)) };
    setVecXYZ({ ...vecRef.current });
    kickLoopRef.current();
  }, []);

  const releaseSliderAxis = useCallback((axis: 'x' | 'y' | 'z') => {
    sliderDraggingRef.current[axis] = false;
    kickLoopRef.current();
  }, []);

  const nudgeAxisStep = useCallback((axis: 'x' | 'y' | 'z', dir: -1 | 1) => {
    tryHaptic(6);
    const dx = axis === 'x' ? dir * 0.65 : 0;
    const dy = axis === 'y' ? dir * 0.65 : 0;
    const dz = axis === 'z' ? dir * 0.65 : 0;
    applyRef.current(dx, dy, dz, modeRef.current, speedRef.current, 0.06);
  }, []);

  if (!open) return null;

  const speedRingClass =
    speedMult === 8
      ? 'ring-rose-400/75 shadow-[0_0_24px_rgba(244,63,94,0.34)]'
      : speedMult === 3
        ? 'ring-amber-400/75 shadow-[0_0_22px_rgba(251,191,36,0.28)]'
        : 'ring-cyan-400/60 shadow-[0_0_20px_rgba(34,211,238,0.26)]';

  const puckBorderColor =
    speedMult === 8
      ? 'border-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.85)]'
      : speedMult === 3
        ? 'border-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.85)]'
        : 'border-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.85)]';

  const puckTravelPx = sphereBoxPx * 0.34;

  const resolvedLabel =
    controlMode === 'move'
      ? snap.wasdTarget === 'lighthouse'
        ? 'Move NPC · Plane of Inertia'
        : 'Move Map · Plane of Inertia'
      : 'Orbit View · Heading Ring';

  const cardinals: Array<{ key: 'N' | 'E' | 'S' | 'W'; angleDeg: number; accent: boolean }> = [
    { key: 'N', angleDeg: 0, accent: true },
    { key: 'E', angleDeg: 90, accent: false },
    { key: 'S', angleDeg: 180, accent: false },
    { key: 'W', angleDeg: 270, accent: false },
  ];

  const joystickDial = (
    <div
      role="slider"
      aria-label="Compass ring bezel around live Plane of Inertia joystick"
      aria-valuetext={`${Math.round(snap.camRotDeg)} degrees`}
      title={
        isCompact
          ? 'Drag minimap ball to move NPC · Spin ring to steer heading'
          : 'Tap N/E/S/W or spin outer ring to steer heading · Drag minimap ball to move across the Plane of Inertia'
      }
      onPointerDown={handleCompassPointerDown}
      onPointerMove={handleCompassPointerMove}
      onPointerUp={handleCompassPointerUp}
      onPointerCancel={handleCompassPointerUp}
      style={{ width: ringBoxPx, height: ringBoxPx }}
      className={`relative touch-none rounded-full flex items-center justify-center shrink-0 cursor-grab active:cursor-grabbing transition-shadow ${
        compassDragging
          ? 'bg-amber-500/15 ring-2 ring-amber-300 shadow-[0_0_28px_rgba(251,191,36,0.42)]'
          : `bg-slate-950/92 ring-2 ${minimized ? 'ring-cyan-400/65 shadow-[0_0_22px_rgba(34,211,238,0.28)]' : speedRingClass}`
      }`}
    >
      {/* Fixed top-index forward pointer chevron */}
      <div
        aria-hidden="true"
        className="absolute -top-1 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[5px] border-r-[5px] border-t-[7px] border-l-transparent border-r-transparent border-t-amber-300 z-20 pointer-events-none drop-shadow-[0_0_4px_rgba(251,191,36,0.9)]"
      />

      {/* Rotating Degree Ticks */}
      <svg
        viewBox={`-${ringBoxPx / 2} -${ringBoxPx / 2} ${ringBoxPx} ${ringBoxPx}`}
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        <circle
          cx={0}
          cy={0}
          r={ringBoxPx / 2 - 2}
          fill="none"
          stroke="rgba(34, 211, 238, 0.34)"
          strokeWidth={1.1}
        />
        <circle
          cx={0}
          cy={0}
          r={sphereBoxPx / 2 + 2.5}
          fill="none"
          stroke="rgba(251, 191, 36, 0.28)"
          strokeWidth={1}
        />
        <g transform={`rotate(${snap.camRotDeg})`}>
          {COMPASS_TICKS.map((deg) => {
            const rad = ((deg - 90) * Math.PI) / 180;
            const isCard = deg % 90 === 0;
            const rOut = ringBoxPx / 2 - 3;
            const rIn = rOut - (isCard ? 6.5 : deg % 45 === 0 ? 4.5 : 2.8);
            return (
              <line
                key={deg}
                x1={Math.cos(rad) * rIn}
                y1={Math.sin(rad) * rIn}
                x2={Math.cos(rad) * rOut}
                y2={Math.sin(rad) * rOut}
                stroke={deg === 0 ? '#fbbf24' : isCard ? '#cbd5e1' : 'rgba(148,163,184,0.4)'}
                strokeWidth={isCard ? 1.5 : 0.8}
              />
            );
          })}
        </g>
      </svg>

      {/* Cardinal N E S W Interactive Snap Buttons on ring bezel */}
      {cardinals.map((c) => {
        const totalDeg = c.angleDeg + snap.camRotDeg;
        const rad = ((totalDeg - 90) * Math.PI) / 180;
        const xOff = Math.cos(rad) * compassR;
        const yOff = Math.sin(rad) * compassR;
        return (
          <button
            key={c.key}
            type="button"
            title={`Snap ${c.key} upward`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              tryHaptic(10);
              onSetDiskRotationDeg?.((360 - c.angleDeg) % 360);
            }}
            style={{
              transform: `translate(${xOff.toFixed(1)}px, ${yOff.toFixed(1)}px)`,
            }}
            className={`absolute z-20 ${
              isCompact ? 'w-[17px] h-[17px] text-[8.5px]' : 'w-[19px] h-[19px] text-[9px]'
            } rounded-full flex items-center justify-center font-extrabold leading-none cursor-pointer transition-transform active:scale-90 ${
              c.accent
                ? 'bg-rose-500 text-white border border-amber-200 shadow-[0_0_8px_rgba(244,63,94,0.75)]'
                : 'bg-slate-900/95 text-amber-200 border border-slate-500/70 hover:border-amber-300'
            }`}
          >
            {c.key}
          </button>
        );
      })}

      {/* Inner Live Plane-of-Inertia Minimap Sphere (Game Thumbstick) */}
      <div
        role="slider"
        aria-label="Live Plane of Inertia minimap joystick"
        aria-valuetext={`X ${vecXYZ.x.toFixed(2)}, Y ${vecXYZ.y.toFixed(2)}`}
        onPointerDown={handleSpherePointerDown}
        onPointerMove={handleSpherePointerMove}
        onPointerUp={handleSpherePointerUp}
        onPointerCancel={handleSpherePointerUp}
        style={{ width: sphereBoxPx, height: sphereBoxPx }}
        className={`relative z-10 touch-none cursor-grab active:cursor-grabbing rounded-full overflow-hidden flex items-center justify-center shrink-0 border-2 transition-colors ${
          sphereActive
            ? 'border-cyan-300 shadow-[inset_0_0_18px_rgba(34,211,238,0.45),0_0_22px_rgba(34,211,238,0.4)]'
            : 'border-sky-400/65 shadow-[inset_0_0_12px_rgba(14,165,233,0.28),0_0_14px_rgba(14,165,233,0.24)]'
        }`}
      >
        <canvas
          ref={minimapCanvasRef}
          style={{ width: sphereBoxPx, height: sphereBoxPx }}
          className="block w-full h-full pointer-events-none"
        />

        {/* Tactile Game Thumbstick Puck floating over live minimap */}
        <div
          aria-hidden="true"
          style={{
            transform: `translate(${(vecXYZ.x * puckTravelPx).toFixed(1)}px, ${(-vecXYZ.y * puckTravelPx).toFixed(1)}px) scale(${sphereActive ? 1.18 : 1})`,
          }}
          className={`absolute ${
            isCompact ? 'w-4 h-4' : 'w-5 h-5'
          } rounded-full pointer-events-none flex items-center justify-center bg-slate-950/55 border-2 ${
            minimized ? 'border-cyan-200 shadow-[0_0_10px_rgba(34,211,238,0.85)]' : puckBorderColor
          } transition-transform duration-75`}
        >
          <div
            className={`${isCompact ? 'w-1.5 h-1.5' : 'w-2 h-2'} rounded-full ${
              !minimized && speedMult === 8
                ? 'bg-rose-400'
                : !minimized && speedMult === 3
                  ? 'bg-amber-300'
                  : 'bg-cyan-300'
            }`}
          />
        </div>
      </div>
    </div>
  );

  const viewPresetTabs = onSelectViewPreset ? (
    <div className="grid grid-cols-3 gap-1 w-full">
      {KUGEL_VIEW_PRESETS.map((vp) => {
        const isActive = activeViewPreset === vp.id;
        return (
          <button
            key={vp.id}
            type="button"
            title={vp.title}
            aria-pressed={isActive}
            onClick={() => {
              tryHaptic(8);
              setActiveViewPreset(vp.id);
              onSelectViewPreset(vp.id);
            }}
            className={`inline-flex items-center justify-center gap-1 py-1 px-1 rounded-lg border text-[9.5px] font-bold leading-none cursor-pointer transition-all active:scale-95 ${
              isActive
                ? vp.activeClass
                : 'bg-slate-900/90 text-slate-200 border-slate-700/70 hover:border-cyan-400/70 hover:text-white'
            }`}
          >
            {vp.icon}
            <span>{vp.label}</span>
          </button>
        );
      })}
    </div>
  ) : null;

  const coreSvg = (
    <div className="flex flex-col items-center gap-1.5 w-full select-none">
      {joystickDial}

      {/* Ultra-compact visual legend for the live minimap markers */}
      <div className="flex items-center justify-center gap-2 text-[9px] font-medium text-slate-300/90">
        <span className="inline-flex items-center gap-0.5">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-300 shadow-[0_0_4px_#fde047]" />
          Sun
        </span>
        <span className="inline-flex items-center gap-0.5">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
          Moon
        </span>
        <span className="inline-flex items-center gap-0.5">
          <span
            className={`w-1.5 h-1.5 rounded-sm rotate-45 ${
              snap.wasdTarget === 'map' ? 'bg-cyan-400' : 'bg-rose-400'
            }`}
          />
          {snap.wasdTarget === 'map' ? 'Cam' : 'You'}
        </span>
        <span className="inline-flex items-center gap-0.5">
          <span className="w-2 h-2 rounded-full border border-cyan-300" />
          Inertia
        </span>
      </div>

      {viewPresetTabs}

      {/* Simple X / Y / Z Direct Move Sliders */}
      <div className="w-full space-y-1.5 bg-slate-900/90 border border-slate-700/70 rounded-xl p-2">
        {(
          [
            {
              axis: 'x' as const,
              label: 'X · Left / Right',
              val: vecXYZ.x,
              accent: 'accent-rose-400',
              textCls: 'text-rose-300',
            },
            {
              axis: 'y' as const,
              label: 'Y · Back / Fwd',
              val: vecXYZ.y,
              accent: 'accent-emerald-400',
              textCls: 'text-emerald-300',
            },
            {
              axis: 'z' as const,
              label: 'Z · Zoom / Elev',
              val: vecXYZ.z,
              accent: 'accent-sky-400',
              textCls: 'text-sky-300',
            },
          ] as const
        ).map((item) => (
          <div key={item.axis} className="space-y-0.5">
            <div className="flex items-center justify-between text-[9.5px]">
              <span className={`font-bold ${item.textCls}`}>{item.label}</span>
              <span className="font-mono-tabular text-slate-400">
                {item.val >= 0 ? `+${item.val.toFixed(1)}` : item.val.toFixed(1)}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label={`Move ${item.axis.toUpperCase()} minus`}
                onClick={() => nudgeAxisStep(item.axis, -1)}
                className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-[11px] font-bold text-slate-200 flex items-center justify-center cursor-pointer shrink-0 active:scale-90"
              >
                -
              </button>
              <input
                type="range"
                aria-label={item.label}
                min={-1}
                max={1}
                step={0.05}
                value={item.val}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  kickSliderAxis(item.axis, Number(e.currentTarget.value), true);
                }}
                onChange={(e) => {
                  kickSliderAxis(item.axis, Number(e.currentTarget.value), true);
                }}
                onPointerUp={() => releaseSliderAxis(item.axis)}
                onPointerCancel={() => releaseSliderAxis(item.axis)}
                onBlur={() => releaseSliderAxis(item.axis)}
                className={`flex-1 h-1.5 cursor-pointer ${item.accent}`}
              />
              <button
                type="button"
                aria-label={`Move ${item.axis.toUpperCase()} plus`}
                onClick={() => nudgeAxisStep(item.axis, 1)}
                className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-[11px] font-bold text-slate-200 flex items-center justify-center cursor-pointer shrink-0 active:scale-90"
              >
                +
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const craftPresets: Array<{
    id: CraftPresetSubject;
    label: string;
    active: boolean;
    icon: React.ReactNode;
  }> = [
    {
      id: 'flights',
      label: 'Flights',
      active: snap.layers.flightRoutes,
      icon: <Plane className="w-2.5 h-2.5 shrink-0" />,
    },
    {
      id: 'yachts',
      label: 'Yachts',
      active: snap.layers.yachtRoutes,
      icon: <Anchor className="w-2.5 h-2.5 shrink-0" />,
    },
    {
      id: 'iss',
      label: 'ISS',
      active: snap.layers.issOrbit,
      icon: <Orbit className="w-2.5 h-2.5 shrink-0" />,
    },
    {
      id: 'cables',
      label: 'Cables',
      active: snap.layers.subseaCables,
      icon: <Cable className="w-2.5 h-2.5 shrink-0" />,
    },
  ];

  const controlsBody = (
    <div className="space-y-2">
      {/* Simple 2-mode switch: Move vs Turn + Map/NPC Target */}
      <div className="flex items-center gap-1">
        <div className="grid grid-cols-2 flex-1 gap-0.5 bg-slate-900/80 p-0.5 rounded-lg border border-slate-700/60">
          {(
            [
              ['move', 'Move'],
              ['orbit', 'Turn'],
            ] as const
          ).map(([m, lbl]) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                tryHaptic(6);
                setControlMode(m);
              }}
              className={`py-1 rounded-md text-[10px] font-semibold cursor-pointer transition-colors ${
                controlMode === m
                  ? 'bg-cyan-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
        {onSetWasdTarget && (
          <button
            type="button"
            aria-pressed={snap.wasdTarget === 'map'}
            title="Switch between Map and Lighthouse NPC"
            onClick={() => {
              tryHaptic(6);
              onSetWasdTarget(snap.wasdTarget === 'map' ? 'lighthouse' : 'map');
            }}
            className={`px-2 py-1 rounded-lg border text-[9.5px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
              snap.wasdTarget === 'map'
                ? 'bg-amber-500 text-slate-950 border-amber-300'
                : 'bg-slate-800/90 text-sky-200 border-slate-600/60 hover:border-amber-400'
            }`}
          >
            {snap.wasdTarget === 'map' ? 'Map' : 'NPC'}
          </button>
        )}
      </div>

      {/* Compass Ring + Live Plane-of-Inertia Minimap Joystick */}
      <div className="flex items-center justify-center">{coreSvg}</div>

      {/* Races / Crafts Tabs + Fast Orbit Swap Gimmick */}
      {(onFocusIssOverview || onStartRace || onFastSwapOrbit) && (
        <div className="space-y-1.5 pt-1 border-t border-slate-700/55">
          <div className="flex items-center gap-1">
            <div className="grid grid-cols-2 flex-1 gap-0.5 bg-slate-900/90 p-0.5 rounded-lg border border-slate-700/60">
              <button
                type="button"
                onClick={() => setKugelTab('races')}
                className={`inline-flex items-center justify-center gap-1 py-0.5 rounded text-[9.5px] font-semibold cursor-pointer ${
                  kugelTab === 'races'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Flag className="w-2.5 h-2.5 shrink-0" />
                <span>Races</span>
              </button>
              <button
                type="button"
                onClick={() => setKugelTab('crafts')}
                className={`inline-flex items-center justify-center gap-1 py-0.5 rounded text-[9.5px] font-semibold cursor-pointer ${
                  kugelTab === 'crafts'
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Plane className="w-2.5 h-2.5 shrink-0" />
                <span>Crafts</span>
              </button>
            </div>

            {kugelTab === 'races' && (onFastSwapOrbit || onStartRace) && (
              <button
                type="button"
                title="Fast-swap next race orbit (Equator -> 23°N -> 23°S -> Analemma -> Eclipse)"
                onClick={() => {
                  tryHaptic(8);
                  const curIdx = KUGEL_ORBIT_CYCLE.findIndex(
                    (o) =>
                      o.trackId === snap.race.trackId &&
                      o.subRouteId === snap.race.subRouteId
                  );
                  const next =
                    KUGEL_ORBIT_CYCLE[(curIdx + 1) % KUGEL_ORBIT_CYCLE.length];
                  if (snap.race.active && onFastSwapOrbit) {
                    onFastSwapOrbit(next.trackId, next.subRouteId);
                  } else if (onStartRace) {
                    onStartRace(next.trackId, next.subRouteId);
                  }
                }}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/55 text-[9px] font-bold text-rose-200 cursor-pointer shrink-0"
              >
                <RefreshCw className="w-2.5 h-2.5 shrink-0" />
                <span>Swap</span>
              </button>
            )}
          </div>

          {kugelTab === 'crafts' && onFocusIssOverview && (
            <div className="grid grid-cols-4 gap-1">
              {craftPresets.map((cp) => (
                <button
                  key={cp.id}
                  type="button"
                  aria-pressed={cp.active}
                  title={`Jump to ${cp.label} preset view`}
                  onClick={() => onFocusIssOverview(cp.id)}
                  className={`inline-flex items-center justify-center gap-0.5 py-1 px-1 rounded-md border text-[9px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    cp.active
                      ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                      : 'bg-slate-900/85 text-slate-200 border-slate-700/60 hover:border-cyan-400'
                  }`}
                >
                  {cp.icon}
                  <span>{cp.label}</span>
                </button>
              ))}
            </div>
          )}

          {kugelTab === 'races' && (onFastSwapOrbit || onStartRace) && (
            <div className="space-y-1">
              {/* Row 1: Equator / Tropics Fast Orbit Belt Bar */}
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    ['tropics-bus', 'equator-tour', 'Eq 0°'],
                    ['tropics-bus', 'cancer-tour', '23°N'],
                    ['tropics-bus', 'capricorn-tour', '23°S'],
                    ['tropics-bus', 'triple-belt-grand', '3-Belt'],
                  ] as Array<[RaceTrackId, string, string]>
                ).map(([tId, sId, label]) => {
                  const isAct =
                    snap.race.active &&
                    snap.race.trackId === tId &&
                    snap.race.subRouteId === sId;
                  return (
                    <button
                      key={sId}
                      type="button"
                      title={`Jump / hot-swap to ${label} Bus Orbit`}
                      onClick={() => {
                        if (snap.race.active && onFastSwapOrbit) {
                          onFastSwapOrbit(tId, sId);
                        } else if (onStartRace) {
                          onStartRace(tId, sId);
                        }
                      }}
                      className={`inline-flex items-center justify-center gap-0.5 py-1 px-0.5 rounded border text-[9px] font-semibold cursor-pointer whitespace-nowrap ${
                        isAct
                          ? 'bg-rose-500 text-slate-950 border-rose-300'
                          : 'bg-slate-900/85 text-rose-200 border-slate-700/60 hover:border-rose-400'
                      }`}
                    >
                      <Bus className="w-2.5 h-2.5 shrink-0" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Row 2: Continents & Celestial Analemma / Eclipse Races */}
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    {
                      tId: 'antarctica-circle',
                      sId: 'antarctica-665',
                      label: 'Antarc',
                      icon: <Mountain className="w-2.5 h-2.5 shrink-0" />,
                    },
                    {
                      tId: 'continent-circle',
                      sId: 'greenland-circle',
                      label: 'Green',
                      icon: <Globe2 className="w-2.5 h-2.5 shrink-0" />,
                    },
                    {
                      tId: 'continent-circle',
                      sId: 'new-zealand-circle',
                      label: 'NZ',
                      icon: <Globe2 className="w-2.5 h-2.5 shrink-0" />,
                    },
                    {
                      tId: 'analemma-africa',
                      sId: 'africa-analemma-plane',
                      label: 'Analem',
                      icon: <Plane className="w-2.5 h-2.5 shrink-0" />,
                    },
                  ] as Array<{
                    tId: RaceTrackId;
                    sId: string;
                    label: string;
                    icon: React.ReactNode;
                  }>
                ).map((item) => {
                  const isAct =
                    snap.race.active &&
                    snap.race.trackId === item.tId &&
                    snap.race.subRouteId === item.sId;
                  return (
                    <button
                      key={item.sId}
                      type="button"
                      onClick={() => {
                        if (snap.race.active && onFastSwapOrbit) {
                          onFastSwapOrbit(item.tId, item.sId);
                        } else if (onStartRace) {
                          onStartRace(item.tId, item.sId);
                        }
                      }}
                      className={`inline-flex items-center justify-center gap-0.5 py-1 px-0.5 rounded border text-[9px] font-semibold cursor-pointer whitespace-nowrap ${
                        isAct
                          ? 'bg-amber-500 text-slate-950 border-amber-300'
                          : 'bg-slate-900/85 text-amber-200 border-slate-700/60 hover:border-amber-400'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Row 3: Eclipse Chase, Australia, Yachts, ISS */}
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    {
                      tId: 'eclipse-chase',
                      sId: 'eclipse-2027-luxor',
                      label: 'Eclipse',
                      icon: <Sun className="w-2.5 h-2.5 shrink-0" />,
                    },
                    {
                      tId: 'continent-circle',
                      sId: 'australia-circle',
                      label: 'Aus',
                      icon: <Globe2 className="w-2.5 h-2.5 shrink-0" />,
                    },
                    {
                      tId: 'yacht-current',
                      sId: 'jules-verne',
                      label: 'Yacht',
                      icon: <Anchor className="w-2.5 h-2.5 shrink-0" />,
                    },
                    {
                      tId: 'iss-orbit',
                      sId: 'iss-eurasia-pacific',
                      label: 'ISS',
                      icon: <Orbit className="w-2.5 h-2.5 shrink-0" />,
                    },
                  ] as Array<{
                    tId: RaceTrackId;
                    sId: string;
                    label: string;
                    icon: React.ReactNode;
                  }>
                ).map((item) => {
                  const isAct =
                    snap.race.active &&
                    snap.race.trackId === item.tId &&
                    snap.race.subRouteId === item.sId;
                  return (
                    <button
                      key={item.sId}
                      type="button"
                      onClick={() => {
                        if (snap.race.active && onFastSwapOrbit) {
                          onFastSwapOrbit(item.tId, item.sId);
                        } else if (onStartRace) {
                          onStartRace(item.tId, item.sId);
                        }
                      }}
                      className={`inline-flex items-center justify-center gap-0.5 py-1 px-0.5 rounded border text-[9px] font-semibold cursor-pointer whitespace-nowrap ${
                        isAct
                          ? 'bg-purple-500 text-white border-purple-300'
                          : item.tId === 'eclipse-chase'
                            ? 'bg-purple-950/75 text-purple-200 border-purple-500/55 hover:border-purple-300'
                            : 'bg-slate-900/85 text-slate-200 border-slate-700/60 hover:border-sky-400'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Row 4: Longest River per Continent Current Races */}
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    { sId: 'river-nile', label: 'Nile' },
                    { sId: 'river-amazon', label: 'Amazon' },
                    { sId: 'river-yangtze', label: 'Yangtze' },
                    { sId: 'river-murray-darling', label: 'Murray' },
                  ] as const
                ).map((item) => {
                  const isAct =
                    snap.race.active &&
                    snap.race.trackId === 'river-current' &&
                    snap.race.subRouteId === item.sId;
                  return (
                    <button
                      key={item.sId}
                      type="button"
                      onClick={() => {
                        if (snap.race.active && onFastSwapOrbit) {
                          onFastSwapOrbit('river-current', item.sId);
                        } else if (onStartRace) {
                          onStartRace('river-current', item.sId);
                        }
                      }}
                      className={`inline-flex items-center justify-center gap-0.5 py-1 px-0.5 rounded border text-[9px] font-semibold cursor-pointer whitespace-nowrap ${
                        isAct
                          ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                          : 'bg-cyan-950/75 text-cyan-200 border-cyan-500/45 hover:border-cyan-300'
                      }`}
                    >
                      <Waves className="w-2.5 h-2.5 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Speed Boost & Quick Compass Yaw / Top Reset */}
      <div className="flex items-center justify-between gap-1 text-[10px]">
        <div className="inline-flex rounded-md bg-slate-900/90 border border-slate-700/60 p-0.5 gap-0.5">
          {([1, 3, 8] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                tryHaptic(6);
                setSpeedMult(s);
              }}
              className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono-tabular font-bold cursor-pointer transition-colors ${
                speedMult === s
                  ? s === 8
                    ? 'bg-rose-500 text-white'
                    : s === 3
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-cyan-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {s}×
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          {onRotateStep && (
            <>
              <button
                type="button"
                title="Rotate left 30°"
                onClick={() => {
                  tryHaptic(6);
                  onRotateStep(-30);
                }}
                className="p-1 rounded bg-slate-800/85 border border-slate-600/55 text-slate-200 hover:border-sky-400 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
              <button
                type="button"
                title="Rotate right 30°"
                onClick={() => {
                  tryHaptic(6);
                  onRotateStep(30);
                }}
                className="p-1 rounded bg-slate-800/85 border border-slate-600/55 text-slate-200 hover:border-sky-400 cursor-pointer"
              >
                <RotateCw className="w-3 h-3" />
              </button>
            </>
          )}
          {onResetTop && (
            <button
              type="button"
              title="Reset North Top View"
              onClick={() => {
                tryHaptic(8);
                onResetTop();
              }}
              className="px-1.5 py-1 rounded bg-slate-800/85 border border-slate-600/55 text-amber-300 font-semibold hover:border-amber-400 cursor-pointer"
            >
              Top
            </button>
          )}
        </div>
      </div>

      {/* Live Heading + XYZ Telemetry */}
      <div className="flex items-center justify-between text-[9.5px] font-mono-tabular text-slate-400 px-0.5">
        <span className="text-cyan-300 truncate">{resolvedLabel}</span>
        <span className="text-amber-300 font-semibold shrink-0">
          {Math.round(snap.camRotDeg)}° · {vecXYZ.x.toFixed(1)},{vecXYZ.y.toFixed(1)},
          {vecXYZ.z.toFixed(1)}
        </span>
      </div>
    </div>
  );

  if (variant === 'embedded') {
    return (
      <div className="bg-slate-900/65 border border-sky-400/35 rounded-xl p-2.5">
        {controlsBody}
      </div>
    );
  }

  const isFlying = Boolean(snap.freeFlight?.active);
  const centerBottomClass = isFlying
    ? 'bottom-2 md:bottom-[58px]'
    : dockVisible
      ? 'bottom-[68px] sm:bottom-[74px]'
      : 'bottom-3';

  if (panelView === 'collapsed') {
    return (
      <div
        className={`pointer-events-none fixed ${centerBottomClass} left-1/2 -translate-x-1/2 z-30 flex justify-center`}
      >
        <aside
          ref={setPanelRef}
          style={dragStyle}
          aria-label="Minimized Steuerungskreis"
          onPointerDown={(e) => e.stopPropagation()}
          className={`pointer-events-auto inline-flex items-center gap-1.5 bg-[#0a101d]/92 border ${
            isFlying ? 'border-emerald-400/55' : 'border-cyan-400/45'
          } rounded-xl px-2.5 py-1.5 shadow-[0_8px_24px_rgba(2,6,23,0.72)] text-xs text-slate-100 ${
            isDragging ? 'ring-2 ring-cyan-400/80' : ''
          }`}
        >
          <span
            {...dragHandleProps}
            className="inline-flex items-center gap-1.5 cursor-grab active:cursor-grabbing select-none"
          >
            <Compass className={`w-3.5 h-3.5 shrink-0 ${isFlying ? 'text-emerald-300' : 'text-cyan-300'}`} />
            <span className="font-bold text-[10.5px] tracking-wide whitespace-nowrap">
              {isFlying
                ? `Steuerungskreis · ${Math.round(snap.freeFlight.headingDeg)}°`
                : `Steuerungskreis · ${Math.round(snap.camRotDeg)}°`}
            </span>
          </span>
          <button
            type="button"
            title="Restore Steuerungskreis"
            aria-label="Restore Steuerungskreis"
            onClick={() => {
              tryHaptic(8);
              setPanelView('circle');
            }}
            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/55 text-[9.5px] font-bold text-cyan-200 cursor-pointer"
          >
            <ChevronUp className="w-3 h-3" />
            <span>Open</span>
          </button>
          {onClose && (
            <button
              type="button"
              title="Close Steuerungskreis"
              aria-label="Close Steuerungskreis"
              onClick={onClose}
              className="p-0.5 rounded-md bg-rose-600/85 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer"
            >
              <X className="w-2.5 h-2.5" />
            </button>
          )}
        </aside>
      </div>
    );
  }

  if (panelView === 'circle') {
    return (
      <div
        className={`pointer-events-none fixed ${centerBottomClass} left-1/2 -translate-x-1/2 z-30 flex justify-center`}
      >
        <aside
          ref={setPanelRef}
          style={dragStyle}
          aria-label="Compact Plane of Inertia Steuerungskreis"
          onPointerDown={(e) => e.stopPropagation()}
          className={`kugel-compact-pod pointer-events-auto ${
            isFlying ? 'w-[126px]' : 'w-[148px] sm:w-[162px]'
          } bg-[#0a101d]/92 border ${
            isFlying ? 'border-emerald-400/55' : 'border-cyan-400/45'
          } rounded-2xl shadow-[0_10px_28px_rgba(2,6,23,0.72),0_0_16px_rgba(34,211,238,0.16)] p-1.5 flex flex-col items-center gap-1 text-xs text-slate-100 ${
            isDragging ? 'ring-2 ring-cyan-400/80' : ''
          }`}
        >
          <div
            {...dragHandleProps}
            className="w-full flex items-center justify-between gap-1 px-0.5 cursor-grab active:cursor-grabbing select-none"
          >
            <span className="inline-flex items-center gap-1 min-w-0">
              <Move className="w-2.5 h-2.5 text-slate-400 shrink-0" />
              <span className={`font-bold text-[9.5px] tracking-wide truncate ${isFlying ? 'text-emerald-300' : 'text-cyan-200'}`}>
                {isFlying ? `FLY · ${Math.round(snap.freeFlight.headingDeg)}°` : `NPC · ${Math.round(snap.camRotDeg)}°`}
              </span>
            </span>
            <div className="flex items-center gap-0.5 shrink-0">
              {!isFlying && (
                <button
                  type="button"
                  title="Expand all Steuerungskugel controls"
                  aria-label="Expand all Steuerungskugel controls"
                  onClick={() => {
                    tryHaptic(8);
                    setPanelView('expanded');
                  }}
                  className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded-md bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/55 text-[8.5px] font-bold text-cyan-200 cursor-pointer"
                >
                  <Maximize2 className="w-2.5 h-2.5" />
                  <span>More</span>
                </button>
              )}
              <button
                type="button"
                title="Minimise Steuerungskreis"
                aria-label="Minimise Steuerungskreis"
                onClick={() => {
                  tryHaptic(6);
                  setPanelView('collapsed');
                }}
                className="p-0.5 rounded-md bg-slate-800/90 hover:bg-slate-700 border border-slate-600/70 text-slate-200 cursor-pointer"
              >
                <Minus className="w-2.5 h-2.5" />
              </button>
              {onClose && !isFlying && (
                <button
                  type="button"
                  title="Close Steuerungskreis"
                  aria-label="Close Steuerungskreis"
                  onClick={onClose}
                  className="p-0.5 rounded-md bg-rose-600/85 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              )}
            </div>
          </div>

          {/* Always-active Plane-of-Inertia Minimap Joystick (steers NPC or Aircraft directly) */}
          {joystickDial}

          {/* Fast View Preset Tabs ONLY (hidden while flying to keep cockpit wide open) */}
          {!isFlying && viewPresetTabs}
        </aside>
      </div>
    );
  }

  return (
    <div
      className={`pointer-events-none fixed ${centerBottomClass} left-1/2 -translate-x-1/2 z-30 flex justify-center`}
    >
      <aside
        ref={setPanelRef}
        style={dragStyle}
        aria-label="Steuerungskugel Plane of Inertia Compass and Joystick"
        onPointerDown={(e) => e.stopPropagation()}
        className={`pointer-events-auto w-[252px] bg-[#0a101d]/95 border border-cyan-400/45 rounded-2xl shadow-[0_12px_40px_rgba(2,6,23,0.72),0_0_24px_rgba(34,211,238,0.16)] overflow-hidden text-xs text-slate-200 ${
          isDragging ? 'ring-2 ring-cyan-400/80' : ''
        }`}
      >
        <div
          {...dragHandleProps}
          className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 bg-slate-900/85 border-b border-slate-700/60 cursor-grab active:cursor-grabbing select-none"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <Move className="w-3 h-3 text-slate-400 shrink-0" />
            <Compass className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <span className="font-bold text-[11px] text-slate-100 truncate">
              Kugel · Inertia Map
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              title="Minimise to Steuerungskreis"
              aria-label="Minimise to Steuerungskreis"
              onClick={() => setPanelView('circle')}
              className="p-1 rounded-md bg-slate-800/85 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer"
            >
              <Minus className="w-3 h-3" />
            </button>
            {onClose && (
              <button
                type="button"
                title="Close Steuerungskreis"
                aria-label="Close Steuerungskreis"
                onClick={onClose}
                className="p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        <div className="p-2">{controlsBody}</div>
      </aside>
    </div>
  );
};
