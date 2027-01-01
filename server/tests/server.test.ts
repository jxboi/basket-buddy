import { Database } from 'bun:sqlite';
import { beforeEach, describe, expect, test } from 'bun:test';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { nameOf, PICTURES, PRODUCTS, SHOPS, type GroceryId } from '../../src/data';
import { BIGGEST } from '../src/app';
import { Book } from '../src/book';
import { addDays } from '../src/days';
import { addSeen, fakeReader } from '../src/fake';
import { openRouter } from '../src/openrouter';
import { PriceFile, readPrices } from '../src/priceFile';
import { check, type Read } from '../src/receipt';
import { lasting, plist } from '../src/service';
import { HOME, settingsFrom } from '../src/settings';
import { answerOf, cleanUp, EXAMPLE, HEAD, JPEG, newFolder, NOON, start, TODAY } from './start';

cleanUp();

let folder: string;
beforeEach(() => void (folder = newFolder()));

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

  test('reads a cut-off receipt as far as it goes, and keeps prices only for history', async () => {
    const { send, path, log } = start();
    const answer = await answerOf(await send('cut-items'));
    expect(answer).toMatchObject({ shop: 'FairPrice', day: TODAY, total: 4840, cut: true, newPrices: 0 });
    expect(answer.items).toHaveLength(6);
    const without = await answerOf(await send('cut-no-prices'));
    expect(without).toMatchObject({ shop: 'Corner Minimart', cut: true, newPrices: 0 });
    expect(without.total).toBe(without.items.reduce((sum, item) => sum + item.paid, 0));
    expect(log.at(-1)).toContain('cut-off receipt with 4 items');
    expect(await answerOf(await send('cut-no-shop'))).toMatchObject({ shop: null, cut: true, newPrices: 0 });
    const db = new Database(path, { readonly: true });
    expect(db.query('SELECT count(*) AS n FROM prices').get()).toEqual({ n: 0 });
    expect(db.query("SELECT count(*) AS n FROM doubted WHERE why = 'cut off'").get()).toEqual({ n: 10 });
    db.close();
    // The whole one is new to the server
    expect((await answerOf(await send('no-prices'))).newPrices).toBe(6);
  });

  test('ignores what to pretend with a real reader', async () => {
    const { send, asked } = start({ kind: 'openrouter' });
    expect((await answerOf(await send('blurred'))).shop).toBe('FairPrice');
    expect(asked).toEqual(['']);
  });

  const receipt = {
    kind: 'receipt', shop: 'NTUC', groceries: true, address: '1 Sample Street, Singapore 570101', postal_code: '', currency: '', abroad: false, day: '2026-12-28', total: 3,
    items: [{ line: 'X', name: 'X 1kg', product: 0, sure: true, quantity: 1, amount: 3, deal: false, by_weight: false }],
  };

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
    expect(got).toHaveLength(1);
    const line = got[0]!.body.response_format.json_schema.schema.properties.items.items;
    expect(line.required).toContain('picture');
    // Gemini can turn a request away when the shape has a long fixed list, so the names stand in the question
    expect(line.properties.picture).toEqual({ type: 'string', description: expect.any(String) });
    expect(new Set(Object.values(PICTURES)).size).toBe(288);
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
    for (const asked of ['The address and the postal code are those of the shop', 'The currency: only what is printed', 'Never one for a delivery']) expect(words.text).toContain(asked);
    expect(Object.keys(first!.body.response_format.json_schema.schema.properties)).toEqual(expect.arrayContaining(['currency', 'abroad', 'address', 'postal_code', 'groceries']));
    // A receipt from Uniqlo was once turned away because only supermarkets were asked for
    expect(words.text).toContain('any shop');
    expect(words.text).toContain(`\nThe drawings: ${Object.keys(PICTURES).join(', ')}.\n`);
    expect(words.text).toContain('A general one, such as Vegetables, Fruit, Meat, Drinks, Cleaning, Medicine, Clothes, Electronics or Toys, is only for what has none of its own');
    expect(words.text).not.toContain('supermarket receipt');
    // An order confirmation was turned away once, because it is not called a receipt
    for (const asked of ['an order confirmation or an invoice, whatever its title says', 'no paper that lists what was bought or ordered with its prices', 'delivery or installation charges', 'a free gift without a price', "is often the customer's", 'never the one of the printing or the delivery']) expect(words.text).toContain(asked);
    expect(words.text).toContain('Still fill in the shop, the day if it is there, and every item whose name and price are both whole');
    expect(words.text).toContain('Leave out a line that is cut through, and never guess');
    expect(image.image_url.url).toBe(`data:image/jpeg;base64,${Buffer.from(JPEG).toString('base64')}`);
  });

  test('pictures never decide a product, a price or a tip', async () => {
    const text = HEAD + 'Brand,1kg,Ice cream,X,' + TODAY + ',1.99,,\n';
    const read = async (picture?: unknown) => {
      const items = [receipt.items[0]!, { ...receipt.items[0]!, line: 'UNKNOWN', sure: false, name: '' }]
        .map(item => ({ ...item, picture }));
      const { send } = start({ text, reader: async () => ({ answer: { ...receipt, items, total: 6 }, dollars: 0 }) });
      return answerOf(await send());
    };
    const plain = await read();
    expect(plain.items.map(i => i.picture)).toEqual(['icecream', null]);
    expect(plain.prices['Brand 1kg']!.FairPrice!.price).toBe(199);
    for (const bad of ['none', 'unknown', 'constructor', null, 1]) expect(await read(bad)).toEqual(plain);
    const drawn = await read('Fish');
    expect(drawn.items[1]).toMatchObject({ picture: 'fish', product: null, sure: false });
    expect(drawn).toEqual({ ...plain, items: [plain.items[0]!, { ...plain.items[1]!, picture: 'fish' }] });
  });

  test('the price file takes every name on the picture sheet, and earlier ones', () => {
    const names = [...Object.entries(PICTURES), ['Greens', 'greens'], ['Sweets', 'mochi'], ['Paper', 'towel'], ['Kopi', 'kopi'], ['Carrots', 'carrots']];
    const { products, problems } = readPrices(HEAD + names.map(([name], i) => `Product ${i},,${name},,,,,\n`).join(''), TODAY);
    expect(problems).toEqual([]);
    expect(products.map(p => p.picture as string)).toEqual(names.map(([, id]) => id!));
  });

  test('the fake reader gives pictures even without a match and leaves the plastic bag plain', async () => {
    const { send } = start();
    expect((await answerOf(await send('mixed'))).items.map(i => i.picture)).toEqual(['rice', 'noodles', 'kopi', 'jam', 'bananas', null]);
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
    expect(ok).toMatchObject({ shop: 'NTUC', total: 300, postal: '570101', groceries: true, items: [{ guess: 'X 1kg' }] });
    expect((check({ ...receipt, postal_code: 'S 5701', address: 'Tel 91234567' }, list, TODAY) as Read).postal).toBeNull();
    expect((check({ ...receipt, shop: 'SHENG  SIONG' }, list, TODAY) as Read).shop).toBe('Sheng Siong');
    expect((check({ ...receipt, day: '2027-01-01' }, list, TODAY) as Read).day).toBeNull();
    expect((check({ ...receipt, day: '2026-02-31' }, list, TODAY) as Read).day).toBeNull();
    expect((check({ ...receipt, items: [{ ...item, product: 99 }] }, list, TODAY) as Read).items[0]!.guess).toBe('X 1kg');
    expect((check({ ...receipt, items: [{ ...item, product: 4 }] }, list, TODAY) as Read).items[0]!.guess).toBe('Meiji Fresh Milk 2L');
    expect((check({ ...receipt, items: [{ ...item, product: 4, sure: false }] }, list, TODAY) as Read).items[0]!.guess).toBe('X 1kg');
    expect(check({ ...receipt, items: [] }, list, TODAY)).toBe('not-a-receipt');
    const cut = { ...receipt, kind: 'cut-off', total: 0 };
    expect(check({ ...cut, items: [item, { ...item, line: '' }, { ...item, amount: 0 }] }, list, TODAY)).toMatchObject({ total: 300, cut: true, items: [{ line: 'X' }] });
    expect(check({ ...cut, shop: '' }, list, TODAY)).toMatchObject({ shop: null, cut: true });
    expect(check({ ...receipt, items: [item, { ...item, line: '' }, { ...item, amount: -1 }] }, list, TODAY)).toMatchObject({ items: [{ line: 'X' }] });
    expect(check({ ...receipt, kind: 'blurred' }, list, TODAY)).toMatchObject({ items: [{ line: 'X' }] });
    for (const less of [{ items: [] }, { items: [{ ...item, line: ' ' }] }]) expect(check({ ...cut, ...less }, list, TODAY)).toBe('cut-off');
    const bad = [null, 'x', {}, { ...receipt, items: 1 }, { ...receipt, items: [null] }, { ...receipt, total: '3' }, { ...receipt, currency: 1 }, { ...receipt, abroad: 'no' }, { ...receipt, items: [{ ...item, quantity: 0.5 }] }];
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

  const list = readPrices(`${HEAD}Rice,5kg,,,2026-12-10,10.00,9.00,\nMilk,2L,,,2026-11-29,5.00,,\n`, TODAY);
  const at = (shop: string, price: number, day: string, postal = '') => ({ shop, postal, price, day });
  const pricesOf = (book: Book, name: string, today = TODAY) => book.others(name, { shop: null, postal: null }, list, today, 2).prices;

  test('the newest price counts, from the file or a receipt, and an old one is marked', () => {
    const book = new Book(':memory:');
    book.put('Rice 5kg', at('FairPrice', 1100, '2026-12-09'));
    expect(pricesOf(book, 'Rice 5kg').FairPrice).toEqual({ price: 1000, day: '2026-12-10' });
    book.put('Rice 5kg', at('FairPrice', 1050, '2026-12-11'));
    expect(pricesOf(book, 'Rice 5kg').FairPrice).toEqual({ price: 1050, day: '2026-12-11' });
    expect(pricesOf(book, 'Milk 2L', addDays('2026-11-29', 28)).FairPrice!.old).toBeUndefined();
    expect(pricesOf(book, 'Milk 2L', addDays('2026-11-29', 29)).FairPrice!.old).toBe(true);
  });

  test('counts a price as new when that shop had none in the last 28 days', async () => {
    const { send, clock } = start();
    const fresh = async (fake: string) => (await answerOf(await send(fake))).newPrices;
    expect(await fresh('no-prices')).toBe(6);
    expect(await fresh('no-prices')).toBe(0);
    expect(await fresh('fairprice')).toBe(0);
    clock.now = new Date(NOON.getTime() + 29 * 86_400_000);
    expect(await fresh('no-prices')).toBe(6);
  });

  test('a database from before keeps its prices, without a place', () => {
    const path = join(folder, 'old.db');
    const before = new Database(path, { create: true });
    before.run('CREATE TABLE prices (product TEXT, shop TEXT, price INTEGER, day TEXT, PRIMARY KEY (product, shop, day)) WITHOUT ROWID');
    before.run("INSERT INTO prices VALUES ('Rice 5kg', 'Giant', 950, '2026-12-20')");
    before.close();
    const book = new Book(path);
    expect(book.others('Rice 5kg', { shop: 'FairPrice', postal: '570101' }, list, TODAY, 2)).toEqual({ prices: { 'Sheng Siong': { price: 900, day: '2026-12-10' }, Giant: { price: 950, day: '2026-12-20' } }, far: {} });
    book.close();
    // The server from before still finds its table as it was
    const after = new Database(path);
    after.run("INSERT OR REPLACE INTO prices VALUES ('Rice 5kg', 'Giant', 940, '2026-12-21')");
    after.close();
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
    const { send, log, book, path, folder } = start({ text: `${HEAD}Koka Chicken Noodles,5s,,Koka Noodles 5s,2026-12-10,3.05,,\n` });
    await send('mixed');
    await send('delivery');
    await send('broken');
    book.close();
    const disk = readdirSync(folder).map(name => readFileSync(join(folder, name), 'latin1')).join();
    expect(path).toContain(folder);
    expect(disk).toContain('Koka Chicken Noodles 5s');
    for (const left of [disk, log.join('\n')]) for (const secret of ['SECRET PHOTO', 'BANANAS']) expect(left).not.toContain(secret);
    // The address of the customer, a phone number and a name
    for (const secret of ['460012', 'Bedok', 'BEDOK', '9123', 'Mei Ling', 'MEI LING']) expect(disk + log.join()).not.toContain(secret);
    expect(log.join('\n')).not.toMatch(/mei-1|Koka|Minimart|ROSELLE|570101|\d\.\d\d\b/);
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
  test('has a receipt with a name that waits, an old price and things it does not know', async () => {
    const { send, book } = start();
    addSeen(book, TODAY);
    const donki = await answerOf(await send('donki'));
    expect(donki.items.filter(i => !i.product).map(i => i.line)).toEqual(['Meiji Milk']);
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

test('an order confirmation is read, without its free gift, and none of its prices are kept', async () => {
  const { send } = start();
  const answer = await answerOf(await send('order'));
  expect(answer).toMatchObject({ shop: 'Sample Electrical', total: 246_000, newPrices: 0, prices: {} });
  expect(answer.items.map(i => [i.line, i.paid])).toEqual([['SAMPLE WASHER FRONT LOAD 9KG', 104_700], ['SAMPLE FRIDGE 3 DOOR 365L', 138_000]]);
});

describe('on the Mac', () => {
  test('the settings say what is wrong', () => {
    expect(settingsFrom({ READER: 'fake' })).toMatchObject({ codes: ['test'], port: 3000, perCode: 20, perDay: 100, model: 'google/gemini-3.5-flash-lite' });
    expect(settingsFrom({ OPENROUTER_API_KEY: 'k', CODES: 'a-1, b-2,' }).codes).toEqual(['a-1', 'b-2']);
    expect(() => settingsFrom({})).toThrow('OPENROUTER_API_KEY');
    expect(() => settingsFrom({ READER: 'fake', PORT: 'x' })).toThrow('PORT');
    for (const APP of ['nonsense', 'jxboi.github.io', 'ftp://x.y']) expect(() => settingsFrom({ READER: 'fake', APP })).toThrow('APP in .env');
    expect(() => settingsFrom({ READER: 'fake', PORT: '70000' })).toThrow('PORT in .env');
    expect(settingsFrom({ READER: 'fake' })).toMatchObject({ namesPort: 3001, nearKm: 2, map: null });
    expect(settingsFrom({ OPENROUTER_API_KEY: 'k', ONEMAP_EMAIL: 'a@b.c', ONEMAP_PASSWORD: 'p', NEAR_KM: '1.5' })).toMatchObject({ nearKm: 1.5, map: { email: 'a@b.c', password: 'p' } });
    expect(() => settingsFrom({ READER: 'fake', PORT: '3001' })).toThrow('NAMES_PORT');
    expect(() => settingsFrom({ READER: 'fake', NEAR_KM: '0' })).toThrow('NEAR_KM');
    expect(() => settingsFrom({ READER: 'fake', ONEMAP_EMAIL: 'a@b.c' })).toThrow('ONEMAP_PASSWORD');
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
    for (const name of ['OPENROUTER_API_KEY', 'CODES', 'ONEMAP_EMAIL', 'ONEMAP_PASSWORD']) expect(lines).toContain(`${name}=`);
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
