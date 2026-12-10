import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Minus, X } from 'lucide-react';
import { DISK_RAD, formatSimUtc, lonLatToPlaneXY, RAD_DEG } from '../engine/astronomy';
import { EngineSnapshot } from '../types/earth';

interface CompassAndLegendProps {
  snap: EngineSnapshot;
  cupSun: { az: number; alt: number };
  rightDockOpen?: boolean;
  getMinimapCanvas: () => HTMLCanvasElement | null;
  onCloseCoffeeCup: () => void;
  onCloseLegend: () => void;
}

const IR_PALETTE = [
  [1, 0.88, 0.15],
  [1, 0.55, 0.08],
  [0.95, 0.15, 0.15],
  [0.85, 0.1, 0.6],
  [0.5, 0.2, 0.9],
];

const rgbStr = (c: number[]) => `rgb(${c.map((x) => Math.round(x * 255)).join(',')})`;

export const CompassAndLegend: React.FC<CompassAndLegendProps> = ({
  snap,
  cupSun,
  rightDockOpen = true,
  getMinimapCanvas,
  onCloseCoffeeCup,
  onCloseLegend,
}) => {
  const cupCanvasRef = useRef<HTMLCanvasElement>(null);
  const [cupMinimized, setCupMinimized] = useState(false);
  const [legendMinimized, setLegendMinimized] = useState(false);

  useEffect(() => {
    if (!snap.layers.coffeeCup) return;
    const canvas = cupCanvasRef.current;
    if (!canvas) return;
    const cc = canvas.getContext('2d');
    if (!cc) return;

    const W = 240;
    const H = 276;
    const R2 = 88;
    const cx = W / 2;
    const cy = 136;

    const utcFmt = formatSimUtc(snap.simTimeMs);
    const dateStr = utcFmt.dateDisplay;
    const timeStr = utcFmt.timeDisplay;

    cc.clearRect(0, 0, W, H);
    cc.fillStyle = '#0a1120';
    cc.fillRect(0, 0, W, H);

    // Header: Title + Date & Day of Year
    cc.fillStyle = '#e2ecf8';
    cc.font = '600 11.5px Plus Jakarta Sans, system-ui, sans-serif';
    cc.fillText('Coffee-Cup Caustic', 12, 17);

    cc.fillStyle = '#fcd34d';
    cc.font = '500 11px JetBrains Mono, monospace';
    cc.fillText(`${dateStr} · Day ${snap.dayOfYear}/365`, 12, 34);

    // Outer ceramic rim & dark coffee cup interior
    cc.beginPath();
    cc.arc(cx, cy, R2 + 5, 0, Math.PI * 2);
    cc.fillStyle = '#e8e2d8';
    cc.fill();

    cc.beginPath();
    cc.arc(cx, cy, R2, 0, Math.PI * 2);
    cc.fillStyle = '#1d110a';
    cc.fill();

    // Transparent Flat Earth Minimap background clipped inside the cup
    const minimap = getMinimapCanvas();
    cc.save();
    cc.beginPath();
    cc.arc(cx, cy, R2, 0, Math.PI * 2);
    cc.clip();

    if (minimap) {
      cc.globalAlpha = 0.34;
      cc.drawImage(minimap, cx - R2, cy - R2, R2 * 2, R2 * 2);
      cc.globalAlpha = 1;
    }

    // Observer marker on the flat Earth minimap
    const [oxPlane, oyPlane] = lonLatToPlaneXY(snap.obsLon, snap.obsLat);
    const obsMapX = cx + (oxPlane / DISK_RAD) * R2;
    const obsMapY = cy - (oyPlane / DISK_RAD) * R2;
    cc.fillStyle = 'rgba(245, 158, 11, 0.85)';
    cc.beginPath();
    cc.arc(obsMapX, obsMapY, 3, 0, Math.PI * 2);
    cc.fill();

    // Sub-solar point on the flat Earth minimap (shows apparent sun dance across the map!)
    const [sxPlane, syPlane] = lonLatToPlaneXY(snap.sunLon, snap.sunLat);
    const sunMapX = cx + (sxPlane / DISK_RAD) * R2;
    const sunMapY = cy - (syPlane / DISK_RAD) * R2;
    cc.fillStyle = 'rgba(255, 224, 102, 0.9)';
    cc.beginPath();
    cc.arc(sunMapX, sunMapY, 3.6, 0, Math.PI * 2);
    cc.fill();

    // Reflected caustic rays + bright cusp ("2nd sun")
    if (cupSun.alt > 0) {
      const A = cupSun.az * RAD_DEG;
      const d = [-Math.sin(A), Math.cos(A)];
      const e = [-d[1], d[0]];
      const k = Math.min(1, Math.cos(cupSun.alt * RAD_DEG) * 1.15 + 0.15);

      cc.globalCompositeOperation = 'lighter';
      cc.lineWidth = 1.15;
      for (let i = 0; i <= 300; i++) {
        const f = -Math.PI / 2 + 0.02 + (i / 300) * (Math.PI - 0.04);
        const c = Math.cos(f);
        const sn = Math.sin(f);
        const ox = c * d[0] + sn * e[0];
        const oy = c * d[1] + sn * e[1];
        const px = R2 * ox;
        const py = R2 * oy;
        const dn = -(d[0] * ox + d[1] * oy);
        const rx = d[0] - 2 * dn * -ox;
        const ry = d[1] - 2 * dn * -oy;
        const t = -2 * (px * rx + py * ry);
        cc.strokeStyle = `rgba(255,200,110,${0.08 * k})`;
        cc.beginPath();
        cc.moveTo(cx + px, cy + py);
        cc.lineTo(cx + px + rx * t, cy + py + ry * t);
        cc.stroke();
      }

      const gx = cx + (d[0] * R2) / 2;
      const gy = cy + (d[1] * R2) / 2;
      const gr = cc.createRadialGradient(gx, gy, 0, gx, gy, 17);
      gr.addColorStop(0, `rgba(255,250,220,${0.95 * k})`);
      gr.addColorStop(1, 'rgba(255,200,100,0)');
      cc.fillStyle = gr;
      cc.beginPath();
      cc.arc(gx, gy, 17, 0, Math.PI * 2);
      cc.fill();

      cc.globalCompositeOperation = 'source-over';
      cc.fillStyle = '#ffe9a8';
      cc.font = '500 10.5px Plus Jakarta Sans, system-ui, sans-serif';
      cc.fillText(
        'cusp = 2nd "sun"',
        Math.max(cx - R2 + 6, Math.min(cx + R2 - 86, gx - 34)),
        Math.max(cy - R2 + 16, Math.min(cy + R2 - 8, gy + 24))
      );
    }
    cc.restore();

    // Footer: Sun coordinates & UTC time
    cc.fillStyle = '#94a8c4';
    cc.font = '400 10.5px JetBrains Mono, monospace';
    cc.fillText(
      cupSun.alt > 0
        ? `az ${cupSun.az.toFixed(0)}° · alt ${cupSun.alt.toFixed(0)}° · ${timeStr}`
        : `below horizon · ${timeStr}`,
      12,
      252
    );
    cc.fillStyle = '#64748b';
    cc.font = '400 10px Plus Jakarta Sans, system-ui, sans-serif';
    cc.fillText('Gold dot: Lighthouse · Sun dot: Sub-solar', 12, 267);
  }, [
    snap.layers.coffeeCup,
    snap.simTimeMs,
    snap.dayOfYear,
    snap.obsLat,
    snap.obsLon,
    snap.sunLat,
    snap.sunLon,
    cupSun.az,
    cupSun.alt,
    getMinimapCanvas,
  ]);

  const obsAltRounded = Math.round(snap.obsAlt);

  return (
    <>
      {/* Compact rotating 3D compass positioned cleanly clear of two-row header */}
      <div
        className="hidden sm:block fixed top-[96px] right-3 z-10 w-14 h-14 pointer-events-none select-none opacity-85"
      >
        <div
          style={{ transform: `rotate(${snap.compassDeg}deg)` }}
          className="relative w-full h-full rounded-full border border-sky-400/50 bg-[#0a101d]/68 shadow-lg"
        >
          <span className="absolute left-1/2 top-0.5 -translate-x-1/2 font-bold text-[10px] text-rose-400">
            N
          </span>
          <span className="absolute right-1.5 top-1/2 -translate-y-1/2 font-bold text-[10px] text-slate-200">
            {snap.compassEastLabel}
          </span>
          <span className="absolute left-1/2 bottom-0.5 -translate-x-1/2 font-bold text-[10px] text-slate-200">
            S
          </span>
          <span className="absolute left-1.5 top-1/2 -translate-y-1/2 font-bold text-[10px] text-slate-200">
            {snap.compassWestLabel}
          </span>
        </div>
        <div className="absolute left-1/2 -top-2 -ml-1 w-0 h-0 border-l-[4px] border-r-[4px] border-b-[7px] border-l-transparent border-r-transparent border-b-amber-300" />
      </div>

      {/* Coffee-cup caustic canvas with Minimize + Red X */}
      {snap.layers.coffeeCup && (
        <div
          className="fixed left-3 bottom-[82px] z-10 pointer-events-auto"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {cupMinimized ? (
            <div className="flex items-center gap-2 bg-[#0a101d]/90 backdrop-blur-md border border-amber-400/35 rounded-xl px-2.5 py-1.5 shadow-xl text-[11px] text-amber-200 font-semibold">
              <span>Coffee-Cup Caustic</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="Expand Coffee-Cup Caustic"
                  aria-label="Expand Coffee-Cup Caustic"
                  onClick={(e) => {
                    setCupMinimized(false);
                    (e.currentTarget as HTMLElement).blur();
                  }}
                  className="p-1 rounded-md bg-slate-800/85 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer transition-colors"
                >
                  <Maximize2 className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Close Coffee-Cup Caustic"
                  aria-label="Close Coffee-Cup Caustic"
                  onClick={(e) => {
                    onCloseCoffeeCup();
                    (e.currentTarget as HTMLElement).blur();
                  }}
                  className="p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>
          ) : (
            <div className="relative">
              <div className="absolute top-1.5 right-1.5 z-10 flex items-center gap-1">
                <button
                  type="button"
                  title="Minimize Coffee-Cup Caustic"
                  aria-label="Minimize Coffee-Cup Caustic"
                  onClick={(e) => {
                    setCupMinimized(true);
                    (e.currentTarget as HTMLElement).blur();
                  }}
                  className="p-1 rounded-md bg-slate-800/85 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer transition-colors shadow"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Close Coffee-Cup Caustic"
                  aria-label="Close Coffee-Cup Caustic"
                  onClick={(e) => {
                    onCloseCoffeeCup();
                    (e.currentTarget as HTMLElement).blur();
                  }}
                  className="p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer transition-colors shadow"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
              <canvas
                ref={cupCanvasRef}
                width={240}
                height={276}
                className="rounded-xl border border-slate-400/25 shadow-xl block"
              />
            </div>
          )}
        </div>
      )}

      {/* Dynamic Legend */}
      {snap.layers.legend && (
        <div
          className="hidden xl:block fixed bottom-[82px] right-3 z-10 w-[236px] bg-[#0a101d]/78 backdrop-blur-sm border border-slate-400/20 rounded-xl px-3 py-2.5 text-xs shadow-xl pointer-events-auto"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
            <button
              type="button"
              title={legendMinimized ? 'Expand Legend' : 'Minimize Legend'}
              aria-label={legendMinimized ? 'Expand Legend' : 'Minimize Legend'}
              onClick={(e) => {
                setLegendMinimized((prev) => !prev);
                (e.currentTarget as HTMLElement).blur();
              }}
              className="p-1 rounded-md bg-slate-800/85 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer transition-colors"
            >
              {legendMinimized ? <Maximize2 className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
            </button>
            <button
              type="button"
              title="Close Legend"
              aria-label="Close Legend"
              onClick={(e) => {
                onCloseLegend();
                (e.currentTarget as HTMLElement).blur();
              }}
              className="p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
          {legendMinimized ? (
            <div className="font-semibold text-slate-200 pr-12 truncate">
              Legend · {snap.mode === 'lidarXray' ? 'LiDAR' : snap.mode === 'bathymetry' ? 'Sea Depths' : snap.mode === 'reliefSlope' ? 'Slope' : snap.mode === 'twilight' ? 'Twilight / Dämmerung' : snap.mode === 'magneticOnly' ? 'Magnetic' : snap.mode}
            </div>
          ) : (
            <>
        {snap.mode === 'terrain' && (
          <>
            <div className="font-semibold text-slate-100">Elevation / Depth</div>
            <div
              className="h-3 rounded my-1.5"
              style={{
                background:
                  'linear-gradient(90deg,#730a8c 0%,#1f0a4d 8%,#0a2473 25%,#2480d9 45%,#59ccf7 54.5%,#14802e 55.5%,#8dcc40 61%,#fae040 69%,#ff8020 79%,#f52650 88%,#ff14c7 95%,#ff73ff 100%)',
              }}
            />
            <div className="flex justify-between text-[11px] text-slate-400 font-mono-tabular">
              <span>−11 km</span>
              <span>0 m</span>
              <span>+9 km</span>
            </div>
            <div className="mt-2 pt-1.5 border-t border-slate-700/50">
              <div className="text-[10.5px] font-semibold text-pink-200">Antarctica Ice &amp; Peaks</div>
              <div
                className="h-2.5 rounded my-1"
                style={{
                  background:
                    'linear-gradient(90deg,#faf2f7 0%,#facce0 22%,#f594c2 48%,#e3579e 70%,#bd2675 84%,#fff0fa 100%)',
                }}
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-mono-tabular">
                <span>0 m Shelf</span>
                <span>2.5 km Dome</span>
                <span>4.9 km Peak</span>
              </div>
            </div>
          </>
        )}

        {snap.mode === 'lidarXray' && (
          <>
            <div className="font-semibold text-teal-200">NASA LiDAR Super X-Ray</div>
            <div
              className="h-3 rounded my-1.5"
              style={{
                background:
                  'linear-gradient(90deg,#040e1c 0%,#0b3b54 25%,#149bb3 52%,#8cf3ff 78%,#fbbf24 100%)',
              }}
            />
            <div className="flex justify-between text-[11px] text-slate-400 font-mono-tabular">
              <span>Basin</span>
              <span>Bare Earth</span>
              <span>Ridge / Mound</span>
            </div>
            <div className="text-[10.5px] text-slate-400 mt-0.5">
              Canopy-stripped Local Relief · 250 m scan lines
            </div>
          </>
        )}

        {snap.mode === 'infrared' && (
          <div className="space-y-1">
            <div className="font-semibold text-slate-100">
              Infrared · above {obsAltRounded.toLocaleString('en-US')} m
            </div>
            {IR_PALETTE.map((col, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 text-[11px] font-mono-tabular text-slate-300"
              >
                <span
                  className="inline-block w-5 h-2.5 rounded-sm shrink-0"
                  style={{ background: rgbStr(col) }}
                />
                <span>
                  {obsAltRounded + idx * snap.bandStep} – {obsAltRounded + (idx + 1) * snap.bandStep} m
                </span>
              </div>
            ))}
            <div className="text-[11px] text-slate-400 pt-0.5">Dimmed terrain = below observer</div>
          </div>
        )}

        {snap.mode === 'sight' && (
          <div className="space-y-1">
            <div className="font-semibold text-slate-100">
              Eye of Sight · {obsAltRounded.toLocaleString('en-US')} m
            </div>
            <div className="text-[11px] text-amber-200">Illuminated terrain = visible</div>
            <div className="text-[11px] text-slate-400">Dimmed terrain = occluded by relief</div>
          </div>
        )}

        {snap.mode === 'bathymetry' && (
          <>
            <div className="font-semibold text-slate-100 pr-6">Sea Depths (Bathymetry)</div>
            <div
              className="h-3 rounded my-1.5"
              style={{
                background:
                  'linear-gradient(90deg,#ff993d 0%,#db2994 18%,#5714a3 36%,#0f2485 56%,#0d52c2 75%,#1a94eb 88%,#42d9e0 100%)',
              }}
            />
            <div className="flex justify-between text-[11px] text-slate-400 font-mono-tabular">
              <span>−11 km</span>
              <span>−5.5 km</span>
              <span>0 m</span>
            </div>
            <div className="text-[10.5px] text-cyan-300/90 mt-1">
              Dots: <span className="text-sky-400">Blue</span> ↔ <span className="text-rose-400">Red</span> opposing ·{' '}
              <span className="text-white font-semibold">White</span> on intersect
            </div>
          </>
        )}

        {snap.mode === 'reliefSlope' && (
          <>
            <div className="font-semibold text-slate-100 pr-6">Tectonic Slope &amp; Relief</div>
            <div
              className="h-3 rounded my-1.5"
              style={{
                background:
                  'linear-gradient(90deg,#121f38 0%,#1a858c 28%,#f5b82e 60%,#fa422e 82%,#ffe0b8 100%)',
              }}
            />
            <div className="flex justify-between text-[11px] text-slate-400 font-mono-tabular">
              <span>Flat Basin</span>
              <span>Ridge</span>
              <span>Steep Scarp</span>
            </div>
          </>
        )}

        {snap.mode === 'magneticOnly' && (
          <div className="space-y-1.5">
            <div className="font-semibold text-slate-100 pr-6">Magnetic Field Only</div>
            <div
              className="h-2.5 rounded"
              style={{
                background: 'linear-gradient(90deg, #38bdf8 0%, #ffffff 50%, #ef4444 100%)',
              }}
            />
            <div className="flex justify-between text-[11px] font-mono-tabular">
              <span className="text-sky-400">North (+)</span>
              <span className="text-white">Collide</span>
              <span className="text-rose-400">South (−)</span>
            </div>
            <div className="text-[11px] text-slate-400">
              Model:{' '}
              {snap.magneticPreset === 'twoRing'
                ? '2-Ring Coaxial'
                : snap.magneticPreset === 'equatorRing'
                  ? 'Single Equator Ring'
                  : snap.magneticPreset === 'planeOfInertia'
                    ? 'Big Apple · Plane of Inertia'
                    : snap.magneticPreset === 'birkelandHelix'
                      ? 'Birkeland Vortex Helix'
                      : snap.magneticPreset === 'doubleTorusCell'
                        ? 'Dual Ferrocell 8-Lobe'
                        : '4-Magnet 90° Funnel'}
            </div>
            <div className="text-[10.5px] text-cyan-300/90">
              {snap.magneticFlowMode === 'dc' ? 'DC Toroidal' : 'AC Oscillating'} · Dots {snap.magDotScale.toFixed(1)}× · Lines {snap.magLineWidth.toFixed(1)}×
            </div>
            {snap.layers.aurora && (
              <div className="text-[10.5px] text-emerald-300/90">
                Aurora Oval: {snap.auroraMinLatDeg}°N–{snap.auroraMaxLatDeg}°N
              </div>
            )}
          </div>
        )}

        {snap.mode === 'weather' && (
          <div className="space-y-1.5">
            <div className="font-semibold text-cyan-200 pr-6">Live Clouds &amp; Wind</div>
            <div className="space-y-1 text-[10.5px] text-slate-300">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-1.5 rounded-sm bg-slate-100 inline-block" />
                  High Cirrus (Ci)
                </span>
                <span className="font-mono-tabular text-slate-400">7–12 km</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-2 rounded-sm bg-slate-300 inline-block" />
                  Mid Altostratus (As)
                </span>
                <span className="font-mono-tabular text-slate-400">2.8–5.8 km</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-2.5 rounded-full bg-white inline-block" />
                  Low Cumulus / Stratus
                </span>
                <span className="font-mono-tabular text-slate-400">0.5–2.9 km</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-2.5 rounded-sm bg-amber-300 inline-block" />
                  Cumulonimbus (Cb)
                </span>
                <span className="font-mono-tabular text-slate-400">1–12.4 km</span>
              </div>
            </div>
            <div className="text-[10.5px] text-sky-300/90 pt-0.5 border-t border-slate-700/50">
              Blue shafts = Light Rain · White shafts = Snow · Cyan arrows = Wind vector
            </div>
          </div>
        )}
        {snap.mode === 'twilight' && (
          <div className="space-y-1.5">
            <div className="font-semibold text-amber-200 pr-6">Twilight &amp; Dämmerung</div>
            <div
              className="h-3 rounded my-1"
              style={{
                background:
                  'linear-gradient(90deg,#03060f 0%,#0b1433 24%,#1d3b78 44%,#a83b66 64%,#f58024 82%,#ffe09e 100%)',
              }}
            />
            <div className="flex justify-between text-[10.5px] text-slate-400 font-mono-tabular">
              <span>Night &lt;−18°</span>
              <span>Astro −12°</span>
              <span>Naut −6°</span>
              <span>Civil 0°</span>
            </div>
            <div className="text-[10.5px] text-amber-200/85 pt-0.5 border-t border-slate-700/50">
              Deep darkened night sky &amp; horizon Dämmerung scatter · visible in Walk 0 m &amp; HD 28 m ground modes
            </div>
          </div>
        )}
            </>
          )}
        </div>
      )}
    </>
  );
};
