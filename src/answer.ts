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
  /** For one that is cut off, what its items add up to. */
  total: number;
  /** The end of the receipt is not on the photo. */
  cut?: true;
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
export const keyOf = ({ shop, day, total, cut, items }: Answer) =>
  `real ${[shop, day ?? '', cut ? CUT : total, ...items.map(i => i.paid).sort((a, b) => a - b)].join(' ')}`;

/** Stands in a key where the total of a whole receipt is. */
const CUT = 'cut';

const partsOf = (key: string, shop: string) => {
  const start = `real ${shop} `;
  if (!key.startsWith(start)) return null;
  const [day, total, ...paid] = key.slice(start.length).split(' ');
  return { day, cut: total === CUT, paid };
};

/**
 * Whether the receipt `now` is the one from `before`, when one of them or both are cut off: 'more' when it shows
 * more of it, and 'same' when it shows nothing new. Every price on the shorter one has to be on the other one too.
 */
export function partOf(now: string, before: string, shop: string): 'more' | 'same' | undefined {
  const [a, b] = [partsOf(now, shop), partsOf(before, shop)];
  if (!a || !b || (!a.cut && !b.cut) || (a.day && b.day && a.day !== b.day)) return undefined;
  const isIn = (few: string[], many: string[]) => {
    const left = [...many];
    return few.every(price => {
      const at = left.indexOf(price);
      if (at >= 0) left.splice(at, 1);
      return at >= 0;
    });
  };
  if (a.cut && isIn(a.paid, b.paid)) return 'same';
  return b.cut && isIn(b.paid, a.paid) ? 'more' : undefined;
}

/** Turns an answer into a receipt like the samples, so that all the rest works the same. */
export function receiptFrom({ shop, total, cut, items, prices, newPrices }: Answer): Receipt {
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
    real: { total, newPrices, ...(cut && { cut }) },
  };
}
