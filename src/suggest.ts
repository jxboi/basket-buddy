import data from './places.json';
import { tidy } from './shopLine';

// Completes the shop and the place while somebody types them. Where the names come from: README.md, "Map data".

const SHOPS: readonly string[] = data.shops;
/** Malls and areas, the busiest first. */
const PLACES: readonly string[] = data.places;
const ANYWHERE = [...PLACES, ...data.streets];
/** Where a chain has shops, as numbers of PLACES. The map data misses some, so this only decides what comes first. */
const BRANCHES: Readonly<Record<string, number[]>> = data.branches;

/** More rows than this nobody scrolls through. */
const MOST = 30;
const low = (text: string) => text.toLowerCase();
const same = (a: string, b: string) => low(a) === low(b);
const starts = (text: string, typed: string) => low(text).startsWith(low(typed));
const hasWord = (text: string, typed: string) => low(text).split(/[ (]/).some(word => word.startsWith(low(typed)));
/** Each name once, where it stands first. */
const unique = (list: string[]) => {
  const seen = new Set<string>();
  return list.filter(text => !seen.has(low(text)) && seen.add(low(text)));
};

/** A receipt and the prices say "Popular", and people say "Popular Bookstore". It has to stay one shop. */
const LONG = 'Popular Bookstore', PRINTED = 'Popular';
/** The line as the server gets it. */
export const asPrinted = (line: string) => (same(line, LONG) || starts(line, `${LONG} `) ? PRINTED + line.slice(LONG.length) : line);
/** A line that the server or this phone remembers, as it is suggested. */
const asSaid = (line: string) => (same(line, PRINTED) || starts(line, `${PRINTED} at `) ? LONG + line.slice(PRINTED.length) : line);

const withAt = (shop: string) => `${shop} at `;
/** Without an "at" that no place follows. */
export const withoutAt = (line: string) => tidy(line).replace(/\s+at$/i, '');

/** What was typed so far: only the shop, or the place as well. `bare` is a place without "at" or a comma before it, as in "Giant Bedok". */
interface Typed { shop?: string; word: string; bare?: boolean }
function typedIn(line: string, shops: readonly string[]): Typed {
  const [, before, after] = /^\s*(.*?\S)(?:\s+at\s+|\s*[,@]\s*)(.*)$/i.exec(line) ?? [];
  if (before !== undefined) return { shop: before, word: after! };
  const start = line.trimStart();
  const shop = [...shops].sort((a, b) => b.length - a.length).find(name => starts(start, `${name} `));
  // "FairPrice F" can still become "FairPrice Finest"
  if (shop && !shops.some(name => name.length > shop.length && starts(name, start.trimEnd()))) return { shop, word: start.slice(shop.length).trimStart(), bare: true };
  return { word: start };
}

export interface Option {
  /** The words on its row. */
  text: string;
  /** The whole line after a tap on it. */
  line: string;
  /** Where the typed letters are in `text`. */
  bold: [from: number, to: number];
}
export interface Suggested {
  options: Option[];
  /** The grey letters after what is typed, and the line that "Next" makes of it. Empty when nothing fits. */
  rest: string;
  full: string;
}
const NOTHING: Suggested = { options: [], rest: '', full: '' };

/** The shops of this phone and of other testers, each as a line such as "Giant at Suntec City" or "Giant". */
function memory(known: readonly string[]) {
  const lines = known.map(asSaid);
  const split = lines.map(line => /^(.+?) at (.+)$/i.exec(line));
  return {
    visits: lines.filter((_, i) => split[i]),
    shops: unique([...SHOPS, ...lines.filter((_, i) => !split[i])]),
    placesOf: (shop: string) => split.filter(one => one && same(one[1]!, shop)).map(one => one![2]!),
  };
}

function bold(text: string, word: string): Option['bold'] {
  const from = starts(text, word) ? 0 : low(text).search(new RegExp(`[ (]${low(word).replace(/[^\p{L}\p{N} ]/gu, '\\$&')}`, 'u')) + 1;
  return from || starts(text, word) ? [from, from + word.length] : [0, 0];
}

/** Nothing comes before the first letter of the shop, and of the place. `rubbing`: somebody is taking letters out, so nothing is filled in. */
export function suggest(line: string, known: readonly string[], rubbing = false): Suggested {
  const { visits, shops, placesOf } = memory(known);
  const { shop, word: typed, bare } = typedIn(line, shops);
  const word = typed.trim();
  if (!word || (bare && /^at?$/i.test(word))) return NOTHING;
  const first = (list: string[]) => {
    const fits = list.filter(text => starts(text, word) || hasWord(text, word));
    return [...fits.filter(text => starts(text, word)), ...fits.filter(text => !starts(text, word))].slice(0, MOST);
  };
  let found: { text: string; line: string }[];
  if (shop === undefined) {
    const names = first([...shops, ...visits]);
    // FairPrice was "NTUC" for so long that many people still type it
    if (/^ntuc?$/i.test(word)) names.unshift(...shops.filter(name => starts(name, 'FairPrice')));
    found = names.filter(text => !(same(text, word) && visits.includes(text))).map(text => ({ text, line: visits.includes(text) ? text : withAt(text) }));
  } else {
    const name = nameOf(shop, shops);
    const own = (BRANCHES[name] ?? []).map(i => PLACES[i]!);
    found = first(unique([...placesOf(name), ...own, ...ANYWHERE])).filter(text => !same(text, word)).map(text => ({ text, line: withAt(name) + text }));
  }
  const options = found.map(option => ({ ...option, bold: bold(option.text, word) }));
  // A place that is complete stays as it is, and "Bedok" does not turn into "Bedok Mall"
  const complete = shop !== undefined && ANYWHERE.some(text => same(text, word));
  const best = rubbing || complete || /\s$/.test(line) ? undefined : options.find(({ text }) => starts(text, word));
  return best ? { options, rest: best.text.slice(word.length), full: best.line } : { options, rest: '', full: '' };
}

/** The full name when it is clear which shop is meant, so "pop" is enough. */
function nameOf(shop: string, shops: readonly string[]) {
  const fits = shops.filter(name => starts(name, shop));
  return shops.find(name => same(name, shop)) ?? (fits.length === 1 ? fits[0]! : shop);
}

/** "pop at " becomes "Popular Bookstore at ". Only right after the "at", so that it never changes a word that somebody is in the middle of. */
export function spellOut(line: string, known: readonly string[]): string {
  const { shops } = memory(known);
  const { shop, word, bare } = typedIn(line, shops);
  if (shop === undefined || word || bare) return line;
  const name = nameOf(shop, shops);
  return name === shop ? line : withAt(name);
}

/** What "Next" does: the line goes on being typed when `done` is false. */
export function nextLine(line: string, known: readonly string[], full: string): { line: string; done: boolean } {
  const { shops } = memory(known);
  const shop = shops.find(name => same(name, tidy(line)));
  const next = full || (shop ? withAt(shop) : line);
  // After the shop comes its place, once. With "at" there already, the shop alone is enough
  if (/\sat\s$/i.test(next) && !/\sat\s*$/i.test(line)) return { line: next, done: false };
  const { shop: name, word } = typedIn(next, shops);
  const spelled = name === undefined ? withoutAt(next) : word.trim() ? withAt(nameOf(name, shops)) + (ANYWHERE.find(text => same(text, tidy(word))) ?? word) : nameOf(name, shops);
  return { line: withoutAt(spelled), done: true };
}
