import { SHOPS, type Receipt, type ReceiptItem, type ShopId } from './data';

export type Awake = Record<ShopId, boolean>;

export interface CheaperItem {
  item: ReceiptItem;
  shop: ShopId;
  price: number;
  saving: number;
}

export interface Comparison {
  paid: number;
  couldPay: number;
  saving: number;
  /** Grouped by shop, biggest saving first within a shop. */
  cheaper: CheaperItem[];
}

export const paidTotal = (receipt: Receipt) => receipt.items.reduce((sum, i) => sum + i.paid, 0);

/** 1 coin for each item and 3 for each price the app has not seen. */
export const coinsFor = (receipt: Receipt) =>
  receipt.items.reduce((sum, i) => sum + 1 + (i.newPrice ? 3 : 0), 0);

/** Compares a receipt with the shops that are awake. */
export function compare(receipt: Receipt, awake: Awake): Comparison {
  const cheaper: CheaperItem[] = [];
  for (const item of receipt.items) {
    let best: CheaperItem | null = null;
    for (const { id } of SHOPS) {
      const price = item.elsewhere[id];
      if (id === receipt.shop || !awake[id] || price === undefined) continue;
      if (price < (best?.price ?? item.paid)) best = { item, shop: id, price, saving: item.paid - price };
    }
    if (best) cheaper.push(best);
  }
  const order = (id: ShopId) => SHOPS.findIndex(s => s.id === id);
  cheaper.sort((a, b) => order(a.shop) - order(b.shop) || b.saving - a.saving);
  const paid = paidTotal(receipt);
  const saving = cheaper.reduce((sum, c) => sum + c.saving, 0);
  return { paid, saving, couldPay: paid - saving, cheaper };
}

/** 640 becomes "6.40". */
export const amount = (cents: number) => (cents / 100).toFixed(2);
export const dollars = (cents: number) => `$${amount(cents)}`;
export const less = (cents: number) => `−$${amount(cents)}`;
