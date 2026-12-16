import React from 'react';
import { Anchor, Compass, Orbit, Plane, Sun } from 'lucide-react';
import {
  CityPairFlightState,
  FlightSnapshot,
  IssSnapshot,
  YachtSnapshot,
} from '../types/earth';

interface VehicleFrameOverlayProps {
  flight: FlightSnapshot;
  yacht: YachtSnapshot;
  iss: IssSnapshot;
  cityPairFlight?: CityPairFlightState;
  globeMode: boolean;
}

export const VehicleFrameOverlay: React.FC<VehicleFrameOverlayProps> = ({
  flight,
  yacht,
  iss,
  cityPairFlight,
  globeMode,
}) => {
  const customCockpit = Boolean(
    cityPairFlight?.active && cityPairFlight.cameraMode === 'cockpit'
  );
  if (!flight.cockpitView && !customCockpit && !yacht.bowView && !iss.cockpitView) return null;

  if (iss.cockpitView) {
    const hdg = ((Math.round(iss.headingDeg) % 360) + 360) % 360;
    const latStr = `${Math.abs(iss.curLat).toFixed(1)}°${iss.curLat >= 0 ? 'N' : 'S'}`;
    const lonStr = `${Math.abs(iss.curLon).toFixed(1)}°${iss.curLon >= 0 ? 'E' : 'W'}`;
    const anglesDeg = [0, 60, 120, 180, 240, 300];
    const rInner = 172;
    const rOuter = 384;
    const cx = 800;
    const cy = 450;

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 overflow-hidden select-none"
      >
        <svg
          viewBox="0 0 1600 900"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full"
        >
          <defs>
            <radialGradient id="cupolaHullGrad" cx="50%" cy="50%" r="72%">
              <stop offset="56%" stopColor="#0f172a" stopOpacity="0.90" />
              <stop offset="78%" stopColor="#070c16" stopOpacity="0.96" />
              <stop offset="100%" stopColor="#02040a" stopOpacity="0.99" />
            </radialGradient>
            <linearGradient id="cupolaStrutGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#334155" stopOpacity="0.94" />
              <stop offset="50%" stopColor="#1e293b" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#0f172a" stopOpacity="0.96" />
            </linearGradient>
          </defs>

          {/* Outer module bulkhead masking around the large central circular Cupola aperture */}
          <path
            d={`M0,0 L1600,0 L1600,900 L0,900 Z
               M${cx},${cy} m-${rOuter},0 a${rOuter},${rOuter} 0 1,0 ${rOuter * 2},0 a${rOuter},${rOuter} 0 1,0 -${rOuter * 2},0`}
            fill="url(#cupolaHullGrad)"
            fillRule="evenodd"
          />

          {/* 6 Radial Cupola Structural Ribs (6 trapezoidal outer windows around 1 unobstructed circular center window) */}
          {anglesDeg.map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const x1 = cx + Math.cos(rad) * rInner;
            const y1 = cy + Math.sin(rad) * rInner;
            const x2 = cx + Math.cos(rad) * (rOuter + 8);
            const y2 = cy + Math.sin(rad) * (rOuter + 8);
            return (
              <g key={deg}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#0b1120"
                  strokeWidth="22"
                  strokeLinecap="round"
                  opacity="0.94"
                />
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#475569"
                  strokeWidth="3"
                  opacity="0.72"
                />
              </g>
            );
          })}

          {/* Inner circular Nadir Window Ring (keeps center glass completely open) */}
          <circle
            cx={cx}
            cy={cy}
            r={rInner}
            fill="none"
            stroke="url(#cupolaStrutGrad)"
            strokeWidth="18"
            opacity="0.92"
          />
          <circle
            cx={cx}
            cy={cy}
            r={rInner - 9}
            fill="none"
            stroke="#38bdf8"
            strokeWidth="1.4"
            opacity="0.48"
          />
          <circle
            cx={cx}
            cy={cy}
            r={rInner + 9}
            fill="none"
            stroke="#64748b"
            strokeWidth="1.6"
            opacity="0.6"
          />

          {/* Outer Cupola Pressure Bezel + Structural Rivet Ring */}
          <circle
            cx={cx}
            cy={cy}
            r={rOuter}
            fill="none"
            stroke="#1e293b"
            strokeWidth="28"
            opacity="0.96"
          />
          <circle
            cx={cx}
            cy={cy}
            r={rOuter - 14}
            fill="none"
            stroke="#38bdf8"
            strokeWidth="1.6"
            opacity="0.45"
          />
          <circle
            cx={cx}
            cy={cy}
            r={rOuter + 6}
            fill="none"
            stroke="#94a3b8"
            strokeWidth="2"
            strokeDasharray="3 28"
            opacity="0.55"
          />

          {/* Subtle Cupola Optical Nadir Reticle (subtle outer ticks only, center clear) */}
          <g stroke="#22d3ee" strokeWidth="1.3" opacity="0.32" fill="none">
            <line x1={cx - 48} y1={cy} x2={cx - 26} y2={cy} />
            <line x1={cx + 26} y1={cy} x2={cx + 48} y2={cy} />
            <line x1={cx} y1={cy - 48} x2={cx} y2={cy - 26} />
            <line x1={cx} y1={cy + 26} x2={cx} y2={cy + 48} />
          </g>
        </svg>

        {/* Bottom ISS Cupola Telemetry Readout */}
        <div className="fixed bottom-[82px] left-1/2 -translate-x-1/2 flex flex-wrap items-center justify-center gap-3 px-3.5 py-1 rounded-lg bg-[#040914]/92 border border-cyan-400/45 text-[11px] font-mono-tabular text-cyan-100 shadow-lg">
          <span className="inline-flex items-center gap-1 text-cyan-300 font-semibold font-sans">
            <Orbit className="w-3.5 h-3.5" />
            ISS CUPOLA · {globeMode ? '3D GLOBER' : 'FLAT DISK'}
          </span>
          <span className="text-slate-500">|</span>
          <span>
            ALT <strong className="text-cyan-200">{iss.altKm} km</strong>
          </span>
          <span>
            VEL <strong className="text-emerald-300">{iss.speedKmh.toLocaleString('en-US')} km/h</strong>
          </span>
          <span className="inline-flex items-center gap-1">
            <Compass className="w-3 h-3 text-amber-300" />
            <strong className="text-amber-300">{String(hdg).padStart(3, '0')}°</strong>
          </span>
          <span className="hidden sm:inline text-slate-200">
            {latStr}, {lonStr}
          </span>
          <span className="hidden md:inline-flex items-center gap-1 text-slate-300">
            <Sun className={`w-3 h-3 ${iss.isDaylit ? 'text-amber-300' : 'text-slate-500'}`} />
            {iss.isDaylit ? 'Sunlit' : 'Orbital Night'} · Orbit #{iss.orbitCount}
          </span>
        </div>
      </div>
    );
  }

  if (flight.cockpitView || customCockpit) {
    const hdgRaw = customCockpit && cityPairFlight ? cityPairFlight.headingDeg : flight.headingDeg;
    const hdg = ((Math.round(hdgRaw) % 360) + 360) % 360;
    const altM =
      customCockpit && cityPairFlight
        ? Math.round(cityPairFlight.altitudeKm * 1000)
        : Math.round(flight.curAltM);
    const gsKmh =
      customCockpit && cityPairFlight
        ? Math.round(910 * cityPairFlight.speedMult)
        : Math.round(flight.curSpeedKmh);
    const progVal =
      customCockpit && cityPairFlight ? cityPairFlight.progress : flight.progress;
    const pct = (progVal * 100).toFixed(1);
    const legStr =
      customCockpit && cityPairFlight ? cityPairFlight.legLabel : flight.legLabel;

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 overflow-hidden select-none"
      >
        {/* Outer cockpit windshield frame, center post, corner mullions & glareshield */}
        <svg
          viewBox="0 0 1600 900"
          preserveAspectRatio="none"
          className="w-full h-full"
        >
          <defs>
            <linearGradient id="cockpitFrameMetal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#070b14" stopOpacity="0.92" />
              <stop offset="50%" stopColor="#141d2e" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#050810" stopOpacity="0.94" />
            </linearGradient>
            <linearGradient id="glareshieldGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#111827" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#030712" stopOpacity="0.97" />
            </linearGradient>
          </defs>

          {/* Subtle corner vignette framing cockpit glass */}
          <path
            d="M0,0 L1600,0 L1600,900 L0,900 Z
               M135,58 L774,48 L774,742 L95,775 Z
               M826,48 L1465,58 L1505,775 L826,742 Z"
            fill="url(#cockpitFrameMetal)"
            fillRule="evenodd"
            opacity="0.72"
          />

          {/* Top overhead brow & eyebrow window edge */}
          <path
            d="M0,0 L1600,0 L1600,66 L1465,58 L826,48 L800,48 L774,48 L135,58 L0,66 Z"
            fill="url(#cockpitFrameMetal)"
          />
          <line x1="135" y1="58" x2="774" y2="48" stroke="#334155" strokeWidth="2.5" opacity="0.8" />
          <line x1="826" y1="48" x2="1465" y2="58" stroke="#334155" strokeWidth="2.5" opacity="0.8" />

          {/* Center windshield divider post */}
          <path
            d="M774,42 L826,42 L832,764 L768,764 Z"
            fill="url(#cockpitFrameMetal)"
            opacity="0.9"
          />
          <line x1="775" y1="44" x2="769" y2="764" stroke="#475569" strokeWidth="2" opacity="0.7" />
          <line x1="825" y1="44" x2="831" y2="764" stroke="#475569" strokeWidth="2" opacity="0.7" />

          {/* Diagonal port & starboard side mullions */}
          <polygon points="0,35 140,56 102,775 0,800" fill="url(#cockpitFrameMetal)" opacity="0.88" />
          <polygon points="1600,35 1460,56 1498,775 1600,800" fill="url(#cockpitFrameMetal)" opacity="0.88" />
          <line x1="140" y1="56" x2="102" y2="775" stroke="#475569" strokeWidth="2" opacity="0.65" />
          <line x1="1460" y1="56" x2="1498" y2="775" stroke="#475569" strokeWidth="2" opacity="0.65" />

          {/* Curved flight deck glareshield bezel along bottom */}
          <path
            d="M0,788 Q420,730 800,736 Q1180,730 1600,788 L1600,900 L0,900 Z"
            fill="url(#glareshieldGrad)"
            opacity="0.94"
          />
          <path
            d="M80,780 Q440,732 800,738 Q1160,732 1520,780"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="1.5"
            opacity="0.35"
          />

          {/* Minimal translucent HUD pitch ladder & horizon ticks around center (center stays unobstructed) */}
          <g stroke="#38bdf8" strokeWidth="1.4" opacity="0.34" fill="none">
            <line x1="590" y1="450" x2="655" y2="450" />
            <line x1="945" y1="450" x2="1010" y2="450" />
            <line x1="690" y1="382" x2="732" y2="382" />
            <line x1="868" y1="382" x2="910" y2="382" />
            <line x1="690" y1="518" x2="732" y2="518" />
            <line x1="868" y1="518" x2="910" y2="518" />
            <circle cx="800" cy="450" r="3" fill="#38bdf8" opacity="0.55" />
          </g>
        </svg>

        {/* Bottom flight deck avionics strip */}
        <div className="fixed bottom-[82px] left-1/2 -translate-x-1/2 flex flex-wrap items-center justify-center gap-3 px-3.5 py-1 rounded-lg bg-[#050912]/88 border border-sky-400/35 text-[11px] font-mono-tabular text-sky-100 shadow-lg">
          <span className="inline-flex items-center gap-1 text-sky-300 font-semibold font-sans">
            <Plane className="w-3.5 h-3.5" />
            COCKPIT · {globeMode ? '3D GLOBER' : 'FLAT DISK'}
          </span>
          <span className="text-slate-500">|</span>
          <span>
            HDG <strong className="text-amber-300">{String(hdg).padStart(3, '0')}°</strong>
          </span>
          <span>
            ALT <strong className="text-sky-200">{altM.toLocaleString('en-US')} m</strong>
          </span>
          <span>
            GS <strong className="text-emerald-300">{gsKmh} km/h</strong>
          </span>
          <span className="hidden sm:inline text-slate-300">
            {legStr} ({pct}%)
          </span>
        </div>
      </div>
    );
  }

  // Yacht Bow ("Front of Boat") View Frame
  const hdg = ((Math.round(yacht.headingDeg) % 360) + 360) % 360;
  const kts = yacht.curKnots.toFixed(1);
  const sailedNm = Math.round(yacht.sailedNm);
  const totalNm = Math.round(yacht.totalNm);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden select-none"
    >
      <svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="none"
        className="w-full h-full"
      >
        <defs>
          <linearGradient id="bowDeckGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f172a" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#040812" stopOpacity="0.96" />
          </linearGradient>
          <linearGradient id="bowspritCarbon" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#94a3b8" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#1e293b" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#090d16" stopOpacity="0.98" />
          </linearGradient>
        </defs>

        {/* Left & Right forward bow shrouds / forestay cables framing upper view */}
        <line x1="120" y1="0" x2="430" y2="835" stroke="#cbd5e1" strokeWidth="2.5" opacity="0.32" />
        <line x1="1480" y1="0" x2="1170" y2="835" stroke="#cbd5e1" strokeWidth="2.5" opacity="0.32" />

        {/* Stainless steel pulpit bow rails */}
        <path
          d="M180,900 L355,742 L742,670 M1420,900 L1245,742 L858,670"
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="4"
          strokeLinecap="round"
          opacity="0.55"
        />
        <line x1="355" y1="742" x2="380" y2="875" stroke="#cbd5e1" strokeWidth="3.5" opacity="0.5" />
        <line x1="1245" y1="742" x2="1220" y2="875" stroke="#cbd5e1" strokeWidth="3.5" opacity="0.5" />

        {/* Foredeck triangle converging cleanly forward */}
        <polygon
          points="360,900 764,738 836,738 1240,900"
          fill="url(#bowDeckGrad)"
        />
        <line x1="360" y1="900" x2="764" y2="738" stroke="#38bdf8" strokeWidth="2" opacity="0.45" />
        <line x1="1240" y1="900" x2="836" y2="738" stroke="#38bdf8" strokeWidth="2" opacity="0.45" />

        {/* Sleek carbon bowsprit extending forward */}
        <polygon
          points="772,742 794,615 806,615 828,742"
          fill="url(#bowspritCarbon)"
        />
        <circle cx="800" cy="614" r="5" fill="#2dd4bf" opacity="0.8" />

        {/* Subtle sea-horizon compass ticks */}
        <g stroke="#2dd4bf" strokeWidth="1.2" opacity="0.3" fill="none">
          <line x1="650" y1="450" x2="710" y2="450" />
          <line x1="890" y1="450" x2="950" y2="450" />
        </g>
      </svg>

      {/* Marine Bow Readout */}
      <div className="fixed bottom-[82px] left-1/2 -translate-x-1/2 flex flex-wrap items-center justify-center gap-3 px-3.5 py-1 rounded-lg bg-[#050b14]/90 border border-teal-400/40 text-[11px] font-mono-tabular text-teal-100 shadow-lg">
        <span className="inline-flex items-center gap-1 text-teal-300 font-semibold font-sans">
          <Anchor className="w-3.5 h-3.5" />
          BOW VIEW · {globeMode ? '3D GLOBER' : 'FLAT DISK'}
        </span>
        <span className="text-slate-500">|</span>
        <span className="inline-flex items-center gap-1">
          <Compass className="w-3 h-3 text-amber-300" />
          HDG <strong className="text-amber-300">{String(hdg).padStart(3, '0')}°</strong>
        </span>
        <span>
          SPD <strong className="text-emerald-300">{kts} kts</strong>
        </span>
        <span className="hidden sm:inline text-slate-300">
          {sailedNm.toLocaleString('en-US')} / {totalNm.toLocaleString('en-US')} nm · {yacht.legLabel}
        </span>
      </div>
    </div>
  );
};
