import { describe, expect, it } from 'vitest';
import { CoinPile, COIN, JAR } from './coinPhysics';
import { RECEIPT_IDS, RECEIPTS, SHOPS, TIPS, type ReceiptId, type ShopId } from './data';
import { beside, nudge, road, settle, SHOP, shopUnder, spotsFor, toShare } from './map';
import { coinsFor, compare, dollars, less, question } from './savings';
import { answer, earn, firstState, newShopper, parse, putInView, repeated, shortDate, snap, totalCoins, tripReceipt, visit } from './store';

const awake = (...ids: ShopId[]) => Object.fromEntries(SHOPS.map(s => [s.id, ids.includes(s.id)])) as Record<ShopId, boolean>;

describe('savings', () => {
  it.each([
    [['shengsiong', 'giant'], '−$6.40', '$45.55', 'Rice Kopi Milk Eggs Kitchen towel'],
    [['shengsiong'], '−$4.20', '$47.75', 'Rice Kopi Milk'],
    [['giant'], '−$2.20', '$49.75', 'Eggs Kitchen towel'],
    [['fairprice', 'coldstorage', 'donki'], '−$0.00', '$51.95', ''],
    [SHOPS.map(s => s.id), '−$6.40', '$45.55', 'Rice Kopi Milk Eggs Kitchen towel'],
  ])('with %j awake', (ids, saving, couldPay, names) => {
    const result = compare(RECEIPTS.fairprice, awake(...(ids as ShopId[])));
    expect([less(result.saving), dollars(result.couldPay), result.cheaper.map(c => c.item.name).join(' ')]).toEqual([saving, couldPay, names]);
  });

  it.each(RECEIPT_IDS)('are the same on the %s receipt for a new shopper as for Mei', id => {
    for (const sure of [true, false]) expect(compare(RECEIPTS[id], newShopper().awake, sure)).toEqual(compare(RECEIPTS[id], firstState().awake, sure));
  });

  // As in docs/more-receipts.md
  it.each([
    ['fairprice', 8, 23, '$51.95', '$45.55', '−$6.40', 'Rice Kopi Milk Eggs Kitchen towel'],
    ['shengsiong', 3, 6, '$13.75', '$13.50', '−$0.25', 'Apples'],
    ['giant', 17, 47, '$108.45', '$98.75', '−$9.70', 'Toilet rolls Yogurt Apples Bread Rice Kopi Milk Cooking oil Chicken Cheese Noodles Carrots'],
    ['coldstorage', 6, 12, '$47.50', '$36.10', '−$11.40', 'Apples Tofu Chicken Cooking oil Cheese Detergent'],
    ['donki', 6, 15, '$36.90', '$33.80', '−$3.10', 'Toilet rolls Noodles Kitchen towel'],
  ] as const)('adds up the %s receipt', (id, items, coins, paid, couldPay, saving, names) => {
    const result = compare(RECEIPTS[id], firstState().awake);
    expect([RECEIPTS[id].items.length, coinsFor(RECEIPTS[id])]).toEqual([items, coins]);
    expect([dollars(result.paid), dollars(result.couldPay), less(result.saving)]).toEqual([paid, couldPay, saving]);
    expect(result.cheaper.map(c => c.item.name).join(' ')).toBe(names);
  });

  // As in docs/when-unsure.md
  it('leaves out an unclear item until the shopper is sure, and never counts an old price', () => {
    const look = (sure: boolean, ids: ShopId[]) => {
      const { saving, couldPay, old } = compare(RECEIPTS.donki, awake(...ids), sure);
      return [less(saving), dollars(couldPay), old.map(o => `${o.item.name} ${o.shop} ${o.seen}`).join()];
    };
    const tea = 'Green tea giant 2026-11-03';
    expect(look(true, ['fairprice', 'shengsiong', 'giant'])).toEqual(['−$4.35', '$32.55', tea]);
    expect(look(false, ['fairprice', 'shengsiong', 'giant'])).toEqual(['−$3.10', '$33.80', tea]);
    expect(look(true, ['giant'])).toEqual(['−$2.30', '$34.60', tea]);
    expect(look(false, ['giant'])).toEqual(['−$2.20', '$34.70', tea]);
    expect(look(true, ['shengsiong'])[2]).toBe('');
    const all = compare(RECEIPTS.donki, awake(...SHOPS.map(s => s.id)), true);
    expect([...all.cheaper, ...all.old].map(c => c.item.id)).not.toContain('mochi');
  });

  it('asks only when the answer changes the saving', () => {
    expect(question(RECEIPTS.donki, firstState().awake)?.ask).toBe('2 litre milk');
    expect(question(RECEIPTS.donki, awake('fairprice'))?.ask).toBe('2 litre milk');
    expect(question(RECEIPTS.donki, awake('coldstorage'))).toBeUndefined();
    for (const id of RECEIPT_IDS) if (id !== 'donki') expect(question(RECEIPTS[id], firstState().awake)).toBeUndefined();
  });

  it('never calls the shop of the receipt cheaper, nor any shop asleep', () => {
    for (const id of RECEIPT_IDS) {
      expect(compare(RECEIPTS[id], awake()).saving).toBe(0);
      for (const c of compare(RECEIPTS[id], awake(...SHOPS.map(s => s.id))).cheaper) expect(c.shop).not.toBe(RECEIPTS[id].shop);
    }
  });

  it('keeps the opening tips true to the prices on the receipts', () => {
    const at = (shop: ShopId, id: string) => RECEIPTS.fairprice.items.find(i => i.id === id)!.prices[shop]!;
    expect(TIPS[0].say).toContain(dollars(at('giant', 'eggs')));
    expect(TIPS[1].sub).toContain(dollars(at('shengsiong', 'rice')));
    expect(at('fairprice', 'milk') - at('shengsiong', 'milk')).toBe(100);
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

  it('keeps the coins of someone who used the first version', () => {
    const { name, inView, nextPhoto, trip, ...old } = earn(snap(firstState(), now));
    const { receipt, sure, ...oldTrip } = trip!;
    const oldReceipts = old.receipts.map(({ receipt, ...r }) => r);
    const read = parse(JSON.stringify({ ...old, receipts: oldReceipts, trip: oldTrip }));
    expect(read).toEqual({ ...old, name, inView, nextPhoto, trip: { ...oldTrip, receipt, sure } });
    expect(repeated(snap(read, now))).toMatchObject({ coins: 23 });
  });

  it('reads back what it kept, and starts fresh from anything damaged', () => {
    const kept = visit(earn(snap(firstState(), now)), 'donki');
    expect(parse(JSON.stringify(kept))).toEqual(kept);
    expect(parse(JSON.stringify(newShopper()))).toEqual(newShopper());
    for (const bad of [null, '', '{', '{}', '[]', JSON.stringify({ ...kept, awake: {} }), JSON.stringify({ ...kept, receipts: [{}] }), JSON.stringify({ ...kept, receipts: [{ ...kept.receipts[0], receipt: 'corner shop' }] }), JSON.stringify({ ...kept, inView: 'corner shop' }), JSON.stringify({ ...kept, nextPhoto: 'upside down' })]) {
      expect(parse(bad)).toEqual(firstState());
    }
  });
});

describe('map', () => {
  const sizes = [{ w: 390, h: 618 }, { w: 390, h: 520 }, { w: 468, h: 500 }];
  const touching = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.abs(a.x - b.x) < SHOP.w && Math.abs(a.y - b.y) < SHOP.h;

  it.each(sizes)('never lets shops cover each other on %j, wherever they are dropped', size => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const state = firstState();
    for (let i = 0; i < 2000; i++) {
      const spots = spotsFor(state.places, size);
      const { id } = SHOPS[i % 5]!;
      const others = SHOPS.filter(s => s.id !== id).map(s => spots[s.id]);
      const drop = { x: random() * 600 - 100, y: random() * 900 - 100 };
      const place = i % 3 ? (settle(drop, others, size) ?? spots[id]) : nudge(spots[id], i % 2 ? 16 : 0, i % 2 ? 0 : -16, others, size);
      state.places[id] = toShare(place, size);
      const after = Object.values(spotsFor(state.places, size));
      after.forEach((a, k) => {
        expect(a.x >= 0 && a.x + SHOP.w <= size.w && a.y >= 0 && a.y + SHOP.h <= size.h).toBe(true);
        after.slice(k + 1).forEach(b => expect(touching(a, b)).toBe(false));
      });
    }
  });

  it.each([...sizes, { w: 390, h: 535 }])('moves every shop with every arrow key from the first map on %j', size => {
    const spots = spotsFor(firstState().places, size);
    for (const { id } of SHOPS) {
      const others = SHOPS.filter(s => s.id !== id).map(s => spots[s.id]);
      for (const [dx, dy] of [[-16, 0], [16, 0], [0, -16], [0, 16]] as const) {
        const to = nudge(spots[id], dx, dy, others, size);
        expect((to.x - spots[id].x) * dx + (to.y - spots[id].y) * dy, `${id} ${dx},${dy}`).toBeGreaterThan(0);
      }
    }
  });

  it('draws a path of the same length whichever shops are awake, through the ones that are', () => {
    const size = sizes[0]!;
    const spots = spotsFor(firstState().places, size);
    const all = road(spots, awake('fairprice', 'shengsiong', 'giant', 'coldstorage', 'donki'), size);
    for (const ids of [[], ['giant'], ['donki', 'fairprice']] as ShopId[][]) {
      const points = road(spots, awake(...ids), size);
      expect(points).toHaveLength(all.length);
      for (const { id } of SHOPS) {
        const x = spots[id].x + SHOP.w / 2;
        const passes = points.some((v, i) => i % 2 === 0 && Math.abs(v - x) < 0.5 && Math.abs(points[i + 1]! - spots[id].y - 76) < 0.5);
        if (ids.includes(id)) expect(passes).toBe(true);
        else if (id === 'coldstorage') expect(passes).toBe(false);
      }
    }
  });

  it('knows which shop the dog was dropped on', () => {
    const size = sizes[0]!;
    const spots = spotsFor(firstState().places, size);
    expect(shopUnder({ x: spots.donki.x + 18, y: spots.donki.y + 25 }, spots)).toBe('donki');
    expect(shopUnder({ x: 180, y: 510 }, spots)).toBeNull();
    expect(beside('fairprice', spots, size).x).toBeGreaterThan(spots.fairprice.x);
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
