import { SHOPS, type GroceryId, type Receipt, type ReceiptItem, type ShopId } from './data';

/** A price that somebody saw, in cents. */
export interface Known {
  price: number;
  /** YYYY-MM-DD */
  day: string;
  /** Too old to count. */
  old?: true;
}

/** What the server says about a photo of a receipt. */
export interface Answer {
  shop: string;
  day: string | null;
  total: number;
  items: {
    /** As printed. */
    line: string;
    product: string | null;
    picture: GroceryId | null;
    quantity: number;
    /** For one, after its own discount. */
    price: number;
    /** For the whole line. */
    paid: number;
    /** The product is certain. */
    sure: boolean;
  }[];
  /** By product and shop. */
  prices: Record<string, Record<string, Known>>;
  newPrices: number;
}

const shopId = (name: string): ShopId => SHOPS.find(shop => shop.name === name)?.id ?? name;

/**
 * The same receipt gives the same key, also from another photo. Words can be read a little
 * differently each time, so the items count by what they cost.
 */
export const keyOf = ({ shop, day, total, items }: Answer) =>
  `real ${[shop, day ?? '', total, ...items.map(i => i.paid).sort((a, b) => a - b)].join(' ')}`;

/** Turns an answer into a receipt like the samples, so that all the rest works the same. */
export function receiptFrom({ shop, total, items, prices, newPrices }: Answer): Receipt {
  const from = shopId(shop);
  const itemOf = ({ line, product, picture, quantity, paid }: Answer['items'][number], i: number, as: string | null): ReceiptItem => {
    const now: ReceiptItem['prices'] = {};
    const old: ReceiptItem['old'] = {};
    for (const [name, known] of Object.entries((as && prices[as]) || {})) {
      if (known.old) old[shopId(name)] = { price: known.price * quantity, seen: known.day };
      else now[shopId(name)] = known.price * quantity;
    }
    const name = as ?? line;
    return { id: product && as ? name : `line ${i + 1}`, name, ...(as && picture && { picture }), ...(quantity > 1 && { quantity }), printed: line, paid, newPrice: false, prices: now, old };
  };
  const cheaper = (item: ReceiptItem) => Object.entries(item.prices).some(([id, price]) => id !== from && price! < item.paid);
  // One question at most. It is always about the same item, whatever shops are off the map.
  const asked = items.findIndex((item, i) => !item.sure && item.product && cheaper(itemOf(item, i, item.product)));
  const list = items.map((item, i): ReceiptItem => {
    if (item.sure) return itemOf(item, i, item.product);
    // Its own id, because the same product can be on another line for certain
    return i === asked ? { ...itemOf(item, i, item.product), id: `? ${item.product}` } : itemOf(item, i, null);
  });
  const unclear = list[asked];
  return {
    shop: from,
    items: list,
    // A size stays with the word before it when the line breaks
    ...(unclear && { unclear: { id: unclear.id, printed: unclear.printed, ask: unclear.name!.replace(/ (?=\S+$)/, '\u00a0') } }),
    real: { total, newPrices },
  };
}
