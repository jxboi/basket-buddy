// Everything here is invented sample data. Never present it as real prices.

export type ShopId = 'fairprice' | 'shengsiong' | 'giant' | 'coldstorage' | 'donki' | 'ustars';

export interface Shop {
  id: ShopId;
  name: string;
  colour: string;
}

/** The order here is also the order shops are listed in. */
export const SHOPS: readonly Shop[] = [
  { id: 'fairprice', name: 'FairPrice', colour: '#6FA8F5' },
  { id: 'shengsiong', name: 'Sheng Siong', colour: '#FFD34E' },
  { id: 'giant', name: 'Giant', colour: '#8FDDB4' },
  { id: 'coldstorage', name: 'Cold Storage', colour: '#FF9D6B' },
  { id: 'donki', name: 'Don Don Donki', colour: '#B79CF0' },
  { id: 'ustars', name: 'U Stars', colour: '#5FC4C0' },
];

export const shop = (id: ShopId): Shop => SHOPS.find(s => s.id === id)!;

type Prices = Partial<Record<ShopId, number>>;

/** A price nobody has seen for a while, with the day it was last seen, YYYY-MM-DD. */
type OldPrices = Partial<Record<ShopId, { price: number; seen: string }>>;

interface Product {
  printed: string;
  name: string;
  prices: Prices;
  old?: OldPrices;
}

/**
 * One price for each product at each shop, in cents, like all money here.
 * Every receipt is made from this list, so two of them can never disagree.
 * `printed` is what the receipt says, and `name` is what a shopper would call it.
 */
const PRODUCTS = {
  rice: { printed: 'Rice 5kg', name: 'Rice', prices: { fairprice: 1490, shengsiong: 1290, giant: 1520, coldstorage: 1650 } },
  eggs: { printed: 'Eggs 30s', name: 'Eggs', prices: { fairprice: 890, shengsiong: 890, giant: 750, coldstorage: 980 } },
  kopi: { printed: 'Kopi powder', name: 'Kopi', prices: { fairprice: 780, shengsiong: 660, giant: 780, donki: 850, ustars: 850 } },
  milk: { printed: 'Fresh milk 2L', name: 'Milk', prices: { fairprice: 695, shengsiong: 595, giant: 710, coldstorage: 745, donki: 720 } },
  towel: { printed: 'Kitchen towel', name: 'Kitchen towel', prices: { fairprice: 690, shengsiong: 690, giant: 610, donki: 790 } },
  bread: { printed: 'Bread', name: 'Bread', prices: { fairprice: 295, shengsiong: 295, giant: 310, coldstorage: 340, ustars: 340 } },
  bananas: { printed: 'Bananas', name: 'Bananas', prices: { fairprice: 230, shengsiong: 240, giant: 230, donki: 290 } },
  tofu: { printed: 'Tofu', name: 'Tofu', prices: { fairprice: 125, shengsiong: 130, coldstorage: 165, donki: 150 } },
  oil: { printed: 'Cooking oil 2L', name: 'Cooking oil', prices: { fairprice: 845, shengsiong: 790, giant: 890, coldstorage: 995 } },
  noodles: { printed: 'Noodles 5s', name: 'Noodles', prices: { fairprice: 320, shengsiong: 285, giant: 310, coldstorage: 380, donki: 350, ustars: 380 } },
  chicken: { printed: 'Whole chicken', name: 'Chicken', prices: { fairprice: 790, shengsiong: 750, giant: 820, coldstorage: 1090 } },
  apples: { printed: 'Apples 6s', name: 'Apples', prices: { fairprice: 395, shengsiong: 420, giant: 450, coldstorage: 520, donki: 480 } },
  carrots: { printed: 'Carrots 1kg', name: 'Carrots', prices: { fairprice: 190, shengsiong: 160, giant: 185, coldstorage: 260 } },
  soy: { printed: 'Soy sauce', name: 'Soy sauce', prices: { fairprice: 365, shengsiong: 340, giant: 340, coldstorage: 425, donki: 390, ustars: 290 } },
  rolls: { printed: 'Toilet rolls 10s', name: 'Toilet rolls', prices: { fairprice: 695, shengsiong: 720, giant: 790, coldstorage: 895, donki: 760 } },
  detergent: { printed: 'Detergent 3L', name: 'Detergent', prices: { fairprice: 1090, shengsiong: 1050, giant: 990, coldstorage: 1290 } },
  yogurt: { printed: 'Yogurt 4s', name: 'Yogurt', prices: { fairprice: 480, shengsiong: 510, giant: 540, coldstorage: 560, donki: 590 } },
  cheese: { printed: 'Cheese slices', name: 'Cheese', prices: { fairprice: 575, shengsiong: 560, giant: 620, coldstorage: 690 } },
  tea: { printed: 'Green tea 20s', name: 'Green tea', prices: { donki: 590, coldstorage: 640 }, old: { giant: { price: 490, seen: '2026-11-03' } } },
  mochi: { printed: 'Mochi 6s', name: 'Mochi', prices: { donki: 480 } },
} satisfies Record<string, Product>;

export type GroceryId = keyof typeof PRODUCTS;
export const isGrocery = (v: unknown): v is GroceryId => typeof v === 'string' && Object.hasOwn(PRODUCTS, v);
/** What a shopper would call it. */
export const nameOf = (id: GroceryId): string => PRODUCTS[id].name;

export interface ReceiptItem {
  id: GroceryId;
  /** As printed on the receipt. */
  printed: string;
  paid: number;
  /** The app had not seen this price before, which earns more coins. */
  newPrice: boolean;
  /** Sample prices for the same product at every shop that sells it. */
  prices: Prices;
  /** Prices too old to count. They are shown with their day. */
  old: OldPrices;
}

/** An item the app could not read for certain, and what it would ask: "Is this the 2 litre milk?" */
export interface Unclear {
  id: 'rice' | 'eggs' | 'milk';
  printed: string;
  ask: string;
}

export interface Receipt {
  shop: ShopId;
  items: readonly ReceiptItem[];
  /** One at most, so a shopper never has to fill in a form. */
  unclear?: Unclear;
}

/** A receipt from one shop. The products in `fresh` have prices the app had not seen before. */
function receipt(from: ShopId, fresh: GroceryId[], known: GroceryId[], unclear?: Unclear): Receipt {
  const item = (id: GroceryId, newPrice: boolean): ReceiptItem => {
    const { printed, name, prices, old = {} }: Product = PRODUCTS[id];
    const paid = prices[from];
    if (paid === undefined) throw new Error(`${name} has no price at ${from}`);
    return { id, printed: unclear?.id === id ? unclear.printed : printed, paid, newPrice, prices, old };
  };
  return { shop: from, items: [...fresh.map(id => item(id, true)), ...known.map(id => item(id, false))], unclear };
}

/** The sample receipts, one from a shop, in the order the test control lists them. */
export const RECEIPTS = {
  fairprice: receipt('fairprice', ['rice', 'eggs', 'kopi', 'milk', 'towel'], ['bread', 'bananas', 'tofu']),
  shengsiong: receipt('shengsiong', ['apples'], ['kopi', 'bread']),
  giant: receipt(
    'giant',
    ['oil', 'noodles', 'chicken', 'apples', 'carrots', 'soy', 'rolls', 'detergent', 'yogurt', 'cheese'],
    ['rice', 'eggs', 'kopi', 'milk', 'towel', 'bread', 'bananas'],
  ),
  coldstorage: receipt('coldstorage', ['chicken', 'detergent'], ['oil', 'cheese', 'apples', 'tofu']),
  ustars: receipt('ustars', ['soy', 'noodles'], ['kopi', 'bread']),
  donki: receipt('donki', ['noodles', 'tea', 'mochi'], ['milk', 'towel', 'rolls'], { id: 'milk', printed: 'Fresh milk', ask: '2 litre milk' }),
};

export type ReceiptId = keyof typeof RECEIPTS;
export const RECEIPT_IDS = Object.keys(RECEIPTS) as ReceiptId[];

interface Tip {
  grocery: 'eggs' | 'rice' | 'milk' | 'apples';
  say: string;
  sub: string;
  /** The shops it names. With one of them taken off the map, the tip is no use. */
  names: readonly ShopId[];
}

const TIPS: readonly Tip[] = [
  { grocery: 'eggs', say: 'Psst! Eggs are $7.50 today', sub: 'At Giant. Poke me for more', names: ['giant'] },
  { grocery: 'rice', say: 'Rice is $2 off its usual', sub: '$12.90 at Sheng Siong', names: ['shengsiong'] },
  { grocery: 'milk', say: 'Skip milk at FairPrice', sub: 'It is $1 less at Sheng Siong', names: ['fairprice', 'shengsiong'] },
];

/** For when none of those is left. The last one names no shop. */
const SPARE_TIPS: readonly Tip[] = [
  { grocery: 'apples', say: 'Apples are $3.95 today', sub: 'At FairPrice', names: ['fairprice'] },
  { grocery: 'eggs', say: 'Got a receipt?', sub: "I'll look for a better price", names: [] },
];

/** The tips to go round, without the shops the shopper took off the map. There is always one. */
export function tipsFor(off: readonly ShopId[]): readonly Tip[] {
  const useful = (tip: Tip) => !tip.names.some(id => off.includes(id));
  const tips = TIPS.filter(useful);
  return tips.length ? tips : [SPARE_TIPS.find(useful)!];
}
