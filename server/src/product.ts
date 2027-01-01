import type { PriceList, Product } from './priceFile';

// When are two names one product? Section 2 of docs/logic.md

const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/** The text of a line without its spaces. */
export const keyOf = (line: string) => line.replace(/\s+/g, '').toLowerCase();

/** The product that has the line among its "other names" in the price file. They are approved for every shop. */
export const byOtherName = (line: string, list: PriceList): Product | undefined =>
  list.products.find(({ others }) => others && [others, ...others.split(/[,;]/)].some(other => keyOf(other) === keyOf(line)));

/** Each way to print a unit, and how many of the smallest one it is. */
const UNITS: [RegExp, number, string][] = [
  [/^(?:kgs?|kilos?)$/, 1000, 'g'], [/^(?:g|gr|gms?|grams?)$/, 1, 'g'], [/^mg$/, 0.001, 'g'],
  [/^(?:l|lt|ltrs?|lit(?:er|re)s?)$/, 1000, 'ml'], [/^cl$/, 10, 'ml'], [/^mls?$/, 1, 'ml'],
  [/^/, 1, 'pieces'],
];
const PIECES = "['’]?s|pcs?|pieces?|packs?|pkts?|bags?|sachets?|rolls?|sheets?";
const MEASURE = 'kgs?|kilos?|gr|gms?|grams?|g|mg|ltrs?|lit(?:er|re)s?|lt|cl|mls?|l';
const NUMBER = '\\d*\\.?\\d+';
const TIMES = '\\s*[x×*]\\s*';
/** "10 x 21g", "21g x 10", "10s x 21g" or just "21g". A bare number is no size. */
const SIZE = new RegExp(`(?:(?<before>\\d+)\\s*(?:${PIECES})?${TIMES})?(?<n>${NUMBER})\\s*(?<unit>${MEASURE}|${PIECES})(?:${TIMES}(?<after>\\d+)(?![\\d.])(?:\\s*(?:${PIECES}))?)?(?![\\p{L}\\p{N}/])`, 'giu');

/** The sizes in a name or on a line, written in one way: 1 L is 1000 ml, and 10 × 21 g is not 210 g. */
export function sizesIn(text: string): string {
  const sizes = [...text.matchAll(SIZE)].map(({ groups }) => {
    const { before, n, unit, after } = groups!;
    const [, times, base] = UNITS.find(([is]) => is.test(unit!.toLowerCase()))!;
    const count = Number(before ?? 1) * Number(after ?? 1);
    return `${count === 1 ? '' : `${count} x `}${Number((Number(n) * times).toFixed(3))} ${base}`;
  });
  return [...new Set(sizes)].sort().join(', ');
}

/** A number with a point, wherever it is printed, or a short whole one. Whole numbers inside an article number, such as SXN-150-07, and long ones, such as a bar code, are none. */
const NUMBERS = /(?<![\d.,])(?:\d+|(?<!\p{L}))[.,]\d+(?![\d.,]*\d)|(?<![\p{L}\p{N}/,.-]|\d\s?[.,])\d{1,4}(?![\d.,]*\d|[-/][\p{L}\p{N}])|(?<=\p{L}\.\s?)\d{1,4}(?!\d)/giu;

/** The numbers in a name or on a label beside its size, such as the tip of a pen: 0.7mm is 0.7. */
export const numbersIn = (text: string) =>
  [...new Set([...text.replace(SIZE, ' ').matchAll(NUMBERS)].map(([n]) => Number(n.replace(',', '.'))))].sort((a, b) => a - b).join(', ');

/** Brand and kind, without the size. What stands between two numbers stays, because 1.0 is not 10. */
export const wordsIn = (name: string) =>
  name.replace(SIZE, ' ').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, (mark, at: number, all: string) =>
    /\d$/.test(all.slice(0, at)) && /^\d/.test(all.slice(at + mark.length)) ? (/^[.,]$/.test(mark) ? '.' : ' ') : '');

/** The same words with the same size. */
export const isSame = (a: string, b: string) => wordsIn(a) === wordsIn(b) && sizesIn(a) === sizesIn(b);

/** Pairs of letters, to see how much two names have in common. */
const pairs = (text: string) => {
  const letters = plain(text);
  return new Set(Array.from({ length: Math.max(0, letters.length - 1) }, (_, i) => letters.slice(i, i + 2)));
};

/** The products that look most like it. */
export function nearest(name: string, list: Pick<PriceList, 'products'>, count = 3): string[] {
  const mine = pairs(name);
  const alike = (other: string) => {
    const theirs = pairs(other);
    return [...theirs].filter(pair => mine.has(pair)).length / (mine.size + theirs.size || 1);
  };
  return list.products.map(p => ({ name: p.name, score: alike(p.name) })).sort((a, b) => b.score - a.score).slice(0, count).map(p => p.name);
}
