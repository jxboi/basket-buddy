import { expect, test as base, type Page } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// The owner's page for the short names, each time with a server of its own, because every step changes what it shows

interface Server {
  page: string;
  /** Sends a receipt, and says what the app would show for each line. */
  send(fake: string): Promise<(string | null)[]>;
}
const test = base.extend<{ server: Server }>({
  server: async ({}, use, info) => {
    const port = 4200 + info.parallelIndex * 2;
    const folder = mkdtempSync(join(tmpdir(), 'basket-names-'));
    const run = spawn('bun', ['src/index.ts'], { cwd: join(import.meta.dirname, '../server'), env: { ...process.env, READER: 'fake', CODES: 'test', DATA: folder, PORT: String(port), NAMES_PORT: String(port + 1) }, stdio: 'ignore' });
    const page = `http://localhost:${port + 1}/`;
    await expect.poll(() => fetch(page).then(r => r.status, () => 0)).toBe(200);
    await use({
      page,
      send: async fake => {
        const response = await fetch(`http://localhost:${port}/receipts?fake=${fake}`, { method: 'POST', body: new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), headers: { Authorization: 'Bearer test' } });
        return ((await response.json()) as { items: { product: string | null }[] }).items.map(i => i.product);
      },
    });
    const ended = new Promise(done => run.on('exit', done));
    run.kill();
    await ended;
    rmSync(folder, { recursive: true, force: true });
  },
});

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** A tap once the page listens again: right after a name it takes no tap, because that could be half of a double one. */
const tap = async (page: Page, name: string) => {
  await page.waitForTimeout(450);
  await button(page, name).tap();
};
const asks = (page: Page, left: number, line: string, question: string) =>
  Promise.all([expect(page.locator('#left')).toHaveText(`${left} to check`), expect(page.locator('#line')).toHaveText(line), expect(page.getByRole('heading', { level: 1 })).toHaveText(question)]);

test('names: "Yes", "Skip", "Fix it", the list and "Undo" stay after a reload, and count for the next receipt', async ({ page, server }) => {
  await server.send('new-names');
  await page.goto(server.page);
  await asks(page, 5, 'CHN OLD GARLIC200G', 'China Old Garlic 200g?');
  await expect(page.locator('#where')).toHaveText('FairPrice, $1.90 each');
  await expect(button(page, 'Undo')).toHaveCount(0);
  await tap(page, 'Yes');
  await asks(page, 4, 'MJ HELLO P/DA.MLK50G', 'Meiji Hello Panda Milk 50g?');
  await tap(page, 'Fix it');
  const text = page.getByRole('textbox', { name: 'Full name with the size' });
  await expect(text).toHaveValue('Meiji Hello Panda Milk 50g');
  await expect(text).toBeFocused();
  await text.fill('');
  await expect(button(page, 'Save')).toBeDisabled();
  await text.fill('Meiji Hello Panda Choco 50g');
  await tap(page, 'Save');
  await tap(page, 'Skip');
  await asks(page, 2, 'T OKINAWA BRW SGR340', 'What is it?');
  await page.reload();
  await asks(page, 2, 'T OKINAWA BRW SGR340', 'What is it?');
  await tap(page, 'Type the name');
  await expect(page.getByRole('listitem')).toHaveCount(3);
  const picked = (await page.getByRole('listitem').first().textContent())!;
  await tap(page, picked);
  await tap(page, 'Skip');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('All checked');
  await tap(page, 'Undo the last one');
  await asks(page, 1, 'UIC N/P DW S/F+RF&KT', 'What is it?');
  expect(await server.send('new-names')).toEqual(['SongHe Thai Rice 5kg', 'Meiji Hello Panda Choco 50g', picked, null, null, 'China Old Garlic 200g']);
});

test('names: back from the form decides nothing, and a double tap decides once', async ({ page, server }) => {
  await server.send('new-names');
  await page.goto(server.page);
  await tap(page, 'Fix it');
  await tap(page, 'Back');
  await asks(page, 5, 'CHN OLD GARLIC200G', 'China Old Garlic 200g?');
  // The phone's own back does the same
  await tap(page, 'Fix it');
  await page.goBack();
  await expect(page.locator('#card')).toBeFocused();
  await page.waitForTimeout(450);
  const { x, y, width, height } = (await button(page, 'Yes').boundingBox())!;
  for (let i = 0; i < 2; i++) await page.touchscreen.tap(x + width / 2, y + height / 2);
  await page.waitForTimeout(600);
  await expect(page.locator('#left')).toHaveText('4 to check');
});

test('names: nothing to check, and no server', async ({ page, server }) => {
  await page.goto(server.page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('All checked');
  await expect(page.getByRole('button')).toHaveCount(0);
  await server.send('new-names');
  await page.reload();
  await page.route('**/names', route => route.abort());
  await tap(page, 'Skip');
  await expect(page.getByRole('alert')).toHaveText('That did not work. Try again');
  await page.unroute('**/names');
  await tap(page, 'Skip');
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.locator('#left')).toHaveText('4 to check');
});

test('names: when saving fails, the words stand beside the button and nothing moves', async ({ page, server }) => {
  await server.send('new-names');
  await page.goto(server.page);
  const words = page.getByRole('alert');
  const box = async (name: string) => (await button(page, name).boundingBox())!;
  /** Fails at one button, and says how far below another one the words are. */
  const fail = async (tapped: string, beside = tapped) => {
    await page.waitForTimeout(450);
    const places = () => page.evaluate(() => [...document.querySelectorAll('main :not(.trouble)')].map(el => { const { x, y, width, height } = el.getBoundingClientRect(); return [x, y, width, height].join(); }));
    const before = await places();
    await tap(page, tapped);
    await expect(words).toHaveText('That did not work. Try again');
    expect(await places()).toEqual(before);
    const [{ y, height }, main] = [(await words.boundingBox())!, await box(beside)];
    return y > main.y ? y - main.y - main.height : y + height - main.y;
  };
  await page.route('**/names', route => route.abort());
  await page.route('**/undo', route => route.abort());
  const above = await fail('Yes');
  expect(above).toBeLessThanOrEqual(0);
  expect(above).toBeGreaterThan(-12);
  const card = (await page.locator('#card svg').boundingBox())!;
  expect(card.y + card.height).toBeLessThanOrEqual((await words.boundingBox())!.y);
  await tap(page, 'Fix it');
  await expect(words).toHaveCount(0);
  const below = await fail('Save');
  expect(below).toBeGreaterThanOrEqual(0);
  expect(below).toBeLessThan(12);
  const title = (await page.getByRole('heading', { level: 2 }).boundingBox())!;
  expect((await words.boundingBox())!.y + (await words.boundingBox())!.height).toBeLessThanOrEqual(title.y);
  await tap(page, 'Back');
  await page.unroute('**/names');
  for (let left = 5; left; left--) await tap(page, 'Skip');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('All checked');
  expect(Math.abs(await fail('Undo the last one'))).toBeLessThan(12);
  // Without a server from the start there is no button, only the words
  await page.route('**/names', route => route.abort());
  await page.reload();
  await expect(words).toHaveCount(1);
  await expect(words).toBeInViewport();
});

test('names: "Undo" again after its answer got lost takes back one step', async ({ page, server }) => {
  await server.send('new-names');
  await page.goto(server.page);
  for (let i = 0; i < 2; i++) await tap(page, 'Skip');
  await page.route('**/undo', async route => {
    await route.fetch();
    await route.abort();
  }, { times: 1 });
  await tap(page, 'Undo');
  await expect(page.getByRole('alert')).toHaveCount(1);
  await tap(page, 'Undo');
  await expect(page.locator('#left')).toHaveText('4 to check');
});

test('names: 40 letters fit', async ({ page, server }) => {
  await page.route('**/names', route => route.fulfill({ json: { left: 1, undo: true, name: { shop: 'Prime Supermarket (1996) Pte Ltd', key: 'x', line: 'ABCDEFGHIJ KLMNOPQRST ABCDEFGHIJ KLMNOPQ', guess: 'Kang Kang Premium Thai Jasmine Rice 25kg', price: 12_345, near: ['Supercalifragilisticexpialidocious 1234kg'] } } }));
  await page.goto(server.page);
  const outside = () => page.evaluate(() => [...document.querySelectorAll('main *')].filter(el => {
    const { left, right, bottom, width } = el.getBoundingClientRect();
    return width > 0 && (left < 0 || right > innerWidth || bottom > innerHeight || (!el.children.length && el.scrollWidth > el.clientWidth + 1));
  }).map(el => el.id || el.tagName));
  await expect(page.locator('#guess')).toBeVisible();
  await page.waitForTimeout(400);
  expect(await outside()).toEqual([]);
  expect((await page.locator('#card').boundingBox())!.y + (await page.locator('#card').boundingBox())!.height).toBeLessThan((await button(page, 'Yes').boundingBox())!.y);
  await tap(page, 'Fix it');
  expect(await outside()).toEqual([]);
});

const tab = (page: Page, name: string) => page.getByRole('tab', { name });
const rows = (page: Page) => page.getByRole('tabpanel').getByRole('listitem');

test('names-automatic: "Undo" puts a name under "to check", and no AI approves it again', async ({ page, server }) => {
  await server.send('names-agree');
  await page.waitForTimeout(20);
  await server.send('names-misread');
  await page.goto(server.page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('All checked');
  await tab(page, '6 automatic').tap();
  await expect(tab(page, '6 automatic')).toHaveAttribute('aria-selected', 'true');
  // The newest is the first
  await expect(rows(page)).toHaveCount(6);
  await expect(rows(page).first()).toContainText('Meiji Hello Panda Milk 50gM) MELO P/DA.MLK50GFairPrice, $1.16 each');
  await expect(rows(page).nth(1)).toContainText('Pokka Green Tea 1000ml');

  const undo = button(page, 'Undo Lotte Pepero Almond 32g');
  await page.route('**/automatic/undo', route => route.abort(), { times: 1 });
  const place = await undo.boundingBox();
  await undo.tap();
  await expect(page.getByRole('alert')).toHaveText('That did not work. Try again');
  expect(await undo.boundingBox()).toEqual(place);
  await undo.tap();
  await asks(page, 1, 'L PEPERO-ALMOND 32G', 'Lotte Pepero Almond 32g?');
  await expect(tab(page, '1 to check')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#card')).toBeFocused();
  await expect(button(page, 'Undo')).toHaveCount(0);
  const LEFT = ['SongHe Thai Rice 5kg', 'Meiji Hello Panda Milk 50g', null, 'Gardenia White Bread 400g', 'Koka Chicken Noodles 5s', 'Pokka Green Tea 1000ml'];
  expect(await server.send('names-agree')).toEqual(LEFT);
  await tap(page, 'Yes');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('All checked');
  expect((await server.send('names-agree'))[2]).toBe('Lotte Pepero Almond 32g');
  await tab(page, '5 automatic').tap();
  await expect(rows(page)).toHaveCount(5);
});

test('names-automatic: none yet, no server, and the tabs by keyboard', async ({ page, server }) => {
  await page.goto(server.page);
  const height = async () => (await page.getByRole('heading', { level: 1 }).boundingBox())!.y;
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('All checked');
  const before = await height();
  await tab(page, '0 to check').focus();
  await page.keyboard.press('ArrowRight');
  await expect(tab(page, '0 automatic')).toBeFocused();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nothing yet');
  expect(await height()).toBeCloseTo(before, 0);
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('All checked');
  await page.route('**/automatic', route => route.abort());
  await tab(page, '0 automatic').tap();
  await expect(page.getByRole('alert')).toHaveText('That did not work. Try again');
  await page.unroute('**/automatic');
  await tab(page, '0 automatic').tap();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nothing yet');
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('names-automatic: 500 scroll under the tabs, and long names fit', async ({ page, server }) => {
  const long = { shop: 'Prime Supermarket (1996) Pte Ltd', line: 'ABCDEFGHIJKLMNOPQRSTABCDEFGHIJKLMNOPQRST', product: 'Supercalifragilisticexpialidocious 1234kg', price: null };
  await page.route('**/automatic', route => route.fulfill({ json: Array.from({ length: 500 }, (_, i) => (i % 2 ? { ...long, key: `${i}` } : { shop: 'Giant', key: `${i}`, line: `LINE ${i}`, product: `Tea ${i}g`, price: 100 + i })) }));
  await page.goto(server.page);
  await tab(page, '0 automatic').tap();
  await expect(rows(page)).toHaveCount(500);
  await expect(tab(page, '500 automatic')).toBeVisible();
  const outside = () => page.evaluate(() => [...document.querySelectorAll('main *')].filter(el => {
    const { left, right, width } = el.getBoundingClientRect();
    return width > 0 && (left < 0 || right > innerWidth);
  }).length);
  expect(await outside()).toBe(0);
  await page.mouse.move(100, 300);
  await page.mouse.wheel(0, 3_000);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(2_000);
  await expect(tab(page, '500 automatic')).toBeInViewport();
  await button(page, 'Undo Tea 498g').scrollIntoViewIfNeeded();
  await expect(button(page, 'Undo Tea 498g')).toBeInViewport();
  await tab(page, '0 to check').tap();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('All checked');
  expect(await page.evaluate(() => scrollY)).toBe(0);
});
