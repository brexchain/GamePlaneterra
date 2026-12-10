import React, { useState } from 'react';
import {
  Activity,
  CalendarClock,
  ExternalLink,
  Flame,
  Globe2,
  MapPin,
  Maximize2,
  Minus,
  Move,
  Waves,
  X,
} from 'lucide-react';
import { useDraggablePanel } from '../hooks/useDraggablePanel';
import { DisasterEvent } from '../types/earth';

interface DisasterDetailCardProps {
  event: DisasterEvent;
  globeMode: boolean;
  rightDockOpen?: boolean;
  onClose: () => void;
  onFocusEvent: (id: string) => void;
  onToggleGlobe: () => void;
}

export const DisasterDetailCard: React.FC<DisasterDetailCardProps> = ({
  event,
  globeMode,
  rightDockOpen = true,
  onClose,
  onFocusEvent,
  onToggleGlobe,
}) => {
  const isQuake = event.kind === 'earthquake';
  const [minimized, setMinimized] = useState(false);
  const { setPanelRef, dragStyle, isDragging, dragHandleProps } = useDraggablePanel();

  return (
    <aside
      ref={setPanelRef}
      style={dragStyle}
      aria-label="Selected Earthquake or Volcano Details"
      className={`fixed top-[96px] z-20 w-[min(316px,calc(100vw-16px))] bg-[#0a101d]/88 backdrop-blur-md border rounded-xl p-3 shadow-2xl pointer-events-auto space-y-2 text-xs transition-[right] duration-150 ${
        isQuake ? 'border-amber-400/50' : 'border-orange-500/50'
      } ${rightDockOpen ? 'right-2 md:right-[296px]' : 'right-2 md:right-3'} ${
        isDragging ? 'ring-1 ring-amber-400/75' : ''
      }`}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div
        {...dragHandleProps}
        className="flex items-start justify-between gap-2 cursor-grab active:cursor-grabbing select-none"
      >
        <div className="min-w-0">
          <div
            className={`inline-flex items-center gap-1.5 text-[10.5px] uppercase tracking-wider font-semibold ${
              isQuake ? 'text-amber-300' : 'text-orange-300'
            }`}
          >
            <Move className="w-3 h-3 text-slate-400 shrink-0" />
            {isQuake ? (
              <Activity className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Flame className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>
              {isQuake ? 'Seismic Event Symbol ◆' : 'Volcanic Vent Symbol ▲'}
              {event.ringOfFire ? ' · Ring of Fire' : ''}
            </span>
          </div>
          <h3 className="text-sm font-bold text-slate-100 leading-snug mt-0.5">
            {event.title}
          </h3>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            title={minimized ? 'Expand Disaster Card' : 'Minimize Disaster Card'}
            aria-label={minimized ? 'Expand Disaster Card' : 'Minimize Disaster Card'}
            onClick={() => setMinimized((prev) => !prev)}
            className="p-1 rounded-md bg-slate-800/85 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer transition-colors"
          >
            {minimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            title="Close Disaster Detail Card"
            aria-label="Close Disaster Detail Card"
            onClick={onClose}
            className="p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!minimized && (
        <>
      {/* Key Metrics */}
      <div className="grid grid-cols-2 gap-1.5 bg-slate-900/80 border border-slate-700/60 rounded-lg p-2 font-mono-tabular text-[11px]">
        <div>
          <div className="font-sans text-[10px] text-slate-400">
            {isQuake ? 'Magnitude' : 'Summit Elevation'}
          </div>
          <div className={`font-bold ${isQuake ? 'text-amber-300' : 'text-orange-300'}`}>
            {isQuake
              ? `M${(event.magnitude ?? 0).toFixed(1)} Mw`
              : `${(event.elevationM ?? 0).toLocaleString('en-US')} m`}
          </div>
        </div>
        <div>
          <div className="font-sans text-[10px] text-slate-400">
            {isQuake ? 'Focal Depth' : 'Tectonic Zone'}
          </div>
          <div className="text-slate-100">
            {isQuake
              ? `${event.depthKm ?? 10} km`
              : event.ringOfFire
                ? 'Circum-Pacific'
                : 'Intraplate / Ridge'}
          </div>
        </div>
        <div className="col-span-2 pt-0.5 border-t border-slate-700/40 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-sky-200 font-sans">
            <CalendarClock className="w-3 h-3 text-amber-300 shrink-0" />
            <span>{event.dateLabel}</span>
          </span>
        </div>
        <div className="col-span-2 flex items-center justify-between gap-2 text-[10.5px] text-slate-300">
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="w-3 h-3 text-emerald-300 shrink-0" />
            <span className="truncate">{event.place}</span>
          </span>
          <span className="shrink-0 text-slate-400">
            {event.lat.toFixed(2)}°, {event.lon.toFixed(2)}°
          </span>
        </div>
      </div>

      {event.tsunami && (
        <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-sky-950/70 border border-sky-400/50 text-sky-200 text-[10.5px]">
          <Waves className="w-3.5 h-3.5 text-sky-300 shrink-0" />
          <span>Tsunami monitoring triggered by USGS feed</span>
        </div>
      )}

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onFocusEvent(event.id)}
          className="flex-1 py-1.5 px-2 rounded-md bg-amber-500/20 border border-amber-400/60 text-amber-100 hover:bg-amber-500/30 font-semibold cursor-pointer"
        >
          Center Camera
        </button>
        <button
          type="button"
          onClick={onToggleGlobe}
          className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-md border font-semibold cursor-pointer ${
            globeMode
              ? 'bg-indigo-600/85 border-indigo-400 text-white'
              : 'bg-slate-800/80 border-slate-600/50 text-slate-100 hover:border-sky-400'
          }`}
        >
          <Globe2 className="w-3.5 h-3.5" />
          {globeMode ? 'Earth plane view' : 'Globus view'}
        </button>
        {event.url && (
          <a
            href={event.url}
            target="_blank"
            rel="noopener noreferrer"
            title="View full USGS event report"
            className="p-1.5 rounded-md bg-slate-800/80 border border-slate-600/50 text-sky-300 hover:border-sky-400"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
        </>
      )}
    </aside>
  );
};
