import { useEffect, useRef, useState } from 'react';

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** One hop, for something that was poked. It plays once and leaves nothing behind to play again. */
export function hop(el: Element | null) {
  if (!el || calm()) return;
  const at = (y: number, offset: number) => ({ transform: `translateY(${y}px)`, offset, easing: 'ease-out' });
  el.animate([at(0, 0), at(-14, 0.35), at(0, 0.65), at(-5, 0.82), at(0, 1)], 600);
}

/** Glides a list of numbers to its new values. With `still` set it follows at once. */
export function useGlide(target: number[], ms: number, still: boolean): number[] {
  const [shown, setShown] = useState(target);
  const now = useRef(target);
  const key = target.join();
  useEffect(() => {
    const from = now.current;
    const show = (values: number[]) => setShown((now.current = values));
    if (still || calm()) return show(target);
    let frame = 0;
    let start = 0;
    const tick = (time: number) => {
      start ||= time;
      const t = Math.min(1, (time - start) / ms);
      const ease = 1 - (1 - t) ** 3;
      show(target.map((v, i) => from[i]! + (v - from[i]!) * ease));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // `key` stands in for `target`, which is a new array on every render
  }, [key, ms, still]);
  return still ? target : shown;
}
