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

/** The animals a shopper can be, with what they cost in coins. Everybody has the dog. */
export const ANIMALS = { dog: 0, cat: 60, rabbit: 90, otter: 120, panda: 200, penguin: 300 };
export type AnimalId = keyof typeof ANIMALS;
export const ANIMAL_IDS = Object.keys(ANIMALS) as AnimalId[];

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
 * `printed` is what the receipt says, and `name` is the exact product with its brand and size.
 */
const PRODUCTS = {
  rice: { printed: 'SongHe Rice 5kg', name: 'SongHe Thai Rice 5kg', prices: { fairprice: 1490, shengsiong: 1410, giant: 1500, coldstorage: 1510 } },
  eggs: { printed: 'S.Choon Eggs 30s', name: 'Seng Choon Eggs 30s', prices: { fairprice: 890, shengsiong: 890, giant: 850, coldstorage: 930 } },
  kopi: { printed: 'Owl Kopi-O 30s', name: 'Owl Kopi-O 30s', prices: { fairprice: 780, shengsiong: 750, giant: 780, donki: 820, ustars: 800 } },
  milk: { printed: 'Meiji Milk 2L', name: 'Meiji Fresh Milk 2L', prices: { fairprice: 695, shengsiong: 670, giant: 705, coldstorage: 730, donki: 720 } },
  towel: { printed: 'Scott Towel 8s', name: 'Scott Kitchen Towel 8s', prices: { fairprice: 690, shengsiong: 690, giant: 670, donki: 720 } },
  bread: { printed: 'Gardenia White', name: 'Gardenia White Bread 400g', prices: { fairprice: 295, shengsiong: 295, giant: 310, coldstorage: 330, ustars: 315 } },
  bananas: { printed: 'Dole Bananas', name: 'Dole Bananas', prices: { fairprice: 230, shengsiong: 240, giant: 230, donki: 270 } },
  tofu: { printed: 'Unicurd Tofu', name: 'Unicurd Silken Tofu 300g', prices: { fairprice: 125, shengsiong: 130, coldstorage: 150, donki: 145 } },
  oil: { printed: 'Knife Oil 2L', name: 'Knife Cooking Oil 2L', prices: { fairprice: 845, shengsiong: 820, giant: 860, coldstorage: 890 } },
  noodles: { printed: 'Koka Noodles 5s', name: 'Koka Chicken Noodles 5s', prices: { fairprice: 305, shengsiong: 285, giant: 310, coldstorage: 330, donki: 325, ustars: 330 } },
  chicken: { printed: 'Chicken 1.2kg', name: 'Fresh Whole Chicken 1.2kg', prices: { fairprice: 790, shengsiong: 750, giant: 795, coldstorage: 850 } },
  apples: { printed: 'Gala Apples 6s', name: 'Royal Gala Apples 6s', prices: { fairprice: 395, shengsiong: 420, giant: 430, coldstorage: 450, donki: 440 } },
  carrots: { printed: 'AU Carrots 1kg', name: 'Australian Carrots 1kg', prices: { fairprice: 190, shengsiong: 165, giant: 185, coldstorage: 215 } },
  soy: { printed: 'Tai Hua Soy', name: 'Tai Hua Light Soy Sauce 640ml', prices: { fairprice: 345, shengsiong: 340, giant: 340, coldstorage: 370, donki: 360, ustars: 310 } },
  rolls: { printed: 'Kleenex TR 10s', name: 'Kleenex Toilet Rolls 10s', prices: { fairprice: 695, shengsiong: 720, giant: 745, coldstorage: 780, donki: 735 } },
  detergent: { printed: 'Top Deterg 3L', name: 'Top Detergent 3L', prices: { fairprice: 1040, shengsiong: 1030, giant: 990, coldstorage: 1080 } },
  yogurt: { printed: 'Marigold Yog 4s', name: 'Marigold Yogurt 4s', prices: { fairprice: 480, shengsiong: 490, giant: 510, coldstorage: 530, donki: 540 } },
  cheese: { printed: 'Cowhead Chs 12s', name: 'Cowhead Cheese Slices 12s', prices: { fairprice: 575, shengsiong: 560, giant: 585, coldstorage: 615 } },
  tea: { printed: 'Lipton GrTea 20s', name: 'Lipton Green Tea 20s', prices: { coldstorage: 620, donki: 590 }, old: { giant: { price: 560, seen: '2026-11-03' } } },
  mochi: { printed: 'RoyalFam Mochi', name: 'Royal Family Mochi 6s', prices: { donki: 480 } },
} satisfies Record<string, Product>;

export type GroceryId = keyof typeof PRODUCTS;
export const isGrocery = (v: unknown): v is GroceryId => typeof v === 'string' && Object.hasOwn(PRODUCTS, v);
/** The exact product, such as "Meiji Fresh Milk 2L". */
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
  donki: receipt('donki', ['noodles', 'tea', 'mochi'], ['milk', 'towel', 'rolls'], { id: 'milk', printed: 'Meiji Milk', ask: '2 litre milk' }),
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
  { grocery: 'eggs', say: 'Psst! Eggs are $8.50 today', sub: 'Seng Choon 30s at Giant', names: ['giant'] },
  { grocery: 'rice', say: 'Rice is 80¢ off its usual', sub: 'SongHe 5kg at Sheng Siong', names: ['shengsiong'] },
  { grocery: 'milk', say: 'Skip Meiji milk at FairPrice', sub: '25¢ less at Sheng Siong', names: ['fairprice', 'shengsiong'] },
];

/** For when none of those is left. */
const SPARE_TIPS: readonly Tip[] = [
  { grocery: 'apples', say: 'Apples are $3.95 today', sub: 'Royal Gala 6s at FairPrice', names: ['fairprice'] },
];

/** The tips to go round, without the shops the shopper took off the map. There may be none. */
export function tipsFor(off: readonly ShopId[]): readonly Tip[] {
  const useful = (tip: Tip) => !tip.names.some(id => off.includes(id));
  const tips = TIPS.filter(useful);
  return tips.length ? tips : SPARE_TIPS.filter(useful);
}
