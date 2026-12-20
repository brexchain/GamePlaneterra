import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  GripHorizontal,
  Languages,
  ScrollText,
  Sparkles,
  X,
} from 'lucide-react';
import { HISTORICAL_NAMES, HistoricalNameEntry } from '../data/historicalNames';
import { useDraggablePanel } from '../hooks/useDraggablePanel';

interface HistoryNameCardProps {
  entry: HistoricalNameEntry;
  onClose: () => void;
  onSelectEntry: (entry: HistoricalNameEntry) => void;
  onFlyHere: (entry: HistoricalNameEntry) => void;
}

export const HistoryNameCard: React.FC<HistoryNameCardProps> = ({
  entry,
  onClose,
  onSelectEntry,
  onFlyHere,
}) => {
  const { setPanelRef, dragStyle, isDragging, dragHandleProps } = useDraggablePanel();

  const idx = HISTORICAL_NAMES.findIndex((h) => h.id === entry.id);
  const goPrev = () => {
    if (idx < 0) return;
    const prev = HISTORICAL_NAMES[(idx - 1 + HISTORICAL_NAMES.length) % HISTORICAL_NAMES.length];
    onSelectEntry(prev);
  };
  const goNext = () => {
    if (idx < 0) return;
    const next = HISTORICAL_NAMES[(idx + 1) % HISTORICAL_NAMES.length];
    onSelectEntry(next);
  };

  return (
    <aside
      ref={setPanelRef}
      style={dragStyle}
      role="dialog"
      aria-label={`Historical name details for ${entry.modernName}`}
      onPointerDown={(e) => e.stopPropagation()}
      className={`pointer-events-auto fixed bottom-20 left-1/2 -translate-x-1/2 sm:translate-x-0 sm:left-auto sm:right-3 sm:bottom-auto sm:top-28 z-50 w-[94vw] max-w-[380px] max-h-[76vh] flex flex-col bg-[#120e0a]/97 border border-amber-400/55 rounded-2xl shadow-2xl overflow-hidden text-amber-50 ${
        isDragging ? 'ring-1 ring-amber-300/70' : ''
      }`}
    >
      {/* Draggable Archival Header */}
      <div
        {...dragHandleProps}
        className="px-3.5 py-2.5 bg-gradient-to-r from-[#241a0f] to-[#16100a] border-b border-amber-500/35 flex items-start justify-between gap-2 cursor-grab active:cursor-grabbing select-none shrink-0"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300/90">
            <GripHorizontal className="w-3.5 h-3.5 text-amber-400/60 shrink-0" />
            <ScrollText className="w-3 h-3 shrink-0" />
            <span>{entry.kind === 'country' ? 'Historical Country' : 'Antique City Name'}</span>
            <span className="text-amber-500/60">·</span>
            <span className="font-mono-tabular text-amber-200/80">{entry.eraLabel}</span>
          </div>
          <h3 className="mt-0.5 text-lg font-bold font-serif italic text-amber-100 leading-tight">
            {entry.flag} {entry.antiqueName}
          </h3>
          <div className="text-xs text-stone-300 flex items-center gap-1.5 mt-0.5">
            <span className="text-amber-400 font-semibold">→ {entry.modernName}</span>
            <span className="text-stone-500">·</span>
            <span>{entry.region}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close historical name card"
          className="p-1.5 rounded-lg bg-stone-800/90 hover:bg-stone-700 border border-stone-600/60 text-stone-200 cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Story Body */}
      <div className="p-3.5 space-y-2.5 overflow-y-auto drawer-scroll text-[11.5px] leading-relaxed">
        {/* Meaning & Origin Language */}
        <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 px-2.5 py-2 space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
            <Languages className="w-3.5 h-3.5 shrink-0" />
            <span>Origin &amp; Meaning</span>
          </div>
          <div className="text-amber-100 font-semibold">{entry.nameMeaning}</div>
          <div className="text-[10.5px] text-stone-300">{entry.originLanguage}</div>
        </div>

        {/* Full Story */}
        <div className="text-stone-200">{entry.explanation}</div>

        {/* Name Timeline */}
        {entry.timeline && entry.timeline.length > 0 && (
          <div className="rounded-xl bg-stone-950/70 border border-stone-700/70 px-2.5 py-2 space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
              Evolution of the Name
            </div>
            <ol className="space-y-1 border-l border-amber-500/40 pl-2.5">
              {entry.timeline.map((step, i) => (
                <li key={`${step.era}-${i}`} className="flex items-baseline justify-between gap-2 text-[10.5px]">
                  <span className="font-mono-tabular text-amber-300/85 shrink-0">{step.era}</span>
                  <span className="text-stone-100 font-medium text-right">{step.name}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* Fun Fact */}
        <div className="rounded-xl bg-stone-900/90 border border-amber-500/25 px-2.5 py-2 flex items-start gap-2">
          <Sparkles className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
              Historical Note
            </div>
            <div className="text-stone-200 text-[11px] leading-snug">{entry.funFact}</div>
          </div>
        </div>
      </div>

      {/* Footer Navigation */}
      <div className="px-3 py-2 bg-[#16100a] border-t border-amber-500/25 flex items-center justify-between gap-1.5 shrink-0">
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous historical name"
            className="p-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-600/60 text-stone-200 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="text-[10px] font-mono-tabular text-stone-400 px-1">
            {idx >= 0 ? `${idx + 1} / ${HISTORICAL_NAMES.length}` : ''}
          </span>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next historical name"
            className="p-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-600/60 text-stone-200 cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onFlyHere(entry)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-[11px] font-extrabold cursor-pointer transition-colors"
        >
          <Compass className="w-3.5 h-3.5" />
          <span>Focus {entry.modernName}</span>
        </button>
      </div>
    </aside>
  );
};
