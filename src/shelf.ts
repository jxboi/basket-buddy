import { receiptFrom, shopId, type ShelfAnswer } from './answer';
import { PICTURES, PRODUCTS, SHOPS, type GroceryId, type PictureId, type ReceiptItem, type ShopId } from './data';
import { plain, readLine, type Where } from './shopLine';
import { compare, type Result } from './savings';
import { coinsForShelf, type State } from './store';

// A photo of price labels in a shop. Its answer is only in the memory of the open app, and gone once it is closed.

export interface ShelfResult {
  shop: ShopId;
  place: string;
  list: Result;
  /** New and changed prices. */
  added: number;
  coins: number;
  /** Mark individual prices when only some were added. */
  marked: ReadonlySet<string>;
}
export const shelf: {
  result: ShelfResult | null;
  /** The sample shelf that was snapped, by its name. */
  sample?: string;
  /** What somebody was typing when the photo turned out to bring nothing, for the next one. */
  typed?: string;
} = { result: null };
export const forgetShelf = () => void (shelf.result = null);

export const CHAINS = SHOPS.map(s => s.name);
export const whereOf = (line: string): Where => readLine(line, CHAINS);
/** The shop with a drawing that a line is about, or the name as typed. */
export const shopOf = (line: string): ShopId => shopId(whereOf(line).shop);

/** What a tester gets to see. Shops that they took off the map are never suggested. */
export function shelfResult({ shop, place, added, items, prices }: ShelfAnswer, off: readonly ShopId[]): ShelfResult {
  const lines = items.map(({ product, picture, price }) => ({ line: product, product, picture, quantity: 1, price, paid: price, sure: true }));
  const list = compare(receiptFrom({ shop, day: null, total: 0, items: lines, prices, newPrices: 0 }), off);
  const marked = new Set(added > 0 && added < items.length ? items.filter(item => item.added === true).map(item => item.product) : []);
  return { shop: shopId(shop), place, list, added, coins: coinsForShelf(added), marked };
}

// ---- Invented shelves, for everybody without an invite

export interface Good {
  picture: PictureId;
  cents: number;
  item: ReceiptItem;
}
export interface SampleShelf {
  /** How many stand beside each other. There are three boards. */
  cols: number;
  goods: Good[];
  name: string;
}

/** One of the sample products, with the same prices as on the sample receipts. */
function product(id: GroceryId, at: ShopId): Good {
  const { printed, name: _, prices } = PRODUCTS[id];
  const all: Partial<Record<ShopId, number>> = prices;
  const cents = all[at] ?? all.fairprice ?? Object.values(all)[0]!;
  return { picture: id as PictureId, cents, item: { id, printed, paid: cents, newPrice: false, prices: all, old: {} } };
}
const thing = (name: string, picture: PictureId, cents: number, prices: ReceiptItem['prices']): Good =>
  ({ picture, cents, item: { id: name, name, picture, printed: name, paid: cents, newPrice: false, prices, old: {} } });

const pictureNames = Object.fromEntries(Object.entries(PICTURES).map(([name, picture]) => [picture, name]));
const other = (list: string): Good[] => list.split(' ').map(text => {
  const [picture, price, size] = text.split(':');
  return thing(`${pictureNames[picture!]} ${size}`, picture as PictureId, Math.round(Number(price) * 100), {});
});

/** Each thing of the first list stands between others, so that the shelf looks mixed. No picture is there twice. */
const mix = (first: Good[], others: Good[]) => others.flatMap((good, i) => (i % 2 || !first[i / 2] ? [good] : [first[i / 2]!, good])).concat(first.slice(Math.ceil(others.length / 2)));

const food = (at: ShopId): SampleShelf[] => [
  { name: 'food 1', cols: 6, goods: mix((['rice', 'eggs', 'bread', 'kopi', 'bananas'] as const).map(id => product(id, at)),
    other('ketchup:4.20:500g honey:9.50:500g jam:5.30:350g butter:6.10:250g cans:2.40:400g snacks:2.15:90g biscuits:3.70:200g pasta:2.80:500g sugar:2.25:1kg flour:2.60:1kg spices:3.10:50g cereal:6.45:400g salt:1.20:500g')) },
  { name: 'food 2', cols: 5, goods: mix((['milk', 'oil', 'noodles', 'tofu', 'rolls'] as const).map(id => product(id, at)),
    other('juice:4.95:1L water:1.10:500ml seaweed:4.35:8s nuts:5.80:250g chocolate:3.95:100g shampoo:8.70:400ml soap:4.15:3s toothpaste:3.90:100g tissues:5.20:5s candy:2.60:150g')) },
];
const DESK: SampleShelf[] = [
  { name: 'desk 1', cols: 6, goods: mix([
    thing('Faber-Castell 2B Pencils 12s', 'stationery', 590, { fairprice: 520, giant: 540 }), thing('Campap Notebook 80 sheets', 'notebooks', 450, { giant: 390, fairprice: 410 }), thing('Pilot G2 Gel Pens 3s', 'pens', 870, { fairprice: 845, giant: 860 }),
  ], other('books:12.90:1s scissors:4.90:1s artsupplies:8.90:12s calculator:19.90:1s glue:2.10:35g greetingcards:3.50:1s tape:1.80:2s magazines:7.90:1s puzzles:14.90:1s backpacks:39.90:1s gifts:6.50:1s buildingblocks:24.90:1s balloons:2.60:10s batteries:7.95:6s toycars:5.20:1s')) },
  { name: 'desk 2', cols: 5, goods: mix([
    thing('Energizer AA Batteries 4s', 'batteries', 795, { fairprice: 690, giant: 720 }), thing('Stabilo Boss Highlighters 4s', 'pens', 630, { giant: 590, fairprice: 610 }),
  ], other('books:16.90:1s headphones:29.90:1s notebooks:2.70:1s stationery:3.60:5s scissors:3.20:1s memorycard:12.90:1s magazines:8.40:1s musicalinstruments:18.90:1s glue:1.60:21g computermouse:15.90:1s artsupplies:11.50:18s tape:2.30:3s toys:9.90:1s')) },
];

const key = (line: string, { name }: SampleShelf) => `sample ${plain(line)} ${name}`;

/** The shelf in front of the camera: one that was not snapped in this shop yet, or the first one again. */
export function sampleShelf(line: string, { shelves }: State): SampleShelf {
  const all = /book|popular|pen\b|pens|station|\bart\b/i.test(line) ? DESK : food(shopOf(line));
  return all.find(one => shelves[key(line, one)] === undefined) ?? all[0]!;
}

/** What it brings, and the name it earns its coins under. `seen` is the one that was snapped, before the shop was known. */
export function sampleResult(line: string, state: State, seen?: string): { result: ShelfResult; name: string } {
  const one = [...food(shopOf(line)), ...DESK].find(({ name }) => name === seen) ?? sampleShelf(line, state);
  const name = key(line, one);
  const added = state.shelves[name] === undefined ? one.goods.length : 0;
  const shop = shopOf(line);
  const list = compare({ shop, items: one.goods.map(good => good.item) }, state.off);
  return { name, result: { shop, place: whereOf(line).place, list, added, coins: coinsForShelf(added), marked: new Set() } };
}
