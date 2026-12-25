import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Anchor,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bus,
  Cable,
  Camera,
  ChevronDown,
  ChevronUp,
  Compass,
  Flag,
  Globe,
  Landmark,
  Magnet,
  Maximize2,
  Minimize2,
  Minus,
  Mountain,
  Orbit,
  Pause,
  Plane,
  Play,
  RotateCcw,
  Smartphone,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
  Waves,
  X,
  Zap,
} from 'lucide-react';
import { buildRaceTrackSpec, RACE_TRACK_METAS } from '../data/raceTracks';
import { DISK_RAD, haversineKm, lonLatToPlaneXY, RAD_DEG } from '../engine/astronomy';
import { useMobileFlightGyro } from '../hooks/useMobileFlightGyro';
import {
  RaceCameraMode,
  RaceDifficulty,
  RaceSnapshot,
  RaceTrackId,
} from '../types/earth';

interface RaceHudOverlayProps {
  race: RaceSnapshot;
  isFullscreen: boolean;
  getMinimapCanvas: () => HTMLCanvasElement | null;
  onToggleFullscreen: () => void;
  onStartRace: (trackId?: RaceTrackId, subRouteId?: string) => void;
  onFastSwapOrbit?: (trackId: RaceTrackId, subRouteId?: string) => void;
  onOpenContinentPicker?: () => void;
  onStopRace: () => void;
  onRestartRace: () => void;
  onSetSubRoute: (subRouteId: string) => void;
  onSetCameraMode: (mode: RaceCameraMode) => void;
  onSetDifficulty: (diff: RaceDifficulty) => void;
  onSetSteerAssist: (enabled: boolean) => void;
  onSetMuted: (muted: boolean) => void;
  onSetPaused: (paused: boolean) => void;
  onResetLook: () => void;
  onVirtualControls: (steer: number, throttle: number, boost: boolean) => void;
  magnetismEnabled: boolean;
  seabedExploreActive: boolean;
  onToggleSeabedExplore: () => void;
  onToggleMagnetismExplore: () => void;
}

function formatRaceTime(sec: number): string {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const rem = s - mins * 60;
  const mm = mins > 0 ? `${String(mins).padStart(2, '0')}:` : '';
  return `${mm}${rem.toFixed(1).padStart(4, '0')}s`;
}

function formatOrdinal(n: number): string {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
}

const CAMERA_LABELS: Array<{ id: RaceCameraMode; label: string; title: string }> = [
  { id: 'high10km', label: '10 km', title: '10 km Scenic Start View across Continents' },
  { id: 'chase15m', label: 'Chase', title: 'Close Vehicle Chase View' },
  { id: 'spotter', label: 'Wide', title: 'Wide Horizon Sightseeing View' },
  { id: 'moon', label: 'Moon', title: 'Moon Orbit Camera looking down at Earth & Bus' },
  { id: 'cockpit', label: 'Cockpit', title: 'Open-Deck Roof / Cockpit View' },
  { id: 'overhead', label: 'Plane', title: 'High Plane Map View' },
];

function computeGaugeMax(refKmh: number): number {
  if (refKmh >= 20000) return 36000;
  if (refKmh >= 2000) return Math.ceil((refKmh * 1.45) / 500) * 500;
  if (refKmh >= 400) return Math.ceil((refKmh * 1.45) / 100) * 100;
  return Math.max(80, Math.ceil((refKmh * 1.6) / 20) * 20);
}

const AnalogSpeedometer: React.FC<{
  speedKmh: number;
  avgSpeedKmh: number;
  refSpeedKmh: number;
  boosting: boolean;
}> = ({ speedKmh, avgSpeedKmh, refSpeedKmh, boosting }) => {
  const maxKmh = computeGaugeMax(refSpeedKmh);
  const frac = Math.min(1, Math.max(0, speedKmh / maxKmh));
  const refFrac = Math.min(1, Math.max(0, refSpeedKmh / maxKmh));
  // Sweep from -135 deg to +135 deg (0 deg = straight up)
  const startDeg = -135;
  const sweepDeg = 270;
  const needleDeg = startDeg + frac * sweepDeg;
  const refDeg = startDeg + refFrac * sweepDeg;

  const cx = 70;
  const cy = 68;
  const rArc = 52;
  const arcLen = (2 * Math.PI * rArc * sweepDeg) / 360;
  const activeLen = arcLen * frac;

  const ticks = [0, 0.2, 0.4, 0.6, 0.8, 1];
  const minorTicks = Array.from({ length: 21 }, (_, idx) => idx / 20);

  const polar = (degFromUp: number, rad: number) => {
    const radAng = ((degFromUp - 90) * Math.PI) / 180;
    return {
      x: cx + Math.cos(radAng) * rad,
      y: cy + Math.sin(radAng) * rad,
    };
  };

  const arcStart = polar(startDeg, rArc);
  const arcEnd = polar(startDeg + sweepDeg, rArc);
  const refP1 = polar(refDeg, rArc - 5);
  const refP2 = polar(refDeg, rArc + 5);

  const formatTickLabel = (val: number) => {
    if (maxKmh >= 10000) return `${Math.round(val / 1000)}k`;
    return String(Math.round(val));
  };

  return (
    <div className="relative flex flex-col items-center select-none">
      <svg viewBox="0 0 140 124" className="w-[104px] h-[90px] sm:w-[132px] sm:h-[114px] overflow-visible">
        <defs>
          <linearGradient id="speedArcGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="65%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>
        </defs>

        {/* Dial face subtle rim */}
        <circle
          cx={cx}
          cy={cy}
          r={58}
          fill="#070d1c"
          stroke="rgba(71, 85, 105, 0.5)"
          strokeWidth="1.25"
        />

        {/* Background track arc */}
        <path
          d={`M ${arcStart.x.toFixed(2)} ${arcStart.y.toFixed(2)} A ${rArc} ${rArc} 0 1 1 ${arcEnd.x.toFixed(2)} ${arcEnd.y.toFixed(2)}`}
          fill="none"
          stroke="rgba(30, 41, 59, 0.95)"
          strokeWidth="7"
          strokeLinecap="round"
        />

        {/* Active speed arc */}
        <path
          d={`M ${arcStart.x.toFixed(2)} ${arcStart.y.toFixed(2)} A ${rArc} ${rArc} 0 1 1 ${arcEnd.x.toFixed(2)} ${arcEnd.y.toFixed(2)}`}
          fill="none"
          stroke={boosting ? '#fbbf24' : 'url(#speedArcGrad)'}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${activeLen.toFixed(2)} ${arcLen.toFixed(2)}`}
        />

        {/* Minor ticks */}
        {minorTicks.map((t, i) => {
          const deg = startDeg + t * sweepDeg;
          const p1 = polar(deg, 45);
          const p2 = polar(deg, 48.5);
          return (
            <line
              key={i}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke="rgba(148, 163, 184, 0.45)"
              strokeWidth="1"
            />
          );
        })}

        {/* Major ticks & numbers */}
        {ticks.map((t, i) => {
          const deg = startDeg + t * sweepDeg;
          const p1 = polar(deg, 42.5);
          const p2 = polar(deg, 49);
          const pt = polar(deg, 34.5);
          return (
            <g key={i}>
              <line
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke="#cbd5e1"
                strokeWidth="1.6"
              />
              <text
                x={pt.x}
                y={pt.y + 3}
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="8"
                fontWeight="600"
                className="font-mono-tabular"
              >
                {formatTickLabel(t * maxKmh)}
              </text>
            </g>
          );
        })}

        {/* 1-Day Reference speed tick marker */}
        <line
          x1={refP1.x}
          y1={refP1.y}
          x2={refP2.x}
          y2={refP2.y}
          stroke="#34d399"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Animated Needle */}
        <g
          style={{
            transform: `rotate(${needleDeg.toFixed(1)}deg)`,
            transformOrigin: `${cx}px ${cy}px`,
            transition: 'transform 140ms ease-out',
          }}
        >
          <polygon
            points={`${cx - 2.3},${cy + 8} ${cx + 2.3},${cy + 8} ${cx + 0.6},${cy - 44} ${cx - 0.6},${cy - 44}`}
            fill={boosting ? '#fbbf24' : '#f43f5e'}
          />
        </g>

        {/* Center cap */}
        <circle cx={cx} cy={cy} r="5.5" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.5" />

        {/* Digital Readout in lower dial cutout */}
        <text
          x={cx}
          y={cy + 27}
          textAnchor="middle"
          fill="#f8fafc"
          fontSize="14.5"
          fontWeight="800"
          className="font-mono-tabular"
        >
          {speedKmh.toLocaleString('en-US')}
        </text>
        <text
          x={cx}
          y={cy + 37}
          textAnchor="middle"
          fill="#38bdf8"
          fontSize="7.8"
          fontWeight="700"
          letterSpacing="0.06em"
        >
          KM/H · AVG {avgSpeedKmh.toLocaleString('en-US')}
        </text>
      </svg>
    </div>
  );
};

const RaceFlatEarthMinimap: React.FC<{
  race: RaceSnapshot;
  getMinimapCanvas: () => HTMLCanvasElement | null;
}> = ({ race, getMinimapCanvas }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { trackSpec, waypointFracs } = useMemo(() => {
    const spec = buildRaceTrackSpec(race.trackId, race.subRouteId);
    const pts = spec.waypoints;
    const cum: number[] = [0];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      const [lonA, latA] = pts[i - 1];
      const [lonB, latB] = pts[i];
      total += haversineKm(latA, lonA, latB, lonB);
      cum.push(total);
    }
    if (spec.isClosedLoop && pts.length > 1) {
      const [lonLast, latLast] = pts[pts.length - 1];
      const [lonFirst, latFirst] = pts[0];
      total += haversineKm(latLast, lonLast, latFirst, lonFirst);
    }
    const denom = Math.max(1, total);
    const fracs = cum.map((d) => d / denom);
    return { trackSpec: spec, waypointFracs: fracs };
  }, [race.trackId, race.subRouteId]);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const S = cv.width; // 220 internal px for crisp hi-DPI rendering
    const cx = S / 2;
    const cy = S / 2;
    const R = S * 0.46;

    const project = (lon: number, lat: number): [number, number] => {
      const [px, py] = lonLatToPlaneXY(lon, lat);
      return [cx + (px / DISK_RAD) * R, cy + (py / DISK_RAD) * R];
    };

    ctx.clearRect(0, 0, S, S);

    // Clip to Flat Earth disk
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();

    // Deep ocean disc background
    const bgGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, R);
    bgGrad.addColorStop(0, '#0a1830');
    bgGrad.addColorStop(0.75, '#071225');
    bgGrad.addColorStop(1, '#0d1b33');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

    // Flat Earth continents & tropic rings from prebuilt engine minimap canvas
    const minimap = getMinimapCanvas();
    if (minimap) {
      ctx.globalAlpha = 0.92;
      ctx.drawImage(minimap, cx - R, cy - R, R * 2, R * 2);
      ctx.globalAlpha = 1;
    }

    // Subtle meridian crosshairs & equator ring
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - R, cy);
    ctx.lineTo(cx + R, cy);
    ctx.moveTo(cx, cy - R);
    ctx.lineTo(cx, cy + R);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.5, 0, Math.PI * 2);
    ctx.stroke();

    // Full race road ("where the road is taking us")
    const pts = trackSpec.waypoints;
    if (pts.length >= 2) {
      const projected = pts.map(([lon, lat]) => project(lon, lat));

      const traceFullRoad = () => {
        ctx.beginPath();
        ctx.moveTo(projected[0][0], projected[0][1]);
        for (let i = 1; i < projected.length; i++) {
          ctx.lineTo(projected[i][0], projected[i][1]);
        }
        if (trackSpec.isClosedLoop) {
          ctx.closePath();
        }
      };

      // Dark outer casing so road pops over both bright ice & sandy continents
      traceFullRoad();
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();

      // Upcoming road ahead (glowing route color)
      traceFullRoad();
      ctx.strokeStyle = trackSpec.roadColor || '#38bdf8';
      ctx.globalAlpha = 0.88;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Highlighted driven portion up to exact geodesic progress
      const progClamped = Math.min(1, Math.max(0, race.progress));
      if (progClamped > 0.002) {
        ctx.beginPath();
        ctx.moveTo(projected[0][0], projected[0][1]);
        for (let i = 1; i < projected.length; i++) {
          if (waypointFracs[i] <= progClamped) {
            ctx.lineTo(projected[i][0], projected[i][1]);
          } else {
            break;
          }
        }
        const [curX, curY] = project(race.curLon, race.curLat);
        ctx.lineTo(curX, curY);
        ctx.strokeStyle = trackSpec.accentColor || '#fde047';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }

    // Route checkpoints (next checkpoint highlighted)
    let highlightedNext = false;
    for (const cp of trackSpec.checkpoints) {
      const [cpx, cpy] = project(cp.lon, cp.lat);
      const passed = cp.progress <= race.progress;
      const isNext = !passed && !highlightedNext;
      if (isNext) highlightedNext = true;

      if (isNext) {
        ctx.fillStyle = 'rgba(34, 211, 238, 0.35)';
        ctx.beginPath();
        ctx.arc(cpx, cpy, 6.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = passed ? '#34d399' : isNext ? '#22d3ee' : '#cbd5e1';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cpx, cpy, isNext ? 3.2 : 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Opponents on the Flat Earth disk
    for (const op of race.opponents) {
      const [ox, oy] = project(op.lon, op.lat);
      ctx.fillStyle = op.color;
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(ox, oy, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Player live marker + directional heading arrow along the flat earth plane
    const [pxPlane, pyPlane] = lonLatToPlaneXY(race.curLon, race.curLat);
    const ux = cx + (pxPlane / DISK_RAD) * R;
    const uy = cy + (pyPlane / DISK_RAD) * R;

    const rPlane = Math.hypot(pxPlane, pyPlane);
    let dirX = 0;
    let dirY = -1;
    if (rPlane > 1e-4) {
      const uNorthX = -pxPlane / rPlane;
      const uNorthY = -pyPlane / rPlane;
      const uEastX = -pyPlane / rPlane;
      const uEastY = pxPlane / rPlane;
      const hRad = race.headingDeg * RAD_DEG;
      dirX = Math.cos(hRad) * uNorthX + Math.sin(hRad) * uEastX;
      dirY = Math.cos(hRad) * uNorthY + Math.sin(hRad) * uEastY;
      const dLen = Math.hypot(dirX, dirY) || 1;
      dirX /= dLen;
      dirY /= dLen;
    }
    const perpX = -dirY;
    const perpY = dirX;

    // Glowing halo around player
    ctx.fillStyle = race.boosting ? 'rgba(251, 191, 36, 0.42)' : 'rgba(253, 224, 71, 0.34)';
    ctx.beginPath();
    ctx.arc(ux, uy, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Directional chevron arrow
    ctx.fillStyle = race.boosting ? '#fef08a' : '#fbbf24';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ux + dirX * 7.2, uy + dirY * 7.2);
    ctx.lineTo(ux - dirX * 4.5 + perpX * 4.8, uy - dirY * 4.5 + perpY * 4.8);
    ctx.lineTo(ux - dirX * 2.2, uy - dirY * 2.2);
    ctx.lineTo(ux - dirX * 4.5 - perpX * 4.8, uy - dirY * 4.5 - perpY * 4.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // Crisp outer Antarctic ice wall ring
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();
  }, [
    trackSpec,
    race.progress,
    race.curLat,
    race.curLon,
    race.headingDeg,
    race.boosting,
    race.opponents,
    getMinimapCanvas,
  ]);

  return (
    <div className="w-full pt-1 border-t border-slate-700/60 flex flex-col items-center gap-1">
      <div className="w-full flex items-center justify-between text-[9px] uppercase tracking-wider text-slate-400">
        <span>Flat Earth Map</span>
        <span className="font-mono-tabular text-sky-300 font-semibold">
          {Math.abs(race.curLat).toFixed(0)}°{race.curLat >= 0 ? 'N' : 'S'}
        </span>
      </div>
      <canvas
        ref={canvasRef}
        width={220}
        height={220}
        aria-label="Flat Earth Race Route Overview Mini Map"
        className="w-[108px] h-[108px] sm:w-[144px] sm:h-[144px] rounded-full shrink-0 shadow-inner"
      />
    </div>
  );
};

export const RaceHudOverlay: React.FC<RaceHudOverlayProps> = ({
  race,
  isFullscreen,
  getMinimapCanvas,
  onToggleFullscreen,
  onStartRace,
  onFastSwapOrbit,
  onOpenContinentPicker,
  onStopRace,
  onRestartRace,
  onSetSubRoute,
  onSetCameraMode,
  onSetDifficulty,
  onSetSteerAssist,
  onSetMuted,
  onSetPaused,
  onResetLook,
  onVirtualControls,
  magnetismEnabled,
  seabedExploreActive,
  onToggleSeabedExplore,
  onToggleMagnetismExplore,
}) => {
  const [factToast, setFactToast] = useState<{
    title: string;
    fact: string;
  } | null>(null);
  const [hudMinimized, setHudMinimized] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [speedPanelMinimized, setSpeedPanelMinimized] = useState(false);
  const [speedPanelClosed, setSpeedPanelClosed] = useState(false);
  const [eclipseMinimized, setEclipseMinimized] = useState(false);
  const [eclipseClosed, setEclipseClosed] = useState(false);
  const [factMinimized, setFactMinimized] = useState(false);
  const [finishMinimized, setFinishMinimized] = useState(false);
  const [bottomMinimized, setBottomMinimized] = useState(false);
  const [bottomClosed, setBottomClosed] = useState(false);
  const lastFactTitleRef = useRef<string | null>(null);

  // Track touch/virtual driving inputs + mobile gyroscope steering
  const touchStateRef = useRef({ left: false, right: false, gas: false, boost: false });
  const gyroInputRef = useRef({ steer: 0, pitch: 0 });
  const onVirtualControlsRef = useRef(onVirtualControls);
  onVirtualControlsRef.current = onVirtualControls;

  const pushControls = () => {
    const s = touchStateRef.current;
    const g = gyroInputRef.current;
    const btnSteer = (s.right ? 1 : 0) - (s.left ? 1 : 0);
    const steer = Math.max(-1, Math.min(1, btnSteer + g.steer));
    const throttle = s.gas
      ? 1
      : g.pitch > 0.22
        ? 1
        : g.pitch < -0.28
          ? -0.5
          : 0;
    onVirtualControlsRef.current(steer, throttle, s.boost);
  };

  const gyro = useMobileFlightGyro({
    active: race.active && race.phase !== 'finished',
    paused: race.paused,
    defaultEnabled: true,
    onGyroInput: ({ steer, pitch }) => {
      gyroInputRef.current = { steer, pitch };
      pushControls();
    },
  });

  useEffect(() => {
    if (!race.active) {
      setFactToast(null);
      setFactMinimized(false);
      setHudMinimized(false);
      setMobileMoreOpen(false);
      setSpeedPanelMinimized(false);
      setSpeedPanelClosed(false);
      setEclipseMinimized(false);
      setEclipseClosed(false);
      setFinishMinimized(false);
      setBottomMinimized(false);
      setBottomClosed(false);
      lastFactTitleRef.current = null;
      touchStateRef.current = { left: false, right: false, gas: false, boost: false };
      gyroInputRef.current = { steer: 0, pitch: 0 };
      onVirtualControls(0, 0, false);
      return;
    }
    if (race.phase === 'countdown') {
      setFinishMinimized(false);
    }
    if (race.lastPassedTitle && race.lastPassedTitle !== lastFactTitleRef.current) {
      lastFactTitleRef.current = race.lastPassedTitle;
      setFactToast({
        title: race.lastPassedTitle,
        fact: race.lastPassedFact || '',
      });
      const timer = window.setTimeout(() => {
        setFactToast(null);
      }, 4800);
      return () => window.clearTimeout(timer);
    }
  }, [race.active, race.phase, race.lastPassedTitle, race.lastPassedFact, onVirtualControls]);

  if (!race.active) return null;

  const trackIcon = (id: RaceTrackId) => {
    if (id === 'tropics-bus') return <Bus className="w-4 h-4 text-rose-300" />;
    if (id === 'emergency-flights') return <Plane className="w-4 h-4 text-sky-300" />;
    if (id === 'history-wonders') return <Bus className="w-4 h-4 text-amber-300" />;
    if (id === 'pyramid-circuit') return <Landmark className="w-4 h-4 text-amber-300" />;
    if (id === 'analemma-africa') return <Plane className="w-4 h-4 text-amber-300" />;
    if (id === 'eclipse-chase') return <Sun className="w-4 h-4 text-purple-300" />;
    if (id === 'antarctica-circle') return <Mountain className="w-4 h-4 text-amber-300" />;
    if (id === 'continent-circle') return <Globe className="w-4 h-4 text-emerald-300" />;
    if (id === 'subsea-trenches') return <Waves className="w-4 h-4 text-purple-300" />;
    if (id === 'telecom-cables') return <Cable className="w-4 h-4 text-cyan-300" />;
    if (id === 'yacht-current') return <Anchor className="w-4 h-4 text-teal-300" />;
    if (id === 'river-current') return <Waves className="w-4 h-4 text-cyan-300" />;
    return <Orbit className="w-4 h-4 text-sky-300" />;
  };

  const blurAfterClick = (e: React.SyntheticEvent<HTMLElement>) => {
    (e.currentTarget as HTMLElement).blur();
  };

  const coveredNm = Math.round(race.distanceCoveredKm / 1.852);
  const totalNm = Math.round(race.distanceTotalKm / 1.852);

  return (
    <div className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top Race Telemetry & Geography Header */}
      <div className="flex flex-col gap-2 max-w-6xl w-full mx-auto">
        {hudMinimized ? (
          <div
            className="pointer-events-auto self-start inline-flex items-center gap-2 bg-[#060b16]/94 border border-slate-600/50 rounded-xl px-2.5 py-1.5 shadow-2xl text-slate-100"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="w-6 h-6 rounded-lg bg-slate-800/90 border border-slate-600/60 flex items-center justify-center shrink-0">
              {trackIcon(race.trackId)}
            </div>
            <span className="text-xs font-bold truncate max-w-[130px] sm:max-w-[200px]">
              {race.trackName}
            </span>
            <span className="font-mono-tabular text-xs font-bold text-amber-300">
              {formatOrdinal(race.rank)}/{race.totalRacers}
            </span>
            <span className="font-mono-tabular text-xs font-bold text-white">
              {formatRaceTime(race.elapsedSec)}
            </span>
            <span className="hidden sm:inline font-mono-tabular text-[11px] font-semibold text-sky-300">
              {race.speedKmh.toLocaleString('en-US')} km/h
            </span>
            <button
              type="button"
              title={race.paused ? 'Resume Race' : 'Pause Race'}
              onClick={(e) => {
                onSetPaused(!race.paused);
                blurAfterClick(e);
              }}
              className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer"
            >
              {race.paused ? (
                <Play className="w-3.5 h-3.5 text-emerald-300" />
              ) : (
                <Pause className="w-3.5 h-3.5 text-slate-200" />
              )}
            </button>
            <button
              type="button"
              title="Expand Race HUD"
              aria-label="Expand Race HUD"
              onClick={(e) => {
                setHudMinimized(false);
                blurAfterClick(e);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-[11px] font-semibold text-sky-200 cursor-pointer"
            >
              <Maximize2 className="w-3 h-3" />
              <span>HUD</span>
            </button>
            <button
              type="button"
              title="Exit Race Mode"
              aria-label="Exit Race Mode"
              onClick={(e) => {
                onStopRace();
                blurAfterClick(e);
              }}
              className="p-1 rounded-lg bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
        <div
          className="pointer-events-auto bg-[#060b16]/94 border border-slate-600/45 rounded-xl px-2 py-1.5 sm:px-2.5 shadow-2xl flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 text-slate-100"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {/* Left: Track Title, Sub-route Selector & Standings */}
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-slate-800/90 border border-slate-600/60 flex items-center justify-center shrink-0">
              {trackIcon(race.trackId)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] sm:text-sm font-bold truncate max-w-[125px] sm:max-w-[230px]">
                  {race.trackName}
                </span>
                <span className="font-mono-tabular text-[11px] sm:text-xs font-bold text-amber-300 shrink-0">
                  {formatOrdinal(race.rank)}/{race.totalRacers}
                </span>
              </div>
              <div className={`${mobileMoreOpen ? 'flex' : 'hidden'} sm:flex items-center gap-1.5 mt-0.5 flex-wrap`}>
                {race.subRoutes.length > 1 ? (
                  <>
                    <select
                      aria-label="Select race route"
                      value={race.subRouteId}
                      onChange={(e) => {
                        onSetSubRoute(e.target.value);
                        e.currentTarget.blur();
                      }}
                      className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[10.5px] text-slate-200 max-w-[175px] sm:max-w-[220px] truncate cursor-pointer"
                    >
                      {race.subRoutes.map((sr) => (
                        <option key={sr.id} value={sr.id}>
                          {sr.label}
                        </option>
                      ))}
                    </select>
                    {race.trackId === 'continent-circle' && onOpenContinentPicker && (
                      <button
                        type="button"
                        onClick={(e) => {
                          onOpenContinentPicker();
                          blurAfterClick(e);
                        }}
                        className="px-1.5 py-0.5 rounded bg-emerald-950/75 hover:bg-emerald-900 border border-emerald-500/50 text-[10px] font-semibold text-emerald-200 cursor-pointer"
                      >
                        Choose Continent
                      </button>
                    )}
                  </>
                ) : (
                  <span className="text-[10.5px] text-slate-400 truncate">
                    {race.realRecordLabel}
                  </span>
                )}
                <span className="hidden xl:inline text-[10.5px] text-cyan-300/90 font-medium truncate">
                  {race.dayRefLabel}
                </span>
              </div>
            </div>
          </div>

          {/* Center: Compact Next Station + Timer + Record */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:block bg-slate-900/90 border border-slate-700/70 rounded-lg px-2 py-1">
              <div className="text-[9px] uppercase tracking-wider text-slate-400">
                Next ({race.checkpointsPassed}/{race.totalCheckpoints})
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-[11px] font-semibold text-cyan-200 max-w-[120px] sm:max-w-[165px] truncate">
                  {race.nextCheckpointName}
                </span>
                <span className="font-mono-tabular text-[11px] font-bold text-amber-300">
                  {race.distanceToNextKm.toLocaleString('en-US')} km
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div>
                <div className="hidden sm:block text-[9px] uppercase tracking-wider text-slate-400">
                  Time
                </div>
                <div className="font-mono-tabular text-xs sm:text-sm font-bold text-white leading-tight">
                  {formatRaceTime(race.elapsedSec)}
                </div>
              </div>
              <div className="hidden sm:block">
                <div className="text-[9px] uppercase tracking-wider text-slate-400">
                  {race.bestTimeSec !== null ? 'Record' : '1-Day Goal'}
                </div>
                <div className="font-mono-tabular text-xs sm:text-sm font-semibold text-emerald-300 leading-tight">
                  {race.bestTimeSec !== null
                    ? formatRaceTime(race.bestTimeSec)
                    : formatRaceTime(race.targetTimeSec)}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Always-Clear View Buttons + Controls */}
          <div className="flex items-center gap-1 flex-wrap">
            <div
              role="group"
              aria-label="Race camera views"
              className={`${mobileMoreOpen ? 'flex' : 'hidden'} sm:flex items-center overflow-x-auto max-w-[calc(100vw-32px)] sm:max-w-none gap-0.5 bg-slate-900 border border-slate-700/80 rounded-lg p-0.5`}
            >
              <span className="hidden sm:inline-flex items-center gap-1 px-1.5 text-[10px] font-semibold text-slate-400">
                <Camera className="w-3 h-3 text-amber-300" />
                View
              </span>
              {CAMERA_LABELS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  title={c.title}
                  aria-pressed={race.cameraMode === c.id}
                  onClick={(e) => {
                    onSetCameraMode(c.id);
                    blurAfterClick(e);
                  }}
                  className={`px-2 py-1 rounded-md text-[10.5px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    race.cameraMode === c.id
                      ? 'bg-amber-500 text-slate-950 font-bold shadow'
                      : 'text-slate-200 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {speedPanelClosed && (
              <button
                type="button"
                title="Reopen Speed & Distance Meter"
                onClick={(e) => {
                  setSpeedPanelClosed(false);
                  setSpeedPanelMinimized(false);
                  blurAfterClick(e);
                }}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-sky-400/50 text-[10.5px] font-semibold text-sky-200 cursor-pointer"
              >
                Meters
              </button>
            )}

            {bottomClosed && (
              <button
                type="button"
                title="Reopen Driving Controls"
                onClick={(e) => {
                  setBottomClosed(false);
                  setBottomMinimized(false);
                  blurAfterClick(e);
                }}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-emerald-400/50 text-[10.5px] font-semibold text-emerald-200 cursor-pointer"
              >
                Drive
              </button>
            )}

            {eclipseClosed && race.isEclipseChase && (
              <button
                type="button"
                title="Reopen Eclipse Phases"
                onClick={(e) => {
                  setEclipseClosed(false);
                  setEclipseMinimized(false);
                  blurAfterClick(e);
                }}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-purple-400/50 text-[10.5px] font-semibold text-purple-200 cursor-pointer"
              >
                Eclipse
              </button>
            )}

            <button
              type="button"
              title={mobileMoreOpen ? 'Hide extra race tools' : 'Views, Routes & Settings'}
              onClick={(e) => {
                setMobileMoreOpen((p) => !p);
                blurAfterClick(e);
              }}
              className="sm:hidden inline-flex items-center gap-0.5 px-1.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-[10px] font-semibold text-amber-200 cursor-pointer"
            >
              {mobileMoreOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              <span>Views</span>
            </button>

            <button
              type="button"
              title="Reset Drag Look Forward"
              onClick={(e) => {
                onResetLook();
                blurAfterClick(e);
              }}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-cyan-300" />
            </button>

            {gyro.supported && (
              <button
                type="button"
                onClick={(e) => {
                  void gyro.toggleGyro();
                  blurAfterClick(e);
                }}
                aria-pressed={gyro.enabled}
                aria-label={gyro.enabled ? 'Disable gyroscope tilt steering' : 'Enable gyroscope tilt steering'}
                title={gyro.enabled ? 'Gyro Steering ON (tilt left/right to steer)' : 'Steer race by tilting phone'}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10.5px] font-bold cursor-pointer ${
                  gyro.enabled
                    ? 'bg-emerald-400 hover:bg-emerald-300 border-emerald-200 text-slate-950'
                    : 'bg-slate-800 hover:bg-slate-700 border-cyan-400/45 text-cyan-200'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Gyro</span>
              </button>
            )}

            <button
              type="button"
              title={race.muted ? 'Unmute Race Audio' : 'Mute Race Audio'}
              onClick={(e) => {
                onSetMuted(!race.muted);
                blurAfterClick(e);
              }}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer"
            >
              {race.muted ? (
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
              )}
            </button>

            <button
              type="button"
              title={race.paused ? 'Resume Race' : 'Pause Race'}
              onClick={(e) => {
                onSetPaused(!race.paused);
                blurAfterClick(e);
              }}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer"
            >
              {race.paused ? (
                <Play className="w-3.5 h-3.5 text-emerald-300" />
              ) : (
                <Pause className="w-3.5 h-3.5 text-slate-200" />
              )}
            </button>

            <button
              type="button"
              title="Restart Race"
              onClick={(e) => {
                onRestartRace();
                blurAfterClick(e);
              }}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-sky-300" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                onToggleFullscreen();
                blurAfterClick(e);
              }}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer transition-colors ${
                isFullscreen
                  ? 'bg-amber-500/90 border-amber-300 text-slate-950'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-600/70 text-slate-100'
              }`}
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Exit FS</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5 text-sky-300" />
                  <span className="hidden sm:inline">Fullscreen</span>
                </>
              )}
            </button>

            <select
              aria-label="Steering assist mode"
              value={race.steerAssist ? 'on' : 'off'}
              onChange={(e) => {
                onSetSteerAssist(e.target.value === 'on');
                e.currentTarget.blur();
              }}
              className={`${mobileMoreOpen ? 'inline-flex' : 'hidden'} sm:inline-flex bg-slate-900 border rounded-lg px-1.5 py-1 text-[10.5px] font-semibold cursor-pointer ${
                race.steerAssist
                  ? 'border-emerald-400/60 text-emerald-200'
                  : 'border-slate-600/80 text-slate-300'
              }`}
            >
              <option value="on">Assist: ON</option>
              <option value="off">Assist: OFF</option>
            </select>

            <select
              aria-label="Race speed difficulty"
              value={race.difficulty}
              onChange={(e) => {
                onSetDifficulty(e.target.value as RaceDifficulty);
                e.currentTarget.blur();
              }}
              className={`${mobileMoreOpen ? 'inline-flex' : 'hidden'} sm:inline-flex bg-slate-900 border border-slate-600/80 rounded-lg px-1.5 py-1 text-[10.5px] font-semibold text-slate-200 cursor-pointer`}
            >
              <option value="chill">Chill</option>
              <option value="standard">Standard 60s</option>
              <option value="turbo">Turbo Pro</option>
            </select>

            <button
              type="button"
              title="Minimize Race HUD to see the Earth"
              aria-label="Minimize Race HUD"
              onClick={(e) => {
                setHudMinimized(true);
                blurAfterClick(e);
              }}
              className="p-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer transition-colors"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              title="Exit Race Mode"
              aria-label="Exit Race Mode"
              onClick={(e) => {
                gyro.disable();
                onStopRace();
                blurAfterClick(e);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-[10.5px] font-semibold text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        )}

        {/* Playful Geography Awareness, Fast Orbit Switcher & Eclipse/Analemma Readout */}
        {!hudMinimized && (
        <div className={`${mobileMoreOpen ? 'flex' : 'hidden'} sm:flex flex-wrap items-center justify-between gap-2 px-1`}>
          <div
            className="pointer-events-auto bg-[#060b16]/88 border border-slate-700/70 rounded-lg px-2.5 py-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] shadow-lg"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <span className="font-semibold text-amber-300">
              {race.currentRegionLabel}
            </span>
            {race.analemmaDateLabel && (
              <span className="font-mono-tabular text-amber-200 font-semibold">
                Sun Year: {race.analemmaDateLabel} · {race.analemmaUtcLabel}
              </span>
            )}
            {race.flyBelowRoad && (
              <span className="font-mono-tabular text-sky-300 font-semibold">
                Below Sky-Road · Earth Clear Below
              </span>
            )}
            {(race.isUnderside || race.isSeabedSection) && (
              <span className="font-mono-tabular text-cyan-300 font-semibold">
                {race.isSeabedSection
                  ? `Seabed ${race.curAltM.toLocaleString('en-US')} m · Road ${(
                      race.seabedRoadAltM ??
                      race.curAltM +
                        (race.trackId === 'history-wonders' || race.trackId === 'pyramid-circuit'
                          ? 10
                          : 1000)
                    ).toLocaleString('en-US')} m (${
                      race.trackId === 'history-wonders' || race.trackId === 'pyramid-circuit'
                        ? '+10 m'
                        : '+1 km'
                    })`
                  : `Seabed ${race.curAltM.toLocaleString('en-US')} m`}
              </span>
            )}
            {race.visibleContinents.map((c) => (
              <span
                key={c.name}
                className="text-slate-200 font-medium font-mono-tabular"
              >
                <span className="text-cyan-300">{c.relativeDir}:</span> {c.name}{' '}
                <span className="text-slate-400">
                  ({c.distanceKm.toLocaleString('en-US')} km)
                </span>
              </span>
            ))}
          </div>

          {onFastSwapOrbit && race.phase !== 'finished' && (
            <div
              className="pointer-events-auto bg-[#060b16]/90 border border-slate-700/70 rounded-lg p-1 flex flex-wrap items-center gap-1 text-[10px] shadow-lg"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <span className="px-1 text-slate-400 font-semibold uppercase tracking-wider">
                Orbit Swap:
              </span>
              {(
                [
                  ['emergency-flights', 'emergency-16-world-tour', '16 Landings'],
                  ['pyramid-circuit', 'pyramid-global-tour', 'Pyramids'],
                  ['history-wonders', '10-wonders-grand', '10 Wonders'],
                  ['tropics-bus', 'equator-tour', 'Eq 0°'],
                  ['tropics-bus', 'cancer-tour', '23.4°N'],
                  ['tropics-bus', 'capricorn-tour', '23.4°S'],
                  ['tropics-bus', 'triple-belt-grand', '3-Belt'],
                  ['analemma-africa', 'africa-analemma-plane', 'Analemma'],
                  ['eclipse-chase', 'eclipse-2027-luxor', 'Eclipse'],
                  ['river-current', 'river-nile', 'Rivers'],
                ] as Array<[RaceTrackId, string, string]>
              ).map(([tId, sId, label]) => {
                const isCur = race.trackId === tId && race.subRouteId === sId;
                return (
                  <button
                    key={sId}
                    type="button"
                    onClick={(e) => {
                      onFastSwapOrbit(tId, sId);
                      blurAfterClick(e);
                    }}
                    className={`px-1.5 py-0.5 rounded font-semibold cursor-pointer transition-colors ${
                      isCur
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800/90 text-slate-200 hover:bg-slate-700 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        )}

        {/* Solar Eclipse Live Phases Telemetry Panel */}
        {!hudMinimized && race.isEclipseChase && !eclipseClosed && (
          <div
            className={`pointer-events-auto self-end bg-[#070a18]/94 border border-purple-400/55 rounded-xl shadow-2xl text-slate-100 ${
              eclipseMinimized ? 'px-2.5 py-1.5 w-auto' : 'px-3 py-2 max-w-xs sm:max-w-sm w-full'
            }`}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span className="text-[11px] font-bold text-purple-200 truncate">
                  {eclipseMinimized
                    ? `${race.eclipsePhaseCode ?? 'ECLIPSE'} · T${(race.eclipseOffsetMin ?? 0) >= 0 ? '+' : ''}${race.eclipseOffsetMin ?? 0}m`
                    : race.eclipseTitle || 'Solar Eclipse Chase'}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  title={eclipseMinimized ? 'Expand Eclipse Phases' : 'Minimize Eclipse Phases'}
                  aria-label={eclipseMinimized ? 'Expand Eclipse Phases' : 'Minimize Eclipse Phases'}
                  onClick={(e) => {
                    setEclipseMinimized((p) => !p);
                    blurAfterClick(e);
                  }}
                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer shrink-0"
                >
                  {eclipseMinimized ? <Maximize2 className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                </button>
                <button
                  type="button"
                  title="Close Eclipse Phases"
                  aria-label="Close Eclipse Phases"
                  onClick={(e) => {
                    setEclipseClosed(true);
                    blurAfterClick(e);
                  }}
                  className="p-1 rounded bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer shrink-0"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>

            {!eclipseMinimized && (
              <div className="mt-1.5 space-y-1.5">
                <div className="grid grid-cols-6 gap-1 text-center text-[9.5px] font-bold font-mono-tabular">
                  {(['C1', 'BEADS', 'C2', 'MAX', 'C3', 'C4'] as const).map((code) => {
                    const activePhase = race.eclipsePhaseCode === code;
                    return (
                      <div
                        key={code}
                        className={`py-0.5 rounded border ${
                          activePhase
                            ? code === 'MAX'
                              ? 'bg-amber-400 text-slate-950 border-amber-200'
                              : 'bg-purple-500 text-white border-purple-300'
                            : 'bg-slate-900/80 text-slate-400 border-slate-700/60'
                        }`}
                      >
                        {code === 'BEADS' ? 'Beads' : code}
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between text-[10.5px] font-semibold">
                  <span className="text-amber-300">{race.eclipsePhaseTitle}</span>
                  <span className="font-mono-tabular text-cyan-300 shrink-0">
                    T{(race.eclipseOffsetMin ?? 0) >= 0 ? '+' : ''}
                    {race.eclipseOffsetMin ?? 0} min
                  </span>
                </div>
                <p className="text-[10.5px] text-slate-200 leading-snug">
                  {race.eclipsePhaseDesc}
                </p>
                <div className="flex items-center justify-between text-[9.5px] font-mono-tabular text-slate-400 pt-1 border-t border-slate-700/60">
                  <span>{race.eclipseUtcLabel}</span>
                  <span>
                    Sep {race.eclipseSunMoonSepDeg ?? 0}° · Moon {race.eclipseMoonIllumPct ?? 0}%
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Station Geography Fact Toast with _ Minimize & X Dismiss */}
        {!hudMinimized && factToast && race.phase === 'racing' && (
          <div
            className={`pointer-events-auto relative mx-auto bg-[#071020]/94 border border-cyan-400/55 rounded-xl px-3 py-1.5 shadow-2xl ${
              factMinimized ? 'w-auto' : 'max-w-lg w-full'
            }`}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-cyan-300 truncate">
                Station · {factToast.title}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  aria-label={factMinimized ? 'Expand station popup' : 'Minimize station popup'}
                  title={factMinimized ? 'Expand station popup' : 'Minimize station popup'}
                  onClick={(e) => {
                    setFactMinimized((p) => !p);
                    blurAfterClick(e);
                  }}
                  className="p-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer"
                >
                  {factMinimized ? <Maximize2 className="w-3 h-3 text-cyan-300" /> : <Minus className="w-3 h-3" />}
                </button>
                <button
                  type="button"
                  aria-label="Dismiss station popup"
                  title="Close popup"
                  onClick={(e) => {
                    setFactToast(null);
                    blurAfterClick(e);
                  }}
                  className="p-0.5 rounded bg-rose-600/85 hover:bg-rose-500 border border-rose-400/70 text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>
            {!factMinimized && (
              <div className="text-[11px] sm:text-xs text-slate-100 mt-0.5 text-left">{factToast.fact}</div>
            )}
          </div>
        )}
      </div>

      {/* Left-Half Race Cockpit Panel: Speedometer + Distance + Flat Earth Route Mini Map unified in ONE compact div */}
      {!speedPanelClosed && (
      <div
        className={`pointer-events-auto fixed left-2 sm:left-4 bottom-[152px] sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 z-30 bg-[#060b16]/94 border border-slate-600/55 rounded-2xl shadow-2xl text-slate-100 flex flex-col gap-1.5 max-h-[calc(100dvh-230px)] sm:max-h-[calc(100dvh-130px)] overflow-y-auto no-scrollbar ${
          speedPanelMinimized ? 'w-auto p-1.5' : 'w-[148px] sm:w-[190px] p-1.5 sm:p-2'
        }`}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-1.5 border-b border-slate-700/70 pb-1">
          <div className="flex items-center gap-1 min-w-0">
            {trackIcon(race.trackId)}
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-200 truncate">
              {speedPanelMinimized
                ? `${race.speedKmh.toLocaleString('en-US')} km/h`
                : race.paused
                  ? 'Explore'
                  : 'Speed · Dist'}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              title={speedPanelMinimized ? 'Expand speedometer & distance' : 'Minimize speedometer'}
              aria-label={speedPanelMinimized ? 'Expand speedometer' : 'Minimize speedometer'}
              onClick={(e) => {
                setSpeedPanelMinimized((p) => !p);
                blurAfterClick(e);
              }}
              className="p-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer"
            >
              {speedPanelMinimized ? (
                <Maximize2 className="w-3 h-3 text-sky-300" />
              ) : (
                <Minus className="w-3 h-3" />
              )}
            </button>
            <button
              type="button"
              title="Close Speed & Distance popup"
              aria-label="Close Speed & Distance popup"
              onClick={(e) => {
                setSpeedPanelClosed(true);
                blurAfterClick(e);
              }}
              className="p-1 rounded bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>

        {!speedPanelMinimized && (
          <>
            {/* Unified Single Div: Analog Speedometer Dial + Distance Meter + Flat Earth Route Mini Map */}
            <div className="bg-slate-900/90 border border-slate-700/70 rounded-xl px-2 py-1.5 flex flex-col items-center gap-1">
              <AnalogSpeedometer
                speedKmh={race.speedKmh}
                avgSpeedKmh={race.avgSpeedKmh}
                refSpeedKmh={race.refSpeedKmh}
                boosting={race.boosting}
              />

              <div className="w-full pt-1 border-t border-slate-700/60 space-y-1">
                <div className="flex items-center justify-between text-[9.5px] text-slate-400 uppercase tracking-wider">
                  <span>Distance</span>
                  <span className="font-mono-tabular text-teal-300 font-bold">
                    {Math.round(race.progress * 100)}%
                  </span>
                </div>
                <div className="font-mono-tabular text-[11px] font-bold text-slate-100 leading-tight">
                  {race.distanceCoveredKm.toLocaleString('en-US')} /{' '}
                  {race.distanceTotalKm.toLocaleString('en-US')} km
                </div>
                {race.trackId === 'yacht-current' && (
                  <div className="font-mono-tabular text-[9.5px] text-slate-400">
                    {coveredNm.toLocaleString('en-US')} / {totalNm.toLocaleString('en-US')} nm
                  </div>
                )}
                {race.isRiverCurrent && (
                  <div className="flex items-center justify-between text-[9.5px] font-mono-tabular">
                    <span className="text-cyan-300">Current Flow</span>
                    <span
                      className={`font-bold ${
                        (race.riverCurrentBoostPct ?? 0) > 0 ? 'text-emerald-300' : 'text-slate-400'
                      }`}
                    >
                      {(race.riverCurrentBoostPct ?? 0) > 0
                        ? `+${race.riverCurrentBoostPct}% Boost`
                        : 'Edge Drag'}
                    </span>
                  </div>
                )}
                <div className="h-1.5 bg-slate-800 rounded-md overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-amber-400"
                    style={{ width: `${Math.min(100, Math.round(race.progress * 100))}%` }}
                  />
                </div>
                <div className="flex items-baseline justify-between gap-1 text-[9.5px]">
                  <span className="text-slate-400 truncate max-w-[92px]">
                    {race.nextCheckpointName}
                  </span>
                  <span className="font-mono-tabular text-amber-300 font-semibold shrink-0">
                    {race.distanceToNextKm.toLocaleString('en-US')} km
                  </span>
                </div>
              </div>

              <RaceFlatEarthMinimap race={race} getMinimapCanvas={getMinimapCanvas} />
            </div>

            {/* Pause / Explore <-> Resume Race */}
            {race.phase !== 'finished' && (
              <div className="flex flex-col gap-1">
                {race.paused ? (
                  <>
                    <div className="rounded-lg bg-emerald-500/12 border border-emerald-400/45 px-2 py-1 text-[9.5px] text-emerald-200 leading-snug">
                      Lighthouse NPC here · Drag look · Scroll zoom · WASD move
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        aria-pressed={seabedExploreActive}
                        title="Toggle Seabed / Bathymetry exploration beneath this area"
                        onClick={(e) => {
                          onToggleSeabedExplore();
                          blurAfterClick(e);
                        }}
                        className={`inline-flex items-center justify-center gap-1 px-1.5 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer transition-colors ${
                          seabedExploreActive
                            ? 'bg-purple-500 text-white border-purple-300 shadow'
                            : 'bg-slate-800/90 hover:bg-slate-700 border-slate-600/80 text-purple-200'
                        }`}
                      >
                        <Waves className="w-3 h-3 shrink-0" />
                        <span>Seabed</span>
                      </button>
                      <button
                        type="button"
                        aria-pressed={magnetismEnabled}
                        title="Toggle Magnetism rings & forming field lines"
                        onClick={(e) => {
                          onToggleMagnetismExplore();
                          blurAfterClick(e);
                        }}
                        className={`inline-flex items-center justify-center gap-1 px-1.5 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer transition-colors ${
                          magnetismEnabled
                            ? 'bg-sky-500 text-slate-950 border-sky-300 shadow'
                            : 'bg-slate-800/90 hover:bg-slate-700 border-slate-600/80 text-sky-200'
                        }`}
                      >
                        <Magnet className="w-3 h-3 shrink-0" />
                        <span>Magnetism</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        onSetPaused(false);
                        blurAfterClick(e);
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer shadow-lg transition-colors"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Resume Race</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        onRestartRace();
                        blurAfterClick(e);
                      }}
                      className="w-full inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/80 text-slate-200 font-semibold text-[10.5px] cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3 text-sky-300" />
                      <span>Restart</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      onSetPaused(true);
                      blurAfterClick(e);
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-500/90 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer shadow-lg transition-colors"
                  >
                    <Pause className="w-3.5 h-3.5 fill-current" />
                    <span>Pause · Explore</span>
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
      )}

      {/* Center Countdown / Finish Overlay (no blocking Pause modal so Explore mode is 100% unobstructed) */}
      <div className="flex-1 flex items-center justify-center my-2">
        {race.phase === 'countdown' && !race.paused && (
          <div className="bg-[#060b16]/90 border border-amber-400/60 rounded-2xl px-8 py-5 text-center shadow-2xl">
            <div className="text-xs uppercase tracking-widest text-amber-300 font-semibold">
              {race.trackName}
            </div>
            <div className="font-mono-tabular text-5xl sm:text-6xl font-extrabold text-white mt-1">
              {race.countdownNum > 0 ? race.countdownNum : 'GO!'}
            </div>
            <div className="text-xs text-slate-300 mt-2">
              A/D or Arrows to Steer · W Throttle · Space Boost · Drag to Look at Continents
            </div>
          </div>
        )}

        {race.phase === 'finished' && (
          <div
            className={`pointer-events-auto bg-[#060b16]/95 border border-amber-400/60 rounded-2xl shadow-2xl text-slate-100 ${
              finishMinimized ? 'px-3 py-2 max-w-md w-auto' : 'p-4 sm:p-5 max-w-lg w-full'
            }`}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-700/70 pb-2">
              <div className="flex items-center gap-2 min-w-0">
                <Trophy
                  className={`w-6 h-6 shrink-0 ${
                    race.finishRank === 1 ? 'text-amber-300' : 'text-cyan-300'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-sm sm:text-base font-bold truncate">
                    Finished {formatOrdinal(race.finishRank ?? race.rank)} Place ·{' '}
                    <span className="font-mono-tabular text-amber-300">
                      {formatRaceTime(race.elapsedSec)}
                    </span>
                  </div>
                  {!finishMinimized && (
                    <div className="text-xs text-slate-300 truncate">
                      {race.trackName} · {race.distanceTotalKm.toLocaleString('en-US')} km · Avg{' '}
                      <span className="font-mono-tabular text-sky-300 font-semibold">
                        {race.avgSpeedKmh.toLocaleString('en-US')} km/h
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  title={finishMinimized ? 'Expand finish summary' : 'Minimize finish summary'}
                  aria-label={finishMinimized ? 'Expand finish summary' : 'Minimize finish summary'}
                  onClick={(e) => {
                    setFinishMinimized((p) => !p);
                    blurAfterClick(e);
                  }}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-slate-200 cursor-pointer"
                >
                  {finishMinimized ? (
                    <Maximize2 className="w-3.5 h-3.5 text-sky-300" />
                  ) : (
                    <Minus className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  title="Close & Back to Map"
                  aria-label="Close finish popup"
                  onClick={onStopRace}
                  className="p-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {!finishMinimized && (
              <>
                <div className="mt-2.5 flex items-center justify-between text-xs">
                  {race.isNewRecord ? (
                    <span className="font-bold text-emerald-300">New Personal Record!</span>
                  ) : race.bestTimeSec !== null ? (
                    <span className="font-mono-tabular text-slate-400">
                      Best: {formatRaceTime(race.bestTimeSec)}
                    </span>
                  ) : (
                    <span className="text-slate-400">1-Min Sightseeing Complete</span>
                  )}
                  <span className="font-mono-tabular text-[11px] text-amber-200/90">
                    {race.dayRefLabel}
                  </span>
                </div>

                <div className="mt-2 text-xs text-cyan-100 bg-slate-900/90 border border-slate-700/70 rounded-lg px-3 py-2">
                  <div>{race.lastPassedFact || race.nextCheckpointFact || race.realRecordLabel}</div>
                </div>

                {/* Try Another Geographical Track */}
                <div className="mt-3">
                  <div className="text-[10.5px] uppercase tracking-wider text-slate-400 mb-1.5">
                    Switch World Corridor
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {RACE_TRACK_METAS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          if (m.id === 'continent-circle' && onOpenContinentPicker) {
                            onOpenContinentPicker();
                          } else {
                            onStartRace(m.id, m.defaultSubRouteId);
                          }
                        }}
                        className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer text-center ${
                          race.trackId === m.id
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-slate-800/90 border-slate-700 text-slate-200 hover:border-sky-400'
                        }`}
                      >
                        {m.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 mt-4">
                  <button
                    type="button"
                    onClick={onToggleFullscreen}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold cursor-pointer"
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
                  <button
                    type="button"
                    onClick={onStopRace}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-slate-200 cursor-pointer"
                  >
                    Back to Map
                  </button>
                  <button
                    type="button"
                    onClick={onRestartRace}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    Race Again
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Live Race Gyro Status & Recenter Pill */}
      {(gyro.enabled || gyro.statusNote) && !hudMinimized && race.phase !== 'finished' && (
        <div
          className="pointer-events-auto fixed top-[64px] sm:top-[58px] right-2 sm:right-3 z-30 flex flex-col items-end gap-1"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {gyro.enabled && (
            <div className="flex items-center gap-1.5 bg-[#071124]/92 border border-emerald-400/55 rounded-xl px-2 py-1 shadow-lg">
              <div
                className="relative w-5 h-5 rounded-full border border-emerald-400/60 bg-slate-950/90 flex items-center justify-center overflow-hidden shrink-0"
                title="Live tilt steering indicator"
              >
                <div className="w-3.5 h-px bg-slate-600/70" />
                <div
                  className="w-1.5 h-1.5 rounded-full bg-emerald-300 shadow-[0_0_5px_#34d399]"
                  style={{
                    transform: `translate(${(gyro.steer * 6.5).toFixed(1)}px, ${(-gyro.pitch * 6.5).toFixed(1)}px)`,
                  }}
                />
              </div>
              <div className="text-[9.5px] leading-tight">
                <div className="font-bold text-emerald-300 flex items-center gap-1">
                  <span>GYRO</span>
                  <span className="font-mono-tabular text-slate-300">{Math.round(gyro.bankDeg)}°</span>
                </div>
              </div>
              <button
                type="button"
                onClick={gyro.recenter}
                title="Set current phone tilt as neutral"
                aria-label="Recenter race gyroscope level"
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-cyan-400/50 text-[9px] font-bold text-cyan-200 cursor-pointer"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>Zero</span>
              </button>
              <button
                type="button"
                onClick={gyro.disable}
                title="Close gyroscope indicator"
                aria-label="Close race gyroscope indicator"
                className="p-0.5 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            </div>
          )}
          {gyro.statusNote && (
            <div className="bg-amber-950/95 border border-amber-400/60 text-amber-100 rounded-lg px-2 py-0.5 text-[9.5px] font-medium shadow-lg max-w-[220px]">
              {gyro.statusNote}
            </div>
          )}
        </div>
      )}

      {/* Bottom Race Progress Track + Touch / Mouse Driving Controls */}
      {!hudMinimized && !bottomClosed && (
      <div
        className={`max-w-5xl w-full mx-auto flex flex-col gap-1.5 sm:gap-2 ${
          isFullscreen ? 'mb-1' : 'mb-14 sm:mb-20'
        }`}
      >
        {bottomMinimized ? (
          <div
            className="pointer-events-auto self-end inline-flex items-center gap-1.5 bg-[#060b16]/88 border border-slate-700/70 rounded-lg px-2 py-1 text-[11px] text-slate-200 shadow-lg"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <span className="font-mono-tabular text-amber-300 font-semibold">
              {Math.round(race.progress * 100)}%
            </span>
            <button
              type="button"
              title="Expand driving controls"
              aria-label="Expand driving controls"
              onClick={(e) => {
                setBottomMinimized(false);
                blurAfterClick(e);
              }}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-sky-200 cursor-pointer"
            >
              <Maximize2 className="w-3 h-3" />
              <span>Controls</span>
            </button>
            <button
              type="button"
              title="Close driving controls"
              aria-label="Close driving controls"
              onClick={(e) => {
                setBottomClosed(true);
                blurAfterClick(e);
              }}
              className="p-0.5 rounded bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ) : (
        <>
        {/* Mini Live Linear Track Progress Bar showing You & 3 NPC Racers */}
        <div
          className="pointer-events-auto bg-[#060b16]/88 border border-slate-700/70 rounded-lg px-2.5 sm:px-3 py-1.5 flex items-center gap-2"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="relative flex-1 h-2 bg-slate-800 rounded-md overflow-visible">
            <div
              className="absolute left-0 top-0 bottom-0 bg-gradient-to-r from-cyan-400 to-amber-400 rounded-md"
              style={{ width: `${Math.round(race.progress * 100)}%` }}
            />
            {race.opponents.map((op) => (
              <div
                key={op.id}
                title={op.name}
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full border border-slate-950"
                style={{
                  left: `${Math.min(100, Math.max(0, op.progress * 100))}%`,
                  backgroundColor: op.color,
                }}
              />
            ))}
            <div
              title="You"
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-amber-300 border-2 border-slate-950 shadow"
              style={{ left: `${Math.min(100, Math.max(0, race.progress * 100))}%` }}
            />
          </div>
          <button
            type="button"
            title="Collapse bottom controls"
            aria-label="Collapse bottom controls"
            onClick={(e) => {
              setBottomMinimized(true);
              blurAfterClick(e);
            }}
            className="p-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-slate-300 cursor-pointer shrink-0"
          >
            <Minus className="w-3 h-3" />
          </button>
          <button
            type="button"
            title="Close bottom controls"
            aria-label="Close bottom controls"
            onClick={(e) => {
              setBottomClosed(true);
              blurAfterClick(e);
            }}
            className="p-1 rounded bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer shrink-0"
          >
            <X className="w-3 h-3" />
          </button>
        </div>

        {/* Driving Touch/Click Buttons + Nitro Meter */}
        {race.phase !== 'finished' && (
          <div
            className="flex items-end justify-between gap-2"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {/* Left/Right Steer */}
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                aria-label="Steer Left"
                onPointerDown={() => {
                  touchStateRef.current.left = true;
                  pushControls();
                }}
                onPointerUp={() => {
                  touchStateRef.current.left = false;
                  pushControls();
                }}
                onPointerLeave={() => {
                  touchStateRef.current.left = false;
                  pushControls();
                }}
                onPointerCancel={() => {
                  touchStateRef.current.left = false;
                  pushControls();
                }}
                className="w-12 h-11 rounded-xl bg-[#060b16]/90 active:bg-amber-500/80 active:text-slate-950 border border-slate-500/60 flex items-center justify-center text-slate-100 cursor-pointer shadow-lg select-none"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Steer Right"
                onPointerDown={() => {
                  touchStateRef.current.right = true;
                  pushControls();
                }}
                onPointerUp={() => {
                  touchStateRef.current.right = false;
                  pushControls();
                }}
                onPointerLeave={() => {
                  touchStateRef.current.right = false;
                  pushControls();
                }}
                onPointerCancel={() => {
                  touchStateRef.current.right = false;
                  pushControls();
                }}
                className="w-12 h-11 rounded-xl bg-[#060b16]/90 active:bg-amber-500/80 active:text-slate-950 border border-slate-500/60 flex items-center justify-center text-slate-100 cursor-pointer shadow-lg select-none"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>

            {/* Keyboard Hint */}
            <div className="hidden md:flex items-center gap-3 bg-[#060b16]/84 border border-slate-700/65 rounded-lg px-3 py-1 text-[10.5px] text-slate-300">
              <span>WASD / Arrows: Drive</span>
              <span>Space: Boost</span>
              <span>Drag: Look at Continents</span>
              <span>C: Camera</span>
            </div>

            {/* Gas & Nitro Boost */}
            <div className="pointer-events-auto flex items-center gap-2">
              <div className="bg-[#060b16]/90 border border-slate-600/60 rounded-lg px-2 py-1 min-w-[78px]">
                <div className="flex items-center justify-between text-[9.5px] font-mono-tabular text-slate-300">
                  <span>BOOST</span>
                  <span>{race.boostPct}%</span>
                </div>
                <div className="h-1.5 bg-slate-800 rounded-md overflow-hidden mt-0.5">
                  <div
                    className={`h-full transition-all ${
                      race.boosting ? 'bg-amber-300' : 'bg-cyan-400'
                    }`}
                    style={{ width: `${race.boostPct}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                aria-label="Throttle"
                onPointerDown={() => {
                  touchStateRef.current.gas = true;
                  pushControls();
                }}
                onPointerUp={() => {
                  touchStateRef.current.gas = false;
                  pushControls();
                }}
                onPointerLeave={() => {
                  touchStateRef.current.gas = false;
                  pushControls();
                }}
                onPointerCancel={() => {
                  touchStateRef.current.gas = false;
                  pushControls();
                }}
                className="w-12 h-11 rounded-xl bg-[#060b16]/90 active:bg-emerald-500 active:text-slate-950 border border-slate-500/60 flex items-center justify-center text-emerald-300 cursor-pointer shadow-lg select-none"
              >
                <ArrowUp className="w-5 h-5" />
              </button>

              <button
                type="button"
                aria-label="Nitro Boost"
                onPointerDown={() => {
                  touchStateRef.current.boost = true;
                  pushControls();
                }}
                onPointerUp={() => {
                  touchStateRef.current.boost = false;
                  pushControls();
                }}
                onPointerLeave={() => {
                  touchStateRef.current.boost = false;
                  pushControls();
                }}
                onPointerCancel={() => {
                  touchStateRef.current.boost = false;
                  pushControls();
                }}
                className={`px-3 h-11 rounded-xl border flex items-center gap-1 font-bold text-xs cursor-pointer shadow-lg select-none ${
                  race.boosting
                    ? 'bg-amber-400 border-amber-200 text-slate-950'
                    : 'bg-[#060b16]/90 border-amber-400/60 text-amber-300 active:bg-amber-400 active:text-slate-950'
                }`}
              >
                <Zap className="w-4 h-4" />
                <span>Boost</span>
              </button>
            </div>
          </div>
        )}
        </>
        )}
      </div>
      )}
    </div>
  );
};
