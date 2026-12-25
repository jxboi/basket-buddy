import { useSyncExternalStore } from 'react';
import { SAMPLE_RECEIPT, SHOPS, type ShopId } from './data';
import { coinsFor, type Awake } from './savings';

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
}

export interface State {
  /** Newest first. The coins in the jar are always the sum of these. */
  receipts: Earned[];
  awake: Awake;
  places: Record<ShopId, Place>;
  /** Beside a shop, or standing somewhere on the grass. */
  dog: ShopId | Place;
  /** The receipt being looked at. Its id is what stops coins being added twice. */
  trip: { id: string; date: string } | null;
}

const KEY = 'basket-buddy/v1';

const earned = (shop: ShopId, coins: number, date: string): Earned => ({ id: `sample-${date}`, shop, coins, date });

export const firstState = (): State => ({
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
    shengsiong: { x: 0.87, y: 0.197 },
    giant: { x: 0.13, y: 0.447 },
    coldstorage: { x: 0.87, y: 0.625 },
    donki: { x: 0.13, y: 0.875 },
  },
  dog: 'fairprice',
  trip: null,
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

/** Taking the photo starts a new trip, even though the sample receipt is the same. */
export const snap = (state: State, now: Date): State => ({
  ...state,
  trip: { id: `${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`, date: localDate(now) },
});

/** Adds the coins of the current trip. Doing it again changes nothing. */
export function earn(state: State): State {
  const { trip, receipts } = state;
  if (!trip || receipts.some(r => r.id === trip.id)) return state;
  return { ...state, receipts: [{ ...trip, shop: SAMPLE_RECEIPT.shop, coins: coinsFor(SAMPLE_RECEIPT) }, ...receipts] };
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

/** Reads what was kept on the device. Anything damaged means a fresh start. */
export function parse(text: string | null): State {
  try {
    const s = JSON.parse(text ?? 'null');
    const ok =
      s &&
      Array.isArray(s.receipts) &&
      s.receipts.every(
        (r: any) =>
          typeof r.id === 'string' && isShop(r.shop) && Number.isFinite(r.coins) && /^\d{4}-\d{2}-\d{2}$/.test(r.date),
      ) &&
      SHOPS.every(({ id }) => typeof s.awake?.[id] === 'boolean' && isPlace(s.places?.[id])) &&
      (isShop(s.dog) || isPlace(s.dog)) &&
      (s.trip === null || (typeof s.trip?.id === 'string' && typeof s.trip.date === 'string'));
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
