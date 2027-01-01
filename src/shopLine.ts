// The one line that a person types before a photo of a shelf: the shop, and where it is. The app and the server read it in the same way.

/** The longest line. */
export const LONGEST_LINE = 60;

export interface Where {
  shop: string;
  /** The mall or the street. Empty when there is none. */
  place: string;
}

export const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
export const tidy = (line: string) => line.replace(/\s+/g, ' ').trim().slice(0, LONGEST_LINE).trim();

/** What can follow the name of a chain and says nothing about the place. */
const KIND = /^(?:super\s?market|hyper\s?(?:market|mart)|mini\s?mart|store|shop)s?\b\s*/i;

/** "Popular at Bedok Mall" and "Popular, Bedok Mall" are a shop and a place. One of the `chains` needs no word between: "Giant Suntec City". */
export function readLine(text: string, chains: readonly string[]): Where {
  const line = tidy(text);
  const [, before, after] = /^(.*?\S)(?:\s+at\s+|\s*[,@]\s*)(\S.*)$/i.exec(line) ?? [];
  const short = line.replace(/^ntuc\s+/i, '');
  const starts = (name: string) => short.toLowerCase().startsWith(name.toLowerCase()) && !/^[\p{L}\p{N}]/u.test(short.slice(name.length));
  const chain = [...chains].sort((a, b) => b.length - a.length).find(starts);
  if (!chain) return { shop: before ?? line, place: after ?? '' };
  return { shop: chain, place: after ?? short.slice(chain.length).trim().replace(KIND, '') };
}

/** As it is typed and suggested. */
export const lineOf = ({ shop, place }: Where) => (place ? `${shop} at ${place}` : shop);
