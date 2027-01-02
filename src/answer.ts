import { NO_SHOP, SHOPS, type PictureId, type Receipt, type ReceiptItem, type ShopId } from './data';

/** A price that somebody saw, in cents. */
export interface Known {
  price: number;
  /** YYYY-MM-DD */
  day: string;
  /** Too old to count. */
  old?: true;
  /** How far the shop is from the one on the receipt, in metres. Only where both places are known. */
  away?: number;
  /** The mall or the street, for a price from a shelf. */
  place?: string;
}

/** What the server says about a photo of a shelf. */
export interface ShelfAnswer {
  shop: string;
  place: string;
  /** How many prices are new, or not the ones from before. */
  added: number;
  /** Each product once, with what one costs on this shelf. Older servers omit the per-item added flag. */
  items: { product: string; picture: PictureId | null; price: number; added?: boolean }[];
  prices: Record<string, Record<string, Known>>;
}

/** What the server says about a photo of a receipt. */
export interface Answer {
  /** Null when it is not on the receipt. */
  shop: string | null;
  day: string | null;
  /** For one that is cut off, what its items add up to. */
  total: number;
  /** The end of the receipt is not on the photo. */
  cut?: true;
  /** The currency of a receipt that is not from Singapore, as printed. It can be empty. */
  foreign?: string;
  items: {
    /** As printed. */
    line: string;
    product: string | null;
    picture: PictureId | null;
    quantity: number;
    /** For one, after its own discount. */
    price: number;
    /** For the whole line. */
    paid: number;
    /** The product is certain. Earlier servers also sent doubtful ones. */
    sure: boolean;
  }[];
  /** By product and shop. */
  prices: Record<string, Record<string, Known>>;
  /** The same for shops that are far. */
  far?: Record<string, Record<string, Known>>;
  newPrices: number;
}

export const shopId = (name: string | null): ShopId => SHOPS.find(shop => shop.name === name)?.id ?? name ?? NO_SHOP;

/**
 * The same receipt gives the same key, also from another photo. Words can be read a little
 * differently each time, so the items count by what they cost.
 */
export const keyOf = ({ shop, day, total, cut, items }: Answer) =>
  `real ${[shop ?? NO_SHOP, day ?? '', cut ? CUT : total, ...items.map(i => i.paid).sort((a, b) => a - b)].join(' ')}`;

/** Stands in a key where the total of a whole receipt is. */
const CUT = 'cut';

const partsOf = (key: string, shop: string) => {
  const start = `real ${shop} `;
  if (!key.startsWith(start)) return null;
  const [day, total, ...paid] = key.slice(start.length).split(' ');
  return { day, cut: total === CUT, paid };
};

/** The reader already checked this day. Even older saves kept it in the repeat key. */
export function printedDay(key: string, shop: string): string | undefined {
  const day = partsOf(key, shop)?.day;
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return;
  const date = new Date(day);
  if (Number.isFinite(date.getTime()) && date.toISOString().startsWith(day)) return day;
}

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
export function receiptFrom({ shop, total, cut, foreign, items, prices, far, newPrices }: Answer): Receipt {
  const list = items.map(({ line, product, picture, quantity, paid, sure }, i): ReceiptItem => {
    const details = { ...(picture && { picture }), ...(quantity > 1 && { quantity }), printed: line, paid, newPrice: false };
    if (!product || !sure) return { id: `line ${i + 1}`, name: line, ...details, prices: {}, old: {} };
    const now: ReceiptItem['prices'] = {};
    const old: ReceiptItem['old'] = {};
    const away: NonNullable<ReceiptItem['away']> = {};
    const places: NonNullable<ReceiptItem['places']> = {};
    for (const [name, known] of Object.entries(prices[product] ?? {})) {
      if (known.old) old[shopId(name)] = { price: known.price * quantity, seen: known.day };
      else now[shopId(name)] = known.price * quantity;
      if (known.away !== undefined) away[shopId(name)] = known.away;
      if (known.place) places[shopId(name)] = known.place;
    }
    const distant = Object.entries(far?.[product] ?? {}).map(([name, { price, away = 0 }]) => [shopId(name), { price: price * quantity, away }]);
    return {
      id: product, name: product, ...details, prices: now, old,
      ...(Object.keys(away).length && { away }), ...(Object.keys(places).length && { places }), ...(distant.length && { far: Object.fromEntries(distant) }),
    };
  });
  return { shop: shopId(shop), items: list, real: { total, newPrices, ...(cut && { cut }), ...(foreign !== undefined && { foreign }) } };
}
