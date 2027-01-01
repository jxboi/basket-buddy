import { SHOPS, type Bought, type Receipt, type ReceiptItem, type ShopId } from './data';

/** One item that costs less at another shop. */
export interface Found extends Bought {
  shop: ShopId;
  paid: number;
  price: number;
  /** How far the shop is from the one on the receipt, in metres, where that is known. */
  away?: number;
  /** Further than most people go for it, so it is only a hint and not counted. */
  far?: true;
  /** The mall or the street, for a price that was seen on a shelf. */
  place?: string;
}

/** Any other item on the receipt. */
export interface Other extends Bought {
  paid: number;
  /** A cheaper price that is too old to count, with the day it was last seen, YYYY-MM-DD. */
  old?: { shop: ShopId; price: number; seen: string };
}

/** What a shopper gets to see for a receipt. Plain data, so it can be kept exactly as it was that day. */
export interface Result {
  /** The whole bill, also what is not cheaper anywhere. */
  paid: number;
  /** Biggest saving first, whatever the shop. Far ones are last. Older saved ones are still grouped by shop. */
  items: Found[];
  /** Everything else that was bought, in the order of the receipt. */
  rest: Other[];
  /** No price of another shop was known for anything on it, so nothing can be said about the shop. Only on a real one. */
  unknown?: true;
  newPrices?: number;
  /** The end of the receipt was not on the photo, so `paid` is only what its items add up to. */
  cut?: true;
  /** Readable lines with a usable price from another shop. Absent on older saved cut-off receipts. */
  compared?: number;
  /** The receipt is not from Singapore, so nothing can be compared. This is its currency, as printed. */
  foreign?: string;
}

/** What to remember about an item: where one of it costs less, or else what one cost, and where. */
export interface Price {
  shop: ShopId;
  price: number;
  /** The mall or the street, for a price that was seen on a shelf. */
  place?: string;
  /** The currency of a receipt that is not from Singapore. */
  foreign?: string;
}

export function priceOf(item: Found | Other, from: ShopId, foreign?: string): Price {
  const one = item.quantity ?? 1;
  if ('shop' in item) return { shop: item.shop, price: item.price / one, ...(item.place && { place: item.place }) };
  return { shop: from, price: item.paid / one, ...(foreign !== undefined && { foreign }) };
}

/** The order of the list: the biggest saving first, whatever the shop, and the far ones after all others. */
export const biggestFirst = (items: readonly Found[]) =>
  [...items].sort((a, b) => Number(a.far ?? 0) - Number(b.far ?? 0) || b.paid - b.price - (a.paid - a.price));

/** Without what is far away. */
export const savingOf = ({ items }: Result) => items.reduce((sum, i) => (i.far ? sum : sum + i.paid - i.price), 0);

/** 600 is "600 m", and 1400 is "1.4 km". */
const distance = (metres: number) => (metres < 1000 ? `${metres} m` : `${Number((metres / 1000).toFixed(metres < 10_000 ? 1 : 0))} km`);

/** "600 m away", or "Far, 18 km". Empty when nobody knows. */
export const howFar = ({ away, far }: Pick<Found, 'away' | 'far'>) => (away === undefined ? '' : far ? `Far, ${distance(away)}` : `${distance(away)} away`);

/** What stands under the shop: how far it is, or else where. */
export const wayTo = (item: Pick<Found, 'away' | 'far' | 'place'>) => howFar(item) || (item.place ?? '');

export const paidTotal = (receipt: Receipt) => receipt.real?.total || receipt.items.reduce((sum, i) => sum + i.paid, 0);

/** 1 coin for each item and 3 for each price the app has not seen. */
export const coinsFor = ({ items, real }: Receipt) => items.length + 3 * (real?.newPrices ?? items.filter(i => i.newPrice).length);

const aboutOf = ({ id, name, picture, quantity, printed }: ReceiptItem): Bought =>
  ({ id, ...(name !== undefined && { name, ...(printed !== name && { printed }) }), ...(picture && { picture }), ...(quantity && { quantity }) });

/**
 * Compares a receipt with every shop except the ones in `off`, which the shopper took off the map.
 * An unclear item is with the rest until the shopper has made it `sure`.
 */
export function compare(receipt: Receipt, off: readonly ShopId[], sure = false, sampleCut = false): Result {
  const cut = sampleCut || receipt.real?.cut;
  const everywhere: ShopId[] = [...new Set([...SHOPS.map(s => s.id), ...receipt.items.flatMap(i => [...Object.keys(i.prices), ...Object.keys(i.old), ...Object.keys(i.far ?? {})])])];
  const shops = everywhere.filter(id => id !== receipt.shop && !off.includes(id));
  const items: Found[] = [];
  const rest: Other[] = [];
  let compared = 0;
  for (const item of receipt.items) {
    const { id, paid, prices, old: oldPrices, away, far, places } = item;
    if (id === receipt.unclear?.id && !sure) {
      // Nobody knows what a real one is, so it keeps the words of the receipt
      rest.push(item.name === undefined ? { id, paid } : { id, name: item.printed, paid });
      continue;
    }
    const about = aboutOf(item);
    let best: Found | null = null;
    if (shops.some(shop => prices[shop] !== undefined || far?.[shop] !== undefined)) compared++;
    for (const shop of shops) {
      const price = prices[shop];
      if (price !== undefined && price < (best?.price ?? paid)) best = { ...about, shop, paid, price, ...(away?.[shop] !== undefined && { away: away[shop] }), ...(places?.[shop] && { place: places[shop] }) };
    }
    if (!best) {
      for (const shop of shops) {
        const there = far?.[shop];
        if (there && there.price < (best?.price ?? paid)) best = { ...about, shop, paid, ...there, far: true };
      }
    }
    if (best) {
      items.push(best);
      continue;
    }
    let old: Other['old'];
    for (const shop of shops) {
      const known = oldPrices[shop];
      if (known && known.price < (old?.price ?? paid)) old = { shop, ...known };
    }
    rest.push({ ...about, paid, ...(old && { old }) });
  }
  return { paid: paidTotal(receipt), items: biggestFirst(items), rest, ...(receipt.real && !compared && { unknown: true as const, newPrices: receipt.real.newPrices }), ...(cut && { cut: true as const, compared }), ...(receipt.real?.foreign !== undefined && { foreign: receipt.real.foreign }) };
}

/** The item to ask about, when the answer would change the saving. */
export const question = (receipt: Receipt, off: readonly ShopId[]) =>
  savingOf(compare(receipt, off, true)) === savingOf(compare(receipt, off)) ? undefined : receipt.unclear;

/** 640 becomes "6.40", and 246000 becomes "2,460.00". */
export const amount = (cents: number) => (cents / 100).toFixed(2).replace(/\B(?=(\d{3})+\.)/g, ',');
export const dollars = (cents: number) => `$${amount(cents)}`;
/** In the currency of the receipt. Without one it is only the number. */
export const money = (cents: number, foreign?: string) => (foreign === undefined ? dollars(cents) : `${foreign} ${amount(cents)}`.trim());
export const itemCount = (count: number) => `${count} ${count === 1 ? 'item' : 'items'}`;
export const readableCount = ({ items, rest }: Result) => items.length + rest.length;
export const less = (cents: number) => `−$${amount(cents)}`;
