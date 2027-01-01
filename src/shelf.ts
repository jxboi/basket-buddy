import { receiptFrom, shopId, type ShelfAnswer } from './answer';
import { PRODUCTS, SHOPS, type GroceryId, type PictureId, type ReceiptItem, type ShopId } from './data';
import { plain, readLine, type Where } from './shopLine';
import { compare, type Found } from './savings';
import { coinsForShelf, type State } from './store';

// A photo of price labels in a shop. Its answer is only in the memory of the open app, and gone once it is closed.

export interface ShelfResult {
  shop: ShopId;
  /** What is cheaper at another shop. */
  tips: Found[];
  /** New and changed prices. */
  added: number;
  coins: number;
  /** One thing from the shelf, for the basket when nothing is cheaper. */
  holds?: PictureId;
}
export const shelf: { result: ShelfResult | null } = { result: null };
export const forgetShelf = () => void (shelf.result = null);

export const CHAINS = SHOPS.map(s => s.name);
export const whereOf = (line: string): Where => readLine(line, CHAINS);
/** The shop with a drawing that a line is about, or the name as typed. */
export const shopOf = (line: string): ShopId => shopId(whereOf(line).shop);

/** What a tester gets to see. Shops that they took off the map are never suggested. */
export function shelfResult({ shop, added, items, prices }: ShelfAnswer, off: readonly ShopId[]): ShelfResult {
  const lines = items.map(({ product, picture, price }) => ({ line: product, product, picture, quantity: 1, price, paid: price, sure: true }));
  const { items: tips } = compare(receiptFrom({ shop, day: null, total: 0, items: lines, prices, newPrices: 0 }), off);
  return { shop: shopId(shop), tips, added, coins: coinsForShelf(added), ...(items[0]?.picture && { holds: items[0].picture }) };
}

// ---- Invented shelves, for everybody without an invite

export interface Good {
  picture: PictureId;
  cents: number;
  /** Only for what has a price at another shop. */
  item?: ReceiptItem;
}
export interface SampleShelf {
  /** How many stand beside each other. There are three boards. */
  cols: number;
  goods: Good[];
  name: string;
}

const other = (list: string): Good[] => list.split(' ').map(text => {
  const [picture, price] = text.split(':');
  return { picture: picture as PictureId, cents: Math.round(Number(price) * 100) };
});

/** One of the sample products, with the same prices as on the sample receipts. */
function product(id: GroceryId, at: ShopId): Good {
  const { printed, name: _, prices } = PRODUCTS[id];
  const all: Partial<Record<ShopId, number>> = prices;
  const cents = all[at] ?? all.fairprice ?? Object.values(all)[0]!;
  return { picture: id as PictureId, cents, item: { id, printed, paid: cents, newPrice: false, prices: all, old: {} } };
}
const thing = (name: string, picture: PictureId, cents: number, prices: ReceiptItem['prices']): Good =>
  ({ picture, cents, item: { id: name, name, picture, printed: name, paid: cents, newPrice: false, prices, old: {} } });

/** Each thing of the first list stands between others, so that the shelf looks mixed. */
const mix = (first: Good[], others: Good[]) => others.flatMap((good, i) => (i % 2 || !first[i / 2] ? [good] : [first[i / 2]!, good])).concat(first.slice(Math.ceil(others.length / 2)));

const food = (at: ShopId): SampleShelf[] => [
  { name: 'food 1', cols: 6, goods: mix((['rice', 'eggs', 'bread', 'kopi', 'bananas'] as const).map(id => product(id, at)),
    other('ketchup:4.20 honey:9.50 jam:5.30 butter:6.10 cans:2.40 snacks:2.15 biscuits:3.70 pasta:2.80 sugar:2.25 flour:2.60 spices:3.10 cereal:6.45 salt:1.20')) },
  { name: 'food 2', cols: 5, goods: mix((['milk', 'oil', 'noodles', 'tofu', 'rolls'] as const).map(id => product(id, at)),
    other('juice:4.95 water:1.10 seaweed:4.35 nuts:5.80 chocolate:3.95 shampoo:8.70 soap:4.15 toothpaste:3.90 tissues:5.20 candy:2.60')) },
];
const DESK: SampleShelf[] = [
  { name: 'desk 1', cols: 6, goods: mix([
    thing('Faber-Castell 2B Pencils 12s', 'stationery', 590, { fairprice: 520, giant: 540 }), thing('Campap A5 Notebook 80 sheets', 'notebooks', 450, { giant: 390, fairprice: 410 }), thing('Pilot G2 Gel Pens 3s', 'pens', 870, { fairprice: 845, giant: 860 }),
  ], other('books:12.90 pens:2.90 notebooks:3.80 stationery:1.95 books:18.50 scissors:4.90 calculator:19.90 glue:2.10 tape:1.80 pens:3.40 artsupplies:8.90 greetingcards:3.50 books:9.90 notebooks:5.20 stationery:2.60')) },
  { name: 'desk 2', cols: 5, goods: mix([
    thing('Energizer AA Batteries 4s', 'batteries', 795, { fairprice: 690, giant: 720 }), thing('Stabilo Boss Highlighters 4s', 'pens', 630, { giant: 590, fairprice: 610 }),
  ], other('books:16.90 artsupplies:11.50 magazines:7.90 glue:1.60 scissors:3.20 notebooks:2.70 pens:4.80 puzzles:14.90 stationery:3.60 books:8.40 tape:2.30 greetingcards:4.20 calculator:24.90')) },
];

const key = (line: string, { name }: SampleShelf) => `sample ${plain(line)} ${name}`;

/** The shelf in front of the camera: one that was not snapped in this shop yet, or the first one again. */
export function sampleShelf(line: string, { shelves }: State): SampleShelf {
  const all = /book|popular|pen\b|pens|station|\bart\b/i.test(line) ? DESK : food(shopOf(line));
  return all.find(one => shelves[key(line, one)] === undefined) ?? all[0]!;
}

/** What it brings, and the name it earns its coins under. */
export function sampleResult(line: string, state: State): { result: ShelfResult; name: string } {
  const one = sampleShelf(line, state);
  const name = key(line, one);
  const added = state.shelves[name] === undefined ? one.goods.length : 0;
  const shop = shopOf(line);
  const { items: tips } = compare({ shop, items: one.goods.flatMap(good => good.item ?? []) }, state.off);
  return { name, result: { shop, tips, added, coins: coinsForShelf(added), holds: one.goods[0]!.picture } };
}
