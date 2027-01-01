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

/** Part of a model number that stays, at least. */
const LEAST = 3;
/** Letters and digits in one word, such as "EWF9024P5WB", and not a size at its end, such as "GARLIC200G". */
const isModel = (word: string) =>
  word.length > 5 && /[a-z]/i.test(word) && (word.match(/\d/g) ?? []).length > 1 && !/\d(k?g|m?l|[cm]?m|s|pcs?|pk)$/i.test(word);

/**
 * The name with its model numbers as long as they fit, because the other words say what it is. When even the
 * start of them does not fit, they are left out. A name without one, or with nothing else, stays as it is.
 */
function shortModel(name: string, fits: (text: string) => boolean): string {
  const words = name.split(' ');
  if (fits(name) || !words.some(isModel) || words.every(isModel)) return name;
  const longest = Math.max(...words.filter(isModel).map(word => word.length));
  for (let letters = longest - 1; letters >= LEAST; letters--) {
    const text = words.map(word => (isModel(word) && word.length > letters ? `${word.slice(0, letters)}...` : word)).join(' ');
    if (fits(text)) return text;
  }
  return words.filter(word => !isModel(word)).join(' ');
}

/** The name on one line, or shortened in the middle. */
export function oneLine(name: string, room: number, measure: Measure): string {
  name = shortModel(name, text => measure(text) <= room);
  if (measure(name) <= room) return name;
  const words = name.split(' ');
  if (words.length < 2) return clip(name, room, measure);
  const size = wordsOfSize(words);
  if (size === words.length) return clip(name, room, measure);
  const end = words.slice(-size).join(' ');
  const left = room - measure(` ${end}`);
  return left > measure('Ab...') ? `${firstWords(words.slice(0, -size), left, measure)} ${end}` : clip(end, room, measure);
}

/** All of the name on two lines, as even as they can be, when that fits. */
function evenLines(words: string[], first: number, second: number, measure: Measure): [string, string] | undefined {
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
  return best;
}

/** The name on two lines. Each line has its own room. */
export function twoLines(name: string, first: number, second: number, measure: Measure): [string, string] {
  const words = shortModel(name, text => evenLines(text.split(' '), first, second, measure) !== undefined).split(' ');
  if (words.length < 2) return [clip(words[0]!, first, measure), ''];
  const best = evenLines(words, first, second, measure);
  if (best) return best;
  let last = Math.min(words.length - 1, wordsOfSize(words));
  while (last < words.length - 1 && measure(words.slice(-last - 1).join(' ')) <= second) last++;
  return [firstWords(words.slice(0, -last), first, measure), clip(words.slice(-last).join(' '), second, measure)];
}

/** The name of a shop as it stands on the map: without a part in brackets at the end, such as "(SINGAPORE)". */
export function placeName(name: string): string {
  const short = name.replace(/(\s*\([^()]*\))+\s*$/, '').trim();
  return short || name;
}

/** The name of a shop on one or two lines, each as wide as `room`. The first of the `sizes` that shows all of it is the one, or else the last, and then it is shortened. */
export function fitName(name: string, room: number, sizes: readonly number[], measureFor: (size: number) => Measure): { size: number; lines: string[] } {
  const linesAt = (size: number) => {
    const measure = measureFor(size);
    if (measure(name) <= room) return [name];
    const lines = twoLines(name, room, room, measure);
    if (lines.join(' ') === name) return lines;
    // The start of a shop's name says the most
    const words = name.split(' ');
    let count = 1;
    while (measure(words.slice(0, count + 1).join(' ')) <= room) count++;
    return [words.slice(0, count), words.slice(count)].map(line => start(line.join(' '), room, measure)).filter(Boolean);
  };
  const size = sizes.find(size => linesAt(size).join(' ') === name) ?? sizes.at(-1)!;
  return { size, lines: linesAt(size) };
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
