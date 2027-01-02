import { useSyncExternalStore } from 'react';
import { keyOf, partOf, printedDay, receiptFrom, type Answer } from './answer';
import { ANIMAL_IDS, ANIMALS, GAMES, isGame, isGrocery, NO_SHOP, RECEIPT_IDS, RECEIPTS, shop, SHOPS, type About, type AnimalId, type GameId, type GroceryId, type Receipt, type ReceiptId, type Shop, type ShopId } from './data';
import type { Route } from './router';
import { coinsFor, compare, paidTotal, priceOf, question, type Found, type Other, type Price, type Result } from './savings';
import { TESTER } from './tester';

/** A place on the map as a share of the room there is, so it fits any phone. */
export interface Place {
  x: number;
  y: number;
}

/** Where shops stand on the first map, from top to bottom. A new shop takes the first free one. */
export const SLOTS: readonly [Place, Place, Place, Place, Place] = [
  { x: 0.13, y: 0.0377 },
  { x: 0.87, y: 0.2594 },
  { x: 0.13, y: 0.4812 },
  { x: 0.87, y: 0.7029 },
  { x: 0.13, y: 0.9247 },
];

/** How far down the same places were in earlier versions, when the map had another height. */
const OLD_SLOTS = [[0.02, 0.019, 0.0332], [0.185, 0.2, 0.2288], [0.3903, 0.449, 0.4244], [0.5553, 0.635, 0.62], [0.7606, 0.879, 0.8155]];

export interface Earned {
  id: string;
  shop: ShopId;
  coins: number;
  /** Printed purchase day, or the first local scan day when missing, YYYY-MM-DD. */
  date: string;
  /** Where the displayed day came from for a photo read by the server. */
  dateSource?: 'purchase' | 'upload';
  /** Which receipt it was, so that a repeat is noticed. The ones hanging there at the start are other visits. */
  receipt?: string;
  /** The shopper's answer about its unclear item, so that the basket never asks twice. */
  sure?: boolean;
  /** On a real one, the item that answer was about. */
  asked?: string;
  /** How many of the coins it earned earlier, when less of the receipt was on the photo. */
  before?: number;
  /** What the shopper saw that day. It stays the same, whatever happens to the map later. */
  result: Result;
  /** The shops that were off the map that day, for when the shopper goes back and changes an answer. */
  off: ShopId[];
}

/** What stays of receipts the shopper deleted: the coins they earned, so that none earns them twice. Nothing of what was bought is shown. */
export interface Deleted {
  /** Which receipt it was. The ones from the start have none, because they can never be snapped. */
  receipt?: string;
  shop: ShopId;
  coins: number;
}

/** How the next photo comes out. Only the test control can make it a bad one. */
export const PHOTOS = ['clear', 'blurred', 'cut off'] as const;
export type Photo = (typeof PHOTOS)[number];

/** A product, with the last price that is known without its receipts. While one of them is there, `newest` has its price. */
export interface Like extends About, Price {}

/** What belongs to the shopper, and stays with the account after signing out. */
export interface Belongings {
  /** The names the shopper gave to shops. Only for the screen: a shop is always recognised by its printed name. */
  names: Partial<Record<ShopId, string>>;
  /** Newest first. */
  receipts: Earned[];
  deleted: Deleted[];
  /** The shops on the map, five at most. The one that came last is at the end. */
  map: ShopId[];
  /** Shops the shopper took off the map. They are never suggested. */
  off: ShopId[];
  /** Where shops stand, or stood before they left the map. A new shop has no place until the map finds it one. */
  places: Partial<Record<ShopId, Place>>;
  /** Shops on the map that the shopper has not seen there yet. */
  arrived: ShopId[];
  /** Newest first. */
  likes: Like[];
  /** The ones that were unlocked. The dog is everybody's, so it is not in here. */
  animals: AnimalId[];
  /** The one in use. */
  animal: AnimalId;
  /** The games that were unlocked, each with its best score. */
  games: Partial<Record<GameId, number>>;
  /** Coins that went into animals and games. The jar has what the receipts earned, less these. */
  spent: number;
  /** The coins that shelves earned, by the phone that earned them, or by the sample shelf. Each only grows, so two phones can be joined by the higher number. */
  shelves: Record<string, number>;
}

/** The shop in which somebody snaps shelves, in the words they typed. */
export interface Visit {
  line: string;
  /** When it was last used, in milliseconds. */
  at: number;
  /** The lines from before, the last one first. This one is among them. */
  lines: string[];
}

interface Draft {
  /**
   * The receipt being looked at. Its id is what stops coins being added twice.
   * `sure` is the shopper's answer about the unclear item, or null before there is one.
   * `seen` is whether the shopper has had its list on the screen.
   * `real` is what the server read. Without it `receipt` is one of the samples.
   * `sampleCut` means the sample photo shows all its lines and misses the printed total.
   */
  trip: { id: string; date: string; receipt: string; sure: boolean | null; seen: boolean; real?: Receipt; sampleCut?: true } | null;
  /** The sample receipt in front of the camera, chosen in the test control. */
  inView: ReceiptId;
  nextPhoto: Photo;
}

export interface State extends Belongings, Draft {
  /** A tester has a real account, see account.ts. With the samples it is a try-out, and all of it stays on this device. */
  signedIn: boolean;
  /** The sign-in page has come by itself, which it does only once. */
  asked: boolean;
  /** What the account kept when the shopper signed out, until they sign in again. */
  account: Belongings | null;
  visit?: Visit;
  /** What this phone is called in `shelves`. */
  phone?: string;
  /** A tester has read what happens to a photo. */
  told?: true;
  /** Tabs drop their current receipt when the shopper starts again. */
  resetId?: string;
}

/** Real receipts and the samples are kept apart, so that they never mix. */
const KEY = TESTER ? 'basket-buddy/tester/v1' : 'basket-buddy/v1';
const firstDraft: Draft = { trip: null, inView: 'fairprice', nextPhoto: 'clear' };
const draftOf = ({ trip, inView, nextPhoto }: Draft): Draft => ({ trip, inView, nextPhoto });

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
  names: {},
  receipts: [...SAMPLES],
  deleted: [],
  map: ['fairprice', 'shengsiong', 'giant', 'coldstorage'],
  off: [],
  places: { fairprice: SLOTS[0], shengsiong: SLOTS[1], giant: SLOTS[2], coldstorage: SLOTS[3] },
  arrived: [],
  likes: [],
  animals: [],
  animal: 'dog',
  games: {},
  spent: 0,
  shelves: {},
  signedIn: true,
  asked: true,
  account: null,
  ...firstDraft,
});

/** Before the first receipt. */
export const newShopper = (): State => ({ ...firstState(), receipts: [], map: [], places: {}, signedIn: false, asked: false });

/** A tester at the start. */
export const newTester = (): State => newShopper();

const sumOf = (list: { coins: number }[]) => list.reduce((sum, { coins }) => sum + coins, 0);
/** Deleting a receipt never takes its coins away. */
export const earnedCoins = ({ receipts, deleted, shelves }: Pick<Belongings, 'receipts' | 'deleted' | 'shelves'>) =>
  sumOf(receipts) + sumOf(deleted) + Object.values(shelves).reduce((sum, coins) => sum + coins, 0);

/** The coins that are left. */
export const totalCoins = (state: Belongings) => earnedCoins(state) - state.spent;

const pad = (n: number) => String(n).padStart(2, '0');
export const localDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "2026-12-06" becomes "6 Dec". */
export const shortDate = (date: string) => {
  const [, month, day] = date.split('-').map(Number);
  return `${day} ${MONTHS[month! - 1]}`;
};

// What can happen, as plain functions from one state to the next

/** The name the shopper gave to a shop, if any. */
export const yourName = (id: ShopId, { names }: Belongings = getState()): string | undefined => (Object.hasOwn(names, id) ? names[id] : undefined);

/** The shop as the shopper sees it. `shop` has its printed name, which is the one to recognise it by. */
export const seenShop = (id: ShopId, state: Belongings = getState()): Shop => ({ ...shop(id), name: yourName(id, state) ?? shop(id).name });

/** There is a receipt from this shop. */
export const visited = (state: State, id: ShopId) => state.receipts.some(r => r.shop === id);

/** The receipts from one shop, newest first. */
export const receiptsFrom = (state: Belongings, id: ShopId) => state.receipts.filter(r => r.shop === id).sort((a, b) => b.date.localeCompare(a.date));

const SHOP_ROUTE = 'profile/shop/';
/** The address of the receipts of a shop, or of one of them that is open. The name of a shop can have any sign in it. */
export const shopRoute = (id: ShopId, receipt?: string): Route => `${SHOP_ROUTE}${encodeURIComponent(id)}${receipt === undefined ? '' : `/${receipt}`}`;

/** What such an address is about, or null when there is nothing to show. */
export function readShopRoute(path: string, state: Belongings): { at: ShopId; receipt?: string } | null {
  if (!path.startsWith(SHOP_ROUTE)) return null;
  const from = path.slice(SHOP_ROUTE.length);
  const r = state.receipts.find(r => r.shop !== NO_SHOP && [shopRoute(r.shop), shopRoute(r.shop, r.id)].includes(path as Route));
  if (!r) return null;
  return from.includes('/') ? { at: r.shop, receipt: r.id } : { at: r.shop };
}

/** Every shop that can be on the map: the ones with a drawing, and then others from real receipts. */
export const allShops = (state: Belongings): Shop[] => [...new Set<ShopId>([...SHOPS.map(s => s.id), ...state.receipts.map(r => r.shop)])].filter(id => id !== NO_SHOP).map(id => seenShop(id, state));

/** Visited shops that are not on the map: taken off, or there was no room. */
export const moreShops = (state: State) => allShops(state).filter(s => visited(state, s.id) && !state.map.includes(s.id));

/** The receipt being looked at. Screens that show it are never open without one. */
export const tripReceipt = ({ trip, inView }: State): Receipt => trip?.real ?? RECEIPTS[(trip?.receipt as ReceiptId | undefined) ?? inView];

export const tripResult = (state: State) => compare(tripReceipt(state), state.off, state.trip?.sure === true, state.trip?.sampleCut);

export const tripQuestion = (state: State) => state.trip?.sampleCut ? undefined : question(tripReceipt(state), state.off);

/** The list has to wait for an answer. */
export const mustAsk = (state: State) => state.trip?.sure === null && tripQuestion(state) !== undefined;

export function answer(state: State, sure: boolean): State {
  const { trip } = state;
  if (!trip) return state;
  const receipts = state.receipts.map(r => {
    if (r.receipt !== trip.receipt) return r;
    // The result on the line follows the answer only while this is the photo it came from
    return r.id === trip.id ? { ...r, sure, result: compare(tripReceipt(state), r.off, sure) } : { ...r, sure };
  });
  return { ...state, receipts, trip: { ...trip, sure, seen: trip.seen && trip.sure === sure } };
}

/** The receipt that hangs there already, and whether this photo shows `more` of it. */
function earnedBefore({ receipts }: State, id: string, shopId?: ShopId, sampleCut?: true): { was: Earned; more: boolean } | undefined {
  const was = receipts.find(r => r.receipt === id);
  if (was || !shopId) return was && { was, more: !shopId && !!was.result.cut && !sampleCut };
  for (const r of receipts) {
    const part = r.shop === shopId && r.receipt ? partOf(id, r.receipt, shop(shopId).name) : undefined;
    if (part) return { was: r, more: part === 'more' };
  }
  return undefined;
}

/** The notes with one more in them. Notes about the same receipt become one, about the part of it that shows most. */
function remember(deleted: Deleted[], { receipt, shop: at, coins }: Deleted): Deleted[] {
  const others: Deleted[] = [];
  const note = { shop: at, coins, ...(receipt !== undefined && { receipt }) };
  for (const old of deleted) {
    const same = !note.receipt || !old.receipt || old.shop !== at ? undefined
      : old.receipt === note.receipt ? 'same' : partOf(note.receipt, old.receipt, shop(at).name);
    if (!same) others.push(old);
    else {
      note.coins += old.coins;
      if (same === 'same') note.receipt = old.receipt;
    }
  }
  return [note, ...others];
}

/** What is known from before about the receipt being looked at, until this photo has earned its coins itself. */
const beforeTrip = (state: State) =>
  state.trip && !state.receipts.some(r => r.id === state.trip!.id) ? earnedBefore(state, state.trip.receipt, state.trip.real?.shop, state.trip.sampleCut) : undefined;

/** The first time the receipt being looked at was sent, when this photo shows nothing new. */
export function repeated(state: State): Earned | undefined {
  const before = beforeTrip(state);
  return before && !before.more ? before.was : undefined;
}

export const setNextPhoto = (state: State, nextPhoto: Photo): State => ({ ...state, nextPhoto });

export const putInView = (state: State, inView: ReceiptId): State => ({ ...state, inView });

/** Taking the photo starts a new trip. An answer given when the same receipt was sent before still holds. */
export const snap = (state: State, now: Date, cut = false): State => startTrip(state, now, state.inView, undefined, cut ? true : undefined);

/** The same with what the server read on a tester's photo. */
export const snapReal = (state: State, now: Date, answer: Answer): State => startTrip(state, now, keyOf(answer), receiptFrom(answer));

function startTrip(state: State, now: Date, receipt: string, real?: Receipt, sampleCut?: true): State {
  const was = earnedBefore(state, receipt, real?.shop)?.was;
  // Another part of the receipt can have another unclear item, and an answer is only about its own
  const answered = was && (was.receipt === receipt || was.asked === real?.unclear?.id);
  return {
    ...state,
    trip: {
      id: `${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
      date: localDate(now),
      receipt,
      sure: (answered ? was.sure : undefined) ?? null,
      seen: false,
      ...(real && { real }),
      ...(sampleCut && { sampleCut }),
    },
  };
}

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

/** The current trip has not earned its coins yet. One from abroad never does, and is not kept. */
const willEarn = (state: State) => state.trip !== null && state.trip.real?.real?.foreign === undefined && !state.receipts.some(r => r.id === state.trip!.id) && !repeated(state);

/** What the photo being looked at earned, or will in a moment. A repeat earned nothing. */
export function earned(state: State): number | undefined {
  const mine = earn(state).receipts.find(r => r.id === state.trip?.id);
  return mine && mine.coins - (mine.before ?? 0) || undefined;
}

/**
 * Adds the coins of the current trip, and a shop never visited before to the map.
 * Doing it again, or with a receipt that was sent before, changes nothing. When less of it was on the photo before,
 * it takes the place of that one and earns only the coins that were missing. One that was deleted is saved again,
 * and also earns only what it had not earned before.
 */
export function earn(state: State): State {
  const { trip } = state;
  if (!trip || !willEarn(state)) return state;
  const receipt = tripReceipt(state);
  const was = beforeTrip(state)?.was;
  const day = trip.real && printedDay(trip.receipt, shop(receipt.shop).name);
  const dateSource = day ? 'purchase' : was ? was.dateSource : 'upload';
  const { shop: at } = receipt;
  const [note, ...others] = remember(state.deleted, { receipt: trip.receipt, shop: at, coins: 0 });
  const already = note!.coins;
  // Without coins there was no note about it, so none is made
  const deleted = already ? [note!, ...others] : state.deleted;
  const mine: Earned = {
    id: trip.id, date: day ?? was?.date ?? trip.date, shop: at, coins: Math.max(coinsFor(receipt) - already, 0), receipt: trip.receipt, off: state.off, result: tripResult(state),
    ...(trip.real && dateSource && { dateSource }),
    ...(trip.sure !== null && { sure: trip.sure, ...(receipt.real && receipt.unclear && { asked: receipt.unclear.id }) }),
  };
  if (was) {
    // A clearer photo can supply a missing day while keeping the same position in the saved scans.
    const whole = { ...mine, coins: Math.max(mine.coins, was.coins), before: was.coins };
    return { ...state, deleted, receipts: state.receipts.map(r => (r === was ? whole : r)) };
  }
  const receipts = [mine, ...state.receipts];
  return at === NO_SHOP || visited(state, at) ? { ...state, deleted, receipts } : arrive({ ...state, deleted, receipts }, at);
}

/** A shop comes to the map by itself. */
function arrive(state: State, shop: ShopId): State {
  const { madeRoom, ...next } = putOnMap(state, shop);
  return {
    ...next,
    arrived: [...next.arrived, shop],
    // The place of the shop that left always fits
    places: madeRoom ? { ...next.places, [shop]: next.places[madeRoom] } : next.places,
  };
}

/** The longest name a shopper can give. */
export const LONGEST_NAME = 40;

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Another shop has this name: one that was visited, or one with a drawing, because those appear beside prices. */
export const nameTaken = (state: Belongings, id: ShopId, name: string) => allShops(state).some(s => s.id !== id && sameName(s.name, name));

/** Gives a shop another name, or its printed one back. An empty, long or taken name changes nothing. */
export function renameShop(state: State, id: ShopId, text: string): State {
  const name = text.trim();
  const printed = name === shop(id).name;
  if (!name || (!printed && name.length > LONGEST_NAME) || name === seenShop(id, state).name || nameTaken(state, id, name)) return state;
  const { [id]: _, ...names } = state.names;
  return { ...state, names: printed ? names : { ...names, [id]: name } };
}

/** A shop without receipts was never visited: it is not on the map, it can be suggested, and it has its printed name again. Its place waits for the next receipt. */
function forgetEmpty(state: State, id: ShopId): State {
  if (visited(state, id)) return state;
  const stays = (shop: ShopId) => shop !== id;
  const { [id]: _, ...names } = state.names;
  return { ...state, names, map: state.map.filter(stays), off: state.off.filter(stays), arrived: state.arrived.filter(stays) };
}

/** Its list was on the screen, so it was saved. When it is no longer there, going back to that list must not save it again. */
function dropDeleted(state: State): State {
  const { trip } = state;
  const gone = trip?.seen && trip.real?.real?.foreign === undefined &&
    !state.receipts.some(r => r.id === trip.id) && !earnedBefore(state, trip.receipt, trip.real?.shop, trip.sampleCut);
  return gone ? { ...state, trip: null } : state;
}

/** The most coins for one photo of a shelf. */
const MOST_FOR_SHELF = 20;
export const coinsForShelf = (added: number) => Math.min(added, MOST_FOR_SHELF);

/** Adds the coins of a shelf. A sample one has its own `name` and earns them only once. */
export function earnShelf(state: State, coins: number, name?: string): State {
  if (!coins || (name && state.shelves[name] !== undefined)) return state;
  const phone = state.phone ?? crypto.randomUUID();
  const by = name ?? phone;
  return { ...state, ...(!name && { phone }), shelves: { ...state.shelves, [by]: (state.shelves[by] ?? 0) + coins } };
}

/** For the test control: coins to try the games and animals with. They are kept beside those of shelves, so that an account keeps them too. */
export const TEST_COINS = 1000;
export const addTestCoins = (state: State): State => ({ ...state, shelves: { ...state.shelves, test: (state.shelves.test ?? 0) + TEST_COINS } });

/** How long the app remembers in which shop somebody is, in milliseconds. */
const VISIT = 3_600_000;
const LINES = 12;
/** The shop somebody is in, or nothing when that was too long ago. */
export const visitNow = ({ visit }: State, now = Date.now()) => (visit && now - visit.at < VISIT && visit.at <= now ? visit : undefined);

/** Somebody typed or picked the shop, or used it again. */
export function visitShop(state: State, line: string, now = Date.now()): State {
  const others = (state.visit?.lines ?? []).filter(other => !sameName(other, line));
  return { ...state, visit: { line, at: now, lines: [line, ...others].slice(0, LINES) } };
}

/** Takes one saved receipt away for good. Its coins stay, and the likes, with the price they had. */
export function deleteReceipt(state: State, id: string): State {
  const gone = state.receipts.find(r => r.id === id);
  if (!gone) return state;
  const receipts = state.receipts.filter(r => r !== gone);
  const trip = state.trip?.id === id ? null : state.trip;
  const likes = state.likes.map(like => newest(state, like));
  return dropDeleted(forgetEmpty({ ...state, trip, receipts, likes, deleted: remember(state.deleted, gone) }, gone.shop));
}

/** The shopper removed a shop: it is off the map and never suggested, until they bring it back. */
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

const same = (a: About) => (b: About) => (a.name ?? a.id) === (b.name ?? b.id);
export const isLiked = (state: Belongings, item: About) => state.likes.some(same(item));
/** Of two likes for one product the first one stays. */
const once = (likes: Like[]) => likes.filter((like, i) => likes.findIndex(same(like)) === i);

/** A like with the price on the receipt with the latest day that has it. On the same day, the one that was snapped last counts. */
export function newest({ receipts }: Pick<Belongings, 'receipts'>, like: Like): Like {
  let latest: { day: string; now: Price } | undefined;
  for (const { date, shop, result } of receipts) {
    if (latest && date <= latest.day) continue;
    const item = result.items.find(same(like)) ?? result.rest.find(same(like));
    if (item) latest = { day: date, now: priceOf(item, shop, result.foreign) };
  }
  if (!latest) return like;
  const { foreign: _, place: __, ...about } = like;
  return { ...about, ...latest.now };
}

/** Likes an item, or takes the like back. */
export const toggleLike = (state: State, item: Like): State => {
  const { id, name, picture, shop, price, place, foreign } = item;
  const like: Like = { id, ...(name !== undefined && { name }), ...(picture && { picture }), shop, price, ...(place && { place }), ...(foreign !== undefined && { foreign }) };
  return { ...state, likes: isLiked(state, item) ? state.likes.filter(like => !same(item)(like)) : [like, ...state.likes] };
};

/** The same on a list of likes, where an item that comes back takes its old place again. */
export const toggleListed = (state: State, list: Like[], item: Like): State =>
  isLiked(state, item) ? toggleLike(state, item) : { ...state, likes: list.filter(like => same(item)(like) || isLiked(state, like)) };

export const hasAnimal = (state: Belongings, id: AnimalId) => id === 'dog' || state.animals.includes(id);

export const chooseAnimal = (state: State, animal: AnimalId): State => (hasAnimal(state, animal) ? { ...state, animal } : state);

/** Pays for an animal and uses it. Without enough coins, or a second time, nothing happens. */
export function unlock(state: State, animal: AnimalId): State {
  if (hasAnimal(state, animal) || totalCoins(state) < ANIMALS[animal]) return state;
  return { ...state, animal, animals: [...state.animals, animal], spent: state.spent + ANIMALS[animal] };
}

export const hasGame = (state: Belongings, id: GameId) => state.games[id] !== undefined;

/** Pays for a game once. Without enough coins, or a second time, nothing happens. */
export function unlockGame(state: State, id: GameId): State {
  if (hasGame(state, id) || totalCoins(state) < GAMES[id].price) return state;
  return { ...state, games: { ...state.games, [id]: 0 }, spent: state.spent + GAMES[id].price };
}

/** Keeps a score when it is the best one. A score never earns coins. */
export const keepScore = (state: State, id: GameId, score: number): State =>
  hasGame(state, id) && score > state.games[id]! ? { ...state, games: { ...state.games, [id]: score } } : state;

const gamesOf = (games: Belongings['games']) => Object.keys(games) as GameId[];
const costOf = (animals: AnimalId[], games: GameId[]) => animals.reduce((sum, id) => sum + ANIMALS[id], 0) + games.reduce((sum, id) => sum + GAMES[id].price, 0);

export const belongings = ({ names, receipts, deleted, map, off, places, arrived, likes, animals, animal, games, spent, shelves }: Belongings): Belongings =>
  ({ names, receipts, deleted, map, off, places, arrived, likes, animals, animal, games, spent, shelves });

/** The games of the first version with games. */
const FIRST_GAMES: GameId[] = ['catch', 'tower'];
/**
 * What is saved. That version, still open in another tab or on another phone, takes everything for damaged when it
 * meets a game it does not know, and starts afresh. So later games stand apart, and what was spent is without them:
 * when it drops them, their coins come back.
 */
export function pack<T extends Belongings>(v: T): T {
  const later = gamesOf(v.games).filter(id => !FIRST_GAMES.includes(id));
  if (!later.length) return v;
  const pick = (ids: GameId[]) => Object.fromEntries(ids.map(id => [id, v.games[id]]));
  return { ...v, games: pick(gamesOf(v.games).filter(id => !later.includes(id))), spent: v.spent - costOf([], later), laterGames: pick(later) };
}
/** The other way round. A game that even this version does not know is left out. */
function unpack(v: any) {
  const later = v.laterGames;
  delete v.laterGames;
  if (!isObject(later) || !isObject(v.games) || !Array.isArray(v.receipts)) return;
  for (const [id, best] of Object.entries(later)) {
    if (!isGame(id) || id in v.games || !isScore(best)) continue;
    v.games[id] = best;
    v.spent += GAMES[id].price;
  }
  // The other version can have spent the coins that it gave back
  v.spent = Math.min(v.spent, earnedCoins({ receipts: v.receipts, deleted: v.deleted ?? [], shelves: v.shelves ?? {} }));
}

/** Someone without an account, with a first receipt, who was not asked before. */
export const shouldAsk = (state: State) => !state.signedIn && !state.asked && state.receipts.length > 0;
export const askOnce = (state: State): State => ({ ...state, asked: true });

/** The account keeps everything, and this phone starts again. */
export const signOut = (state: State): State => ({ ...newShopper(), account: belongings(state) });

/** Whether both are about one receipt: 'more' when `now` shows more of it than `before`, one of them being cut off. */
function shows(now: Deleted & { result?: Result }, before: Deleted & { result?: Result }): 'more' | 'same' | undefined {
  if (now.receipt === undefined || before.receipt === undefined || now.shop !== before.shop) return undefined;
  if (now.receipt === before.receipt) return before.result?.cut && now.result && !now.result.cut ? 'more' : 'same';
  return partOf(now.receipt, before.receipt, shop(now.shop).name);
}

/** Brings back what the account kept, together with what this phone got meanwhile. */
export function signIn(state: State): State {
  const { account, ...phone } = { ...state, signedIn: true, asked: true };
  if (!account) return { ...phone, account };
  // What the shopper did on this phone came later. A receipt they deleted here does not come back from the account.
  const kept = account.receipts.filter(r => !phone.deleted.some(note => shows(r, note) === 'same') || phone.receipts.some(mine => shows(mine, r)));
  // Each receipt counts once, and the first time is the one that stays. Only a whole one takes the place of a cut-off one.
  const fresh: Earned[] = [];
  const joint = [...kept];
  for (const mine of phone.receipts) {
    const at = joint.findIndex(old => old.id === mine.id || shows(mine, old));
    const old = joint[at];
    if (!old) fresh.push(mine);
    else if (old.id !== mine.id && shows(mine, old) === 'more') joint[at] = { ...mine, coins: Math.max(mine.coins, old.coins), before: old.coins };
    else if (old.receipt !== mine.receipt) joint[at] = { ...old, coins: Math.max(mine.coins, old.coins) };
  }
  const receipts = [...fresh, ...joint];
  // Also when it was deleted: a note has what the receipt earned and the saved one does not count
  const notes: Deleted[] = [];
  for (const note of [...phone.deleted, ...account.deleted]) {
    const at = notes.findIndex(other => shows(note, other));
    if (at < 0) notes.push(note);
    else if (shows(note, notes[at]!) === 'more') notes[at] = note;
  }
  const deleted = notes.map(note => {
    if (note.receipt === undefined) return note;
    const its = (list: Deleted[]) => sumOf(list.filter(r => shows(r, note)));
    return { ...note, coins: Math.max(0, Math.max(its([...account.receipts, ...account.deleted]), its([...phone.receipts, ...phone.deleted])) - its(receipts)) };
  });
  const animals = [...new Set([...account.animals, ...phone.animals])];
  const games = { ...account.games };
  for (const id of gamesOf(phone.games)) games[id] = Math.max(phone.games[id]!, games[id] ?? 0);
  const shelves = { ...account.shelves };
  for (const [by, coins] of Object.entries(phone.shelves)) shelves[by] = Math.max(coins, shelves[by] ?? 0);
  // What was unlocked twice is paid once. Coins never go below nothing.
  const twice = costOf(phone.animals.filter(id => account.animals.includes(id)), gamesOf(phone.games).filter(id => hasGame(account, id)));
  const known = SHOPS.map((s): ShopId => s.id);
  const removed = new Set([...account.off, ...phone.off]);
  const off = [...known.filter(id => removed.has(id)), ...[...removed].filter(id => !known.includes(id))];
  const stays = (id: ShopId) => !off.includes(id);
  const joined: State = {
    ...phone,
    account: null,
    // A name given on this phone came later, and two shops cannot have the same one
    names: { ...Object.fromEntries(Object.entries(account.names).filter(([, name]) => !Object.values(phone.names).some(later => sameName(later!, name!)))), ...phone.names },
    receipts,
    deleted,
    off,
    map: account.map.filter(stays),
    places: { ...phone.places, ...account.places },
    arrived: account.arrived.filter(stays),
    // A receipt that was deleted here took its prices along
    likes: once([...phone.likes, ...account.likes.map(like => newest(account, like))]),
    animals,
    animal: phone.animal === 'dog' ? account.animal : phone.animal,
    games,
    shelves,
    spent: Math.min(earnedCoins({ receipts, deleted, shelves }), account.spent + phone.spent - twice),
  };
  const both = account.receipts.filter(r => !kept.includes(r)).reduce((state, r) => forgetEmpty(state, r.shop), joined);
  return phone.map.filter(id => stays(id) && !both.map.includes(id) && !visited({ ...both, receipts: kept }, id)).reduce(arrive, both);
}

/**
 * Another phone changed the account since `base`, which is what it had in common with this one. What was changed
 * here since then goes on top of it: only that, so that nothing the other phone took away comes back.
 */
export function rebase(state: State, base: Belongings, theirs: Belongings): State {
  const text = JSON.stringify;
  const changed = <T>(mine: Partial<Record<ShopId, T>>, was: Partial<Record<ShopId, T>>) =>
    Object.fromEntries(Object.entries(mine).filter(([id, value]) => text(value) !== text(was[id as ShopId])));
  const kept = <T>(all: Partial<Record<ShopId, T>>, mine: Partial<Record<ShopId, T>>, was: Partial<Record<ShopId, T>>) =>
    Object.fromEntries(Object.entries(all).filter(([id]) => id in mine || !(id in was)));
  const before = (id: string) => base.receipts.find(r => r.id === id);
  const now = (id: string) => state.receipts.find(r => r.id === id);
  const animals = state.animals.filter(id => !base.animals.includes(id));
  // Also one with a better score: the price counts only once where both have it
  const games = Object.fromEntries(gamesOf(state.games).filter(id => state.games[id] !== base.games[id]).map(id => [id, state.games[id]]));
  const receipts = state.receipts.filter(r => !before(r.id));
  // The other phone deleted the last receipt from there, and a new one brings the shop back
  const revived = (id: ShopId) => receipts.some(r => r.shop === id) && !theirs.receipts.some(r => r.shop === id);
  const news: State = {
    ...state,
    names: changed(state.names, base.names),
    receipts,
    deleted: state.deleted.filter(note => !base.deleted.some(old => text(old) === text(note))),
    map: state.map.filter(id => !base.map.includes(id) || revived(id)),
    off: state.off.filter(id => !base.off.includes(id)),
    places: changed(state.places, base.places),
    arrived: state.arrived.filter(id => !base.arrived.includes(id)),
    likes: state.likes.filter(like => !base.likes.some(same(like))),
    animals,
    animal: 'dog',
    games,
    spent: costOf(animals, gamesOf(games)),
  };
  const back = base.off.filter(id => !state.off.includes(id));
  const account: Belongings = {
    ...theirs,
    names: kept(theirs.names, state.names, base.names),
    // One that was deleted here is gone. An answer that was changed here counts.
    receipts: theirs.receipts.filter(r => now(r.id) || !before(r.id)).map(r => {
      const [mine, was] = [now(r.id), before(r.id)];
      return mine && was && text(mine) !== text(was) ? mine : r;
    }),
    off: theirs.off.filter(id => !back.includes(id)),
    places: { ...theirs.places, ...news.places },
    arrived: theirs.arrived.filter(id => state.arrived.includes(id) || !base.arrived.includes(id)),
    likes: theirs.likes.filter(like => isLiked(state, like) || !base.likes.some(same(like))).map(like => {
      const [mine, was] = [state.likes.find(same(like)), base.likes.find(same(like))];
      return mine && was && text(mine) !== text(was) ? mine : like;
    }),
  };
  const gone = theirs.receipts.filter(r => !account.receipts.includes(r)).map(r => r.shop);
  const joined = gone.reduce(forgetEmpty, signIn({ ...news, account }));
  const whole = back.filter(id => visited(joined, id) && !joined.map.includes(id)).reduce((s, id) => bringBack(s, id).state, joined);
  return { ...whole, animal: state.animal !== base.animal && hasAnimal(whole, state.animal) ? state.animal : theirs.animal };
}

/** Nothing is left, neither here nor in the account. */
export const deleteAccount = (): State => newShopper();

const isPlace = (v: any): v is Place => Number.isFinite(v?.x) && Number.isFinite(v?.y);
/** While a tester's state is read, it can have any shop, product and receipt. */
let real = false;
const isWord = (v: unknown): v is string => typeof v === 'string' && v !== '';
const isShop = (v: unknown): v is ShopId => SHOPS.some(s => s.id === v) || (real && isWord(v));
const isReceipt = (v: unknown): v is ReceiptId => RECEIPT_IDS.some(id => id === v);

const isDate = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isShopList = (v: unknown): v is ShopId[] => Array.isArray(v) && v.every(isShop) && new Set(v).size === v.length;
/** A page that was open since before a new drawing does not know it. It then shows another one, and keeps the rest. */
const isAbout = (v: any): boolean =>
  (isGrocery(v?.id) && v.name === undefined) || (isWord(v?.id) && isWord(v.name) && (v.picture === undefined || isWord(v.picture)) && (v.printed === undefined || isWord(v.printed)));
const isPlaceName = (v: unknown) => v === undefined || isWord(v);
const isFound = (v: any): v is Found => isAbout(v) && isShop(v.shop) && Number.isFinite(v.paid) && Number.isFinite(v.price) && (v.away === undefined || Number.isFinite(v.away)) && isPlaceName(v.place);
const isOther = (v: any): v is Other =>
  isAbout(v) && Number.isFinite(v.paid) && (v.old === undefined || (isShop(v.old?.shop) && Number.isFinite(v.old.price) && isDate(v.old.seen)));
const isResult = (v: any): v is Result =>
  Number.isFinite(v?.paid) && Array.isArray(v.items) && v.items.every(isFound) && Array.isArray(v.rest) && v.rest.every(isOther);
const isEarned = (r: any): r is Earned =>
  typeof r?.id === 'string' && isShop(r.shop) && Number.isFinite(r.coins) && isDate(r.date) &&
  [undefined, 'purchase', 'upload'].includes(r.dateSource) &&
  (r.receipt === undefined || isReceipt(r.receipt) || (real && isWord(r.receipt))) && [undefined, true, false].includes(r.sure) &&
  (r.asked === undefined || isWord(r.asked)) && (r.before === undefined || Number.isFinite(r.before)) &&
  isShopList(r.off) && isResult(r.result);

const isNote = (v: any): v is Deleted =>
  isShop(v?.shop) && Number.isFinite(v.coins) && v.coins >= 0 && (v.receipt === undefined || isReceipt(v.receipt) || (real && isWord(v.receipt)));

const isPrices = (v: any) => typeof v === 'object' && v !== null && Object.values(v).every(Number.isFinite);
const isOldPrices = (v: any) => typeof v === 'object' && v !== null && Object.values(v).every((o: any) => Number.isFinite(o?.price) && isDate(o.seen));
const isFar = (v: any) => v === undefined || (typeof v === 'object' && v !== null && Object.values(v).every((o: any) => Number.isFinite(o?.price) && Number.isFinite(o.away)));
/** What the server read, as it was made by `receiptFrom`. */
const isRealReceipt = (v: any): v is Receipt =>
  real && isShop(v?.shop) && Array.isArray(v.items) && v.items.every((i: any) => isAbout(i) && isWord(i.printed) && Number.isFinite(i.paid) && isPrices(i.prices) && isOldPrices(i.old) && (i.away === undefined || isPrices(i.away)) && isFar(i.far) && (i.places === undefined || Object.values(i.places ?? '?').every(isWord))) &&
  (v.unclear === undefined || (isWord(v.unclear?.id) && isWord(v.unclear.printed) && isWord(v.unclear.ask))) &&
  Number.isFinite(v.real?.total) && Number.isFinite(v.real.newPrices) && (v.real.foreign === undefined || typeof v.real.foreign === 'string');

const near = (a: any, b: Place) => isPlace(a) && Math.hypot(a.x - b.x, a.y - b.y) < 0.001;

/** Earlier versions kept only what was cheaper, with old prices at the end. The rest is on the receipt itself. */
function addRest(result: any, id: ReceiptId) {
  if (!Array.isArray(result?.items) || result.rest) return;
  const receipt = RECEIPTS[id];
  const then = result.paid === paidTotal(receipt) ? undefined : EARLIER[id];
  const listed = (item: string) => result.items.find((i: any) => i?.id === item);
  result.rest = receipt.items.filter(i => !listed(i.id) || listed(i.id).seen).map(({ id, paid }): Other => {
    const old = listed(id);
    return { id, paid: then?.[id as GroceryId] ?? paid, ...(old && { old: { shop: old.shop, price: old.price, seen: old.seen } }) };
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
  // The ones before 27 December 2026 had no likes, no animals and nobody signed in. Mei is, and she is the one with the samples.
  s.likes ??= [];
  // Until 1 January 2027 a product could be liked once for each shop
  for (const one of [s, s.account]) if (Array.isArray(one?.likes) && one.likes.every(isLike)) one.likes = once(one.likes);
  s.animals ??= [];
  s.animal ??= 'dog';
  s.spent ??= 0;
  // Until 1 January 2027 there were no games
  s.games ??= {};
  if (s.account) s.account.games ??= {};
  s.account ??= null;
  // Nor shelves. Such a version, still open in another tab, drops them when it saves and keeps what was spent
  for (const one of [s, s.account]) {
    if (!one || one.shelves || !Array.isArray(one.receipts)) continue;
    one.shelves = {};
    if (Number.isFinite(one.spent)) one.spent = Math.min(one.spent, earnedCoins({ receipts: one.receipts, deleted: one.deleted ?? [], shelves: {} }));
  }
  if (s.visit && !(isWord(s.visit.line) && Number.isFinite(s.visit.at) && Array.isArray(s.visit.lines) && s.visit.lines.every(isWord))) delete s.visit;
  // The ones before 31 December 2026 could not delete a receipt
  s.deleted ??= [];
  if (s.account) s.account.deleted ??= [];
  // Nor give a shop another name
  s.names ??= {};
  if (s.account) s.account.names ??= {};
  for (const one of [s, s.account]) if (one?.laterGames) unpack(one);
  if (!Array.isArray(s.receipts)) return;
  s.signedIn ??= s.receipts.some((r: any) => String(r?.id).startsWith('sample-'));
  s.asked ??= s.receipts.length > 0;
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
    if (real && isWord(r.receipt) && r.receipt.startsWith('real ') && isShop(r.shop)) {
      const day = printedDay(r.receipt, shop(r.shop).name);
      r.date = day ?? r.date;
      if (day) r.dateSource ??= 'purchase';
      else if (r.before === undefined) r.dateSource ??= 'upload';
    }
    const sample = SAMPLES.find(sample => sample.id === r.id);
    r.off ??= s.off;
    r.result = sample?.result ?? r.result ?? (isReceipt(r.receipt) && isShopList(s.off) ? compare(RECEIPTS[r.receipt as ReceiptId], s.off, r.sure === true) : undefined);
    if (isReceipt(r.receipt)) addRest(r.result, r.receipt);
  }
}

const isAnimal = (v: unknown): v is AnimalId => ANIMAL_IDS.some(id => id === v);
const isLike = (v: any): v is Like => isAbout(v) && isShop(v.shop) && Number.isFinite(v.price) && isPlaceName(v.place) && (v.foreign === undefined || typeof v.foreign === 'string');
const isObject = (v: any) => typeof v === 'object' && v !== null;
const isScore = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
const isGames = (v: any) => isObject(v) && Object.entries(v).every(([id, best]) => isGame(id) && isScore(best));
/**
 * A version from before the games, still open in another tab or on another phone, saves without them but keeps what
 * was spent. Then the coins come back.
 */
const refund = (v: Belongings) => void (v.spent = Math.min(v.spent, costOf(v.animals, gamesOf(v.games))));
const isNames = (v: any) => typeof v === 'object' && v !== null && Object.entries(v).every(([id, name]) => isShop(id) && isWord(name));
const isBelongings = (v: any): boolean =>
  isNames(v?.names) &&
  Array.isArray(v?.receipts) && v.receipts.every(isEarned) &&
  Array.isArray(v.deleted) && v.deleted.every(isNote) &&
  isShopList(v.map) && v.map.length <= MOST && isShopList(v.off) && !v.off.some((id: ShopId) => v.map.includes(id)) && isShopList(v.arrived) &&
  v.places && Object.entries(v.places).every(([id, place]) => isShop(id) && isPlace(place)) &&
  Array.isArray(v.likes) && v.likes.every(isLike) &&
  Array.isArray(v.animals) && v.animals.every(isAnimal) && isAnimal(v.animal) && hasAnimal(v, v.animal) && isGames(v.games) &&
  typeof v.shelves === 'object' && v.shelves !== null && Object.values(v.shelves).every(coins => Number.isFinite(coins) && (coins as number) >= 0) &&
  Number.isFinite(v.spent) && v.spent >= 0 && totalCoins(v) >= 0;

const isDraft = (v: any, tester: boolean): boolean =>
  (v?.trip === null || (typeof v?.trip?.id === 'string' && typeof v.trip.date === 'string' &&
    (tester ? isRealReceipt(v.trip.real) : isReceipt(v.trip.receipt)) &&
    (v.trip.sampleCut === undefined || (!tester && v.trip.sampleCut === true)) &&
    [null, true, false].includes(v.trip.sure) && typeof v.trip.seen === 'boolean')) &&
  isReceipt(v.inView) && PHOTOS.includes(v.nextPhoto);

/** Reads what was kept on the device. Anything damaged means a fresh start. */
export function parse(text: string | null, tester = false): State {
  const fresh = tester ? newTester : firstState;
  real = tester;
  try {
    const s: any = JSON.parse(text ?? 'null');
    if (s) upgrade(s);
    const ok =
      isBelongings(s) &&
      (s.account === null || isBelongings(s.account)) &&
      typeof s.signedIn === 'boolean' && typeof s.asked === 'boolean' &&
      (s.resetId === undefined || isWord(s.resetId)) &&
      isDraft(s, tester);
    if (!ok) return fresh();
    for (const one of [s, s.account]) if (one) refund(one);
    return s;
  } catch {
    return fresh();
  }
}

/** Reads what an account of a tester kept, also from an earlier version. Null when it is damaged. */
export function readBelongings(kept: unknown): Belongings | null {
  real = true;
  try {
    // Without `shelves`, so that `upgrade` sees when they are missing
    const { shelves: _, ...fresh } = newTester();
    const s = { ...fresh, ...structuredClone(kept as Belongings) };
    upgrade(s);
    if (!isBelongings(s)) return null;
    refund(s);
    return belongings(s);
  } catch {
    return null;
  }
}

// Tabs share saved belongings. The receipt and camera each tab is working on stay with that tab.

const read = (storage: 'localStorage' | 'sessionStorage') => {
  try {
    return window[storage].getItem(KEY);
  } catch {
    return undefined;
  }
};

function keepDraft(state: State): boolean {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({ ...draftOf(state), resetId: state.resetId }));
    return true;
  } catch {
    return false;
  }
}

function restoreDraft(state: State): State {
  try {
    const draft = JSON.parse(read('sessionStorage') ?? 'null');
    if (draft && draft.resetId === state.resetId && isDraft(draft, TESTER)) return dropDeleted({ ...state, ...draftOf(draft) });
  } catch {
    // The older save can still have the current receipt.
  }
  return state;
}

let saved = read('localStorage');
let state = parse(saved ?? null, TESTER);
if (saved) {
  state = restoreDraft(state);
  keepDraft(state);
}
const listeners = new Set<() => void>();
const tell = () => listeners.forEach(listener => listener());

export const getState = () => state;

function refresh(): boolean {
  const latest = read('localStorage');
  if (latest === undefined || latest === saved) return false;
  saved = latest;
  const shared = parse(latest, TESTER);
  const keep = latest !== null && shared.resetId === state.resetId;
  const { trip } = state;
  // Another tab can have deleted the receipt that is open here
  state = keep ? dropDeleted({ ...shared, ...draftOf(state) }) : shared;
  if (!keep || state.trip !== trip) keepDraft(state);
  return true;
}

function sync() {
  if (refresh()) tell();
}

/** The state with what other tabs saved. */
export function refreshed(): State {
  sync();
  return state;
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', event => {
    if (event.storageArea === window.localStorage && (event.key === KEY || event.key === null)) sync();
  });
  window.addEventListener('pageshow', sync);
}

export function update(change: (state: State) => State, { resetDrafts = false } = {}) {
  // A tab can save before the browser has delivered the other tab's storage event.
  const refreshed = refresh();
  const next = change(state);
  if (next === state) {
    if (refreshed) tell();
    return;
  }
  state = resetDrafts ? { ...next, resetId: `${Date.now()}-${Math.random()}` } : next;
  const keptDraft = keepDraft(state);
  try {
    const whole = { ...pack(state), account: state.account && pack(state.account) };
    const text = JSON.stringify(keptDraft ? { ...whole, ...firstDraft } : whole);
    if (text !== saved) {
      window.localStorage.setItem(KEY, text);
      saved = text;
    }
  } catch {
    // Private browsing or a full device: the app still works until it is closed
  }
  tell();
}

export const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => void listeners.delete(tell);
};

export const useApp = () => useSyncExternalStore(subscribe, getState);
