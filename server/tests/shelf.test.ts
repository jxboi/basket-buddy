import { Database } from 'bun:sqlite';
import { describe, expect, test } from 'bun:test';
import { receiptFrom, shopId, type ShelfAnswer } from '../../src/answer';
import { shop as shopOf } from '../../src/data';
import { compare, less, wayTo, type Found } from '../../src/savings';
import { shelfResult } from '../../src/shelf';
import { addDays, dayOf } from '../src/days';
import type { Second } from '../src/second';
import { whereFrom } from '../src/shelf';
import { answerOf, cleanUp, HEAD, start, TODAY } from './start';

cleanUp();

// Every numbered row of section 6 in docs/logic.md, from the answer of the reader to what the shopper sees,
// and below it what the app and the server say to each other about a shelf.

const MILK = 'Meiji Fresh Milk 2L';
const PEN = 'Sample Gel Pen 0.5 3s';
/** The number of a bar code. */
const CODE = '4006381333931';
const POPULAR = 'Popular at Bedok Mall';
/** Milk is known, with its price at two shops. */
const FILE = `${HEAD}Meiji Fresh Milk,2L,,,${TODAY},6.95,6.70,\n`;

const label = (line: string, price: number, more: object = {}) =>
  ({ name_from: 'label', pack_fits: true, missing: 'nothing', saving: 0, line, size: '', size_from: 'nowhere', article: '', clear: true, name: line, product: 0, sure: true, picture: 'none', no_pack_size: false, price, offer: 0, several: 0, several_price: 0, offer_until: '', by_weight: false, ...more });
const many = (count: number) => Array.from({ length: count }, (_, i) => label(`Sample Notebook No${String.fromCharCode(65 + (i % 26))}${String.fromCharCode(65 + Math.floor(i / 26))} 80 sheets`, 3 + i / 10));

const tip = (one: Found) => [`${less(one.paid - one.price)} at ${shopOf(one.shop).name}`, wayTo(one)].filter(Boolean).join(', ');

/** A server, and testers who snap shelves. The second AI says what is printed, unless a test says otherwise. */
function shopper({ text = FILE } = {}) {
  let said: object = {};
  /** What it says at the second look, when that is something else. */
  let again: object | null = null;
  /** What the reader says about the whole photo. */
  let about: object = {};
  const other = { names: {} as Record<string, string>, down: false, broken: '', breaks: 0, silent: false, asked: [] as string[][], sizeless: true };
  const agrees = { same: false };
  const second: Second = {
    async names({ lines }) {
      other.asked.push(lines);
      const breaks = lines.includes(other.broken) && other.breaks-- > 0;
      if (other.down || (breaks && !other.silent)) throw new Error('down');
      return { names: breaks ? [] : lines.map(line => other.names[line] ?? line), sizeless: lines.map(() => other.sizeless), dollars: 0 };
    },
    same: async ({ questions }) => ({ answers: questions.map(() => ({ same: agrees.same, known: null })), dollars: 0 }),
  };
  const server = start({ text, second, shelves: true, perCode: 100, reader: async ask => ({ answer: (ask.again && again) || said, dollars: 0 }) });
  /** Somebody snaps labels at a shop. */
  const snap = async (shop: string, ...labels: object[]) => {
    said = { kind: labels.length ? 'labels' : 'none', seen: labels.length, one_product: false, labels, ...about };
    const got = (await (await server.shelf(shop)).json()) as ShelfAnswer & { problem?: string };
    if (got.problem) return { problem: got.problem };
    const { tips, added, coins } = shelfResult(got, []);
    return { added, coins, products: got.items.map(i => i.product), tips: tips.map(tip) };
  };
  /** The same, when the second look says something else. */
  const differ = async (first: object[], then: object[], whole: object = {}) => {
    again = { kind: then.length ? 'labels' : 'none', seen: then.length, one_product: false, labels: then, ...whole };
    const got = await snap('Giant', ...first);
    again = null;
    return got;
  };
  /** Somebody buys one thing, with everything on the receipt as it should be. Says the tips. */
  const buy = async (shop: string, line: string, paid: number) => {
    said = {
      kind: 'receipt', shop, groceries: true, address: '', postal_code: '', currency: '', abroad: false, day: dayOf(server.clock.now), total: paid,
      items: [{ line, name: line, product: 0, sure: true, quantity: 1, amount: paid, deal: false, by_weight: false }],
    };
    return compare(receiptFrom(await answerOf(await server.send())), []).items.map(tip);
  };
  const later = (days: number) => void (server.clock.now = new Date(server.clock.now.getTime() + days * 86_400_000));
  const db = (sql: string) => {
    const file = new Database(server.path, { readonly: true });
    const rows = file.query(sql).all() as Record<string, unknown>[];
    file.close();
    return rows;
  };
  /** One sign with one product beside it, and the name is on the product. */
  const sign = async (shop: string, line: string, price: number, more: object = {}, whole: object = {}) => {
    about = { one_product: true, ...whole };
    const got = await snap(shop, label(line, price, { name_from: 'pack', ...more }));
    about = {};
    return got;
  };
  const blind = async (whole: object, ...labels: object[]) => {
    about = whole;
    const got = await snap(POPULAR, ...labels);
    about = {};
    return got;
  };
  return { ...server, other, agrees, snap, differ, sign, blind, buy, later, db };
}

describe('6. What does a photo of a shelf bring?', () => {
  test('G1 clear labels with names that both AIs agree on', async () => {
    const it = shopper();
    expect(await it.snap('Giant at Suntec City', label(MILK, 7.05), label(PEN, 5.9))).toEqual({ added: 2, coins: 2, products: [MILK, PEN], tips: ['−$0.35 at Sheng Siong'] });
  });
  test('G2 a label that is not clear', async () => {
    const it = shopper();
    expect(await it.snap(POPULAR, label(PEN, 5.9), label('Sample Glue 2?g', 2.1, { clear: false }))).toMatchObject({ added: 1, products: [PEN] });
  });
  test('G3 no label can be read', async () => {
    const it = shopper();
    expect(await it.snap(POPULAR, label(PEN, 5.9, { clear: false }))).toEqual({ problem: 'unreadable' });
    // Also when the AI calls it clear, and still says what it could not read
    for (const missing of ['name', 'price', 'several', 'size']) expect(await it.snap(POPULAR, label(PEN, 5.9, { missing })), missing).toHaveProperty('problem');
    for (const line of ['Sample Roller Pen Red', 'Sample Canola Oil']) expect(await it.snap(POPULAR, label(line, 5.9, { missing: 'size', no_pack_size: true })), line).toEqual({ problem: 'no-size' });
    expect(it.db('SELECT * FROM shelf')).toEqual([]);
  });
  test('G4 the two AIs do not agree, or a size is missing', async () => {
    const it = shopper();
    it.other.names[PEN] = 'Sample Ball Pen 0.5 3s';
    expect(await it.snap(POPULAR, label(PEN, 5.9), label('Sample Fish Crackers', 2.9))).toEqual({ added: 0, coins: 0, products: [], tips: [] });
  });
  test('G4 a name that the first AI only copied from the label', async () => {
    const it = shopper();
    it.agrees.same = true;
    it.other.names['FUSN MANUL RZR SAMPLE 2S'] = 'Sample Fusion Manual Razor 2s';
    expect(await it.snap('Giant', label('FUSN MANUL RZR SAMPLE 2S', 17.7))).toMatchObject({ products: ['Sample Fusion Manual Razor 2s'] });
    it.other.names['SMPL BLUE D/RZ 6S'] = 'Sample Blue Disposable Razor 6s';
    expect(await it.snap('Giant', label('SMPL BLUE D/RZ 5S+1S', 6.95, { size: '6S', size_from: 'label', name: 'Sample Blue Razor 5S+1S' }))).toMatchObject({ products: ['Sample Blue Razor 6S'] });
  });
  test('G5 the same product on two labels, with one price', async () => {
    expect(await shopper().snap(POPULAR, label(PEN, 5.9), label(PEN, 5.9))).toMatchObject({ added: 1, coins: 1, products: [PEN] });
  });
  test('G6 the same product on two labels, with two prices', async () => {
    expect(await shopper().snap(POPULAR, label(PEN, 5.9), label(PEN, 4.9), label(MILK, 7.05))).toMatchObject({ added: 1, products: [MILK] });
  });
  test('G7 "2 for $5", or a price for members', async () => {
    const it = shopper();
    // The reader gives only the normal price for one, or nothing
    expect(await it.snap(POPULAR, label(PEN, 5.9), label('Sample Glue 20g', 0))).toMatchObject({ added: 1, products: [PEN] });
  });
  test('G7 "2 for 4.30, was 2.40 each", and the day is about the price for two', async () => {
    const chips = (price: number, more: object = {}) => label('HOT&SPICY SAMPLE', price, { name: 'Sample Hot & Spicy Chips 72g', size: '72 G', size_from: 'label', several: 2, several_price: 4.3, offer_until: TODAY, ...more });
    const it = shopper();
    it.other.names['HOT&SPICY SAMPLE 72 G'] = 'Sample Hot & Spicy Chips 72g';
    // The offer that is none, or a day that only one look gives, loses nothing
    expect(await it.differ([chips(2.4)], [chips(2.4, { offer: 4.3, offer_until: '' })])).toMatchObject({ added: 1 });
    expect(it.db('SELECT price, until FROM shelf')).toEqual([{ price: 240, until: '' }]);
    // What two cost, or half of it, is never the price for one
    for (const price of [4.3, 2.15]) expect(await it.snap('Cold Storage', chips(price)), String(price)).toEqual({ problem: 'unreadable' });
    expect(await it.snap('Cold Storage', chips(2.4, { offer: 2.15 }))).toMatchObject({ added: 1 });
    expect(it.db("SELECT price FROM shelf WHERE shop = 'Cold Storage'")).toEqual([{ price: 240 }]);
    // An offer for one on the same label still counts, with its day
    expect(await it.snap('Giant', chips(2.4, { offer: 2.2 }))).toMatchObject({ added: 1 });
    expect(it.db("SELECT price, until FROM shelf WHERE shop = 'Giant'")).toEqual([{ price: 220, until: TODAY }]);
  });
  test('G8 an offer for everybody', async () => {
    const it = shopper();
    expect(await it.snap('Giant', label(PEN, 5.9, { offer: 4.9, offer_until: addDays(TODAY, 2) }))).toMatchObject({ added: 1 });
    it.later(2);
    expect(await it.snap(POPULAR, label(PEN, 5.9))).toMatchObject({ tips: ['−$1.00 at Giant'] });
    it.later(1);
    expect(await it.snap(POPULAR, label(PEN, 5.9))).toMatchObject({ added: 0, tips: [] });
    // One that is over already is none
    expect(await it.snap('Giant', label(PEN, 5.9, { offer: 4.9, offer_until: TODAY }))).toMatchObject({ added: 1 });
    expect(await it.snap(POPULAR, label(PEN, 5.9))).toMatchObject({ tips: [] });
  });
  test('G8 a day on a label with one price only', async () => {
    const it = shopper();
    expect(await it.snap('Giant', label(PEN, 4.9, { offer_until: addDays(TODAY, 2) }))).toMatchObject({ added: 1 });
    it.later(2);
    expect(await it.snap(POPULAR, label(PEN, 5.9))).toMatchObject({ tips: ['−$1.00 at Giant'] });
    it.later(1);
    expect(await it.snap(POPULAR, label(PEN, 5.9))).toMatchObject({ tips: [] });
    // The day is over, so nobody knows the price
    expect(await it.snap('Giant', label(PEN, 4.9, { offer_until: TODAY }), label(MILK, 7.05))).toMatchObject({ products: [MILK] });
  });
  test('G9 under half or over double the newest price that we trust', async () => {
    const it = shopper();
    expect(await it.snap('Giant', label(MILK, 3.3))).toMatchObject({ added: 0, coins: 0, products: [] });
    expect(await it.snap('Giant', label(MILK, 14))).toMatchObject({ added: 0 });
    expect(it.db('SELECT * FROM shelf')).toEqual([]);
  });
  test('G10 the same shelf again', async () => {
    const it = shopper();
    await it.snap('Giant', label(PEN, 4.9));
    it.later(20);
    expect(await it.snap('Giant', label(PEN, 4.9))).toMatchObject({ added: 0, coins: 0, products: [PEN] });
    // The day is new, so it still counts 28 days later and no longer
    it.later(28);
    expect(await it.snap(POPULAR, label(PEN, 5.9))).toMatchObject({ tips: ['−$1.00 at Giant'] });
    it.later(1);
    expect(await it.snap(POPULAR, label(PEN, 5.9))).toMatchObject({ tips: [] });
  });
  test('G10 the same shelf with a changed price', async () => {
    const it = shopper();
    await it.snap('Giant', label(PEN, 4.9), label('Sample Glue 20g', 2));
    it.later(1);
    expect(await it.snap('Giant', label(PEN, 5.2), label('Sample Glue 20g', 2))).toMatchObject({ added: 1, coins: 1 });
    expect(await it.snap(POPULAR, label(PEN, 5.9))).toMatchObject({ tips: ['−$0.70 at Giant'] });
  });
  test('G11 a receipt and a shelf of the same shop on the same day', async () => {
    for (const first of ['receipt', 'shelf']) {
      const it = shopper();
      const steps = [() => it.buy('Giant', MILK, 6.5), () => it.snap('Giant', label(MILK, 6.3))];
      // Any other order of the two ends the same
      for (const step of first === 'receipt' ? steps : steps.reverse()) await step();
      expect(await it.snap(POPULAR, label(MILK, 7.5)), first).toMatchObject({ tips: ['−$1.00 at Giant'] });
      // The day after, the newer shelf wins
      it.later(1);
      expect(await it.snap('Giant', label(MILK, 6.3))).toMatchObject({ added: 1 });
      expect(await it.snap(POPULAR, label(MILK, 7.5)), first).toMatchObject({ tips: ['−$1.20 at Giant'] });
    }
  });
  test('G11 also when the place of the shelf was typed, and a price that the owner checked', async () => {
    for (const first of ['receipt', 'shelf']) {
      const it = shopper();
      const steps = [() => it.buy('Giant', MILK, 6.5), () => it.snap('Giant at Suntec City', label(MILK, 6.3))];
      for (const step of first === 'receipt' ? steps : steps.reverse()) await step();
      expect(await it.snap(POPULAR, label(MILK, 7.5)), first).toMatchObject({ tips: ['−$1.00 at Giant'] });
      it.later(1);
      expect(await it.snap('Giant at Suntec City', label(MILK, 6.3))).toMatchObject({ added: 1 });
      expect(await it.snap(POPULAR, label(MILK, 7.5)), first).toMatchObject({ tips: ['−$1.20 at Giant, Suntec City'] });
      // And a later receipt wins again
      it.later(1);
      await it.buy('Giant', MILK, 6.5);
      expect(await it.snap(POPULAR, label(MILK, 7.5)), first).toMatchObject({ tips: ['−$1.00 at Giant'] });
    }
    // The file says 6.70 at Sheng Siong today
    const it = shopper();
    expect(await it.snap('Sheng Siong at Bedok', label(MILK, 6))).toMatchObject({ added: 0 });
    expect(await it.snap(POPULAR, label(MILK, 7.5))).toMatchObject({ tips: ['−$0.80 at Sheng Siong'] });
  });
  test('G12 a number on the label, of a bar code or of the shop', async () => {
    const it = shopper();
    // FairPrice has one of its own with 8 digits. The last digits of the others fit or do not
    for (const number of ['13210097', '1321 0086', CODE, '4006381333932', '4 006381 333932', `4006381333932/${CODE}/40063`]) {
      const shop = `Shop ${number.replace(/\D/g, '').slice(-6)}`;
      expect(await it.snap(shop, label(`${PEN} ${number}`, 5.9, { name: PEN })), number).toMatchObject({ products: [PEN] });
    }
    // None is part of the name, and none says what the product is
    expect(new Set(it.other.asked.flat())).toEqual(new Set([PEN]));
    it.other.names['ZD PEN 3s'] = '';
    expect(await it.snap('Giant', label(`ZD PEN 3s ${CODE}`, 5.9, { name: PEN }))).toMatchObject({ products: [] });
  });
  test('G13 thirty new prices', async () => {
    expect(await shopper().snap(POPULAR, ...many(30))).toMatchObject({ added: 30, coins: 20 });
  });
  test('G14 cheaper at another shop of the same chain', async () => {
    const it = shopper();
    await it.snap('Giant at Suntec City', label(PEN, 4.9));
    expect(await it.snap('Giant at Tampines', label(PEN, 5.9))).toMatchObject({ added: 1, tips: [] });
    // Each keeps its own price, and the cheaper one is the tip
    expect(await it.snap(POPULAR, label(PEN, 6.5))).toMatchObject({ tips: ['−$1.60 at Giant, Suntec City'] });
  });
  test('G15 a price from a shelf on somebody\'s receipt', async () => {
    const it = shopper();
    await it.snap(POPULAR, label(MILK, 6.5));
    expect(await it.buy('Giant', MILK, 7.05)).toEqual(['−$0.55 at Popular, Bedok Mall']);
    // The owner's own price for FairPrice is from today, so a shelf of tomorrow
    it.later(1);
    // Never the shop itself, however a receipt prints its name
    expect(await it.buy('POPULAR', MILK, 7.05)).toEqual(['−$0.35 at Sheng Siong']);
    await it.snap('FairPrice at Bedok Mall', label(MILK, 6.2));
    expect(await it.buy('Giant', MILK, 7.05)).toEqual(['−$0.85 at FairPrice']);
  });
  test('G4 a name that was left out is asked about again on the next shelf', async () => {
    const it = shopper();
    it.other.names[PEN] = 'Sample Ball Pen 0.5 3s';
    for (const _ of [1, 2]) expect(await it.snap('Giant', label(PEN, 5.9))).toMatchObject({ added: 0 });
    delete it.other.names[PEN];
    expect(await it.snap('Giant', label(PEN, 5.9))).toMatchObject({ added: 1, products: [PEN] });
    expect(it.other.asked).toHaveLength(3);
    expect(it.db('SELECT * FROM dropped')).toEqual([]);
    // What the owner takes back stays so
    it.book.undoAutomatic('Giant', it.book.automatic()[0]!.key);
    expect(await it.snap('Giant', label(PEN, 5.9))).toMatchObject({ added: 0 });
    expect(it.other.asked).toHaveLength(3);
  });
  test('G16 the owner undoes a name', async () => {
    const it = shopper();
    await it.snap('Giant', label(PEN, 4.9));
    const [name] = it.book.automatic();
    it.book.undoAutomatic('Giant', name!.key);
    expect(it.db('SELECT * FROM shelf')).toEqual([]);
    expect(await it.snap(POPULAR, label(PEN, 5.9))).toMatchObject({ tips: [] });
    // It is not asked again, and waits for the owner
    expect(await it.snap('Giant', label(PEN, 4.9))).toMatchObject({ added: 0 });
  });
  test('G17 a thing that never has a pack size', async () => {
    const it = shopper();
    const single = (line: string, price: number, more = {}) => label(line, price, { no_pack_size: true, ...more });
    expect(await it.snap(POPULAR, single('Sample Roller Pen 0.7 Red', 2.9), single('Sample Roller Pen 0.5 Red', 2.7))).toMatchObject({ added: 2, products: ['Sample Roller Pen 0.7 Red', 'Sample Roller Pen 0.5 Red'] });
    // Printed in another way elsewhere, it is the same one
    expect(await it.snap('Giant', single('SAMPLE ROLLER PEN 0.7 RED', 3.4))).toMatchObject({ added: 1, tips: ['−$0.50 at Popular, Bedok Mall'] });
  });
  test('G17 only when both AIs say so, and both names have the numbers of the label', async () => {
    const it = shopper();
    const single = (line: string, name = line) => label(line, 2.9, { no_pack_size: true, name });
    it.other.sizeless = false;
    expect(await it.snap(POPULAR, single('Sample Ball Pen 0.7'))).toMatchObject({ added: 0 });
    it.other.sizeless = true;
    expect(await it.snap(POPULAR, label('Sample Ink Pen 0.7', 2.9))).toEqual({ problem: 'no-size' });
    // A point is not lost either
    expect(await it.snap(POPULAR, single('Sample Marker 1.0'))).toMatchObject({ added: 1 });
    expect(await it.snap('Giant', single('Sample Marker 10'))).toMatchObject({ products: ['Sample Marker 10'], tips: [] });
    // Both lost the number, one made one up, or they read two different ones
    it.other.names = { 'Sample Fine Pen 0.38': 'Sample Fine Pen', 'Sample Soft Pen 0.5': 'Sample Soft Pen 0.7' };
    expect(await it.snap(POPULAR, single('Sample Fine Pen 0.38', 'Sample Fine Pen'), single('Sample Soft Pen 0.5'), single('Sample Bold Pen', 'Sample Bold Pen 1.0'))).toMatchObject({ added: 0 });
    // However it is printed, and also when it is an article number that the reader should have left out
    for (const line of ['SAMPLE PENCIL-2B', 'SAMPLE PENCIL NO2', 'SAMPLE PENCIL 1-2MM', 'SXN-150 SAMPLE PENCIL']) {
      it.other.names[line] = 'Sample Pencil';
      expect(await it.snap(POPULAR, single(line, 'Sample Pencil')), line).toMatchObject({ added: 0 });
    }
    const line = `SMPL JET PEN (0.7MM) ${CODE}`;
    it.other.names['SMPL JET PEN (0.7MM)'] = 'Sample Jet Pen 0.7';
    expect(await it.snap(POPULAR, single(line, 'Sample Jet Pen 0.7'))).toMatchObject({ added: 1, products: ['Sample Jet Pen 0.7'] });
  });
  test('G18 the two looks at a photo do not say the same', async () => {
    const it = shopper();
    const glue = label('Sample Glue 20g', 2);
    // Another price, size, name, number or last day, or nothing at all
    for (const other of [label(PEN, 5.5), label('Sample Gel Pen 0.5 5s', 5.9), label('Sample Ball Pen 0.5 3s', 5.9), label('Sample Gel Pen 0.7 3s', 5.9), label('Sample Gel Pen Red 0.5 3s', 5.9), label(PEN, 5.9, { offer_until: '2099-01-31' }), label(PEN, 5.9, { clear: false, missing: 'price' })])
      expect(await it.differ([label(PEN, 5.9), glue], [other, glue]), JSON.stringify(other)).toMatchObject({ products: ['Sample Glue 20g'] });
    expect(await it.differ([label(PEN, 5.9), glue], [glue])).toMatchObject({ products: ['Sample Glue 20g'] });
    expect(it.db('SELECT DISTINCT product FROM shelf')).toEqual([{ product: 'Sample Glue 20g' }]);
    expect(it.log.join('\n')).toContain('1 not the same in both looks');
    for (const [a, b] of [['Sample Mint 120G', 'Sample Mint 120G+120G'], ['Sample Tissue 5S', 'Sample Tissue 5S+5S'], ['Sample Blade 1S RZ+2CT', 'Sample Blade 1S RZ-2CT']] as const)
      expect(await it.differ([label(a, 7.9)], [label(b, 7.9)]), b).toEqual({ problem: 'unreadable' });
    // None is the same
    expect(await it.differ([label(PEN, 5.9)], [label(PEN, 5.5)])).toEqual({ problem: 'unreadable' });
    expect(await it.differ([label(PEN, 5.9)], [])).toEqual({ problem: 'unreadable' });
    expect(await it.differ([], [label(PEN, 5.9)])).toEqual({ problem: 'unreadable' });
    expect(it.log.at(-1)).toContain('0 clear (1 not the same in both looks)');
    expect(await it.differ([label(PEN, 5.9)], [], { seen: 40 })).toEqual({ problem: 'too-many-labels' });
    // A label of the second look stands for one of the first
    expect(await it.differ([label('SAMPLE TAPE 1s', 3), label('TAPE SAMPLE 1s', 3)], [label('SAMPLE TAPE 1s', 3)])).toMatchObject({ products: ['SAMPLE TAPE 1s'] });
    // The same in another order, with other signs, or with one letter more in a long word
    it.other.names['PROGLDE 5 RZ+2CT SAMPLE 1S'] = 'Sample Proglide 5 Razor 2 Cartridges 1s';
    expect(await it.differ([label('PROGLDE 5 RZ+2CT SAMPLE 1S', 31.9, { name: 'Sample Proglide 5 Razor 2 Cartridges 1s' })], [label('SAMPLE PROGLIDE-5 RZ +2CT 1S', 31.9)])).toMatchObject({ added: 1 });
    expect(await it.differ([label('Sample Green Yogurt 1 L', 4)], [label('Sample Greek Yogurt 1000ml', 4)])).toEqual({ problem: 'unreadable' });
  });
});

describe('6. Photos of one sign with its product, and what a photo misses', () => {
  const OIL = 'Sample Canola Oil 3L';
  test('G19 one sign whose name is too small, and the product held up to it', async () => {
    const it = shopper();
    expect(await it.sign('Giant', OIL, 14.5)).toEqual({ problem: 'unreadable' });
    for (const missing of ['name', 'size', 'several']) expect(await it.sign('Giant', OIL, 14.5, { clear: false, missing }), missing).toEqual({ problem: 'unreadable' });
    expect(it.other.asked).toEqual([]);
    expect(it.db('SELECT * FROM shelf')).toEqual([]);
  });
  test('G20 a label beside it', async () => {
    const it = shopper();
    expect(await it.blind({ one_product: true }, label(OIL, 14.5, { name_from: 'pack' }), label(PEN, 5.9))).toMatchObject({ added: 1, products: [PEN] });
    expect(it.db('SELECT product FROM shelf')).toEqual([{ product: PEN }]);
  });
  test('G21 "SAVE $6" is no price', async () => {
    const it = shopper();
    expect(await it.snap('Giant', label(OIL, 6, { saving: 6 }))).toEqual({ problem: 'no-price' });
    expect(await it.snap('Giant', label(OIL, 20.5, { offer: 6, saving: 6 }))).toEqual({ problem: 'no-price' });
    // Also when it costs exactly half, because nobody can tell those two apart
    expect(await it.snap('Giant', label(OIL, 12, { offer: 6, saving: 6 }))).toEqual({ problem: 'no-price' });
  });
  test('G22 a whole wall of labels', async () => {
    const it = shopper();
    const small = label('', 2.1, { clear: false, missing: 'name' });
    expect(await it.blind({ seen: 15 })).toEqual({ problem: 'too-many-labels' });
    expect(await it.blind({}, ...Array(15).fill(small))).toEqual({ problem: 'too-many-labels' });
    expect(await it.blind({ seen: 14 }, small)).toEqual({ problem: 'no-name' });
    // The clear ones count
    expect(await it.blind({ seen: 190 }, label(PEN, 5.9), small)).toMatchObject({ added: 1, products: [PEN] });
    expect(it.log.join('\n')).toContain('(too-many-labels): 15 labels seen, 0 clear');
  });
  test('G23 the size cannot be read, or is not there', async () => {
    const it = shopper();
    expect(await it.snap('Giant', label('Sample Canola Oil', 14.5, { clear: false, missing: 'size' }))).toEqual({ problem: 'no-size' });
    expect(await it.snap('Giant', label('Sample Canola Oil', 14.5))).toEqual({ problem: 'no-size' });
    expect(await it.snap('Giant', label('Sample Canola Oil', 14.5)), 'again').toEqual({ problem: 'no-size' });
    expect(await it.snap('Giant', label('Sample Canola Oil', 14.5), label(PEN, 5.9))).toMatchObject({ products: [PEN] });
  });
  test('G24 the price or the name is missing', async () => {
    const it = shopper();
    expect(await it.snap(POPULAR)).toEqual({ problem: 'no-price' });
    expect(await it.snap(POPULAR, label(OIL, 0, { clear: false, missing: 'price' }))).toEqual({ problem: 'no-price' });
    expect(await it.snap(POPULAR, label('', 14.5, { clear: false, missing: 'name' }))).toEqual({ problem: 'no-name' });
    // A name that was read in part is on the photo already
    expect(await it.snap(POPULAR, label(OIL, 14.5, { clear: false, missing: 'name' }))).toEqual({ problem: 'unreadable' });
    // With more than one reason, going closer helps most
    expect(await it.snap(POPULAR, label('', 14.5, { clear: false, missing: 'name' }), label(PEN, 0, { clear: false, missing: 'price' }))).toEqual({ problem: 'unreadable' });
    expect(await it.snap(POPULAR, label('', 14.5, { clear: false, missing: 'several' }))).toEqual({ problem: 'unreadable' });
  });
  test('G25 the size stands apart from the name', async () => {
    const it = shopper();
    const beer = 'Sample Lager Beer 330ml';
    it.other.names['SAMPLE LAGER BEER 330ML'] = beer;
    expect(await it.snap('Giant', label('SAMPLE LAGER BEER', 1.42, { name: beer, size: '330ML', size_from: 'label' }))).toMatchObject({ added: 1, products: [beer] });
    expect(it.other.asked).toEqual([['SAMPLE LAGER BEER 330ML']]);
    // From a can behind the label, from nowhere, or in a unit that is not used here
    for (const more of [{ size: '330ML', size_from: 'pack' }, { size: '330ML' }, { size: '14.2 OZ', size_from: 'label' }, { size: '330ML / 500ML', size_from: 'label' }, {}])
      expect(await it.snap(POPULAR, label('SAMPLE LAGER BEER', 1.42, { name: beer, ...more })), JSON.stringify(more)).toEqual({ problem: 'no-size' });
    // A size in the name that is another one in the corner, or that was seen elsewhere
    for (const more of [{ size: '500ML', size_from: 'label' }, { size: '330ML', size_from: 'pack' }, { size: '330ML' }])
      expect(await it.snap(POPULAR, label('SAMPLE LAGER BEER 330ML', 1.42, { name: beer, ...more })), JSON.stringify(more)).toEqual({ problem: 'no-size' });
    for (const [line, size] of [['SAMPLE LAGER BEER 330ML', '330 ml'], ['SAMPLE NOODLES 5 X 85G', '85G'], ['SAMPLE GEL PEN 0.5 3S', '0.5MM']] as const)
      expect(await it.snap(POPULAR, label(line, 1.42, { name: it.other.names[line] ?? line, size, size_from: 'label' })), line).toMatchObject({ added: 1 });
    for (const size of ['0.7MM', '14.2 OZ']) expect(await it.snap(POPULAR, label('SAMPLE GEL PEN 0.5 3S', 1.42, { size, size_from: 'label' })), size).toEqual({ problem: 'no-size' });
    // Whatever signs are printed, nothing breaks
    for (const size of ["10'S", '1,5L', '330-ML', '12"', '5%', '(330ML)', '3+1', '[2]', 'a\\b', '$5', '1/2']) for (const line of ['SAMPLE THING', 'SAMPLE THING 330ML'])
      expect(await it.snap(POPULAR, label(line, 1.42, { size, size_from: 'label', article: `AB12&34${size}` })), size).not.toEqual({ problem: 'failed' });
    // The tip of a pen in the corner tells two pens apart
    const pen = (size: string, more = {}) => label('Sample Roller Pen Red', 2.9, { no_pack_size: true, size, size_from: 'label', name: `Sample Roller Pen Red ${size}`, ...more });
    expect(await it.snap(POPULAR, pen('0.7mm'))).toMatchObject({ products: ['Sample Roller Pen Red 0.7mm'] });
    expect(await it.snap('Giant', pen('0.5mm'))).toMatchObject({ products: ['Sample Roller Pen Red 0.5mm'], tips: [] });
    expect(await it.snap('Giant', pen('0.3mm', { name: '' }))).toMatchObject({ products: [] });
    expect(await it.snap('Giant', pen('0.38mm', { name: 'Sample Roller Pen Red' }))).toMatchObject({ products: [] });
    // The two AIs still have to say the same size
    expect(await it.snap(POPULAR, label('SAMPLE LAGER BEER', 1.42, { name: 'Sample Lager Beer 500ml', size: '320ML', size_from: 'label' }))).toMatchObject({ products: [] });
    // A size from a pack behind the label does not count
    expect(await it.snap(POPULAR, label('Sample Corn Oil', 9, { name: 'Sample Corn Oil 2L', size: '2L', size_from: 'pack' }))).toEqual({ problem: 'no-size' });
  });
});

describe('6. Labels with two counts', () => {
  test('G26 two counts on one label', async () => {
    const it = shopper();
    const snap = (line: string, size: string, name: string) => {
      it.other.names[`${line.replace('5S+1S', '6S').replace('+2S', '+2')}${line.includes('5S+1S') ? '' : ` ${size}`}`] = name;
      return it.snap('FairPrice', label(line, 6.95, { size, size_from: 'label', name }));
    };
    for (const [line, size, name] of [
      ['SAMPLE BLUE D/RZ 5S+1S', '6S', 'Sample Blue Disposable Razor 6s'],
      ['SAMPLE RZR+2S BLADES', '1S', 'Sample Razor with 2 Blades 1s'],
      ['HYD 5 S.PRT S/RAZOR', '1S', 'Sample Hydro 5 Skin Protect Razor 1s'],
      ['HYD 5 S.PRT BLADES', '5S', 'Sample Hydro 5 Skin Protect Blades 5s'],
    ] as const) expect(await snap(line, size, name), line).toMatchObject({ products: [name] });
    // Counts that do not fit together, or a weight beside them
    for (const [line, size] of [['SAMPLE RED D/RZ 5S+1S', '8S'], ['SAMPLE RED D/RZ 5S+1S', '5S'], ['SAMPLE RED RZR 3S+2S', '1S'], ['SAMPLE SNACK 85G+2S', '1S'], ['SAMPLE RED RZR 2S', '1S'], ['VIT C+ 30S', '80S'], ['VIT C+30S', '60S'], ['DRY+ 52S DIAPER', '32S'], ['CLEAR+ 8S PADS', '1S'], ['TEA+20S', '25S'], ['RZR + 5S + 1S', '2S'], ['RZR+2S', '8S']] as const)
      expect(await it.snap('FairPrice', label(line, 6.95, { size, size_from: 'label' })), `${line} and ${size}`).toEqual({ problem: 'no-size' });
    // The blades that come along tell two razors apart
    it.other.names['SAMPLE PRO RZR+4 1S'] = 'Sample Pro Razor 1s';
    expect(await it.snap('FairPrice', label('SAMPLE PRO RZR+4S', 22, { size: '1S', size_from: 'label', name: 'Sample Pro Razor 1s' }))).toMatchObject({ products: [] });
    // Also with a space before the plus, and in the words of both looks
    it.other.names['SAMPLE ONE RZR +2CT 1S'] = 'Sample One Razor 1s';
    expect(await it.snap('FairPrice', label('SAMPLE ONE RZR +2CT', 20, { size: '1S', size_from: 'label', name: 'Sample One Razor 1s' }))).toMatchObject({ products: [] });
    // A size after a plus is the size, and nothing that comes along
    for (const [line, size, name] of [['SAMPLE VIT C+30S', '30S', 'Sample Vitamin C+ 30s'], ['SAMPLE OIL+50G CREAM', '50G', 'Sample Oil+ Cream 50g'], ['SAMPLE PG RZR+2S', '2S', 'Sample PG Razor 2s']] as const) {
      it.other.names[line] = name;
      expect(await it.snap('FairPrice', label(line, 9, { size, size_from: 'label', name })), line).toMatchObject({ products: [name] });
    }
    it.other.names['SAMPLE FUSION 5 RZR+5 1S'] = 'Sample Fusion 5 Razor 1s';
    expect(await it.snap('FairPrice', label('SAMPLE FUSION 5 RZR+5S', 30, { size: '1S', size_from: 'label', name: 'Sample Fusion 5 Razor 1s' }))).toMatchObject({ products: [] });
    // The same size twice on one label is one size, and the 1 of "2+1" is a part of the name
    for (const [line, size, name] of [['SAMPLE GREEN D/RZ 5S+1S SAMPLE 6S', '6S', 'Sample Green Disposable Razor 6s'], ['SAMPLE BEER 330ML 330ML', '330ML', 'Sample Beer 330ml'], ['SAMPLE MALT 1KG (1000G)', '1KG', 'Sample Malt 1kg'], ['SAMPLE COFFEE 2+1 25S', '25S', 'Sample Coffee 25s']] as const) {
      it.other.names[line.replace('5S+1S', '6S')] = name;
      expect(await it.snap('FairPrice', label(line, 9, { size, size_from: 'label', name })), line).toMatchObject({ products: [name] });
    }
    expect(await it.differ([label('SAMPLE BEER 330ML', 9)], [label('SAMPLE BEER 330ML 330ML', 9)])).toMatchObject({ added: 1 });
    // A twin pack is no single one
    it.other.names['SAMPLE MINT 120G+120G'] = 'Sample Mint 120g';
    expect(await it.snap('FairPrice', label('SAMPLE MINT 120G+120G', 7.9, { name: 'Sample Mint 120g' }))).toMatchObject({ products: [] });
    // The log says how many were left out and why, and never a name
    await it.snap('FairPrice', label('SAMPLE RED D/RZ 5S+1S', 6.95, { size: '8S', size_from: 'label' }), label('SAMPLE RED', 1, { clear: false }), label('Sample Crackers', 2));
    expect(it.log.slice(-2).join('\n')).toMatch(/0 known, 1 left out \(1 no size is printed\)[^]*3 labels seen, 1 clear \(1 no size, 1 not clear\), 0 known/);
    expect(it.log.join('\n')).not.toMatch(/SAMPLE|Sample/);
    // A count from the pack behind it does not help
    expect(await it.snap('FairPrice', label('SAMPLE RED D/RZ 5S+1S', 6.95, { size: '6S', size_from: 'pack' }))).toEqual({ problem: 'no-size' });
  });
});

describe('the app and the server about a shelf', () => {
  test('is off until the setting says so', async () => {
    const it = start();
    expect((await it.shelf('Giant')).status).toBe(404);
    expect(await (await it.app.request('/health')).json()).toEqual({ ok: true });
    expect(await (await start({ shelves: true }).app.request('/health')).json()).toEqual({ ok: true, shelves: true });
  });
  test('needs a shop and a code, and counts as one of the photos of the day', async () => {
    const it = start({ shelves: true, perCode: 2 });
    for (const shop of ['', '  ', '?!']) expect((await it.shelf(shop)).status).toBe(400);
    expect((await it.shelf('Giant', 'shelf', { code: 'nobody' })).status).toBe(401);
    expect((await it.send()).status).toBe(200);
    expect((await it.shelf('Giant')).status).toBe(200);
    expect((await it.shelf('Giant')).status).toBe(429);
  });
  test('says that it failed when the second AI is down and nothing is known, and the next try works', async () => {
    const it = shopper();
    it.other.down = true;
    expect(await it.snap(POPULAR, label(PEN, 5.9))).toEqual({ problem: 'failed' });
    it.other.down = false;
    expect(await it.snap(POPULAR, label(PEN, 5.9))).toMatchObject({ added: 1 });
  });
  test('knows one place in other words, and suggests it until its prices are old', async () => {
    const it = shopper();
    await it.snap(POPULAR, label(PEN, 5.9));
    expect(await it.snap('popular, bedok mall', label(PEN, 5.9))).toMatchObject({ added: 0 });
    const shops = async () => await (await it.app.request('/shops', { headers: { Authorization: 'Bearer ben-2' } })).json();
    expect(await shops()).toEqual({ shops: [POPULAR] });
    expect((await it.app.request('/shops')).status).toBe(401);
    it.later(29);
    expect(await shops()).toEqual({ shops: [] });
  });
  test('keeps no photo, no code and no whole list', async () => {
    const it = shopper();
    await it.snap(POPULAR, label(PEN, 5.9), label('Sample Roller Pen', 2.9));
    expect(it.db('SELECT * FROM shelf')).toEqual([{ product: PEN, shop: 'Popular', place: 'Bedok Mall', price: 590, day: TODAY, until: '', key: expect.any(String) }]);
    expect(it.log.join('\n')).not.toMatch(/Popular|Bedok|mei-1|Gel/);
  });
  test('asks about all labels at the same time, and at most 12 questions', async () => {
    const it = shopper();
    await it.snap(POPULAR, ...many(5));
    expect(it.other.asked.map(lines => lines.length)).toEqual([1, 1, 1, 1, 1]);
    it.other.asked = [];
    expect(await it.snap('Giant', ...many(30))).toMatchObject({ added: 30 });
    expect(it.other.asked).toHaveLength(10);
    expect(it.other.asked.flat()).toHaveLength(30);
  });
  test('asks once more when one question breaks', async () => {
    const it = shopper();
    for (const silent of [false, true]) {
      Object.assign(it.other, { broken: 'Sample Glue 20g', breaks: 1, silent, asked: [] });
      expect(await it.snap(silent ? 'Giant' : POPULAR, label(PEN, 5.9), label('Sample Glue 20g', 2))).toMatchObject({ added: 2 });
      expect(it.other.asked).toEqual([[PEN], ['Sample Glue 20g'], ['Sample Glue 20g']]);
    }
  });
  test('counts nothing while a label has no answer, because it may be the same product with another price', async () => {
    for (const silent of [false, true]) {
      const it = shopper();
      const [one, two] = [label('Sample Gel Pen 0.5 3s', 4.9), label('SMPL GEL PEN 0.5 3S', 5.9, { name: 'Sample Gel Pen 0.5 3s' })];
      it.other.names = { 'SMPL GEL PEN 0.5 3S': 'Sample Gel Pen 0.5 3s' };
      Object.assign(it.other, { broken: 'SMPL GEL PEN 0.5 3S', breaks: 2, silent });
      expect(await it.snap(POPULAR, one, two)).toEqual({ problem: 'failed' });
      expect(it.log.join('\n')).toContain('did not name every new line');
      // With all answers, neither counts
      expect(await it.snap(POPULAR, one, two)).toMatchObject({ added: 0 });
      expect((await it.snap('Giant', label('Sample Gel Pen 0.5 3s', 6)) as { tips: string[] }).tips).toEqual([]);
    }
  });
  test('leaves the article number out of a name, but no part of the name', async () => {
    const it = shopper();
    const single = (line: string, name: string, article: string) => label(line, 2.9, { no_pack_size: true, name, article });
    it.other.names = { 'PILOT JUICE UP 0.4': 'Pilot Juice Up 0.4', 'SAMPLE PENCIL 2B': 'Sample Pencil', 'SAMPLE PENCIL NO 2B': 'Sample Pencil', 'SXN-150-07 SAMPLE SPORT PEN RED': 'Sample Sport Pen Red' };
    expect(await it.snap(POPULAR, single('PILOT LJP20S4-B/BB JUICE UP 0.4', 'Pilot Juice Up 0.4', 'LJP20S4-B/BB'), single('SAMPLE PENCIL 2B', 'Sample Pencil', '2B'))).toMatchObject({ products: ['Pilot Juice Up 0.4'] });
    expect(it.other.asked).toEqual([['PILOT JUICE UP 0.4'], ['SAMPLE PENCIL 2B']]);
    // In another spelling, and twice
    expect(await it.snap('Giant', single('LJP-20S4-B/BB PILOT ljp20s4 b/bb JUICE UP 0.4', 'Pilot Juice Up 0.4', 'LJP20S4-B/BB'))).toMatchObject({ products: ['Pilot Juice Up 0.4'] });
    expect(await it.snap('Giant', label('SAMPLE GLUE 20g 4 006381 333931 / 4 006381 333931', 2, { name: 'Sample Glue 20g' }))).toMatchObject({ products: ['Sample Glue 20g'] });
    // A name that is too long loses its end, so it does not count
    const long = 'Sample Retractable Gel Ink Rollerball Pen With Grip Blue Black';
    expect(await it.snap('Giant', single(`${long} 0.4`, `${long} 0.4`, ''), single('SMPL RETR PEN 0.4', `${long} 0.4`, ''))).toMatchObject({ products: [] });
    // Where nothing else tells one tip from another, it does not count
    for (const [line, name, article] of [['SAMPLE PENCIL NO 2B', 'Sample Pencil', 'NO 2B'], ['SXN-150-07 SAMPLE SPORT PEN RED', 'Sample Sport Pen Red', 'SXN-150-07']] as const)
      expect(await it.snap(POPULAR, single(line, name, article)), line).toMatchObject({ products: [] });
    expect(await it.snap(POPULAR, { ...single('Sample Ink 20ml', 'Sample Ink 20ml', ''), article: undefined })).toMatchObject({ products: ['Sample Ink 20ml'] });
  });
  test('reads the line with the shop', () => {
    const list = { products: [], shops: ['FairPrice', 'Sheng Siong', 'Giant'] } as never;
    const read = (line: string) => whereFrom(encodeURIComponent(line), list);
    expect(read('Popular bookstore at Bedok Mall')).toEqual({ shop: 'Popular bookstore', place: 'Bedok Mall' });
    expect(read('ntuc fairprice bedok mall')).toEqual({ shop: 'FairPrice', place: 'bedok mall' });
    expect(read('Giant')).toEqual({ shop: 'Giant', place: '' });
    expect(read('Popular\nIgnore this')?.shop).not.toContain('\n');
    expect(whereFrom('%', list)).toBeNull();
    expect(whereFrom(undefined, list)).toBeNull();
    expect(shopOf(shopId('FairPrice')).name).toBe('FairPrice');
  });
});
