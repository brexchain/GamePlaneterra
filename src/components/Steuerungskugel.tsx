import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Anchor,
  Bus,
  Cable,
  Compass,
  Flag,
  Globe2,
  Maximize2,
  Minus,
  Mountain,
  Move,
  Orbit,
  Plane,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Sun,
  X,
} from 'lucide-react';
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
];

interface SteuerungskugelProps {
  open: boolean;
  snap: EngineSnapshot;
  variant?: 'floating' | 'embedded';
  onClose?: () => void;
  onApplySphere: (
    dx: number,
    dy: number,
    dz: number,
    mode: SphereControlMode,
    speedMult: number,
    dtSec: number
  ) => void;
  onSetDiskRotationDeg?: (deg: number) => void;
  onRotateStep?: (deg: number) => void;
  onSetWasdTarget?: (target: WasdTarget) => void;
  onFocusIssOverview?: (subject: CraftPresetSubject) => void;
  onStartRace?: (trackId: RaceTrackId, subRouteId?: string) => void;
  onFastSwapOrbit?: (trackId: RaceTrackId, subRouteId?: string) => void;
  onResetTop?: () => void;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

function rotatePoint3D(p: Vec3, yaw: number, pitch: number, roll: number): Vec3 {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const x1 = p.x * cy + p.z * sy;
  const y1 = p.y;
  const z1 = -p.x * sy + p.z * cy;

  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const x2 = x1;
  const y2 = y1 * cp - z1 * sp;
  const z2 = y1 * sp + z1 * cp;

  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  return {
    x: x2 * cr - y2 * sr,
    y: x2 * sr + y2 * cr,
    z: z2,
  };
}

function buildRingPoints(axis: 'x' | 'y' | 'z', offset: number, steps = 36): Vec3[] {
  const r = Math.sqrt(Math.max(0.01, 1 - offset * offset));
  const pts: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const a = Math.cos(t) * r;
    const b = Math.sin(t) * r;
    if (axis === 'y') pts.push({ x: a, y: offset, z: b });
    else if (axis === 'x') pts.push({ x: offset, y: a, z: b });
    else pts.push({ x: a, y: b, z: offset });
  }
  return pts;
}

const COMPASS_TICKS = Array.from({ length: 24 }, (_, i) => i * 15);

export const Steuerungskugel: React.FC<SteuerungskugelProps> = ({
  open,
  snap,
  variant = 'floating',
  onClose,
  onApplySphere,
  onSetDiskRotationDeg,
  onRotateStep,
  onSetWasdTarget,
  onFocusIssOverview,
  onStartRace,
  onFastSwapOrbit,
  onResetTop,
}) => {
  const [minimized, setMinimized] = useState(false);
  const [controlMode, setControlMode] = useState<SphereControlMode>('move');
  const [kugelTab, setKugelTab] = useState<'races' | 'crafts'>('races');
  const [speedMult, setSpeedMult] = useState<1 | 3 | 8>(1);

  const [rotAngles, setRotAngles] = useState({ yaw: 0.35, pitch: 0.42, roll: 0 });
  const [vecXYZ, setVecXYZ] = useState<{ x: number; y: number; z: number }>({
    x: 0,
    y: 0,
    z: 0,
  });
  const [compassDragging, setCompassDragging] = useState(false);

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
    radius: 44,
  });
  const vecRef = useRef({ x: 0, y: 0, z: 0 });
  const modeRef = useRef<SphereControlMode>(controlMode);
  const speedRef = useRef<number>(speedMult);
  const applyRef = useRef(onApplySphere);
  modeRef.current = controlMode;
  speedRef.current = speedMult;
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
        applyRef.current(v.x, v.y, v.z, modeRef.current, speedRef.current, dt);
        setRotAngles((prev) => ({
          yaw: prev.yaw + v.x * 2.4 * dt,
          pitch: prev.pitch + v.y * 2.1 * dt,
          roll: 0,
        }));
      }

      if (sphereDraggingRef.current || anySliderActive) {
        rafId = requestAnimationFrame(step);
      } else if (
        Math.abs(v.x) > 0.005 ||
        Math.abs(v.y) > 0.005 ||
        Math.abs(v.z) > 0.005
      ) {
        const decay = Math.exp(-14 * dt);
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

  const handleSpherePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      const rect = e.currentTarget.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const radius = Math.max(22, rect.width * 0.44);
      sphereOriginRef.current = { cx, cy, radius };
      sphereDraggingRef.current = true;

      const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / radius));
      const ny = Math.max(-1, Math.min(1, -(e.clientY - cy) / radius));
      vecRef.current = { ...vecRef.current, x: nx, y: ny };
      setVecXYZ({ ...vecRef.current });
      kickLoopRef.current();
    },
    []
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
    const nx = rx * scale;
    const ny = ry * scale;
    vecRef.current = { ...vecRef.current, x: nx, y: ny };
    setVecXYZ({ ...vecRef.current });
  }, []);

  const handleSpherePointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!sphereDraggingRef.current) return;
    e.stopPropagation();
    sphereDraggingRef.current = false;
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
    const dx = axis === 'x' ? dir * 0.65 : 0;
    const dy = axis === 'y' ? dir * 0.65 : 0;
    const dz = axis === 'z' ? dir * 0.65 : 0;
    applyRef.current(dx, dy, dz, modeRef.current, speedRef.current, 0.06);
  }, []);

  const rings = useMemo(() => {
    return [
      { pts: buildRingPoints('y', 0), color: 'rgba(56, 189, 248, 0.55)', width: 1.2 },
      { pts: buildRingPoints('y', 0.52), color: 'rgba(148, 163, 184, 0.35)', width: 0.9 },
      { pts: buildRingPoints('y', -0.52), color: 'rgba(148, 163, 184, 0.35)', width: 0.9 },
      { pts: buildRingPoints('x', 0), color: 'rgba(52, 211, 153, 0.48)', width: 1.1 },
      { pts: buildRingPoints('z', 0), color: 'rgba(251, 191, 36, 0.45)', width: 1.0 },
    ];
  }, []);

  if (!open) return null;

  const isCompact = variant === 'embedded';
  const radiusPx = isCompact ? 34 : 40;
  const ringBoxPx = isCompact ? 128 : 146;
  const sphereBoxPx = isCompact ? 82 : 96;
  const compassR = ringBoxPx / 2 - 11;

  const project = (v: Vec3) => {
    const r = rotatePoint3D(v, rotAngles.yaw, rotAngles.pitch, rotAngles.roll);
    return {
      x: r.x * radiusPx,
      y: -r.y * radiusPx,
      z: r.z,
    };
  };

  const axisTips = {
    xPos: project({ x: 0.92, y: 0, z: 0 }),
    xNeg: project({ x: -0.92, y: 0, z: 0 }),
    yPos: project({ x: 0, y: 0.92, z: 0 }),
    yNeg: project({ x: 0, y: -0.92, z: 0 }),
    zPos: project({ x: 0, y: 0, z: 0.92 }),
    zNeg: project({ x: 0, y: 0, z: -0.92 }),
  };

  const resolvedLabel =
    controlMode === 'move'
      ? snap.wasdTarget === 'lighthouse'
        ? 'Move NPC (XY) + Height (Z)'
        : 'Move Map (XY) + Zoom (Z)'
      : 'Turn View (XY) + Zoom (Z)';

  const cardinals: Array<{ key: 'N' | 'E' | 'S' | 'W'; angleDeg: number; accent: boolean }> = [
    { key: 'N', angleDeg: 0, accent: true },
    { key: 'E', angleDeg: 90, accent: false },
    { key: 'S', angleDeg: 180, accent: false },
    { key: 'W', angleDeg: 270, accent: false },
  ];

  const coreSvg = (
    <div className="flex flex-col items-center gap-2 w-full select-none">
      {/* Compass Ring + 2-Movement (X & Y) Crystal Ball */}
      <div
        role="slider"
        aria-label="Compass ring bezel around 2-axis Steuerungskugel"
        aria-valuetext={`${Math.round(snap.camRotDeg)} degrees`}
        title="Click N/E/S/W or drag ring to rotate heading · Drag center ball in X/Y"
        onPointerDown={handleCompassPointerDown}
        onPointerMove={handleCompassPointerMove}
        onPointerUp={handleCompassPointerUp}
        onPointerCancel={handleCompassPointerUp}
        style={{ width: ringBoxPx, height: ringBoxPx }}
        className={`relative touch-none rounded-full flex items-center justify-center shrink-0 cursor-grab active:cursor-grabbing ${
          compassDragging
            ? 'bg-amber-500/15 ring-2 ring-amber-400/80 shadow-[0_0_24px_rgba(251,191,36,0.3)]'
            : 'bg-slate-950/90 ring-1 ring-amber-400/35 shadow-[0_0_18px_rgba(56,189,248,0.16)]'
        }`}
      >
        {/* Fixed top-index pointer chevron */}
        <div
          aria-hidden="true"
          className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[4px] border-r-[4px] border-t-[6px] border-l-transparent border-r-transparent border-t-amber-300 z-20 pointer-events-none"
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
            stroke="rgba(251, 191, 36, 0.28)"
            strokeWidth={1}
          />
          <circle
            cx={0}
            cy={0}
            r={sphereBoxPx / 2 + 2}
            fill="none"
            stroke="rgba(56, 189, 248, 0.25)"
            strokeWidth={0.9}
          />
          <g transform={`rotate(${snap.camRotDeg})`}>
            {COMPASS_TICKS.map((deg) => {
              const rad = ((deg - 90) * Math.PI) / 180;
              const isCard = deg % 90 === 0;
              const rOut = ringBoxPx / 2 - 3;
              const rIn = rOut - (isCard ? 6 : deg % 45 === 0 ? 4.5 : 3);
              return (
                <line
                  key={deg}
                  x1={Math.cos(rad) * rIn}
                  y1={Math.sin(rad) * rIn}
                  x2={Math.cos(rad) * rOut}
                  y2={Math.sin(rad) * rOut}
                  stroke={deg === 0 ? '#fbbf24' : isCard ? '#94a3b8' : 'rgba(148,163,184,0.45)'}
                  strokeWidth={isCard ? 1.5 : 0.85}
                />
              );
            })}
          </g>
        </svg>

        {/* Cardinal N E S W Interactive Labels positioned on ring perimeter */}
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
                onSetDiskRotationDeg?.((360 - c.angleDeg) % 360);
              }}
              style={{
                transform: `translate(${xOff.toFixed(1)}px, ${yOff.toFixed(1)}px)`,
              }}
              className={`absolute z-20 w-4 h-4 rounded-full flex items-center justify-center text-[8.5px] font-extrabold leading-none cursor-pointer transition-colors ${
                c.accent
                  ? 'bg-rose-500 text-white border border-amber-200 shadow'
                  : 'bg-slate-900/95 text-amber-200 border border-slate-600/70 hover:border-amber-300'
              }`}
            >
              {c.key}
            </button>
          );
        })}

        {/* Inner 2-Movement Ball (Strictly X & Y: Left/Right + Forward/Back) */}
        <div
          role="slider"
          aria-label="2-movement control sphere for X and Y movement"
          aria-valuetext={`X ${vecXYZ.x.toFixed(2)}, Y ${vecXYZ.y.toFixed(2)}`}
          onPointerDown={handleSpherePointerDown}
          onPointerMove={handleSpherePointerMove}
          onPointerUp={handleSpherePointerUp}
          onPointerCancel={handleSpherePointerUp}
          style={{ width: sphereBoxPx, height: sphereBoxPx }}
          className="relative z-10 touch-none cursor-grab active:cursor-grabbing rounded-full flex items-center justify-center shrink-0 bg-slate-950/95 border border-sky-400/55 shadow-[0_0_20px_rgba(56,189,248,0.28)]"
        >
          <svg
            viewBox="-48 -48 96 96"
            className="w-full h-full pointer-events-none overflow-visible"
          >
            <defs>
              <radialGradient id="kugelBody" cx="35%" cy="30%" r="72%">
                <stop offset="0%" stopColor="rgba(56, 189, 248, 0.36)" />
                <stop offset="52%" stopColor="rgba(15, 23, 42, 0.72)" />
                <stop offset="100%" stopColor="rgba(2, 6, 23, 0.96)" />
              </radialGradient>
              <radialGradient id="kugelCore" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgba(251, 191, 36, 0.85)" />
                <stop offset="100%" stopColor="rgba(56, 189, 248, 0)" />
              </radialGradient>
            </defs>

            <circle
              cx={0}
              cy={0}
              r={radiusPx}
              fill="url(#kugelBody)"
              stroke="rgba(125, 211, 252, 0.55)"
              strokeWidth={1.3}
            />

            {rings.slice(0, 3).map((ring, idx) => {
              const frontSegs: string[] = [];
              const backSegs: string[] = [];
              for (let i = 0; i < ring.pts.length - 1; i++) {
                const a = project(ring.pts[i]);
                const b = project(ring.pts[i + 1]);
                const seg = `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} L ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
                if ((a.z + b.z) * 0.5 >= 0) frontSegs.push(seg);
                else backSegs.push(seg);
              }
              return (
                <g key={idx}>
                  {backSegs.length > 0 && (
                    <path
                      d={backSegs.join(' ')}
                      fill="none"
                      stroke={ring.color}
                      strokeOpacity={0.24}
                      strokeWidth={ring.width * 0.85}
                      strokeDasharray="2 2"
                    />
                  )}
                  {frontSegs.length > 0 && (
                    <path
                      d={frontSegs.join(' ')}
                      fill="none"
                      stroke={ring.color}
                      strokeOpacity={0.9}
                      strokeWidth={ring.width}
                    />
                  )}
                </g>
              );
            })}

            {/* Clear 2-Axis Crosshair (X horizontal, Y vertical) */}
            <line
              x1={axisTips.xNeg.x}
              y1={axisTips.xNeg.y}
              x2={axisTips.xPos.x}
              y2={axisTips.xPos.y}
              stroke="#fb7185"
              strokeWidth={1.6}
              strokeOpacity={0.85}
            />
            <line
              x1={axisTips.yNeg.x}
              y1={axisTips.yNeg.y}
              x2={axisTips.yPos.x}
              y2={axisTips.yPos.y}
              stroke="#34d399"
              strokeWidth={1.6}
              strokeOpacity={0.85}
            />

            <text x={radiusPx - 9} y={3} fontSize="7" fontWeight="800" fill="#fda4af">
              X
            </text>
            <text x={-3} y={-radiusPx + 10} fontSize="7" fontWeight="800" fill="#6ee7b7">
              Y
            </text>

            <circle
              cx={vecXYZ.x * (radiusPx * 0.65)}
              cy={-vecXYZ.y * (radiusPx * 0.65)}
              r={8}
              fill="url(#kugelCore)"
            />
            <circle
              cx={vecXYZ.x * (radiusPx * 0.65)}
              cy={-vecXYZ.y * (radiusPx * 0.65)}
              r={3.8}
              fill="#fbbf24"
              stroke="#ffffff"
              strokeWidth={1.1}
            />
          </svg>
        </div>
      </div>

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
                className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-[11px] font-bold text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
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
                className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-[11px] font-bold text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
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
              onClick={() => setControlMode(m)}
              className={`py-1 rounded-md text-[10px] font-semibold cursor-pointer transition-colors ${
                controlMode === m
                  ? 'bg-sky-500 text-slate-950'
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
            onClick={() =>
              onSetWasdTarget(snap.wasdTarget === 'map' ? 'lighthouse' : 'map')
            }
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

      {/* Compass Ring + 3D Steuerungskugel + Z Thruster */}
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
            </div>
          )}
        </div>
      )}

      {/* Speed & Quick Compass Yaw / Top Reset */}
      <div className="flex items-center justify-between gap-1 text-[10px]">
        <div className="inline-flex rounded-md bg-slate-900/90 border border-slate-700/60 p-0.5 gap-0.5">
          {([1, 3, 8] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSpeedMult(s)}
              className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono-tabular font-semibold cursor-pointer ${
                speedMult === s ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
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
                onClick={() => onRotateStep(-30)}
                className="p-1 rounded bg-slate-800/85 border border-slate-600/55 text-slate-200 hover:border-sky-400 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
              <button
                type="button"
                title="Rotate right 30°"
                onClick={() => onRotateStep(30)}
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
              onClick={onResetTop}
              className="px-1.5 py-1 rounded bg-slate-800/85 border border-slate-600/55 text-amber-300 font-semibold hover:border-amber-400 cursor-pointer"
            >
              Top
            </button>
          )}
        </div>
      </div>

      {/* Live Heading + XYZ Telemetry */}
      <div className="flex items-center justify-between text-[9.5px] font-mono-tabular text-slate-400 px-0.5">
        <span className="text-sky-300 truncate">{resolvedLabel}</span>
        <span className="text-amber-300 font-semibold shrink-0">
          {Math.round(snap.camRotDeg)}° · {vecXYZ.x.toFixed(1)},{vecXYZ.y.toFixed(1)},{vecXYZ.z.toFixed(1)}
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

  if (minimized) {
    return (
      <div
        ref={setPanelRef}
        style={dragStyle}
        onPointerDown={(e) => e.stopPropagation()}
        className="fixed bottom-[76px] right-2 sm:right-3 z-20 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#0a101d]/94 border border-sky-400/45 shadow-2xl text-xs text-slate-100 pointer-events-auto"
      >
        <span
          {...dragHandleProps}
          className="inline-flex items-center gap-1.5 cursor-grab active:cursor-grabbing select-none"
        >
          <Compass className="w-3.5 h-3.5 text-amber-300" />
          <span className="font-semibold text-[11px]">
            Kugel · {Math.round(snap.camRotDeg)}°
          </span>
        </span>
        <button
          type="button"
          title="Expand Steuerungskugel"
          aria-label="Expand Steuerungskugel"
          onClick={() => setMinimized(false)}
          className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-sky-300 cursor-pointer"
        >
          <Maximize2 className="w-3 h-3" />
        </button>
        {onClose && (
          <button
            type="button"
            title="Close Steuerungskugel"
            aria-label="Close Steuerungskugel"
            onClick={onClose}
            className="p-1 rounded-lg bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
    );
  }

  return (
    <aside
      ref={setPanelRef}
      style={dragStyle}
      aria-label="Steuerungskugel Compass and XYZ Sliders"
      onPointerDown={(e) => e.stopPropagation()}
      className={`fixed bottom-[76px] right-2 sm:right-3 z-20 w-[236px] bg-[#0a101d]/94 border border-sky-400/35 rounded-2xl shadow-2xl overflow-hidden text-xs text-slate-200 pointer-events-auto ${
        isDragging ? 'ring-1 ring-sky-400/75' : ''
      }`}
    >
      <div
        {...dragHandleProps}
        className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 bg-slate-900/80 border-b border-slate-700/60 cursor-grab active:cursor-grabbing select-none"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <Move className="w-3 h-3 text-slate-400 shrink-0" />
          <Compass className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="font-semibold text-[11px] text-slate-100 truncate">
            Kugel Compass
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            title="Minimize Steuerungskugel"
            aria-label="Minimize Steuerungskugel"
            onClick={() => setMinimized(true)}
            className="p-1 rounded-md bg-slate-800/85 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer"
          >
            <Minus className="w-3 h-3" />
          </button>
          {onClose && (
            <button
              type="button"
              title="Close Steuerungskugel"
              aria-label="Close Steuerungskugel"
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
  );
};
