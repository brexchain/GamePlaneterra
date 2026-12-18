import React, { useState } from 'react';
import { RotateCw } from 'lucide-react';

interface RotateWideButtonProps {
  className?: string;
  compact?: boolean;
}

/**
 * Triggers fullscreen + landscape orientation lock for mobile widescreen flying.
 * Falls back to a concise non-blocking rotate hint on browsers that block orientation.lock (e.g. iOS Safari).
 */
export const RotateWideButton: React.FC<RotateWideButtonProps> = ({
  className = '',
  compact = false,
}) => {
  const [hint, setHint] = useState<string | null>(null);

  const handleToggleWide = async () => {
    try {
      const docEl = document.documentElement;
      if (!document.fullscreenElement && docEl.requestFullscreen) {
        await docEl.requestFullscreen().catch(() => {});
      }
      const orient = screen.orientation as ScreenOrientation & {
        lock?: (mode: 'landscape' | 'portrait' | 'any') => Promise<void>;
        unlock?: () => void;
      };
      if (orient && typeof orient.lock === 'function') {
        const isLandscape = window.innerWidth > window.innerHeight;
        if (isLandscape && typeof orient.unlock === 'function') {
          orient.unlock();
          setHint('Rotation unlocked');
        } else {
          await orient.lock('landscape');
          setHint('Widescreen locked');
        }
      } else {
        setHint('Turn phone sideways for widescreen');
      }
    } catch {
      setHint('Turn phone sideways for widescreen');
    }
    window.setTimeout(() => setHint(null), 2600);
  };

  return (
    <div className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => void handleToggleWide()}
        title="Turn phone sideways for widescreen flight view"
        aria-label="Enable landscape widescreen mode"
        className={`inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900/85 hover:bg-slate-800 border border-slate-600/60 text-slate-100 cursor-pointer transition-colors ${
          compact ? 'min-w-[34px] min-h-[34px] px-1.5 text-[10px] font-semibold' : 'min-h-[36px] px-2.5 text-xs font-semibold'
        } ${className}`}
      >
        <RotateCw className={compact ? 'w-3.5 h-3.5 text-cyan-300' : 'w-3.5 h-3.5 text-cyan-300'} />
        {!compact && <span>Wide</span>}
      </button>
      {hint && (
        <div
          role="status"
          className="fixed top-14 left-1/2 -translate-x-1/2 z-[120] px-3 py-1.5 rounded-lg bg-slate-950/95 border border-cyan-400/50 text-[11px] font-semibold text-cyan-200 shadow-lg pointer-events-none whitespace-nowrap"
        >
          {hint}
        </div>
      )}
    </div>
  );
};
