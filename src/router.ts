import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { GameId } from './data';
import { calm } from './motion';

/** What a screen has open on top of it is in the address too, so the phone's own back closes it. */
export type Route =
  | '' | 'camera' | 'loading' | 'question' | 'items' | 'trouble' | 'invite'
  | 'shelf' | 'shelf-shop' | 'shelf-camera' | 'shelf-loading' | 'shelf-answer'
  | 'profile' | 'profile/menu' | 'profile/shops' | 'profile/remove' | 'profile/rename' | `profile/rename/${string}` | 'profile/likes' | 'profile/receipts' | `profile/receipts/${string}` | 'profile/me' | 'profile/animals' | 'profile/sign-out' | 'profile/delete' | `profile/shop/${string}`
  | 'sign-in' | 'sign-in/code' | 'sign-in/terms'
  | 'jar' | `jar/reward/${string}` | `game/${GameId}` | `receipt/${string}`;

/** The address as it is, which can be anything. */
const here = () => location.hash.replace(/^#\/?/, '');
const screenOf = (path: string) => path.split('/')[0];

let leaving = false;
let changedAt = -Infinity;
const listeners = new Set<() => void>();

/** Kept with each step in the browser's history: the ones that led here, this one last, and where the sign-in pages lead to. */
interface Step {
  trail: string[];
  home: Route;
}
const step = (): Step => ({ trail: history.state?.trail ?? [here()], home: history.state?.home ?? '' });
/** The page under an overlay. Replacing the overlay keeps that page underneath. */
export const underOverlay = () => step().trail.at(-2);

/** Whether a page was open on the way to this one, so that going back leads to it. */
export const isBelow = (route: Route) => step().trail.slice(0, -1).includes(route);
/** Opened inside the app, not straight from its address. */
export const cameFromApp = () => step().trail.length > 1;

/** Where the sign-in pages lead to when they are done. */
export const homeOfSignIn = (): Route => step().home;

/** What changes at the moment the next screen comes, so that the old one does not show it. */
let onArrival: (() => void) | undefined;

interface Way {
  replace?: boolean;
  /** For the sign-in page. The pages after it take it over. */
  home?: Route;
  change?(): void;
}

export function go(route: Route, { replace = false, home, change }: Way = {}) {
  onArrival = change;
  if (route !== here()) {
    const now = step();
    const next: Step = {
      trail: [...(replace ? now.trail.slice(0, -1) : now.trail), route].slice(-50),
      home: home ?? (screenOf(route) === screenOf(here()) ? now.home : ''),
    };
    if (replace) history.replaceState(next, '', `#/${route}`);
    else history.pushState(next, '', `#/${route}`);
  }
  listeners.forEach(tell => tell());
}

/** Goes back to the last step that `fits`, or to `home` when there was none. */
function backTo(fits: (route: string) => boolean, home: Route, change?: () => void) {
  if (leaving) return;
  const { trail } = step();
  const at = trail.slice(0, -1).findLastIndex(fits);
  if (at < 0) return go(home, { replace: true, change });
  onArrival = change;
  leaving = true;
  history.go(at - trail.length + 1);
}

/** Back to a screen that was open before, past everything since. */
export const returnTo = (route: Route, change?: () => void) => backTo(step => step === route, route, change);

/** The back arrow of a screen with steps of its own: out of all of them. */
export const leaveScreen = (home: Route) => backTo(step => screenOf(step) !== screenOf(here()), home);

/** Still on this screen, and not already on the way back. */
export const isAt = (route: string) => !leaving && here() === route;

/** The back arrow: the screen before this one, or `home` when the app was opened right here. */
export function back(home: Route) {
  if (leaving) return;
  if (step().trail.length === 1) return go(home, { replace: true });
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
// WebKit can label a tap's final click as a mouse event and send it to the page opened on pointerup.
let touchPress = false;

export function isStrayPress(e: PointerEvent): boolean {
  const now = performance.now();
  const second = now - pressedAt < 500; // A mouse is precise, so only its real double clicks count
  pressedAt = now;
  strayPress = now - changedAt < QUICK && (e.pointerType === 'touch' || second);
  return strayPress;
}

export function isStrayClick(e: MouseEvent): boolean {
  if (!e.detail) return false; // From the keyboard
  const touch = touchPress || (e as PointerEvent).pointerType === 'touch';
  const stray = strayPress || (performance.now() - changedAt < QUICK && (touch || e.detail > 1));
  strayPress = false;
  return stray;
}

/**
 * The mouse event that follows such a press would take the cursor out of a field that has just
 * got it, as after a double tap on "Continue with email". It can land anywhere on the page.
 */
export function keepFocus() {
  window.addEventListener('pointerdown', e => void (touchPress = e.pointerType === 'touch'), true);
  window.addEventListener('mousedown', e => {
    if (strayPress || (performance.now() - changedAt < QUICK && (touchPress || e.detail > 1))) e.preventDefault();
  }, true);
}

/** Marks the page while a finger or a mouse is used, and takes the mark away with the first key. What is typed in a field can come from the keyboard on the screen, so it says nothing. */
export function watchHand() {
  const mark = (byHand: boolean) => (e: Event) => {
    if (!byHand && (e as KeyboardEvent).key !== 'Tab' && e.target instanceof HTMLInputElement) return;
    document.documentElement.classList.toggle('by-hand', byHand);
  };
  window.addEventListener('pointerdown', mark(true), true);
  window.addEventListener('keydown', mark(false), true);
}

export function useRoute(): string {
  const [route, setRoute] = useState(here);
  const shown = useRef(route);
  useEffect(() => {
    const change = () => {
      leaving = false;
      const next = here();
      const arrived = onArrival;
      onArrival = undefined;
      if (next === shown.current) return arrived?.();
      const before = shown.current;
      const sameScreen = screenOf(next) === screenOf(before);
      shown.current = next;
      changedAt = performance.now();
      const swap = () => flushSync(() => {
        arrived?.();
        setRoute(shown.current);
      });
      // A receipt opens at once, and unrolls by itself
      const opens = screenOf(next) === 'receipt' && screenOf(before) === 'jar';
      // An iPhone brings the keyboard only in the same moment as the tap
      if (sameScreen || opens || next === 'shelf-shop' || !document.startViewTransition || calm() || document.hidden) return swap();
      // Skipping a fade because another one starts is fine
      document.startViewTransition(swap).ready.catch(() => {});
    };
    listeners.add(change);
    window.addEventListener('popstate', change);
    // The address may have changed since the first render. Flush after React finishes this effect.
    queueMicrotask(() => { if (listeners.has(change)) change(); });
    return () => {
      listeners.delete(change);
      window.removeEventListener('popstate', change);
    };
  }, []);
  return route;
}
