import { useEffect, useState } from 'react';

// Names on real receipts have any length. One that does not fit is shortened in the middle: the size of a product always stays.

type Measure = (text: string) => number;

/** The size at the end, such as "5kg", "1.5 L" or "6 x 330ml", as a number of words. At least the last word stays. */
function wordsOfSize(words: string[]): number {
  const end = /(?:^|\s)((?:\d+\s*x\s*)?\d[\d.,]*\s*[a-z]*)$/i.exec(words.join(' '))?.[1];
  return Math.min(words.length, end ? end.split(' ').length : 1);
}

/** As many letters as fit, with "..." after them. Only for a single word that is too long by itself. */
function clip(text: string, room: number, measure: Measure): string {
  if (measure(text) <= room) return text;
  let end = text.length - 1;
  while (end > 1 && measure(`${text.slice(0, end)}...`) > room) end--;
  return `${text.slice(0, end)}...`;
}

/** The start of a name that has no size, such as a shop, on one line. */
export const start = (name: string, room: number, measure: Measure) =>
  measure(name) <= room ? name : firstWords(name.split(' '), room, measure);

/** As many of the first words as fit, with "..." after them. */
function firstWords(words: string[], room: number, measure: Measure): string {
  let count = words.length;
  while (count > 1 && measure(`${words.slice(0, count).join(' ')}...`) > room) count--;
  const text = `${words.slice(0, count).join(' ')}...`;
  return measure(text) <= room ? text : clip(words[0]!, room, measure);
}

/** The name on one line, or shortened in the middle. */
export function oneLine(name: string, room: number, measure: Measure): string {
  if (measure(name) <= room) return name;
  const words = name.split(' ');
  if (words.length < 2) return clip(name, room, measure);
  const size = wordsOfSize(words);
  if (size === words.length) return clip(name, room, measure);
  const end = words.slice(-size).join(' ');
  const left = room - measure(` ${end}`);
  return left > measure('Ab...') ? `${firstWords(words.slice(0, -size), left, measure)} ${end}` : clip(end, room, measure);
}

/** The name on two lines, as even as they can be. Each line has its own room. */
export function twoLines(name: string, first: number, second: number, measure: Measure): [string, string] {
  const words = name.split(' ');
  if (words.length < 2) return [clip(name, first, measure), ''];
  let best: [string, string] | undefined;
  let widest = Infinity;
  for (let n = 1; n < words.length; n++) {
    const lines: [string, string] = [words.slice(0, n).join(' '), words.slice(n).join(' ')];
    const [a, b] = [measure(lines[0]), measure(lines[1])];
    if (a <= first && b <= second && Math.max(a, b) < widest) {
      best = lines;
      widest = Math.max(a, b);
    }
  }
  if (best) return best;
  let last = Math.min(words.length - 1, wordsOfSize(words));
  while (last < words.length - 1 && measure(words.slice(-last - 1).join(' ')) <= second) last++;
  return [firstWords(words.slice(0, -last), first, measure), clip(words.slice(-last).join(' '), second, measure)];
}

let pen: CanvasRenderingContext2D | null = null;

/** How wide text is in design pixels, in the letters of the app. */
export const widthOf = (size: number, weight: number): Measure => text => {
  pen ??= document.createElement('canvas').getContext('2d')!;
  pen.font = `${weight} ${size}px Fredoka, 'Arial Rounded MT Bold', system-ui, sans-serif`;
  return pen.measureText(text).width;
};

/** Draws again when the letters have arrived, because other letters have other widths. */
export function useLetters() {
  const [, setReady] = useState(false);
  useEffect(() => void document.fonts.ready.then(() => setReady(true)), []);
}
