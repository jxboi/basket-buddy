import { useSyncExternalStore } from 'react';
import { isGrocery, RECEIPT_IDS, RECEIPTS, SHOPS, type GroceryId, type Receipt, type ReceiptId, type ShopId } from './data';
import { coinsFor, compare, paidTotal, question, type Found, type Other, type Result } from './savings';

/** A place on the map as a share of the room there is, so it fits any phone. */
export interface Place {
  x: number;
  y: number;
}

/** Where shops stand on the first map, from top to bottom. A new shop takes the first free one. */
export const SLOTS: readonly [Place, Place, Place, Place, Place] = [
  { x: 0.13, y: 0.0332 },
  { x: 0.87, y: 0.2288 },
  { x: 0.13, y: 0.4244 },
  { x: 0.87, y: 0.62 },
  { x: 0.13, y: 0.8155 },
];

/** How far down the same places were in the two versions before the map got taller. */
const OLD_SLOTS = [[0.02, 0.019], [0.185, 0.2], [0.3903, 0.449], [0.5553, 0.635], [0.7606, 0.879]];

export interface Earned {
  id: string;
  shop: ShopId;
  coins: number;
  /** Local date, YYYY-MM-DD. */
  date: string;
  /** Which receipt it was, so that a repeat is noticed. The ones hanging there at the start are other visits. */
  receipt?: ReceiptId;
  /** The shopper's answer about its unclear item, so that the basket never asks twice. */
  sure?: boolean;
  /** What the shopper saw that day. It stays the same, whatever happens to the map later. */
  result: Result;
  /** The shops that were off the map that day, for when the shopper goes back and changes an answer. */
  off: ShopId[];
}

/** How the next photo comes out. Only the test control can make it a bad one. */
export const PHOTOS = ['clear', 'blurred', 'cut off'] as const;
export type Photo = (typeof PHOTOS)[number];

export interface State {
  /** Newest first. The coins in the jar are always the sum of these. */
  receipts: Earned[];
  /** The shops on the map, five at most. The one that came last is at the end. */
  map: ShopId[];
  /** Shops the shopper took off the map. They are never suggested. */
  off: ShopId[];
  /** Where shops stand, or stood before they left the map. A new shop has no place until the map finds it one. */
  places: Partial<Record<ShopId, Place>>;
  /** Shops on the map that the shopper has not seen there yet. */
  arrived: ShopId[];
  /**
   * The receipt being looked at. Its id is what stops coins being added twice.
   * `sure` is the shopper's answer about the unclear item, or null before there is one.
   * `seen` is whether the shopper has had its list on the screen.
   */
  trip: { id: string; date: string; receipt: ReceiptId; sure: boolean | null; seen: boolean } | null;
  /** The sample receipt in front of the camera, chosen in the test control. */
  inView: ReceiptId;
  nextPhoto: Photo;
}

const KEY = 'basket-buddy/v1';

/** Five fit on the smallest phone without covering anything. */
export const MOST = 5;

/** What cost less that day, and then the rest of the receipt. Together they are the bill. */
const sample = (shop: ShopId, coins: number, date: string, cheaper: [GroceryId, ShopId, number, number][], others: [GroceryId, number][]): Earned => {
  const items = cheaper.map(([id, shop, paid, price]) => ({ id, shop, paid, price }));
  const rest = others.map(([id, paid]) => ({ id, paid }));
  return { id: `sample-${date}`, shop, coins, date, off: [], result: { paid: [...items, ...rest].reduce((sum, i) => sum + i.paid, 0), items, rest } };
};

/** The receipts on the line at the start, as in docs/open-a-receipt.md. */
const SAMPLES: readonly Earned[] = [
  sample('fairprice', 28, '2026-12-22',
    [['rice', 'shengsiong', 1490, 1410], ['kopi', 'shengsiong', 780, 750], ['milk', 'shengsiong', 695, 670], ['eggs', 'ustars', 890, 835]],
    [['bread', 295], ['bananas', 230], ['tofu', 125], ['apples', 395], ['rolls', 695], ['yogurt', 480]]),
  sample('giant', 19, '2026-12-17',
    [['rice', 'shengsiong', 1500, 1410], ['milk', 'shengsiong', 705, 670], ['kopi', 'shengsiong', 780, 750]],
    [['eggs', 850], ['towel', 670], ['detergent', 990], ['bananas', 230]]),
  sample('shengsiong', 23, '2026-12-12',
    [['eggs', 'giant', 890, 850], ['towel', 'giant', 690, 670]],
    [['rice', 1410], ['milk', 670], ['oil', 820], ['chicken', 750], ['noodles', 285], ['carrots', 165]]),
  sample('fairprice', 11, '2026-12-06',
    [['milk', 'shengsiong', 695, 670], ['eggs', 'giant', 890, 850]],
    [['bread', 295], ['apples', 395], ['yogurt', 480]]),
  sample('coldstorage', 8, '2026-11-29',
    [['rice', 'shengsiong', 1510, 1410], ['milk', 'shengsiong', 730, 670], ['eggs', 'giant', 930, 850]],
    [['bread', 330], ['tofu', 150]]),
  sample('shengsiong', 14, '2026-11-22',
    [['eggs', 'giant', 890, 850]],
    [['kopi', 750], ['milk', 670], ['cheese', 560], ['bread', 295]]),
  sample('giant', 6, '2026-11-15',
    [['milk', 'shengsiong', 705, 670]],
    [['towel', 670], ['bananas', 230]]),
  sample('fairprice', 11, '2026-11-08',
    [['kopi', 'shengsiong', 780, 750], ['towel', 'giant', 690, 670]],
    [['bananas', 230], ['tofu', 125], ['rolls', 695]]),
];

/** What the shopper's own receipts said before 27 December 2026, where that was different. */
const EARLIER: Partial<Record<ReceiptId, Partial<Record<GroceryId, number>>>> = {
  giant: { oil: 890, chicken: 820, apples: 450, rolls: 790, yogurt: 540, cheese: 620, rice: 1520, eggs: 750, milk: 710, towel: 610 },
  coldstorage: { chicken: 1090, detergent: 1290, oil: 995, cheese: 690, apples: 520, tofu: 165 },
  ustars: { soy: 290, noodles: 380, kopi: 850, bread: 340 },
  donki: { noodles: 350, towel: 790, rolls: 760 },
  shengsiong: { kopi: 660 },
};

export const firstState = (): State => ({
  receipts: [...SAMPLES],
  map: ['fairprice', 'shengsiong', 'giant', 'coldstorage'],
  off: [],
  places: { fairprice: SLOTS[0], shengsiong: SLOTS[1], giant: SLOTS[2], coldstorage: SLOTS[3] },
  arrived: [],
  trip: null,
  inView: 'fairprice',
  nextPhoto: 'clear',
});

/** Before the first receipt. */
export const newShopper = (): State => ({ ...firstState(), receipts: [], map: [], places: {} });

export const totalCoins = (state: State) => state.receipts.reduce((sum, r) => sum + r.coins, 0);

const pad = (n: number) => String(n).padStart(2, '0');
export const localDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "2026-12-06" becomes "6 Dec". */
export const shortDate = (date: string) => {
  const [, month, day] = date.split('-').map(Number);
  return `${day} ${MONTHS[month! - 1]}`;
};

// What can happen, as plain functions from one state to the next

/** There is a receipt from this shop. */
export const visited = (state: State, id: ShopId) => state.receipts.some(r => r.shop === id);

/** Visited shops that are not on the map: taken off, or there was no room. */
export const moreShops = (state: State) => SHOPS.filter(s => visited(state, s.id) && !state.map.includes(s.id));

/** The receipt being looked at. Screens that show it are never open without one. */
export const tripReceipt = (state: State): Receipt => RECEIPTS[state.trip?.receipt ?? state.inView];

export const tripResult = (state: State) => compare(tripReceipt(state), state.off, state.trip?.sure === true);

export const tripQuestion = (state: State) => question(tripReceipt(state), state.off);

/** The list has to wait for an answer. */
export const mustAsk = (state: State) => state.trip?.sure === null && tripQuestion(state) !== undefined;

export function answer(state: State, sure: boolean): State {
  const { trip } = state;
  if (!trip) return state;
  const receipts = state.receipts.map(r => {
    if (r.receipt !== trip.receipt) return r;
    // The result on the line follows the answer only while this is the photo it came from
    return r.id === trip.id ? { ...r, sure, result: compare(RECEIPTS[trip.receipt], r.off, sure) } : { ...r, sure };
  });
  return { ...state, receipts, trip: { ...trip, sure, seen: trip.seen && trip.sure === sure } };
}

const earnedBefore = (state: State, id: ReceiptId) => state.receipts.find(r => r.receipt === id);

/** The first time the receipt being looked at was sent, when this is not that time. */
export const repeated = ({ trip, receipts }: State): Earned | undefined =>
  trip && !receipts.some(r => r.id === trip.id) ? receipts.find(r => r.receipt === trip.receipt) : undefined;

export const setNextPhoto = (state: State, nextPhoto: Photo): State => ({ ...state, nextPhoto });

export const putInView = (state: State, inView: ReceiptId): State => ({ ...state, inView });

/** Taking the photo starts a new trip. An answer given when the same receipt was sent before still holds. */
export const snap = (state: State, now: Date): State => ({
  ...state,
  trip: {
    id: `${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    date: localDate(now),
    receipt: state.inView,
    sure: earnedBefore(state, state.inView)?.sure ?? null,
    seen: false,
  },
});

/** The list of the current trip is on the screen. */
export const seen = (state: State): State => (state.trip && !state.trip.seen ? { ...state, trip: { ...state.trip, seen: true } } : state);

/** Puts a shop on the map. A full map loses the shop with the fewest receipts, and of those the one that was visited longest ago. */
function putOnMap(state: State, id: ShopId): State & { madeRoom?: ShopId } {
  if (state.map.includes(id)) return state;
  const count = (shop: ShopId) => state.receipts.filter(r => r.shop === shop).length;
  // Receipts are kept newest first, so a higher number is longer ago
  const last = (shop: ShopId) => state.receipts.findIndex(r => r.shop === shop);
  const madeRoom = state.map.length < MOST ? undefined : [...state.map].sort((a, b) => count(a) - count(b) || last(b) - last(a))[0];
  const stays = (shop: ShopId) => shop !== madeRoom;
  return { ...state, map: [...state.map.filter(stays), id], arrived: state.arrived.filter(stays), madeRoom };
}

/** The current trip has not earned its coins yet. */
const willEarn = (state: State) => state.trip !== null && !state.receipts.some(r => r.id === state.trip!.id) && !repeated(state);

/** What the photo being looked at earned, or will in a moment. A repeat earned nothing. */
export const earned = (state: State): number | undefined => earn(state).receipts.find(r => r.id === state.trip?.id)?.coins;

/**
 * Adds the coins of the current trip, and a shop never visited before to the map.
 * Doing it again, or with a receipt that was sent before, changes nothing.
 */
export function earn(state: State): State {
  const { trip } = state;
  if (!trip || !willEarn(state)) return state;
  const receipt = RECEIPTS[trip.receipt];
  const { shop } = receipt;
  const receipts: Earned[] = [
    {
      id: trip.id, date: trip.date, shop, coins: coinsFor(receipt), receipt: trip.receipt, off: state.off, result: tripResult(state),
      ...(trip.sure !== null && { sure: trip.sure }),
    },
    ...state.receipts,
  ];
  if (visited(state, shop)) return { ...state, receipts };
  const { madeRoom, ...next } = putOnMap({ ...state, receipts }, shop);
  return {
    ...next,
    arrived: [...next.arrived, shop],
    // The place of the shop that left always fits
    places: madeRoom ? { ...next.places, [shop]: next.places[madeRoom] } : next.places,
  };
}

/** The shopper tapped a shop: it is off the map and never suggested, until they bring it back. */
export const takeOff = (state: State, id: ShopId): State => ({
  ...state,
  map: state.map.filter(s => s !== id),
  arrived: state.arrived.filter(s => s !== id),
  off: state.off.includes(id) ? state.off : [...state.off, id],
});

/** Back on the map, and suggested again. `madeRoom` is the shop that left for it, if the map was full. */
export function bringBack(state: State, id: ShopId): { state: State; madeRoom?: ShopId } {
  const { madeRoom, ...next } = putOnMap({ ...state, off: state.off.filter(s => s !== id) }, id);
  return { state: next, madeRoom };
}

export const setPlaces = (state: State, places: State['places']): State => ({ ...state, places: { ...state.places, ...places } });

export const seenArrivals = (state: State): State => (state.arrived.length ? { ...state, arrived: [] } : state);

const isPlace = (v: any): v is Place => Number.isFinite(v?.x) && Number.isFinite(v?.y);
const isShop = (v: unknown): v is ShopId => SHOPS.some(s => s.id === v);
const isReceipt = (v: unknown): v is ReceiptId => RECEIPT_IDS.some(id => id === v);

const isDate = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isShopList = (v: unknown): v is ShopId[] => Array.isArray(v) && v.every(isShop) && new Set(v).size === v.length;
const isFound = (v: any): v is Found => isGrocery(v?.id) && isShop(v.shop) && Number.isFinite(v.paid) && Number.isFinite(v.price);
const isOther = (v: any): v is Other =>
  isGrocery(v?.id) && Number.isFinite(v.paid) && (v.old === undefined || (isShop(v.old?.shop) && Number.isFinite(v.old.price) && isDate(v.old.seen)));
const isResult = (v: any): v is Result =>
  Number.isFinite(v?.paid) && Array.isArray(v.items) && v.items.every(isFound) && Array.isArray(v.rest) && v.rest.every(isOther);
const isEarned = (r: any): r is Earned =>
  typeof r?.id === 'string' && isShop(r.shop) && Number.isFinite(r.coins) && isDate(r.date) &&
  (r.receipt === undefined || isReceipt(r.receipt)) && [undefined, true, false].includes(r.sure) &&
  isShopList(r.off) && isResult(r.result);

const near = (a: any, b: Place) => isPlace(a) && Math.hypot(a.x - b.x, a.y - b.y) < 0.001;

/** Earlier versions kept only what was cheaper, with old prices at the end. The rest is on the receipt itself. */
function addRest(result: any, id: ReceiptId) {
  if (!Array.isArray(result?.items) || result.rest) return;
  const receipt = RECEIPTS[id];
  const then = result.paid === paidTotal(receipt) ? undefined : EARLIER[id];
  const listed = (item: GroceryId) => result.items.find((i: any) => i?.id === item);
  result.rest = receipt.items.filter(i => !listed(i.id) || listed(i.id).seen).map(({ id, paid }): Other => {
    const old = listed(id);
    return { id, paid: then?.[id] ?? paid, ...(old && { old: { shop: old.shop, price: old.price, seen: old.seen } }) };
  });
  result.items = result.items.filter((i: any) => !i?.seen);
}

/** Brings what earlier versions kept up to date, in place. */
function upgrade(s: any) {
  // Earlier ones had a name to greet
  delete s.name;
  // The first ones had only the FairPrice receipt, no questions and no bad photos
  s.inView ??= 'fairprice';
  s.nextPhoto ??= 'clear';
  if (s.trip) {
    s.trip.receipt ??= 'fairprice';
    s.trip.sure ??= null;
    s.trip.seen ??= true;
  }
  // A map that nobody rearranged follows the first map. Shops that were moved all stay where they are.
  if (s.places) {
    const ids = Object.keys(s.places);
    const slots = ids.map(id => OLD_SLOTS.findIndex((ys, i) => ys.some(y => near(s.places[id], { x: SLOTS[i]!.x, y }))));
    if (!slots.includes(-1)) ids.forEach((id, i) => (s.places[id] = SLOTS[slots[i]!]));
  }
  if (!Array.isArray(s.receipts)) return;
  // They did not keep which receipt it was either, but each shop has only one sample receipt
  for (const r of s.receipts) if (!r.receipt && !String(r.id).startsWith('sample-') && isReceipt(r.shop)) r.receipt = r.shop;
  // Later ones had shops that were awake or asleep, and a dog on the map
  if (s.awake) {
    const been = SHOPS.map(shop => shop.id).filter(id => s.receipts.some((r: any) => r.shop === id));
    s.map = been.filter(id => s.awake[id]);
    s.off = been.filter(id => !s.awake[id]);
    s.arrived = [];
    delete s.awake;
    delete s.dog;
  }
  // And they kept no results. Each is worked out once, with the shops that are compared now.
  // The samples from the start are not the shopper's own, so they always have the prices of this version.
  for (const r of s.receipts) {
    const sample = SAMPLES.find(sample => sample.id === r.id);
    r.off ??= s.off;
    r.result = sample?.result ?? r.result ?? (isReceipt(r.receipt) && isShopList(s.off) ? compare(RECEIPTS[r.receipt as ReceiptId], s.off, r.sure === true) : undefined);
    if (isReceipt(r.receipt)) addRest(r.result, r.receipt);
  }
}

/** Reads what was kept on the device. Anything damaged means a fresh start. */
export function parse(text: string | null): State {
  try {
    const s = JSON.parse(text ?? 'null');
    if (s) upgrade(s);
    const ok =
      s &&
      Array.isArray(s.receipts) && s.receipts.every(isEarned) &&
      isShopList(s.map) && s.map.length <= MOST && isShopList(s.off) && !s.off.some((id: ShopId) => s.map.includes(id)) && isShopList(s.arrived) &&
      s.places && Object.entries(s.places).every(([id, place]) => isShop(id) && isPlace(place)) &&
      (s.trip === null || (typeof s.trip?.id === 'string' && typeof s.trip.date === 'string' && isReceipt(s.trip.receipt) && [null, true, false].includes(s.trip.sure) && typeof s.trip.seen === 'boolean')) &&
      isReceipt(s.inView) &&
      PHOTOS.includes(s.nextPhoto);
    return ok ? s : firstState();
  } catch {
    return firstState();
  }
}

// The one copy the app reads, kept on the device

const read = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

let state = parse(read());
const listeners = new Set<() => void>();

export const getState = () => state;

export function update(change: (state: State) => State) {
  const next = change(state);
  if (next === state) return;
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Private browsing or a full device: the app still works until it is closed
  }
  listeners.forEach(tell => tell());
}

const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => void listeners.delete(tell);
};

export const useApp = () => useSyncExternalStore(subscribe, getState);
