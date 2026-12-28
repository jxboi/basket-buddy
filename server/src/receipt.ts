import { SHOPS } from '../../src/data';
import { isDay } from './days';
import type { PriceList, Product } from './priceFile';

export const PROBLEMS = ['blurred', 'cut-off', 'not-a-receipt'] as const;
export type Problem = (typeof PROBLEMS)[number];

export interface ReadItem {
  /** As printed. */
  line: string;
  product?: Product;
  /** False when the reader hesitated, for example between two sizes. */
  sure: boolean;
  byWeight: boolean;
  quantity: number;
  /** What one costs after its own discount, in cents. */
  price: number;
  /** What the line costs, in cents. */
  paid: number;
}

export interface Read {
  shop: string;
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
}

/** Looks at a photo and answers in the shape of `SHAPE`. What comes back is never trusted: `check` looks at it first. */
export type Reader = (ask: Ask) => Promise<{ answer: unknown; dollars: number }>;

const object = (properties: Record<string, object>) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });

/** The fixed shape of an answer. */
export const SHAPE = object({
  kind: { type: 'string', enum: ['receipt', ...PROBLEMS], description: 'What the photo is' },
  shop: { type: 'string', description: 'The name of the shop. Empty if the photo is not a readable receipt' },
  day: { type: 'string', description: 'The day on the receipt as YYYY-MM-DD. Empty if there is none' },
  total: { type: 'number', description: 'The total to pay in dollars. 0 if it is not on the photo' },
  items: {
    type: 'array',
    items: object({
      line: { type: 'string', description: 'The name of the item, exactly as printed' },
      product: { type: 'integer', description: 'The number of the product in the list, or 0 when none fits' },
      sure: { type: 'boolean', description: 'False when you hesitate, for example between two sizes' },
      quantity: { type: 'integer', description: 'How many were bought. 1 for goods sold by weight' },
      amount: { type: 'number', description: 'What was paid for all of them together in dollars, after the discount of this item' },
      by_weight: { type: 'boolean', description: 'True for loose goods priced by weight' },
    }),
  },
});

/** The shops with a name that everybody has to use in the same way. */
export const shopNames = (list: PriceList) => [...new Set([...list.shops, ...SHOPS.map(shop => shop.name)])];

export class BadAnswer extends Error {}

const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const LONGEST = 60;

/** Turns what a reader said into a receipt, or throws when it is not in the right shape. */
export function check(answer: unknown, list: PriceList, today: string): Read | Problem {
  const fail = (what: string): never => {
    throw new BadAnswer(what);
  };
  const text = (v: unknown, what: string) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, LONGEST) : fail(what));
  const money = (v: unknown, what: string) => (typeof v === 'number' && v >= 0 && v < 100_000 ? Math.round(v * 100) : fail(what));

  if (typeof answer !== 'object' || answer === null) return fail('no object');
  const a = answer as Record<string, unknown>;
  const problem = PROBLEMS.find(p => p === a.kind);
  const cut = problem === 'cut-off';
  if (problem && !cut) return problem;
  if (!cut && a.kind !== 'receipt') return fail('kind');
  if (!Array.isArray(a.items) || a.items.length > 300) return fail('items');
  // A line that is cut through has no name or no price, and is no item
  const whole = cut ? a.items.filter(item => text(item?.line, 'line') && money(item.amount, 'amount')) : a.items;
  if (cut && (!whole.length || !text(a.shop, 'shop'))) return problem;
  if (!whole.length) return 'not-a-receipt';
  const items = whole.map((item: Record<string, unknown> | null): ReadItem => {
    const line = text(item?.line, 'line');
    const quantity = item!.quantity;
    if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > 999) return fail('quantity');
    if (typeof item!.product !== 'number' || typeof item!.sure !== 'boolean' || typeof item!.by_weight !== 'boolean') return fail('item');
    const paid = money(item!.amount, 'amount');
    const byWeight = item!.by_weight;
    // Goods sold by weight are never compared, so they are no product
    const product = byWeight ? undefined : list.products[item!.product - 1];
    return { line: line || product?.name || fail('empty line'), ...(product && { product }), sure: item!.sure, byWeight, quantity, price: Math.round(paid / quantity), paid };
  });
  const printed = text(a.shop, 'shop') || fail('no shop');
  const day = text(a.day, 'day');
  return {
    shop: shopNames(list).find(name => plain(name) === plain(printed)) ?? printed,
    day: isDay(day) && day <= today ? day : null,
    total: cut ? items.reduce((sum, item) => sum + item.paid, 0) : money(a.total, 'total'),
    ...(cut && { cut }),
    items,
  };
}
