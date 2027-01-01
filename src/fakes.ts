import type { ReceiptId } from './data';

/**
 * What the server's fake reader can be asked for, to try everything without a key.
 * The samples come first. The test control lists them, and a real server ignores them.
 */
export const FAKES = {
  fairprice: 'FairPrice', shengsiong: 'Sheng Siong', giant: 'Giant', coldstorage: 'Cold Storage', ustars: 'U Stars', donki: 'Don Don Donki',
  mixed: 'Shop and items it does not know',
  'no-prices': 'No other prices',
  clothes: 'Clothes shop',
  order: 'Order confirmation',
  'all-far': 'Only far shops', 'new-names': 'New names', 'names-giant': 'New names at Giant',
  'names-agree': 'New names, both agree', 'names-agree-giant': 'Both agree, at Giant', 'names-misread': 'Known name, read differently', 'names-late': 'Second AI too late', 'names-down': 'Second AI broken',
  'no-shop': 'No shop', 'no-day': 'No day', 'too-old': '29 days old', 'unread-line': 'One line not read', 'wrong-total': '6 cents off', 'odd-price': 'Odd price',
  ringgit: 'Ringgit', delivery: 'Delivery', 'map-slow': 'Slow map', 'map-broken': 'Broken map',
  blurred: 'Blurred',
  'cut-items': 'Cut off', 'cut-no-shop': 'Cut off, no shop', 'cut-no-prices': 'Cut off, no other prices', 'cut-off': 'Cut off, nothing to use',
  'not-a-receipt': 'Not a receipt',
  'too-many': 'Too many photos', broken: 'Broken', slow: 'Slow', stuck: 'No answer',
} satisfies Record<ReceiptId, string> & Record<string, string>;

export type Fake = keyof typeof FAKES;
export const FAKE_IDS = Object.keys(FAKES) as Fake[];
export const isFake = (v: unknown): v is Fake => typeof v === 'string' && Object.hasOwn(FAKES, v);

/** The same for a photo of a shelf. */
export const SHELF_FAKES = {
  shelf: 'A shelf', 'shelf-none': 'Nothing cheaper', 'shelf-pens': 'New products', 'shelf-offers': 'Offers', 'shelf-twice': 'Same product twice',
  'shelf-long': 'Long names', 'shelf-sign': 'A sign and its product', 'shelf-crowd': 'Too many labels', 'shelf-no-size': 'No size', 'shelf-no-price': 'No price', 'shelf-no-name': 'No name', unread: 'No clear label', 'shelf-down': 'Second AI broken', broken: 'Broken', stuck: 'No answer', 'too-many': 'Too many photos',
} as const;
export type ShelfFake = keyof typeof SHELF_FAKES;
export const SHELF_FAKE_IDS = Object.keys(SHELF_FAKES) as ShelfFake[];
