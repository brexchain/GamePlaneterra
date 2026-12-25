import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Cloud,
  Compass,
  ExternalLink,
  Globe2,
  Images,
  Landmark,
  MapPin,
  PawPrint,
  Plane,
  RefreshCw,
  Sparkles,
  Utensils,
  Video,
  Wind,
  X,
} from 'lucide-react';
import { GeoInfoCardData } from '../data/worldGeography';
import { getCountryFlagDataUrl } from '../engine/antarcticaFlags';
import { fetchPointLiveWeather } from '../engine/weatherData';
import { WeatherStationLive } from '../types/earth';

interface GeoInfoCardProps {
  info: GeoInfoCardData;
  onClose: () => void;
  onFlyHere: (lat: number, lon: number, title: string) => void;
  onOpenVisionDome?: (station: 'puntaArenas' | 'unionGlacier') => void;
}

export const GeoInfoCard: React.FC<GeoInfoCardProps> = ({
  info,
  onClose,
  onFlyHere,
  onOpenVisionDome,
}) => {
  const isPeak = info.kind === 'peak';
  const [camNonce, setCamNonce] = useState(0);
  const [camLoaded, setCamLoaded] = useState(false);
  const [camFailed, setCamFailed] = useState(false);
  const [wx, setWx] = useState<WeatherStationLive | null>(null);
  const [wxLoading, setWxLoading] = useState(false);
  const [wxError, setWxError] = useState<string | null>(null);
  const [wxRefreshKey, setWxRefreshKey] = useState(0);
  const activeIdRef = useRef(info.id);
  activeIdRef.current = info.id;

  useEffect(() => {
    setCamLoaded(false);
    setCamFailed(false);
    setCamNonce((n) => n + 1);
  }, [info.id]);

  useEffect(() => {
    if (!isPeak) {
      setWx(null);
      setWxLoading(false);
      setWxError(null);
      return;
    }
    let cancelled = false;
    setWxLoading(true);
    setWxError(null);
    const idAtStart = info.id;
    fetchPointLiveWeather(info.id, info.title, info.subtitle, info.lat, info.lon)
      .then((res) => {
        if (cancelled || activeIdRef.current !== idAtStart) return;
        setWx(res);
        setWxLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled || activeIdRef.current !== idAtStart) return;
        setWx(null);
        setWxError(err instanceof Error ? err.message : 'Weather unavailable');
        setWxLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isPeak, info.id, info.title, info.subtitle, info.lat, info.lon, wxRefreshKey]);

  const previewSrc = useMemo(() => {
    if (!isPeak || info.webcamType !== 'liveSnapshot' || !info.webcamPreviewUrl) return null;
    const sep = info.webcamPreviewUrl.includes('?') ? '&' : '?';
    return `${info.webcamPreviewUrl}${sep}t=${camNonce}`;
  }, [isPeak, info.webcamType, info.webcamPreviewUrl, camNonce]);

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
      className={`pointer-events-auto fixed bottom-3 left-1/2 -translate-x-1/2 sm:left-auto sm:right-3 sm:translate-x-0 sm:bottom-auto sm:top-20 z-50 w-[94vw] max-w-[360px] bg-[#081022]/96 border ${accentBorder} rounded-2xl shadow-2xl p-3.5 text-slate-100 max-h-[78vh] overflow-y-auto drawer-scroll`}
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

      {/* Live Peak Feed & Weather */}
      {isPeak && (
        <div className="mt-3 space-y-2">
          {/* Live snapshot preview when direct free feed exists */}
          {previewSrc ? (
            <div className="rounded-xl bg-slate-950/90 border border-amber-400/35 overflow-hidden">
              <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-slate-800/80 bg-slate-900/80">
                <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  <Video className="w-3 h-3" />
                  <span>Live Summit Feed</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCamLoaded(false);
                    setCamFailed(false);
                    setCamNonce((n) => n + 1);
                  }}
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-200 hover:text-cyan-200 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Refresh Frame</span>
                </button>
              </div>
              <div className="relative aspect-video bg-slate-950 flex items-center justify-center">
                {!camFailed ? (
                  <>
                    {!camLoaded && (
                      <div className="text-[11px] text-slate-400">Loading live camera frame…</div>
                    )}
                    <img
                      key={previewSrc}
                      src={previewSrc}
                      alt={`${info.title} live webcam snapshot`}
                      referrerPolicy="no-referrer"
                      onLoad={() => setCamLoaded(true)}
                      onError={() => setCamFailed(true)}
                      className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-200 ${camLoaded ? 'opacity-100' : 'opacity-0'}`}
                    />
                  </>
                ) : (
                  <div className="px-3 text-center text-[11px] text-slate-300 space-y-1">
                    <Camera className="w-5 h-5 mx-auto text-slate-500" />
                    <div className="font-semibold text-slate-200">Live snapshot temporarily unavailable</div>
                    <div className="text-[10px] text-slate-400">
                      Local night, weather, or browser image blocking may hide the direct frame. Use the portal link below.
                    </div>
                  </div>
                )}
              </div>
              {info.liveNote && (
                <div className="px-2.5 py-1.5 text-[10px] text-slate-300 border-t border-slate-800/80">
                  {info.liveNote}
                </div>
              )}
            </div>
          ) : info.liveNote ? (
            <div className="rounded-xl bg-slate-900/85 border border-slate-700/70 px-2.5 py-2 flex items-start gap-2 text-[10.5px]">
              <Camera className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
              <div>
                <div className="text-[9.5px] font-bold uppercase tracking-wider text-amber-300">
                  {info.webcamType === 'portal' ? 'Regional / Seasonal Feed' : 'Webcam Availability'}
                </div>
                <div className="text-slate-300 leading-snug">{info.liveNote}</div>
              </div>
            </div>
          ) : null}

          {/* Live Open-Meteo weather strip */}
          <div className="rounded-xl bg-slate-900/85 border border-cyan-400/25 px-2.5 py-2">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                <Cloud className="w-3 h-3" />
                <span>Live Summit Weather</span>
              </div>
              <button
                type="button"
                onClick={() => setWxRefreshKey((k) => k + 1)}
                aria-label="Refresh summit weather"
                className="p-0.5 text-slate-300 hover:text-cyan-200 cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${wxLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
            {wxLoading && !wx ? (
              <div className="text-[11px] text-slate-400 mt-1">Fetching live model telemetry…</div>
            ) : wxError ? (
              <div className="text-[11px] text-rose-300 mt-1">{wxError}</div>
            ) : wx ? (
              <div className="mt-1 flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
                <span className="text-white font-bold">{wx.tempC.toFixed(1)}°C</span>
                <span className="inline-flex items-center gap-1 text-slate-200">
                  <Wind className="w-3 h-3 text-cyan-300" />
                  {Math.round(wx.windKmh)} km/h
                </span>
                <span className="text-slate-300 truncate">{wx.wmoLabel}</span>
              </div>
            ) : null}
          </div>

        </div>
      )}

      {/* Direct webcam, panorama, photos & Wikipedia links (all card types) */}
      {(info.webcamUrl || info.secondaryWebcamUrl || info.photoGalleryUrl || info.wikipediaUrl) && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {info.webcamUrl && (
            <a
              href={info.webcamUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-[10.5px] font-semibold"
            >
              <Video className="w-3 h-3" />
              <span>{info.webcamLabel ?? 'Direct 360° Panorama'}</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
          )}
          {info.secondaryWebcamUrl && (
            <a
              href={info.secondaryWebcamUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-slate-100 text-[10.5px] font-semibold"
            >
              <Camera className="w-3 h-3" />
              <span>{info.secondaryWebcamLabel ?? 'More Cams'}</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
          )}
          {info.photoGalleryUrl && (
            <a
              href={info.photoGalleryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-cyan-200 text-[10.5px] font-semibold"
            >
              <Images className="w-3 h-3" />
              <span>Photos</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
          )}
          {info.wikipediaUrl && (
            <a
              href={info.wikipediaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-slate-200 text-[10.5px] font-semibold"
            >
              <Globe2 className="w-3 h-3" />
              <span>Wikipedia</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
          )}
        </div>
      )}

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

        {info.externalLinks && info.externalLinks.length > 0 && (
          <div className="rounded-xl bg-sky-950/55 border border-sky-400/35 px-2.5 py-2 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                {info.id === 'punta-arenas' ? (
                  <Plane className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Video className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>
                  {info.id === 'punta-arenas'
                    ? 'Live Sun Cams & Explore Antarctica'
                    : 'Direct 360° Panoramas & Links'}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
              {info.externalLinks.map((lnk) => (
                <a
                  key={lnk.url}
                  href={lnk.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700/70 hover:border-sky-400/60 text-[10.5px] font-semibold text-sky-100 transition-colors"
                >
                  <span className="truncate">{lnk.label}</span>
                  <ExternalLink className="w-3 h-3 text-sky-300 shrink-0" />
                </a>
              ))}
            </div>
            {info.id === 'punta-arenas' && onOpenVisionDome && (
              <div className="pt-1 flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onOpenVisionDome('puntaArenas');
                    onClose();
                  }}
                  className="flex-1 px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-[10px] font-semibold text-amber-200 cursor-pointer"
                >
                  Punta Arenas Vision Dome
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenVisionDome('unionGlacier');
                    onClose();
                  }}
                  className="flex-1 px-2 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-[10px] font-semibold text-cyan-200 cursor-pointer"
                >
                  Union Glacier Dome
                </button>
              </div>
            )}
          </div>
        )}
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
