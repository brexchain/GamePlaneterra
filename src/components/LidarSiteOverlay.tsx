import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, Layers, Maximize2, Minus, Move, ScanLine, X } from 'lucide-react';
import { LIDAR_ARCHAEOLOGY_SITES, LidarArchaeologySite } from '../data/lidarSites';
import { fetchNasaLidarTileScan, NasaLidarTileResult } from '../engine/nasaLidarScan';
import { useDraggablePanel } from '../hooks/useDraggablePanel';

interface LidarSiteOverlayProps {
  obsLat: number;
  obsLon: number;
  eyeView: boolean;
  globeMode: boolean;
  rightDockOpen?: boolean;
  onSelectSite: (siteId: string) => void;
  onToggleEyeView: () => void;
  onClose: () => void;
}

export const LidarSiteOverlay: React.FC<LidarSiteOverlayProps> = ({
  obsLat,
  obsLon,
  eyeView,
  globeMode,
  rightDockOpen = true,
  onSelectSite,
  onToggleEyeView,
  onClose,
}) => {
  const { setPanelRef, dragStyle, isDragging, dragHandleProps } = useDraggablePanel();
  const terrainCanvasRef = useRef<HTMLCanvasElement>(null);
  const [scan, setScan] = useState<NasaLidarTileResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [minimized, setMinimized] = useState(false);

  const activeIndex = LIDAR_ARCHAEOLOGY_SITES.findIndex(
    (s) => Math.hypot(s.lat - obsLat, s.lon - obsLon) < 0.45
  );
  const activeSite: LidarArchaeologySite | undefined =
    activeIndex >= 0 ? LIDAR_ARCHAEOLOGY_SITES[activeIndex] : undefined;

  useEffect(() => {
    if (!activeSite) {
      setScan(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetchNasaLidarTileScan(activeSite.lat, activeSite.lon, 11)
      .then((res) => {
        if (!cancelled) {
          setScan(res);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeSite?.id, activeSite?.lat, activeSite?.lon]);

  // Draw detailed Oblique 3D LiDAR Bare-Earth Scenery directly from NASA/USGS Terrarium DEM elevations
  useEffect(() => {
    if (!scan || !activeSite || !terrainCanvasRef.current) return;
    const cv = terrainCanvasRef.current;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const W = cv.width;
    const H = cv.height;
    ctx.clearRect(0, 0, W, H);

    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#040914');
    bgGrad.addColorStop(1, '#081829');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const spanPx = 28;
    const rows = 42;
    const cols = 64;
    const elev = scan.elev;
    const sample = (px: number, py: number) => {
      const ix = Math.max(0, Math.min(255, Math.round(px)));
      const iy = Math.max(0, Math.min(255, Math.round(py)));
      return elev[iy * 256 + ix];
    };

    let localMin = 1e9;
    let localMax = -1e9;
    for (let r = 0; r < rows; r++) {
      const py = scan.localPxY - spanPx + (r / (rows - 1)) * spanPx * 2;
      for (let c = 0; c < cols; c++) {
        const px = scan.localPxX - spanPx + (c / (cols - 1)) * spanPx * 2;
        const v = sample(px, py);
        if (v < localMin) localMin = v;
        if (v > localMax) localMax = v;
      }
    }
    const span = Math.max(8, localMax - localMin);

    // Draw back-to-front shaded LiDAR bare-earth scan profiles with horizon occlusion fill
    for (let r = 0; r < rows; r++) {
      const depthT = r / (rows - 1); // 0 = far horizon, 1 = foreground
      const py = scan.localPxY - spanPx + depthT * spanPx * 2;
      const baseY = 26 + depthT * (H - 36);
      const rowWidth = W * (0.64 + depthT * 0.34);
      const startX = (W - rowWidth) * 0.5;

      // Occlusion skirt so closer ridges cleanly mask valleys behind them
      ctx.beginPath();
      ctx.moveTo(startX, H);
      const profilePts: Array<{ x: number; y: number; norm: number; lrm: number }> = [];

      for (let c = 0; c < cols; c++) {
        const colT = c / (cols - 1);
        const px = scan.localPxX - spanPx + colT * spanPx * 2;
        const hVal = sample(px, py);
        const hSmooth =
          (sample(px - 3, py) + sample(px + 3, py) + sample(px, py - 3) + sample(px, py + 3)) *
          0.25;
        const lrm = hVal - hSmooth;
        const hNorm = (hVal - localMin) / span;
        const lift = hNorm * (24 + depthT * 18) + Math.max(-8, Math.min(14, lrm * 0.6));
        const x = startX + colT * rowWidth;
        const y = baseY - lift;
        profilePts.push({ x, y, norm: hNorm, lrm });
        ctx.lineTo(x, y);
      }
      ctx.lineTo(startX + rowWidth, H);
      ctx.closePath();
      ctx.fillStyle = `rgba(4, 12, 24, ${0.86 + depthT * 0.12})`;
      ctx.fill();

      // Colored bare-earth laser return scanline highlighting mounds, terraces & ditches
      for (let c = 0; c < cols - 1; c++) {
        const p0 = profilePts[c];
        const p1 = profilePts[c + 1];
        const ridge = Math.max(0, Math.min(1, p0.lrm / Math.max(4, span * 0.12)));
        const rCol = Math.round(28 + 180 * Math.pow(ridge, 1.4) + 55 * p0.norm);
        const gCol = Math.round(135 + 95 * p0.norm + 45 * ridge);
        const bCol = Math.round(180 + 70 * p0.norm - 40 * ridge);
        ctx.strokeStyle = `rgba(${Math.min(255, rCol)}, ${Math.min(255, gCol)}, ${Math.min(255, bCol)}, ${
          0.35 + depthT * 0.62
        })`;
        ctx.lineWidth = 1.0 + depthT * 0.65;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
    }

    // Center marker & scale annotation
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.54, 7, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(148, 232, 255, 0.9)';
    ctx.font = '500 10px JetBrains Mono, monospace';
    ctx.fillText(`Relief ${Math.round(localMin)}..${Math.round(localMax)} m (~4.2 km LiDAR swath)`, 8, 14);
  }, [scan, activeSite]);

  // If in Eye View under LiDAR X-Ray without a site selected yet, invite picking a site
  if (!activeSite && !eyeView) return null;

  const stepSite = (delta: number) => {
    const idx = activeIndex < 0 ? 0 : (activeIndex + delta + LIDAR_ARCHAEOLOGY_SITES.length) % LIDAR_ARCHAEOLOGY_SITES.length;
    onSelectSite(LIDAR_ARCHAEOLOGY_SITES[idx].id);
  };

  return (
    <aside
      ref={setPanelRef}
      style={dragStyle}
      className={`fixed top-[96px] z-20 w-[min(332px,calc(100vw-16px))] max-h-[calc(100vh-184px)] overflow-y-auto drawer-scroll bg-[#0a101d]/88 backdrop-blur-md border border-teal-400/45 rounded-xl p-3 shadow-2xl pointer-events-auto space-y-2.5 text-xs transition-[right] duration-150 ${
        rightDockOpen ? 'right-2 md:right-[296px]' : 'right-2 md:right-3'
      } ${isDragging ? 'ring-1 ring-teal-400/75' : ''}`}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {activeSite ? (
        <>
          <div
            {...dragHandleProps}
            className="flex items-start justify-between gap-2 cursor-grab active:cursor-grabbing select-none"
          >
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[10.5px] uppercase tracking-wider font-semibold text-teal-300">
                <Move className="w-3 h-3 text-slate-400 shrink-0" />
                <ScanLine className="w-3.5 h-3.5 shrink-0" />
                <span>LiDAR Bare-Earth Scenery</span>
              </div>
              <h2 className="text-sm font-bold text-slate-100 leading-snug mt-0.5">
                ❖ {activeSite.name}
              </h2>
              <div className="text-[11px] text-slate-400">
                {activeSite.region} · {activeSite.surveyYear}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {!globeMode && (
                <button
                  type="button"
                  onClick={(e) => {
                    onToggleEyeView();
                    (e.currentTarget as HTMLElement).blur();
                  }}
                  className={`px-2 py-1 rounded-md border text-[11px] font-medium cursor-pointer inline-flex items-center gap-1 ${
                    eyeView
                      ? 'bg-emerald-600/90 text-white border-emerald-400'
                      : 'bg-slate-800/80 text-teal-200 border-teal-500/45 hover:border-teal-300'
                  }`}
                >
                  <Eye className="w-3 h-3" />
                  {eyeView ? 'Orbit' : 'Eye'}
                </button>
              )}
              <button
                type="button"
                title={minimized ? 'Expand LiDAR Overlay' : 'Minimize LiDAR Overlay'}
                aria-label={minimized ? 'Expand LiDAR Overlay' : 'Minimize LiDAR Overlay'}
                onClick={(e) => {
                  setMinimized((prev) => !prev);
                  (e.currentTarget as HTMLElement).blur();
                }}
                className="p-1 rounded-md bg-slate-800/85 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer transition-colors"
              >
                {minimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                title="Close LiDAR Scan Overlay"
                aria-label="Close LiDAR Scan Overlay"
                onClick={(e) => {
                  onClose();
                  (e.currentTarget as HTMLElement).blur();
                }}
                className="p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {!minimized && (
            <>
          {/* Oblique 3D Bare-Earth LiDAR Profile Canvas */}
          <div className="relative rounded-lg overflow-hidden border border-teal-500/35 bg-[#040914]">
            <canvas
              ref={terrainCanvasRef}
              width={304}
              height={138}
              className="w-full h-[138px] block"
            />
            {loading && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/70 text-[11px] text-teal-200">
                Generating bare-earth LiDAR relief…
              </div>
            )}
          </div>

          {/* Survey Metadata */}
          <div className="grid grid-cols-2 gap-1.5 text-[10.5px] bg-slate-900/85 border border-slate-700/60 rounded-lg px-2.5 py-1.5">
            <div>
              <div className="text-slate-400">Survey Program</div>
              <div className="text-slate-200 font-medium truncate" title={activeSite.program}>
                {activeSite.program}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Canopy Stripped</div>
              <div className="text-teal-200 font-medium truncate" title={activeSite.areaSurveyed}>
                {activeSite.areaSurveyed}
              </div>
            </div>
          </div>

          {/* Explanation of What Was Discovered */}
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
              <Layers className="w-3.5 h-3.5" />
              What LiDAR Discovered Here
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">{activeSite.summary}</p>
            <ul className="space-y-1 text-[11px] text-slate-200 leading-snug pt-0.5">
              {activeSite.findings.map((finding, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="text-teal-400 mt-0.5 shrink-0">▪</span>
                  <span>{finding}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Step Between Archaeological Sites */}
          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-700/50">
            <button
              type="button"
              onClick={(e) => {
                stepSite(-1);
                (e.currentTarget as HTMLElement).blur();
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800/80 border border-slate-600/50 text-slate-200 hover:border-teal-400 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev Site
            </button>
            <span className="text-[10.5px] font-mono-tabular text-slate-400">
              Site {activeIndex + 1} / {LIDAR_ARCHAEOLOGY_SITES.length}
            </span>
            <button
              type="button"
              onClick={(e) => {
                stepSite(1);
                (e.currentTarget as HTMLElement).blur();
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800/80 border border-slate-600/50 text-slate-200 hover:border-teal-400 cursor-pointer"
            >
              Next Site
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
            </>
          )}
        </>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-teal-200">
              <ScanLine className="w-3.5 h-3.5 text-teal-400 shrink-0" />
              <span>LiDAR Eye View · Select a Discovery Site</span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                title={minimized ? 'Expand LiDAR Overlay' : 'Minimize LiDAR Overlay'}
                aria-label={minimized ? 'Expand LiDAR Overlay' : 'Minimize LiDAR Overlay'}
                onClick={(e) => {
                  setMinimized((prev) => !prev);
                  (e.currentTarget as HTMLElement).blur();
                }}
                className="p-1 rounded-md bg-slate-800/85 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer transition-colors"
              >
                {minimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                title="Close LiDAR Overlay"
                aria-label="Close LiDAR Overlay"
                onClick={(e) => {
                  onClose();
                  (e.currentTarget as HTMLElement).blur();
                }}
                className="p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          {!minimized && (
            <>
              <p className="text-[11px] text-slate-300 leading-snug">
                Pick an archaeological LiDAR site below to stay in Eye View, inspect its 3D bare-earth relief, and see what was discovered beneath vegetation:
              </p>
              <div className="max-h-48 overflow-y-auto drawer-scroll grid grid-cols-1 gap-1">
                {LIDAR_ARCHAEOLOGY_SITES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={(e) => {
                      onSelectSite(s.id);
                      (e.currentTarget as HTMLElement).blur();
                    }}
                    className="text-left px-2 py-1.5 rounded bg-slate-900/80 border border-slate-700/60 hover:border-teal-400 text-slate-200 cursor-pointer"
                  >
                    <div className="font-medium text-[11px] truncate">❖ {s.name}</div>
                    <div className="text-[10px] text-slate-400 truncate">{s.region}</div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </aside>
  );
};
