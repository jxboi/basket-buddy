import { useEffect, useState } from 'react';

/** What the basket says when the app opens. Each line says what the app does, and a new phone starts with the first. */
export const HELLOS = [
  "I'll find where it's cheaper",
  'Same groceries, smaller bill',
  "Let's find a better price",
  'Is it cheaper next door?',
  'Your next shop could cost less',
  'Who sells it for less?',
] as const;

const KEY = 'basket-buddy/hello';
/** Counts on without storage too, as in a private window. */
let next = 0;

function read(): number {
  try {
    next = Number(localStorage.getItem(KEY) ?? next);
  } catch { /* No storage */ }
  return HELLOS[next] ? next : 0;
}

function keep(line: number) {
  next = line;
  try {
    localStorage.setItem(KEY, String(line));
  } catch { /* No storage */ }
}

const after = (line: number) => (line + 1) % HELLOS.length;

/** Starts with the first line again. */
export const resetHello = () => keep(0);

/**
 * The next line each time the screen opens, and also when somebody comes back to a page that stayed open. While
 * other words stand in its place, it is not `shown` and waits.
 */
export function useHello(shown: boolean): string {
  const [line, setLine] = useState(read);
  useEffect(() => {
    if (!shown) return;
    const look = () => {
      // It changes while nobody looks, so never before their eyes, and counts only once it was seen
      if (document.hidden) setLine(after(line));
      else keep(after(line));
    };
    if (!document.hidden) look();
    document.addEventListener('visibilitychange', look);
    return () => document.removeEventListener('visibilitychange', look);
  }, [line, shown]);
  return HELLOS[line]!;
}
