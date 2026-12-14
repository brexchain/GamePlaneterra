import React, { useEffect, useRef, useState } from 'react';
import { Eye, Flame, Magnet, Moon, Sparkles, Sun, ZoomIn } from 'lucide-react';
import { LUNAR_LANDMARKS, renderSkyEyepieceCanvas } from '../engine/moonSurface';
import { EclipseCauseMode, EngineSnapshot } from '../types/earth';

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
    target?: 'moon' | 'sun';
  }) => void;
  onSetEclipseCauseMode?: (mode: EclipseCauseMode) => void;
  onTogglePolarBeam?: () => void;
}

export const LunarEyepiecePanel: React.FC<LunarEyepiecePanelProps> = ({
  snap,
  compact = false,
  onJumpLunarPhase,
  onFocusMoonSky,
  onSetEclipseCauseMode,
  onTogglePolarBeam,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [showPins, setShowPins] = useState(true);
  const [target, setTarget] = useState<'moon' | 'sun'>('moon');
  const [irFilter, setIrFilter] = useState(false);

  // Sync eyepiece target automatically when user picks a solar eclipse preset
  useEffect(() => {
    if (snap.activeEclipseId?.startsWith('solar-') || snap.solarEclipsePct > 1) {
      setTarget('sun');
      if (snap.activeEclipseId === 'solar-2021-06-10') {
        setIrFilter(true);
      }
    } else if (snap.activeEclipseId?.startsWith('lunar-')) {
      setTarget('moon');
      setIrFilter(false);
    }
  }, [snap.activeEclipseId, snap.solarEclipsePct]);

  const cycleDeg = Math.round(((snap.lunarElongDeg % 360) + 360) % 360);
  const isBloodMoon = snap.lunarEclipseKind !== 'none' && snap.lunarEclipseIntensity > 0.05;
  const isSolarObs = target === 'sun';

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    renderSkyEyepieceCanvas(cv, {
      simTimeMs: snap.simTimeMs,
      obsLat: snap.obsLat,
      obsLon: snap.obsLon,
      target,
      irFilter,
      showFeaturePins: showPins,
    });
  }, [snap.simTimeMs, snap.obsLat, snap.obsLon, target, irFilter, showPins]);

  const blur = (e: React.SyntheticEvent<HTMLElement>) => {
    e.currentTarget.blur();
  };

  const canvasSize = compact ? 156 : 188;

  const tychoInfo = LUNAR_LANDMARKS.find((l) => l.id === 'tycho');
  const platoInfo = LUNAR_LANDMARKS.find((l) => l.id === 'plato');

  const pvLabel =
    snap.polarVortexStatus === 'polar-pinch'
      ? 'Polar Pinch Active'
      : snap.polarVortexStatus === 'clear-pass'
        ? 'Clear Pass (180°)'
        : snap.polarVortexStatus === 'direct-occultation'
          ? 'Direct Occultation'
          : 'Open Orbit';

  const pvBadgeClass =
    snap.polarVortexStatus === 'polar-pinch'
      ? 'bg-orange-500/20 border-orange-400/70 text-orange-200'
      : snap.polarVortexStatus === 'clear-pass'
        ? 'bg-amber-400/20 border-amber-300/65 text-amber-200'
        : snap.polarVortexStatus === 'direct-occultation'
          ? 'bg-rose-500/25 border-rose-400/75 text-rose-200'
          : 'bg-slate-800 border-slate-600/60 text-sky-200';

  return (
    <div
      className={`rounded-xl border p-2.5 space-y-2.5 ${
        isSolarObs && irFilter
          ? 'bg-gradient-to-br from-rose-950/85 via-slate-900/95 to-red-950/70 border-rose-500/60'
          : isBloodMoon
            ? 'bg-gradient-to-br from-rose-950/75 via-slate-900/95 to-amber-950/60 border-orange-400/65'
            : 'bg-slate-900/90 border-amber-400/35'
      }`}
    >
      {/* Header Row: Title + Target (Moon/Sun) + IR Filter + Feature Pins */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5">
          {isSolarObs ? (
            <Sun className={`w-3.5 h-3.5 ${irFilter ? 'text-rose-400' : 'text-amber-300'}`} />
          ) : (
            <Moon className={`w-3.5 h-3.5 ${isBloodMoon ? 'text-orange-400' : 'text-amber-300'}`} />
          )}
          <span className="text-[11px] font-bold text-amber-100 uppercase tracking-wider">
            Sky Eyepiece &amp; NPC Tilt
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <div className="inline-flex rounded-md border border-slate-700/80 bg-slate-950/75 p-0.5">
            <button
              type="button"
              onClick={(e) => {
                setTarget('moon');
                blur(e);
              }}
              className={`px-2 py-0.5 rounded text-[9.5px] font-semibold cursor-pointer ${
                target === 'moon' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Moon
            </button>
            <button
              type="button"
              onClick={(e) => {
                setTarget('sun');
                blur(e);
              }}
              className={`px-2 py-0.5 rounded text-[9.5px] font-semibold cursor-pointer ${
                target === 'sun' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Sun
            </button>
          </div>

          <button
            type="button"
            onClick={(e) => {
              setIrFilter((v) => !v);
              blur(e);
            }}
            className={`px-2 py-0.5 rounded text-[9.5px] font-semibold border cursor-pointer ${
              irFilter
                ? 'bg-rose-600/85 border-rose-400 text-white'
                : 'bg-slate-800 border-slate-600/60 text-slate-300 hover:border-rose-400/60'
            }`}
            title="Simulate Nikon P900 Infrared (>720 nm) optical passband filter"
          >
            {irFilter ? 'IR Filter On' : 'IR Filter'}
          </button>

          {target === 'moon' && (
            <button
              type="button"
              onClick={(e) => {
                setShowPins((p) => !p);
                blur(e);
              }}
              className={`px-2 py-0.5 rounded text-[9.5px] font-semibold border cursor-pointer ${
                showPins
                  ? 'bg-amber-400/20 border-amber-300/65 text-amber-200'
                  : 'bg-slate-800 border-slate-600/50 text-slate-300'
              }`}
            >
              {showPins ? 'Pins On' : 'Pins Off'}
            </button>
          )}
        </div>
      </div>

      {/* Main Eyepiece Canvas + Telemetry + Vienna P900 Event Catalog */}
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
            {isSolarObs ? (
              <>
                <span className="text-rose-300 font-semibold">
                  {snap.solarEclipsePct > 0.1 ? `${snap.solarEclipsePct.toFixed(1)}% covered` : 'Unocculted Sun'}
                </span>
                <span>·</span>
                <span className="text-amber-200">
                  Sep {snap.sunMoonSepDeg.toFixed(2)}°
                </span>
              </>
            ) : (
              <>
                <span className="text-amber-300 font-semibold">{snap.moonIllumPct}% lit</span>
                <span>·</span>
                <span className="text-sky-300">
                  NPC Tilt {snap.moonParallacticDeg >= 0 ? '+' : ''}
                  {snap.moonParallacticDeg.toFixed(1)}°
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex-1 w-full space-y-2 text-[10.5px]">
          <div className="grid grid-cols-2 gap-1.5 bg-slate-950/65 border border-slate-700/50 rounded-lg px-2 py-1.5 font-mono-tabular">
            <div>
              <div className="text-[9.5px] text-slate-400">
                {isSolarObs ? 'Solar Status' : 'Lunar Phase'}
              </div>
              <div className="text-amber-200 font-semibold truncate">
                {isSolarObs
                  ? snap.solarEclipsePct > 0.1
                    ? `${snap.solarEclipsePct.toFixed(1)}% Occulted`
                    : 'Clear Solar Disc'
                  : isBloodMoon
                    ? snap.lunarEclipseLabel
                    : snap.moonPhaseName}
              </div>
            </div>
            <div>
              <div className="text-[9.5px] text-slate-400">From {snap.obsLocationLabel}</div>
              <div className="text-sky-200 font-semibold">
                {isSolarObs
                  ? `Alt ${snap.obsSunAlt.toFixed(1)}° · Az ${Math.round(snap.obsSunAz)}°`
                  : `Alt ${snap.obsMoonAlt.toFixed(1)}° · Az ${Math.round(snap.obsMoonAz)}°`}
              </div>
            </div>
          </div>

          {/* Super Blood Wolf Moon 2019-01-21 Vienna Stages */}
          <div className="space-y-1">
            <div className="text-[10px] font-semibold text-orange-300 flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              2019-01-21 Super Blood Wolf Moon · Vienna
            </div>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={(e) => {
                  setTarget('moon');
                  setIrFilter(false);
                  onFocusMoonSky({
                    utcIso: '2019-01-21T03:55:00Z',
                    lat: 48.21,
                    lon: 16.37,
                    placeLabel: 'Vienna',
                    fovDeg: 32,
                    lookAtSky: true,
                    target: 'moon',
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
                  setTarget('moon');
                  setIrFilter(false);
                  onFocusMoonSky({
                    utcIso: '2019-01-21T04:43:00Z',
                    lat: 48.21,
                    lon: 16.37,
                    placeLabel: 'Vienna',
                    fovDeg: 28,
                    lookAtSky: true,
                    target: 'moon',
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
                  setTarget('moon');
                  setIrFilter(false);
                  onFocusMoonSky({
                    utcIso: '2019-01-21T05:12:16Z',
                    lat: 48.21,
                    lon: 16.37,
                    placeLabel: 'Vienna',
                    fovDeg: 22,
                    lookAtSky: true,
                    target: 'moon',
                  });
                  blur(e);
                }}
                className="px-1.5 py-1 rounded bg-rose-600/25 hover:bg-rose-500/35 border border-rose-400/75 text-[9.5px] font-bold text-rose-100 cursor-pointer text-center"
              >
                05:12 Peak
              </button>
            </div>
          </div>

          {/* Vienna 2018-2021 Observation Catalog (Blood Moon, 157km Clear Full, 92% Gibbous, IR Solar Horns) */}
          <div className="space-y-1">
            <div className="text-[10px] font-semibold text-amber-200">
              Vienna P900 Observation Log (2018–2021)
            </div>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={(e) => {
                  setTarget('moon');
                  setIrFilter(false);
                  onFocusMoonSky({
                    utcIso: '2018-07-27T20:02:00Z',
                    lat: 48.21,
                    lon: 16.37,
                    placeLabel: 'Vienna',
                    fovDeg: 28,
                    lookAtSky: true,
                    target: 'moon',
                  });
                  blur(e);
                }}
                className="px-1.5 py-1 rounded bg-rose-950/70 hover:bg-rose-900/75 border border-rose-500/50 text-[9.5px] font-semibold text-rose-100 cursor-pointer text-left truncate"
                title="27 Jul 2018 22:02 CEST · Century-Longest Blood Moon (10 km pole miss)"
              >
                27-07-18 Blood Moon
              </button>
              <button
                type="button"
                onClick={(e) => {
                  setTarget('sun');
                  setIrFilter(true);
                  onFocusMoonSky({
                    utcIso: '2021-06-10T10:34:00Z',
                    lat: 48.21,
                    lon: 16.37,
                    placeLabel: 'Vienna',
                    fovDeg: 26,
                    lookAtSky: true,
                    target: 'sun',
                  });
                  blur(e);
                }}
                className="px-1.5 py-1 rounded bg-red-950/80 hover:bg-red-900/80 border border-red-400/65 text-[9.5px] font-semibold text-red-100 cursor-pointer text-left truncate"
                title="10 Jun 2021 · Devil's Horns IR Solar Eclipse (7,335 km from pole)"
              >
                10-06-21 Sun IR Horns
              </button>
              <button
                type="button"
                onClick={(e) => {
                  setTarget('moon');
                  setIrFilter(false);
                  onFocusMoonSky({
                    utcIso: '2018-09-25T02:21:13Z',
                    lat: 48.21,
                    lon: 16.37,
                    placeLabel: 'Vienna',
                    fovDeg: 34,
                    lookAtSky: true,
                    target: 'moon',
                  });
                  blur(e);
                }}
                className="px-1.5 py-1 rounded bg-amber-950/60 hover:bg-amber-900/60 border border-amber-400/50 text-[9.5px] font-semibold text-amber-100 cursor-pointer text-left truncate"
                title="25 Sep 2018 02:21 UTC · 180° opposition (157 km pole miss -> Clear Full Moon)"
              >
                25-09-18 Full (157km)
              </button>
              <button
                type="button"
                onClick={(e) => {
                  setTarget('moon');
                  setIrFilter(false);
                  onFocusMoonSky({
                    utcIso: '2018-09-27T20:46:00Z',
                    lat: 48.21,
                    lon: 16.37,
                    placeLabel: 'Vienna',
                    fovDeg: 28,
                    lookAtSky: true,
                    target: 'moon',
                  });
                  blur(e);
                }}
                className="px-1.5 py-1 rounded bg-slate-800/85 hover:bg-slate-700/85 border border-slate-500/60 text-[9.5px] font-semibold text-slate-200 cursor-pointer text-left truncate"
                title="27 Sep 2018 22:46 CEST · 92% Waning Gibbous craters & Tycho rays"
              >
                27-09-18 92% Zoom
              </button>
            </div>
          </div>

          {/* Look Up / Telescope Zoom Sky Controls */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                onFocusMoonSky({ fovDeg: 48, lookAtSky: true, target });
                blur(e);
              }}
              className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-indigo-600/30 hover:bg-indigo-500/40 border border-indigo-400/65 text-indigo-100 font-semibold text-[10px] cursor-pointer"
            >
              <Eye className="w-3 h-3" />
              Sky View ({target === 'sun' ? 'Sun' : 'Moon'})
            </button>
            <button
              type="button"
              onClick={(e) => {
                onFocusMoonSky({ fovDeg: 19, lookAtSky: true, target });
                blur(e);
              }}
              className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-amber-500/25 hover:bg-amber-500/35 border border-amber-400/75 text-amber-100 font-semibold text-[10px] cursor-pointer"
            >
              <ZoomIn className="w-3 h-3" />
              Telescope 3×
            </button>
          </div>
        </div>
      </div>

      {/* Live Sun -> North Pole -> Moon Alignment & Cause Model Switcher */}
      <div className="rounded-lg bg-slate-950/75 border border-slate-700/60 p-2 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="text-[10px] font-mono-tabular text-slate-300">
            <span>Pole Miss: </span>
            <span className="text-amber-300 font-semibold">
              {snap.polarVortexMissKm.toLocaleString('en-US')} km
            </span>
            <span className="text-slate-500 mx-1">·</span>
            <span>Lat Balance: </span>
            <span className="text-sky-300 font-semibold">
              {snap.polarVortexLatSumDeg >= 0 ? '+' : ''}
              {snap.polarVortexLatSumDeg.toFixed(1)}°
            </span>
          </div>
          <span className={`px-1.5 py-0.5 rounded border text-[9px] font-semibold ${pvBadgeClass}`}>
            {pvLabel}
          </span>
        </div>

        {(onTogglePolarBeam || onSetEclipseCauseMode) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {onTogglePolarBeam && (
              <button
                type="button"
                onClick={(e) => {
                  onTogglePolarBeam();
                  blur(e);
                }}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[9.5px] font-semibold cursor-pointer ${
                  snap.layers.polarEclipseBeam
                    ? 'bg-orange-500/25 border-orange-400 text-orange-100'
                    : 'bg-slate-800/85 border-slate-600/60 text-slate-300 hover:border-orange-400/60'
                }`}
              >
                <Flame className="w-3 h-3" />
                Sun–Pole–Moon Beam {snap.layers.polarEclipseBeam ? 'ON' : 'OFF'}
              </button>
            )}

            {onSetEclipseCauseMode && (
              <div className="inline-flex rounded border border-slate-700/80 bg-slate-900 p-0.5 ml-auto">
                <button
                  type="button"
                  onClick={(e) => {
                    onSetEclipseCauseMode('globeUmbra');
                    blur(e);
                  }}
                  className={`px-2 py-0.5 rounded text-[9.5px] font-semibold cursor-pointer ${
                    snap.eclipseCauseMode === 'globeUmbra'
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Globe Umbra
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    onSetEclipseCauseMode('polarVortex');
                    blur(e);
                  }}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9.5px] font-semibold cursor-pointer ${
                    snap.eclipseCauseMode === 'polarVortex'
                      ? 'bg-rose-500 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Magnet className="w-2.5 h-2.5" />
                  Polar Vortex
                </button>
              </div>
            )}
          </div>
        )}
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
          onChange={(e) => {
            setTarget('moon');
            onJumpLunarPhase(Number(e.target.value), 0, false);
          }}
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
                setTarget('moon');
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
        <span className="text-sky-300 font-semibold">Plato</span> ({platoInfo?.latDeg.toFixed(0)}°N dark-floored crater) rotate according to NPC latitude &amp; hour angle; toggle <span className="text-rose-300 font-semibold">IR Filter</span> to inspect New Moon solar occultations.
      </div>
    </div>
  );
};

