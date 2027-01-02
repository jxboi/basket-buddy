import { PICTURES, SHOPS, type PictureId } from '../../src/data';
import { isDay } from './days';
import type { PriceList } from './priceFile';
import { postalOf } from './postal';

export const PROBLEMS = ['blurred', 'cut-off', 'not-a-receipt'] as const;
export type Problem = (typeof PROBLEMS)[number];

export interface ReadItem {
  /** As printed. */
  line: string;
  /** What the reader thinks the product is, with brand, kind and size. Empty when it has no idea. It is only the first of two opinions. */
  guess: string;
  picture?: PictureId;
  byWeight: boolean;
  /** The price is only for several together, as in "2 for 5.00". */
  deal: boolean;
  quantity: number;
  /** What one costs after its own discount, in cents. */
  price: number;
  /** What the line costs, in cents. */
  paid: number;
}

export interface Read {
  /** Null when it is not on the receipt. */
  shop: string | null;
  /** The shop sells groceries, so its short names are worth keeping. */
  groceries: boolean;
  /** The postal code of the shop. */
  postal: string | null;
  /** The currency of a receipt that is not from Singapore, as printed. It can be empty. */
  foreign?: string;
  /** Null when it is not on the receipt, or cannot be right. */
  day: string | null;
  /** In cents. For one that is cut off, what its items add up to. */
  total: number;
  /** The end of the receipt is not on the photo, so there is nothing to check its items against. */
  cut?: true;
  items: ReadItem[];
}

/** What a reader gets, besides the photo. */
export interface Ask {
  photo: { bytes: Uint8Array; type: string };
  list: PriceList;
  signal: AbortSignal;
  /** Only the fake reader looks at it. */
  fake?: string;
  /** The photo is of price labels on a shelf, and this is today. The answer then has the shape of `SHELF_SHAPE`. */
  shelf?: string;
  /** The second look at the same shelf. */
  again?: boolean;
}

/** Looks at a photo and answers in the shape of `SHAPE`. What comes back is never trusted: `check` looks at it first. */
export type Reader = (ask: Ask) => Promise<{ answer: unknown; dollars: number }>;

export const object = (properties: Record<string, object>) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });

/** Both AIs are asked this about a label, and only when both say so can a product without a size count. */
export const SIZELESS = 'True only for a kind of thing that never has a pack size, such as one pen, one toy or one book. False for food, drinks, medicine, toiletries and cleaning things, and for everything sold by weight, by volume or as several in a pack, also when the size is just not printed';

/** The fixed shape of an answer. */
export const SHAPE = object({
  kind: { type: 'string', enum: ['receipt', ...PROBLEMS], description: 'What the photo is' },
  shop: { type: 'string', description: 'The name of the shop. Empty if it is not on the photo' },
  groceries: { type: 'boolean', description: 'True for a shop that sells groceries, such as a supermarket or a minimart. False for a clothes shop, a clinic or a place to eat' },
  address: { type: 'string', description: 'The address of the shop itself, from the top of the receipt. Never one for a delivery. Empty if there is none' },
  postal_code: { type: 'string', description: 'The postal code in the address of the shop, 6 digits in Singapore. Empty if there is none' },
  currency: { type: 'string', description: 'The currency as printed, such as SGD or RM. Empty when there is only "$" or none at all' },
  abroad: { type: 'boolean', description: 'True only when something on the receipt says that the shop is not in Singapore, such as its address' },
  day: { type: 'string', description: 'The day of the purchase or the order as YYYY-MM-DD, never of a delivery. Empty if there is none' },
  total: { type: 'number', description: 'The total for everything, also when only a deposit was paid. 0 if it is not on the photo' },
  items: {
    type: 'array',
    items: object({
      line: { type: 'string', description: 'The name of the item, exactly as printed' },
      name: { type: 'string', description: 'What the short name most likely stands for: brand, kind and size, such as "Meiji Hello Panda Milk 50g". Empty when you cannot tell' },
      product: { type: 'integer', description: 'The number of the product in the list, or 0 when none fits' },
      sure: { type: 'boolean', description: 'False when you hesitate, for example between two sizes' },
      // Not as a fixed list here: Gemini can turn the whole request away when that is long
      picture: { type: 'string', description: 'The name of one drawing from the list in the question, exactly as written there, even when the name of the item is unsure. "none" when nothing fits' },
      quantity: { type: 'integer', description: 'How many were bought. 1 for goods sold by weight' },
      amount: { type: 'number', description: 'What was paid for all of them together, after the discount of this item. 0 when it cannot be read' },
      deal: { type: 'boolean', description: 'True when the price needs more than one, as in "2 for 5.00"' },
      by_weight: { type: 'boolean', description: 'True for loose goods priced by weight' },
    }),
  },
});

/** The shops with a name that everybody has to use in the same way. */
export const shopNames = (list: PriceList) => [...new Set([...list.shops, ...SHOPS.map(shop => shop.name)])];

export class BadAnswer extends Error {}

const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
export const LONGEST = 60;

/** Singapore dollars, or nothing that says otherwise. */
const HERE = ['', '$', 'SGD', 'S$', 'SG$'];

/** Turns what a reader said into a receipt, or throws when it is not in the right shape. */
export function check(answer: unknown, list: PriceList, today: string): Read | Problem {
  const fail = (what: string): never => {
    throw new BadAnswer(what);
  };
  const text = (v: unknown, what: string, longest = LONGEST) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, longest) : fail(what));
  const flag = (v: unknown, what: string) => (typeof v === 'boolean' ? v : fail(what));
  const money = (v: unknown, what: string) => (typeof v === 'number' && v < 100_000 ? Math.round(v * 100) : fail(what));

  if (typeof answer !== 'object' || answer === null) return fail('no object');
  const a = answer as Record<string, unknown>;
  const problem = PROBLEMS.find(p => p === a.kind);
  if (problem === 'not-a-receipt') return problem;
  if (!problem && a.kind !== 'receipt') return fail('kind');
  if (!Array.isArray(a.items) || a.items.length > 300) return fail('items');
  const items = a.items.flatMap((item: Record<string, unknown> | null): ReadItem[] => {
    const line = text(item?.line, 'line');
    const paid = money(item!.amount, 'amount');
    const { quantity, product } = item!;
    if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > 999) return fail('quantity');
    if (typeof product !== 'number') return fail('product');
    const name = text(item!.name, 'name');
    const inList = list.products[product - 1]?.name;
    const guess = (flag(item!.sure, 'sure') && inList) || name || inList || '';
    const choice = item!.picture;
    const picture = typeof choice === 'string' && Object.hasOwn(PICTURES, choice) ? PICTURES[choice as keyof typeof PICTURES] : undefined;
    const more = { ...(picture && { picture }), byWeight: flag(item!.by_weight, 'by_weight'), deal: flag(item!.deal, 'deal') };
    // Without a name or a price there is nothing to show, and the other lines still count
    return line && paid > 0 ? [{ line, guess, ...more, quantity, price: Math.round(paid / quantity), paid }] : [];
  });
  if (!items.length) return problem ?? 'not-a-receipt';

  const cut = problem === 'cut-off';
  const printed = text(a.shop, 'shop');
  const day = text(a.day, 'day');
  const currency = text(a.currency, 'currency', 4);
  const foreign = flag(a.abroad, 'abroad') || !HERE.includes(currency.toUpperCase());
  const postal = postalOf(text(a.postal_code, 'postal_code'), text(a.address, 'address', 200));
  const total = cut ? 0 : money(a.total, 'total');
  return {
    shop: printed ? shopNames(list).find(name => plain(name) === plain(printed)) ?? printed : null,
    groceries: flag(a.groceries, 'groceries'),
    postal,
    ...(foreign && { foreign: currency }),
    day: isDay(day) && day <= today ? day : null,
    total: cut ? items.reduce((sum, item) => sum + item.paid, 0) : Math.max(0, total),
    ...(cut && { cut }),
    items,
  };
}
