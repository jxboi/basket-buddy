import type { PriceList } from './priceFile';
import { isSame, isTwin, nearest, numbersIn, saysExtras, sizesIn, wordsIn } from './product';
import type { Second } from './second';

// What does a new short name mean? Section 2 of docs/logic.md. Change that page in the same commit.

/** At most so many questions at the same time. With more labels, some share one. */
const AT_ONCE = 12;

/** At most so many products are shown to the second AI for one line. */
const LIKELY = 20;

/** The two names for a line, and what comes of them. */
export interface Named {
  first: string;
  /** Undefined when the second AI gave no answer. */
  second?: string;
  /** Null for one that is left out. Undefined when there is no answer yet, so it is asked again. */
  product?: string | null;
  why: string;
}

interface Ask {
  shop: string;
  /** The new lines, each with what the first AI said. Only a label on a shelf can be `sizeless`. */
  lines: { line: string; guess: string; sizeless?: boolean }[];
  second: Second;
  /** All products that are known now. */
  list: PriceList;
  signal: AbortSignal;
  fake?: string;
}

/**
 * For the labels on a shelf. Somebody waits for all of them, so each gets questions of its own, all at the same time.
 * What breaks is asked once more. When a label still has no answer, none has one: it may be the same product as another
 * label with another price, and then neither counts.
 */
export async function agreeAtOnce({ lines, ...ask }: Ask): ReturnType<typeof agree> {
  const size = Math.max(1, Math.ceil(lines.length / AT_ONCE));
  const groups = Array.from({ length: Math.ceil(lines.length / size) }, (_, i) => lines.slice(i * size, (i + 1) * size));
  const isOpen = ({ named }: Awaited<ReturnType<typeof agree>>) => named.some(({ product }) => product === undefined);
  const all = await Promise.all(
    groups.map(async group => {
      const one = await agree({ ...ask, lines: group });
      if (!isOpen(one) || ask.signal.aborted) return one;
      const again = await agree({ ...ask, lines: group });
      return { ...again, dollars: one.dollars + again.dollars };
    }),
  );
  const named = all.flatMap(one => one.named);
  const dollars = all.reduce((sum, one) => sum + one.dollars, 0);
  const open = all.find(isOpen);
  if (!open) return { named, dollars };
  return { named: named.map(one => ({ ...one, product: undefined, why: 'no answer' })), dollars, trouble: open.trouble ?? new Error('no answer for a label') };
}

/** Asks the second AI, and says for each line whether both mean the same product. When it breaks, `trouble` says why. */
export async function agree({ shop, lines, second, list, signal, fake }: Ask): Promise<{ named: Named[]; dollars: number; trouble?: unknown }> {
  let dollars = 0;
  let trouble: unknown;
  /** Its answers, or none when it breaks. */
  const answersOf = async <T>(asked: Promise<{ dollars: number } & T>): Promise<T | null> => {
    try {
      const got = await asked;
      dollars += got.dollars;
      return got;
    } catch (error) {
      trouble = error;
      return null;
    }
  };

  const said = await answersOf(second.names({ shop, lines: lines.map(({ line }) => line), signal, fake }));
  const seconds = said?.names;
  const open: { named: Named; names: [string, string]; known: string[] }[] = [];
  const named = lines.map(({ line, guess, sizeless }, i): Named => {
    const other = seconds?.[i];
    if (other === undefined) return { first: guess, why: 'no answer' };
    const both = { first: guess, second: other };
    if (!guess || !other) return { ...both, product: null, why: guess || other ? 'one does not know' : 'neither knows' };
    const size = sizesIn(guess);
    if (size !== sizesIn(other)) return { ...both, product: null, why: 'not the same size' };
    if (size !== sizesIn(line)) return { ...both, product: null, why: 'the size is not printed like that' };
    if (sizeless !== undefined) {
      // "RZR+2" comes with 2 blades, and one with 4 is another product
      if (![guess, other].every(name => saysExtras(name, line))) return { ...both, product: null, why: 'not the same numbers' };
      // The names of "120G+120G" mostly say only 120g, and nobody else would notice
      if (isTwin(line)) return { ...both, product: null, why: 'a twin pack' };
    }
    if (!size) {
      if (!sizeless || !said!.sizeless?.[i]) return { ...both, product: null, why: 'no size is printed' };
      // The tip of a pen says which one it is, so no number may be lost or made up
      if ([guess, other].some(name => numbersIn(name) !== numbersIn(line))) return { ...both, product: null, why: 'not the same numbers' };
    }
    // The first one only repeated the short form, and nobody should see that as the name of a product
    const full = sizeless !== undefined && wordsIn(guess) === wordsIn(line) && wordsIn(other) !== wordsIn(line) ? other : guess;
    const known = list.products.find(p => isSame(p.name, guess) || isSame(p.name, other))?.name;
    if (known && wordsIn(guess) === wordsIn(other)) return { ...both, product: known, why: 'the same' };
    const likely = known ? [] : nearest(guess, { products: list.products.filter(p => sizesIn(p.name) === size && (size || numbersIn(p.name) === numbersIn(guess))) }, LIKELY);
    if (wordsIn(guess) === wordsIn(other) && !likely.length) return { ...both, product: full, why: 'the same' };
    // In other words, or maybe a product that we know under another name: only the second AI can tell
    const result: Named = { ...both, product: known ?? full, why: '' };
    open.push({ named: result, names: [guess, other], known: likely });
    return result;
  });
  if (!open.length) return { named, dollars, trouble };

  const answers = (await answersOf(second.same({ questions: open.map(({ names, known }) => ({ names, known })), signal, fake })))?.answers;
  open.forEach(({ named: one, names: [a, b] }, i) => {
    const answer = answers?.[i];
    if (!answer) Object.assign(one, { product: undefined, why: 'no answer' });
    else if (wordsIn(a) !== wordsIn(b) && !answer.same) Object.assign(one, { product: null, why: 'not the same product' });
    else Object.assign(one, { product: answer.known ?? one.product, why: 'the same' });
  });
  return { named, dollars, trouble };
}
