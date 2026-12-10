import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { canNativeInstall, isIosSafari, isInstalled, installApp } = usePWAInstall();
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  if (isInstalled) return null;
  if (!canNativeInstall && !isIosSafari) return null;

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    if (canNativeInstall) {
      void installApp();
    } else if (isIosSafari) {
      setIosGuideOpen((prev) => !prev);
    }
  };

  return (
    <div className="relative inline-flex">
      <button
        type="button"
        onClick={handleClick}
        title="Install Earth Disk Observatory as an offline app"
        className={
          compact
            ? 'inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600/85 hover:bg-emerald-500 border border-emerald-400 text-white text-[10.5px] font-semibold whitespace-nowrap cursor-pointer transition-colors'
            : 'w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-emerald-600/85 hover:bg-emerald-500 border border-emerald-400 text-white text-xs font-semibold cursor-pointer transition-colors shadow-lg'
        }
      >
        {isIosSafari && !canNativeInstall ? (
          <Share className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Download className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{compact ? 'Install' : 'Install Offline App'}</span>
      </button>

      {iosGuideOpen && (
        <div className="absolute right-0 bottom-full mb-2 w-64 p-3 rounded-xl bg-[#0a1120]/96 border border-emerald-400/60 shadow-2xl text-[11px] text-slate-200 z-50">
          <button
            type="button"
            aria-label="Close install instructions"
            onClick={() => setIosGuideOpen(false)}
            className="absolute top-2 right-2 p-1 rounded bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
          <div className="font-semibold text-emerald-300 pr-6 mb-1">
            Add to iPhone / iPad Home Screen
          </div>
          <p className="text-slate-300 leading-snug">
            Tap Safari&apos;s <span className="font-semibold text-white">Share</span> button, then choose{' '}
            <span className="font-semibold text-white">Add to Home Screen</span> for full offline access.
          </p>
        </div>
      )}
    </div>
  );
};
