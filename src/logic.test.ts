import { describe, expect, it } from 'vitest';
import { keyOf, partOf, receiptFrom, type Answer } from './answer';
import { CoinPile, COIN, STILL } from './coinPhysics';
import { pictureFor, RECEIPT_IDS, RECEIPTS, SHOPS, tipsFor, type ReceiptId, type ShopId } from './data';
import { isFree, nudge, road, settle, SHOP, spotsFor, toShare, type Spots } from './map';
import { fitName, oneLine, placeName, start, twoLines } from './names';
import { amount, biggestFirst, coinsFor, compare, dollars, howFar, less, money, priceOf, question, savingOf, type Result } from './savings';
import {
  coinsForShelf, earnShelf, visitNow, visitShop,
  answer, askOnce, earnedCoins, bringBack, chooseAnimal, deleteAccount, deleteReceipt, earn, earned, firstState, moreShops, mustAsk, nameTaken, newest, newShopper, newTester, parse, putInView, readBelongings, rebase, belongings, renameShop, repeated, seen, seenShop, setPlaces,
  shortDate, shouldAsk, signIn, signOut, SLOTS, snap, snapReal, takeOff, toggleLike, unlockGame, keepScore, pack, toggleListed, totalCoins, tripReceipt, tripResult, unlock, type Like, type State,
} from './store';
import { sampleResult, sampleShelf } from './shelf';
import places from './places.json';
import { lineOf, LONGEST_LINE, readLine } from './shopLine';
import { asPrinted, nextLine, spellOut, suggest } from './suggest';

const ALL = SHOPS.map(s => s.id);
const names = (result: Result) => result.items.map(i => i.id).join(' ');

it('writes amounts from a thousand on with a comma', () => {
  expect([0, 640, 99_999, 100_000, 246_000, 123_456_789].map(amount)).toEqual(['0.00', '6.40', '999.99', '1,000.00', '2,460.00', '1,234,567.89']);
});

describe('savings', () => {
  it.each([
    [[], '−$1.95', 'rice eggs kopi milk towel'],
    [['giant'], '−$1.35', 'rice kopi milk'],
    [['shengsiong'], '−$0.60', 'eggs towel'],
    [['shengsiong', 'giant'], '−$0.00', ''],
  ])('with %j taken off the map', (off, saving, items) => {
    const result = compare(RECEIPTS.fairprice, off as ShopId[]);
    expect([less(savingOf(result)), names(result)]).toEqual([saving, items]);
  });

  // As in docs/more-receipts.md and docs/shops-i-visited.md
  it.each([
    ['fairprice', 8, 23, '$51.95', '−$1.95', 'rice eggs kopi milk towel'],
    ['shengsiong', 3, 6, '$14.65', '−$0.25', 'apples'],
    ['giant', 17, 47, '$107.95', '−$4.70', 'rice rolls chicken oil apples milk soy yogurt kopi noodles cheese carrots bread'],
    ['coldstorage', 6, 12, '$40.35', '−$3.95', 'chicken detergent oil cheese apples tofu'],
    ['ustars', 4, 10, '$17.55', '−$1.15', 'kopi noodles bread'],
    ['donki', 6, 15, '$35.70', '−$1.30', 'towel noodles rolls'],
  ] as const)('adds up the %s receipt', (id, items, coins, paid, saving, found) => {
    const result = compare(RECEIPTS[id], []);
    expect([RECEIPTS[id].items.length, coinsFor(RECEIPTS[id])]).toEqual([items, coins]);
    expect([dollars(result.paid), less(savingOf(result)), names(result)]).toEqual([paid, saving, found]);
  });

  // As in docs/when-unsure.md
  it('leaves out an unclear item until the shopper is sure, and never counts an old price', () => {
    const look = (sure: boolean, off: ShopId[]) => {
      const result = compare(RECEIPTS.donki, off, sure);
      return [less(savingOf(result)), result.rest.map(i => `${i.id} ${i.paid}${i.old ? ` ${i.old.price} ${i.old.shop} ${i.old.seen}` : ''}`).join()];
    };
    const tea = 'tea 590 560 giant 2026-11-03';
    expect(look(true, [])).toEqual(['−$1.80', `${tea},mochi 480`]);
    expect(look(false, [])).toEqual(['−$1.30', `${tea},mochi 480,milk 720`]);
    expect(look(true, ['fairprice', 'shengsiong', 'coldstorage'])[0]).toBe('−$0.80');
    expect(look(false, ['fairprice', 'shengsiong', 'coldstorage'])[0]).toBe('−$0.65');
    expect(look(true, ['giant'])[1]).toContain('tea 590,mochi 480');
  });

  it('has everything on a receipt once, and it adds up to the bill', () => {
    const off: ShopId[][] = [[], ['shengsiong'], ['fairprice', 'giant'], ALL];
    const results = RECEIPT_IDS.flatMap(id => off.flatMap(o => [true, false].map(sure => ({ ids: RECEIPTS[id].items.map(i => i.id), result: compare(RECEIPTS[id], o, sure) }))));
    for (const { ids, result } of results) {
      const all = [...result.items, ...result.rest];
      expect(all.map(i => i.id).sort()).toEqual([...ids].sort());
      expect(all.reduce((sum, i) => sum + i.paid, 0)).toBe(result.paid);
      expect(result.rest.map(i => i.id)).toEqual(ids.filter(id => result.rest.some(i => i.id === id)));
    }
  });

  it('saves between 10 cents and $1 on every item', () => {
    for (const id of RECEIPT_IDS) for (const i of compare(RECEIPTS[id], [], true).items) expect(i.paid - i.price >= 10 && i.paid - i.price <= 100, `${id} ${i.id}`).toBe(true);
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
    const [eggs, rice, milk] = tipsFor([]);
    expect(eggs!.say).toContain(dollars(at('giant', 'eggs')));
    expect(rice!.say).toContain(`${at('fairprice', 'rice') - at('shengsiong', 'rice')}¢`);
    expect(milk!.sub).toContain(`${at('fairprice', 'milk') - at('shengsiong', 'milk')}¢`);
    expect(tipsFor(['shengsiong', 'giant'])[0]!.say).toContain(dollars(at('fairprice', 'apples')));
  });

  it('never gives a tip about a shop that was taken off', () => {
    const said = (...off: ShopId[]) => tipsFor(off).map(t => t.grocery).join();
    expect(said()).toBe('eggs,rice,milk');
    expect(said('giant')).toBe('rice,milk');
    expect(said('fairprice')).toBe('eggs,rice');
    expect(said('giant', 'shengsiong')).toBe('apples');
    expect(said('giant', 'shengsiong', 'fairprice')).toBe('');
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

  it('says what the photo earned, and nothing for a repeat', () => {
    const photo = snap(firstState(), now);
    const first = earn(photo);
    expect([earned(firstState()), earned(photo), earned(first), earned(snap(first, now))]).toEqual([undefined, 23, 23, undefined]);
  });

  it('has the whole of each receipt from the start', () => {
    // As in docs/open-a-receipt.md: 1 coin for each item and 3 for each new price
    expect(firstState().receipts.map(r => dollars(r.result.paid))).toEqual(['$60.75', '$57.25', '$56.80', '$27.55', '$36.50', '$31.65', '$16.05', '$25.20']);
    const newPrices = [6, 4, 5, 2, 1, 3, 1, 2];
    expect(firstState().receipts.map(({ result, coins }) => coins - result.items.length - result.rest.length)).toEqual(newPrices.map(n => n * 3));
  });

  it('adds the rest to receipts sent in the versions before', () => {
    const own = send(firstState(), 'donki').receipts[0]!;
    const { rest, ...cheaper } = own.result;
    const tea = { id: 'tea', shop: 'giant', paid: 590, price: 560, seen: '2026-11-03' };
    const kept = (receipt: object, result: object) => parse(JSON.stringify({ ...firstState(), receipts: [{ ...receipt, result }] })).receipts[0]!.result;
    expect(kept(own, { ...cheaper, items: [...cheaper.items, tea] })).toEqual(own.result);
    // The prices were others before, and the rest still adds up to the bill of that day. Every shop but one was off the map.
    for (const [id, paid, items] of [
      ['giant', 10845, [{ id: 'eggs', shop: 'fairprice', paid: 750, price: 700 }]], ['coldstorage', 4750, []], ['ustars', 1860, []], ['donki', 3690, [{ ...tea, price: 490 }]],
      ['shengsiong', 1375, []], ['fairprice', 5195, []],
    ] as const) {
      const result = kept({ ...own, shop: id, receipt: id }, { paid, items });
      const all = [...result.items, ...result.rest];
      expect(all.length, id).toBe(RECEIPTS[id].items.length);
      expect(all.reduce((sum, i) => sum + i.paid, 0), id).toBe(paid);
    }
  });

  it('keeps the result of the day', () => {
    // As in docs/open-a-receipt.md
    expect(firstState().receipts.map(r => less(savingOf(r.result)))).toEqual(['−$1.90', '−$1.55', '−$0.60', '−$0.65', '−$2.40', '−$0.40', '−$0.35', '−$0.50']);
    const first = send(firstState(), 'donki');
    expect(savingOf(first.receipts[0]!.result)).toBe(130);
    const yes = answer(first, true);
    expect(savingOf(yes.receipts[0]!.result)).toBe(180);
    // Going back to the question after a shop was taken off
    expect(savingOf(answer(takeOff(yes, 'giant'), false).receipts[0]!.result)).toBe(130);
    const again = answer(snap(takeOff(yes, 'giant'), now), false);
    expect(savingOf(again.receipts[0]!.result)).toBe(180);
  });

  /** What the version before the map of visited shops kept. */
  const before = (state: State, asleep: ShopId[]) => {
    const { map, off, arrived, receipts, places, likes, animals, animal, games, spent, signedIn, asked, account, ...kept } = state;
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
    expect(read.receipts.map(r => savingOf(r.result))).toEqual([195, ...firstState().receipts.map(r => savingOf(r.result))]);
    expect(parse(JSON.stringify(read))).toEqual(read);
  });

  it('keeps the coins of someone who used the first version', () => {
    const { inView, nextPhoto, trip, ...old } = before(send(firstState(), 'fairprice'), ['coldstorage', 'donki']);
    const { receipt, sure, seen, ...oldTrip } = trip!;
    const read = parse(JSON.stringify({ ...old, receipts: old.receipts.map(({ receipt, ...r }) => r), trip: oldTrip }));
    expect(read).toMatchObject({ inView, nextPhoto, trip: { ...trip, seen: true } });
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

  it('gives the receipts from the start their new prices, and leaves the shopper\'s own as they were', () => {
    const kept = send(firstState(), 'fairprice');
    const old = (r: State['receipts'][number]) => ({ ...r, result: { paid: 5195, items: [{ id: 'rice', shop: 'shengsiong', paid: 1490, price: 1290 }] } });
    const read = parse(JSON.stringify({ ...kept, receipts: kept.receipts.map(old) }));
    expect(read.receipts.map(r => savingOf(r.result))).toEqual([200, ...firstState().receipts.map(r => savingOf(r.result))]);
  });

  const milk: Like = { id: 'milk', shop: 'shengsiong', price: 670 };
  const eggs: Like = { id: 'eggs', shop: 'giant', price: 850 };

  it('keeps one like for a product, newest first', () => {
    const both = toggleLike(toggleLike(firstState(), milk), eggs);
    expect(both.likes).toEqual([eggs, milk]);
    expect(toggleLike(both, { ...milk, price: 1 }).likes).toEqual([eggs]);
    // On the list it can be taken back, and then has its old place again
    const without = toggleListed(both, both.likes, eggs);
    expect(without.likes).toEqual([milk]);
    expect(toggleListed(without, both.likes, eggs).likes).toEqual([eggs, milk]);
    // Before, there was one for each shop
    const more = JSON.stringify({ ...both, likes: [eggs, milk, { ...eggs, shop: 'ustars', price: 835 }], account: { ...belongings(both), likes: [milk, milk] } });
    expect([parse(more).likes, parse(more).account!.likes]).toEqual([[eggs, milk], [milk]]);
  });

  it('takes coins for an animal once, and only when there are enough', () => {
    const cat = unlock(firstState(), 'cat');
    expect([totalCoins(cat), cat.animal, cat.receipts.length]).toEqual([60, 'cat', 8]);
    expect(unlock(cat, 'cat')).toBe(cat);
    expect(unlock(cat, 'rabbit')).toBe(cat);
    expect(chooseAnimal(cat, 'panda')).toBe(cat);
    expect(chooseAnimal(cat, 'dog')).toMatchObject({ animal: 'dog', animals: ['cat'] });
    expect(totalCoins(send(cat, 'fairprice'))).toBe(83);
  });

  it('takes coins for a game once, keeps its best score, and gives no coins for it', () => {
    const ball = unlockGame(firstState(), 'catch');
    expect([totalCoins(ball), ball.games, ball.animal]).toEqual([90, { catch: 0 }, 'dog']);
    expect(unlockGame(ball, 'catch')).toBe(ball);
    const both = unlockGame(ball, 'tower');
    expect([totalCoins(both), both.games]).toEqual([10, { catch: 0, tower: 0 }]);
    expect(unlockGame(unlock(firstState(), 'cat'), 'tower').games).toEqual({});
    const best = keepScore(keepScore(both, 'tower', 12), 'tower', 7);
    expect([best.games, totalCoins(best)]).toEqual([{ catch: 0, tower: 12 }, 10]);
    expect(keepScore(ball, 'tower', 12)).toBe(ball);
    expect(parse(JSON.stringify(best))).toEqual(best);
  });

  it('keeps games with the account, and pays once for one unlocked twice', () => {
    const mine = keepScore(unlockGame(firstState(), 'catch'), 'catch', 20);
    const out = signOut(mine);
    expect([out.games, signIn(out).games, totalCoins(signIn(out))]).toEqual([{}, { catch: 20 }, 90]);
    const phone = keepScore(unlockGame(send(send(out, 'fairprice'), 'giant'), 'catch'), 'catch', 31);
    expect([signIn(phone).games, signIn(phone).spent]).toEqual([{ catch: 31 }, 30]);
  });

  it('keeps later games apart, so that the version before them stays whole and gives their coins back', () => {
    const rich = { ...unlockGame(firstState(), 'catch'), spent: 30, receipts: firstState().receipts.map((r, i) => ({ ...r, coins: i ? 0 : 300 })) };
    const mine = keepScore(unlockGame(unlockGame(rich, 'chop'), 'durians'), 'durians', 3);
    const kept = JSON.parse(JSON.stringify(pack(mine)));
    expect([kept.games, kept.spent, kept.laterGames]).toEqual([{ catch: 0 }, 30, { chop: 0, durians: 3 }]);
    expect(parse(JSON.stringify(kept))).toEqual(mine);
    expect(pack(rich)).toBe(rich);
    // The account of the earlier version forgets them, and its coins were never gone
    const { laterGames, ...dropped } = kept;
    expect([laterGames !== undefined, totalCoins(parse(JSON.stringify(dropped))) - totalCoins(mine)]).toEqual([true, 250]);
    // A tab of that version keeps them but can spend the coins again. Then the jar is empty, and nothing is lost
    const all = earnedCoins(mine);
    const spent = parse(JSON.stringify({ ...kept, games: { catch: 0, tower: 0 }, spent: all }));
    expect([spent.games.durians, totalCoins(spent)]).toEqual([3, 0]);
    // A game from an even later version, or a damaged score, is left out
    expect(parse(JSON.stringify({ ...kept, laterGames: { chess: 1, chop: -1, durians: 2 } })).games).toEqual({ catch: 0, durians: 2 });
    expect(readBelongings(kept)?.games).toEqual(mine.games);
  });

  it('gives the coins back when a version without games saved after one was unlocked', () => {
    const { games, ...older } = unlockGame(unlock(firstState(), 'cat'), 'catch');
    const back = parse(JSON.stringify(older));
    expect([games, back.games, back.animals, totalCoins(back)]).toEqual([{ catch: 0 }, {}, ['cat'], 60]);
  });

  it('offers to sign in once, after the first receipt', () => {
    expect([shouldAsk(newShopper()), shouldAsk(send(firstState(), 'fairprice'))]).toEqual([false, false]);
    const first = send(newShopper(), 'fairprice');
    expect(shouldAsk(first)).toBe(true);
    expect(shouldAsk(send(askOnce(first), 'giant'))).toBe(false);
  });

  it('starts again after signing out, and brings everything back', () => {
    const mine = takeOff(toggleLike(unlock(send(firstState(), 'fairprice'), 'cat'), milk), 'giant');
    const out = signOut(mine);
    expect(out).toEqual({ ...newShopper(), account: expect.anything() });
    expect(signIn(out)).toEqual({ ...mine, trip: null });
    expect(parse(JSON.stringify(out))).toEqual(out);
    expect(signIn(deleteAccount())).toEqual({ ...newShopper(), signedIn: true, asked: true });
  });

  it('keeps both when the phone has new receipts by then, and counts each receipt once', () => {
    const mine = takeOff(send(firstState(), 'fairprice'), 'giant');
    let phone = send(send(send(signOut(mine), 'fairprice'), 'giant'), 'donki');
    phone = takeOff(toggleLike(phone, milk), 'fairprice');
    const both = signIn(phone);
    expect(both.receipts.map(r => r.receipt ?? 'sample').slice(0, 4)).toEqual(['donki', 'giant', 'fairprice', 'sample']);
    expect(totalCoins(both)).toBe(143 + 47 + 15);
    expect([both.map, both.off, both.arrived]).toEqual([['shengsiong', 'coldstorage', 'donki'], ['fairprice', 'giant'], ['donki']]);
    expect(both.likes).toEqual([milk]);
    expect(parse(JSON.stringify(both))).toEqual(both);
  });

  it('pays once for an animal unlocked twice, and never has less than no coins', () => {
    const rich = (state: State) => send(send(send(state, 'fairprice'), 'giant'), 'coldstorage'); // 82 coins
    const first = signOut(unlock(rich(newShopper()), 'cat'));
    expect(totalCoins(signIn(unlock(rich(first), 'cat')))).toBe(22);
    const more = signIn(unlock(send(rich(first), 'ustars'), 'rabbit'));
    expect([totalCoins(more), more.animals, more.animal]).toEqual([0, ['cat', 'rabbit'], 'rabbit']);
    expect(parse(JSON.stringify(more))).toEqual(more);
    expect(totalCoins(send(more, 'donki'))).toBe(15);
  });

  const drop = (state: State, receipt: string) => deleteReceipt(state, state.receipts.find(r => r.receipt === receipt)!.id);

  it('deletes one receipt and keeps its coins and the likes', () => {
    const mine = unlock(send(toggleLike(firstState(), milk), 'fairprice'), 'rabbit');
    const less = drop(mine, 'fairprice');
    expect([less.receipts.length, totalCoins(less), less.likes, less.trip]).toEqual([8, 53, [milk], null]);
    expect(less.map).toEqual(mine.map);
    expect(parse(JSON.stringify(less))).toEqual(less);
    expect(deleteReceipt(less, 'nothing')).toBe(less);
    // Every receipt from the start, and still the coins to pay for the rabbit
    const none = less.receipts.reduce((state, r) => deleteReceipt(state, r.id), less);
    expect([none.receipts, none.map, totalCoins(none)]).toEqual([[], [], 53]);
    expect(parse(JSON.stringify(none))).toEqual(none);
  });

  it('saves a deleted receipt again without coins, however often', () => {
    let state = send(firstState(), 'donki');
    state = answer(state, true);
    for (let i = 0; i < 3; i++) {
      state = drop(state, 'donki');
      expect([totalCoins(state), state.receipts.length, state.map.includes('donki')]).toEqual([135, 8, false]);
      const photo = snap(putInView(state, 'donki'), now);
      expect([repeated(photo), mustAsk(photo)]).toEqual([undefined, true]); // Read afresh, so it asks again
      state = earn(photo);
      expect([totalCoins(state), earned(state), state.receipts.length, state.map.at(-1)]).toEqual([135, undefined, 9, 'donki']);
      expect(earn(state)).toBe(state);
      expect(totalCoins(send(state, 'donki'))).toBe(135);
    }
  });

  it('does not save a deleted receipt by going back to its list', () => {
    const listed = seen(send(firstState(), 'giant'));
    expect(drop(listed, 'giant').trip).toBeNull();
    const again = seen(send(listed, 'giant')); // A repeat has another id
    expect(drop(again, 'giant').trip).toBeNull();
    expect(drop(seen(send(listed, 'fairprice')), 'giant').trip).not.toBeNull();
  });

  it('forgets a shop with its only receipt, also one that was taken off', () => {
    const only = (state: State) => deleteReceipt(state, state.receipts.find(r => r.shop === 'coldstorage')!.id);
    const gone = only(firstState());
    expect([gone.map, gone.off, moreShops(gone)]).toEqual([['fairprice', 'shengsiong', 'giant'], [], []]);
    const off = only(takeOff(firstState(), 'coldstorage'));
    expect([off.off, moreShops(off)]).toEqual([[], []]);
    const back = send(off, 'coldstorage');
    expect([back.map.at(-1), back.arrived, back.places.coldstorage]).toEqual(['coldstorage', ['coldstorage'], SLOTS[3]]);
  });

  it('knows deleted receipts after signing out and in', () => {
    const mine = send(firstState(), 'ustars'); // 130 coins
    // Deleted before signing out: it stays away, and is saved again without coins twice
    const out = signOut(drop(mine, 'ustars'));
    expect([signIn(out).receipts.length, totalCoins(signIn(out))]).toEqual([8, 130]);
    const snapped = signIn(send(out, 'ustars'));
    expect([snapped.receipts.length, totalCoins(snapped), snapped.map.includes('ustars')]).toEqual([9, 130, true]);
    expect(totalCoins(drop(snapped, 'ustars'))).toBe(130);
    // Deleted on the phone meanwhile: the account does not bring it back
    const phone = signIn(drop(send(signOut(mine), 'ustars'), 'ustars'));
    expect([phone.receipts.length, totalCoins(phone), phone.map.includes('ustars')]).toEqual([8, 130, false]);
    expect(parse(JSON.stringify(phone))).toEqual(phone);
    expect(totalCoins(send(phone, 'ustars'))).toBe(130);
    // "Delete account" clears the notes too
    expect(totalCoins(send(deleteAccount(), 'ustars'))).toBe(10);
  });

  it('knows Mei and a new shopper from the version before', () => {
    const old = ({ deleted, likes, animals, animal, games, spent, signedIn, asked, account, ...kept }: State) => parse(JSON.stringify(kept));
    const mei = send(firstState(), 'fairprice');
    expect(old(mei)).toEqual(mei);
    expect(old(newShopper())).toEqual(newShopper());
    // Someone who had a first receipt already is not asked any more
    expect(old(send(newShopper(), 'fairprice'))).toMatchObject({ signedIn: false, asked: true });
  });

  it('reads back what it kept, and starts fresh from anything damaged', () => {
    const kept = takeOff(send(firstState(), 'donki'), 'giant');
    expect(parse(JSON.stringify(kept))).toEqual(kept);
    expect(parse(JSON.stringify(newShopper()))).toEqual(newShopper());
    const damaged = [
      { map: {} }, { map: ALL }, { off: ['corner shop'] }, { places: { giant: {} } }, { receipts: [{}] }, { deleted: [{}] }, { deleted: [{ shop: 'giant', coins: -1 }] }, { receipts: [{ ...kept.receipts[0], receipt: 'corner shop' }] },
      { receipts: [{ ...kept.receipts[0], result: { paid: 1, items: [{ id: 'gold' }], rest: [] } }] }, { receipts: [{ ...kept.receipts[0], result: { paid: 1, items: [], rest: [{ id: 'gold' }] } }] }, { likes: [{ id: 'gold' }] }, { animals: ['unicorn'] }, { animal: 'cat' }, { games: { chess: 0 } }, { games: { catch: -1 } }, { spent: 500 }, { signedIn: 1 }, { account: {} },
      { inView: 'corner shop' }, { nextPhoto: 'upside down' },
    ];
    for (const bad of [null, '', '{', '{}', '[]', ...damaged.map(d => JSON.stringify({ ...kept, ...d }))]) expect(parse(bad), String(bad).slice(0, 80)).toEqual(firstState());
  });
});

describe('a shelf', () => {
  const HOUR = 3_600_000;
  it('gives a coin for each price, 20 at most, and a sample shelf only once', () => {
    expect([0, 1, 18, 20, 30].map(coinsForShelf)).toEqual([0, 1, 18, 20, 20]);
    const once = earnShelf(newShopper(), 18, 'sample giant food 1');
    expect(totalCoins(once)).toBe(18);
    expect(earnShelf(once, 18, 'sample giant food 1')).toBe(once);
    const phone = earnShelf(earnShelf(newTester(), 5), 7);
    expect([totalCoins(phone), Object.keys(phone.shelves)]).toEqual([12, [phone.phone]]);
    expect(earnShelf(newTester(), 0)).toEqual(newTester());
    expect(parse(JSON.stringify(phone), true)).toEqual(phone);
  });
  it('joins two phones without losing a coin or counting one twice', () => {
    const one = earnShelf({ ...newTester(), phone: 'one' }, 5);
    const two = { ...earnShelf({ ...newTester(), phone: 'two' }, 7), account: belongings(one) };
    const both = signIn(two);
    expect([both.shelves, totalCoins(both)]).toEqual([{ one: 5, two: 7 }, 12]);
    // The first phone has 3 more by now, and joins again
    const more = signIn({ ...earnShelf(one, 3), account: belongings(both) });
    expect([more.shelves, totalCoins(more)]).toEqual([{ one: 8, two: 7 }, 15]);
  });
  it('still opens when an older page dropped the coins of shelves that were spent', () => {
    const rich = unlock(earnShelf(newShopper(), 90, 'sample giant food 1'), 'cat');
    expect(rich.spent).toBeGreaterThan(0);
    const { shelves: _, ...older } = rich;
    const opened = parse(JSON.stringify(older));
    expect([opened.animals.includes('cat'), totalCoins(opened), opened.shelves]).toEqual([true, 0, {}]);
  });
  it('remembers the shop for an hour', () => {
    const state = visitShop(visitShop(newTester(), 'Giant at Suntec City', 1000), 'Popular at Bedok Mall', 2000);
    expect(visitNow(state, 2000 + HOUR - 1)?.line).toBe('Popular at Bedok Mall');
    expect(visitNow(state, 2000 + HOUR)).toBeUndefined();
    expect(visitShop(state, 'giant at suntec city', 3000).visit!.lines).toEqual(['giant at suntec city', 'Popular at Bedok Mall']);
    expect(parse(JSON.stringify(state), true)).toEqual(state);
  });
  it('keeps the sample shelf that was snapped, whichever shop follows', () => {
    const { name } = sampleShelf('', newShopper());
    expect(sampleResult('Popular at Bedok Mall', newShopper(), name).name).toBe(`sample popularatbedokmall ${name}`);
  });
  it('shows no picture twice on a sample shelf', () => {
    for (const line of ['Giant', 'Popular at Bedok Mall']) {
      const first = sampleShelf(line, newShopper());
      const second = sampleShelf(line, earnShelf(newShopper(), 1, sampleResult(line, newShopper()).name));
      expect([first.goods.length, second.goods.length, second.name === first.name]).toEqual([18, 15, false]);
      for (const { goods } of [first, second]) expect(new Set(goods.map(g => g.picture)).size).toBe(goods.length);
    }
  });
  it('tells the shop from its place', () => {
    const chains = SHOPS.map(s => s.name);
    const read = (line: string) => Object.values(readLine(line, chains)).join(' | ');
    expect(['Popular bookstore at Bedok Mall', 'Popular, Bedok Mall', 'Giant Suntec City', 'NTUC FairPrice', 'sheng siong supermarket bedok', 'Giantess Books', 'Popular', '@ home'].map(read)).toEqual([
      'Popular bookstore | Bedok Mall', 'Popular | Bedok Mall', 'Giant | Suntec City', 'FairPrice | ', 'Sheng Siong | bedok', 'Giantess Books | ', 'Popular | ', '@ home | ',
    ]);
    for (const line of ['Popular at Bedok Mall', 'FairPrice']) expect(lineOf(readLine(line, chains))).toBe(line);
  });
});

describe('suggestions for the shop and the place', () => {
  const known = ['Giant at Suntec City', 'Corner Minimart at Blk 12', 'Popular at Bedok Mall', 'FairPrice', 'Corner Minimart'];
  const rows = (line: string, rubbing = false) => suggest(line, known, rubbing).options.map(o => o.text);
  const next = (line: string) => nextLine(line, known, suggest(line, known).full);

  it('shows nothing before the first letter of the shop and of the place', () => {
    for (const line of ['', ' ', 'Giant at ', 'Giant ', 'Giant a', 'Giant at', '.', '-', '(', '...', '&', 'Giant at .', 'Giant at -', 'pop at (']) expect([line, suggest(line, known)]).toEqual([line, { options: [], rest: '', full: '' }]);
  });
  it('completes the shop, and then the place', () => {
    expect(suggest('pop', known)).toMatchObject({ rest: 'ular Bookstore', full: 'Popular Bookstore at ' });
    expect(next('pop')).toEqual({ line: 'Popular Bookstore at ', done: false });
    expect(rows('gi')).toEqual(['Giant', 'Giant at Suntec City']);
    expect(rows('Giant at be')).toContain('Bedok Mall');
    expect(next('Giant at jurong po')).toEqual({ line: 'Giant at Jurong Point', done: true });
    expect(next('Giant ang mo kio avenue 3')).toEqual({ line: 'Giant at Ang Mo Kio Avenue 3', done: true });
    expect(rows('corner')).toEqual(['Corner Minimart', 'Corner Minimart at Blk 12']);
    expect(rows('Corner Minimart at bl')[0]).toBe('Blk 12');
  });
  it('puts the places where the chain has a shop first', () => {
    expect(rows('Popular Bookstore at ju')[0]).toBe('Jurong Point');
    expect(rows('Popular Bookstore at b')[0]).toBe('Bedok Mall');
  });
  it('gets every chain to its place', () => {
    for (const name of places.shops) expect(next(name)).toEqual({ line: `${name} at `, done: false });
    expect(next('FairPrice at ')).toEqual({ line: 'FairPrice', done: true });
    expect(rows('ntuc').slice(0, 3)).toEqual(['FairPrice', 'FairPrice Finest', 'FairPrice Xtra']);
    expect(rows('fairprice f')).toEqual(['FairPrice Finest']);
  });
  it('leaves alone what somebody types in full', () => {
    expect(next('Ah Seng Provision at Blk 5')).toEqual({ line: 'Ah Seng Provision at Blk 5', done: true });
    expect(next('Ah Seng Provision')).toEqual({ line: 'Ah Seng Provision', done: true });
    expect(next('Giant at bedok')).toEqual({ line: 'Giant at Bedok', done: true });
    expect(suggest('gian', known, true)).toMatchObject({ rest: '', full: '' });
    for (const line of ['Sheng Siong Supermarket', 'Guardian Pharmacy', 'Giant Hypermarket', 'Courts Megastore', 'Uni ']) expect(next(line)).toEqual({ line: line.trim(), done: true });
    expect(['Giant at', 'giant  at ', 'pop at'].map(line => next(line).line)).toEqual(['Giant', 'Giant', 'Popular Bookstore']);
  });
  it('takes every sign, and every name letter by letter', () => {
    for (const sign of '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~’é中 ') for (const line of [sign, `a${sign}`, `Giant at ${sign}`, `Giant at a${sign}`]) expect(() => next(line)).not.toThrow();
    const { shops, places: malls, streets } = places;
    for (const name of shops) for (let i = 1; i <= name.length; i++) expect([name.slice(0, i), rows(name.slice(0, i)).length > 0]).toEqual([name.slice(0, i), true]);
    for (const name of [...malls, ...streets].filter(name => /[^A-Za-z0-9 ]/.test(name))) for (let i = 1; i < name.length; i++) expect([name.slice(0, i), rows(`Giant at ${name.slice(0, i)}`).length > 0]).toEqual([name.slice(0, i), true]);
  });
  it('knows a shop that is typed with other signs and spaces', () => {
    expect(['fair price', 'fair pri', '7 eleven', '7eleven', 'mr. d', 'toysr', 'ntuc', 'ntuc fair', 'hm', 'h&'].map(line => [rows(line)[0], next(line).line])).toEqual([
      ['FairPrice', 'FairPrice at '], ['FairPrice', 'FairPrice at '], ['7-Eleven', '7-Eleven at '], ['7-Eleven', '7-Eleven at '], ['Mr DIY', 'Mr DIY at '],
      ['Toys R Us', 'Toys R Us at '], ['FairPrice', 'FairPrice at '], ['FairPrice', 'FairPrice at '], ['H&M', 'H&M at '], ['H&M', 'H&M at '],
    ]);
    expect(rows('Giant at people’s')[0]).toBe("People's Park Centre");
    expect(next('Giant at .')).toEqual({ line: 'Giant', done: true });
    expect(suggest("Giant at George'", known).rest).toBe('');
    expect(suggest('h&', known).rest).toBe('M');
    expect(suggest('fair pri', known).rest).toBe('ce');
  });
  it('spells the shop out after "at", when only one fits', () => {
    expect(['pop at ', 'fairprice at ', 'co at ', 'pop at b', 'zzz at ', 'pop '].map(line => spellOut(line, known))).toEqual(['Popular Bookstore at ', 'FairPrice at ', 'co at ', 'pop at b', 'zzz at ', 'pop ']);
  });
  it('sends Popular as its receipts print it', () => {
    expect(['Popular Bookstore at Bedok Mall', 'popular bookstore', 'Popular Bookstores', 'Giant'].map(asPrinted)).toEqual(['Popular at Bedok Mall', 'Popular', 'Popular Bookstores', 'Giant']);
  });
  it('has only names that fit, each one once', () => {
    const all = [...places.places, ...places.streets];
    expect(new Set(all.map(name => name.toLowerCase())).size).toBe(all.length);
    const longest = Math.max(...places.shops.map(name => name.length)) + 4 + Math.max(...all.map(name => name.length));
    expect(longest).toBeLessThanOrEqual(LONGEST_LINE);
    for (const [name, at] of Object.entries(places.branches)) expect([places.shops.includes(name), at.every(i => i < places.places.length)]).toEqual([true, true]);
  });
});

describe('a real receipt', () => {
  const item = (line: string, product: string | null, paid: number, more: Partial<Answer['items'][number]> = {}) =>
    ({ line, product, picture: null, quantity: 1, price: paid, paid, sure: product !== null, ...more });
  const now = (price: number) => ({ price, day: '2026-12-20' });
  const answer: Answer = {
    shop: 'Corner Minimart', day: '2026-12-26', total: 2500, newPrices: 2,
    items: [
      item('RICE', 'Rice 5kg', 1000, { picture: 'rice' }), item('NOODLES 2X', 'Noodles 5s', 600, { quantity: 2, price: 300 }),
      item('MILK', 'Milk 2L', 700, { sure: false, picture: 'milk' }), item('JAM', null, 200),
    ],
    prices: {
      'Rice 5kg': { Giant: now(900), 'Other Shop': now(950), 'Corner Minimart': now(1000) },
      'Noodles 5s': { 'Sheng Siong': now(280), Giant: { price: 100, day: '2026-10-01', old: true } },
      'Milk 2L': { FairPrice: now(650) },
    },
  };
  const later = new Date('2026-12-27T10:00:00');
  const sent = (state = newTester(), what = answer) => earn(snapReal(state, later, what));

  it('is compared like a sample, for as many as were bought', () => {
    const { paid, items, rest } = compare(receiptFrom(answer), []);
    expect(paid).toBe(2500);
    expect(items).toEqual([
      { id: 'Rice 5kg', name: 'Rice 5kg', printed: 'RICE', picture: 'rice', shop: 'giant', paid: 1000, price: 900 },
      { id: 'Noodles 5s', name: 'Noodles 5s', printed: 'NOODLES 2X', quantity: 2, shop: 'shengsiong', paid: 600, price: 560 },
    ]);
    expect(rest.map(r => r.name)).toEqual(['MILK', 'JAM']);
    expect(compare(receiptFrom(answer), ['giant']).items[0]!.shop).toBe('Other Shop');
  });

  it('keeps a picture for an unsure line and recognises older lines without one', () => {
    const reload = (what: Answer) => tripResult(parse(JSON.stringify(sent(newTester(), what)), true));
    const drawn = reload({ ...answer, items: [...answer.items.slice(0, 3), item('JAM', null, 200, { picture: 'jam' })] });
    expect(drawn.rest.map(pictureFor)).toEqual(['milk', 'jam']);
    const older = reload({ ...answer, items: answer.items.map(i => ({ ...i, picture: null })) });
    expect(older.rest.map(pictureFor)).toEqual(['milk', 'jam']);
    expect(older.rest.map(i => i.name)).toEqual(['MILK', 'JAM']);
    expect(savingOf(older)).toBe(savingOf(drawn));
  });

  it('keeps everything when a page that was open before a new drawing meets it', () => {
    const state = sent(newTester(), { ...answer, items: [...answer.items.slice(0, 3), item('JAM', null, 200, { picture: 'from-a-later-version' as 'jam' })] });
    const opened = parse(JSON.stringify(state), true);
    expect(opened).toEqual(state);
    expect(tripResult(opened).rest.map(pictureFor)).toEqual(['milk', 'jam']);
  });

  it('A10 shows missing food pictures on new and saved receipts without changing what was read', () => {
    const lines = ['炒面 - 加蛋', 'Rice noodles', 'Fish with rice - no egg', '1 鸡饭', 'Fried rice', '加蛋', '- Add egg',
      '柠檬茶', 'Iced tea', 'Apple juice', 'Canned drink', '汽水', 'Steamer', 'Plastic bag', 'Tea towel', '加蛋 Add Egg +1.00', 'Tea'];
    const meal = { ...answer, items: lines.map(line => item(line, null, 100)), total: lines.length * 100, newPrices: 0 };
    meal.items.at(-1)!.picture = 'drinks';
    const saved = sent(newTester(), meal);
    const opened = parse(JSON.stringify(saved), true).receipts[0]!.result;
    for (const result of [tripResult(saved), opened]) {
      expect(result.rest.map(pictureFor)).toEqual(['noodles', 'noodles', 'meals', 'meals', 'rice', 'eggs', 'eggs',
        'tea', 'tea', 'drinks', 'drinks', 'drinks', undefined, undefined, undefined, 'eggs', 'drinks']);
      expect(result.rest.map(i => i.name)).toEqual(lines);
      expect(result.paid).toBe(meal.total);
      expect(savingOf(result)).toBe(0);
    }
    expect(totalCoins(saved)).toBe(lines.length);
  });

  it('never asks: an item that is not sure is shown as printed', () => {
    const state = snapReal(newTester(), later, answer);
    expect(mustAsk(state)).toBe(false);
    expect(tripResult(state).rest.map(i => i.name)).toEqual(['MILK', 'JAM']);
  });

  it('takes the cheapest that is not far, and a far one only without another', () => {
    const away = (price: number, away: number) => ({ ...now(price), away });
    const rice = (prices: Answer['prices'][string], far: Answer['prices'][string]) => {
      const { items } = compare(receiptFrom({ ...answer, prices: { 'Rice 5kg': prices }, far: { 'Rice 5kg': far } }), ['fairprice']);
      return items.map(({ shop, price, away, far }) => [shop, price, away, far]);
    };
    expect(rice({ Giant: away(950, 600), 'Other Shop': now(960) }, { 'Sheng Siong': away(800, 18_000) })).toEqual([['giant', 950, 600, undefined]]);
    expect(rice({ Giant: away(1100, 600) }, { 'Sheng Siong': away(800, 18_000), Giant: away(790, 2100) })).toEqual([['giant', 790, 2100, true]]);
    // Not at a shop that is off the map
    expect(rice({}, { FairPrice: away(700, 3000) })).toEqual([]);
    expect(howFar({ away: 600 })).toBe('600 m away');
    expect(howFar({ away: 1000 })).toBe('1 km away');
    expect([2100, 9900, 18_400].map(away => howFar({ away, far: true }))).toEqual(['Far, 2.1 km', 'Far, 9.9 km', 'Far, 18 km']);
  });

  it('puts the biggest saving first, whatever the shop, and far ones after all others', () => {
    const found = (id: string, shop: ShopId, saving: number, far?: true) => ({ id, name: id, shop, paid: 1000, price: 1000 - saving, ...(far && { far }) });
    const kept = [found('a', 'fairprice', 20), found('b', 'giant', 50), found('c', 'giant', 20), found('d', 'fairprice', 90, true), found('e', 'giant', 95, true)];
    expect(biggestFirst(kept).map(i => i.id).join('')).toBe('baced');
    expect(kept[0]!.id).toBe('a'); // What was kept stays as it was
  });

  it('keeps how far a shop was, and a receipt without a shop stays off the map', () => {
    const state = sent(newTester(), { ...answer, shop: null, prices: {}, far: { 'Rice 5kg': { Giant: { ...now(900), away: 3000 } } } });
    expect(state.receipts[0]).toMatchObject({ shop: 'Shop?', result: { items: [{ shop: 'giant', away: 3000, far: true }] } });
    expect([state.map, state.arrived, moreShops(state)]).toEqual([[], [], []]);
    expect(parse(JSON.stringify(state), true)).toEqual(state);
  });

  it('from abroad earns nothing and is not kept, also after a reload', () => {
    const abroad = { ...answer, foreign: 'RM', prices: {}, newPrices: 0 };
    const state = sent(newTester(), abroad);
    expect([state.receipts, earned(state), tripResult(state).foreign]).toEqual([[], undefined, 'RM']);
    expect(parse(JSON.stringify(state), true)).toEqual(state);
    expect(money(4560, 'RM')).toBe('RM 45.60');
    expect(money(4560, '')).toBe('45.60');
  });

  it('earns a coin for each item and 3 for each new price, once, also from another photo', () => {
    const state = sent();
    expect(totalCoins(state)).toBe(4 + 6);
    const again = { ...answer, newPrices: 0, items: [...answer.items].reverse().map(i => ({ ...i, line: `${i.line}.` })) };
    expect(keyOf(again)).toBe(keyOf(answer));
    expect(totalCoins(sent(state, again))).toBe(10);
    expect(earned(sent(state, again))).toBeUndefined();
    expect(sent(state, { ...answer, day: '2026-12-27' }).receipts).toHaveLength(2);
  });

  it('puts its shop on the map, also one without a drawing', () => {
    const state = sent();
    expect(state.map).toEqual(['Corner Minimart']);
    expect(moreShops(takeOff(state, 'Corner Minimart')).map(s => s.name)).toEqual(['Corner Minimart']);
  });

  it('says when no other price is known, and only then', () => {
    const nothing = { ...answer, prices: { 'Rice 5kg': { 'Corner Minimart': now(1000), Giant: { ...now(1), old: true as const } } } };
    expect(compare(receiptFrom(nothing), []).unknown).toBe(true);
    expect(compare(receiptFrom({ ...answer, prices: { 'Rice 5kg': { Giant: now(1100) } } }), []).unknown).toBeUndefined();
    expect(compare(receiptFrom(answer), []).unknown).toBeUndefined();
  });

  // The same receipt without its last two items, and with nothing to check them against
  const cut: Answer = { ...answer, cut: true, total: 1600, newPrices: 0, items: answer.items.slice(0, 2) };

  it('uses the printed day even on older saves and falls back to the first scan day', () => {
    for (const shop of ['FairPrice', 'Corner Minimart', null]) {
      const saved = sent(newTester(), { ...answer, shop });
      expect(saved.receipts[0]!.date).toBe('2026-12-26');
      expect(saved.receipts[0]!.dateSource).toBe('purchase');
      const older = { ...saved, receipts: [{ ...saved.receipts[0], date: '2026-12-27', dateSource: undefined }] };
      expect(parse(JSON.stringify(older), true)).toEqual(saved);
    }
    for (const day of [null, '2026-02-31', 'unreadable']) {
      const saved = sent(newTester(), { ...answer, day });
      expect(saved.receipts[0]!.date).toBe('2026-12-27');
      expect(saved.receipts[0]!.dateSource).toBe('upload');
      const older = { ...saved, receipts: [{ ...saved.receipts[0], dateSource: undefined }] };
      expect(parse(JSON.stringify(older), true)).toEqual(saved);
    }
  });

  it('keeps the best available day when a clearer photo replaces a cut-off one', () => {
    for (const first of [cut.day, null]) for (const second of [answer.day, null]) {
      const before = sent(newTester(), { ...cut, day: first });
      const whole = earn(snapReal(before, new Date('2026-12-28T10:00:00'), { ...answer, day: second }));
      expect(whole.receipts).toHaveLength(1);
      expect(whole.receipts[0]!.date).toBe(second ?? first ?? '2026-12-27');
      expect(whole.receipts[0]!.dateSource).toBe(second || first ? 'purchase' : 'upload');
      expect(parse(JSON.stringify(whole), true)).toEqual(whole);
    }
  });

  it('keeps an older replacement date without guessing its source', () => {
    const before = sent(newTester(), cut);
    const whole = earn(snapReal(before, new Date('2026-12-28T10:00:00'), { ...answer, day: null }));
    const older = { ...whole, receipts: [{ ...whole.receipts[0], dateSource: undefined }] };
    const restored = parse(JSON.stringify(older), true);
    expect(restored.receipts[0]!.date).toBe('2026-12-26');
    expect(restored.receipts[0]!.dateSource).toBeUndefined();
    expect(parse(JSON.stringify(restored), true)).toEqual(restored);
  });

  it('is part of a whole one when every price is on it, at the same shop on the same day', () => {
    const part = (now: Answer, before: Answer) => partOf(keyOf(now), keyOf(before), before.shop!);
    expect(part(answer, cut)).toBe('more');
    expect(part(cut, answer)).toBe('same');
    expect(part(cut, cut)).toBe('same');
    expect(part({ ...cut, items: answer.items.slice(0, 3) }, cut)).toBe('more');
    expect(part({ ...cut, items: answer.items.slice(1, 2) }, cut)).toBe('same');
    expect(part(answer, answer)).toBeUndefined();
    expect(part(answer, { ...cut, day: '2026-12-25' })).toBeUndefined();
    // The day can be cut off too
    expect(part(answer, { ...cut, day: null })).toBe('more');
    expect(part(answer, { ...cut, shop: 'Corner' })).toBeUndefined();
    const other = { ...answer, total: 700, items: answer.items.slice(2) };
    expect(part(other, cut)).toBeUndefined();
    // Two of the same price are not one of it
    expect(part(answer, { ...cut, items: [answer.items[0]!, answer.items[0]!] })).toBeUndefined();
  });

  it('that is cut off earns its items, and the whole one after it only what was missing', () => {
    const first = sent(newTester(), cut);
    expect([totalCoins(first), earned(first), tripResult(first).cut]).toEqual([2, 2, true]);
    const next = snapReal(first, new Date('2026-12-28T10:00:00'), answer);
    expect(repeated(next)).toBeUndefined();
    const whole = earn(next);
    expect(whole.receipts).toHaveLength(1);
    expect([totalCoins(whole), earned(whole), tripResult(whole).cut]).toEqual([10, 8, undefined]);
    // It hangs where the cut-off one was
    expect(whole.receipts[0]!.date).toBe(first.receipts[0]!.date);
    expect(parse(JSON.stringify(whole), true)).toEqual(whole);
    for (const again of [cut, answer]) {
      const repeat = sent(whole, again);
      expect([totalCoins(repeat), repeat.receipts.length, earned(repeat)]).toEqual([10, 1, undefined]);
    }
    expect(totalCoins(sent(first, cut))).toBe(2);
    expect(sent(first, { ...answer, total: 700, items: answer.items.slice(2) }).receipts).toHaveLength(2);
  });

  it('that was deleted earns only what it had not earned, from any part of it', () => {
    const drop = (state: State) => deleteReceipt(state, state.receipts[0]!.id);
    const bottom = { ...cut, items: answer.items.slice(3) };
    // The cut-off one earned 2, so the whole one adds 8
    const whole = sent(drop(sent(newTester(), cut)));
    expect([totalCoins(whole), earned(whole), whole.receipts.length]).toEqual([10, 8, 1]);
    // After that no part of it earns anything, in any order
    let state = drop(whole);
    for (const photo of [cut, bottom, answer, cut, answer]) {
      state = sent(state, photo);
      expect([totalCoins(state), earned(state)]).toEqual([10, undefined]);
      expect(parse(JSON.stringify(state), true)).toEqual(state);
    }
    while (state.receipts.length) state = drop(state);
    expect(totalCoins(sent(state))).toBe(10);
    expect(state.deleted).toHaveLength(1);
    // Another receipt from there still counts
    expect(totalCoins(sent(state, { ...answer, day: '2026-12-27' }))).toBe(20);
  });

  it('from a shop the shopper renamed joins that shop, and earns nothing twice', () => {
    const state = renameShop(sent(newTester(), cut), 'Corner Minimart', 'Near office');
    const whole = sent(state);
    expect([totalCoins(whole), whole.receipts.length, whole.map]).toEqual([10, 1, ['Corner Minimart']]);
    expect(earned(sent(whole))).toBeUndefined();
    const next = sent(whole, { ...answer, day: '2026-12-27' });
    expect([next.receipts.length, next.map, seenShop('Corner Minimart', next).name]).toEqual([2, ['Corner Minimart'], 'Near office']);
    expect(parse(JSON.stringify(next), true)).toEqual(next);
  });

  it('gives a like the price on the receipt with the latest day', () => {
    const on = (day: string, paid: number, cheaper?: number, quantity = 1, more = {}): Answer => ({
      ...answer, day, total: paid, items: [item('MILK', 'Milk 2L', paid, { quantity, price: paid / quantity })], prices: cheaper ? { 'Milk 2L': { Giant: now(cheaper) } } : {}, ...more,
    });
    const milk: Like = { id: 'Milk 2L', name: 'Milk 2L', shop: 'FairPrice', price: 1 };
    const shows = (state: State, like = milk) => [newest(state, like).price, newest(state, like).shop];
    let state = toggleLike(newTester(), milk);
    expect(shows(state)).toEqual([1, 'FairPrice']);
    state = sent(state, on('2026-12-20', 1400, undefined, 2));
    expect(shows(state)).toEqual([700, 'Corner Minimart']);
    state = sent(state, on('2026-12-22', 720, 650));
    expect(shows(state)).toEqual([650, 'giant']);
    // An old one from a drawer changes nothing, and of the same day the last one counts
    state = sent(state, on('2026-12-01', 500));
    expect(shows(state)).toEqual([650, 'giant']);
    state = sent(state, on('2026-12-22', 690, undefined, 1, { shop: 'Giant' }));
    expect(shows(state)).toEqual([690, 'giant']);
    // Without its receipts it keeps the last price it had
    while (state.receipts.length > 1) state = deleteReceipt(state, state.receipts[0]!.id);
    expect(shows(state)).toEqual([700, 'Corner Minimart']);
    state = deleteReceipt(state, state.receipts[0]!.id);
    expect([state.receipts, state.likes]).toEqual([[], [{ ...milk, shop: 'Corner Minimart', price: 700 }]]);
    // One from abroad is not saved, and the like keeps its currency
    const abroad = sent(newTester(), on('2026-12-24', 800, undefined, 1, { foreign: 'RM' }));
    const result = tripResult(abroad);
    const like = { ...milk, ...priceOf(result.rest[0]!, 'Corner Minimart', result.foreign) };
    const kept = toggleLike(abroad, like);
    expect(newest(kept, kept.likes[0]!)).toMatchObject({ price: 800, foreign: 'RM' });
    expect(parse(JSON.stringify(kept), true)).toEqual(kept);
    expect(newest(sent(kept, on('2026-12-20', 700)), like)).toEqual({ ...milk, shop: 'Corner Minimart', price: 700 });
  });

  it('is read back, and never as a sample', () => {
    const state = toggleLike(sent(), { id: 'Rice 5kg', name: 'Rice 5kg', picture: 'rice', shop: 'Other Shop', price: 950 });
    const kept = JSON.stringify({ ...state, told: true });
    expect(parse(kept, true)).toEqual({ ...state, told: true });
    expect(parse(kept)).toEqual(firstState());
    for (const bad of [null, '{', JSON.stringify({ ...state, trip: { ...state.trip, real: { shop: '' } } })]) expect(parse(bad, true)).toEqual(newTester());
  });
});

describe('a shop with a name from the shopper', () => {
  const named = (state: State, id: ShopId) => seenShop(id, state).name;

  it('shows that name, and has its printed one back when that is typed', () => {
    const state = renameShop(firstState(), 'giant', '  Near office ');
    expect([named(state, 'giant'), state.names]).toEqual(['Near office', { giant: 'Near office' }]);
    expect(renameShop(state, 'giant', 'Near office')).toBe(state);
    expect(renameShop(state, 'giant', 'Giant').names).toEqual({});
    for (const name of ['', '   ', 'x'.repeat(41)]) expect(renameShop(state, 'giant', name)).toBe(state);
    expect(named(renameShop(state, 'giant', 'x'.repeat(40)), 'giant')).toHaveLength(40);
    expect(parse(JSON.stringify(state)).names).toEqual(state.names);
  });

  it('never has the name of another shop, also of one with a drawing that was never visited', () => {
    const state = renameShop(firstState(), 'giant', 'Near office');
    for (const name of ['near OFFICE ', 'Sheng Siong', 'don don donki']) {
      expect(nameTaken(state, 'fairprice', name)).toBe(true);
      expect(renameShop(state, 'fairprice', name)).toBe(state);
    }
    // Its own name in other letters is fine, and so is one that nobody has any more
    expect(named(renameShop(state, 'giant', 'NEAR office'), 'giant')).toBe('NEAR office');
    expect(named(renameShop(state, 'fairprice', 'Giant'), 'fairprice')).toBe('Giant');
  });

  it('keeps that name off the map, and loses it with its only receipt', () => {
    const state = renameShop(firstState(), 'coldstorage', 'Near office');
    const off = takeOff(state, 'coldstorage');
    expect(moreShops(off).map(s => s.name)).toEqual(['Near office']);
    expect(named(bringBack(off, 'coldstorage').state, 'coldstorage')).toBe('Near office');
    expect(deleteReceipt(off, off.receipts.find(r => r.shop === 'coldstorage')!.id).names).toEqual({});
    const two = renameShop(state, 'giant', 'Big one');
    expect(deleteReceipt(two, two.receipts.find(r => r.shop === 'giant')!.id).names).toEqual(two.names);
  });

  it('keeps it in the account after signing out, and "Delete account" clears it', () => {
    // FairPrice has the old name of Giant, which must not get lost on the way
    const state = renameShop(renameShop(firstState(), 'giant', 'Near office'), 'fairprice', 'Giant');
    const out = signOut(state);
    expect(out.names).toEqual({});
    expect(parse(JSON.stringify(out)).account!.names).toEqual(state.names);
    expect(signIn(out).names).toEqual(state.names);
    // A name given meanwhile came later
    const phone = earn(snap(putInView(out, 'ustars'), new Date('2026-12-28T10:00:00')));
    expect(signIn(renameShop(phone, 'ustars', 'near office')).names).toEqual({ fairprice: 'Giant', ustars: 'near office' });
    expect(deleteAccount().names).toEqual({});
  });

  it('is only added to what earlier versions kept', () => {
    const { names: _, ...old } = signOut(firstState());
    const { names: __, ...account } = old.account!;
    const read = parse(JSON.stringify({ ...old, account }));
    expect([read.names, read.account!.names, read.account!.receipts.length]).toEqual([{}, {}, 8]);
  });
});

describe('map', () => {
  const sizes = [{ w: 390, h: 664 }, { w: 390, h: 546 }, { w: 390, h: 536 }, { w: 468, h: 536 }];
  const five: ShopId[] = ['fairprice', 'shengsiong', 'giant', 'coldstorage', 'donki'];
  const touching = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.abs(a.x - b.x) < SHOP.w && Math.abs(a.y - b.y) < SHOP.h;
  const check = (spots: Spots, size: { w: number; h: number }) => {
    const all = Object.values(spots).map(spot => spot!);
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

  it.each([...sizes.slice(0, 2), { w: 390, h: 540 }, { w: 570, h: 534 }])('moves every shop with every arrow key from the first map on %j', size => {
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
    const own = ['Corner Minimart', 'giant', 'Ah Huat', 'donki', 'Mama Shop'];
    const all = { ...spotsFor(five, places, size), ...spotsFor(own, places, size) };
    for (const ids of [[], ['giant'], ['donki', 'fairprice'], five, ['Corner Minimart', 'giant'], own] as ShopId[][]) {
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
  /** Lets time pass until everything lies still, and says how long that took. */
  const settle = (pile: CoinPile) => {
    let seconds = 0;
    for (let still = 0; still < 20 && seconds < 10; seconds += 1 / 60) still = pile.step(1 / 60) < STILL ? still + 1 : 0;
    return seconds;
  };
  const deepest = ({ discs }: CoinPile) => Math.max(0, ...discs.flatMap((a, i) => discs.slice(i + 1).map(b => 2 * COIN - Math.hypot(a.x - b.x, a.y - b.y))));
  const inGlass = (pile: CoinPile) => Math.max(0, ...pile.discs.map(d => pile.glass(d)?.over ?? 0));
  const check = (pile: CoinPile, count: number) => {
    expect(pile.discs).toHaveLength(count);
    expect(pile.discs.some(d => d.falling)).toBe(false);
    expect(inGlass(pile)).toBeLessThan(0.1);
    expect(deepest(pile)).toBeLessThan(1);
  };

  it.each([1, 5, 24, 28])('%i of them stay inside through 60 quick taps and hard shakes', count => {
    const pile = new CoinPile(count);
    for (let i = 0; i < 60; i++) {
      pile.push(i % 3 ? 1 : -1);
      for (let k = 0; k < 5; k++) {
        pile.step(1 / 60);
        expect(inGlass(pile)).toBeLessThan(0.1);
      }
    }
    for (let i = 0; i < 60; i++) {
      pile.hold(i % 2 ? 99 : -99, i % 3 ? -99 : 0);
      for (let k = 0; k < 5; k++) {
        pile.step(1 / 60);
        expect(inGlass(pile)).toBeLessThan(0.1);
      }
    }
    pile.letGo();
    settle(pile);
    check(pile, count);
  });

  it('lie still within 3 seconds of a tap, and then do not move', () => {
    for (const count of [0, 3, 12, 24, 28]) {
      const pile = new CoinPile(count);
      for (let i = 0; i < 6; i++) {
        pile.push(i % 2 ? 1 : -1);
        expect(settle(pile), `${count}, tap ${i}`).toBeLessThan(3);
      }
      const before = pile.discs.map(d => ({ ...d }));
      for (let i = 0; i < 120; i++) pile.step(1 / 60);
      pile.discs.forEach((d, i) => expect(Math.hypot(d.x - before[i]!.x, d.y - before[i]!.y)).toBeLessThan(2));
    }
  });
});

describe('A name of any length', () => {
  // Every letter counts as one
  const long = (text: string) => text.length;
  it.each([
    ['Fresh Milk 2L', 15, 8, ['Fresh', 'Milk 2L']],
    ['Kang Kang Premium Fragrant Thai Jasmine Rice 5kg', 20, 10, ['Kang Kang Premium...', 'Rice 5kg']],
    ['Dettol Antibacterial Handwash Original 250ml', 14, 14, ['Dettol...', 'Original 250ml']],
    ['Old Town White Coffee Classic 15 x 38g', 14, 10, ['Old Town...', '15 x 38g']],
    ['Coke 1.5 L', 5, 5, ['Coke', '1.5 L']],
    ['Supercalifragilistic', 10, 10, ['Superca...', '']],
    // A model number gives way to the word that says what it is
    ['SAMPLEBRAND WASHER AB1234C5DE', 12, 14, ['SAMPLEBRAND', 'WASHER AB12...']],
    ['SAMPLEBRAND FRIDGE AB-CD12EF-GH-P', 12, 12, ['SAMPLEBRAND', 'FRIDGE']],
    ['AB1234C5DE', 8, 8, ['AB123...', '']],
    ['SAMPLEBRAND TV 43AB7500CDE', 11, 11, ['SAMPLEBRAND', 'TV 43AB7...']],
    ['SAMPLEBRAND WASHER 9024587612', 12, 14, ['SAMPLEBRAND', 'WASHER 9024...']],
    ...['ABC9024W', 'ABC9024S', 'AB-38K50G', 'AB247L', 'A1504BC-DE517W', 'AB55C60CDEFGHI', '55AB90CDEFGHI', 'V15-SAMPLE22', '(ABC9024D5EF)', 'MODEL:ABC9024D5EF', '27AB850-C', '65A80L/X', 'ABC-120LI']
      .map(model => [`SAMPLEBRAND WASHER ${model}`, 11, 6, ['SAMPLEBRAND', 'WASHER']] as const),
    ['SAMPLEMAKER FRIDGE AB-CDE46FG-HIJ-K', 11, 13, ['SAMPLEMAKER', 'FRIDGE']],
    ['SAMPLEMAKER FRIDGE AB-CDE46FG-HIJ-K', 11, 14, ['SAMPLEMAKER', 'FRIDGE AB-C...']],
    ['SAMPLEBRAND HEADPHONES AB1000CD99 BLACK', 12, 12, ['SAMPLEBRAND', 'HEADPHONES']],
    ['SAMPLEBRAND FRONT LOAD WASHER AB1234C5DE WHITE', 14, 12, ['SAMPLEBRAND...', 'LOAD WASHER']],
    // A size, or a name with a number in it, is no model number
    ...['GARLIC200G', '1000GM', '425GMS', '600MLX24', '1.5KG/PKT', '12ROLLS', '80SHEETS', '10+2ROLLS', '200SX5', '2.5LTR', '750ML/BTL', '20000MAH', '24X325ML', 'SPF50PA+++', 'E27-9W', 'OMEGA369', 'MILO3IN1', 'VIT-B12', 'CO-Q10', 'KN95/N95', 'B1/B6/B12', 'L54/M64', 'CR2032', '12V7AH', 'NO.6/66', 'A4/80GSM', 'CTN-24CANS', 'EXP12/2027', 'RICE1000G', 'BUY2GET1']
      .map(size => [`Sample Powder Original ${size}`, 12, 12, ['Sample...', size]] as const),
    ['F&N 100PLUS ZERO SUGAR CAN 320ML', 10, 10, ['F&N...', 'CAN 320ML']],
  ] as [string, number, number, [string, string]][])('%s keeps its size on two lines', (name, first, second, lines) => expect(twoLines(name, first, second, long)).toEqual(lines));

  it('is shortened in the middle on one line, and a shop at the end', () => {
    expect(oneLine('Meiji Fresh Milk 2L', 19, long)).toBe('Meiji Fresh Milk 2L');
    expect(oneLine('Meiji Fresh Milk 2L', 15, long)).toBe('Meiji... 2L');
    expect(oneLine('SAMPLEBRAND WASHER AB1234C5DE 9KG', 21, long)).toBe('SAMPLEB... WASHER 9KG');
    expect(start('Mustafa Centre Shopping Mall', 18, long)).toBe('Mustafa Centre...');
  });
});

describe('shop names', () => {
  it('leaves out a part in brackets at the end only', () => {
    for (const [name, short] of [
      ['RACING WORLD (SINGAPORE)', 'RACING WORLD'], ['Giant (Tampines) (24h) ', 'Giant'], ['(OLD) TOWN', '(OLD) TOWN'], ['(SINGAPORE)', '(SINGAPORE)'],
      ['Prime Supermarket (1996) Pte Ltd', 'Prime Supermarket (1996) Pte Ltd'], ['Corner Minimart', 'Corner Minimart'],
    ] as const) expect(placeName(name)).toBe(short);
  });

  it('gets smaller before it is shortened, and between words', () => {
    const fit = (name: string) => fitName(name, 10, [2, 1], size => text => text.length * size);
    expect(fit('ABCDE')).toEqual({ size: 2, lines: ['ABCDE'] });
    expect(fit('ABCDE FGHI')).toEqual({ size: 2, lines: ['ABCDE', 'FGHI'] });
    expect(fit('ABCDE FGHIJKL')).toEqual({ size: 1, lines: ['ABCDE', 'FGHIJKL'] });
    expect(fit('ABCD EFGH IJKLM NOP QRST')).toEqual({ size: 1, lines: ['ABCD EFGH', 'IJKLM...'] });
  });
});

describe('an account on two phones', () => {
  const at = new Date(2026, 11, 28, 12);
  const receipt = (shop: string, total: number): Answer => ({ shop, day: '2026-12-20', total, newPrices: 0, prices: {}, items: [{ line: `X ${total}`, quantity: 1, price: total, paid: total, sure: false }] }) as unknown as Answer;
  const add = (state: State, shop: string, total: number) => earn(snapReal({ ...state, trip: null }, at, receipt(shop, total)));
  const rich = (state: State): State => ({ ...state, receipts: state.receipts.map((r, i) => (i ? r : { ...r, coins: 200 })) });
  const idOf = (state: State, total: number) => state.receipts.find(r => r.result.paid === total)!.id;
  const totals = (state: State) => state.receipts.map(r => r.result.paid).sort((a, b) => a - b);
  const like: Like = { id: 'X', name: 'X', shop: 'giant', price: 5 };
  const both = { ...rich(add(add(newTester(), 'Giant', 100), 'Corner Minimart', 200)), signedIn: true };
  const base = belongings(both);
  const meet = (here: State, there: State) => {
    const met = rebase(here, base, belongings(there));
    expect(parse(JSON.stringify({ ...met, trip: null }), true).receipts).toEqual(met.receipts);
    // The other phone gets the same, and then nothing changes any more
    expect(belongings(rebase(met, belongings(met), belongings(met)))).toEqual(belongings(met));
    return met;
  };

  it('F8: new receipts of both are kept, and coins count once', () => {
    const met = meet(add(both, 'Giant', 300), add(both, 'Giant', 400));
    expect(totals(met)).toEqual([100, 200, 300, 400]);
    expect(totalCoins(met)).toBe(totalCoins(both) + 2);
    expect(totals(meet(add(both, 'Giant', 300), add(both, 'Giant', 300)))).toEqual([100, 200, 300]);
  });

  it('F8: a cut-off one on one phone and the whole one on the other are one receipt', () => {
    const items = [2, 3, 4, 5].map(price => ({ line: `X ${price}`, quantity: 1, price, paid: price, sure: false }));
    const whole = { ...receipt('Giant', 14), items } as Answer;
    const cut = { ...whole, cut: true, total: 5, items: items.slice(0, 2) } as Answer;
    const snap = (state: State, answer: Answer) => earn(snapReal({ ...state, trip: null }, at, answer));
    const coins = totalCoins(snap(both, whole));
    expect(totalCoins(snap(snap(both, cut), whole))).toBe(coins);
    const [a, b] = [snap(both, cut), snap(both, whole)];
    const gone = deleteReceipt(a, a.receipts[0]!.id);
    for (const [here, there] of [[a, b], [b, a], [gone, b], [b, gone]] as const) {
      const met = meet(here, there);
      expect([met.receipts.length, met.receipts.filter(r => r.result.cut).length, totalCoins(met)]).toEqual([3, 0, coins]);
    }
    // Also when the second phone signs in only now, with a receipt of its own
    const signed = signIn({ ...snap(newTester(), whole), account: belongings(a) });
    expect([signed.receipts.length, totalCoins(signed)]).toEqual([3, coins]);
  });

  it('what one phone took away stays away', () => {
    const gone = deleteReceipt(both, idOf(both, 100));
    for (const met of [meet(gone, add(both, 'Giant', 400)), meet(add(both, 'Giant', 400), gone)]) {
      expect(totals(met)).toEqual([200, 400]);
      expect(totalCoins(met)).toBe(totalCoins(both) + 1);
    }
    // Somebody was at the only shop that the other phone took away, and it stays
    expect(meet(add(both, 'Giant', 300), deleteReceipt(both, idOf(both, 100))).map.toSorted()).toEqual(['Corner Minimart', 'giant']);
    expect(meet(deleteReceipt(both, idOf(both, 100)), add(both, 'Giant', 300)).map.toSorted()).toEqual(['Corner Minimart', 'giant']);
    const alone = meet(deleteReceipt(both, idOf(both, 200)), renameShop(both, 'giant', 'Near home'));
    expect([alone.map, alone.names]).toEqual([['giant'], { giant: 'Near home' }]);
    const liked = toggleLike(both, like);
    const was = belongings(liked);
    expect(rebase(toggleLike(liked, like), was, belongings(add(liked, 'Giant', 400))).likes).toEqual([]);
    expect(rebase(add(liked, 'Giant', 400), was, belongings(toggleLike(liked, like))).likes).toEqual([]);
    // A deleted receipt leaves its price with the like, also on the other phone
    const keep = toggleLike(both, { id: 'X 100', name: 'X 100', shop: 'Old Shop', price: 1 });
    const without = deleteReceipt(keep, idOf(keep, 100));
    expect(without.likes).toMatchObject([{ shop: 'giant', price: 100 }]);
    expect(rebase(without, belongings(keep), belongings(add(keep, 'Giant', 500))).likes).toEqual(without.likes);
  });

  it('shops come off and back, animals are paid once, and the one picked last here is used', () => {
    const off = takeOff(both, 'Corner Minimart' as never);
    expect(meet(add(both, 'Giant', 300), off).map).toEqual(['giant']);
    expect(rebase(bringBack(off, 'Corner Minimart' as never).state, belongings(off), belongings(add(off, 'Giant', 300)))).toMatchObject({ off: [], map: ['giant', 'Corner Minimart'] });
    const cat = unlock(both, 'cat');
    expect(meet(cat, cat)).toMatchObject({ animals: ['cat'], animal: 'cat', spent: 60 });
    expect(meet(cat, unlock(both, 'rabbit'))).toMatchObject({ animals: ['rabbit', 'cat'], animal: 'cat', spent: 150 });
    expect(rebase(chooseAnimal(cat, 'dog'), belongings(cat), belongings(add(cat, 'Giant', 300))).animal).toBe('dog');
  });

  it('games are paid once, and the best score of both phones stays', () => {
    const rich = add(both, 'Giant', 300);
    const played = keepScore(unlockGame(rich, 'catch'), 'catch', 9);
    expect(meet(unlockGame(rich, 'catch'), played)).toMatchObject({ games: { catch: 9 }, spent: 30 });
    // Both had the game, and each phone got a better score
    expect(rebase(keepScore(played, 'catch', 15), belongings(played), belongings(keepScore(played, 'catch', 12)))).toMatchObject({ games: { catch: 15 }, spent: 30 });
    expect(rebase(keepScore(played, 'catch', 11), belongings(played), belongings(keepScore(played, 'catch', 12)))).toMatchObject({ games: { catch: 12 }, spent: 30 });
  });

  it('reads what an account kept, and nothing that is damaged', () => {
    expect(readBelongings(JSON.parse(JSON.stringify(base)))).toEqual(base);
    for (const bad of [null, 7, { receipts: 'x' }, { ...base, spent: -1 }]) expect(bad && typeof bad === 'object' ? readBelongings(bad) : null).toBeNull();
  });
});
