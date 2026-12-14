import React, { useEffect, useRef, useState } from 'react';
import { Eye, Moon, Sparkles, ZoomIn } from 'lucide-react';
import { LUNAR_LANDMARKS, renderLunarEyepieceCanvas } from '../engine/moonSurface';
import { EngineSnapshot } from '../types/earth';

interface LunarEyepiecePanelProps {
  snap: EngineSnapshot;
  compact?: boolean;
  onJumpLunarPhase: (elongDeg: number, offsetDays?: number, lookAtSky?: boolean) => void;
  onFocusMoonSky: (opts?: {
    utcIso?: string;
    lat?: number;
    lon?: number;
    placeLabel?: string;
    fovDeg?: number;
    lookAtSky?: boolean;
  }) => void;
}

export const LunarEyepiecePanel: React.FC<LunarEyepiecePanelProps> = ({
  snap,
  compact = false,
  onJumpLunarPhase,
  onFocusMoonSky,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [showPins, setShowPins] = useState(true);

  const cycleDeg = Math.round(((snap.lunarElongDeg % 360) + 360) % 360);
  const isBloodMoon = snap.lunarEclipseKind !== 'none' && snap.lunarEclipseIntensity > 0.05;

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    renderLunarEyepieceCanvas(cv, snap.simTimeMs, snap.obsLat, snap.obsLon, showPins);
  }, [snap.simTimeMs, snap.obsLat, snap.obsLon, showPins]);

  const blur = (e: React.SyntheticEvent<HTMLElement>) => {
    e.currentTarget.blur();
  };

  const canvasSize = compact ? 156 : 188;

  const tychoInfo = LUNAR_LANDMARKS.find((l) => l.id === 'tycho');
  const platoInfo = LUNAR_LANDMARKS.find((l) => l.id === 'plato');

  return (
    <div
      className={`rounded-xl border p-2.5 space-y-2.5 ${
        isBloodMoon
          ? 'bg-gradient-to-br from-rose-950/75 via-slate-900/95 to-amber-950/60 border-orange-400/65'
          : 'bg-slate-900/90 border-amber-400/35'
      }`}
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Moon className={`w-3.5 h-3.5 ${isBloodMoon ? 'text-orange-400' : 'text-amber-300'}`} />
          <span className="text-[11px] font-bold text-amber-100 uppercase tracking-wider">
            Lunar Eyepiece &amp; NPC Tilt
          </span>
          {isBloodMoon && (
            <span className="px-1.5 py-0.5 rounded bg-orange-500/25 border border-orange-400/70 text-[9.5px] font-semibold text-orange-200">
              {snap.lunarEclipseLabel}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={(e) => {
            setShowPins((p) => !p);
            blur(e);
          }}
          className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
            showPins
              ? 'bg-amber-400/20 border-amber-300/65 text-amber-200'
              : 'bg-slate-800 border-slate-600/50 text-slate-300'
          }`}
        >
          {showPins ? 'Tycho & Plato Pins On' : 'Pins Off'}
        </button>
      </div>

      {/* Main Eyepiece Canvas + Telemetry + 2019 Vienna Quick Events */}
      <div className={`flex ${compact ? 'flex-col sm:flex-row' : 'flex-col'} gap-2.5 items-center sm:items-start`}>
        <div className="shrink-0 flex flex-col items-center">
          <canvas
            ref={canvasRef}
            width={canvasSize}
            height={canvasSize}
            className="rounded-xl border border-slate-700/80 shadow-inner bg-[#030816]"
            style={{ width: canvasSize, height: canvasSize }}
          />
          <div className="mt-1 flex items-center gap-2 text-[9.5px] font-mono-tabular text-slate-300">
            <span className="text-amber-300 font-semibold">{snap.moonIllumPct}% lit</span>
            <span>·</span>
            <span className="text-sky-300">
              NPC Tilt {snap.moonParallacticDeg >= 0 ? '+' : ''}
              {snap.moonParallacticDeg.toFixed(1)}°
            </span>
          </div>
        </div>

        <div className="flex-1 w-full space-y-2 text-[10.5px]">
          <div className="grid grid-cols-2 gap-1.5 bg-slate-950/65 border border-slate-700/50 rounded-lg px-2 py-1.5 font-mono-tabular">
            <div>
              <div className="text-[9.5px] text-slate-400">Phase</div>
              <div className="text-amber-200 font-semibold truncate">{snap.moonPhaseName}</div>
            </div>
            <div>
              <div className="text-[9.5px] text-slate-400">From {snap.obsLocationLabel}</div>
              <div className="text-sky-200 font-semibold">
                Alt {snap.obsMoonAlt.toFixed(1)}° · Az {Math.round(snap.obsMoonAz)}°
              </div>
            </div>
          </div>

          {/* Super Blood Wolf Moon 2019-01-21 Vienna Presets */}
          <div className="space-y-1">
            <div className="text-[10px] font-semibold text-orange-300 flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              2019-01-21 Super Blood Wolf Moon · Vienna
            </div>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={(e) => {
                  onFocusMoonSky({
                    utcIso: '2019-01-21T03:55:00Z',
                    lat: 48.21,
                    lon: 16.37,
                    placeLabel: 'Vienna',
                    fovDeg: 32,
                    lookAtSky: true,
                  });
                  blur(e);
                }}
                className="px-1.5 py-1 rounded bg-slate-800/90 hover:bg-amber-500/20 border border-slate-600/60 hover:border-amber-400/70 text-[9.5px] font-semibold text-amber-100 cursor-pointer text-center"
              >
                03:55 Partial
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onFocusMoonSky({
                    utcIso: '2019-01-21T04:43:00Z',
                    lat: 48.21,
                    lon: 16.37,
                    placeLabel: 'Vienna',
                    fovDeg: 28,
                    lookAtSky: true,
                  });
                  blur(e);
                }}
                className="px-1.5 py-1 rounded bg-orange-600/25 hover:bg-orange-500/35 border border-orange-400/75 text-[9.5px] font-bold text-orange-100 cursor-pointer text-center"
              >
                04:43 Totality
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onFocusMoonSky({
                    utcIso: '2019-01-21T05:12:16Z',
                    lat: 48.21,
                    lon: 16.37,
                    placeLabel: 'Vienna',
                    fovDeg: 22,
                    lookAtSky: true,
                  });
                  blur(e);
                }}
                className="px-1.5 py-1 rounded bg-rose-600/25 hover:bg-rose-500/35 border border-rose-400/75 text-[9.5px] font-bold text-rose-100 cursor-pointer text-center"
              >
                05:12 Blood Peak
              </button>
            </div>
          </div>

          {/* Look Up / Telescope Zoom Sky Controls */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                onFocusMoonSky({ fovDeg: 48, lookAtSky: true });
                blur(e);
              }}
              className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-indigo-600/30 hover:bg-indigo-500/40 border border-indigo-400/65 text-indigo-100 font-semibold text-[10px] cursor-pointer"
            >
              <Eye className="w-3 h-3" />
              Sky View at Moon
            </button>
            <button
              type="button"
              onClick={(e) => {
                onFocusMoonSky({ fovDeg: 19, lookAtSky: true });
                blur(e);
              }}
              className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-amber-500/25 hover:bg-amber-500/35 border border-amber-400/75 text-amber-100 font-semibold text-[10px] cursor-pointer"
            >
              <ZoomIn className="w-3 h-3" />
              Telescope 3× Moon
            </button>
          </div>
        </div>
      </div>

      {/* Moon Phase Slider & Quick Golden Full Moon Jump */}
      <div className="space-y-1 pt-1 border-t border-slate-700/50">
        <div className="flex items-center justify-between text-[10px] font-mono-tabular text-slate-300">
          <span>Moon Phase Cycle ({cycleDeg}°)</span>
          <span className="text-amber-300">Gold sunlit face rotates with NPC lat/time</span>
        </div>
        <input
          type="range"
          aria-label="Moon phase elongation angle"
          min={0}
          max={359}
          step={1}
          value={cycleDeg}
          onChange={(e) => onJumpLunarPhase(Number(e.target.value), 0, false)}
          onPointerUp={blur}
          className="w-full accent-amber-400 h-2 cursor-pointer"
        />
        <div className="grid grid-cols-5 gap-1">
          {[
            { label: 'New', deg: 0 },
            { label: 'Crescent', deg: 48 },
            { label: '1st Q', deg: 90 },
            { label: 'Full Gold', deg: 180 },
            { label: 'Last Q', deg: 270 },
          ].map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={(e) => {
                onJumpLunarPhase(btn.deg, 0, false);
                blur(e);
              }}
              className={`py-1 px-1 rounded text-[9.5px] font-semibold border cursor-pointer ${
                Math.abs(cycleDeg - btn.deg) <= 10
                  ? 'bg-amber-500 text-slate-950 border-amber-300'
                  : 'bg-slate-800/85 text-slate-200 border-slate-600/55 hover:border-amber-400/60'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Feature Guide */}
      <div className="text-[9.5px] text-slate-400 leading-snug">
        <span className="text-amber-300 font-semibold">Tycho Brahe</span> ({tychoInfo?.latDeg.toFixed(0)}°S ray crater) &amp;{' '}
        <span className="text-sky-300 font-semibold">Plato</span> ({platoInfo?.latDeg.toFixed(0)}°N dark-floored crater) rotate clockwise/counter-clockwise according to the NPC&apos;s latitude &amp; hour angle.
      </div>
    </div>
  );
};
