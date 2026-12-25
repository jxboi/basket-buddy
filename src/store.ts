import { useSyncExternalStore } from 'react';
import { RECEIPT_IDS, RECEIPTS, SHOPS, type Receipt, type ReceiptId, type ShopId } from './data';
import { coinsFor, compare, question, type Awake } from './savings';

/** A place on the map as a share of the room there is, so it fits any phone. */
export interface Place {
  x: number;
  y: number;
}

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
}

/** How the next photo comes out. Only the test control can make it a bad one. */
export const PHOTOS = ['clear', 'blurred', 'cut off'] as const;
export type Photo = (typeof PHOTOS)[number];

export interface State {
  /** Who to greet, or null for a new shopper. */
  name: string | null;
  /** Newest first. The coins in the jar are always the sum of these. */
  receipts: Earned[];
  awake: Awake;
  places: Record<ShopId, Place>;
  /** Beside a shop, or standing somewhere on the grass. */
  dog: ShopId | Place;
  /**
   * The receipt being looked at. Its id is what stops coins being added twice.
   * `sure` is the shopper's answer about the unclear item, or null before there is one.
   */
  trip: { id: string; date: string; receipt: ReceiptId; sure: boolean | null } | null;
  /** The sample receipt in front of the camera, chosen in the test control. */
  inView: ReceiptId;
  nextPhoto: Photo;
}

const KEY = 'basket-buddy/v1';

const earned = (shop: ShopId, coins: number, date: string): Earned => ({ id: `sample-${date}`, shop, coins, date });

export const firstState = (): State => ({
  name: 'Mei',
  receipts: [
    earned('fairprice', 28, '2026-12-22'),
    earned('giant', 19, '2026-12-17'),
    earned('shengsiong', 23, '2026-12-12'),
    earned('fairprice', 11, '2026-12-06'),
    earned('coldstorage', 8, '2026-11-29'),
    earned('shengsiong', 14, '2026-11-22'),
    earned('giant', 6, '2026-11-15'),
    earned('fairprice', 11, '2026-11-08'),
  ],
  awake: { fairprice: true, shengsiong: true, giant: true, coldstorage: false, donki: false },
  places: {
    fairprice: { x: 0.13, y: 0.019 },
    shengsiong: { x: 0.87, y: 0.2 },
    giant: { x: 0.13, y: 0.449 },
    coldstorage: { x: 0.87, y: 0.635 },
    donki: { x: 0.13, y: 0.879 },
  },
  dog: 'fairprice',
  trip: null,
  inView: 'fairprice',
  nextPhoto: 'clear',
});

/** Before the first receipt. Every shop is awake, because the app cannot know yet where this shopper goes. */
export const newShopper = (): State => ({
  ...firstState(),
  name: null,
  receipts: [],
  awake: { fairprice: true, shengsiong: true, giant: true, coldstorage: true, donki: true },
  dog: { x: 0.67, y: 0.03 }, // At the start of the path
});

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

/** The receipt being looked at. Screens that show it are never open without one. */
export const tripReceipt = (state: State): Receipt => RECEIPTS[state.trip?.receipt ?? state.inView];

export const tripResult = (state: State) => compare(tripReceipt(state), state.awake, state.trip?.sure === true);

export const tripQuestion = (state: State) => question(tripReceipt(state), state.awake);

/** The savings have to wait for an answer. */
export const mustAsk = (state: State) => state.trip?.sure === null && tripQuestion(state) !== undefined;

export function answer(state: State, sure: boolean): State {
  const { trip } = state;
  if (!trip) return state;
  const receipts = state.receipts.map(r => (r.receipt === trip.receipt ? { ...r, sure } : r));
  return { ...state, receipts, trip: { ...trip, sure } };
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
  },
});

/** Adds the coins of the current trip. Doing it again, or with a receipt that was sent before, changes nothing. */
export function earn(state: State): State {
  const { trip, receipts } = state;
  if (!trip || receipts.some(r => r.id === trip.id) || repeated(state)) return state;
  const receipt = RECEIPTS[trip.receipt];
  return { ...state, receipts: [{ id: trip.id, date: trip.date, shop: receipt.shop, coins: coinsFor(receipt), receipt: trip.receipt }, ...receipts] };
}

/** The dog arrives at a shop and it wakes up. */
export const visit = (state: State, id: ShopId): State => ({ ...state, dog: id, awake: { ...state.awake, [id]: true } });

export const toggle = (state: State, id: ShopId): State => ({
  ...state,
  awake: { ...state.awake, [id]: !state.awake[id] },
});

export const moveShop = (state: State, id: ShopId, place: Place): State => ({
  ...state,
  places: { ...state.places, [id]: place },
});

export const moveDog = (state: State, place: Place): State => ({ ...state, dog: place });

const isPlace = (v: any): v is Place => Number.isFinite(v?.x) && Number.isFinite(v?.y);
const isShop = (v: unknown): v is ShopId => SHOPS.some(s => s.id === v);
const isReceipt = (v: unknown): v is ReceiptId => RECEIPT_IDS.some(id => id === v);

/** Reads what was kept on the device. Anything damaged means a fresh start. */
export function parse(text: string | null): State {
  try {
    const s = JSON.parse(text ?? 'null');
    // Kept by earlier versions, which had only Mei, the FairPrice receipt, no questions and no bad photos
    if (s) {
      if (s.name === undefined) s.name = 'Mei';
      s.inView ??= 'fairprice';
      s.nextPhoto ??= 'clear';
    }
    if (s?.trip) {
      s.trip.receipt ??= 'fairprice';
      s.trip.sure ??= null;
    }
    // They did not keep which receipt it was either, but each shop has only one sample receipt
    if (Array.isArray(s?.receipts)) {
      for (const r of s.receipts) if (!r.receipt && !String(r.id).startsWith('sample-') && isReceipt(r.shop)) r.receipt = r.shop;
    }
    const ok =
      s &&
      (s.name === null || typeof s.name === 'string') &&
      Array.isArray(s.receipts) &&
      s.receipts.every(
        (r: any) =>
          typeof r.id === 'string' && isShop(r.shop) && Number.isFinite(r.coins) && /^\d{4}-\d{2}-\d{2}$/.test(r.date) &&
          (r.receipt === undefined || isReceipt(r.receipt)) && [undefined, true, false].includes(r.sure),
      ) &&
      SHOPS.every(({ id }) => typeof s.awake?.[id] === 'boolean' && isPlace(s.places?.[id])) &&
      (isShop(s.dog) || isPlace(s.dog)) &&
      (s.trip === null || (typeof s.trip?.id === 'string' && typeof s.trip.date === 'string' && isReceipt(s.trip.receipt) && [null, true, false].includes(s.trip.sure))) &&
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
