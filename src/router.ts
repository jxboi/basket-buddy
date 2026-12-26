import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { calm } from './motion';

/** What a screen has open on top of it is in the address too, so the phone's own back closes it. */
export type Route =
  | '' | 'camera' | 'loading' | 'repeat' | 'question' | 'savings' | 'items'
  | 'profile' | 'profile/menu' | 'profile/shops'
  | 'jar' | `receipt/${string}`;

/** The address as it is, which can be anything. */
const here = () => location.hash.replace(/^#\/?/, '');
const screenOf = (path: string) => path.split('/')[0];

let leaving = false;
let changedAt = -Infinity;
const listeners = new Set<() => void>();
const depth = (): number => history.state?.depth ?? 0;

export function go(route: Route, { replace = false } = {}) {
  if (route === here()) return;
  const url = `#/${route}`;
  if (replace) history.replaceState({ depth: depth() }, '', url);
  else history.pushState({ depth: depth() + 1 }, '', url);
  listeners.forEach(tell => tell());
}

/** Still on this screen, and not already on the way back. */
export const isAt = (route: Route) => !leaving && here() === route;

/** The back arrow: the screen before this one, or `home` when the app was opened right here. */
export function back(home: Route) {
  if (leaving) return;
  if (depth() === 0) return go(home, { replace: true });
  leaving = true;
  history.back();
}

/**
 * Main buttons sit in the same place on every screen, so the second half of a
 * double tap would press the next screen's button. True for such a tap.
 */
export const isStrayTap = (e: MouseEvent) => {
  const touch = (e as PointerEvent).pointerType === 'touch';
  return performance.now() - changedAt < 250 && (touch || e.detail > 1);
};

export function useRoute(): string {
  const [route, setRoute] = useState(here);
  const shown = useRef(route);
  useEffect(() => {
    const change = () => {
      leaving = false;
      const next = here();
      if (next === shown.current) return;
      const sameScreen = screenOf(next) === screenOf(shown.current);
      shown.current = next;
      changedAt = performance.now();
      const swap = () => flushSync(() => setRoute(shown.current));
      if (sameScreen || !document.startViewTransition || calm() || document.hidden) return swap();
      // Skipping a fade because another one starts is fine
      document.startViewTransition(swap).ready.catch(() => {});
    };
    listeners.add(change);
    window.addEventListener('popstate', change);
    change(); // The address may have changed since the first render
    return () => {
      listeners.delete(change);
      window.removeEventListener('popstate', change);
    };
  }, []);
  return route;
}
