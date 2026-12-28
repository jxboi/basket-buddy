import { expect, test } from 'bun:test';
import { nearest } from '../src/namesPage';
import { readPrices } from '../src/priceFile';
import { answerOf, cleanUp, EXAMPLE, HEAD, start, TODAY } from './start';

cleanUp();

const ORIGIN = 'http://localhost:3001';
/** A server where five names wait, and what the page does with them. */
async function five() {
  const server = start();
  await server.send('new-names');
  const ask = (path: string, body?: object, headers: Record<string, string> = { Origin: ORIGIN }) =>
    Promise.resolve(server.names.request(`${ORIGIN}${path}`, body ? { method: 'POST', body: JSON.stringify(body), headers } : {}));
  const now = async (response = ask('/names')) => (await (await response).json()) as { left: number; undo: string | null; name: null | { shop: string; key: string; line: string; guess: string; price: number; near: string[] } };
  /** `product` for the name that is first now. */
  const decide = async (product: string | null) => {
    const { name } = await now();
    return now(ask('/names', { shop: name!.shop, key: name!.key, product }));
  };
  const itemsNow = async () => (await answerOf(await server.send('new-names'))).items.map(i => i.product);
  return { ...server, ask, now, decide, itemsNow };
}

test('"Yes", "Save", "Skip" and "Undo" count for the next receipt', async () => {
  const { book, now, decide, ask, itemsNow, file } = await five();
  expect(await now()).toMatchObject({ left: 5, undo: null, name: { line: 'CHN OLD GARLIC200G', shop: 'FairPrice', guess: 'China Old Garlic 200g', price: 190 } });
  expect(await decide('China Old Garlic 200g')).toMatchObject({ left: 4, undo: expect.any(String), name: { line: 'MJ HELLO P/DA.MLK50G' } });
  // Typed by hand, and the same as one on the list
  await decide('  meiji fresh  milk 2L ');
  expect(await decide(null)).toMatchObject({ left: 2, name: { line: 'T OKINAWA BRW SGR340', guess: '' } });
  expect(await itemsNow()).toEqual(['SongHe Thai Rice 5kg', 'Meiji Fresh Milk 2L', null, null, null, 'China Old Garlic 200g']);
  // An approved product joins the list that the reader gets, and the price file is as it was
  expect(book.whole(file.now()).products.map(p => p.name)).toContain('China Old Garlic 200g');
  expect(file.now().products.map(p => p.name)).not.toContain('China Old Garlic 200g');

  const undo = async () => now(ask('/undo', { step: (await now()).undo }));
  const { undo: step } = await now();
  expect(await undo()).toMatchObject({ left: 3, name: { line: 'N PC TOM YAM SFD 70G', price: 162 } });
  // The same step again, as after an answer that got lost, takes back nothing more
  for (const again of [step, undefined, null]) expect(await now(ask('/undo', { step: again }))).toMatchObject({ left: 3 });
  await undo();
  expect(await undo()).toMatchObject({ left: 5, undo: null });
  // The prices from the receipt in between wait again too
  expect(await itemsNow()).toEqual(['SongHe Thai Rice 5kg', null, null, null, null, null]);
  for (const name of ['China Old Garlic 200g', 'Meiji Fresh Milk 2L']) expect(book.others(name, { shop: null, postal: null }, { ...file.now(), products: [] }, TODAY, 2).prices).toEqual({});
});

test('"Undo" brings back a price that was replaced', async () => {
  const { book, file, decide, ask } = await five();
  book.put('China Old Garlic 200g', { shop: 'FairPrice', postal: '', price: 200, day: TODAY });
  const price = () => book.others('China Old Garlic 200g', { shop: null, postal: null }, file.now(), TODAY, 2).prices.FairPrice?.price;
  await decide('China Old Garlic 200g');
  expect(price()).toBe(190);
  await ask('/undo', { step: book.lastStep });
  expect(price()).toBe(200);
});

test('a name that the owner writes into the price file waits no longer, and its price counts', async () => {
  const server = start({ text: HEAD });
  await server.send('new-names');
  const left = async () => ((await (await server.names.request(`${ORIGIN}/names`)).json()) as { left: number }).left;
  const before = await left();
  const text = `${HEAD}China Old Garlic,200g,,CHN OLD GARLIC200G,,,,\n`;
  server.file.now = () => readPrices(text, TODAY);
  expect(await left()).toBe(before - 1);
  expect(server.book.others('China Old Garlic 200g', { shop: null, postal: null }, server.file.now(), TODAY, 2).prices.FairPrice).toMatchObject({ price: 190 });
  expect((await answerOf(await server.send('new-names'))).items.map(i => i.product)).toContain('China Old Garlic 200g');
});

test('a name that was decided meanwhile, and nonsense, change nothing', async () => {
  const { ask, now, book } = await five();
  const { name } = await now();
  const say = (product: unknown) => ask('/names', { shop: name!.shop, key: name!.key, product });
  for (const bad of ['', '  ', 5, undefined]) expect((await say(bad)).status).toBe(400);
  expect((await say('A 1kg')).status).toBe(200);
  expect((await now(say('B 1kg'))).left).toBe(4);
  expect(book.whole(readPrices(EXAMPLE, TODAY)).products.map(p => p.name)).not.toContain('B 1kg');
});

test('only the page itself may change something, and nothing comes through Funnel', async () => {
  const { names, app, ask, now } = await five();
  const { name } = await now();
  const body = { shop: name!.shop, key: name!.key, product: null };
  for (const headers of [{}, { Origin: 'https://evil.example' }, { Origin: 'null' }, { Origin: 'http://localhost:3000' }, { Origin: ORIGIN, 'Tailscale-Funnel-Request': '?1' }] as Record<string, string>[]) {
    expect((await ask('/names', body, headers)).status, JSON.stringify(headers)).toBe(403);
    expect((await ask('/undo', {}, headers)).status).toBe(403);
  }
  for (const path of ['/', '/names']) expect((await names.request(`${ORIGIN}${path}`, { headers: { 'Tailscale-Funnel-Request': '?1' } })).status).toBe(403);
  // Another website that says it is this computer
  expect((await names.request('http://evil.example/names')).status).toBe(403);
  expect((await now()).left).toBe(5);
  // From the owner's phone, through Tailscale Serve
  const phone = 'mac-mini.tail1234.ts.net:8444';
  const done = await names.request(`http://${phone}/names`, { method: 'POST', body: JSON.stringify(body), headers: { Host: phone, Origin: `https://${phone}` } });
  expect(await done.json()).toMatchObject({ left: 4 });
  // The port of the app knows nothing of it
  for (const path of ['/names', '/undo', '/names.html']) for (const method of ['GET', 'POST']) expect((await app.request(path, { method })).status).toBe(404);
  expect((await app.request('/')).status).toBe(404);
  expect(await (await names.request(`${ORIGIN}/`)).text()).toContain('Check the names');
  expect((await names.request(`${ORIGIN}/fredoka-latin-wght-normal.woff2`)).status).toBe(200);
});

test('the list has the products that look most like it', () => {
  const list = readPrices(EXAMPLE, TODAY);
  expect(nearest('Meiji Milk 2L', list)[0]).toBe('Meiji Fresh Milk 2L');
  expect(nearest('KOKA NDL', list)).toHaveLength(3);
  expect(nearest('X', { ...list, products: [] })).toEqual([]);
});
