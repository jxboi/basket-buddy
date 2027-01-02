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
// "5 S.PRT" on a label is a short word and not 5 pieces
const PIECES = "['’]?(?:(?<=\\S)s|s(?!\\.\\p{L}))|pcs?|pieces?|packs?|pkts?|bags?|sachets?|rolls?|sheets?";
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

/** Every number, whatever is printed around it, but not the 8 digits or more of a bar code. */
const NUMBERS = /(?<!\d)\d{8,}|(?:\d+|(?<!\p{L}))[.,]\d+|\d+/gu;

/** The numbers in a name or on a label beside its size, such as the tip of a pen: 0.7mm is 0.7. */
export const numbersIn = (text: string) =>
  [...new Set([...text.replace(SIZE, ' ').matchAll(NUMBERS)].filter(([n]) => !/^\d{8}/.test(n)).map(([n]) => Number(n.replace(',', '.'))))].sort((a, b) => a - b).join(', ');

/** What comes along after a word, such as the 2 blades of "RZR+2CT". A size is none, as in "VIT C+30S", and neither is the 1 of "2+1". */
export const extrasIn = (text: string) => [...text.replace(SIZE, ' ').matchAll(/(?<=\p{L}\s*)\+\s*(\d+)(?![\d.,])/gu)].map(([, n]) => n!).sort().join(', ');

/** Whether a name has each number that comes along, and not only the same number of the model, as the 5 of "FUSION 5 RZR+5". */
export const saysExtras = (name: string, line: string) => {
  const count = (text: string, n: string) => (text.replace(SIZE, ' ').match(/\d+(?:[.,]\d+)*/g) ?? []).filter(one => one === n).length;
  return extrasIn(line).split(', ').every(n => !n || count(name, n) >= count(line, n));
};

/** A twin pack such as "120G+120G". */
export const isTwin = (text: string) => {
  const sizes = [...text.matchAll(SIZE)];
  return sizes.some((one, i) => i > 0 && /^\s*\+\s*$/.test(text.slice(sizes[i - 1]!.index + sizes[i - 1]![0].length, one.index)) && sizesIn(one[0]) === sizesIn(sizes[i - 1]![0]));
};

/** Brand and kind, without the size. What stands between two numbers stays, because 1.0 is not 10. */
export const wordsIn = (name: string) =>
  name.replace(SIZE, ' ').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, (mark, at: number, all: string) =>
    /\d$/.test(all.slice(0, at)) && /^\d/.test(all.slice(at + mark.length)) ? (/^[.,]$/.test(mark) ? '.' : ' ') : '');

/** One letter more in a long word, as in "PROGLDE" and "PROGLIDE". Another letter is another word, as in "green" and "Greek". */
const nearlySame = (a: string, b: string) => {
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  return short.length >= 5 && long.length === short.length + 1 && !/\d/.test(a + b) && [...long].some((_, i) => long.slice(0, i) + long.slice(i + 1) === short);
};

/** Whether two looks at one label read the same: the same size, the same words and the same numbers, in any order and with any signs between them. */
export function readsAlike(a: string, b: string): boolean {
  if (sizesIn(a) !== sizesIn(b) || isTwin(a) !== isTwin(b) || extrasIn(a) !== extrasIn(b)) return false;
  if (plain(a) === plain(b)) return numbersIn(a) === numbersIn(b);
  const words = (text: string) => text.replace(SIZE, ' ').toLowerCase().match(/\d+(?:[.,]\d+)*|\p{L}+/gu) ?? [];
  const left = [...words(b)];
  const open = words(a).filter(word => {
    const at = left.indexOf(word);
    if (at >= 0) left.splice(at, 1);
    return at < 0;
  });
  return open.length === left.length && open.every(word => {
    const at = left.findIndex(other => nearlySame(word, other));
    if (at >= 0) left.splice(at, 1);
    return at >= 0;
  });
}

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
