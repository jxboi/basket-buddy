import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Up and down again, also when it is tapped in the middle of a hop. How `high` is in the drawing's own units, so a larger drawing needs less. */
export const hop = (el: Element, high = 14) =>
  void (calm() || el.animate({ transform: ['none', `translateY(${-high}px)`, 'none', `translateY(${-high * 0.35}px)`, 'none'], offset: [0, 0.35, 0.65, 0.82, 1] }, { duration: 600, easing: 'ease-out' }));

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

/**
 * Makes a change that moves things, and lets them glide from where they were: the `box`, the `parts` in it, and
 * the `rest` outside it, which may also grow or shrink. All are found again after the change. A part that is new fades in
 * once the others have made room.
 */
export function glideTo(root: HTMLElement, box: string, parts: string[], rest: string, change: () => void, ms = 250) {
  const place = (what: string) => root.querySelector(what)?.getBoundingClientRect();
  const before = [box, ...parts].map(place);
  const restBefore = place(rest);
  flushSync(change);
  if (calm()) return;
  const after = [box, ...parts].map(place);
  const rise = before[0] && after[0] ? before[0].top - after[0].top : 0;
  const how = { duration: ms, easing: 'ease-out' };
  root.querySelector(box)?.animate({ transform: [`translateY(${rise}px)`, 'none'] }, how);
  const restAfter = place(rest);
  if (restBefore?.height && restAfter?.height) {
    const middle = (r: DOMRect) => r.top + r.height / 2;
    root.querySelector(rest)!.animate({ transform: [`translateY(${middle(restBefore) - middle(restAfter)}px) scale(${restBefore.height / restAfter.height})`, 'none'] }, how);
  }
  parts.forEach((what, i) => {
    const was = before[i + 1];
    const now = after[i + 1];
    if (!now) return;
    root.querySelector(what)!.animate(was ? { transform: [`translateY(${was.top - now.top - rise}px)`, 'none'] } : { opacity: [0, 0, 1], offset: [0, 0.5, 1] }, how);
  });
}
