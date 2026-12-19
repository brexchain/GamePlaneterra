import React from 'react';
import {
  Compass,
  Landmark,
  MapPin,
  PawPrint,
  Plane,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import { GeoInfoCardData } from '../data/worldGeography';
import { getCountryFlagDataUrl } from '../engine/antarcticaFlags';

interface GeoInfoCardProps {
  info: GeoInfoCardData;
  onClose: () => void;
  onFlyHere: (lat: number, lon: number, title: string) => void;
}

export const GeoInfoCard: React.FC<GeoInfoCardProps> = ({
  info,
  onClose,
  onFlyHere,
}) => {
  const accentBorder =
    info.kind === 'city'
      ? 'border-pink-400/60'
      : info.kind === 'river'
        ? 'border-cyan-400/60'
        : info.kind === 'wildlife'
          ? 'border-sky-300/65'
          : 'border-amber-400/60';

  const kindLabel =
    info.kind === 'city'
      ? 'City Guide'
      : info.kind === 'river'
        ? 'World River'
        : info.kind === 'wildlife'
          ? 'Wildlife Zone'
          : 'Mountain Peak';

  const flagSrc = getCountryFlagDataUrl(info.country ?? info.flag);

  return (
    <aside
      role="dialog"
      aria-label={`${info.title} geography details`}
      onPointerDown={(e) => e.stopPropagation()}
      className={`pointer-events-auto fixed bottom-3 left-1/2 -translate-x-1/2 sm:left-auto sm:right-3 sm:translate-x-0 sm:bottom-auto sm:top-20 z-50 w-[94vw] max-w-[350px] bg-[#081022]/96 border ${accentBorder} rounded-2xl shadow-2xl p-3.5 text-slate-100 max-h-[72vh] overflow-y-auto drawer-scroll`}
    >
      {/* Header with Flag */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          {flagSrc ? (
            <img
              src={flagSrc}
              alt={`${info.country ?? info.title} flag`}
              className="w-10 h-7 rounded-md object-cover border border-white/35 shadow shrink-0 mt-0.5"
            />
          ) : (
            <span className="text-3xl leading-none shrink-0 mt-0.5" aria-hidden="true">
              {info.flag}
            </span>
          )}
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1">
              <Compass className="w-3 h-3" />
              <span>{kindLabel}</span>
              {info.kind === 'wildlife' && <span aria-hidden="true">🐧</span>}
            </div>
            <h3 className="text-base font-extrabold text-white leading-tight truncate">
              {info.title}
            </h3>
            <p className="text-[11px] text-slate-300 truncate">
              {info.subtitle} · <span className="font-mono-tabular text-amber-200">{info.metricLabel}: {info.metricValue}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close geography card"
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Info Blocks */}
      <div className="mt-3 space-y-2 text-[11.5px] leading-snug">
        {info.favoriteFood && (
          <div className="rounded-xl bg-amber-500/12 border border-amber-400/35 px-2.5 py-2 flex items-start gap-2">
            <Utensils className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wide text-amber-300">
                Favorite Local Street Food
              </div>
              <div className="text-slate-100 font-semibold">{info.favoriteFood}</div>
            </div>
          </div>
        )}

        <div className="rounded-xl bg-cyan-500/10 border border-cyan-400/30 px-2.5 py-2 flex items-start gap-2">
          <Landmark className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wide text-cyan-300">
              Most Famous Site
            </div>
            <div className="text-slate-100 font-medium">{info.famousSite}</div>
            {info.knownFor && (
              <div className="text-slate-300 text-[10.5px] mt-0.5">{info.knownFor}</div>
            )}
          </div>
        </div>

        <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 px-2.5 py-2 flex items-start gap-2">
          <PawPrint className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wide text-emerald-300">
              Unique Animals &amp; Nature
            </div>
            <div className="text-slate-100 font-medium">{info.animals}</div>
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/90 border border-slate-700/70 px-2.5 py-2 flex items-start gap-2">
          <Sparkles className="w-4 h-4 text-pink-300 shrink-0 mt-0.5" />
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wide text-pink-300">
              Did You Know?
            </div>
            <div className="text-slate-200">{info.funFact}</div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onFlyHere(info.lat, info.lon, info.title)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:brightness-110 text-slate-950 text-xs font-extrabold cursor-pointer"
        >
          <Plane className="w-3.5 h-3.5" />
          <span>Fly Over {info.title.split('·')[0].trim()}</span>
        </button>
        <button
          type="button"
          onClick={onClose}
          className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
        >
          <MapPin className="w-3.5 h-3.5" />
          <span>Keep Looking</span>
        </button>
      </div>
    </aside>
  );
};
