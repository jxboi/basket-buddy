import { SHOPS, type GroceryId, type Receipt, type ShopId } from './data';

/** One item that costs less at another shop. */
export interface Found {
  id: GroceryId;
  shop: ShopId;
  paid: number;
  price: number;
}

/** Any other item on the receipt. */
export interface Other {
  id: GroceryId;
  paid: number;
  /** A cheaper price that is too old to count, with the day it was last seen, YYYY-MM-DD. */
  old?: { shop: ShopId; price: number; seen: string };
}

/** What a shopper gets to see for a receipt. Plain data, so it can be kept exactly as it was that day. */
export interface Result {
  /** The whole bill, also what is not cheaper anywhere. */
  paid: number;
  /** Grouped by shop, biggest saving first within a shop. */
  items: Found[];
  /** Everything else that was bought, in the order of the receipt. */
  rest: Other[];
}

export const savingOf = ({ items }: Result) => items.reduce((sum, i) => sum + i.paid - i.price, 0);

export const paidTotal = (receipt: Receipt) => receipt.items.reduce((sum, i) => sum + i.paid, 0);

/** 1 coin for each item and 3 for each price the app has not seen. */
export const coinsFor = (receipt: Receipt) =>
  receipt.items.reduce((sum, i) => sum + 1 + (i.newPrice ? 3 : 0), 0);

/**
 * Compares a receipt with every shop except the ones in `off`, which the shopper took off the map.
 * An unclear item is with the rest until the shopper has made it `sure`.
 */
export function compare(receipt: Receipt, off: readonly ShopId[], sure = false): Result {
  const shops = SHOPS.map(s => s.id).filter(id => id !== receipt.shop && !off.includes(id));
  const items: Found[] = [];
  const rest: Other[] = [];
  for (const { id, paid, prices, old: oldPrices } of receipt.items) {
    if (id === receipt.unclear?.id && !sure) {
      rest.push({ id, paid });
      continue;
    }
    let best: Found | null = null;
    for (const shop of shops) {
      const price = prices[shop];
      if (price !== undefined && price < (best?.price ?? paid)) best = { id, shop, paid, price };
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
    rest.push({ id, paid, ...(old && { old }) });
  }
  const order = (id: ShopId) => shops.indexOf(id);
  items.sort((a, b) => order(a.shop) - order(b.shop) || b.paid - b.price - (a.paid - a.price));
  return { paid: paidTotal(receipt), items, rest };
}

/** The item to ask about, when the answer would change the saving. */
export const question = (receipt: Receipt, off: readonly ShopId[]) =>
  savingOf(compare(receipt, off, true)) === savingOf(compare(receipt, off)) ? undefined : receipt.unclear;

/** 640 becomes "6.40". */
export const amount = (cents: number) => (cents / 100).toFixed(2);
export const dollars = (cents: number) => `$${amount(cents)}`;
export const less = (cents: number) => `−$${amount(cents)}`;
