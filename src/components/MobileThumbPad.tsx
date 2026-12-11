import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Compass,
  MapPin,
  Maximize2,
  Minus,
  Move,
  X,
} from 'lucide-react';
import { useDraggablePanel } from '../hooks/useDraggablePanel';
import { WasdTarget } from '../types/earth';

interface MobileThumbPadProps {
  open: boolean;
  wasdTarget: WasdTarget;
  onClose: () => void;
  onSetWasdTarget: (target: WasdTarget) => void;
  onVirtualKey: (code: string, down: boolean) => void;
  onNudgeWasd: (code: 'KeyW' | 'KeyA' | 'KeyS' | 'KeyD', fast?: boolean) => void;
  onResetTop: () => void;
}

export const MobileThumbPad: React.FC<MobileThumbPadProps> = ({
  open,
  wasdTarget,
  onClose,
  onSetWasdTarget,
  onVirtualKey,
  onNudgeWasd,
  onResetTop,
}) => {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [fastShift, setFastShift] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const downTimeRef = useRef<number>(0);
  const { setPanelRef, dragStyle, isDragging, dragHandleProps } = useDraggablePanel({
    disabled: !open,
  });

  useEffect(() => {
    if (!open) {
      if (activeKey) {
        onVirtualKey(activeKey, false);
        setActiveKey(null);
      }
      if (fastShift) {
        onVirtualKey('ShiftLeft', false);
        setFastShift(false);
      }
    }
  }, [open, activeKey, fastShift, onVirtualKey]);

  if (!open) return null;

  const holdKey = (code: 'KeyW' | 'KeyA' | 'KeyS' | 'KeyD') => {
    downTimeRef.current = performance.now();
    setActiveKey(code);
    if (fastShift) onVirtualKey('ShiftLeft', true);
    onVirtualKey(code, true);
  };

  const releaseKey = (code: 'KeyW' | 'KeyA' | 'KeyS' | 'KeyD', triggerNudge: boolean) => {
    const heldMs = performance.now() - downTimeRef.current;
    if (activeKey === code) {
      setActiveKey(null);
      onVirtualKey(code, false);
      if (triggerNudge && heldMs < 190) {
        onNudgeWasd(code, fastShift);
      }
    } else {
      onVirtualKey(code, false);
    }
  };

  return (
    <div
      ref={setPanelRef}
      style={dragStyle}
      aria-label="Touch Lighthouse and Map Thumb Pad"
      onPointerDown={(e) => e.stopPropagation()}
      className={`fixed bottom-4 right-3 z-30 w-[204px] bg-[#0a101d]/95 border border-sky-400/35 rounded-2xl p-2.5 shadow-2xl pointer-events-auto text-xs text-slate-100 space-y-2 ${
        isDragging ? 'ring-1 ring-amber-400/75' : ''
      }`}
    >
      {/* Draggable Header + Minimize + Close */}
      <div
        {...dragHandleProps}
        className="flex items-center justify-between gap-1 cursor-grab active:cursor-grabbing select-none"
      >
        <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-amber-200">
          <Move className="w-3 h-3 text-slate-400" />
          {wasdTarget === 'lighthouse' ? (
            <MapPin className="w-3.5 h-3.5 text-amber-300" />
          ) : (
            <Compass className="w-3.5 h-3.5 text-sky-300" />
          )}
          <span>{wasdTarget === 'lighthouse' ? 'NPC Pad' : 'Map Pan'}</span>
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              const next = !fastShift;
              setFastShift(next);
              onVirtualKey('ShiftLeft', next);
            }}
            className={`px-1.5 py-0.5 rounded border text-[9.5px] font-semibold cursor-pointer ${
              fastShift
                ? 'bg-amber-500/30 border-amber-400 text-amber-200'
                : 'bg-slate-800/80 border-slate-600/50 text-slate-300'
            }`}
          >
            3×
          </button>
          <button
            type="button"
            title={minimized ? 'Expand Thumb Pad' : 'Minimize Thumb Pad'}
            aria-label={minimized ? 'Expand Mobile Thumb Pad' : 'Minimize Mobile Thumb Pad'}
            onClick={() => setMinimized((m) => !m)}
            className="p-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer"
          >
            {minimized ? (
              <Maximize2 className="w-3 h-3 text-sky-300" />
            ) : (
              <Minus className="w-3 h-3" />
            )}
          </button>
          <button
            type="button"
            aria-label="Close Mobile Thumb Pad"
            onClick={onClose}
            className="p-0.5 rounded bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>

      {!minimized && (
      <>
      {/* 1-Tap Target Toggle: Lighthouse NPC vs Map Pan */}
      <div className="grid grid-cols-2 gap-1 bg-slate-900/80 p-0.5 rounded-lg border border-slate-700/60">
        <button
          type="button"
          onClick={() => onSetWasdTarget('lighthouse')}
          className={`py-1 rounded-md text-[10px] font-semibold cursor-pointer transition-colors ${
            wasdTarget === 'lighthouse'
              ? 'bg-amber-500/90 text-slate-950'
              : 'text-slate-300'
          }`}
        >
          Lighthouse
        </button>
        <button
          type="button"
          onClick={() => onSetWasdTarget('map')}
          className={`py-1 rounded-md text-[10px] font-semibold cursor-pointer transition-colors ${
            wasdTarget === 'map'
              ? 'bg-sky-500/90 text-white'
              : 'text-slate-300'
          }`}
        >
          Map Pan
        </button>
      </div>

      {/* Big Thumb-Friendly D-Pad */}
      <div className="grid grid-cols-3 gap-1.5 w-[150px] mx-auto">
        <div />
        <button
          type="button"
          aria-label="Move Up (W)"
          onPointerDown={() => holdKey('KeyW')}
          onPointerUp={() => releaseKey('KeyW', true)}
          onPointerLeave={() => releaseKey('KeyW', false)}
          onPointerCancel={() => releaseKey('KeyW', false)}
          className={`h-10 rounded-lg border flex items-center justify-center cursor-pointer select-none touch-none ${
            activeKey === 'KeyW'
              ? 'bg-amber-500 text-slate-950 border-amber-300'
              : 'bg-slate-800/90 text-slate-100 border-slate-600/60 active:bg-sky-600'
          }`}
        >
          <ArrowUp className="w-4 h-4" />
        </button>
        <div />

        <button
          type="button"
          aria-label="Move Left (A)"
          onPointerDown={() => holdKey('KeyA')}
          onPointerUp={() => releaseKey('KeyA', true)}
          onPointerLeave={() => releaseKey('KeyA', false)}
          onPointerCancel={() => releaseKey('KeyA', false)}
          className={`h-10 rounded-lg border flex items-center justify-center cursor-pointer select-none touch-none ${
            activeKey === 'KeyA'
              ? 'bg-amber-500 text-slate-950 border-amber-300'
              : 'bg-slate-800/90 text-slate-100 border-slate-600/60 active:bg-sky-600'
          }`}
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          aria-label="Reset Top View"
          onClick={onResetTop}
          className="h-10 rounded-lg border bg-slate-900 border-slate-600/60 text-[10px] font-semibold text-amber-300 cursor-pointer"
        >
          Top
        </button>
        <button
          type="button"
          aria-label="Move Right (D)"
          onPointerDown={() => holdKey('KeyD')}
          onPointerUp={() => releaseKey('KeyD', true)}
          onPointerLeave={() => releaseKey('KeyD', false)}
          onPointerCancel={() => releaseKey('KeyD', false)}
          className={`h-10 rounded-lg border flex items-center justify-center cursor-pointer select-none touch-none ${
            activeKey === 'KeyD'
              ? 'bg-amber-500 text-slate-950 border-amber-300'
              : 'bg-slate-800/90 text-slate-100 border-slate-600/60 active:bg-sky-600'
          }`}
        >
          <ArrowRight className="w-4 h-4" />
        </button>

        <div />
        <button
          type="button"
          aria-label="Move Down (S)"
          onPointerDown={() => holdKey('KeyS')}
          onPointerUp={() => releaseKey('KeyS', true)}
          onPointerLeave={() => releaseKey('KeyS', false)}
          onPointerCancel={() => releaseKey('KeyS', false)}
          className={`h-10 rounded-lg border flex items-center justify-center cursor-pointer select-none touch-none ${
            activeKey === 'KeyS'
              ? 'bg-amber-500 text-slate-950 border-amber-300'
              : 'bg-slate-800/90 text-slate-100 border-slate-600/60 active:bg-sky-600'
          }`}
        >
          <ArrowDown className="w-4 h-4" />
        </button>
        <div />
      </div>
      </>
      )}
    </div>
  );
};
