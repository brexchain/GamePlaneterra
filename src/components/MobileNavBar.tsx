import React from 'react';
import {
  Compass,
  Eye,
  EyeOff,
  Gamepad2,
  Info,
  Maximize2,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { useSwipeAway } from '../hooks/useSwipeAway';

interface MobileNavBarProps {
  visible: boolean;
  drawerOpen: boolean;
  mainBarVisible: boolean;
  navRigOpen: boolean;
  sunBarVisible: boolean;
  mobilePadOpen: boolean;
  onToggleDrawer: () => void;
  onToggleMainBar: () => void;
  onToggleNavRig: () => void;
  onToggleSunBar: () => void;
  onToggleMobilePad: () => void;
  onOpenImpressum: () => void;
  onZenMode: () => void;
  onRestoreMobileBar: () => void;
}

export const MobileNavBar: React.FC<MobileNavBarProps> = ({
  visible,
  drawerOpen,
  mainBarVisible,
  navRigOpen,
  sunBarVisible,
  mobilePadOpen,
  onToggleDrawer,
  onToggleMainBar,
  onToggleNavRig,
  onToggleSunBar,
  onToggleMobilePad,
  onOpenImpressum,
  onZenMode,
  onRestoreMobileBar,
}) => {
  const { swipeProps, swipeStyle } = useSwipeAway({
    direction: 'eitherX',
    onDismiss: onZenMode,
    threshold: 52,
  });

  if (!visible) {
    return (
      <div
        className="md:hidden fixed bottom-3 left-1/2 -translate-x-1/2 z-30 pointer-events-auto"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onRestoreMobileBar}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#0a1120]/85 border border-sky-400/45 text-xs font-semibold text-slate-100 shadow-2xl backdrop-blur-md cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5 text-sky-300" />
          <span>Controls</span>
        </button>
      </div>
    );
  }

  const items = [
    {
      id: 'menu',
      label: 'Menu',
      icon: SlidersHorizontal,
      active: drawerOpen,
      onClick: onToggleDrawer,
      accent: 'text-amber-300',
    },
    {
      id: 'inspect',
      label: 'Inspect',
      icon: Eye,
      active: mainBarVisible,
      onClick: onToggleMainBar,
      accent: 'text-emerald-300',
    },
    {
      id: 'pad',
      label: 'NPC/Pad',
      icon: Gamepad2,
      active: mobilePadOpen,
      onClick: onToggleMobilePad,
      accent: 'text-amber-300',
    },
    {
      id: 'nav',
      label: 'Nav',
      icon: Compass,
      active: navRigOpen,
      onClick: onToggleNavRig,
      accent: 'text-sky-300',
    },
    {
      id: 'sun',
      label: 'Sun',
      icon: Sun,
      active: sunBarVisible,
      onClick: onToggleSunBar,
      accent: 'text-amber-300',
    },
    {
      id: 'info',
      label: 'Info',
      icon: Info,
      active: false,
      onClick: onOpenImpressum,
      accent: 'text-sky-300',
    },
    {
      id: 'zen',
      label: 'Hide',
      icon: EyeOff,
      active: false,
      onClick: onZenMode,
      accent: 'text-rose-300',
    },
  ] as const;

  return (
    <nav
      aria-label="Mobile Quick Navigation"
      style={swipeStyle}
      {...swipeProps}
      onPointerDown={(e) => {
        e.stopPropagation();
        swipeProps.onPointerDown(e);
      }}
      className="md:hidden fixed bottom-2.5 left-1/2 -translate-x-1/2 z-30 w-[min(450px,calc(100vw-14px))] bg-[#0a1120]/88 backdrop-blur-md border border-slate-400/25 rounded-2xl px-1.5 py-1.5 shadow-2xl pointer-events-auto touch-pan-y"
    >
      <div className="grid grid-cols-7 gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-0.5 rounded-xl border text-[9.5px] font-medium transition-colors cursor-pointer ${
                item.active
                  ? 'bg-sky-600/35 border-sky-400/70 text-white'
                  : 'bg-slate-900/50 border-transparent text-slate-300 active:bg-slate-800'
              }`}
            >
              <Icon className={`w-4 h-4 ${item.active ? 'text-white' : item.accent}`} />
              <span className="truncate leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
