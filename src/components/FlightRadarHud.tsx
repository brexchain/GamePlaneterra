import React from 'react';
import { Crosshair, Plane, RefreshCw, Route, X } from 'lucide-react';
import type { FlightRadarMode, FlightRadarPlane, FlightRadarSnapshot } from '../types/earth';

interface FlightRadarHudProps {
  radar: FlightRadarSnapshot;
  exaggeration: number;
  onSetMode: (mode: FlightRadarMode) => void;
  onRefresh: () => void;
  onToggleTrails: (show: boolean) => void;
  onFocusPlane: (plane: FlightRadarPlane) => void;
  onClearSelection: () => void;
  onClose: () => void;
}

export const FlightRadarHud: React.FC<FlightRadarHudProps> = ({
  radar,
  exaggeration,
  onSetMode,
  onRefresh,
  onToggleTrails,
  onFocusPlane,
  onClearSelection,
  onClose,
}) => {
  if (!radar.enabled) return null;

  const sel = radar.selectedPlane;
  const updatedLabel = radar.updatedAt
    ? new Date(radar.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : null;

  return (
    <div
      data-testid="flight-radar-hud"
      className="fixed top-[88px] left-2 sm:top-auto sm:bottom-20 sm:left-2 z-20 w-[min(242px,calc(100vw-116px))] sm:w-[312px] rounded-xl border border-yellow-400/40 bg-slate-950/90 text-slate-100 shadow-2xl backdrop-blur-md"
    >
      {/* Header row */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-2.5 py-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-yellow-400 text-slate-950 shadow">
            <Plane className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[11px] font-bold tracking-wide text-yellow-300">
              Flight Radar
            </div>
            <div className="truncate text-[10px] text-slate-400">
              {radar.loading
                ? 'Loading ADS-B…'
                : `${radar.count.toLocaleString()} airborne · ${radar.sourceLabel}`}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Close Flight Radar"
          aria-label="Close Flight Radar"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-red-600/85 text-white transition hover:bg-red-500"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Controls row */}
      <div className="flex flex-wrap items-center gap-1.5 px-2.5 py-2">
        <div className="inline-flex rounded-lg border border-white/10 bg-slate-900/90 p-0.5">
          <button
            type="button"
            data-testid="radar-mode-live"
            onClick={() => onSetMode('live')}
            className={`rounded-md px-2 py-1 text-[10px] font-semibold transition ${
              radar.mode === 'live'
                ? 'bg-yellow-400 text-slate-950 shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Live ADS-B
          </button>
          <button
            type="button"
            data-testid="radar-mode-day24"
            onClick={() => onSetMode('day24')}
            className={`rounded-md px-2 py-1 text-[10px] font-semibold transition ${
              radar.mode === 'day24'
                ? 'bg-yellow-400 text-slate-950 shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            24h Day
          </button>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={radar.loading}
          title="Refresh live ADS-B aircraft"
          className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-slate-800/80 px-2 py-1 text-[10px] font-medium text-slate-200 transition hover:bg-slate-700 disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${radar.loading ? 'animate-spin' : ''}`} />
          Sync
        </button>

        <button
          type="button"
          onClick={() => onToggleTrails(!radar.showTrails)}
          title="Toggle wake trails"
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-medium transition ${
            radar.showTrails
              ? 'border-yellow-400/50 bg-yellow-400/20 text-yellow-200'
              : 'border-white/15 bg-slate-800/80 text-slate-300 hover:bg-slate-700'
          }`}
        >
          <Route className="h-3 w-3" />
          Trails
        </button>
      </div>

      {/* Mode info & optional error notice */}
      <div className="px-2.5 pb-2 text-[10px] text-slate-400">
        {radar.error ? (
          <div className="rounded-md border border-amber-400/30 bg-amber-500/10 px-2 py-1 text-amber-200">
            {radar.error}
          </div>
        ) : radar.mode === 'live' ? (
          <span>
            {radar.sourceLabel.toLowerCase().includes('global')
              ? 'Global live coverage'
              : `${radar.hubsTotal} hubs (${radar.hubsOk}/${radar.hubsTotal} online)`}
            {updatedLabel ? ` · ${updatedLabel}` : ''} · {Math.round(exaggeration)}× True Alt (Globe→Flat)
          </span>
        ) : (
          <span>
            {radar.totalDailyFlights.toLocaleString()} flights · {Math.round(exaggeration)}× True Alt (Globe→Flat)
          </span>
        )}
      </div>

      {/* Selected plane card */}
      {sel && (
        <div className="border-t border-yellow-400/25 bg-slate-900/95 px-2.5 py-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-xs font-bold text-yellow-300">
                  {sel.callsign}
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                    sel.isLive
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-sky-500/20 text-sky-300'
                  }`}
                >
                  {sel.isLive ? 'Live' : '24h Sim'}
                </span>
                {Math.abs(sel.lat) >= 66.5 && (
                  <span className="rounded px-1.5 py-0.5 text-[9px] font-bold uppercase bg-cyan-500/20 text-cyan-200">
                    Polar
                  </span>
                )}
              </div>
              <div className="truncate text-[10px] text-slate-300">
                {sel.origin && sel.dest ? `${sel.origin} → ${sel.dest} · ` : ''}
                {sel.typeCode || 'Aircraft'}
                {sel.reg ? ` · ${sel.reg}` : ''}
                {sel.hex ? ` · ${sel.hex.toUpperCase()}` : ''}
              </div>
              {sel.desc && (
                <div className="truncate text-[9px] text-slate-400">{sel.desc}</div>
              )}
            </div>
            <button
              type="button"
              onClick={onClearSelection}
              aria-label="Clear selected plane"
              className="rounded p-0.5 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-1.5 grid grid-cols-3 gap-1 text-[10px]">
            <div className="rounded bg-black/35 px-1.5 py-1">
              <div className="text-[9px] text-slate-400">ALT</div>
              <div className="font-semibold text-slate-100">
                {sel.altFt.toLocaleString()} ft
              </div>
              <div className="text-[9px] text-slate-500">
                {Math.round(sel.altFt * 0.3048).toLocaleString()} m
              </div>
            </div>
            <div className="rounded bg-black/35 px-1.5 py-1">
              <div className="text-[9px] text-slate-400">SPD</div>
              <div className="font-semibold text-slate-100">{sel.speedKt} kt</div>
              <div className="text-[9px] text-slate-500">
                {Math.round(sel.speedKt * 1.852)} km/h
              </div>
            </div>
            <div className="rounded bg-black/35 px-1.5 py-1">
              <div className="text-[9px] text-slate-400">HDG</div>
              <div className="font-semibold text-slate-100">
                {Math.round(sel.headingDeg)}°
              </div>
              <div className="text-[9px] text-slate-500">
                SQK {sel.squawk || '—'}
              </div>
            </div>
          </div>

          <div className="mt-1.5 flex items-center justify-between gap-2 text-[9px] text-slate-400">
            <span>
              {sel.lat.toFixed(2)}°, {sel.lon.toFixed(2)}°
            </span>
            <button
              type="button"
              onClick={() => onFocusPlane(sel)}
              className="inline-flex items-center gap-1 rounded-md bg-yellow-400 px-2 py-1 text-[10px] font-bold text-slate-950 transition hover:bg-yellow-300"
            >
              <Crosshair className="h-3 w-3" />
              Focus Plane
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
