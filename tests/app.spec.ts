import { expect, test, type Locator, type Page } from '@playwright/test';
import { HELLO } from './hello';
import { HELLOS } from '../src/hello';
import { swipe } from './swipe';
import { nameOf, RECEIPTS, type GroceryId } from '../src/data';

// One test for each feature in features.json, using the app by touch


const heading = (page: Page, text: string | RegExp) => expect(page.getByRole('heading', { level: 1 })).toHaveText(text);
/** "rice kopi" as the full names in the list. */
const full = (ids: string) => ids.split(' ').map(id => nameOf(id as GroceryId));
const main = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const middle = async (what: Locator) => {
  const b = (await what.boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
const shopButton = (page: Page, name: string) => page.locator('.map').getByRole('button', { name, exact: true });
const savedReceipts = (page: Page) => page.locator('.receipt-days [data-receipt]');
const onMap = (page: Page) => page.locator('.shop:not(.away)');
const today = (page: Page) => page.evaluate(() => `${new Date().getDate()} ${new Date().toLocaleString('en-GB', { month: 'short' }).slice(0, 3)}`);

async function toList(page: Page) {
  await page.waitForTimeout(260); // The app ignores the second half of a double tap
  await main(page, 'Snap my receipt').tap();
  await takePhoto(page);
}
async function takePhoto(page: Page) {
  await page.waitForTimeout(260);
  await page.getByRole('button', { name: 'Take photo' }).tap();
  await page.waitForTimeout(260);
  await page.getByRole('button', { name: 'Skip to the result' }).tap();
  // The coins are added when the list is on the screen, which is a moment after the address changes
  await expect(page.locator('.items, .question')).toBeVisible();
}
/** What "All together" says, such as "−$1.95" and "51.95 50.00". */
const total = (page: Page, saving: string, change = '') => expect(page.locator('.total')).toContainText(`All together−$${saving}${change.replace(' ', '')}`);
const choose = (page: Page, name: string) => page.locator('.test-control').getByRole('button', { name }).tap();
/** Sends a receipt for its coins, and waits until they are there. */
async function send(page: Page, name: string) {
  await choose(page, name);
  await takePhoto(page);
}
async function takeOff(page: Page, ...names: string[]) {
  await page.goto('/?test#/profile');
  await page.waitForTimeout(300);
  await startRemoving(page);
  for (const name of names) {
    await main(page, `Remove ${name}`).tap();
    await expect(shopButton(page, name)).toHaveCount(0);
  }
  await page.goto('/?test#/');
}
async function startRemoving(page: Page) {
  await main(page, 'Options').tap();
  await page.waitForTimeout(300);
  await main(page, 'Remove a shop').tap();
  await page.waitForTimeout(300);
}
async function openMore(page: Page) {
  await page.waitForTimeout(300);
  await main(page, 'Options').tap();
  await page.waitForTimeout(300);
  await main(page, 'More shops').tap();
  await page.waitForTimeout(500);
}
async function putBack(page: Page, name: string) {
  await openMore(page);
  await page.getByRole('button', { name: `${name}. Put it back on the map` }).tap();
  await expect(shopButton(page, name)).toBeVisible();
}

const ROUTES = [
  '', 'camera', 'items', 'profile', 'profile/menu', 'profile/remove', 'profile/likes', 'profile/receipts', 'profile/receipts/sample-2026-12-22', 'profile/me', 'profile/animals', 'profile/sign-out', 'profile/delete',
  'profile/shop/fairprice', 'profile/shop/fairprice/sample-2026-12-22', 'jar', 'jar/reward/catch', 'receipt/sample-2026-12-22', 'sign-in', 'sign-in/terms',
];

let problems: string[] = [];
test.beforeEach(async ({ page }) => {
  problems = [];
  page.on('console', m => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', e => problems.push(e.message));
  await page.goto('/?test');
});
test.afterEach(() => expect(problems).toEqual([]));

test('app-shell: no sideways scroll on any screen', async ({ page }) => {
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  await toList(page);
  for (const route of ROUTES) {
    await page.goto(`/?test#/${route}`);
    expect(await fits(), route).toBe(true);
  }
});

test('tip-now: the greeting and each spoken tip leave space for the basket', async ({ page }) => {
  await heading(page, HELLO);
  await expect(page.locator('.bubble')).toHaveCount(0);
  await expect(page.getByText('Show me your last receipt')).toHaveCount(0);
  await expect(main(page, 'Snap my receipt')).toBeInViewport({ ratio: 1 });
  const message = page.locator('[aria-live="polite"]', { has: page.getByRole('heading', { level: 1 }) });
  await expect(message).toHaveAttribute('aria-atomic', 'true');
  await page.evaluate(() => document.fonts.ready);
  const basket = page.locator('.poke');
  const start = (await basket.boundingBox())!;
  for (const line of ['Seng Choon 30s at Giant', 'SongHe 5kg at Sheng Siong', '25¢ less at Sheng Siong']) {
    await basket.tap();
    const detail = message.getByText(line);
    await expect(detail).toBeVisible();
    const words = (await detail.boundingBox())!;
    expect(words.y + words.height + 14).toBeLessThan(start.y); // clear even at the top of the hop
    expect(await basket.boundingBox()).toEqual(start);
  }
});

test('opening-lines: other words each time, and the first ones on a new start', async ({ page }) => {
  const basket = page.locator('.poke');
  await heading(page, HELLOS[0]);
  await page.evaluate(() => document.fonts.ready);
  const place = await basket.boundingBox();
  for (const line of [...HELLOS.slice(1), HELLOS[0]]) {
    await page.reload();
    await heading(page, line);
    await page.evaluate(() => document.fonts.ready);
    const lines = await page.getByRole('heading', { level: 1 }).evaluate(h => h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight));
    expect(Math.round(lines), line).toBeLessThanOrEqual(2);
    expect(await basket.boundingBox()).toEqual(place);
  }
  await page.waitForTimeout(300);
  await page.locator('.animal-button').tap();
  await heading(page, 'My receipts');
  await page.goBack();
  await heading(page, HELLOS[1]);

  // Another app in front, and back again
  const look = (hidden: boolean) => page.evaluate(hidden => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
  await look(true);
  await heading(page, HELLOS[2]);
  await look(false);
  await heading(page, HELLOS[2]);
  // Closed from there, as phones do: the line that nobody saw yet comes next
  await look(true);
  await heading(page, HELLOS[3]);
  await page.reload();
  await heading(page, HELLOS[3]);
  // A tip stays, and no line is skipped for it
  await basket.tap();
  await look(true);
  await look(false);
  await heading(page, 'Psst! Eggs are $8.50 today');
  await page.reload();
  await heading(page, HELLOS[4]);

  await choose(page, 'Start as a new shopper');
  await heading(page, HELLOS[0]);
});

test('poke: grocery and words always match, however quick', async ({ page }) => {
  const basket = page.getByRole('button', { name: /^The basket/ });
  const pairs = [['eggs', 'Psst! Eggs are $8.50 today'], ['rice', 'Rice is 80¢ off its usual'], ['milk', 'Skip Meiji milk at FairPrice']];
  await expect(page.locator('.jump')).toHaveAttribute('data-grocery', 'receipt');
  for (let i = 0; i < 9; i++) {
    await basket.dispatchEvent('click');
    await expect(page.locator('.jump')).toHaveAttribute('data-grocery', pairs[i % 3]![0]!);
    await heading(page, pairs[i % 3]![1]!);
  }
  await page.waitForTimeout(300);
  await page.locator('.animal-button').tap();
  await heading(page, 'My receipts');
  await page.goBack();
  await heading(page, HELLO);
});

test('opening-corners: the jar and the dog', async ({ page }) => {
  await expect(page.locator('.coin-tag')).toHaveText('120');
  await page.locator('.coin-tag').tap();
  await heading(page, '120 coins');
  await page.getByRole('button', { name: 'Back' }).tap();
  await page.locator('.animal-button').tap();
  await heading(page, 'My receipts');
});

test('camera: a picture of the receipt, and the way out', async ({ page }) => {
  await main(page, 'Snap my receipt').tap();
  await expect(page.locator('.paper-photo g[transform^="translate"]')).toHaveCount(8);
  await expect(page.locator('.paper-photo')).toContainText('Total51.95');
  await page.getByRole('button', { name: 'Close camera' }).tap();
  await heading(page, HELLO);
});

test('test-control-hidden: only with ?test', async ({ page }) => {
  await expect(page.locator('.test-control')).toBeVisible();
  await page.locator('.animal-button').tap();
  await page.reload();
  await expect(page.locator('.test-control')).toBeVisible();
  await page.goto('/');
  await expect(page.locator('.test-control')).toHaveCount(0);
  const line = page.getByText('Every price, coin and date here is made up');
  expect((await line.boundingBox())!.y).toBeGreaterThanOrEqual(page.viewportSize()!.height + 100); // Clear of Safari's own buttons
});

test('loading: passes the compared shops and moves on by itself', async ({ page }) => {
  await takeOff(page, 'Giant');
  await main(page, 'Snap my receipt').tap();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Take photo' }).tap();
  await expect(page).toHaveURL(/loading/);
  const start = Date.now();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('the shops...');
  await expect(page.locator('.street text')).toHaveText(['Sheng Siong', 'Cold Storage']);
  await expect(page).toHaveURL(/items/, { timeout: 6000 });
  expect(Date.now() - start).toBeGreaterThan(1700);
  expect(Date.now() - start).toBeLessThan(2500);
});

test('coins: what the receipt earned stands still, and is added once', async ({ page }) => {
  await toList(page);
  const tag = page.locator('.coin-tag');
  await expect(tag).toHaveText('+23');
  await expect(tag).toHaveAccessibleName('23 coins for this receipt. Open the coin jar');
  const box = (await tag.boundingBox())!;
  expect(box.x).toBeGreaterThan(page.viewportSize()!.width / 2);
  expect(await tag.evaluate(t => t.getAnimations({ subtree: true }).length)).toBe(0);
  await page.waitForTimeout(1800);
  await expect(tag).toHaveText('+23');
  expect(await tag.boundingBox()).toEqual(box);
  await page.reload();
  await expect(tag).toHaveText('+23');
  await page.waitForTimeout(300);
  await tag.tap();
  await heading(page, '143 coins');
  await page.goBack();
  await expect(tag).toHaveText('+23');
  await main(page, 'Done').click();
  await expect(tag).toHaveText('143');
});

test('savings: the list slides out once, straight after loading', async ({ page }) => {
  const slides = () => page.locator('.list').evaluate(l => l.getAnimations().map(a => (a as CSSAnimation).animationName).join());
  await toList(page);
  await expect(page).toHaveURL(/items/);
  expect(await slides()).toBe('print');
  await page.reload();
  await total(page, '1.95');
  expect(await slides()).toBe('');
  for (const old of ['coins', 'savings', 'repeat']) {
    await page.goto(`/?test#/${old}`);
    await expect(page).toHaveURL(/items/);
    await total(page, '1.95');
  }
  await main(page, 'Start over').tap();
  await toList(page);
  await page.goBack();
  await expect(page.getByRole('button', { name: 'Take photo' })).toBeVisible();
  await page.goForward();
  await total(page, '1.95');
  expect(await slides()).toBe('');
  await expect(page.locator('.coin-tag')).toHaveText('+23');
});

test('items: what costs less, and where', async ({ page }) => {
  await toList(page);
  await expect(page.locator('.item')).toHaveText([
    'SongHe Thai Rice 5kg 14.90 −$0.80 at Sheng Siong', 'Seng Choon Eggs 30s 8.90 −$0.40 at Giant', 'Owl Kopi-O 30s 7.80 −$0.30 at Sheng Siong',
    'Meiji Fresh Milk 2L 6.95 −$0.25 at Sheng Siong', 'Scott Kitchen Towel 8s 6.90 −$0.20 at Giant',
  ]);
  await total(page, '1.95', '51.95 50.00');
  await expect(page.locator('.items h1, .items .icon-button')).toHaveCount(0);
});

test('profile-map: the shops visited', async ({ page }) => {
  await page.goto('/?test#/profile');
  await expect(page.getByRole('heading', { level: 1, name: 'Shops I visited' })).toBeVisible();
  await expect(onMap(page)).toHaveText(['FairPrice', 'Sheng Siong', 'Giant', 'Cold Storage']);
  await expect(page.locator('.map .tilt')).toHaveCount(0);
  await clear(page);
  await page.locator('.coin-tag').tap();
  await heading(page, '120 coins');
});

test('profile-map: one row at the top, with no greeting', async ({ page }) => {
  await page.goto('/?test#/profile');
  await page.waitForTimeout(400);
  const boxes = await page.locator('.profile header > *').evaluateAll(all => all.map(e => e.getBoundingClientRect().toJSON()));
  expect(boxes).toHaveLength(3);
  boxes.slice(1).forEach((b, i) => expect(b.left).toBeGreaterThanOrEqual(boxes[i].right));
  const middles = boxes.map(b => (b.top + b.bottom) / 2);
  expect(Math.max(...middles) - Math.min(...middles)).toBeLessThan(1);
  for (const b of [boxes[0], boxes[2]]) expect(b.height).toBeGreaterThanOrEqual(44);
  await expect(page.locator('.phone')).not.toContainText(/Hi|Mei/);
});

test('take-off: into the plus button, and back to the same place', async ({ page }) => {
  await page.goto('/?test#/profile');
  await page.waitForTimeout(1500);
  const giant = shopButton(page, 'Giant');
  const before = (await giant.boundingBox())!;
  const road = () => page.locator('.road').getAttribute('d');
  const path = await road();
  await startRemoving(page);
  await main(page, 'Remove Giant').tap();
  await expect(giant).toHaveCount(0);
  await expect.poll(road).not.toBe(path);
  await main(page, 'Done').tap();
  await page.reload();
  await expect(onMap(page)).toHaveText(['FairPrice', 'Sheng Siong', 'Cold Storage']);
  await putBack(page, 'Giant');
  await page.waitForTimeout(600);
  const after = (await giant.boundingBox())!;
  expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeLessThan(1);
  await takeOff(page, 'Giant');
  await send(page, 'Giant');
  await page.goto('/?test#/profile');
  await page.waitForTimeout(1200);
  await expect(giant).toHaveCount(0);
});

test('plus-menu: opens, closes four ways, and leads on', async ({ page }) => {
  await page.locator('.animal-button').tap();
  await tap(page, 'Shops');
  await page.waitForTimeout(300);
  const plus = page.locator('.plus');
  const menu = page.locator('.menu');
  for (const close of [
    () => plus.tap(),
    () => page.touchscreen.tap(30, 30),
    () => page.keyboard.press('Escape'),
    () => page.goBack(),
  ]) {
    await plus.tap();
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('button')).toHaveText(['Snap a receipt', 'Rename a shop', 'Remove a shop']);
    await page.waitForTimeout(300);
    await close();
    await expect(menu).toHaveCount(0);
    await expect(plus).toBeFocused();
    await heading(page, 'Shops I visited');
    await page.waitForTimeout(300);
  }
  await plus.tap();
  await page.waitForTimeout(300);
  await main(page, 'Snap a receipt').tap();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Close camera' }).tap();
  await heading(page, 'Shops I visited');
  await expect(menu).toHaveCount(0);
});

for (const gap of [60, 130]) test(`plus-menu, take-off: a double tap of ${gap} ms never reaches the shop underneath`, async ({ page }) => {
  test.setTimeout(40_000);
  const four = ['FairPrice', 'Sheng Siong', 'Giant', 'Cold Storage'];
  const twice = async (at: { x: number; y: number }) => {
    await page.touchscreen.tap(at.x, at.y);
    await page.waitForTimeout(gap);
    await page.touchscreen.tap(at.x, at.y);
    await page.waitForTimeout(600);
  };
  await page.goto('/?test#/profile');
  const fairprice = await middle(shopButton(page, 'FairPrice'));
  await page.waitForTimeout(300);
  await main(page, 'Options').tap();
  await page.waitForTimeout(300);
  await twice(fairprice);
  await expect(page.locator('.menu')).toHaveCount(0);
  await expect(onMap(page)).toHaveText(four);
  // The same with a mouse
  await main(page, 'Options').tap();
  await page.waitForTimeout(600);
  await page.mouse.dblclick(fairprice.x, fairprice.y, { delay: 20 });
  await page.waitForTimeout(600);
  await expect(onMap(page)).toHaveText(four);
  // Every way out of the sheet, over whatever shop is under it
  for (const [off, stays] of [['Giant', 'Cold Storage'], ['FairPrice', 'Cold Storage']] as const) {
    await main(page, 'Start over').tap();
    await takeOff(page, off, stays);
    await page.goto('/?test#/profile');
    await openMore(page);
    await twice(await middle(page.locator('.close')));
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(onMap(page)).toHaveText(four.filter(name => name !== off && name !== stays));
    await openMore(page);
    await twice(await middle(page.getByRole('button', { name: `${off}. Put it back on the map` })));
    await expect(onMap(page)).toHaveText(four.filter(name => name !== stays));
  }
});

for (const start of ['Start as a new shopper', 'Start over']) {
  test(`new-start: "${start}" leads to the opening screen from everywhere`, async ({ page }) => {
    test.setTimeout(40_000);
    for (const from of ['receipt', 'shops', 'items']) {
      await main(page, 'Start over').tap();
      await takeOff(page, 'Cold Storage');
      await toList(page);
      if (from === 'receipt') {
        await page.goto('/?test#/profile/receipts');
        await page.waitForTimeout(300);
        await savedReceipts(page).first().tap();
        await expect(page.locator('.opened')).toBeVisible();
      } else await page.goto(`/?test#/${from === 'shops' ? 'profile/shops' : from}`);
      await page.waitForTimeout(300);
      await main(page, start).tap();
      await page.waitForTimeout(400);
      await expect(page, from).toHaveURL(/#\/$/);
      await heading(page, HELLO);
      await expect(page.locator('.coin-tag')).toHaveText(start === 'Start over' ? '120' : '0');
    }
  });
}

test('plus-menu: the sheet by keyboard, and a long list scrolls', async ({ page }) => {
  await takeOff(page, 'Giant', 'Cold Storage');
  await page.goto('/?test#/profile');
  await main(page, 'Options').focus();
  for (const key of ['Enter', 'Tab', 'Tab', 'Enter']) await page.keyboard.press(key);
  const sheet = page.getByRole('dialog', { name: 'More shops' });
  await expect(sheet).toBeFocused();
  for (const key of ['Tab', 'Tab', 'Tab', 'Enter']) await page.keyboard.press(key);
  await expect(shopButton(page, 'Cold Storage')).toBeVisible();
  await expect(sheet).toHaveCount(0);
  await expect(main(page, 'Options')).toBeFocused();
  await openMore(page);
  // The app has too few shops for a long list, so make one
  await sheet.locator('.grid').evaluate(grid => {
    for (let i = 0; i < 14; i++) grid.append(grid.firstElementChild!.cloneNode(true));
  });
  const box = (await sheet.boundingBox())!;
  for (let i = 0; i < 4; i++) {
    await swipe(page, { x: 150, y: box.y + box.height - 20 }, { x: 150, y: box.y + 90 });
    await page.waitForTimeout(150);
  }
  await expect(sheet.locator('.grid button').last()).toBeInViewport({ ratio: 1 });
});

test('new-shop: pops up, and the sixth takes the place of the least visited', async ({ page }) => {
  await main(page, 'Snap my receipt').tap();
  await choose(page, 'Don Don Donki');
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Take photo' }).tap();
  await expect(page).toHaveURL(/loading/);
  await page.goto('/?test#/profile'); // Dropped before its coins
  await page.waitForTimeout(1200);
  await expect(onMap(page)).toHaveCount(4);
  await send(page, 'Don Don Donki');
  await page.waitForTimeout(300);
  await main(page, 'No').tap();
  await total(page, '1.30');
  await page.goto('/?test#/profile');
  await expect(onMap(page)).toHaveCount(4);
  await expect(shopButton(page, 'Don Don Donki')).toBeVisible();
  await page.waitForTimeout(600);
  await clear(page);
  await send(page, 'U Stars');
  await page.goto('/?test#/profile');
  await expect(onMap(page)).toHaveText(['FairPrice', 'Sheng Siong', 'Giant', 'Don Don Donki', 'U Stars']);
  await putBack(page, 'Cold Storage');
  await expect(onMap(page)).toHaveText(['FairPrice', 'Sheng Siong', 'Giant', 'Cold Storage', 'U Stars']);
  await page.waitForTimeout(600);
  await clear(page);
});

/** No shop covers another, the words or the plus button. */
async function clear(page: Page) {
  const boxes = await page.locator('.shop:not(.away), .map h1, .plus').evaluateAll(all => all.map(s => s.getBoundingClientRect().toJSON()));
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach(b => expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true)));
}

test('move-shops: follow the finger, never cover, stay inside', async ({ page }) => {
  await page.goto('/?test#/profile');
  await page.waitForTimeout(1500);
  const giant = shopButton(page, 'Giant');
  const road = () => page.locator('.road').getAttribute('d');
  const before = await road();
  const from = await middle(giant);
  const sheng = await middle(shopButton(page, 'Sheng Siong'));
  await swipe(page, from, sheng, async () => {
    const off = async () => {
      const held = await middle(giant);
      return Math.hypot(held.x - sheng.x, held.y - sheng.y);
    };
    await expect.poll(off).toBeLessThan(3);
    expect(await road()).not.toBe(before);
  });
  await page.waitForTimeout(500);
  await clear(page);
  await swipe(page, await middle(giant), { x: 2, y: page.viewportSize()!.height - 2 });
  await page.waitForTimeout(500);
  const [box, map] = [(await giant.boundingBox())!, (await page.locator('.map').boundingBox())!];
  expect(box.x).toBeGreaterThanOrEqual(map.x);
  expect(box.y + box.height).toBeLessThanOrEqual(map.y + map.height);
  await expect(onMap(page)).toHaveCount(4);
  await giant.focus();
  await page.keyboard.press('ArrowUp');
  await expect.poll(async () => (await giant.boundingBox())!.y).toBeLessThan(box.y - 5);
});

test('move-shops: every arrow key moves every shop from the first map', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?test#/profile');
  for (const name of ['FairPrice', 'Sheng Siong', 'Giant', 'Cold Storage']) {
    for (const [key, axis, way] of [['ArrowUp', 'y', -1], ['ArrowDown', 'y', 1], ['ArrowLeft', 'x', -1], ['ArrowRight', 'x', 1]] as const) {
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      const button = shopButton(page, name);
      const before = (await button.boundingBox())![axis];
      await button.focus();
      await page.keyboard.press(key);
      expect(((await button.boundingBox())![axis] - before) * way, `${name} ${key}`).toBeGreaterThan(0.5);
    }
  }
});

for (const [off, saving, change, items] of [
  ['Giant', '1.35', '51.95 50.60', 3],
  ['Sheng Siong', '0.60', '51.95 51.35', 2],
] as const) {
  test(`awake-compared: ${off} taken off`, async ({ page }) => {
    await takeOff(page, off);
    await toList(page);
    await total(page, saving, change);
    await expect(page.locator('.item')).toHaveCount(items);
    await page.goto('/?test#/profile');
    await putBack(page, off);
    await page.goto('/?test#/items');
    await total(page, '1.95');
  });
}

test('awake-compared: tips skip a shop that was taken off', async ({ page }) => {
  const basket = page.getByRole('button', { name: /^The basket/ });
  await takeOff(page, 'Giant');
  for (const say of ['Rice is 80¢ off its usual', 'Skip Meiji milk at FairPrice', 'Rice is 80¢ off its usual']) {
    await basket.dispatchEvent('click');
    await heading(page, say);
  }
  await takeOff(page, 'Sheng Siong');
  await heading(page, HELLO);
  await basket.dispatchEvent('click');
  await heading(page, 'Apples are $3.95 today');
  await expect(page.locator('.jump')).toHaveAttribute('data-grocery', 'apples');
  await takeOff(page, 'FairPrice');
  await basket.dispatchEvent('click');
  await heading(page, HELLO);
  await expect(page.locator('.jump')).toHaveAttribute('data-grocery', 'receipt');
});

async function expectBestPriceReceipt(page: Page) {
  const list = page.getByRole('list', { name: 'What you bought' });
  await expect(list).toHaveCSS('background-color', 'rgb(255, 211, 78)');
  await expect(page.locator('.fold svg, button.total')).toHaveCount(0);
  await expect(list.locator('.what')).toHaveText(full('rice eggs kopi milk towel bread bananas tofu'));
  await expect(list.locator('.paid')).toHaveText(['14.90', '8.90', '7.80', '6.95', '6.90', '2.95', '2.30', '1.25']);
  await expect(list.locator('li:has(.pic > svg:visible)')).toHaveCount(8);
  await expect(page.locator('.total')).toContainText('You paid$51.95You got the best price');
  const gap = await page.locator('.total').evaluate(total =>
    total.querySelector('.adds')!.getBoundingClientRect().top - total.querySelector('b')!.getBoundingClientRect().bottom);
  expect(gap).toBeGreaterThanOrEqual(0);
}

test('nothing-cheaper: the whole FairPrice receipt earns coins only once', async ({ page }) => {
  await takeOff(page, 'Sheng Siong', 'Giant');
  for (const repeat of [false, true]) {
    await toList(page);
    await expectBestPriceReceipt(page);
    const retired = /best pick|receipt added|nearby/i;
    await expect(page.locator('body')).not.toContainText(retired);
    expect(await page.locator('body').ariaSnapshot()).not.toMatch(retired);
    if (repeat) await expect(page.locator('.coin-tag')).toHaveCount(0);
    else await expect(page.locator('.coin-tag')).toHaveText('+23');
    await page.waitForTimeout(260);
    await main(page, 'Done').tap();
    await heading(page, HELLO);
    await expect(page.locator('.coin-tag')).toHaveText('143');
  }
});

test('opened-nothing-cheaper: receipt history shows every purchase and the best price', async ({ page }) => {
  await takeOff(page, 'Sheng Siong', 'Giant');
  await toList(page);
  await expect(page.locator('.adds')).toHaveText('You got the best price');
  await expect(page.locator('.coin-tag')).toHaveText('+23');
  await page.waitForTimeout(260);
  await main(page, 'Done').tap();
  await expect(page.locator('.coin-tag')).toHaveText('143');
  await page.waitForTimeout(260);
  await page.locator('.coin-tag').tap();
  await heading(page, '143 coins');
  await page.waitForTimeout(300);
  await page.goto('/?test#/profile/receipts');
  await page.waitForTimeout(300);
  await savedReceipts(page).first().tap();
  await heading(page, `FairPrice, ${await today(page)}`);
  await expectBestPriceReceipt(page);
  await expect(page.locator('.opened .main-button, .opened .coin-tag')).toHaveCount(0);
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Back' }).tap();
  await heading(page, 'My receipts');
});

test('washing-line: the words clear the arrow and the receipts', async ({ page }) => {
  await page.goto('/?test#/jar');
  await page.waitForTimeout(400);
  const { arrow, pegs, level } = await page.locator('.count').evaluate(title => {
    const range = document.createRange();
    range.selectNodeContents(title);
    const text = range.getBoundingClientRect();
    const [arrow, ...pegs] = [document.querySelector('.jar .icon-button')!, ...document.querySelectorAll('.slip')].map(e => e.getBoundingClientRect());
    return { arrow: text.left - arrow!.right, pegs: Math.min(...pegs.map(p => p.top)) - text.bottom, level: Math.abs(text.top + text.height / 2 - arrow!.top - arrow!.height / 2) };
  });
  for (const gap of [arrow, pegs]) expect(gap).toBeGreaterThan(0);
  expect(level).toBeLessThan(1);
});

test('washing-line: swipes to the last animal', async ({ page }) => {
  await page.goto('/?test#/jar');
  const slips = page.locator('.slip');
  await expect(slips).toHaveCount(10);
  expect(await slips.evaluateAll(all => all.map(s => (s as HTMLElement).dataset.reward))).toEqual(['dog', 'catch', 'cat', 'tower', 'rabbit', 'chop', 'otter', 'durians', 'panda', 'penguin']);
  await expect(slips.first()).toHaveAccessibleName('Dog, In use');
  const width = page.viewportSize()!.width;
  const boxes = await slips.evaluateAll(all => all.map(s => s.getBoundingClientRect().toJSON()));
  expect(boxes.some(b => b.left < width - 8 && b.right > width + 8)).toBe(true);
  const y = (await middle(slips.nth(1))).y;
  for (let i = 0; i < 8; i++) {
    await swipe(page, { x: width - 20, y }, { x: 20, y });
    await page.waitForTimeout(150);
  }
  await expect(slips.last()).toBeInViewport({ ratio: 1 });
  await heading(page, '120 coins');
});

test('washing-line: a mouse can drag it, and click an animal', async ({ page }) => {
  await page.goto('/?test#/jar');
  const slip = page.locator('.slip').nth(2);
  await expect(slip).toBeVisible();
  await page.waitForTimeout(300); // The fade between screens
  const from = await middle(slip);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x - 120, from.y, { steps: 6 });
  await page.mouse.up();
  expect(await page.locator('.line').evaluate(l => l.scrollLeft)).toBeGreaterThanOrEqual(100);
  await heading(page, '120 coins');
  await page.waitForTimeout(700);
  await page.locator('.slip').nth(4).click();
  await expect(page.getByRole('dialog', { name: 'Rabbit' })).toHaveText(/Unlock for 90 coins/);
});

test('open-receipt: at once, and back to receipt history', async ({ page }) => {
  await page.goto('/?test#/profile/receipts');
  await page.waitForTimeout(300);
  const slips = savedReceipts(page);
  // What the shopper gets to see, picture by picture, from the moment the finger leaves
  await page.evaluate(() => {
    const seen: { at: number; there: boolean; moves: number[]; top: string }[] = ((window as any).seen = []);
    window.addEventListener('pointerup', () => {
      const start = performance.now();
      const look = () => {
        const list = document.querySelector('.opened .list');
        seen.push({ at: performance.now() - start, there: !!list, moves: list?.getAnimations().map(a => Number(a.effect!.getComputedTiming().endTime)) ?? [], top: document.querySelector('.receipt-days')!.textContent! });
        if (performance.now() - start < 700) requestAnimationFrame(look);
      };
      look();
    }, { once: true, capture: true });
  });
  await slips.nth(1).tap();
  await page.waitForTimeout(800);
  const seen: { at: number; there: boolean; moves: number[]; top: string }[] = await page.evaluate(() => (window as any).seen);
  expect(seen.find(s => s.there)!.at).toBeLessThan(100);
  const moves = seen.flatMap(s => s.moves);
  expect(moves.length).toBeGreaterThan(0);
  expect(Math.max(...moves)).toBeLessThan(333);
  expect(new Set(seen.map(s => s.top)).size).toBe(1);

  await heading(page, 'Giant, 17 Dec');
  await expect(page.getByRole('listitem')).toHaveText([
    'SongHe Thai Rice 5kg 15.00 −$0.90 at Sheng Siong', 'Meiji Fresh Milk 2L 7.05 −$0.35 at Sheng Siong', 'Owl Kopi-O 30s 7.80 −$0.30 at Sheng Siong',
    'Seng Choon Eggs 30s 8.50', 'Scott Kitchen Towel 8s 6.70', 'Top Detergent 3L 9.90', 'Dole Bananas 2.30',
  ]);
  await expect(page.locator('.total')).toContainText('All together−$1.5557.2555.70');
  await expect(page.locator('.phone').getByRole('button')).toHaveCount(9); // Back, the bin, and seven items to like
  await page.goBack();
  await heading(page, 'My receipts');
  await expect(slips.nth(1)).toBeFocused();
});

test('open-receipt: the outline after the phone\'s own back is only for the keyboard', async ({ page }) => {
  await page.goto('/?test#/profile/receipts');
  await page.waitForTimeout(300);
  const slip = savedReceipts(page).nth(1);
  await slip.tap();
  await expect(page.locator('.opened')).toBeVisible();
  await page.waitForTimeout(500); // A click right after a tap counts as its echo
  await page.goBack();
  await expect(slip).toBeFocused();
  await expect(slip).toHaveCSS('outline-style', 'none');
  // The first key brings it
  await page.keyboard.press('Enter');
  await expect(page.locator('.opened')).toBeVisible();
  await page.waitForTimeout(300);
  await page.goBack();
  await expect(slip).toBeFocused();
  await expect(slip).toHaveCSS('outline-style', 'solid');
});

test('tap-receipt: quick taps open one saved receipt', async ({ page }) => {
  await page.goto('/?test#/profile/receipts');
  await page.waitForTimeout(300);
  const receipts = savedReceipts(page);
  const [one, two] = [await middle(receipts.nth(1)), await middle(receipts.nth(2))];
  await page.touchscreen.tap(one.x, one.y);
  await page.touchscreen.tap(two.x, two.y);
  await heading(page, 'Giant, 17 Dec');
  await page.goBack();
  await heading(page, 'My receipts');
  await expect(receipts.nth(1)).toBeFocused();
});

test('every-receipt: all eight at the start', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?test#/profile/receipts');
  // As in docs/open-a-receipt.md
  for (const [i, title, items, total, rest] of [
    [0, 'FairPrice, 22 Dec', 'rice eggs kopi milk', '−$1.9060.7558.85', 'bread bananas tofu apples rolls yogurt'],
    [1, 'Giant, 17 Dec', 'rice milk kopi', '−$1.5557.2555.70', 'eggs towel detergent bananas'],
    [2, 'Sheng Siong, 12 Dec', 'eggs towel', '−$0.6056.8056.20', 'rice milk oil chicken noodles carrots'],
    [3, 'FairPrice, 6 Dec', 'eggs milk', '−$0.6527.5526.90', 'bread apples yogurt'],
    [4, 'Cold Storage, 29 Nov', 'rice eggs milk', '−$2.4036.5034.10', 'bread tofu'],
    [5, 'Sheng Siong, 22 Nov', 'eggs', '−$0.4031.6531.25', 'kopi milk cheese bread'],
    [6, 'Giant, 15 Nov', 'milk', '−$0.3516.0515.70', 'towel bananas'],
    [7, 'FairPrice, 8 Nov', 'kopi towel', '−$0.5025.2024.70', 'bananas tofu rolls'],
  ] as const) {
    await savedReceipts(page).nth(i).focus();
    await page.keyboard.press('Enter');
    await heading(page, title); // At once, with reduced motion
    await expect(page.locator('.what')).toHaveText(full(`${items} ${rest}`));
    await expect(page.locator('.item .what')).toHaveText(full(items));
    await expect(page.locator('.total')).toContainText(`All together${total}`);
    // Every price paid is there, and they add up to the bill
    const paid = await page.locator('.was, .paid').allTextContents();
    expect(paid.reduce((sum, p) => sum + Number(p), 0)).toBeCloseTo(Number(/−\$\d+\.\d\d(\d+\.\d\d)/.exec(total)![1]), 2);
    const list = page.locator('.list ul');
    if (await list.evaluate(ul => ul.scrollHeight > ul.clientHeight + 1)) await list.press('End');
    await expect(page.locator('.list li').last()).toBeInViewport({ ratio: 0.99 });
    await page.goBack();
    await heading(page, 'My receipts');
  }
});

test('result-kept: whatever happens to the map later', async ({ page }) => {
  const openFirst = async () => {
    await page.goto('/?test#/profile/receipts');
    await page.waitForTimeout(300);
    await savedReceipts(page).first().tap();
    await heading(page, `FairPrice, ${await today(page)}`);
    await expect(page.getByRole('listitem')).toHaveCount(8);
    await expect(page.locator('.total')).toContainText('−$1.95');
  };
  await toList(page);
  await openFirst();
  await takeOff(page, 'Giant');
  await openFirst();
  await sendAgain(page, 'FairPrice');
  await total(page, '1.35');
  await openFirst();
  await page.reload();
  await expect(page.locator('.total')).toContainText('−$1.95');
  await expect(savedReceipts(page)).toHaveCount(9);
});

test('done and kept: the app is up to date, and remembers', async ({ page }) => {
  await toList(page);
  await page.waitForTimeout(260);
  await main(page, 'Done').tap();
  await expect(page.locator('.coin-tag')).toHaveText('143');
  await takeOff(page, 'Cold Storage');
  await page.goto('/?test#/profile');
  const giant = shopButton(page, 'Giant');
  await giant.focus();
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(500);
  const moved = (await giant.boundingBox())!;
  await page.reload();
  await expect(onMap(page)).toHaveText(['FairPrice', 'Sheng Siong', 'Giant']);
  expect((await giant.boundingBox())!.x).toBeCloseTo(moved.x, 0);
  await page.goto('/?test#/profile/receipts');
  await expect(savedReceipts(page).first()).toHaveAccessibleName(/^FairPrice, 8 items,/ );
  await main(page, 'Start over').tap();
  await expect(page.locator('.coin-tag')).toHaveText('120');
  await page.goto('/?test#/profile');
  await expect(onMap(page)).toHaveCount(4);
});

test('kept: an older tab saves a shop without rolling back a newer receipt or cat', async ({ page, context }) => {
  const older = await context.newPage();
  // A tab can resume and save before a queued storage event reaches the app.
  await older.addInitScript(() => {
    window.addEventListener('storage', event => event.stopImmediatePropagation(), true);
  });
  await older.goto('/?test#/profile');
  await startRemoving(older);

  await toList(page);
  await page.goto('/?test#/jar');
  const cat = (tab: Page) => tab.locator('[data-reward=cat]');
  await cat(page).press('Enter');
  await page.getByRole('button', { name: 'Unlock for 60 coins' }).press('Enter');
  await heading(page, '83 coins');
  await expect(cat(page)).toHaveAccessibleName('Cat, In use');

  await expect(older.locator('.coin-tag')).toHaveText('120');
  await main(older, 'Remove Cold Storage').tap();
  await expect(shopButton(older, 'Cold Storage')).toHaveCount(0);

  for (const tab of [page, older]) {
    await tab.goto('/?test#/jar');
    await tab.reload();
    await heading(tab, '83 coins');
    await expect(cat(tab)).toHaveAccessibleName('Cat, In use');
    await tab.goto('/?test#/profile/receipts');
    await expect(savedReceipts(tab)).toHaveCount(9);
    await tab.goto('/?test#/profile');
    await expect(shopButton(tab, 'Cold Storage')).toHaveCount(0);
  }
});

test('kept: tabs share saved receipts and coins while their open receipts stay separate', async ({ page, context }) => {
  const other = await context.newPage();
  await other.goto('/?test#/jar');
  await heading(other, '120 coins');

  await toList(page);
  await total(page, '1.95');
  await heading(other, '143 coins');

  await send(other, 'Giant, 17 items');
  await total(other, '4.70');
  await total(page, '1.95');
  await page.reload();
  await total(page, '1.95');
  await other.reload();
  await total(other, '4.70');

  await page.goto('/?test#/jar');
  await heading(page, '190 coins');
  await main(page, 'Start over').tap();
  await expect(other.locator('.opening .coin-tag')).toHaveText('120');
});

test('choose-receipt: only the next photo changes', async ({ page }) => {
  const receipts = page.getByRole('group', { name: 'Receipt to snap' });
  const chosen = receipts.locator('[aria-pressed=true]');
  await expect(receipts.getByRole('button')).toHaveText(['FairPrice, 8 items', 'Sheng Siong, 3 items', 'Giant, 17 items', 'Cold Storage, 6 items', 'U Stars, 4 items', 'Don Don Donki, 6 items']);
  await expect(chosen).toHaveText('FairPrice, 8 items');
  await toList(page);
  await total(page, '1.95');
  await choose(page, 'Giant');
  await expect(page.locator('.paper-photo')).toContainText('Giant');
  await page.goBack();
  await total(page, '1.95');
  await page.reload();
  await total(page, '1.95');
  await expect(chosen).toHaveText('Giant, 17 items');
  await main(page, 'Start over').tap();
  await expect(chosen).toHaveText('FairPrice, 8 items');
});

// As in docs/more-receipts.md
for (const r of [
  { name: 'Sheng Siong', count: 3, coins: 6, paid: '14.65', could: '14.40', saving: '0.25', items: 'apples' },
  {
    name: 'Giant', count: 17, coins: 47, paid: '107.95', could: '103.25', saving: '4.70',
    items: 'rice rolls chicken oil apples milk soy yogurt kopi noodles cheese carrots bread',
  },
  { name: 'Cold Storage', count: 6, coins: 12, paid: '40.35', could: '36.40', saving: '3.95', items: 'chicken detergent oil cheese apples tofu' },
  { name: 'U Stars', count: 4, coins: 10, paid: '17.55', could: '16.40', saving: '1.15', items: 'kopi noodles bread' },
]) {
  test(`any-length, own-coins, any-saving, any-items: ${r.name}`, async ({ page }) => {
    await choose(page, r.name);
    await expect(page.locator('.paper-photo g[transform^="translate"]')).toHaveCount(r.count);
    await expect(page.locator('.paper-photo')).toContainText(`Total${r.paid}`);
    const inside = await page.locator('.view').evaluate(view => {
      const corners = view.querySelector('path')!.getBoundingClientRect();
      const paper = view.querySelector('.paper-photo rect')!.getBoundingClientRect();
      return paper.top > corners.top && paper.bottom < corners.bottom && paper.left > corners.left && paper.right < corners.right;
    });
    expect(inside).toBe(true);
    const apart = await page.locator('.paper-photo g[transform^="translate"]').evaluateAll(all => all.map(g => {
      const [name, price] = [...g.children].map(t => (t as SVGGraphicsElement).getBBox());
      return price!.x - name!.x - name!.width;
    }));
    expect(Math.min(...apart)).toBeGreaterThan(8);

    await takePhoto(page);
    await total(page, r.saving);
    await expect(page.locator('.item .what')).toHaveText(full(r.items));
    // Two lines at most, and never cut off or into the price
    const names = await page.locator('.list li:has(.item)').evaluateAll(all => all.map(li => {
      const [name, money] = [li.querySelector('.what')!, li.querySelector('.money')!];
      const words = (el: Element) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return range.getBoundingClientRect();
      };
      const [left, right] = [[...name.children, li.querySelector('.was')!].map(words), [...money.children].map(words)];
      const apart = left.flatMap(l => right.filter(r => l.top < r.bottom - 5 && r.top < l.bottom - 5).map(r => r.left - l.right));
      return { lines: name.getBoundingClientRect().height / parseFloat(getComputedStyle(name).lineHeight), gap: Math.min(...apart) };
    }));
    for (const { lines, gap } of names) {
      expect(lines).toBeLessThan(2.1);
      expect(gap).toBeGreaterThan(4);
    }
    await expect(page.locator('.total')).toContainText(`All together−$${r.saving}${r.paid}${r.could}`);
    await expect(page.locator('.total')).toBeInViewport({ ratio: 1 });
    await expect(main(page, 'Done')).toBeInViewport({ ratio: 1 });
    // The whole receipt: everything on it once
    await expect(page.locator('.between')).toHaveCount(r.count === r.items.split(' ').length ? 0 : 1);
    await expect(page.getByRole('listitem')).toHaveCount(r.count);
    expect(new Set(await page.locator('.what').allTextContents()).size).toBe(r.count);
    await page.goto('/?test#/profile/receipts');
    await expect(savedReceipts(page).first()).toHaveAccessibleName(new RegExp(`^${r.name}, ${r.count} items,`));
  });
}

/** One item crosses the bottom edge of the list, so it is clear there is more. */
const cutOff = (page: Page) => page.locator('.list ul').evaluate(ul => {
  const edge = ul.getBoundingClientRect().bottom;
  return [...ul.children].some(li => li.getBoundingClientRect().top < edge - 15 && li.getBoundingClientRect().bottom > edge + 15);
});

test('any-items: a long list scrolls by finger and by keyboard', async ({ page }) => {
  await choose(page, 'Giant');
  await takePhoto(page);
  await page.waitForTimeout(700);
  const list = page.getByRole('list');
  const rows = page.getByRole('listitem');
  const box = (await list.boundingBox())!;
  expect(await cutOff(page)).toBe(true);
  const x = box.x + box.width / 2;
  for (let i = 0; i < 6; i++) {
    await swipe(page, { x, y: box.y + box.height - 20 }, { x, y: box.y + 20 });
    await page.waitForTimeout(150);
  }
  await expect(rows.last()).toBeInViewport({ ratio: 0.99 });
  await expect(main(page, 'Done')).toBeInViewport({ ratio: 1 });
  await page.waitForTimeout(800); // Let the last swipe finish coasting before switching to the keyboard
  await list.focus();
  await page.keyboard.press('Home');
  await expect(rows.first()).toBeInViewport({ ratio: 0.99 });
  await page.keyboard.press('End');
  await expect(rows.last()).toBeInViewport({ ratio: 0.99 });
});

test('whole-receipt: one list that scrolls, without an arrow', async ({ page }) => {
  await toList(page);
  await page.waitForTimeout(900);
  const rows = page.getByRole('listitem');
  const list = page.getByRole('list', { name: 'The whole receipt, what costs less elsewhere first' });
  await expect(page.locator('.fold svg, button.total')).toHaveCount(0);
  await expect(rows).toHaveText([
    'SongHe Thai Rice 5kg 14.90 −$0.80 at Sheng Siong', 'Seng Choon Eggs 30s 8.90 −$0.40 at Giant', 'Owl Kopi-O 30s 7.80 −$0.30 at Sheng Siong',
    'Meiji Fresh Milk 2L 6.95 −$0.25 at Sheng Siong', 'Scott Kitchen Towel 8s 6.90 −$0.20 at Giant',
    'Gardenia White Bread 400g 2.95', 'Dole Bananas 2.30', 'Unicurd Silken Tofu 300g 1.25',
  ]);
  expect(await cutOff(page)).toBe(true);
  await expect(rows.first()).toBeInViewport({ ratio: 0.98 });
  // One dotted line, between the last saving and the first of the rest
  expect(await page.locator('.between').evaluate(line => [line.previousElementSibling!.querySelector('.what')!.textContent, line.nextElementSibling!.firstElementChild!.className])).toEqual(['Scott Kitchen Towel 8s', 'other']);
  const fixed = () => page.locator('.total, .main-button').evaluateAll(all => all.map(el => el.getBoundingClientRect().top));
  const before = await fixed();
  await page.locator('.total').tap(); // Does nothing
  const box = (await list.boundingBox())!;
  for (let i = 0; i < 3; i++) await swipe(page, { x: 150, y: box.y + box.height - 20 }, { x: 150, y: box.y + 30 });
  await expect(rows.last()).toBeInViewport({ ratio: 0.98 });
  expect(await fixed()).toEqual(before);
  for (const what of [page.locator('.total'), main(page, 'Done')]) await expect(what).toBeInViewport({ ratio: 1 });
  // Nothing of the background shows between the items and the total, and the receipt stays clear of the button
  const [items, total, teeth, done] = await page.locator('.list ul, .total, .teeth, .main-button').evaluateAll(all => all.map(e => e.getBoundingClientRect().toJSON()));
  expect(total.top).toBeLessThan(items.bottom);
  expect(teeth.top).toBeLessThan(total.bottom);
  expect(teeth.bottom).toBeLessThan(done.top);
  await expect(page.locator('.item[aria-pressed=true]')).toHaveCount(0);
});

test('whole-receipt: half a row is at the edge on every phone, and the rest has smaller drawings', async ({ page }, { project }) => {
  test.skip(project.name === 'small phone', 'It tries all sizes itself');
  await toList(page);
  for (const route of ['items', 'receipt/sample-2026-12-22']) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/?test#/${route}`);
    await expect(page.locator('.other').first()).toBeAttached();
    for (const [width, height] of [[320, 568], [360, 640], [375, 667], [360, 740], [390, 780], [412, 732], [412, 823], [390, 844], [430, 932]] as const) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(350);
      // On a busy computer the receipt is still unrolling after that, so look again until it is still
      await expect.poll(() => page.locator('.list ul').evaluate(ul => {
        const edge = ul.getBoundingClientRect().top + ul.clientTop + ul.clientHeight;
        const row = [...ul.children].map(li => li.getBoundingClientRect()).find(r => r.top < edge && r.bottom > edge);
        return row ? Math.abs((edge - row.top) / row.height - 0.5) : 1;
      }), { message: `${route} ${width}x${height}` }).toBeLessThan(0.04);
      // 47 design pixels, and 63 for what costs less
      const [item, other] = await page.locator('li:first-child .pic > svg:first-child, .other .pic > svg:first-child').evaluateAll(all => all.slice(0, 2).map(s => s.getBoundingClientRect().height));
      expect(other! / item!).toBeCloseTo(47 / 63, 1);
    }
  }
});

test('whole-receipt: the longest one, also hanging from its peg', async ({ page }) => {
  await send(page, 'Giant');
  await page.goto('/?test#/profile/receipts');
  await page.waitForTimeout(300);
  await savedReceipts(page).first().tap();
  await expect(page.locator('.pegged')).toBeVisible();
  await page.waitForTimeout(600);
  expect(await cutOff(page)).toBe(true);
  const [peg, top] = await page.locator('.list').evaluate(l => [l.querySelector('.peg')!.getBoundingClientRect().bottom, l.querySelector('ul')!.getBoundingClientRect().top + l.querySelector('ul')!.clientTop]);
  expect(peg).toBeLessThan(top!);
  await expect(page.getByRole('listitem')).toHaveCount(17);
  await page.getByRole('list').press('End');
  await expect(page.getByRole('listitem').last()).toBeInViewport({ ratio: 0.98 });
  await expect(page.locator('.teeth')).toBeInViewport({ ratio: 1 });
});

test('whole-receipt: one that was kept in the order of the shops opens with the biggest saving first', async ({ page }) => {
  await toList(page);
  const kept = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('basket-buddy/v1')!);
    const { result } = state.receipts[0];
    result.items.sort((a: { shop: string }, b: { shop: string }) => b.shop.localeCompare(a.shop));
    localStorage.setItem('basket-buddy/v1', JSON.stringify(state));
    return result.items.map((i: { id: string }) => i.id).join(' ');
  });
  expect(kept).toBe('rice kopi milk eggs towel');
  await page.goto('/?test#/profile/receipts');
  await page.reload();
  await page.waitForTimeout(300);
  await savedReceipts(page).first().tap();
  await expect(page.locator('.item .what')).toHaveText(full('rice eggs kopi milk towel'));
  await total(page, '1.95', '51.95 50.00');
});

// As in docs/when-unsure.md
async function toQuestion(page: Page) {
  await choose(page, 'Don Don Donki');
  await takePhoto(page);
}

test('unclear-item, old-price, no-other-price: yes, back, then no', async ({ page }) => {
  await toQuestion(page);
  await heading(page, 'Is this the 2 litre milk?');
  await expect(page.locator('.bubble p')).toHaveText('Meiji Milk 7.20');
  await page.reload();
  await heading(page, 'Is this the 2 litre milk?');
  await page.goto('/?test#/items');
  await heading(page, 'Is this the 2 litre milk?');
  await expect(page).toHaveURL(/question/);
  await main(page, 'Yes').tap();
  await total(page, '1.80');
  const [tea, mochi] = ['Lipton Green Tea 20s 5.60 at Giant on 3 Nov 5.90', 'Royal Family Mochi 6s 4.80'];
  const [rolls, milk, noodles, towel] = [
    'Kleenex Toilet Rolls 10s 7.35 −$0.40 at FairPrice', 'Meiji Fresh Milk 2L 7.20 −$0.50 at Sheng Siong', 'Koka Chicken Noodles 5s 3.25 −$0.40 at Sheng Siong', 'Scott Kitchen Towel 8s 7.20 −$0.50 at Giant',
  ];
  await expect(page.locator('.coin-tag')).toHaveText('+15');
  await expect(page.getByRole('listitem')).toHaveText([milk, towel, noodles, rolls, tea, mochi]);
  await expect(page.locator('.total')).toContainText('All together−$1.8035.7033.90');
  // The old price stays on one line
  expect(await page.locator('.other .where').evaluate(el => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return new Set([...range.getClientRects()].map(box => Math.round(box.top / 4))).size;
  })).toBe(1);
  await page.goBack();
  await heading(page, 'Is this the 2 litre milk?');
  await page.waitForTimeout(300);
  await main(page, 'No').tap();
  await total(page, '1.30');
  await expect(page.locator('.coin-tag')).toHaveText('+15');
  await expect(page.getByRole('listitem')).toHaveText([towel, noodles, rolls, tea, mochi, 'Meiji Fresh Milk 2L 7.20']);
  await total(page, '1.30', '35.70 34.40');
  await page.goto('/?test#/jar');
  await heading(page, '135 coins');
});

test('unclear-item: no question when the answer changes nothing', async ({ page }) => {
  await takeOff(page, 'Sheng Siong', 'Giant', 'FairPrice');
  await toQuestion(page);
  await expect(page.locator('.adds')).toHaveText('You got the best price');
  const wide = await page.locator('.adds').evaluate(h => h.scrollWidth <= h.clientWidth);
  expect(wide).toBe(true);
});

test('bad-photo: Blurred', async ({ page }) => {
  const shutter = page.getByRole('button', { name: 'Take photo' });
  const says = 'Oops, this bit is blurry';
  for (const receipt of ['Sheng Siong', 'Giant']) {
    await choose(page, receipt);
    await choose(page, 'Blurred');
    await heading(page, 'Fit the whole receipt');
    await page.waitForTimeout(300);
    await shutter.tap();
    await shutter.tap(); // The second half of a double tap does not take the next photo
    await heading(page, says);
    await expect(page.locator('.blurry').first()).toBeVisible();
    await page.waitForTimeout(600);
    const inside = await page.locator('.view').evaluate(view => {
      const corners = view.querySelector('path')!.getBoundingClientRect();
      const box = view.querySelector('.missing > *')!.getBoundingClientRect();
      return box.top > corners.top && box.bottom < corners.bottom && box.left > corners.left && box.right < corners.right;
    });
    expect(inside).toBe(true);
  }
  await page.getByRole('button', { name: 'Close camera' }).tap();
  await expect(page.locator('.coin-tag')).toHaveText('120');
  await choose(page, 'FairPrice');
  await choose(page, 'Blurred');
  await page.waitForTimeout(300);
  await shutter.tap();
  await heading(page, says);
  await page.waitForTimeout(600);
  await takePhoto(page);
  await total(page, '1.95');
  await choose(page, 'Blurred');
  await main(page, 'Start over').tap();
  await expect(page.getByRole('group', { name: 'Next photo' }).locator('[aria-pressed=true]')).toHaveText('Clear');
});

async function snapCutOff(page: Page, receipt = 'FairPrice') {
  await choose(page, receipt);
  await choose(page, 'Cut off');
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Take photo' }).tap();
  await expect(page).toHaveURL(/items$/);
}

test('cut-off: opens the result, saves once and a clear photo replaces it', async ({ page }) => {
  await snapCutOff(page);
  await total(page, '1.95');
  await expect(page.getByText('End cut off · 8 of 8 items compared')).toBeVisible();
  await expect(page.getByText('8 items · $51.95')).toBeVisible();
  await expect(page.locator('.items .coin-tag')).toHaveText('+23');
  await page.reload();
  await expect(page.getByText('End cut off · 8 of 8 items compared')).toBeVisible();

  await snapCutOff(page);
  await expect(page.locator('.items .coin-tag')).toHaveCount(0);
  await main(page, 'Pick another photo').press('Enter');
  await expect(page).toHaveURL(/camera$/);
  await page.goBack();
  await expect(page.getByText('End cut off · 8 of 8 items compared')).toBeVisible();
  await main(page, 'Pick another photo').press('Enter');
  await page.waitForTimeout(300);
  await takePhoto(page);
  await expect(page.locator('.items .coin-tag')).toHaveCount(0);
  await expect(page.getByText('End cut off', { exact: false })).toHaveCount(0);

  await page.goto('/?test#/jar');
  await heading(page, '143 coins');
  await page.goto('/?test#/profile/receipts');
  await expect(savedReceipts(page)).toHaveCount(9);
});

test('cut-off: the notice and retry stay in place while the receipt prints', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await snapCutOff(page);
  const footer = page.locator('.cut-result');
  await expect(footer).toBeVisible();
  const frames = await footer.evaluate(async node => {
    const receipt = node.previousElementSibling!;
    const positions = [];
    for (let i = 0; i < 9; i++) {
      const button = node.querySelector('button')!.getBoundingClientRect();
      positions.push({
        notice: node.getBoundingClientRect().top,
        button: button.top,
        fits: button.bottom <= node.parentElement!.getBoundingClientRect().bottom,
        printing: receipt.getAnimations().some(animation => animation.playState === 'running'),
      });
      await new Promise(resolve => setTimeout(resolve, 90));
    }
    return positions;
  });
  expect(frames.some(frame => frame.printing)).toBe(true);
  expect(frames.every(frame => frame.fits)).toBe(true);
  for (const frame of frames) {
    expect(frame.notice).toBeCloseTo(frames[0]!.notice, 0);
    expect(frame.button).toBeCloseTo(frames[0]!.button, 0);
  }
});

test('cut-off: comparison coverage and retry fit on a small phone', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const receipt of ['Giant', 'Sheng Siong']) {
    await snapCutOff(page, receipt);
    await expect(page.getByText(/End cut off · \d+ of \d+ items compared/)).toBeInViewport({ ratio: 1 });
    await expect(main(page, 'Pick another photo')).toBeInViewport({ ratio: 1 });
    await expect(main(page, 'Done')).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
});

// As in docs/same-receipt-twice.md
async function sendAgain(page: Page, name: string) {
  await send(page, name);
  await expect(page).toHaveURL(/items/);
  await expect(page.locator('.list')).toBeVisible();
  await expect(page.locator('.coin-tag')).toHaveCount(0); // It earned nothing
}

test('repeat-noticed, repeat-no-coins: every receipt, once each', async ({ page }) => {
  test.setTimeout(40_000);
  const all = [['FairPrice', '1.95'], ['Sheng Siong', '0.25'], ['Giant', '4.70'], ['Cold Storage', '3.95'], ['U Stars', '1.15'], ['Don Don Donki', '1.30']] as const;
  for (const [name] of all) {
    await send(page, name);
  }
  await page.waitForTimeout(300);
  await main(page, 'No').tap(); // Don Don Donki was last, and earns its coins after the answer
  await total(page, '1.30');
  for (const [name, saving] of all) {
    await sendAgain(page, name);
    await total(page, saving);
  }
  await page.goto('/?test#/jar');
  await heading(page, '233 coins');
  await page.goto('/?test#/profile/receipts');
  await expect(savedReceipts(page)).toHaveCount(14);
  await main(page, 'Start over').tap();
  await toList(page);
});

test('repeat-no-coins: reload, back and forward', async ({ page }) => {
  await toList(page);
  await page.reload();
  await total(page, '1.95');
  await page.waitForTimeout(300);
  const top = async () => (await page.locator('.list').boundingBox())!.y;
  const first = await top();
  await sendAgain(page, 'FairPrice');
  await page.reload();
  await total(page, '1.95');
  await expect(page.locator('.coin-tag')).toHaveCount(0);
  await page.waitForTimeout(300);
  expect(await top()).toBeLessThan(first - 25);
  await page.goBack();
  await page.goForward();
  await total(page, '1.95');
  await page.goto('/?test#/jar');
  await heading(page, '143 coins');
  await page.goto('/?test#/profile/receipts');
  await expect(savedReceipts(page)).toHaveCount(9);
});

test('repeat-no-coins: a photo dropped before its coins is not a repeat', async ({ page }) => {
  await main(page, 'Snap my receipt').tap();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Take photo' }).tap();
  await expect(page).toHaveURL(/loading/);
  await page.goto('/?test#/');
  await toList(page);
  await total(page, '1.95');
});

test('repeat-still-helps: with the shops that are compared now', async ({ page }) => {
  await toList(page);
  await takeOff(page, 'Giant');
  await sendAgain(page, 'FairPrice');
  await total(page, '1.35');
  await expect(page.locator('.item')).toHaveCount(3);
});

test('repeat-still-helps: the basket does not ask twice', async ({ page }) => {
  for (const [word, saving] of [['Yes', '1.80'], ['No', '1.30']] as const) {
    await main(page, 'Start over').tap();
    await toQuestion(page);
    await page.waitForTimeout(300);
    await main(page, word).tap();
    await total(page, saving);
    await sendAgain(page, 'Don Don Donki');
    await total(page, saving);
  }
});

test('new-start, new-profile: a tip first, and no name', async ({ page }) => {
  await page.getByRole('button', { name: /^The basket/ }).tap();
  await main(page, 'Start as a new shopper').tap();
  await heading(page, HELLO);
  await expect(page.locator('.coin-tag')).toHaveText('0');
  await expect(main(page, 'Snap my receipt')).toBeInViewport({ ratio: 1 });
  await page.reload();
  await expect(page.locator('.coin-tag')).toHaveText('0');
  await page.waitForTimeout(300);
  await page.locator('.animal-button').tap();
  await expect(page.getByText('No receipts yet')).toBeVisible();
  await tap(page, 'Shops');
  await heading(page, 'Shops I visited');
  await expect(page.locator('.coin-tag')).toHaveText('0');
  await expect(onMap(page)).toHaveText(['+?']);
  await tap(page, 'Options');
  await expect(page.locator('.menu').getByRole('button')).toHaveText(['Snap a receipt']);
  await page.waitForTimeout(300);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Your first shop will stand here. Snap a receipt' }).tap();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Close camera' }).tap();
  await heading(page, 'Shops I visited');
  await main(page, 'Start over').tap();
  await expect(page.locator('.coin-tag')).toHaveText('120');
  await page.goto('/?test#/profile/receipts');
  await expect(savedReceipts(page)).toHaveCount(8);
  await page.goto('/?test#/profile');
  await heading(page, 'Shops I visited');
});

test('empty-jar, first-receipt: from nothing to the first coins', async ({ page }) => {
  await main(page, 'Start as a new shopper').tap();
  await page.waitForTimeout(300);
  await page.locator('.coin-tag').tap();
  await heading(page, '0 coins');
  await expect(page.locator('.disc')).toHaveCount(0);
  await expect(page.locator('.reward-slip')).toHaveCount(10);
  await main(page, 'Back').tap();
  await toList(page);
  await total(page, '1.95');
  await page.goto('/?test#/profile/receipts');
  await expect(savedReceipts(page)).toHaveCount(1);
  await savedReceipts(page).tap();
  await heading(page, /^FairPrice, /);
  await page.goto('/?test#/jar');
  await heading(page, '23 coins');
  await expect(page.locator('.disc')).toHaveCount(5);
  await sendAgain(page, 'FairPrice');
  await page.goto('/?test#/');
  await expect(page.locator('.coin-tag')).toHaveText('23');
});

test('accessible: labels, sizes, reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await toList(page);
  for (const route of ROUTES) {
    await page.goto(`/?test#/${route}`);
    await expect(page.getByRole('main')).toBeVisible();
    const bad = await page.locator('button').evaluateAll(all =>
      (all as HTMLElement[]).filter(b => b.offsetWidth < 44 || b.offsetHeight < 44 || !(b.ariaLabel || b.textContent)).map(b => b.className),
    );
    expect(bad, route).toEqual([]);
    expect(await page.evaluate(() => document.getAnimations().length), route).toBe(0);
  }
  await toQuestion(page);
  await heading(page, 'Is this the 2 litre milk?');
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  await sendAgain(page, 'FairPrice');
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  const small = await page.locator('button').evaluateAll(all => (all as HTMLElement[]).filter(b => b.offsetWidth < 44 || b.offsetHeight < 44).length);
  expect(small).toBe(0);
});

test('accessible: the whole flow by keyboard', async ({ page }) => {
  const press = async (name: string | RegExp) => {
    const target = page.locator('.phone').getByRole('button', { name });
    for (let i = 0; i < 60 && !(await target.evaluate(b => b === document.activeElement)); i++) await page.keyboard.press('Tab');
    await expect(target).toBeFocused();
    await page.keyboard.press('Enter');
  };
  await press(/^The basket/);
  await press('Snap my receipt');
  await press('Take photo');
  await press('Skip to the result');
  await press('Done');
  await press(/Open your profile/);
  await press('Shops');
  await press('Options');
  await press('Remove a shop');
  await press('Remove Cold Storage');
  await expect(shopButton(page, 'Cold Storage')).toHaveCount(0);
  await press('Done');
  await expect(main(page, 'Options')).toBeFocused();
  await press(/Open the coin jar/);
  await press(/^Cat, 60 coins/);
  await expect(page.getByRole('dialog', { name: 'Cat' })).toBeVisible();
  await press('Maybe later');
  await expect(main(page, 'Cat, 60 coins, locked')).toBeFocused();
  await press('Back');
  await press('Receipts');
  await press(/^Giant, 7 items/);
  await heading(page, 'Giant, 17 Dec');
  await press('Back');
  await expect(page.getByRole('button', { name: /^Giant, 7 items/ })).toBeFocused();
});

/** Tap a button inside the phone, once the screen it is on has settled. */
async function tap(page: Page, name: string | RegExp) {
  await page.waitForTimeout(300);
  await page.locator('.phone').getByRole('button', typeof name === 'string' ? { name, exact: true } : { name }).tap();
}
const row = (page: Page, name: RegExp) => page.locator('.item').filter({ hasText: name });
const liked = (page: Page) => page.locator('.liked button');
async function newShopper(page: Page) {
  await main(page, 'Start as a new shopper').tap();
  await page.waitForTimeout(400);
}

test('take-off: a minus on every shop, and Done', async ({ page }) => {
  await page.goto('/?test#/profile');
  await page.waitForTimeout(300);
  await startRemoving(page);
  await expect(page.locator('.minus')).toHaveCount(4);
  await expect(page.locator('.plus')).toHaveAccessibleName('Done');
  await page.waitForTimeout(700); // They shake for less than a second
  expect(await page.locator('.map').evaluate(m => m.getAnimations({ subtree: true }).filter(a => a.playState === 'running').length)).toBe(0);
  await shopButton(page, 'Giant').tap();
  await expect(onMap(page)).toHaveCount(4);
  await main(page, 'Remove Giant').tap();
  await main(page, 'Remove Cold Storage').tap();
  await expect(onMap(page)).toHaveText(['FairPrice', 'Sheng Siong']);
  await main(page, 'Done').tap();
  await expect(page.locator('.minus')).toHaveCount(0);
  for (const end of [() => page.keyboard.press('Escape'), () => page.goBack()]) {
    await page.waitForTimeout(300);
    await startRemoving(page);
    await end();
    await expect(page.locator('.minus')).toHaveCount(0);
    await heading(page, 'Shops I visited');
  }
  await page.waitForTimeout(300);
  await startRemoving(page);
  await main(page, 'Remove FairPrice').tap();
  await main(page, 'Remove Sheng Siong').tap();
  await expect(main(page, 'Options')).toBeVisible(); // It ended by itself
  await page.waitForTimeout(300);
  await main(page, 'Options').tap();
  await expect(page.locator('.menu').getByRole('button')).toHaveText(['Snap a receipt', 'More shops']);
});

test('like-item: a tap anywhere, on every list, and back', async ({ page }) => {
  await toList(page);
  const milk = row(page, /Milk/);
  await expect(milk).toHaveAccessibleName('Like Meiji Fresh Milk 2L, paid $6.95, $0.25 less at Sheng Siong');
  await expect(milk).toHaveAttribute('aria-pressed', 'false');
  const names = () => page.locator('.what').evaluateAll(all => all.map(w => w.getBoundingClientRect().toJSON()));
  await page.waitForTimeout(900);
  const before = await names();
  await milk.locator('.money').tap();
  await expect(milk).toHaveAttribute('aria-pressed', 'true');
  await milk.tap();
  await expect(milk).toHaveAttribute('aria-pressed', 'false');
  await milk.press('Enter');
  await expect(milk).toHaveAttribute('aria-pressed', 'true');
  await row(page, /Eggs/).tap();
  expect(await names()).toEqual(before);
  // No heart touches its name
  const gaps = await page.locator('.item, .other').evaluateAll(all => all.map(i => {
    const range = document.createRange();
    range.selectNodeContents(i.querySelector('.what')!);
    return range.getBoundingClientRect().left - i.querySelector('.heart')!.getBoundingClientRect().right;
  }));
  expect(Math.min(...gaps)).toBeGreaterThan(0);
  // What is not cheaper anywhere works the same
  const bread = page.locator('.other').first();
  await expect(bread).toHaveAccessibleName('Like Gardenia White Bread 400g, paid $2.95');
  await expect(page.locator('.other .heart')).toHaveCount(3);
  await page.waitForTimeout(600);
  await bread.tap();
  await expect(bread).toHaveAttribute('aria-pressed', 'true');
  await expect(bread.locator('.heart')).toHaveClass(/pop/);
  const red = page.locator('.list [aria-pressed=true]');
  await expect(red).toHaveCount(3);
  await page.reload();
  await expect(red).toHaveCount(3);
  // A like is for the product, so it is red on every receipt, also where another shop was cheaper
  await page.goto('/?test#/receipt/sample-2026-12-22');
  await expect(red).toHaveText([/Eggs/, /Milk/, /Bread/]);
  await page.goto('/?test#/receipt/sample-2026-12-12');
  await expect(red).toHaveText([/Eggs/, /Milk/]);
  await sendAgain(page, 'FairPrice');
  await expect(red).toHaveCount(3);
  await page.goto('/?test#/profile/likes');
  await expect(liked(page)).toHaveText(['Gardenia White Bread 400g 2.95 at FairPrice', 'Seng Choon Eggs 30s 8.50 at Giant', 'Meiji Fresh Milk 2L 6.70 at Sheng Siong']);
});

test('items-i-like: the newest receipt has the price, and a deleted one leaves it', async ({ page }) => {
  await page.goto('/?test#/receipt/sample-2026-12-12');
  await page.waitForTimeout(600);
  await page.locator('.other').filter({ hasText: 'Milk' }).evaluate(el => (el as HTMLElement).click());
  await page.locator('.other').filter({ hasText: 'Carrots' }).evaluate(el => (el as HTMLElement).click());
  await page.goto('/?test#/receipt/sample-2026-12-06');
  await page.locator('.item').filter({ hasText: 'Eggs' }).evaluate(el => (el as HTMLElement).click());
  await page.goto('/?test#/profile/likes');
  // Liked on an older receipt, where the eggs were cheaper at Giant
  await expect(liked(page)).toHaveText(['Seng Choon Eggs 30s 8.35 at U Stars', 'Australian Carrots 1kg 1.65 at Sheng Siong', 'Meiji Fresh Milk 2L 6.70 at Sheng Siong']);
  for (const day of ['22', '12']) {
    await page.goto(`/?test#/receipt/sample-2026-12-${day}`);
    await tap(page, 'Delete receipt');
    await tap(page, 'Delete');
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
  }
  await page.goto('/?test#/profile/likes');
  await expect(liked(page)).toHaveText(['Seng Choon Eggs 30s 8.50 at Giant', 'Australian Carrots 1kg 1.65 at Sheng Siong', 'Meiji Fresh Milk 2L 6.70 at Sheng Siong']);
});

test('like-item: scrolling never likes', async ({ page }) => {
  await choose(page, 'Giant');
  await takePhoto(page);
  await page.waitForTimeout(700);
  const box = (await page.getByRole('list').boundingBox())!;
  for (let i = 0; i < 2; i++) await swipe(page, { x: 150, y: box.y + box.height - 30 }, { x: 150, y: box.y + 40 });
  await expect(page.locator('.list [aria-pressed=true]')).toHaveCount(0);
});

test('items-i-like: the tabs keep the map in place', async ({ page }) => {
  await page.goto('/?test#/profile');
  await tap(page, 'Likes');
  await expect(page.getByRole('img', { name: /^Nothing liked yet/ })).toBeInViewport({ ratio: 1 });
  await toHome(page);
  await toList(page);
  for (const name of [/Towel/, /Eggs/, /Kopi/, /Rice/, /Milk/]) await row(page, name).tap();
  await takeOff(page, 'Sheng Siong');
  await page.goto('/?test#/profile');
  await page.waitForTimeout(500);
  const places = () => onMap(page).evaluateAll(all => all.map(s => s.getBoundingClientRect().toJSON()));
  const before = await places();
  await expect(page.getByRole('button', { name: /^Like / })).toHaveCount(0); // Hidden from a screen reader
  await tap(page, 'Likes');
  await expect(liked(page)).toHaveText([
    'Meiji Fresh Milk 2L 6.70 at Sheng Siong', 'SongHe Thai Rice 5kg 14.10 at Sheng Siong', 'Owl Kopi-O 30s 7.50 at Sheng Siong',
    'Seng Choon Eggs 30s 8.50 at Giant', 'Scott Kitchen Towel 8s 6.70 at Giant',
  ]);
  await expect(page.locator('.plus')).toHaveCount(0);
  await expect(page.locator('.map')).toHaveAttribute('inert', '');
  await expect(main(page, 'Shops')).toBeInViewport();
  await page.waitForTimeout(500);
  for (const [i, on] of [[0, 'false'], [0, 'true'], [0, 'false']] as const) {
    await liked(page).nth(i).tap();
    await expect(liked(page)).toHaveCount(5);
    await expect(liked(page).nth(i)).toHaveAttribute('aria-pressed', on);
  }
  await tap(page, 'Shops');
  await page.waitForTimeout(600);
  expect(await places()).toEqual(before);
  await tap(page, 'Likes');
  await expect(liked(page)).toHaveCount(4);
  await page.waitForTimeout(500);
  await tap(page, 'Back');
  await expect(main(page, 'Snap my receipt')).toBeVisible();
  await page.goto('/?test#/receipt/sample-2026-12-22');
  await expect(row(page, /Milk/)).toHaveAttribute('aria-pressed', 'false');
  await expect(row(page, /Rice/)).toHaveAttribute('aria-pressed', 'true');
});

test('profile: it opens on Receipts, the phone\'s own back leads there, and a new shop waits to be seen', async ({ page }) => {
  await choose(page, 'Don Don Donki');
  await takePhoto(page);
  await tap(page, 'Yes');
  await tap(page, 'Done');
  await tap(page, /Open your profile/);
  await heading(page, 'My receipts');
  await expect(page.getByRole('navigation', { name: 'Profile' }).getByRole('button')).toHaveText(['Receipts', 'Likes', 'Shops']);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(1200);
  await heading(page, 'My receipts');
  await tap(page, 'Shops');
  await expect(shopButton(page, 'Don Don Donki')).toHaveCount(0);
  await expect(shopButton(page, 'Don Don Donki')).toHaveClass(/landed/);
  await tap(page, 'Likes');
  await heading(page, 'Items I like');
  await page.goBack();
  await heading(page, 'My receipts');
  await tap(page, 'Shops');
  await tap(page, 'Receipts');
  await page.waitForTimeout(300);
  await page.goBack();
  await heading(page, HELLO);
  await tap(page, /Open your profile/);
  await tap(page, 'Shops');
  await tap(page, 'Back');
  await heading(page, HELLO);
});
async function toHome(page: Page) {
  await page.goto('/?test#/');
  await page.waitForTimeout(300);
}

test('items-i-like: a long list scrolls, and the tabs stay in view', async ({ page }) => {
  await choose(page, 'Giant');
  await takePhoto(page);
  await page.locator('.item').evaluateAll(all => all.forEach(i => (i as HTMLElement).click()));
  await page.goto('/?test#/profile/likes');
  await expect(liked(page)).toHaveCount(13);
  await page.waitForTimeout(600);
  const box = (await page.locator('.liked').boundingBox())!;
  for (let i = 0; i < 6; i++) {
    await swipe(page, { x: 150, y: box.y + box.height - 20 }, { x: 150, y: box.y + 20 });
    await page.waitForTimeout(100);
  }
  await expect(liked(page).last()).toBeInViewport({ ratio: 0.98 });
  await expect(page.locator('.liked button[aria-pressed=false]')).toHaveCount(0);
  await expect(main(page, 'Shops')).toBeInViewport({ ratio: 1 });
  const title = (await main(page, 'Shops').boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(title.y + title.height);
});

test('items-i-like: a cut item says there is more, and every name fits', async ({ page }) => {
  // Everything that any sample receipt can find cheaper somewhere. Without receipts a like keeps its own price.
  const all = Object.entries(Object.fromEntries(Object.values(RECEIPTS).flatMap(r => r.items.map(i => [i.id, i.prices]))))
    .flatMap(([id, prices]) => (Object.entries(prices) as [string, number][]).filter(([, price]) => price < Math.max(...(Object.values(prices) as number[]))).map(([shop, price]) => ({ id, shop, price })));
  const once = all.filter((like, i) => all.findIndex(l => l.id === like.id) === i);
  const keep = async (list: typeof all) => {
    await page.evaluate(list => {
      const [key, kept] = Object.entries(localStorage).find(([, v]) => v.includes('"likes"'))!;
      localStorage.setItem(key, JSON.stringify({ ...JSON.parse(kept), receipts: [], spent: 0, map: [], likes: list }));
    }, list);
    await page.goto('/?test#/profile/likes');
    await page.reload();
    await expect(liked(page)).toHaveCount(list.length);
  };
  await page.goto('/?test#/profile');
  await startRemoving(page);
  await main(page, 'Remove Giant').tap(); // So that something is kept
  for (const size of [page.viewportSize()!, { width: 360, height: 640 }, { width: 412, height: 915 }]) {
    await page.setViewportSize(size);
    for (const count of [5, 6, 7, 8, 12]) {
      await keep(once.slice(0, count));
      const cut = await page.locator('.liked').evaluate(ul => {
        const edge = ul.getBoundingClientRect().bottom;
        const seen = [...ul.querySelectorAll('svg')].map(s => s.getBoundingClientRect()).map(b => (edge - b.top) / b.height);
        return ul.scrollHeight > ul.clientHeight + 1 ? seen.some(part => part > 0.25 && part < 0.75) : seen.every(part => part >= 1);
      });
      expect(cut, `${count} at ${size.width}`).toBe(true);
    }
    // One like for each product, so the shops take turns
    for (let left = all; left.length;) {
      const now = left.filter((like, i) => left.findIndex(l => l.id === like.id) === i);
      left = left.filter(like => !now.includes(like));
      await keep(now);
      const names = await liked(page).evaluateAll(all => all.map(row => {
        const [name, money] = [row.querySelector('.what')!, row.querySelector('.money')!];
        const words = (el: Element) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return range.getBoundingClientRect();
        };
        const left = name.children.length ? [...name.children].map(words) : [words(name)];
        const right = [...money.children].map(words);
        const apart = left.flatMap(l => right.filter(r => l.top < r.bottom - 5 && r.top < l.bottom - 5).map(r => r.left - l.right));
        return { says: row.ariaLabel, lines: name.getBoundingClientRect().height / parseFloat(getComputedStyle(name).lineHeight), gap: Math.min(...apart) };
      }));
      expect(names.filter(n => n.lines > 2.1 || n.gap < 3), `at ${size.width}`).toEqual([]);
    }
  }
});

/** Any six numbers work in the try-out. */
async function enterEmail(page: Page) {
  await page.getByRole('textbox', { name: 'Your email' }).fill('mei@example.com');
  await tap(page, 'Send me a code');
  await page.getByRole('textbox', { name: 'The six numbers' }).fill('482159');
}

test('my-menu: closes three ways, signs out and in, and deletes', async ({ page }) => {
  await toList(page);
  await row(page, /Milk/).tap();
  await takeOff(page, 'Giant');
  await page.goto('/?test#/profile/animals');
  await tap(page, /^Cat/);
  await page.waitForTimeout(400);
  await tap(page, /^Unlock/);
  await page.goto('/?test#/profile');
  const animal = page.locator('.portrait');
  const menu = page.locator('.menu');
  for (const close of [() => page.touchscreen.tap(300, 400), () => page.keyboard.press('Escape'), () => page.goBack()]) {
    await page.waitForTimeout(300);
    await animal.tap();
    await expect(menu.getByRole('button')).toHaveText(['Pick your animal', 'Sign out', 'Delete account']);
    await page.waitForTimeout(300);
    await close();
    await expect(menu).toHaveCount(0);
    await expect(animal).toBeFocused();
  }
  const asNew = async () => {
    await heading(page, HELLO);
    await expect(page.locator('.coin-tag')).toHaveText('0');
    await expect(page.locator('.animal-button')).toHaveAccessibleName(/^Your dog/);
  };
  const signInHere = async () => {
    await tap(page, /Open your profile/);
    await tap(page, /Animals and account/);
    await expect(menu.getByRole('button')).toHaveText(['Pick your animal', 'Sign in']);
    await tap(page, 'Sign in');
    await enterEmail(page);
    await heading(page, 'My receipts'); // Where the menu was opened
  };
  await tap(page, /Animals and account/);
  await tap(page, 'Sign out');
  const sheet = page.getByRole('alertdialog', { name: 'Sign out?' });
  await expect(sheet).toContainText('Your receipts come back when you sign in');
  await tap(page, 'Stay');
  await expect(sheet).toHaveCount(0);
  await expect(animal).toBeFocused();
  await tap(page, /Animals and account/);
  await tap(page, 'Sign out');
  await sheet.getByRole('button', { name: 'Sign out' }).tap();
  await asNew();
  await signInHere();
  await expect(page.locator('.coin-tag')).toHaveText('83');
  await expect(animal).toHaveAccessibleName(/^Your cat/);
  await expect(onMap(page)).toHaveText(['FairPrice', 'Sheng Siong', 'Cold Storage']);
  await tap(page, 'Likes');
  await expect(liked(page)).toHaveText([/Milk/]);
  await page.goto('/?test#/profile/receipts');
  await expect(savedReceipts(page)).toHaveCount(9);
  await page.goto('/?test#/profile');
  await tap(page, /Animals and account/);
  await tap(page, 'Delete account');
  await tap(page, 'Keep it');
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expect(page.locator('.coin-tag')).toHaveText('83');
  await tap(page, /Animals and account/);
  await tap(page, 'Delete account');
  await tap(page, 'Delete');
  await asNew();
  await signInHere();
  await expect(page.locator('.coin-tag')).toHaveText('0');
  await expect(onMap(page)).toHaveText(['+?']);
});

test('animals: ask, unlock, use, and too dear', async ({ page }) => {
  await page.goto('/?test#/profile');
  await tap(page, /Animals and account/);
  await tap(page, 'Pick your animal');
  const pets = page.locator('.pet');
  await expect(pets).toHaveText(['', '60', '90', '120', '200', '300']);
  await expect(pets.first()).toHaveAccessibleName('Dog, unlocked, in use');
  await expect(pets.nth(1)).toHaveAccessibleName('Cat, locked, 60 coins');
  const button = page.getByRole('button', { name: /^Unlock for/ });
  await tap(page, /^Cat/);
  await expect(button).toHaveText('Unlock for 60 coins');
  await expect(page.locator('.coin-tag')).toHaveText('120');
  await tap(page, /^Cat/);
  await expect(button).toHaveCount(0);
  // A double tap never buys one, whatever the button is over
  await tap(page, /^Cat/);
  await button.tap();
  await expect(page.locator('.coin-tag')).toHaveText('120');
  await page.waitForTimeout(500);
  for (const what of [button, ...await pets.all()]) await expect(what).toBeInViewport({ ratio: 1 });
  await button.tap();
  await expect(page.locator('.coin-tag')).toHaveText('60');
  await expect(pets.nth(1)).toHaveAccessibleName('Cat, unlocked, in use');
  await tap(page, /^Rabbit/);
  await expect(page.getByText('30 more coins to go')).toBeVisible();
  await expect(button).toHaveCount(0);
  await tap(page, /^Dog/);
  await expect(page.locator('.portrait')).toHaveAccessibleName(/^Your dog/);
  await tap(page, /^Cat/);
  await expect(page.locator('.coin-tag')).toHaveText('60');
  await page.keyboard.press('Escape');
  await expect(page.locator('.portrait')).toBeFocused();
  await page.reload();
  await expect(page.locator('.portrait')).toHaveAccessibleName(/^Your cat/);
  await tap(page, 'Back');
  await expect(page.locator('.animal-button')).toHaveAccessibleName(/^Your cat/);
  await page.goto('/?test#/jar');
  await heading(page, '60 coins');
  await expect(page.locator('[data-reward=cat]')).toHaveAccessibleName('Cat, In use');
  await toHome(page);
  await toList(page);
  await page.goto('/?test#/jar');
  await heading(page, '83 coins');
});

test('sign-in-page: once, after the first receipt', async ({ page }) => {
  const asked = page.getByRole('heading', { name: 'Keep your receipts' });
  await toList(page);
  await tap(page, 'Done');
  await heading(page, HELLO); // Mei is signed in
  await newShopper(page);
  await toList(page);
  await expect(page.locator('.coin-tag')).toHaveText('+23');
  await tap(page, 'Done');
  await expect(asked).toBeVisible();
  await expect(page.locator('.outside')).toContainText('This is a try-out. Nothing is sent, and any six numbers work');
  await tap(page, 'Terms and privacy');
  await expect(page.getByText('This is a try-out. Nothing you do here leaves this phone.')).toBeVisible();
  await tap(page, 'Back');
  await tap(page, 'Close');
  await heading(page, HELLO);
  await expect(page.locator('.coin-tag')).toHaveText('23');
  await page.reload();
  await send(page, 'Giant');
  await tap(page, 'Done');
  await heading(page, HELLO);
  await newShopper(page);
  await toList(page);
  await tap(page, 'Done');
  await enterEmail(page);
  await heading(page, 'Your receipts are safe now');
  await expect(page.locator('.coin-tag')).toHaveText('23');
  await main(page, 'The basket. Poke for a price tip').tap();
  await heading(page, /Psst/);
  await page.goto('/?test#/profile/sign-out');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Sign out' }).tap();
  await heading(page, HELLO);
  await toList(page);
  await tap(page, 'Done');
  await enterEmail(page);
  await heading(page, 'Welcome back!');
  await tap(page, /Open your profile/);
  await tap(page, 'Back');
  await heading(page, HELLO);
  expect(page.context().pages()).toHaveLength(1);
});

test('sign-in-email: an address, six numbers, and nothing kept or sent', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', r => new URL(r.url()).origin === new URL(page.url()).origin || r.url().startsWith('data:') || sent.push(r.url()));
  await newShopper(page);
  await page.goto('/?test#/sign-in');
  const email = page.getByRole('textbox', { name: 'Your email' });
  await expect(email).toHaveAttribute('type', 'email');
  const next = main(page, 'Send me a code');
  for (const wrong of ['', 'mei', 'mei@', 'mei@example', 'me i@example.com']) {
    await email.fill(wrong);
    await email.press('Enter');
    await next.dispatchEvent('click');
    await heading(page, 'Keep your receipts');
  }
  const address = 'a.very.long.address.that.goes.on.and.on.for.a.while@a-rather-long-example-domain.example.com';
  await email.fill(address);
  await next.tap();
  await heading(page, 'Check your email');
  // The tap can scroll to the drawings under the app, which only `?test` has
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.getByText(address)).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator('.phone')).toContainText('any six numbers work');
  await tap(page, 'Send it again');
  await expect(main(page, 'Sent')).toBeVisible();
  const code = page.getByRole('textbox', { name: 'The six numbers' });
  await code.pressSequentially('12ab3');
  await expect(code).toHaveValue('123');
  await tap(page, 'Back');
  await expect(email).toHaveValue(address);
  await page.waitForTimeout(300);
  await email.press('Enter');
  await heading(page, 'Check your email');
  await page.waitForTimeout(300);
  await page.goBack();
  await heading(page, 'Keep your receipts');
  await page.waitForTimeout(300);
  await next.tap();
  await code.focus();
  const kept = () => page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }) + document.cookie + JSON.stringify(history.state) + location.href);
  expect(await kept()).not.toContain('example');
  await page.evaluate(() => { // As a paste, or as a phone fills it in
    const data = new DataTransfer();
    data.setData('text/plain', '482 159');
    const field = document.activeElement as HTMLInputElement;
    if (field.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))) document.execCommand('insertText', false, data.getData('text/plain'));
  });
  await heading(page, 'Your receipts are safe now');
  expect(await kept()).not.toContain('example');
  await tap(page, /Open your profile/);
  await tap(page, /Animals and account/);
  await expect(main(page, 'Sign out')).toBeVisible();
  expect(sent).toEqual([]);
});

test('shake-jar: a tap, a shake, and still again', async ({ page }) => {
  await page.goto('/?test#/jar');
  await page.waitForTimeout(400);
  const places = () => page.locator('.disc').evaluateAll(all => all.map(d => {
    const b = d.getBoundingClientRect();
    return [Math.round(b.x), Math.round(b.y)];
  }));
  const inside = () => page.locator('.big-jar').evaluate(j => {
    const jar = j.getBoundingClientRect();
    return [...j.querySelectorAll('.disc')].every(d => {
      const b = d.getBoundingClientRect();
      return b.left > jar.left - 60 && b.right < jar.right + 60 && b.bottom < jar.bottom + 5;
    });
  });
  const jar = page.getByRole('button', { name: 'Shake the coin jar' });
  const before = await places();
  await jar.tap();
  await expect(page.locator('.big-jar [data-rocking]')).toHaveCount(1);
  await expect.poll(places).not.toEqual(before);
  await page.waitForTimeout(3000);
  const still = await places();
  await page.waitForTimeout(300);
  expect(await places()).toEqual(still);
  await expect(page.locator('.big-jar [data-rocking]')).toHaveCount(0);
  const at = await middle(jar);
  for (let i = 0; i < 4; i++) await swipe(page, at, { x: at.x + (i % 2 ? -90 : 90), y: at.y - 40 });
  expect(await inside()).toBe(true);
  await page.locator('.slip').nth(1).tap(); // Right after a shake
  await expect(page.getByRole('dialog', { name: 'Cat' })).toBeVisible();
  await page.goBack();
  await heading(page, '120 coins');
  await page.waitForTimeout(3000); // Until the coins lie still
  const rest = await places();
  const line = await middle(page.locator('.slip').nth(1));
  await swipe(page, line, { x: line.x - 80, y: line.y });
  await page.waitForTimeout(200);
  expect(await places()).toEqual(rest);
  await jar.focus();
  await page.keyboard.press('Enter');
  await expect.poll(places).not.toEqual(rest);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await page.waitForTimeout(300);
  const calm = await places();
  await jar.tap();
  await page.waitForTimeout(300);
  expect(await places()).toEqual(calm);
});


test('jar-animal-rewards: look, confirm once and switch animals', async ({ page }) => {
  await page.goto('/?test#/jar');
  const cat = page.locator('[data-reward=cat]');
  const dog = page.locator('[data-reward=dog]');
  const otter = page.locator('[data-reward=otter]');
  const rabbit = page.locator('[data-reward=rabbit]');
  const panda = page.locator('[data-reward=panda]');
  const art = (prize: Locator) => prize.locator('.reward-animal');
  const mark = (prize: Locator) => prize.locator('.reward-mark');
  const jar = (balance: string) => heading(page, balance + ' coins');
  const dialog = page.getByRole('dialog', { name: 'Cat' });
  const buy = dialog.getByRole('button', { name: 'Unlock for 60 coins' });
  await jar('120');
  await expect(dog).toHaveAccessibleName('Dog, In use');
  for (const prize of [dog, cat, rabbit, otter]) await expect(art(prize)).toHaveCSS('filter', 'none');
  await expect(art(panda)).toHaveCSS('filter', 'grayscale(1)');
  await expect(mark(dog)).toHaveClass('reward-mark owned');
  await expect(mark(cat)).toHaveClass('reward-mark is-locked');
  await expect(mark(panda)).toHaveClass('reward-mark is-locked');
  for (const prize of [cat, panda]) {
    const icon = mark(prize).locator('svg');
    await expect(icon).toHaveCSS('filter', 'none');
    await expect(icon).toHaveCSS('opacity', '1');
    await expect(icon).toHaveCSS('color', 'rgb(74, 16, 48)');
  }
  await expect(cat).toHaveAccessibleName('Cat, 60 coins, locked');
  await expect(panda).toHaveAccessibleName('Panda, 200 coins, locked, not enough coins');
  await cat.tap();
  await expect(dialog).toBeVisible();
  await expect(buy).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Maybe later' })).toBeFocused();
  await page.goBack();
  await expect(dialog).toHaveCount(0);
  await expect(cat).toBeFocused();
  await jar('120');
  await page.waitForTimeout(300);
  await cat.press('Enter');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await cat.press('Enter');
  await page.waitForTimeout(550);
  await buy.tap();
  await jar('60');
  await expect(cat).toHaveAccessibleName('Cat, In use');
  await expect(art(cat)).toHaveCSS('filter', 'none');
  await expect(art(rabbit)).toHaveCSS('filter', 'grayscale(1)');
  await expect(art(otter)).toHaveCSS('filter', 'grayscale(1)');
  await expect(mark(cat)).toHaveClass('reward-mark owned');
  await expect(mark(rabbit)).toHaveClass('reward-mark is-locked');
  await expect(rabbit).toHaveAccessibleName('Rabbit, 90 coins, locked, not enough coins');
  await page.reload();
  await jar('60');
  await expect(cat).toHaveAccessibleName('Cat, In use');
  await dog.tap();
  await expect(dog).toHaveAccessibleName('Dog, In use');
  await expect(mark(cat)).toHaveClass('reward-mark owned');
  await expect(cat).toHaveAccessibleName('Cat, Use, owned');
  await cat.tap();
  await expect(cat).toHaveAccessibleName('Cat, In use');
  await rabbit.tap();
  await expect(page.getByRole('dialog', { name: 'Rabbit' })).toHaveText(/30 more coins to go/);
  await expect(page.getByRole('button', { name: /^Unlock for/ })).toHaveCount(0);
  await main(page, 'Got it').tap();
  await jar('60');
  await page.goto('/?test#/profile');
  await expect(page.locator('.portrait')).toHaveAccessibleName(/^Your cat/);
  await page.goto('/?test#/profile/receipts');
  await expect(savedReceipts(page)).toHaveCount(8);
  await page.goto('/?test#/receipt/sample-2026-12-22');
  await heading(page, 'FairPrice, 22 Dec');
});
