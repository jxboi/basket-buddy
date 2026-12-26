import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { calm } from './motion';

export const ROUTES = ['', 'camera', 'loading', 'coins', 'repeat', 'question', 'savings', 'items', 'profile', 'jar'] as const;
export type Route = (typeof ROUTES)[number];

const here = (): Route => {
  const path = location.hash.replace(/^#\/?/, '');
  return ROUTES.find(r => r === path) ?? '';
};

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

export function useRoute(): Route {
  const [route, setRoute] = useState(here);
  const shown = useRef(route);
  useEffect(() => {
    const change = () => {
      leaving = false;
      const next = here();
      if (next === shown.current) return;
      shown.current = next;
      changedAt = performance.now();
      const swap = () => flushSync(() => setRoute(shown.current));
      if (!document.startViewTransition || calm() || document.hidden) return swap();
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
