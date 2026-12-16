import React, { useEffect, useState } from 'react';
import {
  Building2,
  Database,
  KeyRound,
  Layers,
  Maximize2,
  Minus,
  Scale,
  X,
} from 'lucide-react';
import { LIDAR_ARCHAEOLOGY_SITES } from '../data/lidarSites';

interface ImpressumModalProps {
  open: boolean;
  onClose: () => void;
}

type ImpressumTab = 'impressum' | 'sources' | 'credentials';

export const ImpressumModal: React.FC<ImpressumModalProps> = ({ open, onClose }) => {
  const [tab, setTab] = useState<ImpressumTab>('impressum');
  const [minimized, setMinimized] = useState(false);

  useEffect(() => {
    if (!open) {
      setMinimized(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="impressum-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4 pointer-events-auto"
      onClick={onClose}
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] flex flex-col bg-[#0a1120]/95 border border-slate-400/25 rounded-2xl shadow-2xl text-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-400/15 bg-slate-900/60 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Scale className="w-4 h-4 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <h2
                id="impressum-modal-title"
                className="text-sm font-bold text-slate-100 truncate"
              >
                Impressum, Data Sources &amp; Credentials
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Earth Disk – Elevation, Trenches, Sun &amp; Moon
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              title={minimized ? 'Expand Impressum' : 'Minimize Impressum'}
              aria-label={minimized ? 'Expand Impressum modal' : 'Minimize Impressum modal'}
              onClick={() => setMinimized((p) => !p)}
              className="p-1.5 rounded-lg bg-slate-800/80 border border-slate-600/50 text-slate-200 hover:text-white hover:border-slate-400 cursor-pointer"
            >
              {minimized ? (
                <Maximize2 className="w-4 h-4 text-sky-300" />
              ) : (
                <Minus className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              aria-label="Close Impressum modal"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {!minimized && (
        <>
        {/* Section Tabs */}
        <div className="grid grid-cols-3 gap-1.5 px-5 py-2 border-b border-slate-400/15 bg-slate-900/40 shrink-0 text-xs">
          <button
            type="button"
            onClick={() => setTab('impressum')}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg border font-semibold cursor-pointer transition-colors ${
              tab === 'impressum'
                ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                : 'bg-slate-800/60 border-transparent text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Building2 className="w-3.5 h-3.5 shrink-0" />
            Impressum
          </button>
          <button
            type="button"
            onClick={() => setTab('sources')}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg border font-semibold cursor-pointer transition-colors ${
              tab === 'sources'
                ? 'bg-sky-500/25 border-sky-400/70 text-sky-100'
                : 'bg-slate-800/60 border-transparent text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Database className="w-3.5 h-3.5 shrink-0" />
            Data Sources
          </button>
          <button
            type="button"
            onClick={() => setTab('credentials')}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg border font-semibold cursor-pointer transition-colors ${
              tab === 'credentials'
                ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200'
                : 'bg-slate-800/60 border-transparent text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5 shrink-0" />
            Credentials &amp; Licenses
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto drawer-scroll px-5 py-4 space-y-4 text-xs leading-relaxed">
          {tab === 'impressum' && (
            <>
              <section className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/35 space-y-1.5">
                <div className="font-semibold text-amber-200">
                  Operator Information (Placeholder)
                </div>
                <p className="text-[11px] text-slate-300">
                  Replace the bracketed fields below in{' '}
                  <code className="text-amber-200 font-mono-tabular">
                    src/components/ImpressumModal.tsx
                  </code>{' '}
                  with your legal operator details before publishing publicly.
                </p>
              </section>

              <section className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-700/60 space-y-2">
                <h3 className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">
                  Responsible Operator / Legal Notice
                </h3>
                <dl className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-y-1.5 gap-x-3 text-[11.5px]">
                  <dt className="text-slate-400">Application</dt>
                  <dd className="text-slate-100 font-medium">
                    Earth Disk – Elevation, Trenches, Sun &amp; Moon
                  </dd>
                  <dt className="text-slate-400">Operator / Entity</dt>
                  <dd className="text-slate-200">[Full Name or Organization Name]</dd>
                  <dt className="text-slate-400">Address</dt>
                  <dd className="text-slate-200">[Street &amp; Number, Postal Code, City, Country]</dd>
                  <dt className="text-slate-400">Contact Email</dt>
                  <dd className="text-slate-200">[contact@example.com]</dd>
                  <dt className="text-slate-400">Website / Repo</dt>
                  <dd className="text-slate-200">[https://example.com]</dd>
                </dl>
              </section>

              <section className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-700/50 space-y-1.5">
                <h3 className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">
                  Scientific &amp; Educational Disclaimer
                </h3>
                <p className="text-[11px] text-slate-300">
                  This interactive 3D visualization is intended for educational, exploratory, and
                  visual inspection purposes only. Astronomical positions, magnetic coil models,
                  seasonal snow approximations, and DEM relief renders must not be used for
                  navigation, aviation, maritime routing, or precision surveying.
                </p>
              </section>
            </>
          )}

          {tab === 'sources' && (
            <>
              <section className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-700/60 space-y-2">
                <div className="flex items-center gap-1.5 font-semibold text-sky-300">
                  <Database className="w-3.5 h-3.5 shrink-0" />
                  1. Global Elevation &amp; Bathymetry Tiles (Runtime Network Fetch)
                </div>
                <p className="text-[11px] text-slate-300">
                  Global terrain (zoom <code className="font-mono-tabular text-sky-200">z=4</code>,
                  256 PNG tiles) and local LiDAR X-Ray inspection tiles (zoom{' '}
                  <code className="font-mono-tabular text-sky-200">z=11</code>, ~76 m/px at equator)
                  are fetched directly in the browser from the AWS Registry of Open Data bucket{' '}
                  <code className="font-mono-tabular text-sky-200">elevation-tiles-prod</code>{' '}
                  (Mapzen / Tilezen Terrain Tiles, Terrarium RGB encoding):
                </p>
                <div className="text-[10.5px] font-mono-tabular text-slate-300 bg-slate-950/80 border border-slate-700/60 rounded-lg px-2.5 py-1.5 break-all">
                  https://s3.amazonaws.com/elevation-tiles-prod/terrarium/&#123;z&#125;/&#123;x&#125;/&#123;y&#125;.png
                </div>
                <ul className="space-y-1 text-[11px] text-slate-300 pt-1">
                  <li>
                    <span className="font-semibold text-slate-100">ArcticDEM:</span> Terrain DEMs
                    created from DigitalGlobe, Inc., imagery and funded under NSF awards 1043681,
                    1559691, and 1542736.
                  </li>
                  <li>
                    <span className="font-semibold text-slate-100">NOAA ETOPO1:</span> Global Relief
                    Model (Amante, C. and B.W. Eakins, 2009) for ocean bathymetry &amp; trenches.
                  </li>
                  <li>
                    <span className="font-semibold text-slate-100">NASA / NGA SRTM:</span> Shuttle
                    Radar Topography Mission global elevation.
                  </li>
                  <li>
                    <span className="font-semibold text-slate-100">USGS 3DEP / NED / GMTED2010:</span>{' '}
                    U.S. Geological Survey elevation &amp; multi-resolution terrain datasets.
                  </li>
                  <li>
                    <span className="font-semibold text-slate-100">METI / NASA ASTER GDEM</span> &amp;
                    regional open national DEMs aggregated in Mapzen Terrain Tiles.
                  </li>
                </ul>
              </section>

              <section className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-700/60 space-y-2">
                <div className="flex items-center gap-1.5 font-semibold text-teal-300">
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  2. Archaeological LiDAR Discovery Metadata ({LIDAR_ARCHAEOLOGY_SITES.length} Sites)
                </div>
                <p className="text-[11px] text-slate-300">
                  LiDAR X-Ray mode computes a client-side Local Relief Model (LRM) from the public{' '}
                  <code className="font-mono-tabular text-teal-200">z=11</code> Terrarium DEM
                  tiles. Curated site summaries and findings credit the respective survey programs:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-0.5">
                  {LIDAR_ARCHAEOLOGY_SITES.map((site) => (
                    <div
                      key={site.id}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-950/70 border border-slate-700/50"
                    >
                      <div className="font-medium text-[11px] text-slate-100 truncate">
                        ❖ {site.name}
                      </div>
                      <div className="text-[10px] text-teal-300/90 truncate">
                        {site.program} ({site.surveyYear})
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-700/60 space-y-1.5">
                <h3 className="font-semibold text-amber-300">
                  3. Bundled Reference Catalogs &amp; Procedural Models
                </h3>
                <ul className="space-y-1 text-[11px] text-slate-300">
                  <li>
                    <span className="font-semibold text-slate-100">Places, Peaks &amp; Trenches:</span>{' '}
                    Bundled reference coordinates and elevations/depths in{' '}
                    <code className="font-mono-tabular text-slate-200">src/data/places.ts</code>.
                  </li>
                  <li>
                    <span className="font-semibold text-slate-100">Total Eclipses (1919–2034):</span>{' '}
                    Curated 20-event catalog of UTC totality peaks and coordinates in{' '}
                    <code className="font-mono-tabular text-slate-200">src/data/eclipses.ts</code>.
                  </li>
                  <li>
                    <span className="font-semibold text-slate-100">The Kobayashi Map (Jan 1907):</span>{' '}
                    “Was This World Map Made Ten Centuries Ago?” (<em>The Pacific Commercial Advertiser</em>, Jan 9, 1907 &amp; <em>The Hawaiian Gazette</em>, Jan 11, 1907, Honolulu, attributed to Dr. Kobayashi) — 32 outer-ring islands in{' '}
                    <code className="font-mono-tabular text-slate-200">src/data/kobayashiLands.ts</code>.
                  </li>
                  <li>
                    <span className="font-semibold text-slate-100">Client-Side Simulations:</span>{' '}
                    Sun/Moon orbital equations (<code className="font-mono-tabular">astronomy.ts</code>),
                    Biot–Savart / RK4 magnetic field &amp; CERN LHC coil models (
                    <code className="font-mono-tabular">magnetism.ts</code>), GLSL seasonal snow/ice
                    approximation (<code className="font-mono-tabular">EarthEngine.ts</code>), and
                    coffee-cup caustic geometry (<code className="font-mono-tabular">CompassAndLegend.tsx</code>).
                  </li>
                </ul>
              </section>
            </>
          )}

          {tab === 'credentials' && (
            <>
              <section className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-400/35 space-y-1.5">
                <div className="flex items-center gap-1.5 font-semibold text-emerald-200">
                  <KeyRound className="w-3.5 h-3.5 shrink-0" />
                  Runtime API Keys &amp; Authentication Status
                </div>
                <p className="text-[11px] text-slate-200">
                  This application runs completely client-side and requires{' '}
                  <strong>no API keys, user accounts, cookies, or authentication credentials</strong>.
                  All elevation and bathymetry tile requests to AWS Open Data (
                  <code className="font-mono-tabular text-emerald-200">elevation-tiles-prod</code>)
                  and live global weather &amp; cloud requests to Open-Meteo (
                  <code className="font-mono-tabular text-emerald-200">api.open-meteo.com</code>)
                  are unauthenticated public CORS <code className="font-mono-tabular">GET</code>{' '}
                  requests.
                </p>
                <p className="text-[11px] text-slate-400">
                  Note: Repository template files (<code className="font-mono-tabular">.env.example</code>,{' '}
                  <code className="font-mono-tabular">metadata.json</code>,{' '}
                  <code className="font-mono-tabular">package.json</code>) contain unused Gemini /
                  Express scaffolding that is not imported or executed at runtime.
                </p>
              </section>

              <section className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-700/60 space-y-1.5">
                <h3 className="font-semibold text-sky-300">External Fonts &amp; Privacy Notice</h3>
                <p className="text-[11px] text-slate-300">
                  Typography (<code className="font-mono-tabular">Plus Jakarta Sans</code> and{' '}
                  <code className="font-mono-tabular">JetBrains Mono</code>, SIL Open Font License
                  1.1) is loaded from Google Fonts (<code className="font-mono-tabular">fonts.googleapis.com</code>{' '}
                  /{' '}
                  <code className="font-mono-tabular">fonts.gstatic.com</code>). Requesting these
                  stylesheets transmits the visitor&apos;s IP address to Google servers.
                </p>
              </section>

              <section className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-700/60 space-y-1.5">
                <h3 className="font-semibold text-slate-100">Core Open-Source Software Credits</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px]">
                  {[
                    ['React / React DOM', 'MIT License'],
                    ['Three.js', 'MIT License'],
                    ['Lucide React', 'ISC License'],
                    ['Motion', 'MIT License'],
                    ['Tailwind CSS', 'MIT License'],
                    ['Vite', 'MIT License'],
                  ].map(([pkg, lic]) => (
                    <div
                      key={pkg}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-950/70 border border-slate-700/50"
                    >
                      <div className="font-medium text-slate-100">{pkg}</div>
                      <div className="text-[10px] text-slate-400">{lic}</div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-5 py-2.5 border-t border-slate-400/15 bg-slate-900/60 text-[11px] text-slate-400 shrink-0">
          <span>Press Esc or click outside to close</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded-md bg-slate-800 border border-slate-600/60 text-slate-100 hover:border-amber-400/70 font-medium cursor-pointer"
          >
            Close
          </button>
        </div>
        </>
        )}
      </div>
    </div>
  );
};
