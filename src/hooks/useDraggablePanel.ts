import React, { useCallback, useEffect, useRef, useState } from 'react';

interface Offset {
  dx: number;
  dy: number;
}

interface DraggableOptions {
  disabled?: boolean;
}

export function useDraggablePanel(options: DraggableOptions = {}) {
  const { disabled = false } = options;
  const panelRef = useRef<HTMLElement | null>(null);
  const [offset, setOffset] = useState<Offset>({ dx: 0, dy: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    startDx: number;
    startDy: number;
    minDx: number;
    maxDx: number;
    minDy: number;
    maxDy: number;
  } | null>(null);

  const resetPosition = useCallback(() => {
    setOffset({ dx: 0, dy: 0 });
  }, []);

  const handleDragPointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (disabled) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const target = e.target as HTMLElement | null;
      if (
        target?.closest('button, input, select, textarea, a, label, [data-no-drag]')
      ) {
        return;
      }
      const el = panelRef.current;
      if (!el || typeof window === 'undefined') return;

      e.stopPropagation();
      const rect = el.getBoundingClientRect();
      const margin = 8;
      // Compute allowed delta from current rendered position so panel never leaves viewport
      const minDx = margin - rect.left + offset.dx;
      const maxDx = window.innerWidth - margin - rect.right + offset.dx;
      const minDy = margin - rect.top + offset.dy;
      const maxDy = window.innerHeight - margin - Math.min(rect.height, 64) - rect.top + offset.dy;

      dragStartRef.current = {
        pointerX: e.clientX,
        pointerY: e.clientY,
        startDx: offset.dx,
        startDy: offset.dy,
        minDx: Math.min(minDx, offset.dx),
        maxDx: Math.max(maxDx, offset.dx),
        minDy: Math.min(minDy, offset.dy),
        maxDy: Math.max(maxDy, offset.dy),
      };
      setIsDragging(true);
    },
    [disabled, offset.dx, offset.dy]
  );

  useEffect(() => {
    if (!isDragging) return;
    const onMove = (e: PointerEvent) => {
      const st = dragStartRef.current;
      if (!st) return;
      const nextDx = Math.max(st.minDx, Math.min(st.maxDx, st.startDx + (e.clientX - st.pointerX)));
      const nextDy = Math.max(st.minDy, Math.min(st.maxDy, st.startDy + (e.clientY - st.pointerY)));
      setOffset({ dx: nextDx, dy: nextDy });
    };
    const onUp = () => {
      dragStartRef.current = null;
      setIsDragging(false);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [isDragging]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => {
      const el = panelRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (
        rect.right < 48 ||
        rect.left > window.innerWidth - 48 ||
        rect.top < 0 ||
        rect.top > window.innerHeight - 40
      ) {
        setOffset({ dx: 0, dy: 0 });
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const dragStyle: React.CSSProperties | undefined =
    offset.dx !== 0 || offset.dy !== 0
      ? { transform: `translate3d(${Math.round(offset.dx)}px, ${Math.round(offset.dy)}px, 0)` }
      : undefined;

  const setPanelRef = useCallback((node: HTMLElement | null) => {
    panelRef.current = node;
  }, []);

  return {
    setPanelRef,
    dragStyle,
    isDragging,
    hasMoved: offset.dx !== 0 || offset.dy !== 0,
    resetPosition,
    dragHandleProps: {
      onPointerDown: handleDragPointerDown,
      onDoubleClick: resetPosition,
      title: 'Drag to move panel · Double-click to snap back',
    },
  };
}
