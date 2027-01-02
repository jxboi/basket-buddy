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

/** The next line each time the screen opens, and also when somebody comes back to a page that stayed open. */
export function useHello(): string {
  const [line, setLine] = useState(read);
  useEffect(() => keep(after(line)), [line]);
  useEffect(() => {
    // While nobody looks, so that the words never change before their eyes
    const change = () => document.hidden && setLine(after);
    document.addEventListener('visibilitychange', change);
    return () => document.removeEventListener('visibilitychange', change);
  }, []);
  return HELLOS[line]!;
}
