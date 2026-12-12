import React, { useEffect, useState } from 'react';
import { Globe2, Maximize2, Minus, Mountain, Trophy, Waves, X } from 'lucide-react';
import {
  CONTINENT_RACE_CHOICES,
  ContinentRaceChoice,
  makeRecordKey,
} from '../data/raceTracks';
import { RaceDifficulty, RaceSnapshot, RaceTrackId } from '../types/earth';

interface ContinentPickerModalProps {
  open: boolean;
  race: RaceSnapshot;
  onClose: () => void;
  onSelectContinent: (trackId: RaceTrackId, subRouteId: string) => void;
}

export const ContinentPickerModal: React.FC<ContinentPickerModalProps> = ({
  open,
  race,
  onClose,
  onSelectContinent,
}) => {
  const [minimized, setMinimized] = useState(false);

  useEffect(() => {
    if (!open) {
      setMinimized(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const diff: RaceDifficulty = race.difficulty || 'standard';

  const pick = (c: ContinentRaceChoice) => {
    onSelectContinent(c.trackId, c.subRouteId);
    onClose();
  };

  if (minimized) {
    return (
      <div
        className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 pointer-events-auto bg-[#070d1b]/95 border border-slate-600/70 rounded-xl px-3 py-2 shadow-2xl flex items-center gap-3 text-slate-100"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <Globe2 className="w-4 h-4 text-emerald-300 shrink-0" />
        <span className="text-xs font-semibold">
          Continent Race Chooser ({CONTINENT_RACE_CHOICES.length} regions)
        </span>
        <button
          type="button"
          onClick={() => setMinimized(false)}
          aria-label="Expand continent chooser"
          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-[11px] font-semibold text-sky-200 cursor-pointer"
        >
          <Maximize2 className="w-3 h-3" />
          <span>Choose</span>
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close continent chooser"
          className="p-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="continent-picker-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] overflow-y-auto bg-[#070d1b]/98 border border-slate-600/60 rounded-2xl shadow-2xl text-slate-100 p-4 sm:p-5"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-700/70">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-slate-900 border border-emerald-500/40 flex items-center justify-center shrink-0 mt-0.5">
              <Globe2 className="w-5 h-5 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <h2
                id="continent-picker-title"
                className="text-base sm:text-lg font-bold text-white tracking-tight"
              >
                Which continent would you like to explore?
              </h2>
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                Pick any continent perimeter race below — including the Zealandia sunken seabed road (-3,000 m, +1 km elevated) around New Zealand to Australia.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              title="Minimize continent chooser"
              aria-label="Minimize continent chooser"
              onClick={() => setMinimized(true)}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-slate-200 cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              type="button"
              title="Close continent chooser"
              aria-label="Close continent chooser"
              onClick={onClose}
              className="p-2 rounded-lg bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 mt-4">
          {CONTINENT_RACE_CHOICES.map((c) => {
            const isCurrent =
              race.active &&
              race.trackId === c.trackId &&
              race.subRouteId === c.subRouteId;
            const recKey = makeRecordKey(c.trackId, c.subRouteId, diff);
            const bestSec = race.recordsByTrack[recKey];

            return (
              <button
                key={c.id}
                type="button"
                onClick={() => pick(c)}
                className={`group relative text-left rounded-xl border p-3 transition-colors cursor-pointer flex flex-col justify-between min-h-[108px] ${
                  isCurrent
                    ? 'bg-emerald-950/55 border-emerald-400 text-white'
                    : 'bg-[#0b1326]/90 border-slate-700/80 hover:border-sky-400 text-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: c.accentColor }}
                      />
                      <span className="text-sm font-bold text-white truncate">
                        {c.continentName}
                      </span>
                    </div>
                    {c.hasSeabedRelief ? (
                      <Waves className="w-4 h-4 text-cyan-300 shrink-0" />
                    ) : c.trackId === 'antarctica-circle' ? (
                      <Mountain className="w-4 h-4 text-pink-300 shrink-0" />
                    ) : null}
                  </div>

                  <p className="text-[11.5px] text-slate-300 mt-1.5 leading-snug line-clamp-2">
                    {c.subtitle}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t border-slate-700/55 text-[10.5px] font-mono-tabular">
                  <span
                    className={
                      c.hasSeabedRelief
                        ? 'text-cyan-300 font-semibold truncate'
                        : 'text-slate-300 truncate'
                    }
                  >
                    {c.lengthKm.toLocaleString('en-US')} km ·{' '}
                    {c.hasSeabedRelief ? '-3,000 m +1 km Seabed' : c.highlightNote.split(' · ')[0]}
                  </span>

                  {isCurrent ? (
                    <span className="text-emerald-300 font-bold shrink-0">Active</span>
                  ) : bestSec !== undefined ? (
                    <span className="inline-flex items-center gap-1 text-amber-300 font-semibold shrink-0">
                      <Trophy className="w-3 h-3" />
                      {bestSec.toFixed(1)}s
                    </span>
                  ) : (
                    <span className="text-sky-300 font-semibold group-hover:text-white shrink-0">
                      Explore →
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
