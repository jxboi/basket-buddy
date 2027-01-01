import { useEffect, useState } from 'react';

// Names on real receipts have any length. One that does not fit is shortened in the middle: the size of a product always stays.

type Measure = (text: string) => number;

/** The size at the end, such as "5kg", "1.5 L" or "6 x 330ml", as a number of words. At least the last word stays. */
function wordsOfSize(words: string[]): number {
  const end = /(?:^|\s)((?:\d+\s*x\s*)?\d[\d.,]*\s*[a-z]*)$/i.exec(words.join(' '))?.[1];
  return Math.min(words.length, end ? end.split(' ').length : 1);
}

/** As many letters as fit, with "..." after them. Only for a single word that is too long by itself. */
export function clip(text: string, room: number, measure: Measure): string {
  if (measure(text) <= room) return text;
  let end = text.length - 1;
  while (end > 1 && measure(`${text.slice(0, end)}...`) > room) end--;
  return `${text.slice(0, end).trimEnd()}...`;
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
/** What can stand after the number of a size. */
const UNIT = '(?:k?g|gms?|gsm|m?l|ltr|m?c?g|[cm]?m|s|w|v|ah|mah|[gt]b|ply|cans|tabs|caps|bags|rolls|sheets|sticks|pcs?|pkt?s?|packs?)';
const isSize = (text: string) => {
  const [, number] = new RegExp(`^[a-z]*?(\\d+)${UNIT}$`, 'i').exec(text) ?? [];
  // "MILK900ML" and "RICE1000G", but not "AB9024W". No item has 247 litres in it, but the name of a fridge can
  return number !== undefined && (number.length < 4 || number.endsWith('00')) && !(number.length > 2 && /\dl$/i.test(text));
};
/** A part too short for a model number, such as in "VIT-B12", "KN95/N95" and "A4/80GSM". */
const isShort = (part: string) => /^([a-z]*|\d+|[a-z]{1,3}\d{1,2})$/i.test(part) || isSize(part);
/** A model number without brackets around it or a label before it, such as "MODEL:". */
const bare = (word: string) => word.replace(/^\(|\)$/g, '').replace(/^(model|no)[.:]+/i, '');
/**
 * A model number: letters and digits in one word, such as "AB1234C5DE" or "43UQ7500PSF", or a long number. Not a
 * size, such as "600MLX24" or "12ROLLS", not a name with a number in it, such as "100PLUS", "OMEGA369" or "SPF50+",
 * and not the code of a battery, which is what one looks for.
 */
function isModel(word: string): boolean {
  const code = bare(word);
  if (/^\d{7,}$/.test(code)) return true;
  if (code.length < 6 || !/\d\d/.test(code) || !/[a-z]/i.test(code)) return false;
  if (/^[a-z]{5}|[+.]|^spf|\din\d|\d[a-z]*x\d|^[clsr]r\d+$/i.test(code) || code.split(/[-/]/).every(isShort)) return false;
  return /^[a-z]/i.test(code) || (/^\d{2}[a-z]{1,4}\d{2}/i.test(code) && !new RegExp(`^\\d+${UNIT}\\d`, 'i').test(code));
}
/** The start of a model number with "..." after it, never with a hyphen before the dots. */
const cutModel = (word: string, letters: number) =>
  bare(word).length > letters ? `${bare(word).slice(0, letters).replace(/[^a-z0-9]+$/i, '')}...` : word;
const lettersIn = (word: string) => word.replace(/[^a-z0-9]/gi, '').length;

/**
 * The name with its model numbers as long as they fit, because the other words say what it is. When even the
 * start of them does not fit, they are left out, and then the words after them too, such as a colour, but never
 * the size. A name without one, or with nothing else, stays as it is.
 */
function shortModel(name: string, fits: (text: string) => boolean): string {
  const words = name.split(' ');
  if (fits(name) || !words.some(isModel) || words.every(isModel)) return name;
  const longest = Math.max(...words.filter(isModel).map(word => word.length));
  for (let letters = longest - 1; letters >= LEAST; letters--) {
    const cut = words.map(word => (isModel(word) ? cutModel(word, letters) : word));
    if (cut.every((word, i) => !isModel(words[i]!) || lettersIn(word) >= LEAST) && fits(cut.join(' '))) return cut.join(' ');
  }
  const rest = words.filter(word => !isModel(word));
  const before = words.slice(0, words.findIndex(isModel));
  if (fits(rest.join(' ')) || before.length < 2) return rest.join(' ');
  const size = /^\d/.test(rest.at(-wordsOfSize(rest))!) ? rest.slice(Math.max(before.length, rest.length - wordsOfSize(rest))) : [];
  return [...before, ...size].join(' ');
}

/** The name on one line, or shortened in the middle. */
export function oneLine(name: string, room: number, measure: Measure): string {
  const short = shortModel(name, text => measure(text) <= room);
  if (measure(short) <= room) return short;
  const words = short.split(' ');
  if (words.length < 2) return clip(short, room, measure);
  let last = wordsOfSize(words);
  if (last === words.length) return clip(short, room, measure);
  const roomBefore = (count: number) => room - measure(` ${words.slice(-count).join(' ')}`);
  // Where a model number went, the word before the size says what the item is
  if (short !== name && last + 1 < words.length && roomBefore(last + 1) > measure('Ab...')) last++;
  const end = words.slice(-last).join(' ');
  const left = roomBefore(last);
  return left > measure('Ab...') ? `${firstWords(words.slice(0, -last), left, measure)} ${end}` : clip(end, room, measure);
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
