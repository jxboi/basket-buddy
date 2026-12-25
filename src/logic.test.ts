import { describe, expect, it } from 'vitest';
import { CoinPile, COIN, JAR } from './coinPhysics';
import { SAMPLE_RECEIPT, SHOPS, type ShopId } from './data';
import { beside, nudge, road, settle, SHOP, shopUnder, spotsFor, toShare } from './map';
import { coinsFor, compare, dollars, less } from './savings';
import { earn, firstState, parse, shortDate, snap, totalCoins, visit } from './store';

const awake = (...ids: ShopId[]) => Object.fromEntries(SHOPS.map(s => [s.id, ids.includes(s.id)])) as Record<ShopId, boolean>;

describe('savings', () => {
  it.each([
    [['shengsiong', 'giant'], '−$6.40', '$45.55', 'Rice Kopi Milk Eggs Kitchen towel'],
    [['shengsiong'], '−$4.20', '$47.75', 'Rice Kopi Milk'],
    [['giant'], '−$2.20', '$49.75', 'Eggs Kitchen towel'],
    [['fairprice', 'coldstorage', 'donki'], '−$0.00', '$51.95', ''],
    [SHOPS.map(s => s.id), '−$6.40', '$45.55', 'Rice Kopi Milk Eggs Kitchen towel'],
  ])('with %j awake', (ids, saving, couldPay, names) => {
    const result = compare(SAMPLE_RECEIPT, awake(...(ids as ShopId[])));
    expect([less(result.saving), dollars(result.couldPay), result.cheaper.map(c => c.item.name).join(' ')]).toEqual([saving, couldPay, names]);
  });

  it('gives 23 coins for the sample receipt', () => expect(coinsFor(SAMPLE_RECEIPT)).toBe(23));
});

describe('state', () => {
  const now = new Date(2026, 11, 25, 9);

  it('starts with 120 coins from eight receipts', () => {
    expect(totalCoins(firstState())).toBe(120);
    expect(firstState().receipts).toHaveLength(8);
  });

  it('adds the coins of a receipt once, and again for a new photo', () => {
    const once = earn(snap(firstState(), now));
    expect(totalCoins(once)).toBe(143);
    expect(earn(once)).toBe(once);
    expect(shortDate(once.receipts[0]!.date)).toBe('25 Dec');
    expect(totalCoins(earn(snap(once, now)))).toBe(166);
  });

  it('reads back what it kept, and starts fresh from anything damaged', () => {
    const kept = visit(earn(snap(firstState(), now)), 'donki');
    expect(parse(JSON.stringify(kept))).toEqual(kept);
    for (const bad of [null, '', '{', '{}', '[]', JSON.stringify({ ...kept, awake: {} }), JSON.stringify({ ...kept, receipts: [{}] })]) {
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
