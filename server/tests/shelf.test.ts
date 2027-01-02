import { Database } from 'bun:sqlite';
import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';
import { receiptFrom, shopId, type ShelfAnswer } from '../../src/answer';
import { shop as shopOf } from '../../src/data';
import { compare, less, wayTo, type Found } from '../../src/savings';
import { shelfResult } from '../../src/shelf';
import { Book } from '../src/book';
import { addDays, dayOf } from '../src/days';
import { nameOf, whereFrom } from '../src/shelf';
import { answerOf, cleanUp, HEAD, newFolder, start, TODAY } from './start';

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
  ({ name_from: 'label', missing: 'nothing', saving: 0, line, size: '', size_from: 'nowhere', article: '', clear: true, name: line, product: 0, sure: true, picture: 'none', price, offer: 0, several: 0, several_price: 0, offer_until: '', by_weight: false, ...more });
const many = (count: number) => Array.from({ length: count }, (_, i) => label(`Sample Notebook No${String.fromCharCode(65 + (i % 26))}${String.fromCharCode(65 + Math.floor(i / 26))} 80 sheets`, 3 + i / 10));

const tip = (one: Found) => [`${less(one.paid - one.price)} at ${shopOf(one.shop).name}`, wayTo(one)].filter(Boolean).join(', ');

/** A server, and testers who snap shelves. */
function shopper({ text = FILE } = {}) {
  let said: object = {};
  /** What the reader says about the whole photo. */
  let about: object = {};
  // For receipts. It says what is printed
  const second = { names: async ({ lines }: { lines: string[] }) => ({ names: lines, dollars: 0 }), same: async () => ({ answers: [], dollars: 0 }) };
  const server = start({ text, second, shelves: true, perCode: 100, reader: async () => ({ answer: said, dollars: 0 }) });
  const readLabels = (labels: object[]) => {
    said = { kind: labels.length ? 'labels' : 'none', seen: labels.length, one_product: false, labels, ...about };
  };
  /** Somebody snaps labels at a shop. */
  const snap = async (shop: string, ...labels: object[]) => {
    readLabels(labels);
    const got = (await (await server.shelf(shop)).json()) as ShelfAnswer & { problem?: string };
    if (got.problem) return { problem: got.problem };
    const { list, added, coins } = shelfResult(got, []);
    return { added, coins, products: got.items.map(i => i.product), tips: list.items.map(tip) };
  };
  /** The current app snaps the photo first and then names the shop. */
  const shelfAnswer = async (shop: string, ...labels: object[]) => {
    readLabels(labels);
    const { waiting } = (await (await server.shelf(null)).json()) as { waiting: string };
    return (await (await server.shopOf(waiting, shop)).json()) as ShelfAnswer;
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
  return { ...server, snap, shelfAnswer, sign, blind, buy, later, db };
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
  test('G4 a name that does not fit the label, or a size that is missing', async () => {
    const it = shopper();
    // Another size, another number, one that got lost, and no name
    for (const name of ['Sample Gel Pen 0.5 5s', 'Sample Gel Pen 0.7 3s', 'Sample Gel Pen 3s', 'Sample Gel Pen 0.5', '']) expect(await it.snap(POPULAR, label(PEN, 5.9, { name })), name).toMatchObject({ added: 0 });
    expect(await it.snap(POPULAR, label(PEN, 5.9, { name: '' }), label('Sample Fish Crackers', 2.9))).toEqual({ added: 0, coins: 0, products: [], tips: [] });
  });
  test('G4 what the AI said about real labels', () => {
    const list = { products: [{ name: 'Gillette Fusion Manual Razor 2S', others: '', checked: '', prices: {} }], shops: [] } as never;
    for (const [line, guess, product] of [
      ['PROGLDE 5 PWR RZ+2CT GILLETTE 1S', 'Gillette ProGlide 5 Power Razor + 2 Cartridges 1s', 1],
      ['FUSION MANUL RZR 2UP GILLETTE 2S', 'Gillette Fusion Manual Razor 2s', 'Gillette Fusion Manual Razor 2S'],
      ['LABS 601 RAZOR 2UP GILLETTE 2S', 'Gillette Labs 601 Razor 2s', 1], ['BLUE II P D/RZ 6S GILLETTE', 'Gillette Blue II Plus Disposable Razor 6s', 1],
      ['BLUE II P PIVOT D/RZ GILLETTE 5S', 'Gillette Blue II Plus Pivot Disposable Razor 5s', 1], ['HYD 5 S.PRT S/RAZOR SCHICK 1S', 'Schick Hydro 5 Skin Protect Razor 1s', 1],
      ['T/B D.RAZOR FOR MEN FAIRPRICE 5S', 'FairPrice Triple Blade Disposable Razor For Men 5s', 1], ['EXACTA 2 SEN DISP SCHICK 5S', 'Schick Exacta 2 Sensitive Disposable Razor 5s', 1],
      ['SKINGUARD CART RF D-GILLETTE 8S', 'Gillette SkinGuard Cartridge Refill 8s', 1], ['HOT&SPICY CALBEE 72 G', 'Calbee Hot & Spicy 72g', 1],
      ['SAMPLE COLA 320ML 12S', 'Sample Cola 12 x 320ml', 1], ['SAMPLE COLA 320ML 12S', 'Sample Cola 320ml', null], ['SAMPLE COLA 320ML 12S', 'Sample Cola 10 x 320ml', null],
      // Six shavers in one pack are no single one
      ['3 DISP SHAVER (4+2) BIC 1S', 'Bic 3 Disposable Shaver 1s', null], ['3 DISP SHAVER (4+2) BIC 1S', 'Bic 3 Disposable Shaver (4+2) 1s', null],
      ['PROGLDE 5 PWR RZ+2CT GILLETTE 1S', 'Gillette ProGlide 5 Power Razor 1s', null], ['FUSION 5 RZR+2 GILLETTE 2S', 'Gillette Fusion 5 Razor 2s', null],
    ] as const) expect(nameOf({ line, guess }, list).product, line).toBe(product === 1 ? guess : product);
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
    // Also when the AI takes what two cost for an offer
    expect(await it.snap('Giant at Suntec City', chips(2.4, { offer: 4.3 }))).toMatchObject({ added: 1 });
    expect(it.db('SELECT price, until FROM shelf')).toEqual([{ price: 240, until: '' }]);
    // What two cost, or half of it, is never the price for one
    for (const price of [4.3, 2.15]) expect(await it.snap('Cold Storage', chips(price)), String(price)).toEqual({ problem: 'unreadable' });
    expect(await it.snap('Cold Storage', chips(2.4, { offer: 2.15 }))).toMatchObject({ added: 1 });
    expect(it.db("SELECT price FROM shelf WHERE shop = 'Cold Storage'")).toEqual([{ price: 240 }]);
    // Where the answer does not fit together, what two cost could stand in the place of the price for one
    for (const more of [{ several_price: 0 }, { several: 0 }, { several: 1 }]) expect(await it.snap('Cold Storage', chips(4.3, more)), JSON.stringify(more)).toEqual({ problem: 'unreadable' });
    for (const price of [1.65, 1.67, 1.7]) expect(await it.snap('Cold Storage', chips(price, { several: 3, several_price: 5 })), String(price)).toEqual({ problem: 'unreadable' });
    expect(await it.snap('Prime', chips(2.4, { several: 1, several_price: 0 }))).toMatchObject({ added: 1 });
    expect(await it.snap('Sheng Siong', chips(2.4, { several: 0, several_price: 0, offer: 4.3 }))).toMatchObject({ added: 1 });
    expect(it.db("SELECT price FROM shelf WHERE shop = 'Sheng Siong'")).toEqual([{ price: 240 }]);
    // An offer for one on the same label still counts, with its day
    expect(await it.snap('Giant', chips(2.4, { offer: 2.2 }))).toMatchObject({ added: 1 });
    expect(it.db("SELECT price, until FROM shelf WHERE shop = 'Giant' AND place = ''")).toEqual([{ price: 220, until: TODAY }]);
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
    // None is part of the name
    expect(it.db('SELECT DISTINCT line FROM names')).toEqual([{ line: PEN }]);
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
  test('G4 a name that was left out can count on the next shelf', async () => {
    const it = shopper();
    for (const _ of [1, 2]) expect(await it.snap('Giant', label(PEN, 5.9, { name: '' }))).toMatchObject({ added: 0 });
    expect(await it.snap('Giant', label(PEN, 5.9))).toMatchObject({ added: 1, products: [PEN] });
    expect(it.db('SELECT * FROM dropped')).toEqual([]);
    // What the owner takes back stays so
    it.book.undoAutomatic('Giant', it.book.automatic()[0]!.key);
    expect(await it.snap('Giant', label(PEN, 5.9))).toMatchObject({ added: 0 });
  });
  test('G4 what the owner or the two AIs of receipts said stays', async () => {
    const it = shopper();
    const key = () => it.book.waiting()[0]!.key;
    for (const product of [PEN, null]) {
      const shop = product ? 'Giant' : 'Popular';
      await it.snap(shop, label(PEN, 5.9, { name: '' }));
      it.book.decide(shop, key(), product, it.file.now(), TODAY);
      it.book.undo(it.book.lastStep);
      expect(await it.snap(shop, label(PEN, 5.9)), shop).toMatchObject({ added: 0 });
    }
    it.book.setNamed('Sheng Siong', { key: PEN.replace(/\s/g, '').toLowerCase(), line: PEN, guess: PEN }, null, it.file.now(), TODAY);
    expect(await it.snap('Sheng Siong', label(PEN, 5.9))).toMatchObject({ added: 0 });
  });
  test('G4 a name that the AI is not sure of, or that does not fit its number in the list', async () => {
    const it = shopper();
    expect(await it.snap('Giant', label(PEN, 5.9, { sure: false }))).toMatchObject({ added: 0 });
    expect(await it.snap('Giant', label('MEIJI LOFAT MILK 2L', 6, { name: 'Meiji Low Fat Milk 2L', product: 1 }))).toMatchObject({ products: ['Meiji Low Fat Milk 2L'] });
    expect(await it.snap('Giant', label('MEIJI FR MILK 2L', 7, { name: MILK, product: 1 }))).toMatchObject({ products: [MILK] });
  });
  test('G4 names that shelves left out before there was a list of them', () => {
    const path = join(newFolder(), 'prices.db');
    const old = new Database(path, { create: true });
    old.run('CREATE TABLE names (shop TEXT, key TEXT, line TEXT, state TEXT, guess TEXT, product TEXT, seen INTEGER, PRIMARY KEY (shop, key)) WITHOUT ROWID');
    for (const [key, state, seen] of [['shelf', 'left', 0], ['receipt', 'left', 1], ['known', 'automatic', 0]] as const) old.run('INSERT INTO names VALUES (?, ?, ?, ?, ?, ?, ?)', ['Giant', key, key, state, '', '', seen]);
    old.close();
    const dropped = () => {
      new Book(path).close();
      const file = new Database(path, { readonly: true });
      const rows = file.query('SELECT key FROM dropped').all();
      file.close();
      return rows;
    };
    expect(dropped()).toEqual([{ key: 'shelf' }]);
    // Only once: from then on, a name that the owner took back is not among them
    const file = new Database(path);
    file.run("INSERT INTO names VALUES ('Giant', 'back', 'back', 'left', '', '', 0)");
    file.close();
    expect(dropped()).toEqual([{ key: 'shelf' }]);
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
  test('G6 the same pack in two ways', async () => {
    const [a, b] = [label('SAMPLE COLA 12X320ML', 9, { name: 'Sample Cola 12 x 320ml' }), label('SAMPLE COLA 320ML 12S', 10, { name: 'Sample Cola 320ml 12s' })];
    expect(await shopper().snap('Giant', a, b)).toMatchObject({ added: 0 });
  });
  test('the same label with other words the next time is still one product', async () => {
    const it = shopper();
    const razor = (name: string, price: number) => label('HYD 5 S.PRT S/RAZOR SAMPLE', price, { size: '1S', size_from: 'label', name });
    expect(await it.snap('FairPrice', razor('Sample Hydro 5 Skin Protect Razor 1s', 16.95))).toMatchObject({ products: ['Sample Hydro 5 Skin Protect Razor 1s'] });
    expect(await it.snap('FairPrice', razor('Sample Hydro 5 Skin Protect Sensitive Razor 1s', 15.95))).toMatchObject({ products: ['Sample Hydro 5 Skin Protect Razor 1s'] });
  });
  test('a case and a single pack stay two products when both are known', async () => {
    const it = shopper({ text: `${HEAD}Sample Cheese,12 x 250g,,,${TODAY},40.00,,\nSample Cheese,12s 250g,,,${TODAY},5.50,,\n` });
    expect(await it.snap('Giant', label('SAMPLE CHEESE 12S 250G', 6, { name: 'Sample Cheese 12s 250g' }))).toMatchObject({ products: ['Sample Cheese 12s 250g'] });
  });
  test('G17 a thing without a pack size', async () => {
    const it = shopper();
    expect(await it.snap(POPULAR, label('Sample Roller Pen 0.7 Red', 2.9))).toEqual({ problem: 'no-size' });
    expect(await it.snap(POPULAR, label('Sample Roller Pen 0.7 Red', 2.9), label(PEN, 5.9))).toMatchObject({ added: 1, products: [PEN] });
  });
  test('G18 a pack of several that the shop counts as one', async () => {
    const it = shopper();
    for (const line of ['3 DISP SHAVER (4+2) SAMPLE', '3 DISP SHAVER 4 + 2 SAMPLE'])
      expect(await it.snap('FairPrice', label(line, 6.9, { size: '1S', size_from: 'label', name: 'Sample 3 Disposable Shaver (4+2) 1s' }), label(PEN, 5.9)), line).toMatchObject({ products: [PEN] });
  });
});

describe('6. Photos of one sign with its product, and what a photo misses', () => {
  const OIL = 'Sample Canola Oil 3L';
  test('G19 one sign whose name is too small, and the product held up to it', async () => {
    const it = shopper();
    expect(await it.sign('Giant', OIL, 14.5)).toEqual({ problem: 'unreadable' });
    for (const missing of ['name', 'size', 'several']) expect(await it.sign('Giant', OIL, 14.5, { clear: false, missing }), missing).toEqual({ problem: 'unreadable' });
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
    expect(await it.snap('Giant', label('SAMPLE LAGER BEER', 1.42, { name: beer, size: '330ML', size_from: 'label' }))).toMatchObject({ added: 1, products: [beer] });
    // From a can behind the label, from nowhere, or in a unit that is not used here
    for (const more of [{ size: '330ML', size_from: 'pack' }, { size: '330ML' }, { size: '14.2 OZ', size_from: 'label' }, { size: '330ML / 500ML', size_from: 'label' }, {}])
      expect(await it.snap(POPULAR, label('SAMPLE LAGER BEER', 1.42, { name: beer, ...more })), JSON.stringify(more)).toEqual({ problem: 'no-size' });
    // A size in the name that is another one in the corner, or that was seen elsewhere
    for (const more of [{ size: '500ML', size_from: 'label' }, { size: '330ML', size_from: 'pack' }, { size: '330ML' }])
      expect(await it.snap(POPULAR, label('SAMPLE LAGER BEER 330ML', 1.42, { name: beer, ...more })), JSON.stringify(more)).toEqual({ problem: 'no-size' });
    for (const [line, size] of [['SAMPLE LAGER BEER 330ML', '330 ml'], ['SAMPLE NOODLES 5 X 85G', '85G'], ['SAMPLE GEL PEN 0.5 3S', '0.5MM']] as const)
      expect(await it.snap(POPULAR, label(line, 1.42, { name: line === 'SAMPLE LAGER BEER 330ML' ? beer : line, size, size_from: 'label' })), line).toMatchObject({ added: 1 });
    for (const size of ['0.7MM', '14.2 OZ']) expect(await it.snap(POPULAR, label('SAMPLE GEL PEN 0.5 3S', 1.42, { size, size_from: 'label' })), size).toEqual({ problem: 'no-size' });
    // Whatever signs are printed, nothing breaks
    for (const size of ["10'S", '1,5L', '330-ML', '12"', '5%', '(330ML)', '3+1', '[2]', 'a\\b', '$5', '1/2']) for (const line of ['SAMPLE THING', 'SAMPLE THING 330ML'])
      expect(await it.snap(POPULAR, label(line, 1.42, { size, size_from: 'label', article: `AB12&34${size}` })), size).not.toEqual({ problem: 'failed' });
    // The name still has to say the same size
    expect(await it.snap(POPULAR, label('SAMPLE LAGER BEER', 1.42, { name: 'Sample Lager Beer 500ml', size: '320ML', size_from: 'label' }))).toMatchObject({ products: [] });
    // A size from a pack behind the label does not count
    expect(await it.snap(POPULAR, label('Sample Corn Oil', 9, { name: 'Sample Corn Oil 2L', size: '2L', size_from: 'pack' }))).toEqual({ problem: 'no-size' });
  });
});

describe('6. Labels with two counts', () => {
  test('G26 two counts on one label', async () => {
    const it = shopper();
    const snap = (line: string, size: string, name: string) => it.snap('FairPrice', label(line, 6.95, { size, size_from: 'label', name }));
    for (const [line, size, name] of [
      ['SAMPLE BLUE D/RZ 5S+1S', '6S', 'Sample Blue Disposable Razor 6s'],
      ['SAMPLE RZR+2S BLADES', '1S', 'Sample Razor with 2 Blades 1s'],
      ['HYD 5 S.PRT S/RAZOR', '1S', 'Sample Hydro 5 Skin Protect Razor 1s'],
      ['HYD 5 S.PRT BLADES', '5S', 'Sample Hydro 5 Skin Protect Blades 5s'],
    ] as const) expect(await snap(line, size, name), line).toMatchObject({ products: [name] });
    // The name that the real AI gave says the 6 only once
    expect(await snap('SAMPLE PINK D/RZ 5S+1S', '6S', 'Sample Pink Disposable Razor 5s+1s 6s')).toMatchObject({ products: ['Sample Pink Disposable Razor 6s'] });
    expect(await snap('SAMPLE GREY D/RZ 5S+1S', '6S', 'Sample Grey Disposable Razor (5s+1s) 6s')).toMatchObject({ products: ['Sample Grey Disposable Razor 6s'] });
    // Counts that do not fit together, or a weight beside them
    for (const [line, size] of [['SAMPLE RED D/RZ 5S+1S', '8S'], ['SAMPLE RED D/RZ 5S+1S', '5S'], ['SAMPLE RED RZR 3S+2S', '1S'], ['SAMPLE SNACK 85G+2S', '1S'], ['SAMPLE RED RZR 2S', '1S'], ['VIT C+ 30S', '80S'], ['VIT C+30S', '60S'], ['DRY+ 52S DIAPER', '32S'], ['CLEAR+ 8S PADS', '1S'], ['TEA+20S', '25S'], ['RZR + 5S + 1S', '2S'], ['RZR+2S', '8S']] as const)
      expect(await it.snap('FairPrice', label(line, 6.95, { size, size_from: 'label' })), `${line} and ${size}`).toEqual({ problem: 'no-size' });
    // The blades that come along tell two razors apart
    expect(await it.snap('FairPrice', label('SAMPLE PRO RZR+4S', 22, { size: '1S', size_from: 'label', name: 'Sample Pro Razor 1s' }))).toMatchObject({ products: [] });
    // Also with a space before the plus
    expect(await it.snap('FairPrice', label('SAMPLE ONE RZR +2CT', 20, { size: '1S', size_from: 'label', name: 'Sample One Razor 1s' }))).toMatchObject({ products: [] });
    // A size after a plus is the size, and nothing that comes along
    for (const [line, size, name] of [['SAMPLE VIT C+30S', '30S', 'Sample Vitamin C+ 30s'], ['SAMPLE OIL+50G CREAM', '50G', 'Sample Oil+ Cream 50g'], ['SAMPLE PG RZR+2S', '2S', 'Sample PG Razor 2s']] as const)
      expect(await it.snap('FairPrice', label(line, 9, { size, size_from: 'label', name })), line).toMatchObject({ products: [name] });
    expect(await it.snap('FairPrice', label('SAMPLE FUSION 5 RZR+5S', 30, { size: '1S', size_from: 'label', name: 'Sample Fusion 5 Razor 1s' }))).toMatchObject({ products: [] });
    // The same size twice on one label is one size, and the 1 of "2+1" is a part of the name
    for (const [line, size, name] of [['SAMPLE GREEN D/RZ 5S+1S SAMPLE 6S', '6S', 'Sample Green Disposable Razor 6s'], ['SAMPLE BEER 330ML 330ML', '330ML', 'Sample Beer 330ml'], ['SAMPLE MALT 1KG (1000G)', '1KG', 'Sample Malt 1kg'], ['SAMPLE COFFEE 2+1 25S', '25S', 'Sample Coffee 2+1 25s']] as const)
      expect(await it.snap('FairPrice', label(line, 9, { size, size_from: 'label', name })), line).toMatchObject({ products: [name] });
    // A twin pack is no single one
    expect(await it.snap('FairPrice', label('SAMPLE MINT 120G+120G', 7.9, { name: 'Sample Mint 120g' }))).toMatchObject({ products: [] });
    // The log says how many were left out and why, and never a name
    await it.snap('FairPrice', label('SAMPLE RED D/RZ 5S+1S', 6.95, { size: '8S', size_from: 'label' }), label('SAMPLE RED', 1, { clear: false }), label('Sample Crackers', 2));
    expect(it.log.slice(-2).join('\n')).toMatch(/0 known, 1 left out \(1 no size is printed\)[^]*3 labels seen, 1 clear \(1 no size, 1 not clear\), 0 known/);
    expect(it.log.join('\n')).not.toMatch(/SAMPLE|Sample/);
    // A count from the pack behind it does not help
    expect(await it.snap('FairPrice', label('SAMPLE RED D/RZ 5S+1S', 6.95, { size: '6S', size_from: 'pack' }))).toEqual({ problem: 'no-size' });
  });
});

describe('6. Labels with a count and a total weight', () => {
  test('G27 keeps the count and the total weight from the same label', async () => {
    const it = shopper();
    const name = 'Sample Fresh Eggs 10s 550g';
    for (const [shop, line, size, price] of [
      ['Giant', 'SAMPLE FRESH EGGS 10S', '550G', 4.5],
      ['Sheng Siong', 'SAMPLE FRESH EGGS 550G', '10S', 4.8],
      ['FairPrice', 'SAMPLE FRESH EGGS', '10S 550G', 4.9],
      ['Cold Storage', 'SAMPLE FRESH EGGS 10S 550G', '550G 10S', 5.1],
    ] as const) {
      expect(await it.snap(shop, label(line, price, { name, size, size_from: 'label' })), shop).toMatchObject({ added: 1, products: [name] });
    }
    expect(await it.snap(POPULAR, label('SAMPLE FRESH EGGS 10S', 3.9, { name: 'Sample Fresh Eggs 10s 500g', size: '500G', size_from: 'label' }))).toMatchObject({ added: 1, tips: [] });
    expect(await it.snap(POPULAR, label('SAMPLE FRESH EGGS 10S 550G', 5.2, { name, size: '550G', size_from: 'label' }))).toMatchObject({ tips: ['−$0.70 at Giant'] });
    expect(it.db('SELECT DISTINCT product FROM shelf ORDER BY product')).toEqual([{ product: 'Sample Fresh Eggs 10s 500g' }, { product: name }]);
  });
  test('G27 conflicting measurements and comparison prices cannot supply a pack size', async () => {
    const it = shopper();
    const name = 'Sample Fresh Eggs 10s 550g';
    for (const [line, size] of [
      ['SAMPLE FRESH EGGS 10S', '15S 550G'],
      ['SAMPLE FRESH EGGS 550G', '10S 900G'],
      ['SAMPLE FRESH EGGS 10S 550G 900G', '550G'],
      ['SAMPLE FRESH EGGS 10S', '550G/900G'],
    ] as const) {
      expect(await it.snap('Giant', label(line, 4.5, { name, size, size_from: 'label' })), size).toEqual({ problem: 'no-size' });
    }
    expect(await it.snap('Giant', label('SAMPLE FRESH EGGS 10S', 4.5, { name, size: '550G', size_from: 'pack' }))).toEqual({ problem: 'no-size' });
    expect(await it.snap('Giant', label('SAMPLE FRESH EGGS 10S', 4.5, { name: 'Sample Fresh Eggs 10 x 550g', size: '550G', size_from: 'label' }))).toMatchObject({ added: 0, products: [] });
    for (const [line, size] of [
      ['SAMPLE FRESH EGGS', 'per 100g'],
      ['SAMPLE FRESH EGGS $0.80/100g', '100G'],
    ] as const) {
      expect(await it.snap('Giant', label(line, 4.5, { name: 'Sample Fresh Eggs 100g', size, size_from: 'label' }))).toEqual({ problem: 'no-size' });
    }
    expect(it.db('SELECT * FROM shelf')).toEqual([]);
  });
});

describe('6. The answer for each shelf price', () => {
  test('G28 each accepted item says whether its shelf price was added', async () => {
    const it = shopper();
    const shop = 'Giant at Suntec City';
    const glue = 'Sample Glue 20g';
    const coffee = 'Sample Coffee 100g';
    const chalk = 'Sample Chalk 12s';
    await it.snap(shop, label(PEN, 4.9), label(glue, 2));
    await it.buy('Giant', MILK, 6.5);

    const answer = await it.shelfAnswer(shop, label(PEN, 5.2), label(glue, 2), label(coffee, 3.5), label(MILK, 7.05),
      label(coffee, 3.5), label(chalk, 2), label(chalk, 3));
    expect(answer).toMatchObject({ shop: 'Giant', place: 'Suntec City', added: 2 });
    expect(answer.items).toEqual([
      { product: PEN, picture: null, price: 520, added: true },
      { product: glue, picture: null, price: 200, added: false },
      { product: coffee, picture: null, price: 350, added: true },
      { product: MILK, picture: null, price: 705, added: false },
    ]);
    expect(shelfResult(answer, [])).toMatchObject({ added: 2, coins: 2 });
    expect(answer.prices[MILK]?.['Sheng Siong']).toMatchObject({ price: 670 });
    expect(it.db('SELECT product, price FROM shelf ORDER BY product')).toEqual([
      { product: coffee, price: 350 }, { product: PEN, price: 520 }, { product: glue, price: 200 },
    ]);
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
  test('counts neither of two prices for one product, also when the labels print it in two ways', async () => {
    const it = shopper();
    expect(await it.snap(POPULAR, label(PEN, 4.9), label('SMPL GEL PEN 0.5 3S', 5.9, { name: PEN }))).toMatchObject({ added: 0 });
  });
  test('waits longer for a shelf than for a receipt', async () => {
    const slow = { reader: async ({ signal }: { signal: AbortSignal }) => { await Bun.sleep(60); signal.throwIfAborted(); return { answer: { kind: 'none', seen: 0, one_product: false, labels: [] }, dollars: 0 }; }, shelves: true };
    expect((await start({ ...slow, patience: 20, forShelf: 500 }).shelf('Giant')).status).toBe(200);
    expect((await start({ ...slow, patience: 500, forShelf: 20 }).shelf('Giant')).status).toBe(502);
  });
  test('leaves the article number out of a name, but no part of the name', async () => {
    const it = shopper();
    const one = (line: string, name: string, article: string) => label(line, 2.9, { name, article });
    expect(await it.snap(POPULAR, one('PILOT LJP20S4-B/BB JUICE UP 0.4 3S', 'Pilot Juice Up 0.4 3s', 'LJP20S4-B/BB'), one('SAMPLE PENCIL 2B 3S', 'Sample Pencil 3s', '2B'))).toMatchObject({ products: ['Pilot Juice Up 0.4 3s'] });
    // In another spelling, and twice
    expect(await it.snap('Giant', one('LJP-20S4-B/BB PILOT ljp20s4 b/bb JUICE UP 0.4 3S', 'Pilot Juice Up 0.4 3s', 'LJP20S4-B/BB'))).toMatchObject({ products: ['Pilot Juice Up 0.4 3s'] });
    expect(await it.snap('Giant', label('SAMPLE GLUE 20g 4 006381 333931 / 4 006381 333931', 2, { name: 'Sample Glue 20g' }))).toMatchObject({ products: ['Sample Glue 20g'] });
    // A name that is too long loses its end, so it does not count
    const long = 'Sample Retractable Gel Ink Rollerball Pen With Grip Blue Black';
    expect(await it.snap('Giant', one(`${long} 0.4 3s`, `${long} 0.4 3s`, ''), one('SMPL RETR PEN 0.4 3S', `${long} 0.4 3s`, ''), label(MILK, 7))).toMatchObject({ products: [MILK] });
    expect(await it.snap(POPULAR, { ...one('Sample Ink 20ml', 'Sample Ink 20ml', ''), article: undefined })).toMatchObject({ products: ['Sample Ink 20ml'] });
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
