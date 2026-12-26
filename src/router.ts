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
export const isAt = (route: string) => !leaving && here() === route;

/** The back arrow: the screen before this one, or `home` when the app was opened right here. */
export function back(home: Route) {
  if (leaving) return;
  if (depth() === 0) return go(home, { replace: true });
  leaving = true;
  history.back();
}

/**
 * Main buttons sit in the same place on every screen, and the map lies under its
 * menu, so the second half of a double tap would press what has just appeared.
 * `isStrayPress` looks at the finger going down, because the map does not wait for
 * the click. `isStrayClick` then also refuses the click that such a press ends in.
 */
const QUICK = 250;
let pressedAt = -Infinity;
let strayPress = false;

export function isStrayPress(e: PointerEvent): boolean {
  const now = performance.now();
  const second = now - pressedAt < 500; // A mouse is precise, so only its real double clicks count
  pressedAt = now;
  strayPress = now - changedAt < QUICK && (e.pointerType === 'touch' || second);
  return strayPress;
}

export function isStrayClick(e: MouseEvent): boolean {
  if (!e.detail) return false; // From the keyboard
  const touch = (e as PointerEvent).pointerType === 'touch';
  const stray = strayPress || (performance.now() - changedAt < QUICK && (touch || e.detail > 1));
  strayPress = false;
  return stray;
}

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
