import React, { useState } from 'react';
import { Magnet, Maximize2, Minus, Move, RefreshCw, Sparkles, X } from 'lucide-react';
import { useDraggablePanel } from '../hooks/useDraggablePanel';
import { CernMagneticMode, MagneticFlowMode } from '../types/earth';

interface CernLhcCardProps {
  cernMode: CernMagneticMode;
  magneticFlowMode: MagneticFlowMode;
  polarityDir: 1 | -1;
  cernVortexTwist: boolean;
  cernNullKm: number;
  rightDockOpen?: boolean;
  onSetCernMode: (mode: CernMagneticMode) => void;
  onSetMagneticFlowMode: (mode: MagneticFlowMode) => void;
  onToggleVortexTwist: (enabled: boolean) => void;
  onReversePolarity: () => void;
  onHideCern: () => void;
}

export const CernLhcCard: React.FC<CernLhcCardProps> = ({
  cernMode,
  magneticFlowMode,
  polarityDir,
  cernVortexTwist,
  cernNullKm,
  rightDockOpen = true,
  onSetCernMode,
  onSetMagneticFlowMode,
  onToggleVortexTwist,
  onReversePolarity,
  onHideCern,
}) => {
  const [minimized, setMinimized] = useState(false);
  const { setPanelRef, dragStyle, isDragging, dragHandleProps } = useDraggablePanel();
  const blurOnDone = (e: React.SyntheticEvent<HTMLElement>) => {
    (e.currentTarget as HTMLElement).blur();
  };

  return (
    <aside
      ref={setPanelRef}
      style={dragStyle}
      className={`fixed top-[96px] z-20 w-[min(308px,calc(100vw-16px))] bg-[#0a101d]/88 backdrop-blur-md border border-sky-400/45 rounded-xl p-3 shadow-2xl pointer-events-auto space-y-2.5 text-xs transition-[right] duration-150 ${
        rightDockOpen ? 'right-2 md:right-[296px]' : 'right-2 md:right-3'
      } ${isDragging ? 'ring-1 ring-sky-400/75' : ''}`}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div
        {...dragHandleProps}
        className="flex items-start justify-between gap-2 cursor-grab active:cursor-grabbing select-none"
      >
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10.5px] uppercase tracking-wider font-semibold text-sky-300">
            <Move className="w-3 h-3 text-slate-400 shrink-0" />
            <Magnet className="w-3.5 h-3.5" />
            CERN LHC Magnetic Engine
          </div>
          <div className="text-sm font-bold text-slate-100 mt-0.5">
            Large Hadron Collider Ring
          </div>
          <div className="text-[10.5px] text-slate-400 font-mono-tabular">
            46.233° N, 6.056° E · Geneva · Center = N-Pole Axis
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            title={minimized ? 'Expand CERN LHC Card' : 'Minimize CERN LHC Card'}
            aria-label={minimized ? 'Expand CERN LHC Card' : 'Minimize CERN LHC Card'}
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
            title="Close CERN LHC Magnetic Ring"
            aria-label="Close CERN LHC Magnetic Ring"
            onClick={(e) => {
              onHideCern();
              blurOnDone(e);
            }}
            className="p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!minimized && (
        <>
      <div className="grid grid-cols-1 gap-1.5">
        {(
          [
            {
              id: 'oneRing',
              title: '1 Ring Magnet (Default)',
              desc: 'Single 27 km LHC ring interacting directly with Earth’s North Pole magnet',
            },
            {
              id: 'twoNested',
              title: '2 Rings Inside Each Other',
              desc: 'Coaxial outer LHC & inner SPS rings canceling across the null sheath',
            },
            {
              id: 'fourPole',
              title: '4×90° Magnets · Middle N-Pole',
              desc: 'Four 90° detector funnels converging on the central North Pole inertia axis',
            },
          ] as const
        ).map((opt) => {
          const active = cernMode === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={(e) => {
                onSetCernMode(opt.id);
                blurOnDone(e);
              }}
              className={`text-left px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                active
                  ? 'bg-sky-600/30 border-sky-400 text-sky-50'
                  : 'bg-slate-900/75 border-slate-700/60 text-slate-200 hover:border-sky-400/60'
              }`}
            >
              <div className="font-semibold text-[11.5px]">{opt.title}</div>
              <div className="text-[10px] text-slate-400 leading-snug mt-0.5">{opt.desc}</div>
            </button>
          );
        })}
      </div>

      {cernMode === 'oneRing' && (
        <div className="rounded-lg bg-amber-500/10 border border-amber-400/35 p-2 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-amber-300">
              <Sparkles className="w-3 h-3" />
              North Pole Cancellation &amp; Vortices
            </span>
            <span className="font-mono-tabular text-[10px] text-amber-200">
              Null ~{cernNullKm.toLocaleString('en-US')} km N
            </span>
          </div>
          <p className="text-[10px] text-slate-300 leading-snug">
            CERN’s outer return flux opposes Earth’s North Pole field along the northern meridian, creating an exact{' '}
            <strong className="text-amber-200">X-point cancellation null (B = 0)</strong> (gold marker). Pure loops split in hyperbolic eddies; azimuthal Birkeland coupling twists the flanks into counter-rotating{' '}
            <strong className="text-cyan-300">magnetic vortices</strong>.
          </p>
          <button
            type="button"
            onClick={(e) => {
              onToggleVortexTwist(!cernVortexTwist);
              blurOnDone(e);
            }}
            className={`w-full py-1 px-2 rounded border text-[10.5px] font-medium cursor-pointer transition-colors ${
              cernVortexTwist
                ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-100'
                : 'bg-slate-800/80 border-slate-600/50 text-slate-300 hover:border-amber-400'
            }`}
          >
            {cernVortexTwist
              ? 'Helical Vortices: ON (Birkeland Twist + Null)'
              : 'Pure Biot-Savart: Hairpin Null Only'}
          </button>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-700/60">
        <div className="inline-flex rounded overflow-hidden border border-slate-600/50 text-[10px] font-medium">
          <button
            type="button"
            onClick={(e) => {
              onSetMagneticFlowMode('dc');
              blurOnDone(e);
            }}
            className={`px-2 py-1 cursor-pointer ${
              magneticFlowMode === 'dc'
                ? 'bg-cyan-500/30 text-cyan-100'
                : 'bg-slate-800/80 text-slate-300 hover:text-white'
            }`}
          >
            DC
          </button>
          <button
            type="button"
            onClick={(e) => {
              onSetMagneticFlowMode('ac');
              blurOnDone(e);
            }}
            className={`px-2 py-1 cursor-pointer border-l border-slate-600/50 ${
              magneticFlowMode === 'ac'
                ? 'bg-cyan-500/30 text-cyan-100'
                : 'bg-slate-800/80 text-slate-300 hover:text-white'
            }`}
          >
            AC
          </button>
        </div>
        <span className="text-[10px] font-mono-tabular">
          <span className="text-sky-400">Up Blue</span> · <span className="text-rose-400">Down Red</span>
        </span>
        <button
          type="button"
          onClick={(e) => {
            onReversePolarity();
            blurOnDone(e);
          }}
          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800/85 border border-slate-600/50 text-slate-100 hover:border-sky-400 cursor-pointer font-medium"
        >
          <RefreshCw className="w-3 h-3" />
          {polarityDir > 0 ? 'N → S' : 'S → N'}
        </button>
      </div>
        </>
      )}
    </aside>
  );
};
