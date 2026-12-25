import { useEffect, useRef, type PointerEvent as Press } from 'react';

const TAP = 6;

interface Drag {
  onMove(dx: number, dy: number): void;
  /** `tap` is true when the finger hardly moved, so it was not a drag at all. */
  onEnd(tap: boolean): void;
}

/**
 * Follows one finger or the mouse from the first pixel until it lets go, even
 * outside the element. `wasDrag` tells a click handler to ignore the click
 * that browsers send after a drag.
 */
export function useDrag() {
  const stop = useRef<(() => void) | null>(null);
  const dragged = useRef(false);
  useEffect(() => () => stop.current?.(), []);

  const start = (e: Press<HTMLElement>, { onMove, onEnd }: Drag) => {
    if (e.button > 0 || stop.current) return;
    const { pointerId, clientX, clientY, currentTarget } = e;
    dragged.current = false;
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      const dx = ev.clientX - clientX;
      const dy = ev.clientY - clientY;
      if (!dragged.current && Math.hypot(dx, dy) >= TAP) {
        dragged.current = true;
        // Only now: capturing on press would send a plain click to this element instead of what is inside it
        currentTarget.setPointerCapture(pointerId);
      }
      onMove(dx, dy);
    };
    const end = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      stop.current?.();
      onEnd(!dragged.current);
      setTimeout(() => (dragged.current = false), 0);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    stop.current = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      stop.current = null;
    };
  };

  return { start, wasDrag: () => dragged.current };
}
