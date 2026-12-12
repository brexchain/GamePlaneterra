import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Minus, ScanLine } from 'lucide-react';
import { LIDAR_ARCHAEOLOGY_SITES } from '../data/lidarSites';
import { fetchNasaLidarTileScan, NasaLidarTileResult } from '../engine/nasaLidarScan';

interface NasaLidarScanCardProps {
  obsLat: number;
  obsLon: number;
  obsLocationLabel: string;
  onSelectSite: (placeId: string) => void;
}

export const NasaLidarScanCard: React.FC<NasaLidarScanCardProps> = ({
  obsLat,
  obsLon,
  obsLocationLabel,
  onSelectSite,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scan, setScan] = useState<NasaLidarTileResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [minimized, setMinimized] = useState(false);

  const activeSite = LIDAR_ARCHAEOLOGY_SITES.find(
    (s) => Math.hypot(s.lat - obsLat, s.lon - obsLon) < 0.45
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setErr(null);

    fetchNasaLidarTileScan(obsLat, obsLon, 11)
      .then((res) => {
        if (cancelled) return;
        setScan(res);
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setErr(e instanceof Error ? e.message : 'Tile fetch failed');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [obsLat, obsLon]);

  useEffect(() => {
    if (!scan || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    const imgData = new ImageData(new Uint8ClampedArray(scan.rgba), 256, 256);
    ctx.putImageData(imgData, 0, 0);

    // Subtle X-Ray reticle crosshair on target location
    const x = scan.localPxX;
    const y = scan.localPxY;
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.9)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.moveTo(x - 18, y);
    ctx.lineTo(x - 5, y);
    ctx.moveTo(x + 5, y);
    ctx.lineTo(x + 18, y);
    ctx.moveTo(x, y - 18);
    ctx.lineTo(x, y - 5);
    ctx.moveTo(x, y + 5);
    ctx.lineTo(x, y + 18);
    ctx.stroke();
  }, [scan]);

  return (
    <div className="p-2.5 rounded-lg bg-slate-950/85 border border-teal-400/40 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-teal-200 truncate">
          <ScanLine className="w-3.5 h-3.5 text-teal-400 shrink-0" />
          NASA DEM Super X-Ray Scan
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          {scan && (
            <span className="text-[10px] font-mono-tabular text-teal-300/90">
              z{scan.z}/{scan.tileX}/{scan.tileY}
            </span>
          )}
          <button
            type="button"
            title={minimized ? 'Expand NASA LiDAR Scan' : 'Minimize NASA LiDAR Scan'}
            aria-label={minimized ? 'Expand NASA LiDAR Scan' : 'Minimize NASA LiDAR Scan'}
            onClick={() => setMinimized((p) => !p)}
            className="p-1 rounded bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer"
          >
            {minimized ? <Maximize2 className="w-3 h-3 text-teal-300" /> : <Minus className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {!minimized && (
        <>
      {/* High-res z=11 real bare-earth Local Relief Model tile */}
      <div className="relative w-full aspect-[4/3] rounded-md overflow-hidden border border-teal-500/35 bg-[#030812]">
        <canvas
          ref={canvasRef}
          width={256}
          height={256}
          className="w-full h-full object-cover"
        />
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/65 text-[11px] text-teal-200">
            Scanning NASA DEM tile…
          </div>
        )}
        {err && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/85 px-3 text-center text-[10.5px] text-rose-300">
            {err}
          </div>
        )}
        {scan && !loading && (
          <div className="absolute bottom-1 left-1.5 right-1.5 flex justify-between text-[10px] font-mono-tabular text-teal-100/95 bg-slate-950/75 px-1.5 py-0.5 rounded">
            <span>{Math.round(scan.centerAlt)} m center</span>
            <span>
              {Math.round(scan.minAlt)}..{Math.round(scan.maxAlt)} m
            </span>
          </div>
        )}
      </div>

      {activeSite ? (
        <div className="p-2 rounded bg-teal-950/45 border border-teal-500/35 space-y-0.5">
          <div className="flex items-center justify-between gap-1">
            <span className="font-semibold text-[11px] text-teal-100 truncate">
              ❖ {activeSite.name}
            </span>
            <span className="text-[10px] font-mono-tabular text-amber-300 shrink-0">
              {activeSite.surveyYear}
            </span>
          </div>
          <div className="text-[10px] text-teal-300/90">
            {activeSite.region} · {activeSite.program}
          </div>
          <p className="text-[10.5px] text-slate-300 leading-snug">{activeSite.summary}</p>
        </div>
      ) : (
        <div className="text-[10.5px] text-slate-400 leading-snug">
          Target: <span className="text-slate-200 font-medium">{obsLocationLabel}</span>. Pick an
          archaeological LiDAR discovery below to inspect bare-earth relief:
        </div>
      )}

      {/* Curated Archaeological Findings Discovered via LiDAR */}
      <div className="space-y-1">
        <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
          LiDAR Archaeological Discoveries ({LIDAR_ARCHAEOLOGY_SITES.length})
        </div>
        <div className="max-h-36 overflow-y-auto drawer-scroll grid grid-cols-1 gap-1 pr-0.5">
          {LIDAR_ARCHAEOLOGY_SITES.map((site) => {
            const isSel = activeSite?.id === site.id;
            return (
              <button
                key={site.id}
                type="button"
                onClick={(e) => {
                  onSelectSite(site.id);
                  (e.currentTarget as HTMLElement).blur();
                }}
                className={`text-left px-2 py-1 rounded border transition-colors cursor-pointer ${
                  isSel
                    ? 'bg-teal-500/25 border-teal-400 text-teal-50'
                    : 'bg-slate-900/80 border-slate-700/60 text-slate-200 hover:border-teal-400/60'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-medium text-[10.5px] truncate">❖ {site.name}</span>
                  <span className="text-[9.5px] font-mono-tabular text-teal-300 shrink-0">
                    {site.surveyYear}
                  </span>
                </div>
                <div className="text-[9.5px] text-slate-400 truncate">{site.region}</div>
              </button>
            );
          })}
        </div>
      </div>
        </>
      )}
    </div>
  );
};
