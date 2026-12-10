import React, { useState } from 'react';
import { Check, Maximize2, Minus, Ruler, Trash2, Undo2, X } from 'lucide-react';
import { RulerState } from '../types/earth';

interface RulerHudProps {
  ruler: RulerState;
  onUndo: () => void;
  onFinishPlacing: () => void;
  onClear: () => void;
}

export const RulerHud: React.FC<RulerHudProps> = ({
  ruler,
  onUndo,
  onFinishPlacing,
  onClear,
}) => {
  const [minimized, setMinimized] = useState(false);

  if (!ruler.active && ruler.points.length === 0) return null;

  const blurOnDone = (e: React.SyntheticEvent<HTMLElement>) => {
    (e.currentTarget as HTMLElement).blur();
  };

  return (
    <div
      className="w-fit max-w-full bg-[#0a1120]/76 backdrop-blur-sm border border-teal-400/35 rounded-xl px-4 py-2 shadow-xl pointer-events-auto"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs">
          <Ruler className="w-4 h-4 text-teal-300 shrink-0" />
          <span className="font-semibold text-teal-100 whitespace-nowrap">
            Distance Ruler
          </span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span className="font-mono-tabular text-slate-200 whitespace-nowrap">
            {ruler.points.length} {ruler.points.length === 1 ? 'point' : 'points'}
          </span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span className="font-mono-tabular font-semibold text-teal-300 whitespace-nowrap">
            Total {ruler.totalKm.toLocaleString('en-US', { maximumFractionDigits: 1 })} km
          </span>
          {ruler.seabedTotalKm !== undefined &&
            ruler.seabedTotalKm > 0 &&
            ruler.minDepthM !== null &&
            ruler.minDepthM !== undefined &&
            ruler.minDepthM < -20 && (
              <>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="font-mono-tabular text-sky-200 whitespace-nowrap">
                  Seabed {ruler.seabedTotalKm.toLocaleString('en-US', { maximumFractionDigits: 1 })} km · Min{' '}
                  {Math.round(ruler.minDepthM).toLocaleString('en-US')} m
                </span>
              </>
            )}
        </div>

        <div className="flex items-center gap-1.5">
          {!minimized && ruler.active && (
            <button
              type="button"
              onClick={(e) => {
                onFinishPlacing();
                blurOnDone(e);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-teal-600/80 text-white border border-teal-400 rounded hover:bg-teal-500 cursor-pointer whitespace-nowrap"
            >
              <Check className="w-3 h-3" />
              Done Placing
            </button>
          )}
          {!minimized && (
            <>
              <button
                type="button"
                disabled={ruler.points.length === 0}
                onClick={(e) => {
                  onUndo();
                  blurOnDone(e);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] bg-slate-800/80 text-slate-200 border border-slate-600/50 rounded hover:border-slate-400 disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <Undo2 className="w-3 h-3" />
                Undo
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onClear();
                  blurOnDone(e);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] bg-rose-950/70 text-rose-200 border border-rose-500/40 rounded hover:bg-rose-900/80 cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3 h-3" />
                Clear
              </button>
            </>
          )}
          <button
            type="button"
            title={minimized ? 'Expand Distance Ruler' : 'Minimize Distance Ruler'}
            aria-label={minimized ? 'Expand Distance Ruler' : 'Minimize Distance Ruler'}
            onClick={(e) => {
              setMinimized((prev) => !prev);
              blurOnDone(e);
            }}
            className="p-1 rounded-md bg-slate-800/85 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer transition-colors"
          >
            {minimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            title="Close Distance Ruler"
            aria-label="Close Distance Ruler"
            onClick={(e) => {
              onClear();
              blurOnDone(e);
            }}
            className="p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!minimized && ruler.segmentsKm.length > 0 && (
        <div className="mt-1.5 pt-1.5 border-t border-slate-400/15 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-mono-tabular text-slate-300">
          {ruler.segmentsKm.map((km, idx) => (
            <span key={idx} className="whitespace-nowrap">
              <span className="text-slate-400">Seg {idx + 1}:</span>{' '}
              {km.toLocaleString('en-US', { maximumFractionDigits: 1 })} km
            </span>
          ))}
        </div>
      )}

      {!minimized && ruler.active && (
        <div className="mt-1 text-[11px] text-teal-200/80">
          Left-click map to add waypoints · Esc or Done Placing to exit ruler mode
        </div>
      )}
    </div>
  );
};
