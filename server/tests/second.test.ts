import { Database } from 'bun:sqlite';
import { describe, expect, test } from 'bun:test';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Book } from '../src/book';
import { fakeSecond } from '../src/fake';
import { isSame, numbersIn, sizesIn } from '../src/product';
import { readPrices } from '../src/priceFile';
import { noSecond, secondFrom, type Second } from '../src/second';
import { HOME, settingsFrom } from '../src/settings';
import { answerOf, cleanUp, HEAD, JPEG, newFolder, start, TODAY } from './start';

cleanUp();

// The second AI for short names. The rows B1 to B12 of docs/logic.md are in logic.test.ts.

/** Stands in for OpenRouter, and keeps what it was sent. */
function openRouterSays(...answers: (object | Response)[]) {
  const got: any[] = [];
  const server = Bun.serve({
    port: 0,
    async fetch(request) {
      got.push(await request.json());
      const answer = answers.shift() ?? {};
      return answer instanceof Response ? answer : Response.json({ choices: [{ message: { content: JSON.stringify(answer) } }], usage: { cost: 0.0001 } });
    },
  });
  return { got, stop: () => server.stop(true), second: (zdr = true) => secondFrom({ key: 'k', model: 'anthropic/claude-haiku-5.5', zdr, url: `http://localhost:${server.port}` }) };
}

describe('what it gets', () => {
  test('only the new lines and the shop, with the same privacy settings as the photo', async () => {
    const stand = openRouterSays({ answers: [{ number: 1, name: 'Meiji Hello Panda Biscuits 50g' }] }, { answers: [{ number: 1, same: 'unsure', known: 0 }] });
    const { send, log } = start({ second: stand.second() });
    await send('new-names');
    stand.stop();
    const [names, same] = stand.got;
    expect(names.model).toBe('anthropic/claude-haiku-5.5');
    expect(names.reasoning).toEqual({ effort: 'low' });
    for (const body of [names, same]) {
      expect(body.provider).toEqual({ data_collection: 'deny', zdr: true, require_parameters: true });
      expect(body.response_format).toMatchObject({ type: 'json_schema', json_schema: { strict: true } });
      expect(body.messages).toEqual([{ role: 'user', content: expect.any(String) }]);
    }
    const words: string = names.messages[0].content;
    const lines = ['MJ HELLO P/DA.MLK50G', 'T OKINAWA BRW SGR340', 'N PC TOM YAM SFD 70G', 'UIC N/P DW S/F+RF&KT', 'CHN OLD GARLIC200G'];
    expect(words).toContain(lines.map((line, i) => `${i + 1}. "${line}"`).join('\n'));
    expect(words).toContain('"FairPrice"');
    expect(words).toContain('single letters can be wrong');
    expect(words).toContain('never make one up');
    // Not the line that is known, no price, no day, and nothing that the first one said
    for (const not of ['SONGHE', '1.16', '116', TODAY, 'Meiji', 'Panda', 'Nissin', 'China']) expect(words).not.toContain(not);
    // Only the pair that differs in its words is asked about once more, without who said which
    expect(same.messages[0].content).toContain('A: "Meiji Hello Panda Milk 50g", B: "Meiji Hello Panda Biscuits 50g"');
    expect(same.messages[0].content).not.toContain('Nissin');
    expect(log.join()).not.toMatch(/Panda|HELLO|GARLIC/);
  });

  test('ZDR=off allows what it allows for the photo, and a failure says what to look at', async () => {
    const stand = openRouterSays({ answers: [] }, new Response('SECRET', { status: 404 }));
    const { send, log } = start({ second: stand.second(false) });
    await send('new-names');
    expect(stand.got[0].provider).toEqual({ data_collection: 'deny', require_parameters: true });
    await send('new-names');
    stand.stop();
    expect(log.join()).toContain('404: no provider takes this NAMES_MODEL');
    expect(log.join()).not.toContain('SECRET');
  });

  test('a receipt with only known names makes no second request', async () => {
    let asked = 0;
    const second: Second = { ...fakeSecond, names: ask => (asked++, fakeSecond.names(ask)) };
    const { send } = start({ second });
    await send('fairprice');
    await send('no-prices');
    expect(asked).toBe(0);
    await send('names-agree');
    await send('names-agree');
    expect(asked).toBe(1);
  });
});

test('sizes are compared by rule', () => {
  for (const [a, b] of [['1 L', '1000 ml'], ['1.5L', '1500ML'], ['5 kg', '5000g'], ["20'S", '20 bags'], ['10 × 21 g', '21g x 10'], ['6X330ML', '330ml x 6'], ['200GM', '200g'], ['5 S', '5s.']]) expect(sizesIn(a!), `${a} and ${b}`).toBe(sizesIn(b!));
  for (const [a, b] of [['50 g', '10 × 21 g'], ['210 g', '10 × 21 g'], ['50 g', '50 ml'], ['50 g', '5 g'], ['5s', '5 g']]) expect(sizesIn(a!), `${a} and ${b}`).not.toBe(sizesIn(b!));
  for (const none of ['SGR340', 'UIC N/P DW S/F+RF&KT', '7UP', 'MILO 3IN1', 'NO.3 S/F', 'HYD 5 S.PRT S/RAZOR', '']) expect(sizesIn(none), none).toBe('');
  expect(isSame('Pokka Green Tea 1L', 'POKKA Green-Tea 1000 ml')).toBe(true);
  expect(isSame('Pokka Green Tea 1L', 'Pokka Oolong Tea 1L')).toBe(false);
  expect(isSame('Sample Marker 1.0', 'Sample Marker 10')).toBe(false);
  expect(isSame('Sample Toy 1 23', 'Sample Toy 12 3')).toBe(false);
  expect(isSame('Sample Milk, 2L', 'sample-milk 2 l')).toBe(true);
});

test('the numbers on a thing without a size', () => {
  const pens: [string, string][] = [
    ['UNI JETSTREAM 0.7 RED', '0.7'], ['UNI JETS SPORT BP 1.0MM BLACK', '1'], ['Energel Kawaii (0.5mm)', '0.5'], ['UNI SIGNO GEL PEN BLUE', ''], ['PEN .7mm', '0.7'],
    ['PEN0.7 RED', '0.7'], ['PEN-0.7 RED', '0.7'], ['PEN 0.7MMRED', '0.7'], ['PEN 0.7/RED', '0.7'], ['PEN 0,7 RED', '0.7'], ['PEN 0.5/0.7 RED', '0.5, 0.7'],
    ['PENCIL NO.2', '2'], ['PENCIL-2B', '2'], ['PENCIL2B', '2'], ['MARKER 1-2MM', '1, 2'], ['RULER-30CM', '30'], ['NOVEL 1984', '1984'], ['BLOCKS 10698', '10698'],
    ['GEL 0.7 3s', '0.7'], ['LEAD 0.5 4902505521447', '0.5'], ['SXN-150 0.7', '0.7, 150'],
  ];
  for (const [line, numbers] of pens) expect(numbersIn(line), line).toBe(numbers.split(', ').sort((a, b) => Number(a) - Number(b)).join(', '));
});

describe('when there is none', () => {
  const settings = (more: Record<string, string>) => settingsFrom({ READER: 'fake', ...more });
  test('both models have to come from different companies', () => {
    expect(noSecond(settings({}))).toBeNull();
    expect(settings({}).namesModel).toBe('anthropic/claude-haiku-5.5');
    expect(noSecond(settings({ MODEL: 'anthropic/claude-sonnet-5.6' }))).toContain('both from anthropic');
    expect(noSecond(settings({ NAMES_MODEL: 'google/gemini-3.5-flash-lite' }))).toContain('both from google');
    expect(noSecond(settings({ NAMES_MODEL: '' }))).toContain('no NAMES_MODEL');
  });

  test('the server says so at the start, and new names are shown as printed', async () => {
    const folder = newFolder();
    const port = 4390;
    const run = Bun.spawn([process.execPath, 'src/index.ts'], { cwd: HOME, env: { ...process.env, READER: 'fake', CODES: 'test', DATA: folder, PORT: String(port), NAMES_PORT: String(port + 1), MODEL: 'google/a', NAMES_MODEL: 'google/b' }, stdout: 'pipe' });
    for (let i = 0; i < 50 && !(await fetch(`http://localhost:${port}/health`).then(r => r.ok, () => false)); i++) await Bun.sleep(100);
    const response = await fetch(`http://localhost:${port}/receipts?fake=names-agree`, { method: 'POST', body: JPEG, headers: { Authorization: 'Bearer test' } });
    const { items } = await answerOf(response);
    run.kill();
    expect(await new Response(run.stdout).text()).toContain('MODEL and NAMES_MODEL in .env are both from google');
    expect(items.map(i => i.product)).toEqual(['SongHe Thai Rice 5kg', null, null, null, null, null]);
  });
});

test('the phone waits at most 5 seconds for it, also with a slow map, and not at all when it fails', async () => {
  const forever = () => new Promise<never>(() => {});
  const took = async (second: Second) => {
    const started = performance.now();
    const { status } = await start({ second, locate: forever }).send('new-names');
    expect(status).toBe(200);
    return performance.now() - started;
  };
  const down = () => Promise.reject(new Error('down'));
  const [first, then, fails] = await Promise.all([
    took({ names: forever, same: forever }),
    took({ names: async ({ lines }) => ({ names: lines.map(() => 'Meiji Hello Panda Biscuits 50g'), dollars: 0 }), same: forever }),
    took({ names: down, same: down }),
  ]);
  // The server stops waiting after 4.8 seconds, and a busy machine needs a little longer to say so
  for (const slow of [first, then]) expect(slow).toBeLessThan(5_500);
  expect(fails).toBeLessThan(1_500);
}, 10_000);

test('a name table from before works as it is, and names that waited are asked once', async () => {
  const folder = newFolder();
  const path = join(folder, 'prices.db');
  const old = new Database(path, { create: true });
  old.run('CREATE TABLE names (shop TEXT, key TEXT, line TEXT, state TEXT, guess TEXT, product TEXT, seen INTEGER, PRIMARY KEY (shop, key)) WITHOUT ROWID');
  old.run('CREATE TABLE waiting (shop TEXT, key TEXT, postal TEXT, price INTEGER, day TEXT, got TEXT, why TEXT, PRIMARY KEY (shop, key, postal, day, price, got, why)) WITHOUT ROWID');
  old.run("INSERT INTO names VALUES ('FairPrice', 'a50g', 'A 50G', 'approved', '', 'A Tea 50g', 1), ('FairPrice', 'b50g', 'B 50G', 'skipped', '', '', 1), ('FairPrice', 'c50g', 'C 50G', 'waiting', 'C Tea 50g', '', 2), ('FairPrice', 'd50g', 'D 50G', 'waiting', '', '', 1)");
  old.run("INSERT INTO waiting VALUES ('FairPrice', 'c50g', '', 200, '2026-12-20', '2026-12-20', '')");
  old.close();
  const book = new Book(path);
  const list = readPrices(HEAD, TODAY);
  const read = { shop: 'FairPrice', groceries: true, postal: null, day: TODAY, total: 0, items: ['A 50G', 'B 50G', 'C 50G', 'D 50G'].map(line => ({ line, guess: '', byWeight: false, deal: false, quantity: 1, price: 210, paid: 210 })) };
  const lines = book.unnamed(read, book.whole(list));
  expect(lines.map(l => l.line)).toEqual(['C 50G', 'D 50G']);
  book.setNamed('FairPrice', lines[0]!, 'C Tea 50g', list, TODAY);
  book.setNamed('FairPrice', lines[1]!, null, list, TODAY);
  expect(book.unnamed(read, book.whole(list))).toEqual([]);
  // The price that waited counts now
  expect(book.others('C Tea 50g', { shop: null, postal: null }, list, TODAY, 2).prices.FairPrice).toMatchObject({ price: 200, day: '2026-12-20' });
  expect(book.waiting().map(n => n.line)).toEqual(['D 50G']);
  book.close();
});

test('`bun run try` prints both names, whether they agree and the cost, and keeps nothing', async () => {
  const [folder, photos] = [newFolder(), newFolder()];
  writeFileSync(join(photos, 'a.jpg'), JPEG);
  mkdirSync(join(folder, 'fake'));
  writeFileSync(join(folder, 'fake/prices.csv'), `${HEAD}SongHe Thai Rice,5kg,,SONGHE RICE 5KG,,,,\n`);
  const run = Bun.spawnSync([process.execPath, 'src/try.ts', photos], { cwd: HOME, env: { ...process.env, READER: 'fake', DATA: folder } });
  const said = run.stdout.toString();
  expect(run.exitCode).toBe(0);
  expect(said).toMatch(/second AI: no idea {2}→ {2}left out, (one does not know|neither knows)/);
  expect(said.match(/known from your price file: SongHe Thai Rice 5kg/g)).toHaveLength(1);
  expect(said).toMatch(/\$0\.0000 and \$0\.0000 for the names/);
  expect(readdirSync(join(folder, 'fake'))).toEqual(['prices.csv']);
  expect(readFileSync(join(HOME, 'src/try.ts'), 'utf8')).not.toContain('Book');
});

describe('an automatic name', () => {
  const NAMES = 'http://localhost:3001';
  const nowhere = { shop: null, postal: null };
  async function agreed(more = {}) {
    const server = start(more);
    const seen = await answerOf(await server.send('names-agree'));
    const post = (path: string, body: object) => server.names.request(`${NAMES}${path}`, { method: 'POST', body: JSON.stringify(body), headers: { Origin: NAMES } });
    const list = async () => (await (await server.names.request(`${NAMES}/automatic`)).json()) as { shop: string; key: string; line: string; product: string; price: number }[];
    const undo = async (line: string) => {
      const one = (await list()).find(n => n.line === line)!;
      return (await (await post('/automatic/undo', { shop: one.shop, key: one.key })).json()) as { left: number; automatic: number; undo: string | null; name: { line: string; guess: string; price: number } | null };
    };
    const price = (product: string) => server.book.others(product, nowhere, server.file.now(), TODAY, 2).prices.FairPrice?.price;
    return { ...server, seen, list, undo, price, post };
  }

  test('counts for the receipt itself, with other words and as a product that we know', async () => {
    const { seen, list } = await agreed();
    expect(seen.items.map(i => i.product)).toEqual(['SongHe Thai Rice 5kg', 'Meiji Hello Panda Milk 50g', 'Lotte Pepero Almond 32g', 'Gardenia White Bread 400g', 'Koka Chicken Noodles 5s', 'Pokka Green Tea 1000ml']);
    expect(await list()).toHaveLength(5);
  });

  test('can be taken back with every price that came in through it, and no AI approves it again', async () => {
    const { send, undo, price, book, clock, list } = await agreed();
    expect(price('Lotte Pepero Almond 32g')).toBe(135);
    clock.now = new Date('2026-12-29T12:00:00+08:00');
    await send('names-agree');
    expect(await undo('L PEPERO-ALMOND 32G')).toMatchObject({ left: 1, automatic: 4, undo: null, name: { line: 'L PEPERO-ALMOND 32G', guess: 'Lotte Pepero Almond 32g', price: 135 } });
    expect(price('Lotte Pepero Almond 32g')).toBeUndefined();
    expect(book.whole({ shops: [], products: [], problems: [] }).products.map(p => p.name)).not.toContain('Lotte Pepero Almond 32g');
    expect((await answerOf(await send('names-agree'))).items[2]).toMatchObject({ line: 'L PEPERO-ALMOND 32G', product: null });
    expect(await list()).toHaveLength(4);
    // The owner says that it was right after all, and the prices of both days are back
    book.decide('FairPrice', 'lpepero-almond32g', 'Lotte Pepero Almond 32g', readPrices(HEAD, TODAY), '2026-12-29');
    expect(price('Lotte Pepero Almond 32g')).toBe(135);
  });

  test('a price that it had in common with another name is as it was before', async () => {
    const { undo, price, book } = await agreed();
    book.put('Koka Chicken Noodles 5s', { shop: 'FairPrice', postal: '', price: 300, day: TODAY });
    expect(price('Koka Chicken Noodles 5s')).toBe(310);
    await undo('KOKA CHIC NDL 5S');
    expect(price('Koka Chicken Noodles 5s')).toBe(300);
  });

  test('nonsense, a name that is not automatic, and other pages change nothing', async () => {
    const { post, names, book, app } = await agreed();
    for (const bad of [{}, { shop: 'FairPrice' }, { shop: 1, key: 2 }]) expect((await post('/automatic/undo', bad)).status).toBe(400);
    expect((await post('/automatic/undo', { shop: 'FairPrice', key: 'nothing' })).status).toBe(200);
    expect(book.automatics).toBe(5);
    expect((await names.request(`${NAMES}/automatic/undo`, { method: 'POST', body: '{}', headers: { Origin: 'https://evil.example' } })).status).toBe(403);
    expect((await names.request(`${NAMES}/automatic`, { headers: { 'Tailscale-Funnel-Request': '?1' } })).status).toBe(403);
    expect((await app.request('/automatic')).status).toBe(404);
  });

  test('when the owner writes the line into the price file, his product counts', async () => {
    const server = await agreed({ text: HEAD });
    server.file.now = () => readPrices(`${HEAD}Lotte Pepero Dark,32g,,L PEPERO-ALMOND 32G,,,,\n`, TODAY);
    expect(await server.list()).toHaveLength(4);
    expect((await answerOf(await server.send('names-agree'))).items.map(i => i.product)).toContain('Lotte Pepero Dark 32g');
    expect(server.price('Lotte Pepero Almond 32g')).toBeUndefined();
    expect(server.price('Lotte Pepero Dark 32g')).toBe(135);
  });
});
