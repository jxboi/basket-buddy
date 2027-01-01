import { Database } from 'bun:sqlite';
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Answer } from '../../src/answer';
import { shop as shopOf } from '../../src/data';
import { amount, howFar, less, savingOf } from '../../src/savings';
import { earn, earned, newTester, snapReal, tripReceipt, tripResult, type State } from '../../src/store';
import { addDays } from '../src/days';
import type { Point } from '../src/map';
import type { Second } from '../src/second';
import { HOME } from '../src/settings';
import { answerOf, cleanUp, HEAD, NOON, start, TODAY } from './start';

cleanUp();

// Every numbered row of docs/logic.md, from the answer of the reader to what the shopper sees.
// When a row and the code disagree, the row is right until the owner says otherwise.

const PANDA = 'Meiji Hello Panda Milk 50g';
const LINE = 'MJ HELLO P/DA.MLK50G';
/** The shop on the receipt, and others from it, in metres to the north. */
const HERE = '570101';
const away = (metres: number): Point => ({ lat: 1.35 + metres / 110_574, lon: 103.848 });
const POINTS: Record<string, Point> = { [HERE]: away(0), '238801': away(0), '100600': away(600), '102000': away(2000), '102100': away(2100), '118000': away(-18_000), '640104': away(18_500) };

const item = (line: string, amount: number, more: object = {}) => ({ line, name: '', product: 0, sure: true, quantity: 1, amount, deal: false, by_weight: false, ...more });
const receipt = (more: object = {}, items = [item(LINE, 1.16)]) => ({
  kind: 'receipt', shop: 'FairPrice', groceries: true, address: '', postal_code: HERE, currency: '', abroad: false, day: TODAY,
  total: items.reduce((sum, i) => sum + i.amount, 0), items, ...more,
});

/** Two products at no price, with a name that counts everywhere, so that a row is about one thing only. */
const FILE = `${HEAD}Meiji Hello Panda Milk,50g,,${LINE},,,,\n`;

/** A server, and the app of one shopper. The second AI does not know a name until a test says what it says. */
function shopper({ text = FILE, map = true, slow = 0 } = {}) {
  let said: object = receipt();
  /** What the second AI says for a line, and which names are one product for it. `down` breaks it, and `late` is how long it takes. */
  const other = { names: {} as Record<string, string>, same: [] as string[], down: false, late: 0, asked: [] as string[][], compared: 0 };
  const second: Second = {
    async names({ lines }) {
      other.asked.push(lines);
      await Bun.sleep(other.late);
      if (other.down) throw new Error('down');
      return { names: lines.map(line => other.names[line] ?? ''), dollars: 0 };
    },
    async same({ questions }) {
      other.compared++;
      return { answers: questions.map(({ names, known }) => ({ same: names.every(name => other.same.includes(name)), known: known.find(name => other.same.includes(name)) ?? null })), dollars: 0 };
    },
  };
  const server = start({ text, second, reader: async () => ({ answer: said, dollars: 0 }), locate: map ? async postal => (await Bun.sleep(slow), POINTS[postal] ?? null) : async () => { throw new Error('down'); } });
  let state: State = newTester();
  let time = NOON.getTime();
  const snap = async (answer: object) => {
    said = answer;
    const got = await answerOf(await server.send());
    if ('problem' in got) return { problem: got.problem as string, coins: undefined, answer: got };
    state = earn(snapReal(state, new Date((time += 1000)), got));
    const result = tripResult(state);
    return {
      answer: got, result, coins: earned(state), shop: shopOf(tripReceipt(state).shop).name,
      tips: result.items.map(i => [`${less(i.paid - i.price)} at ${shopOf(i.shop).name}`, howFar(i)].filter(Boolean).join(', ')),
      lines: [...result.items, ...result.rest].map(i => i.name),
    };
  };
  const db = (sql: string) => {
    const file = new Database(server.path, { readonly: true });
    const rows = file.query(sql).all() as Record<string, unknown>[];
    file.close();
    return rows;
  };
  /** What the owner does with a name that waits. */
  const decide = (line: string, product: string | null, shop = 'FairPrice') => {
    const name = server.book.waiting().find(n => n.line === line && n.shop === shop);
    expect(name, `${line} waits`).toBeDefined();
    server.book.decide(shop, name!.key, product, server.file.now(), TODAY);
  };
  return { ...server, other, snap, db, decide, jar: () => state.receipts.length, map: () => state.map };
}

describe('1. The whole way of a receipt', () => {
  const two = [item('A', 1), item('B', 2)];
  test('A1 a receipt that can be read whole', async () => {
    expect(await shopper().snap(receipt({}, two))).toMatchObject({ coins: 2, shop: 'FairPrice', lines: ['A', 'B'] });
  });
  test('A2 some lines cannot be read', async () => {
    expect(await shopper().snap(receipt({ total: 6 }, [...two, item('', 3), item('C', 0)]))).toMatchObject({ coins: 2, lines: ['A', 'B'], result: { paid: 600 } });
  });
  test('A3 no address or no day', async () => {
    const seen = await shopper().snap(receipt({ postal_code: '', day: '' }, two));
    expect(seen).toMatchObject({ coins: 2, shop: 'FairPrice', lines: ['A', 'B'] });
  });
  test('A4 no shop', async () => {
    const it = shopper();
    expect(await it.snap(receipt({ shop: '' }, two))).toMatchObject({ coins: 2, shop: 'Shop?', lines: ['A', 'B'] });
    expect(it.map()).toEqual([]);
    expect(it.jar()).toBe(1);
  });
  test('A5 the end is cut off, with some whole items', async () => {
    // The question itself is in tests/tester.spec.ts
    expect(await shopper().snap(receipt({ kind: 'cut-off', total: 0 }, two))).toMatchObject({ coins: 2, answer: { cut: true, total: 300 } });
  });
  test('A6 another currency, or a shop abroad', async () => {
    for (const [abroad, foreign] of [[{ currency: 'RM' }, 'RM'], [{ currency: 'MYR', abroad: true }, 'MYR'], [{ abroad: true }, '']] as const) {
      const it = shopper();
      const seen = await it.snap(receipt(abroad, two));
      expect(seen).toMatchObject({ lines: ['A', 'B'], tips: [], result: { foreign } });
      expect(seen.coins).toBeUndefined();
      expect([it.jar(), it.map()]).toEqual([0, []]);
      for (const table of ['names', 'waiting', 'prices', 'placed', 'doubted', 'branches']) expect(it.db(`SELECT * FROM ${table}`), table).toEqual([]);
    }
  });
  test('A7 only "$", or no currency at all, from a shop in Singapore', async () => {
    for (const currency of ['', '$', 'S$', 'SGD', 'sgd']) expect(await shopper().snap(receipt({ currency }, two))).toMatchObject({ coins: 2, answer: { items: [{}, {}] }, result: { paid: 300 } });
    expect(((await shopper().snap(receipt())).answer as Answer).foreign).toBeUndefined();
  });
  test('A8 the same receipt again', async () => {
    const it = shopper();
    await it.snap(receipt({}, two));
    const again = await it.snap(receipt({}, two));
    expect(again).toMatchObject({ lines: ['A', 'B'] });
    expect([again.coins, it.jar()]).toEqual([undefined, 1]);
  });
  test('A9 no receipt, or no item with a name and a price', async () => {
    const it = shopper();
    expect(await it.snap(receipt({ kind: 'not-a-receipt' }))).toMatchObject({ problem: 'not-a-receipt' });
    expect(await it.snap(receipt({}, [item('', 3), item('C', 0)]))).toMatchObject({ problem: 'not-a-receipt' });
    expect(it.jar()).toBe(0);
  });
  test('A10 pictures help recognise even unsure lines and decide nothing', async () => {
    const draw = (picture?: string) => shopper({ text: FILE.replace('50g,,', '50g,Biscuits,') }).snap(receipt({}, [
      item(LINE, 1.16, { picture }), item('UNKNOWN', 3, { picture, sure: false }), item('PLASTIC BAG', 0.1),
    ]));
    const plain = await draw();
    const drawn = await draw('Fish');
    expect(drawn.result!.rest.map(i => i.picture)).toEqual(['biscuits', 'fish', undefined]);
    expect([drawn.lines, drawn.tips, drawn.coins]).toEqual([plain.lines, plain.tips, plain.coins]);
  });
  test('A11 an order confirmation or an invoice', async () => {
    // The total has a delivery charge of 33.00 in it, and a free gift has no price
    expect(await shopper().snap(receipt({ total: 36 }, [...two, item('FREE GIFT', 0)]))).toMatchObject({ coins: 2, lines: ['A', 'B'], result: { paid: 3600 } });
  });
});

describe('2. What does the short name mean?', () => {
  const NEW = { text: HEAD };
  const waiting = (it: ReturnType<typeof shopper>) => it.book.waiting().map(n => [n.shop, n.line, n.guess]);
  const CHOCO = 'Meiji Hello Panda Choco 50g';
  const says = (name: string, line = LINE) => receipt({}, [item(line, 1.16, { name })]);
  const state = (it: ReturnType<typeof shopper>) => it.db('SELECT line, state, product FROM names ORDER BY line');

  test('B1 known at this shop', async () => {
    const it = shopper(NEW);
    it.other.names[LINE] = PANDA;
    await it.snap(says(PANDA));
    // Its spaces do not matter, and neither does what the first one says now
    expect((await it.snap(receipt({ day: '2026-12-27' }, [item('MJ HELLO P/DA.MLK 50G', 1.16, { name: 'Milk Tea 50g' })]))).lines).toEqual([PANDA]);
    expect(it.other.asked).toEqual([[LINE]]);
    expect(waiting(it)).toEqual([]);
  });
  test('B2 known, but only at another shop', async () => {
    const it = shopper(NEW);
    it.other.names[LINE] = PANDA;
    await it.snap(says(PANDA));
    it.other.names = {};
    expect((await it.snap(receipt({ shop: 'Giant' }))).lines).toEqual([LINE]);
    expect(it.other.asked).toHaveLength(2);
    expect(it.db('SELECT shop, state FROM names ORDER BY shop')).toEqual([{ shop: 'FairPrice', state: 'automatic' }, { shop: 'Giant', state: 'left' }]);
  });
  test('B3 new, and both say the same', async () => {
    const it = shopper(NEW);
    it.other.names[LINE] = 'MEIJI Hello-Panda Milk 50 g';
    const seen = await it.snap(says(PANDA));
    expect(seen).toMatchObject({ lines: [PANDA], answer: { newPrices: 1 } });
    expect(state(it)).toEqual([{ line: LINE, state: 'automatic', product: PANDA }]);
    // The same words, so there was nothing more to ask
    expect(it.other.compared).toBe(0);
    // In other words, and the second one says that they mean the same
    it.other.names['KOKA CK 5S'] = 'Koka Noodles Chicken 5s';
    it.other.same = ['Koka Noodles Chicken 5s', 'Koka Chicken Noodles 5s'];
    expect((await it.snap(says('Koka Chicken Noodles 5s', 'KOKA CK 5S'))).lines).toEqual(['Koka Chicken Noodles 5s']);
    // Nothing from a shop without groceries, and nothing by weight
    const asked = it.other.asked.length;
    await it.snap(receipt({ shop: 'Uniqlo', groceries: false }, [item('SOCKS', 5)]));
    await it.snap(receipt({}, [item('CARROTS 0.62KG', 2, { by_weight: true })]));
    expect(it.other.asked).toHaveLength(asked);
    expect(state(it)).toHaveLength(2);
    expect(it.db("SELECT * FROM branches WHERE shop = 'Uniqlo'")).toEqual([]);
  });
  test('B4 new, and one says Milk, the other Choco', async () => {
    const it = shopper(NEW);
    it.other.names[LINE] = CHOCO;
    expect((await it.snap(says(PANDA))).lines).toEqual([LINE]);
    expect(state(it)).toEqual([{ line: LINE, state: 'left', product: '' }]);
    expect(waiting(it)).toEqual([['FairPrice', LINE, PANDA]]);
  });
  test('B5 new, and the size is not printed', async () => {
    const it = shopper(NEW);
    // A number without a unit does not say what it is
    for (const line of ['T OKINAWA BRW SGR340', 'T OKINAWA BRW SGR']) {
      it.other.names[line] = 'Taikoo Okinawa Brown Sugar 340g';
      expect((await it.snap(says('Taikoo Okinawa Brown Sugar 340g', line))).lines).toEqual([line]);
    }
    expect(state(it).map(row => row.state)).toEqual(['left', 'left']);
  });
  test('B6 new, and one of them does not know', async () => {
    const it = shopper(NEW);
    expect((await it.snap(says(PANDA))).lines).toEqual([LINE]);
    it.other.names['X 50G'] = PANDA;
    expect((await it.snap(says('', 'X 50G'))).lines).toEqual(['X 50G']);
    expect(state(it).map(row => row.state)).toEqual(['left', 'left']);
  });
  test('B7 new, and both agree on a product that we know under another short name', async () => {
    const it = shopper(NEW);
    it.other.names = { [LINE]: PANDA, 'MEIJI H.PANDA 50G': 'Meiji Hello Panda Biscuits Milk 50g' };
    await it.snap(says(PANDA));
    it.other.same = [PANDA, 'Meiji Hello Panda Biscuits Milk 50g'];
    expect((await it.snap(says('Meiji Hello Panda Biscuits Milk 50g', 'MEIJI H.PANDA 50G'))).lines).toEqual([PANDA]);
    expect(it.db("SELECT DISTINCT product FROM names")).toEqual([{ product: PANDA }]);
  });
  test('B8 new, and the second AI does not answer in time', async () => {
    const it = shopper(NEW);
    Object.assign(it.other, { names: { [LINE]: PANDA }, down: true });
    expect((await it.snap(says(PANDA))).lines).toEqual([LINE]);
    expect(state(it)).toEqual([{ line: LINE, state: 'waiting', product: '' }]);
    it.other.down = false;
    expect((await it.snap(says(PANDA))).lines).toEqual([PANDA]);
    // It answers after the phone got its result, so the name counts the next time
    Object.assign(it.other, { names: { 'X 50G': 'X Tea 50g' }, late: 4_500 });
    expect((await it.snap(says('X Tea 50g', 'X 50G'))).lines).toEqual(['X 50G']);
    await Bun.sleep(1_000);
    expect((await it.snap(says('X Tea 50g', 'X 50G'))).lines).toEqual(['X Tea 50g']);
    expect(it.other.asked).toHaveLength(3);
  }, 10_000);
  test('B9 the owner undid or fixed it', async () => {
    const it = shopper(NEW);
    it.other.names = { [LINE]: CHOCO, 'X 50G': PANDA };
    await it.snap(says(CHOCO));
    it.book.undoAutomatic('FairPrice', it.book.automatic()[0]!.key);
    expect((await it.snap(says(CHOCO))).lines).toEqual([LINE]);
    expect(waiting(it)).toEqual([['FairPrice', LINE, CHOCO]]);
    it.decide(LINE, PANDA);
    expect((await it.snap(says(CHOCO))).lines).toEqual([PANDA]);
    expect(it.other.asked).toHaveLength(1);
    // An answer that comes after his word changes nothing either
    it.book.setNamed('FairPrice', { key: it.db('SELECT key FROM names')[0]!.key as string, line: LINE, guess: CHOCO }, CHOCO, it.file.now(), TODAY);
    expect(state(it)).toEqual([{ line: LINE, state: 'approved', product: PANDA }]);
  });
  test('B10 skipped by the owner', async () => {
    const it = shopper(NEW);
    await it.snap(receipt());
    it.decide(LINE, null);
    it.other.names[LINE] = PANDA;
    expect((await it.snap(says(PANDA))).lines).toEqual([LINE]);
    expect(waiting(it)).toEqual([]);
    expect(it.other.asked).toHaveLength(1);
  });
  test('B11 left out before, and seen again', async () => {
    const it = shopper(NEW);
    await it.snap(says(PANDA));
    it.other.names[LINE] = PANDA;
    expect((await it.snap(says(PANDA))).lines).toEqual([LINE]);
    expect(it.other.asked).toHaveLength(1);
    expect(it.db('SELECT state, seen FROM names')).toEqual([{ state: 'left', seen: 2 }]);
    it.decide(LINE, PANDA);
    expect((await it.snap(says(''))).lines).toEqual([PANDA]);
  });
  test('B12 a known line, but read a little differently this time', async () => {
    const it = shopper(NEW);
    const [agreed, not] = ['M) MELO P/DA.MLK50G', 'MJ HELLQ P/DA.MLK50G'];
    it.other.names = { [LINE]: PANDA, [agreed]: PANDA, [not]: CHOCO };
    await it.snap(says(PANDA));
    expect((await it.snap(says(PANDA, agreed))).lines).toEqual([PANDA]);
    expect((await it.snap(says(PANDA, not))).lines).toEqual([not]);
    expect(it.other.asked).toEqual([[LINE], [agreed], [not]]);
  });

  /** One item at Giant, and the other at FairPrice for less. Both names are known. */
  const compared = async (bought: string, other: string, more = {}) => {
    const it = shopper(NEW);
    await it.snap(receipt({}, [item('OTHER', 1, more)]));
    if (!('by_weight' in more)) it.decide('OTHER', other);
    await it.snap(receipt({ shop: 'Giant' }, [item('BOUGHT', 1.2, more)]));
    if (!('by_weight' in more)) it.decide('BOUGHT', bought, 'Giant');
    return (await it.snap(receipt({ shop: 'Giant' }, [item('BOUGHT', 1.2, more)]))).tips;
  };
  test('C1 the same product', async () => expect(await compared(PANDA, PANDA)).toEqual(['−$0.20 at FairPrice']));
  test('C2 another kind', async () => expect(await compared(PANDA, 'Meiji Hello Panda Choco 50g')).toEqual([]));
  test('C3 another size', async () => expect(await compared(PANDA, 'Meiji Hello Panda Milk 10 x 21g')).toEqual([]));
  test('C4 another brand', async () => expect(await compared('Pasar Garlic 200g', 'China Old Garlic 200g')).toEqual([]));
  test('C5 carrots by weight', async () => {
    expect(await compared('', '', { by_weight: true })).toEqual([]);
    const it = shopper(NEW);
    await it.snap(receipt({}, [item('CARROTS 0.62KG', 2, { by_weight: true })]));
    expect(waiting(it)).toEqual([]);
  });
});

describe('3. Can we trust the price?', () => {
  const kept = (it: ReturnType<typeof shopper>) => it.db('SELECT product, shop, postal, price, day FROM placed UNION ALL SELECT product, shop, NULL, price, day FROM prices');
  const history = (it: ReturnType<typeof shopper>) => it.db('SELECT price, day, got, why FROM doubted');
  /** What happens to a price at Giant. */
  const after = async (more: object = {}, items = [item(LINE, 1.16)], text = FILE) => {
    const it = shopper({ text });
    const seen = await it.snap(receipt({ shop: 'Giant', ...more }, items));
    return { it, kept: kept(it), history: history(it), fresh: (seen.answer as Answer).newPrices };
  };
  const yes = { product: PANDA, shop: 'Giant', postal: HERE, price: 116, day: TODAY };
  const doubted = (why: string, more = {}) => ({ kept: [], fresh: 0, history: [{ price: 116, day: TODAY, got: TODAY, why, ...more }] });

  test('D1 everything is there', async () => expect(await after()).toMatchObject({ kept: [yes], history: [], fresh: 1 }));
  test('D2 no postal code', async () => expect(await after({ postal_code: '' })).toMatchObject({ kept: [{ ...yes, postal: null }], history: [] }));
  test('D3 no shop name', async () => expect(await after({ shop: '' })).toMatchObject({ kept: [], history: [], fresh: 0 }));
  test('D4 no day', async () => expect(await after({ day: '' })).toMatchObject(doubted('no day', { day: '' })));
  test('D5 from 29 days ago', async () => {
    expect(await after({ day: addDays(TODAY, -29) })).toMatchObject(doubted('too old', { day: addDays(TODAY, -29) }));
    expect((await after({ day: addDays(TODAY, -28) })).kept).toHaveLength(1);
  });
  test('D6 cut off', async () => expect(await after({ kind: 'cut-off', total: 0 })).toMatchObject(doubted('cut off')));
  test('D7 the items miss the total by 6 cents, or a line could not be read', async () => {
    expect(await after({ total: 1.22 })).toMatchObject(doubted('wrong total'));
    expect(await after({ total: 3.16 }, [item(LINE, 1.16), item('', 0)])).toMatchObject(doubted('wrong total'));
    expect((await after({ total: 1.21 })).kept).toHaveLength(1);
  });
  test('D8 half or double of the newest price at any shop', async () => {
    const at = (price: string) => `${HEAD}Meiji Hello Panda Milk,50g,,${LINE},2026-12-20,${price},,\n`;
    expect(await after({}, undefined, at('2.50'))).toMatchObject(doubted('odd price'));
    expect(await after({}, undefined, at('0.57'))).toMatchObject(doubted('odd price'));
    for (const price of ['2.32', '0.58']) expect((await after({}, undefined, at(price))).kept).toHaveLength(1);
  });
  test('D8 an old price does not say what is normal', async () => {
    const at = (day: string) => after({}, undefined, `${HEAD}Meiji Hello Panda Milk,50g,,${LINE},${day},2.50,,\n`);
    expect(await at(addDays(TODAY, -29))).toMatchObject({ kept: [yes], history: [] });
    expect(await at(addDays(TODAY, -28))).toMatchObject(doubted('odd price'));
  });
  test('D9 "2 for $5.00"', async () => expect(await after({}, [item(LINE, 2.32, { quantity: 2, deal: true })])).toMatchObject(doubted('deal')));
  test('D10 another currency, or a shop abroad', async () => {
    for (const more of [{ currency: 'RM' }, { abroad: true }]) expect(await after(more)).toMatchObject({ kept: [], history: [], fresh: 0 });
  });
  test('D11 the name still waits', async () => {
    const waits = async (more: object, decide: string | null) => {
      const it = shopper({ text: HEAD });
      const first = await it.snap(receipt({ shop: 'Giant', ...more }));
      expect([kept(it), history(it), (first.answer as Answer).newPrices]).toEqual([[], [], 0]);
      it.decide(LINE, decide, 'Giant');
      expect(it.db('SELECT * FROM waiting')).toEqual([]);
      return { kept: kept(it), history: history(it) };
    };
    expect(await waits({ day: '2026-12-20' }, PANDA)).toEqual({ kept: [{ ...yes, day: '2026-12-20' }], history: [] });
    expect(await waits({ day: '' }, PANDA)).toMatchObject({ kept: [], history: [{ day: '', why: 'no day' }] });
    expect(await waits({ kind: 'cut-off' }, PANDA)).toMatchObject({ kept: [], history: [{ why: 'cut off' }] });
    expect(await waits({}, null)).toEqual({ kept: [], history: [] });
  });

  test('a price for history is never recommended, and never checks another one', async () => {
    const it = shopper();
    // An odd price without a day would make the next one look odd too
    await it.snap(receipt({ shop: 'Giant', day: '' }, [item(LINE, 0.2)]));
    expect(await it.snap(receipt())).toMatchObject({ tips: [], result: { unknown: true }, answer: { newPrices: 1, prices: { [PANDA]: {} } } });
  });

  test('nothing on the disk shows that two items were on one receipt', async () => {
    const it = shopper({ text: HEAD });
    await it.snap(receipt({}, [item('A', 1), item('B', 2)]));
    for (const { sql } of it.db("SELECT sql FROM sqlite_master WHERE type = 'table'") as { sql: string }[]) expect(sql).toContain('WITHOUT ROWID');
    for (const table of ['names', 'waiting', 'prices', 'placed', 'doubted']) {
      const columns = it.db(`SELECT name FROM pragma_table_info('${table}')`).map(c => c.name as string);
      expect(columns.filter(c => !['product', 'shop', 'postal', 'price', 'day', 'got', 'why', 'key', 'line', 'state', 'guess', 'seen'].includes(c)), table).toEqual([]);
    }
  });
});

describe('4. Do we give a tip?', () => {
  const DAY = '2026-12-20';
  type Price = [shop: string, price: number, postal?: string, day?: string];
  /** Somebody paid $1.16 at a FairPrice with a postal code, and these prices are known. */
  const tip = async (known: Price[], more: object = {}, options = {}) => {
    const it = shopper(options);
    for (const [shop, price, postal = '', day = DAY] of known) {
      it.book.put(PANDA, { shop, postal, price, day });
      if (postal) it.book.addBranch(shop, postal);
    }
    // The branches are looked up when a receipt comes
    await it.snap(receipt({ shop: 'Somewhere' }, [item('X', 1)]));
    await Bun.sleep(20);
    return it.snap(receipt(more));
  };
  const SS = 'Sheng Siong';
  test('E1 600 m away', async () => expect((await tip([[SS, 105, '100600']])).tips).toEqual(['−$0.11 at Sheng Siong, 600 m away']));
  test('E2 18 km away', async () => {
    const { tips, result } = await tip([[SS, 105, '118000']]);
    expect(tips).toEqual(['−$0.11 at Sheng Siong, Far, 18 km']);
    expect(savingOf(result!)).toBe(0);
  });
  // A postal code on the receipt is enough, whatever else is missing or wrong on it
  for (const shop of ['', 'FairPrice', 'Giant', 'Guardian']) for (const groceries of [true, false]) {
    test(`E2 paid at "${shop}", ${groceries ? 'with' : 'without'} groceries`, async () => {
      for (const more of [{}, { day: '' }, { day: '2026-10-01' }, { kind: 'cut-off', total: 0 }, { total: 9 }, { address: '1 Orchard Road, Singapore 238801', postal_code: '' }]) {
        const { tips, result } = await tip([[SS, 105, '118000']], { shop, groceries, postal_code: '238801', ...more });
        expect(tips, JSON.stringify(more)).toEqual(['−$0.11 at Sheng Siong, Far, 18 km']);
        expect(savingOf(result!)).toBe(0);
      }
    });
  }
  for (const slow of [0, 50, 400]) test(`E2 when the map takes ${slow} ms, and knows none of the shops yet`, async () => {
    const it = shopper({ slow });
    for (const [shop, price, postal] of [[SS, 105, '118000'], ['Giant', 110, '640104']] as const) {
      it.book.put(PANDA, { shop, postal, price, day: DAY });
      it.book.addBranch(shop, postal);
    }
    const started = performance.now();
    const { tips, result } = await it.snap(receipt());
    // All of them at the same time
    expect(performance.now() - started).toBeLessThan(slow + 300);
    expect(tips).toEqual(['−$0.11 at Sheng Siong, Far, 18 km']);
    expect(savingOf(result!)).toBe(0);
  });
  test('E2 the postal codes as receipts print them, on both receipts', async () => {
    for (const [there, here] of [['S118000', 'S570101'], ['S(118000)', 'S(570101)'], ['Singapore 118000', 'Singapore 570101']]) {
      const it = shopper({ slow: 20 });
      await it.snap(receipt({ shop: SS, postal_code: there }, [item(LINE, 1.05)]));
      expect((await it.snap(receipt({ postal_code: here }))).tips, here).toEqual(['−$0.11 at Sheng Siong, Far, 18 km']);
    }
  });
  test('E2 the number of the outlet is not taken for the postal code', async () => {
    const from = async (address: string) => (await tip([[SS, 105, '118000']], { postal_code: '', address })).tips;
    expect(await from('Outlet 118000, 1 Bishan Road S(570101)')).toEqual(['−$0.11 at Sheng Siong, Far, 18 km']);
    expect(await from('Outlet 570101, 1 Jurong West S(118000)')).toEqual(['−$0.11 at Sheng Siong, 100 m away']);
  });
  test('E2 the day after the map service was down', async () => {
    let works = false;
    let said = receipt({ shop: SS, postal_code: '118000' }, [item(LINE, 1.05)]);
    const { send, clock } = start({ text: FILE, reader: async () => ({ answer: said, dollars: 0 }), locate: async postal => {
      await Bun.sleep(50);
      if (!works) throw new Error('down');
      return POINTS[postal] ?? null;
    } });
    await send();
    said = receipt();
    expect((await answerOf(await send())).far).toEqual({});
    works = true;
    clock.now = new Date(NOON.getTime() + 86_400_000);
    expect((await answerOf(await send())).far).toMatchObject({ [PANDA]: { [SS]: { price: 105, away: 18_000 } } });
  });
  test('E3 a near one, and a cheaper one far away', async () => expect((await tip([[SS, 105, '100600'], [SS, 95, '118000']])).tips).toEqual(['−$0.11 at Sheng Siong, 600 m away']));
  test('E4 exactly 2 km away', async () => expect((await tip([[SS, 105, '102000']])).tips).toEqual(['−$0.11 at Sheng Siong, 2 km away']));
  test('E5 2.1 km away', async () => expect((await tip([[SS, 105, '102100']])).tips).toEqual(['−$0.11 at Sheng Siong, Far, 2.1 km']));
  test('E6 no postal code', async () => expect((await tip([[SS, 105]])).tips).toEqual(['−$0.11 at Sheng Siong']));
  test('E7 no postal code on the shopper’s receipt', async () => expect((await tip([[SS, 105, '100600']], { postal_code: '' })).tips).toEqual(['−$0.11 at Sheng Siong']));
  test('E8 paid at Giant, and FairPrice is cheaper', async () => {
    const it = shopper();
    // From a FairPrice with a place, and still without a distance
    await it.snap(receipt({ postal_code: '100600' }, [item(LINE, 1.05)]));
    expect((await it.snap(receipt({ shop: 'Giant' }))).tips).toEqual(['−$0.11 at FairPrice']);
  });
  test('E9 the newest is not cheaper', async () => expect((await tip([[SS, 105, '100600', '2026-12-10'], [SS, 120, '100600']])).tips).toEqual([]));
  test('E10 an old one', async () => expect((await tip([[SS, 105, '100600', '2026-11-01']])).tips).toEqual([]));
  test('E11 the cheapest that is not far', async () => expect((await tip([[SS, 105, '100600'], ['Giant', 100]])).tips).toEqual(['−$0.16 at Giant']));
  test('E12 another FairPrice', async () => expect((await tip([['FairPrice', 105]])).tips).toEqual([]));
  test('E13 the map service does not answer', async () => expect((await tip([[SS, 105, '100600']], {}, { map: false })).tips).toEqual(['−$0.11 at Sheng Siong']));
  test('E14 no other price for anything', async () => expect((await tip([])).result).toMatchObject({ items: [], unknown: true }));

  test('far ones are last, and only the others count', async () => {
    const text = `${HEAD}Meiji Hello Panda Milk,50g,,${LINE},,,,\nRice,5kg,,RICE,2026-12-20,,9.00,\n`;
    const it = shopper({ text });
    it.book.put(PANDA, { shop: SS, postal: '118000', price: 50, day: DAY });
    it.book.addBranch(SS, '118000');
    it.book.setPoint('118000', POINTS['118000']!);
    const { tips, result } = await it.snap(receipt({}, [item(LINE, 1.16), item('RICE', 10)]));
    expect(tips).toEqual(['−$1.00 at Sheng Siong', '−$0.66 at Sheng Siong, Far, 18 km']);
    expect([amount(result!.paid), less(savingOf(result!))]).toEqual(['11.16', '−$1.00']);
  });
});

test('every numbered row in docs/logic.md has a test with its number', () => {
  const rows = [...readFileSync(join(HOME, '../docs/logic.md'), 'utf8').matchAll(/^\| *([A-Z]\d+) *\|/gm)].map(m => m[1]!);
  const files = [import.meta.path, ...['accounts.test.ts', 'shelf.test.ts'].map(name => join(import.meta.dir, name))].map(path => readFileSync(path, 'utf8')).join('\n');
  const tests = [...files.matchAll(/^\s*test\('([A-Z]\d+) /gm)].map(m => m[1]!);
  expect(rows.length).toBeGreaterThan(40);
  expect([...new Set(tests)]).toEqual(rows);
});
