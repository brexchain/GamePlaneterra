import React, { useCallback, useRef, useState } from 'react';

export type SwipeDirection = 'left' | 'right' | 'eitherX';

interface UseSwipeAwayOptions {
  direction: SwipeDirection;
  onDismiss: () => void;
  threshold?: number;
  disabled?: boolean;
}

const INTERACTIVE_SELECTOR = 'input, select, textarea, button, a, label, [data-no-swipe]';

export function useSwipeAway({
  direction,
  onDismiss,
  threshold = 56,
  disabled = false,
}: UseSwipeAwayOptions) {
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);

  const startRef = useRef<{
    id: number;
    x: number;
    y: number;
    locked: 'x' | 'y' | null;
  } | null>(null);

  const isAllowedDelta = useCallback(
    (dx: number) => {
      if (direction === 'left') return dx < 0;
      if (direction === 'right') return dx > 0;
      return true;
    },
    [direction]
  );

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (disabled) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      const target = e.target as HTMLElement | null;
      if (target && target.closest(INTERACTIVE_SELECTOR)) {
        // Still allow if explicitly marked as a swipe handle
        if (!target.closest('[data-swipe-handle]')) return;
      }

      startRef.current = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        locked: null,
      };
    },
    [disabled]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const st = startRef.current;
      if (!st || st.id !== e.pointerId) return;

      const dx = e.clientX - st.x;
      const dy = e.clientY - st.y;

      if (!st.locked) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.15 && isAllowedDelta(dx)) {
          st.locked = 'x';
          setDragging(true);
          try {
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          } catch {
            // ignore if pointer capture unavailable
          }
        } else {
          // Vertical scroll or opposite-direction swipe: release tracking
          startRef.current = null;
          setDragX(0);
          setDragging(false);
          return;
        }
      }

      if (st.locked === 'x') {
        const clampedDx =
          direction === 'left'
            ? Math.min(0, dx)
            : direction === 'right'
              ? Math.max(0, dx)
              : dx;
        setDragX(clampedDx);
      }
    },
    [direction, isAllowedDelta]
  );

  const finishDrag = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const st = startRef.current;
      if (!st || st.id !== e.pointerId) return;
      startRef.current = null;

      if (st.locked === 'x') {
        const dx = e.clientX - st.x;
        const triggered =
          direction === 'left'
            ? dx <= -threshold
            : direction === 'right'
              ? dx >= threshold
              : Math.abs(dx) >= threshold;

        setDragging(false);
        setDragX(0);
        if (triggered) {
          onDismiss();
        }
      } else {
        setDragging(false);
        setDragX(0);
      }
    },
    [direction, onDismiss, threshold]
  );

  const swipeStyle: React.CSSProperties =
    dragX !== 0
      ? {
          transform: `translateX(${dragX}px)`,
          opacity: Math.max(0.32, 1 - Math.abs(dragX) / 240),
          transition: dragging ? 'none' : 'transform 180ms ease-out, opacity 180ms ease-out',
        }
      : {
          transition: dragging ? 'none' : 'transform 180ms ease-out, opacity 180ms ease-out',
        };

  return {
    swipeProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp: finishDrag,
      onPointerCancel: finishDrag,
    },
    swipeStyle,
    dragging,
  };
}
