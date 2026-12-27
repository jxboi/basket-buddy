import { describe, expect, it } from 'vitest';
import { CoinPile, COIN, JAR } from './coinPhysics';
import { nameOf, RECEIPT_IDS, RECEIPTS, SHOPS, tipsFor, type ReceiptId, type ShopId } from './data';
import { isFree, nudge, road, settle, SHOP, spotsFor, toShare, type Spots } from './map';
import { coinsFor, compare, dollars, less, question, savingOf, type Result } from './savings';
import {
  answer, bringBack, earn, firstState, isNew, moreShops, newShopper, parse, putInView, repeated, seen, setPlaces, shortDate, SLOTS, snap, takeOff, totalCoins,
  tripReceipt, tripResult, type State,
} from './store';

const ALL = SHOPS.map(s => s.id);
const names = (result: Result) => result.items.filter(i => !i.seen).map(i => nameOf(i.id)).join(' ');

describe('savings', () => {
  it.each([
    [[], '−$6.40', 'Rice Kopi Milk Eggs Kitchen towel'],
    [['giant'], '−$4.20', 'Rice Kopi Milk'],
    [['shengsiong'], '−$2.20', 'Eggs Kitchen towel'],
    [['shengsiong', 'giant'], '−$0.00', ''],
  ])('with %j taken off the map', (off, saving, items) => {
    const result = compare(RECEIPTS.fairprice, off as ShopId[]);
    expect([less(savingOf(result)), names(result)]).toEqual([saving, items]);
  });

  // As in docs/more-receipts.md and docs/shops-i-visited.md
  it.each([
    ['fairprice', 8, 23, '$51.95', '−$6.40', 'Rice Kopi Milk Eggs Kitchen towel'],
    ['shengsiong', 3, 6, '$13.75', '−$0.25', 'Apples'],
    ['giant', 17, 47, '$108.45', '−$10.20', 'Toilet rolls Yogurt Apples Bread Rice Kopi Milk Cooking oil Chicken Cheese Noodles Carrots Soy sauce'],
    ['coldstorage', 6, 12, '$47.50', '−$11.40', 'Apples Tofu Chicken Cooking oil Cheese Detergent'],
    ['ustars', 4, 10, '$18.60', '−$3.30', 'Bread Kopi Noodles'],
    ['donki', 6, 15, '$36.90', '−$3.10', 'Toilet rolls Noodles Kitchen towel'],
  ] as const)('adds up the %s receipt', (id, items, coins, paid, saving, found) => {
    const result = compare(RECEIPTS[id], []);
    expect([RECEIPTS[id].items.length, coinsFor(RECEIPTS[id])]).toEqual([items, coins]);
    expect([dollars(result.paid), less(savingOf(result)), names(result)]).toEqual([paid, saving, found]);
  });

  // As in docs/when-unsure.md
  it('leaves out an unclear item until the shopper is sure, and never counts an old price', () => {
    const look = (sure: boolean, off: ShopId[]) => {
      const result = compare(RECEIPTS.donki, off, sure);
      return [less(savingOf(result)), result.items.filter(i => i.seen).map(i => `${i.id} ${i.shop} ${i.seen}`).join()];
    };
    const tea = 'tea giant 2026-11-03';
    expect(look(true, [])).toEqual(['−$4.35', tea]);
    expect(look(false, [])).toEqual(['−$3.10', tea]);
    expect(look(true, ['fairprice', 'shengsiong', 'coldstorage'])).toEqual(['−$2.30', tea]);
    expect(look(false, ['fairprice', 'shengsiong', 'coldstorage'])).toEqual(['−$2.20', tea]);
    expect(look(true, ['giant'])[1]).toBe('');
    expect(compare(RECEIPTS.donki, [], true).items.map(i => i.id)).not.toContain('mochi');
  });

  it('asks only when the answer changes the saving', () => {
    expect(question(RECEIPTS.donki, [])?.ask).toBe('2 litre milk');
    expect(question(RECEIPTS.donki, ['fairprice', 'shengsiong', 'giant'])).toBeUndefined();
    for (const id of RECEIPT_IDS) if (id !== 'donki') expect(question(RECEIPTS[id], [])).toBeUndefined();
  });

  it('never suggests the shop of the receipt, nor one that was taken off', () => {
    for (const id of RECEIPT_IDS) {
      expect(compare(RECEIPTS[id], ALL).items).toEqual([]);
      expect(compare(RECEIPTS[id], []).items.map(i => i.shop)).not.toContain(RECEIPTS[id].shop);
    }
  });

  it('keeps the opening tips true to the prices on the receipts', () => {
    const at = (shop: ShopId, id: string) => RECEIPTS.giant.items.find(i => i.id === id)!.prices[shop]!;
    const [eggs, rice] = tipsFor([]);
    expect(eggs!.say).toContain(dollars(at('giant', 'eggs')));
    expect(rice!.sub).toContain(dollars(at('shengsiong', 'rice')));
    expect(at('fairprice', 'milk') - at('shengsiong', 'milk')).toBe(100);
    expect(tipsFor(['shengsiong', 'giant'])[0]!.say).toContain(dollars(at('fairprice', 'apples')));
  });

  it('never gives a tip about a shop that was taken off', () => {
    const said = (...off: ShopId[]) => tipsFor(off).map(t => t.grocery + (t.names.length ? '' : ' anywhere')).join();
    expect(said()).toBe('eggs,rice,milk');
    expect(said('giant')).toBe('rice,milk');
    expect(said('fairprice')).toBe('eggs,rice');
    expect(said('giant', 'shengsiong')).toBe('apples');
    expect(said('giant', 'shengsiong', 'fairprice')).toBe('eggs anywhere');
  });
});

describe('state', () => {
  const now = new Date(2026, 11, 25, 9);

  it('starts with 120 coins from eight receipts', () => {
    expect(totalCoins(firstState())).toBe(120);
    expect(firstState().receipts).toHaveLength(8);
  });

  it('adds the coins of a receipt once, also when it is snapped again later', () => {
    const once = earn(snap(firstState(), now));
    expect(totalCoins(once)).toBe(143);
    expect(earn(once)).toBe(once);
    expect(shortDate(once.receipts[0]!.date)).toBe('25 Dec');
    expect(repeated(once)).toBeUndefined();
    const other = earn(snap(putInView(once, 'shengsiong'), now));
    expect(totalCoins(other)).toBe(149);
    const again = snap(putInView(other, 'fairprice'), new Date(2026, 11, 27));
    expect(repeated(again)).toMatchObject({ coins: 23, date: '2026-12-25' });
    expect(earn(again)).toBe(again);
  });

  it('calls no receipt a repeat before its coins were earned', () => {
    for (const id of RECEIPT_IDS) {
      const dropped = snap(putInView(firstState(), id), now);
      const again = snap(dropped, now);
      expect(repeated(again)).toBeUndefined();
      expect(earn(again).receipts).toHaveLength(9);
    }
  });

  it('keeps the answer about an unclear item for the next time', () => {
    for (const sure of [true, false]) {
      const first = answer(earn(snap(putInView(firstState(), 'donki'), now)), sure);
      expect(snap(first, now).trip!.sure).toBe(sure);
      expect(snap(putInView(first, 'giant'), now).trip!.sure).toBeNull();
      expect(parse(JSON.stringify(first))).toEqual(first);
    }
  });

  it('keeps the receipt of a photo when another is chosen', () => {
    const chosen = (id: ReceiptId) => putInView(earn(snap(firstState(), now)), id);
    expect(tripReceipt(chosen('giant'))).toBe(RECEIPTS.fairprice);
    const second = earn(snap(chosen('giant'), now));
    expect(tripReceipt(second)).toBe(RECEIPTS.giant);
    expect(second.receipts[0]).toMatchObject({ shop: 'giant', coins: 47 });
    expect(totalCoins(second)).toBe(190);
  });

  const send = (state: State, id: ReceiptId) => earn(snap(putInView(state, id), now));

  it('puts a shop on the map after its first receipt, five at most', () => {
    const five = send(firstState(), 'donki');
    expect(five.map).toEqual(['fairprice', 'shengsiong', 'giant', 'coldstorage', 'donki']);
    const six = send(five, 'ustars');
    expect(six.map).toEqual(['fairprice', 'shengsiong', 'giant', 'donki', 'ustars']);
    expect(moreShops(six).map(s => s.id)).toEqual(['coldstorage']);
    expect(six.arrived).toEqual(['donki', 'ustars']);
    // Of the two with one receipt, the older one makes room, and never the one that comes back
    const back = bringBack(six, 'coldstorage');
    expect(back.madeRoom).toBe('donki');
    expect(back.state.map).toEqual(['fairprice', 'shengsiong', 'giant', 'ustars', 'coldstorage']);
  });

  it('still compares a shop that made room, but not one that was taken off', () => {
    const cheaperAt = (state: State) => tripResult(snap(putInView(state, 'giant'), now)).items.map(i => i.shop);
    const full = send(send(newShopper(), 'fairprice'), 'coldstorage');
    const madeRoom = { ...full, map: full.map.filter(id => id !== 'fairprice') };
    expect(cheaperAt(madeRoom)).toContain('fairprice');
    expect(cheaperAt(takeOff(full, 'fairprice'))).not.toContain('fairprice');
    const six = send(send(firstState(), 'donki'), 'ustars');
    expect([six.map.includes('coldstorage'), six.off]).toEqual([false, []]);
  });

  it('leaves a shop off the map after a new receipt from it', () => {
    const state = send(takeOff(firstState(), 'giant'), 'giant');
    expect([state.map.includes('giant'), state.off]).toEqual([false, ['giant']]);
    const back = bringBack(state, 'giant').state;
    expect([back.map.includes('giant'), back.off]).toEqual([true, []]);
  });

  it('calls a shop new until there is a receipt from it, once there are two shops', () => {
    expect(ALL.filter(id => isNew(firstState(), id))).toEqual(['donki', 'ustars']);
    const one = send(newShopper(), 'fairprice');
    expect(ALL.some(id => isNew(one, id))).toBe(false);
    expect(ALL.filter(id => isNew(send(one, 'giant'), id))).toEqual(['shengsiong', 'coldstorage', 'donki', 'ustars']);
  });

  it('keeps the result of the day', () => {
    // As in docs/open-a-receipt.md
    expect(firstState().receipts.map(r => less(savingOf(r.result)))).toEqual(['−$5.90', '−$4.65', '−$2.20', '−$2.40', '−$7.40', '−$1.40', '−$1.15', '−$2.00']);
    const first = send(firstState(), 'donki');
    expect(savingOf(first.receipts[0]!.result)).toBe(310);
    const yes = answer(first, true);
    expect(savingOf(yes.receipts[0]!.result)).toBe(435);
    // Going back to the question after a shop was taken off
    expect(savingOf(answer(takeOff(yes, 'giant'), false).receipts[0]!.result)).toBe(310);
    const again = answer(snap(takeOff(yes, 'giant'), now), false);
    expect(savingOf(again.receipts[0]!.result)).toBe(435);
  });

  /** What the version before the map of visited shops kept. */
  const before = (state: State, asleep: ShopId[]) => {
    const { map, off, arrived, receipts, places, ...kept } = state;
    return {
      ...kept, dog: 'fairprice', places: { ...places, donki: SLOTS[4] },
      awake: Object.fromEntries(ALL.filter(id => id !== 'ustars').map(id => [id, !asleep.includes(id)])),
      receipts: receipts.map(({ result, off, ...r }) => r),
    };
  };

  it('keeps coins, receipts and places from the version before', () => {
    const old = before(send(firstState(), 'fairprice'), ['coldstorage', 'donki']);
    const read = parse(JSON.stringify(old));
    expect(totalCoins(read)).toBe(143);
    expect([read.map, read.off]).toEqual([['fairprice', 'shengsiong', 'giant'], ['coldstorage']]);
    expect(read.places).toEqual(old.places);
    expect(isNew(read, 'coldstorage')).toBe(false);
    expect(read.receipts.map(r => savingOf(r.result))).toEqual([640, ...firstState().receipts.map(r => savingOf(r.result))]);
    expect(parse(JSON.stringify(read))).toEqual(read);
  });

  it('keeps the coins of someone who used the first version', () => {
    const { name, inView, nextPhoto, trip, ...old } = before(send(firstState(), 'fairprice'), ['coldstorage', 'donki']);
    const { receipt, sure, seen, ...oldTrip } = trip!;
    const read = parse(JSON.stringify({ ...old, receipts: old.receipts.map(({ receipt, ...r }) => r), trip: oldTrip }));
    expect(read).toMatchObject({ name, inView, nextPhoto, trip: { ...trip, seen: true } });
    expect(repeated(snap(read, now))).toMatchObject({ coins: 23 });
  });

  it('spreads a first map from before over the taller map, but leaves a moved shop alone', () => {
    const kept = firstState();
    const flat = { ...kept.places, shengsiong: { x: 0.87, y: 0.185 }, giant: { x: 0.13, y: 0.3903 } };
    const first = { fairprice: { x: 0.13, y: 0.02 }, shengsiong: { x: 0.87, y: 0.185 }, giant: { x: 0.13, y: 0.3903 }, coldstorage: { x: 0.87, y: 0.5553 } };
    expect(parse(JSON.stringify({ ...kept, places: first })).places).toEqual(kept.places);
    for (const places of [flat, { ...first, giant: { x: 0.5, y: 0.7 } }]) expect(parse(JSON.stringify({ ...kept, places })).places).toEqual(places);
  });

  it('shows a list as new once for each photo, and again after another answer', () => {
    const first = seen(earn(answer(snap(putInView(firstState(), 'donki'), now), true)));
    expect(first.trip!.seen).toBe(true);
    expect(answer(first, true).trip!.seen).toBe(true);
    expect(answer(first, false).trip!.seen).toBe(false);
    expect(snap(first, now).trip!.seen).toBe(false);
  });

  it('reads back what it kept, and starts fresh from anything damaged', () => {
    const kept = takeOff(send(firstState(), 'donki'), 'giant');
    expect(parse(JSON.stringify(kept))).toEqual(kept);
    expect(parse(JSON.stringify(newShopper()))).toEqual(newShopper());
    const damaged = [
      { map: {} }, { map: ALL }, { off: ['corner shop'] }, { places: { giant: {} } }, { receipts: [{}] }, { receipts: [{ ...kept.receipts[0], receipt: 'corner shop' }] },
      { receipts: [{ ...kept.receipts[0], result: { paid: 1, items: [{ id: 'gold' }] } }] }, { inView: 'corner shop' }, { nextPhoto: 'upside down' },
    ];
    for (const bad of [null, '', '{', '{}', '[]', ...damaged.map(d => JSON.stringify({ ...kept, ...d }))]) expect(parse(bad), String(bad).slice(0, 80)).toEqual(firstState());
  });
});

describe('map', () => {
  const sizes = [{ w: 390, h: 728 }, { w: 390, h: 610 }, { w: 390, h: 536 }, { w: 468, h: 500 }];
  const five: ShopId[] = ['fairprice', 'shengsiong', 'giant', 'coldstorage', 'donki'];
  const touching = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.abs(a.x - b.x) < SHOP.w && Math.abs(a.y - b.y) < SHOP.h;
  const check = (spots: Spots, size: { w: number; h: number }) => {
    const all = Object.values(spots);
    all.forEach((a, k) => {
      expect(a.x >= 0 && a.x + SHOP.w <= size.w && a.y >= 52 && a.y + SHOP.h <= size.h).toBe(true);
      expect(isFree(a, [], size)).toBe(true); // Clear of the plus button
      all.slice(k + 1).forEach(b => expect(touching(a, b)).toBe(false));
    });
  };

  it.each(sizes)('never lets shops cover each other or the plus button on %j, wherever they are dropped', size => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let places: Spots = {};
    for (let i = 0; i < 2000; i++) {
      const spots = spotsFor(five, places, size);
      const id = five[i % 5]!;
      const others = five.filter(o => o !== id).map(o => spots[o]!);
      const drop = { x: random() * 600 - 100, y: random() * 900 - 100 };
      const place = i % 3 ? (settle(drop, others, size) ?? spots[id]!) : nudge(spots[id]!, i % 2 ? 16 : 0, i % 2 ? 0 : -16, others, size);
      places = { ...places, [id]: toShare(place, size) };
      check(spotsFor(five, places, size), size);
      // One more shop always finds room, also when four stand in the way
      check(spotsFor(five, { ...places, [id]: undefined }, size), size);
    }
  });

  it.each([...sizes.slice(0, 2), { w: 390, h: 545 }, { w: 570, h: 524 }])('moves every shop with every arrow key from the first map on %j', size => {
    const spots = spotsFor(five, setPlaces(firstState(), {}).places, size);
    for (const id of five) {
      const others = five.filter(o => o !== id).map(o => spots[o]!);
      for (const [dx, dy] of [[-16, 0], [16, 0], [0, -16], [0, 16]] as const) {
        const to = nudge(spots[id]!, dx, dy, others, size);
        expect((to.x - spots[id]!.x) * dx + (to.y - spots[id]!.y) * dy, `${id} ${dx},${dy}`).toBeGreaterThan(0);
      }
    }
  });

  it('draws a path of the same length whichever shops are on the map, through the ones that are', () => {
    const size = sizes[0]!;
    const { places } = firstState();
    const all = spotsFor(five, places, size);
    for (const ids of [[], ['giant'], ['donki', 'fairprice'], five] as ShopId[][]) {
      const points = road(Object.fromEntries(ids.map(id => [id, all[id]!])), places, size);
      expect(points).toHaveLength(road({}, places, size).length);
      for (const id of ids) {
        const { x, y } = all[id]!;
        expect(points.some((v, i) => i % 2 === 0 && Math.abs(v - x - SHOP.w / 2) < 0.5 && Math.abs(points[i + 1]! - y - 76) < 0.5)).toBe(true);
      }
    }
  });
});

describe('coins in the jar', () => {
  it('all drop back in after ten quick taps', () => {
    const pile = new CoinPile(30);
    for (let tap = 0; tap < 10; tap++) {
      pile.leap(6);
      for (let i = 0; i < 12; i++) pile.step(0, 0.2);
    }
    for (let i = 0; i < 1200; i++) pile.step(0, 0.2);
    for (const { x, y } of pile.discs) {
      expect(x).toBeGreaterThanOrEqual(JAR.x + COIN - 1);
      expect(x).toBeLessThanOrEqual(JAR.x + JAR.w - COIN + 1);
      expect(y).toBeGreaterThan(JAR.y);
      expect(y).toBeLessThanOrEqual(JAR.y + JAR.h - COIN + 1);
    }
  });
});
