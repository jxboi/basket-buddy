import { Database } from 'bun:sqlite';
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { nameOf, PRODUCTS, SHOPS, type GroceryId } from '../../src/data';
import type { Answer } from '../../src/answer';
import { BIGGEST, serverApp } from '../src/app';
import { Book } from '../src/book';
import { addDays, dayOf } from '../src/days';
import { addOldPrice, fakePrices, fakeReader } from '../src/fake';
import { openRouter } from '../src/openrouter';
import { PriceFile, readPrices } from '../src/priceFile';
import { check, type Read, type Reader } from '../src/receipt';
import { lasting, plist } from '../src/service';
import { HOME, settingsFrom } from '../src/settings';

const TODAY = '2026-12-28';
const NOON = new Date('2026-12-28T12:00:00+08:00');
const EXAMPLE = readFileSync(join(HOME, 'prices.example.csv'), 'utf8');
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, ...new TextEncoder().encode('SECRET PHOTO')]);
const HEAD = 'product,size,picture,other names,checked,FairPrice,Sheng Siong,Giant\n';

let folder: string;
beforeEach(() => void (folder = mkdtempSync(join(tmpdir(), 'basket-server-'))));
afterEach(() => rmSync(folder, { recursive: true, force: true }));

function start({ reader, now = NOON, text = fakePrices(EXAMPLE, TODAY), perCode = 20, perDay = 100, patience, kind = 'fake' as 'fake' | 'openrouter' }: {
  reader?: Reader; now?: Date; text?: string; perCode?: number; perDay?: number; patience?: number; kind?: 'fake' | 'openrouter';
} = {}) {
  const log: string[] = [];
  const clock = { now };
  const asked: string[] = [];
  const inner = reader ?? fakeReader(() => clock.now);
  const path = join(folder, 'prices.db');
  const book = new Book(path);
  const app = serverApp({
    settings: { codes: ['mei-1', 'ben-2'], perCode, perDay, app: 'https://jxboi.github.io', reader: kind },
    file: { now: () => readPrices(text, dayOf(clock.now)) }, book, now: () => clock.now, say: line => void log.push(line), patience,
    reader: ask => {
      asked.push(ask.fake ?? '');
      return inner(ask);
    },
  });
  const send = (fake = '', { code = 'mei-1', body = JPEG as string | Uint8Array<ArrayBuffer>, headers = {}, signal }: { code?: string; body?: string | Uint8Array<ArrayBuffer>; headers?: Record<string, string>; signal?: AbortSignal } = {}) =>
    Promise.resolve(app.request(`/receipts${fake && `?fake=${fake}`}`, { method: 'POST', body, signal, headers: { ...(code && { Authorization: `Bearer ${code}` }), ...headers } }));
  return { app, book, log, clock, asked, send, path };
}
const answerOf = async (response: Response) => (await response.json()) as Answer;

describe('reading', () => {
  test('answers without a key, with the FairPrice sample', async () => {
    const { app, send } = start();
    expect((await app.request('/health')).status).toBe(200);
    const answer = await answerOf(await send());
    expect(answer).toMatchObject({ shop: 'FairPrice', day: TODAY, total: 5195 });
    expect(answer.items).toHaveLength(8);
    expect(answer.items[3]).toEqual({ line: 'Meiji Milk 2L', product: 'Meiji Fresh Milk 2L', picture: 'milk', quantity: 1, price: 695, paid: 695, sure: true });
    expect(answer.prices['Meiji Fresh Milk 2L']!['Sheng Siong']).toEqual({ price: 670, day: TODAY });
  });

  test('says when a photo is blurred, cut off or no receipt', async () => {
    const { send } = start();
    for (const problem of ['blurred', 'cut-off', 'not-a-receipt']) expect(await (await send(problem)).json()).toEqual({ problem });
  });

  test('reads a cut-off receipt as far as it goes, and keeps none of its prices', async () => {
    const { send, path, log } = start();
    const answer = await answerOf(await send('cut-items'));
    expect(answer).toMatchObject({ shop: 'FairPrice', day: TODAY, total: 4840, cut: true, newPrices: 0 });
    expect(answer.items).toHaveLength(6);
    const without = await answerOf(await send('cut-no-prices'));
    expect(without).toMatchObject({ shop: 'Corner Minimart', cut: true, newPrices: 0 });
    expect(without.total).toBe(without.items.reduce((sum, item) => sum + item.paid, 0));
    expect(log.at(-1)).toContain('cut-off receipt with 4 items');
    const db = new Database(path, { readonly: true });
    expect(db.query('SELECT count(*) AS n FROM prices').get()).toEqual({ n: 0 });
    db.close();
    // The whole one is new to the server
    expect((await answerOf(await send('no-prices'))).newPrices).toBe(6);
  });

  test('ignores what to pretend with a real reader', async () => {
    const { send, asked } = start({ kind: 'openrouter' });
    expect((await answerOf(await send('blurred'))).shop).toBe('FairPrice');
    expect(asked).toEqual(['']);
  });

  const receipt = { kind: 'receipt', shop: 'NTUC', day: '2026-12-28', total: 3, items: [{ line: 'X', product: 0, sure: true, quantity: 1, amount: 3, by_weight: false }] };

  test('sends OpenRouter the photo, the products, the shape, the model and the privacy settings', async () => {
    const got: { body: any; key: string | null }[] = [];
    const stand = Bun.serve({
      port: 0,
      async fetch(request) {
        got.push({ body: await request.json(), key: request.headers.get('Authorization') });
        return Response.json({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(receipt) } }], usage: { cost: 0.0012 } });
      },
    });
    const url = `http://localhost:${stand.port}`;
    const list = readPrices(EXAMPLE, TODAY);
    const ask = { photo: { bytes: JPEG, type: 'image/jpeg' }, list, signal: AbortSignal.timeout(5000) };
    expect(await openRouter({ key: 'k', model: 'some/model', zdr: true, url })(ask)).toEqual({ answer: receipt, dollars: 0.0012 });
    await openRouter({ key: 'k', model: 'some/model', zdr: false, url })(ask);
    stand.stop(true);
    const [first, second] = got;
    expect(first!.key).toBe('Bearer k');
    expect(first!.body.model).toBe('some/model');
    expect(first!.body.provider).toEqual({ data_collection: 'deny', zdr: true, require_parameters: true });
    expect(second!.body.provider).toEqual({ data_collection: 'deny', require_parameters: true });
    expect(first!.body.response_format).toMatchObject({ type: 'json_schema', json_schema: { strict: true, schema: { type: 'object', additionalProperties: false } } });
    const [words, image] = first!.body.messages[0].content;
    expect(words.text).toContain('4. Meiji Fresh Milk 2L (receipts may say: Meiji Milk 2L)');
    // A receipt from Uniqlo was once turned away because only supermarkets were asked for
    expect(words.text).toContain('any shop');
    expect(words.text).not.toContain('supermarket receipt');
    expect(words.text).toContain('Still fill in the shop, the day if it is there, and every item whose name and price are both whole');
    expect(words.text).toContain('Leave out a line that is cut through, and never guess');
    expect(image.image_url.url).toBe(`data:image/jpeg;base64,${Buffer.from(JPEG).toString('base64')}`);
  });

  test('turns every kind of failure into a clear one', async () => {
    const failures: [string, () => Response | Promise<Response>][] = [
      ['401: the key', () => new Response('SECRET WORDS', { status: 401 })],
      ['404: no provider', () => new Response('', { status: 404 })],
      ['500', () => new Response('', { status: 500 })],
      ['no JSON', () => new Response('<html>')],
      ['refused', () => Response.json({ choices: [{ message: { refusal: 'no', content: null } }] })],
      ['cut off', () => Response.json({ choices: [{ finish_reason: 'length', message: { content: '{' } }] })],
      ['error of the model', () => Response.json({ error: { message: 'SECRET WORDS' } })],
      ['kind', () => Response.json({ choices: [{ message: { content: '{"kind":"poem"}' } }] })],
      ['no answer in time', () => new Promise<Response>(resolve => setTimeout(() => resolve(new Response('')), 2000))],
    ];
    let next = failures[0]![1];
    const stand = Bun.serve({ port: 0, fetch: () => next() });
    const { send, log } = start({ patience: 300, reader: openRouter({ key: 'k', model: 'm', zdr: true, url: `http://localhost:${stand.port}` }) });
    for (const [what, fails] of failures) {
      next = fails;
      const response = await send();
      expect(response.status, what).toBe(502);
      expect(await response.json()).toEqual({ problem: 'failed' });
      expect(log.at(-1)).toContain(what);
    }
    stand.stop(true);
    expect(log.join()).not.toContain('SECRET');
  });

  test('checks everything a reader says', () => {
    const list = readPrices(EXAMPLE, TODAY);
    const item = receipt.items[0]!;
    const ok = check(receipt, list, TODAY) as Read;
    expect(ok).toMatchObject({ shop: 'NTUC', total: 300 });
    expect((check({ ...receipt, shop: 'SHENG  SIONG' }, list, TODAY) as Read).shop).toBe('Sheng Siong');
    expect((check({ ...receipt, day: '2027-01-01' }, list, TODAY) as Read).day).toBeNull();
    expect((check({ ...receipt, day: '2026-02-31' }, list, TODAY) as Read).day).toBeNull();
    expect((check({ ...receipt, items: [{ ...item, product: 99 }] }, list, TODAY) as Read).items[0]!.product).toBeUndefined();
    expect((check({ ...receipt, items: [{ ...item, product: 1, by_weight: true }] }, list, TODAY) as Read).items[0]!.product).toBeUndefined();
    expect(check({ ...receipt, items: [] }, list, TODAY)).toBe('not-a-receipt');
    const cut = { ...receipt, kind: 'cut-off', total: 0 };
    expect(check({ ...cut, items: [item, { ...item, line: '' }, { ...item, amount: 0 }] }, list, TODAY)).toMatchObject({ total: 300, cut: true, items: [{ line: 'X' }] });
    for (const less of [{ shop: '' }, { items: [] }, { items: [{ ...item, line: ' ' }] }]) expect(check({ ...cut, ...less }, list, TODAY)).toBe('cut-off');
    const bad = [null, 'x', {}, { ...receipt, items: 1 }, { ...receipt, items: [null] }, { ...receipt, total: '3' }, { ...receipt, shop: '' }, { ...receipt, items: [{ ...item, amount: -1 }] }, { ...receipt, items: [{ ...item, quantity: 0.5 }] }];
    for (const answer of bad) expect(() => check(answer, list, TODAY)).toThrow();
  });
});

describe('prices', () => {
  test('the example is the same as the samples in the app', () => {
    const { shops, products, problems } = readPrices(EXAMPLE.replaceAll(',example,', `,${TODAY},`), TODAY);
    expect(problems).toEqual([]);
    expect(shops).toEqual(SHOPS.map(s => s.name));
    const expected = Object.keys(PRODUCTS).map(id => [nameOf(id as GroceryId), id, Object.fromEntries(SHOPS.flatMap(s => {
      const price = (PRODUCTS[id as GroceryId].prices as Record<string, number>)[s.id];
      return price ? [[s.name, price]] : [];
    }))]);
    expect(products.map(p => [p.name, p.picture, p.prices])).toEqual(expected as never);
  });

  test('names a bad line and uses the others', () => {
    const text = `\uFEFF${HEAD}Good,1kg,Rice,,28/12/2026,1.20,$3,\r\nBad,1kg,,,2026-12-01,abc,,\r\n"With, comma",,Nothing,"say ""A"", B",2026-12-01,2.5,,\r\nNo day,,,,,1.00,,\r\nLate,,,,2027-01-01,1.00,,\r\nGood,1KG,,,2026-12-01,1.00,,\r\n,,,,,,,\r\nUnknown,2L,,,,,,`;
    const { products, problems } = readPrices(text, TODAY);
    expect(products.map(p => p.name)).toEqual(['Good 1kg', 'With, comma', 'Unknown 2L']);
    expect(products[0]).toEqual({ name: 'Good 1kg', picture: 'rice', others: '', checked: TODAY, prices: { FairPrice: 120, 'Sheng Siong': 300 } });
    expect(products[1]!.others).toBe('say "A", B');
    expect(problems.map(p => p.split(':')[0])).toEqual(['line 3', 'line 4', 'line 5', 'line 6', 'line 7']);
    expect(readPrices('a,b\n1,2', TODAY).problems).toHaveLength(1);
  });

  test('reads a changed file again, and keeps going without it', () => {
    const path = join(folder, 'prices.csv');
    const said: string[] = [];
    writeFileSync(path, `${HEAD}Rice,5kg,,,2026-12-01,1.00,,\n`);
    const file = new PriceFile(path, text => readPrices(text, TODAY), line => void said.push(line));
    expect(file.now().products[0]!.prices.FairPrice).toBe(100);
    writeFileSync(path, `${HEAD}Rice,5kg,,,2026-12-01,2.00,,\nBad,,,,x,1,,\n`);
    utimesSync(path, 1, 1);
    expect(file.now().products[0]!.prices.FairPrice).toBe(200);
    expect(said.at(-1)).toContain('line 3');
    rmSync(path);
    expect(file.now().products).toHaveLength(1);
  });

  test('never uses the invented prices of the example as real ones, whatever else is changed', () => {
    const columns = (keep: number) => EXAMPLE.split('\n').map(line => line.split(',').slice(0, keep).join(',')).join('\n');
    const changed = {
      nothing: EXAMPLE, 'no U Stars': columns(-1), 'two shops less': columns(-2), 'a shop': EXAMPLE.replace('FairPrice', 'NTUC FairPrice'),
      'a product': EXAMPLE.replace('SongHe Thai Rice', 'SongHe Rice'), 'a price': EXAMPLE.replace('14.90', '13.80'), 'capital letters': EXAMPLE.replaceAll(',example,', ',Example,'),
    };
    for (const [what, text] of Object.entries(changed)) {
      const { products, problems } = readPrices(text, TODAY);
      expect(products, what).toHaveLength(20);
      expect(products.filter(p => Object.keys(p.prices).length), what).toEqual([]);
      expect(problems, what).toEqual([expect.stringContaining('20 products')]);
    }
    // Checked for real
    expect(readPrices(EXAMPLE.replace('example,14.90', '2026-12-28,14.90'), TODAY).products[0]!.prices.FairPrice).toBe(1490);
  });

  test('the file that the owner starts from has products and shops, and no price at all', () => {
    const { shops, products, problems } = readPrices(readFileSync(join(HOME, 'prices.start.csv'), 'utf8'), TODAY);
    expect(problems).toEqual([]);
    expect(shops).toHaveLength(4);
    expect(products).toHaveLength(20);
    expect(products.every(p => p.picture && !Object.keys(p.prices).length)).toBe(true);
  });

  const list = readPrices(`${HEAD}Rice,5kg,,,2026-12-10,10.00,9.00,\nMilk,2L,,,2026-11-29,5.00,,\nJam,,,,,,,`, TODAY);
  const [rice, milk, jam] = list.products;
  const item = (product: typeof rice, price: number, more = {}) => ({ line: 'X', product, sure: true, byWeight: false, quantity: 1, price, paid: price, ...more });
  const read = (items: Read['items'], more: Partial<Read> = {}): Read => ({ shop: 'Giant', day: TODAY, total: items.reduce((sum, i) => sum + i.paid, 0), items, ...more });
  const rows = (book: Book) => ['Rice 5kg', 'Milk 2L', 'Jam'].map(name => Object.keys(book.known(name, { ...list, products: [] }, TODAY)).length);

  test('the newest price counts, from the file or a receipt, and an old one is marked', () => {
    const book = new Book(':memory:');
    book.put('Rice 5kg', 'FairPrice', 1100, '2026-12-09');
    expect(book.known('Rice 5kg', list, TODAY).FairPrice).toEqual({ price: 1000, day: '2026-12-10' });
    book.put('Rice 5kg', 'FairPrice', 1050, '2026-12-11');
    expect(book.known('Rice 5kg', list, TODAY).FairPrice).toEqual({ price: 1050, day: '2026-12-11' });
    expect(book.known('Milk 2L', list, addDays('2026-11-29', 28)).FairPrice!.old).toBeUndefined();
    expect(book.known('Milk 2L', list, addDays('2026-11-29', 29)).FairPrice!.old).toBe(true);
  });

  test('counts a price as new when that shop had none in the last 28 days', () => {
    const book = new Book(':memory:');
    expect(book.keep(read([item(rice, 950), item(milk, 500), item(jam, 300)]), list, TODAY)).toBe(3);
    expect(book.keep(read([item(rice, 950), item(jam, 300)]), list, TODAY)).toBe(0);
    expect(book.keep(read([item(rice, 1000)], { shop: 'FairPrice' }), list, TODAY)).toBe(0);
    expect(book.keep(read([item(milk, 500)], { shop: 'FairPrice' }), list, '2026-12-28')).toBe(1);
    expect(book.keep(read([item(jam, 300)], { shop: 'Other', day: '2026-10-01' }), list, TODAY)).toBe(0);
  });

  test('keeps nothing that is doubtful', () => {
    const book = new Book(':memory:');
    const nothing = (receipt: Read) => {
      expect(book.keep(receipt, list, TODAY)).toBe(0);
      expect(rows(book)).toEqual([0, 0, 0]);
    };
    nothing(read([item(rice, 950)], { total: 956 }));
    nothing(read([item(rice, 950)], { day: null }));
    nothing(read([item(rice, 499, {})], { shop: 'FairPrice' }));
    nothing(read([item(rice, 2001)], { shop: 'FairPrice' }));
    nothing(read([item(milk, 1001)]));
    nothing(read([item(rice, 950, { byWeight: true })]));
    nothing(read([item(rice, 950, { sure: false })]));
    nothing(read([item(undefined, 950)]));
    expect(book.keep(read([item(rice, 950)], { total: 955 }), list, TODAY)).toBe(1);
  });

  test('keeps "2 for 5.00" as 2.50, and only product, shop, price and day', () => {
    const answer = { kind: 'receipt', shop: 'Giant', day: TODAY, total: 5, items: [{ line: 'JAM 2 FOR 5.00', product: 3, sure: true, quantity: 2, amount: 5, by_weight: false }] };
    const book = new Book(':memory:');
    book.keep(check(answer, list, TODAY) as Read, list, TODAY);
    expect((book as any).db.query('SELECT * FROM prices').all()).toEqual([{ product: 'Jam', shop: 'Giant', price: 250, day: TODAY }]);
  });
});

describe('guards', () => {
  test('without a valid code there is no answer, and nothing is read', async () => {
    const { app, send, asked } = start();
    for (const code of ['', 'mei', 'mei-1,ben-2']) {
      const response = await send('', { code });
      expect([response.status, await response.text()]).toEqual([401, '']);
    }
    expect((await app.request('/health', { headers: { Authorization: 'Bearer no' } })).status).toBe(401);
    expect((await app.request('/health', { headers: { Authorization: 'Bearer ben-2' } })).status).toBe(200);
    expect(asked).toEqual([]);
  });

  test('ten wrong codes from one address make it wait an hour, and nobody else', async () => {
    const { app, send, clock, log } = start();
    const from = (address: string, code: string) => send('', { code, headers: { 'X-Forwarded-For': address } });
    for (let i = 0; i < 9; i++) expect((await from('203.0.113.7', `mei-${i + 2}`)).status).toBe(401);
    expect((await from('203.0.113.7', 'mei-1')).status).toBe(200);
    expect((await app.request('/health', { headers: { Authorization: 'Bearer no', 'X-Forwarded-For': '203.0.113.7' } })).status).toBe(401);
    expect((await from('203.0.113.7', 'mei-1')).status).toBe(503);
    expect((await app.request('/health', { headers: { 'X-Forwarded-For': '203.0.113.7' } })).status).toBe(200);
    expect((await from('203.0.113.8', 'mei-1')).status).toBe(200);
    expect(log.join()).not.toMatch(/203|mei/);
    clock.now = new Date(NOON.getTime() + 3_600_001);
    expect((await from('203.0.113.7', 'mei-1')).status).toBe(200);
  });

  test('stops after 20 photos for a code and 100 in all, until the next day in Singapore', async () => {
    const { send, clock, asked } = start({ now: new Date('2026-12-28T23:59:00+08:00') });
    for (let i = 0; i < 20; i++) expect((await send()).status).toBe(200);
    const refused = await send();
    expect([refused.status, await refused.json()]).toEqual([429, { problem: 'too-many' }]);
    expect((await send('', { code: 'ben-2' })).status).toBe(200);
    expect(asked).toHaveLength(21);
    clock.now = new Date('2026-12-29T00:00:00+08:00');
    expect((await send()).status).toBe(200);
  });

  test('photo 101 in all is refused', async () => {
    const { send } = start({ perCode: 1000 });
    for (let i = 0; i < 100; i++) expect((await send('', { code: i % 2 ? 'mei-1' : 'ben-2' })).status).toBe(200);
    expect((await send()).status).toBe(429);
  });

  test('refuses what is too big or no picture, before it is read or counted', async () => {
    const { send, asked } = start({ perCode: 1 });
    const big = new Uint8Array(BIGGEST + 1);
    big.set(JPEG);
    expect((await send('', { body: big })).status).toBe(413);
    expect((await send('', { body: 'GIF89a', headers: { 'Content-Type': 'image/jpeg' } })).status).toBe(415);
    expect((await send('', { body: '' })).status).toBe(415);
    expect(asked).toEqual([]);
    expect((await send('', { body: big.slice(0, BIGGEST) })).status).toBe(200);
  });

  test('only the app and this computer may use it from a browser', async () => {
    const { app, send } = start();
    for (const Origin of ['https://evil.example', 'https://jxboi.github.io.evil.example', 'null', 'http://localhost.evil.example']) {
      expect((await send('', { headers: { Origin } })).status, Origin).toBe(403);
    }
    for (const Origin of ['https://jxboi.github.io', 'http://localhost:5173', 'http://127.0.0.1:4173']) {
      const response = await send('', { headers: { Origin } });
      expect(response.status).toBe(200);
      expect(response.headers.get('Access-Control-Allow-Origin')).toBe(Origin);
      const before = await app.request('/receipts', { method: 'OPTIONS', headers: { Origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization' } });
      expect(before.headers.get('Access-Control-Allow-Headers')).toContain('Authorization');
    }
    // The app has to be able to see that its code is not known
    expect((await send('', { code: 'no', headers: { Origin: 'https://jxboi.github.io' } })).headers.get('Access-Control-Allow-Origin')).toBe('https://jxboi.github.io');
  });

  test('leaves no photo, no receipt and no code beside a price behind', async () => {
    const { send, log, book, path } = start({ text: `${HEAD}Koka Chicken Noodles,5s,,,2026-12-10,3.05,,\n` });
    await send('mixed');
    await send('broken');
    book.close();
    const disk = readdirSync(folder).map(name => readFileSync(join(folder, name), 'latin1')).join();
    expect(path).toContain(folder);
    expect(disk).toContain('Koka Chicken Noodles 5s');
    for (const left of [disk, log.join('\n')]) for (const secret of ['SECRET PHOTO', 'JAM', 'KOKA NDL', 'PLASTIC']) expect(left).not.toContain(secret);
    expect(log.join('\n')).not.toMatch(/mei-1|Koka|Minimart|\d\.\d\d\b/);
  });

  test('when the app stops waiting, its prices stay new for the next try', async () => {
    const leave = new AbortController();
    const reader = fakeReader(() => NOON);
    let slow = true;
    const { send } = start({
      reader: async ask => {
        const answer = await reader(ask);
        if (slow) leave.abort();
        return answer;
      },
    });
    await send('no-prices', { signal: leave.signal }).catch(() => {});
    slow = false;
    expect((await answerOf(await send('no-prices'))).newPrices).toBe(6);
    expect((await answerOf(await send('no-prices'))).newPrices).toBe(0);
  });
});

describe('fake reader', () => {
  test('has a receipt with a question, an old price and things it does not know', async () => {
    const { send, book } = start();
    addOldPrice(book, TODAY);
    const donki = await answerOf(await send('donki'));
    expect(donki.items.filter(i => !i.sure).map(i => i.line)).toEqual(['Meiji Milk']);
    expect(donki.prices['Lipton Green Tea 20s']!.Giant).toEqual({ price: 560, day: '2026-11-04', old: true });
    const mixed = await answerOf(await send('mixed'));
    expect(mixed.shop).toBe('Corner Minimart');
    expect(mixed.items.map(i => [i.product, i.quantity, i.price])).toEqual([
      ['SongHe Thai Rice 5kg', 1, 1490], ['Koka Chicken Noodles 5s', 2, 310], ['Owl Kopi-O 30s', 1, 780], [null, 1, 480], [null, 1, 215], [null, 1, 10],
    ]);
  });
});

test('a receipt from a clothes shop is read, and none of its prices are kept', async () => {
  const { send } = start();
  const answer = await answerOf(await send('clothes'));
  expect(answer).toMatchObject({ shop: 'Uniqlo', total: 10260, newPrices: 0, prices: {} });
  expect(answer.items.map(i => [i.line, i.product, i.quantity, i.paid])).toEqual([
    ['U AIRISM COTTON T-SHIRT', null, 2, 3980], ['W LINEN SHIRT L/S', null, 1, 4990], ['SOCKS 3 PAIRS', null, 1, 1290],
  ]);
});

describe('on the Mac', () => {
  test('the settings say what is wrong', () => {
    expect(settingsFrom({ READER: 'fake' })).toMatchObject({ codes: ['test'], port: 3000, perCode: 20, perDay: 100, model: 'google/gemini-3.5-flash-lite' });
    expect(settingsFrom({ OPENROUTER_API_KEY: 'k', CODES: 'a-1, b-2,' }).codes).toEqual(['a-1', 'b-2']);
    expect(() => settingsFrom({})).toThrow('OPENROUTER_API_KEY');
    expect(() => settingsFrom({ READER: 'fake', PORT: 'x' })).toThrow('PORT');
    for (const APP of ['nonsense', 'jxboi.github.io', 'ftp://x.y']) expect(() => settingsFrom({ READER: 'fake', APP })).toThrow('APP in .env');
    expect(() => settingsFrom({ READER: 'fake', PORT: '70000' })).toThrow('PORT in .env');
  });

  test('a server that cannot start says why, and a wrong line is named when the file is saved', async () => {
    const run = (PORT: number, DATA = folder) => Bun.spawn([process.execPath, 'src/index.ts'], { cwd: HOME, env: { ...process.env, READER: 'fake', PORT: String(PORT), DATA }, stdout: 'pipe', stderr: 'pipe' });
    const taken = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: () => new Response() });
    const port = taken.port!;
    const second = run(port);
    expect(await new Response(second.stderr).text()).toBe(`Port ${port} is in use, maybe by this server already. Stop the other one, or change PORT in .env\n`);
    expect(await second.exited).toBe(1);
    mkdirSync(join(folder, 'fake'), { recursive: true });
    writeFileSync(join(folder, 'fake/prices.csv'), HEAD);
    const file = join(folder, 'not-a-folder');
    writeFileSync(file, '');
    const nowhere = run(port, file);
    expect(await new Response(nowhere.stderr).text()).toContain('DATA in .env');
    await taken.stop(true);
    const server = run(port);
    let said = '';
    const until = async (words: string) => {
      for await (const part of server.stdout) if ((said += new TextDecoder().decode(part)).includes(words)) return;
    };
    const reader = until('line 2');
    await Bun.sleep(700);
    writeFileSync(join(folder, 'fake/prices.csv'), `${HEAD}Rice,5kg,,,2026-12-01,abc,,\n`);
    await Promise.race([reader, Bun.sleep(4000)]);
    server.kill();
    expect(said).toContain('line 2: "abc" at FairPrice is not a price');
  });

  test('.env.example has every setting, and no secret', () => {
    const lines = readFileSync(join(HOME, '.env.example'), 'utf8').split('\n');
    const names = lines.flatMap(line => /^([A-Z_]+)=/.exec(line)?.[1] ?? []);
    const used = [...readFileSync(join(HOME, 'src/settings.ts'), 'utf8').matchAll(/(?:text|whole)\('([A-Z_]+)'/g)].map(m => m[1]!);
    expect(names.sort()).toEqual([...new Set(used)].sort());
    for (const name of ['OPENROUTER_API_KEY', 'CODES']) expect(lines).toContain(`${name}=`);
  });

  test('invented prices never get into the price database of the real reader, also with DATA set', async () => {
    const real = (DATA?: string) => settingsFrom({ OPENROUTER_API_KEY: 'k', DATA }).data;
    const fake = (DATA?: string) => settingsFrom({ READER: 'fake', DATA }).data;
    expect(real(folder)).toBe(folder);
    expect([fake(folder), fake()]).toEqual([join(folder, 'fake'), join(real(), 'fake')]);
    // It stores its old price before it finds that the port is in use
    const taken = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: () => new Response() });
    const start = Bun.spawn([process.execPath, 'src/index.ts'], { cwd: HOME, env: { ...process.env, READER: 'fake', PORT: String(taken.port), DATA: folder }, stdout: 'ignore', stderr: 'ignore' });
    expect(await start.exited).toBe(1);
    await taken.stop(true);
    expect(readdirSync(folder)).toEqual(['fake']);
    expect(existsSync(join(folder, 'fake/prices.db'))).toBe(true);
  });

  test('the service keeps a path to Bun that stays after an update', () => {
    const cellar = '/opt/homebrew/Cellar/bun/1.4.5/bin/bun';
    expect(lasting(cellar, path => path === '/opt/homebrew/opt/bun/bin/bun')).toBe('/opt/homebrew/opt/bun/bin/bun');
    expect(lasting(cellar, () => false)).toBe(cellar);
    expect(lasting('/Users/me/.bun/bin/bun', () => true)).toBe('/Users/me/.bun/bin/bun');
  });

  test('the service starts by itself and again after a crash', () => {
    const text = plist('/Users/a b/.bun/bin/bun', '/Users/a&b/server');
    expect(text).toContain('<string>/Users/a&amp;b/server</string>');
    for (const key of ['RunAtLoad', 'KeepAlive']) expect(text).toMatch(new RegExp(`<key>${key}</key>\\s*<true/>`));
  });
});
