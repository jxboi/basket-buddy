import { useEffect, useRef, type PointerEvent as Press } from 'react';

/** Moving less than this is a tap. */
export const TAP = 6;

interface Drag {
  onMove(dx: number, dy: number): void;
  /** `tap` is true when the finger hardly moved, so it was not a drag at all. */
  onEnd(tap: boolean): void;
  /** For a tap. After a drag that ends in a flick, Chrome sends no click for the next tap, so this does not wait for one. */
  onTap?(): void;
}

/**
 * Follows one finger or the mouse from the first pixel until it lets go, even
 * outside the element. `isEcho` tells a click handler to ignore a click that
 * browsers send after a drag, or after a tap that `onTap` already answered.
 * `tap` is how far a finger may move in a tap.
 */
export function useDrag(tap = TAP) {
  const stop = useRef<(() => void) | null>(null);
  const dragged = useRef(false);
  const tapped = useRef(-Infinity);
  useEffect(() => () => stop.current?.(), []);

  const start = (e: Press<HTMLElement>, { onMove, onEnd, onTap }: Drag) => {
    if (e.button > 0 || stop.current) return;
    const { pointerId, clientX, clientY, currentTarget } = e;
    dragged.current = false;
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      const dx = ev.clientX - clientX;
      const dy = ev.clientY - clientY;
      if (!dragged.current && Math.hypot(dx, dy) >= tap) {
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
      if (onTap && !dragged.current && ev.type === 'pointerup') {
        tapped.current = performance.now();
        onTap();
      }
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

  const isEcho = () => {
    const echo = dragged.current || performance.now() - tapped.current < 400;
    tapped.current = -Infinity;
    return echo;
  };
  return { start, isEcho };
}
