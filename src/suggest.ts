import data from './places.json';
import { plain, tidy } from './shopLine';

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
/** Signs and spaces that people leave out, add or type in another way: "fair price", "7 eleven", "People’s". */
const LOOSE = /[\s.'’,()-]/;
const LETTER = /[\p{L}\p{N}]/u;
/** Where `typed` ends in `text` when it starts at `from`, or -1 when it does not fit there. */
function endOf(text: string, typed: string, from = 0): number {
  let at = from;
  for (const letter of low(typed)) {
    if (LOOSE.test(letter)) {
      if (low(text[at] ?? '') === letter) at++;
      continue;
    }
    while (at < text.length && low(text[at]!) !== letter && !LETTER.test(text[at]!)) at++;
    if (low(text[at] ?? '') !== letter) return -1;
    at++;
  }
  return at;
}
const starts = (text: string, typed: string) => endOf(text, typed) >= 0;
/** Where the typed letters are: at the start, or else at the start of a later word. */
function placeOf(text: string, typed: string): [from: number, to: number] | undefined {
  for (let from = 0; from < text.length; from++) {
    const to = from === 0 || /[\s(]/.test(text[from - 1]!) ? endOf(text, typed, from) : -1;
    if (to >= 0) return [from, to];
  }
  return undefined;
}
/** The name in a list that is meant, written exactly so or with other signs. */
const find = (list: readonly string[], text: string) => list.find(name => same(name, text)) ?? list.find(name => plain(text) !== '' && plain(name) === plain(text));
/** FairPrice was "NTUC" for so long that many people still type it. */
const withoutNtuc = (text: string) => text.replace(/^ntuc\s+(?=\S)/i, '');
/** Each name once, where it stands first. */
const unique = (list: string[]) => {
  const seen = new Set<string>();
  return list.filter(text => !seen.has(low(text)) && seen.add(low(text)));
};

/** A receipt and the prices say "Popular", and people say "Popular Bookstore". It has to stay one shop. */
const LONG = 'Popular Bookstore', PRINTED = 'Popular';
/** The line as the server gets it. */
export const asPrinted = (line: string) => (same(line, LONG) || low(line).startsWith(low(`${LONG} `)) ? PRINTED + line.slice(LONG.length) : line);
/** A line that the server or this phone remembers, as it is suggested. */
const asSaid = (line: string) => (same(line, PRINTED) || low(line).startsWith(low(`${PRINTED} at `)) ? LONG + line.slice(PRINTED.length) : line);

const withAt = (shop: string) => `${shop} at `;
/** Without an "at" that no place follows. */
export const withoutAt = (line: string) => tidy(line).replace(/\s+at$/i, '');

/** What was typed so far: only the shop, or the place as well. `bare` is a place without "at" or a comma before it, as in "Giant Bedok". */
interface Typed { shop?: string; word: string; bare?: boolean }
function typedIn(line: string, shops: readonly string[]): Typed {
  const [, before, after] = /^\s*(.*?\S)(?:\s+at\s+|\s*[,@]\s*)(.*)$/i.exec(line) ?? [];
  if (before !== undefined) return { shop: before, word: after! };
  const start = withoutNtuc(line.trimStart());
  const shop = [...shops].sort((a, b) => b.length - a.length).find(name => low(start).startsWith(low(`${name} `)));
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

/** Nothing comes before the first letter of the shop, and of the place. `rubbing`: somebody is taking letters out, so nothing is filled in. */
export function suggest(line: string, known: readonly string[], rubbing = false): Suggested {
  const { visits, shops, placesOf } = memory(known);
  const { shop, word: typed, bare } = typedIn(line, shops);
  const word = typed.trim();
  if (!LETTER.test(word) || (bare && /^at?$/i.test(word))) return NOTHING;
  const first = (list: readonly string[]) => {
    const fits = list.flatMap(text => {
      const bold = placeOf(text, word);
      return bold ? [{ text, bold }] : [];
    });
    return [...fits.filter(({ bold }) => bold[0] === 0), ...fits.filter(({ bold }) => bold[0] > 0)].slice(0, MOST);
  };
  const ntuc = shop === undefined && /^ntuc?$/i.test(word);
  let options: Option[];
  if (shop === undefined) {
    const names = ntuc ? shops.filter(name => starts(name, 'FairPrice')).map(text => ({ text, bold: [0, 0] as [number, number] })) : first([...shops, ...visits]);
    options = names.filter(({ text }) => !(same(text, word) && visits.includes(text))).map(one => ({ ...one, line: visits.includes(one.text) ? one.text : withAt(one.text) }));
  } else {
    const name = nameOf(shop, shops);
    const own = (BRANCHES[name] ?? []).map(i => PLACES[i]!);
    options = first(unique([...placesOf(name), ...own, ...ANYWHERE])).filter(({ text }) => !same(text, word)).map(one => ({ ...one, line: withAt(name) + one.text }));
  }
  // A place that is complete stays as it is, and "Bedok" does not turn into "Bedok Mall"
  // After a sign that the name does not have, grey letters would read as another word
  const goesOn = (text: string, to: number) => LETTER.test(word.at(-1)!) || low(text[to - 1]!) === low(word.at(-1)!);
  const complete = shop !== undefined && find(ANYWHERE, word) !== undefined;
  const best = rubbing || complete || /\s$/.test(line) ? undefined : ntuc ? options[0] : options.find(({ text, bold }) => bold[0] === 0 && goesOn(text, bold[1]));
  if (!best) return { options, rest: '', full: '' };
  return { options, rest: ntuc ? '' : best.text.slice(best.bold[1]), full: best.line };
}

/** The full name when it is clear which shop is meant, so "pop" is enough. */
function nameOf(typed: string, shops: readonly string[]) {
  const shop = withoutNtuc(typed);
  const fits = shops.filter(name => starts(name, shop));
  return find(shops, shop) ?? (fits.length === 1 && plain(shop) ? fits[0]! : typed);
}

/** "pop at " becomes "Popular Bookstore at ". Only right after the "at", so that it never changes a word that somebody is in the middle of. */
export function spellOut(line: string, known: readonly string[]): string {
  const { shops } = memory(known);
  const { shop, word, bare } = typedIn(line, shops);
  if (shop === undefined || word || bare) return line;
  const name = nameOf(shop, shops);
  return name === shop ? line : withAt(name);
}

/** FairPrice charges the same everywhere, so its place says nothing. FairPrice Finest and FairPrice Xtra have prices of their own. */
export const withoutNeedlessPlace = (line: string) => (/^(?:ntuc\s+)?fairprice(?:\s+at\b.*)?$/i.test(tidy(line)) ? 'FairPrice' : line);

/** What "Next" does: the line goes on being typed when `done` is false. */
export function nextLine(line: string, known: readonly string[], full: string): { line: string; done: boolean } {
  const { shops } = memory(known);
  // With "at" there already, the shop alone is enough
  if (/\S\s+at\s*$/i.test(line)) return { line: nameOf(withoutAt(line), shops), done: true };
  const shop = find(shops, withoutNtuc(tidy(line)));
  const next = full || (shop ? withAt(shop) : line);
  // After the shop comes its place, once
  if (/\sat\s$/i.test(next)) return { line: next, done: false };
  const { shop: name, word, bare } = typedIn(next, shops);
  if (name !== undefined && !bare && !LETTER.test(word)) return { line: nameOf(name, shops), done: true };
  const place = find(ANYWHERE, tidy(word));
  // "Sheng Siong Supermarket" has no place in it, so it stays as it is
  if (name === undefined || (bare && !place)) return { line: tidy(next), done: true };
  return { line: withAt(nameOf(name, shops)) + (place ?? tidy(word)), done: true };
}
