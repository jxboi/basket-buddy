import { expect, test, type Page } from '@playwright/test';
import type { Earned, State } from '../src/store';

// The receipts of one shop. The state is written straight to the phone, because sending 20 receipts takes a while.

const heading = (page: Page, text: string | RegExp) => expect(page.locator('.screen:not(.covered)').getByRole('heading', { level: 1 })).toHaveText(text);
const shopOf = (page: Page, id: string) => page.locator(`[data-shop="${id}"]`);
const papers = (page: Page) => page.locator('.hung');
const lines = (page: Page) => page.locator('.lines');

const PAID = [2772, 5195, 3340, 1865, 6210];
/** Opens the map with so many receipts from each shop. The second one from each was cut off. */
async function visit(page: Page, counts: Record<string, number>, tester = false) {
  const receipts = Object.entries(counts).flatMap(([shop, count]) =>
    Array.from({ length: count }, (_, i): Earned => {
      const paid = PAID[i % 5]!;
      return { id: `${Object.keys(counts).indexOf(shop)}-${i}`, shop, coins: 5, date: `2026-12-${String(28 - i).padStart(2, '0')}`, off: [], result: { paid, items: [{ id: 'rice', shop: 'shengsiong', paid, price: paid - 80 }], rest: [], ...(i === 1 && { cut: true as const }) } };
    }));
  const state: State = {
    names: {}, receipts, deleted: [], map: Object.keys(counts).slice(0, 5), off: [], places: {}, arrived: [], likes: [], animals: [], animal: 'dog', spent: 0,
    signedIn: false, asked: true, account: null, trip: null, inView: 'fairprice', nextPhoto: 'clear',
  };
  await page.goto(tester ? '/?try=test' : '/');
  await page.evaluate(([key, text]) => localStorage.setItem(key!, text!), [tester ? 'basket-buddy/tester/v1' : 'basket-buddy/v1', JSON.stringify(state)]);
  await page.goto('/?kept#/profile');
  await page.waitForTimeout(400);
}

/** A real finger, slow enough that no flick comes after it. */
async function swipe(page: Page, from: { x: number; y: number }, dx: number, dy: number) {
  const touch = await page.context().newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: { x: number; y: number }[]) => touch.send('Input.dispatchTouchEvent', { type, touchPoints });
  await send('touchStart', [from]);
  for (let i = 1; i <= 15; i++) {
    await send('touchMove', [{ x: from.x + (dx * i) / 15, y: from.y + (dy * i) / 15 }]);
    await page.waitForTimeout(16);
  }
  await send('touchEnd', []);
}

let problems: string[] = [];
test.beforeEach(({ page }) => {
  problems = [];
  page.on('pageerror', e => problems.push(e.message));
});
test.afterEach(() => expect(problems).toEqual([]));

test('shop-receipts: a tap brings them at once, and back leads the same way', async ({ page }) => {
  await visit(page, { fairprice: 5, giant: 2 });
  await page.evaluate(() => {
    window.addEventListener('pointerup', () => {
      const start = performance.now();
      const look = () => (document.querySelector('.hung') ? ((window as any).took = performance.now() - start) : requestAnimationFrame(look));
      look();
    }, { once: true, capture: true });
  });
  await shopOf(page, 'fairprice').tap();
  await heading(page, 'FairPrice');
  await expect.poll(() => page.evaluate(() => (window as any).took)).toBeLessThan(100);
  await expect(papers(page)).toHaveText(['28 Dec$27.72', '27 Dec1 item$51.95End cut off', '26 Dec$33.40', '25 Dec$18.65', '24 Dec$62.10']);
  expect(await papers(page).evaluateAll(all => all.map(p => p.getAttribute('aria-label')))).toEqual(['28 Dec, $27.72', '27 Dec, 1 item, $51.95, End cut off', '26 Dec, $33.40', '25 Dec, $18.65', '24 Dec, $62.10']);
  // Nothing of them reaches the shop
  const roof = (await page.locator('.at-shop .lift').boundingBox())!.y;
  const last = (await papers(page).last().boundingBox())!;
  expect(last.y + last.height + 8).toBeLessThan(roof);
  for (const back of [() => page.goBack(), () => page.getByRole('button', { name: 'Back' }).tap()]) {
    await page.waitForTimeout(300);
    await papers(page).nth(3).tap();
    await heading(page, 'FairPrice, 25 Dec');
    await page.waitForTimeout(300);
    await back();
    await heading(page, 'FairPrice');
    await expect(papers(page).nth(3)).toBeFocused();
  }
  await page.waitForTimeout(300);
  await page.goBack();
  await heading(page, 'Shops I visited');
  await expect(shopOf(page, 'fairprice')).toBeFocused();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Back', exact: true }).tap();
  await expect(page.locator('.opening')).toBeVisible();
});

test('shop-receipts: a single one opens by itself', async ({ page }) => {
  await visit(page, { fairprice: 5, giant: 1 });
  await shopOf(page, 'giant').tap();
  await heading(page, 'Giant, 28 Dec');
  await page.reload();
  await heading(page, 'Giant, 28 Dec');
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Back' }).tap();
  await heading(page, 'Shops I visited');
  // There is no page with only one
  await page.goto('/?kept#/profile/shop/giant');
  await expect(page).toHaveURL(/#\/profile$/);
});

for (const count of [7, 20]) test(`shop-receipts: ${count} scroll under the title`, async ({ page }) => {
  await visit(page, { fairprice: count });
  const sizes = [page.viewportSize()!, { width: 412, height: 823 }, { width: 375, height: 667 }];
  await shopOf(page, 'fairprice').tap();
  for (const size of sizes) {
    await page.setViewportSize(size);
    await page.waitForTimeout(150);
    const box = (await lines(page).boundingBox())!;
    const cut = (await papers(page).nth(6).boundingBox())!;
    expect((box.y + box.height - cut.y) / cut.height, `${size.width}`).toBeCloseTo(0.5, 1);
  }
  // The shop hops under the papers, not over them
  const edge = (await lines(page).boundingBox())!;
  await page.locator('.at-shop').tap();
  const roof = await page.locator('.at-shop .lift').evaluate(lift => {
    const [hop] = lift.getAnimations();
    hop!.pause();
    hop!.currentTime = 600 * 0.35;
    const y = lift.getBoundingClientRect().y;
    hop!.finish();
    return y;
  });
  expect(roof).toBeGreaterThan(edge.y + edge.height);
  await page.setViewportSize(sizes[0]!);
  await page.waitForTimeout(150);
  const still = () => page.locator('.title, .at-shop').evaluateAll(all => all.map(e => e.getBoundingClientRect().y));
  const before = await still();
  const box = (await lines(page).boundingBox())!;
  await swipe(page, { x: box.x + box.width / 2, y: box.y + box.height - 30 }, 0, -90);
  await page.waitForTimeout(400);
  const top = await lines(page).evaluate(l => l.scrollTop);
  expect(top).toBeGreaterThan(40);
  expect(await still()).toEqual(before);
  await expect(page).toHaveURL(/shop\/fairprice$/); // A swipe opens nothing
  await page.waitForTimeout(400);
  await papers(page).nth(4).tap();
  await heading(page, 'FairPrice, 24 Dec');
  await page.waitForTimeout(300);
  await page.goBack();
  expect(await lines(page).evaluate(l => l.scrollTop)).toBe(top);
  // By keyboard every one comes into view whole
  await papers(page).first().focus();
  for (let i = 1; i < count; i++) await page.keyboard.press('Tab');
  await expect(papers(page).last()).toBeFocused();
  await expect(papers(page).last()).toBeInViewport({ ratio: 1 });
  const [end, last] = [(await lines(page).boundingBox())!, (await papers(page).last().boundingBox())!];
  expect(last.y + last.height).toBeLessThanOrEqual(end.y + end.height);
  await page.keyboard.press('Enter');
  await heading(page, `FairPrice, ${29 - count} Dec`);
  // Also after a reload, which forgets how far they were scrolled
  await page.reload();
  await page.waitForTimeout(300);
  await page.goBack();
  await expect(papers(page).last()).toBeFocused();
  await expect(papers(page).last()).toBeInViewport({ ratio: 0.45 });
});

test('shop-receipts: a drag and a tap beside a minus open nothing, and quick taps open one page', async ({ page }) => {
  await visit(page, { fairprice: 5, giant: 2 });
  const middle = async () => {
    const b = (await shopOf(page, 'fairprice').boundingBox())!;
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  await swipe(page, await middle(), 40, 16);
  await page.waitForTimeout(600);
  await expect(page).toHaveURL(/#\/profile$/);
  await page.goto('/?kept#/profile/remove');
  await page.waitForTimeout(900);
  await shopOf(page, 'fairprice').tap();
  await shopOf(page, 'fairprice').press('Enter');
  await page.waitForTimeout(300);
  await expect(page).toHaveURL(/remove$/);
  await page.goBack();
  await page.waitForTimeout(400);
  const { x, y } = await middle();
  await page.touchscreen.tap(x, y);
  await page.touchscreen.tap(x, y);
  await page.waitForTimeout(500);
  await heading(page, 'FairPrice');
  await page.goBack();
  await heading(page, 'Shops I visited');
});

test('shop-receipts: a shop without a drawing, with any sign in its name', async ({ page }) => {
  const id = 'A/B & C% #1 "Shop"';
  await visit(page, { fairprice: 2, [id]: 3 }, true);
  await page.getByRole('button', { name: id }).tap();
  await heading(page, id);
  await expect(page.locator('.at-shop').getByRole('img', { name: id })).toBeVisible();
  await expect(page.locator('.at-shop path').first()).toHaveAttribute('fill', '#DCC3A1');
  await page.reload();
  await page.waitForTimeout(300);
  await papers(page).nth(2).tap();
  await expect(page.locator('.opened')).toBeVisible();
  await page.waitForTimeout(300);
  await page.goBack();
  await heading(page, id);
});

test('shop-receipts: with reduced motion nothing sways', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await visit(page, { fairprice: 5 });
  await shopOf(page, 'fairprice').press('Enter');
  await heading(page, 'FairPrice');
  await page.locator('.at-shop').tap();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

const LONG = ['RACING WORLD (SINGAPORE)', 'Prime Supermarket Toa Payoh 24', 'NTUC Foodfare Kopitiam Hougang Mall Level Two', 'Supercalifragilisticexpialidoc', '(OLD) TOWN'];
/** What is written in a box, as wide and as high as its letters. */
const inkOf = (page: Page, what: string) => page.locator(what).evaluateAll(all => all.map(el => {
  const range = document.createRange();
  range.selectNodeContents(el);
  return range.getBoundingClientRect().toJSON() as DOMRect;
}));
const apart = (a: DOMRect, b: DOMRect) => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
/** No name touches another shop or the plus button, or leaves its own shop or the map. */
async function clear(page: Page) {
  const boxes = (what: string) => page.locator(what).evaluateAll(all => all.map(e => e.getBoundingClientRect().toJSON() as DOMRect));
  const [shops, names, [plus], [map]] = [await boxes('.shop:not(.away)'), await inkOf(page, '.shop:not(.away) > span:not(.spoken)'), await boxes('.plus'), await boxes('.map')];
  expect(names).toHaveLength(shops.length);
  names.forEach((name, i) => {
    expect(apart(name, plus!), `${i} and the plus`).toBe(true);
    shops.forEach((shop, j) => i === j || expect(apart(name, shop), `${i} and ${j}`).toBe(true));
    expect(name.left >= shops[i]!.left - 0.5 && name.right <= shops[i]!.right + 0.5 && name.bottom <= shops[i]!.bottom + 0.5, `${i} in its own`).toBe(true);
    expect(name.bottom).toBeLessThanOrEqual(map!.bottom);
  });
}

test('shop-names: five long ones fit, also after dragging', async ({ page }) => {
  await visit(page, Object.fromEntries(LONG.map(name => [name, 2])), true);
  const shown = page.locator('.shop:not(.away) .place');
  // "(OLD) TOWN" fits as it is
  await expect(shown).toHaveText(['RACING WORLD', 'Prime Supermarket Toa Payoh 24', /^NTUC Foodfare Kopitiam.*\.\.\. ?$/, /^Super\w+\.\.\. ?$/]);
  await expect(page.locator('.shop:not(.away) > span:not(.place, .spoken)')).toHaveText(['(OLD) TOWN']);
  await clear(page);
  const by = async (name: string) => (await shopOf(page, name).boundingBox())!;
  // One right above another, and one into the corner of the plus button
  const [one, two] = [await by(LONG[0]!), await by(LONG[2]!)];
  await swipe(page, { x: two.x + 40, y: two.y + 40 }, one.x - two.x, one.y + 60 - two.y);
  await page.waitForTimeout(600);
  await clear(page);
  const three = await by(LONG[1]!);
  const view = page.viewportSize()!;
  await swipe(page, { x: three.x + 40, y: three.y + 40 }, view.width - three.x - 60, view.height - three.y - 60);
  await page.waitForTimeout(600);
  await clear(page);
});

test('shop-names: the same at the top of its receipts and under More shops, and spoken in full', async ({ page }) => {
  await visit(page, Object.fromEntries([...LONG, 'Hao Mart Food Hall Toa Payoh North (Blk 203)'].map(name => [name, 2])), true);
  await page.getByRole('button', { name: 'RACING WORLD (SINGAPORE)' }).tap();
  await expect(page.locator('.title .place')).toHaveText('RACING WORLD');
  for (const name of LONG) {
    await page.goto(`/?kept#/profile/shop/${encodeURIComponent(name)}`);
    await expect(page.locator('.title')).toContainText(name.slice(0, 4));
    const [title] = await inkOf(page, '.title > :first-child');
    const back = (await page.locator('.shop-receipts .icon-button svg').boundingBox())!;
    expect(title!.left).toBeGreaterThanOrEqual(back.x + back.width);
    expect(title!.right).toBeLessThanOrEqual(page.viewportSize()!.width - 40);
    expect(title!.top).toBeGreaterThanOrEqual(0);
    expect(title!.bottom).toBeLessThanOrEqual((await page.locator('.lines').boundingBox())!.y);
  }
  await page.goto('/?kept#/profile/shops');
  await expect(page.locator('.grid .place')).toHaveText(/^Hao Mart Food Hall/);
});

test('shop-names: the ones with a drawing stay as they are', async ({ page }) => {
  await visit(page, { fairprice: 1, shengsiong: 1, coldstorage: 1, donki: 1, ustars: 1 });
  await expect(page.locator('.shop:not(.away)')).toHaveText(['FairPrice', 'Sheng Siong', 'Cold Storage', 'Don Don Donki', 'U Stars']);
  await expect(page.locator('.place')).toHaveCount(0);
});

test('my-receipts: grouped across shops, scroll back and reopen without changing the bill', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 28, 14));
  await visit(page, { fairprice: 12, giant: 8 });
  const tabs = page.getByRole('navigation', { name: 'Profile' });
  await expect(tabs.getByRole('button')).toHaveText(['Likes', 'Shops', 'Receipts']);
  await expect(tabs.getByRole('button', { pressed: true })).toHaveText('Shops');
  await tabs.getByText('Receipts').tap();
  await heading(page, 'My receipts');
  await expect(page.locator('.plus')).toHaveCount(0);
  const days = page.locator('.receipt-days');
  await expect(days.locator('h2')).toHaveCount(12);
  await expect(days.locator('h2').first()).toHaveText('Today');
  await expect(days.locator('h2').nth(1)).toHaveText('Yesterday');
  await expect(days.locator('h2').nth(2)).toHaveText('26 Dec');
  const rows = days.getByRole('button');
  await expect(rows).toHaveCount(20);
  await expect(rows.first()).toHaveAccessibleName('FairPrice, 1 item, $27.72');
  await expect(rows.nth(1)).toHaveAccessibleName('Giant, 1 item, $27.72');
  await expect(rows.nth(2)).toHaveAccessibleName('FairPrice, 1 item, $51.95, End cut off');
  await page.waitForTimeout(300);
  const box = (await days.boundingBox())!;
  await swipe(page, { x: 150, y: box.y + box.height - 20 }, 0, 50 - box.height);
  await expect.poll(() => days.evaluate(el => el.scrollTop)).toBeGreaterThan(10);
  await rows.last().scrollIntoViewIfNeeded();
  const offset = await days.evaluate(el => el.scrollTop);
  await rows.last().tap();
  await heading(page, 'FairPrice, 17 Dec');
  await expect(page.locator('.total')).toContainText('51.95');
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Back' }).tap();
  await heading(page, 'My receipts');
  expect(await days.evaluate(el => el.scrollTop)).toBe(offset);
  await expect(rows.last()).toBeFocused();
  await page.waitForTimeout(300);
  await rows.last().press('Enter');
  await page.reload();
  await heading(page, 'FairPrice, 17 Dec');
  await page.goBack();
  await expect(rows.last()).toBeInViewport();
  await expect(page.locator('.coin-tag')).toHaveText('100');
  await page.goBack();
  await heading(page, 'Shops I visited');
});

test('my-receipts: unknown and long shop names stay findable, empty accounts show no samples', async ({ page }) => {
  await visit(page, {}, true);
  await page.getByRole('button', { name: 'Receipts', exact: true }).tap();
  await expect(page.getByText('No receipts yet')).toBeVisible();
  const name = 'An unusually long shop name with 123456789012345678901234567890 letters and more';
  await visit(page, { [name]: 2, 'Shop?': 1 }, true);
  await page.getByRole('button', { name: 'Receipts', exact: true }).tap();
  const rows = page.locator('.receipt-days button');
  await expect(rows).toHaveCount(3);
  await expect(rows.first()).toHaveAccessibleName(`${name}, 1 item, $27.72`);
  await expect(rows.nth(1)).toHaveAccessibleName('Shop?, 1 item, $27.72');
  await expect(rows.last().locator('strong')).toBeInViewport({ ratio: 1 });
  await page.waitForTimeout(300);
  await rows.nth(1).tap();
  await heading(page, 'Shop?, 28 Dec');
});

test('my-receipts: a single shop tap cannot open a receipt underneath the finger', async ({ page }) => {
  await page.goto('/#/profile');
  await page.getByRole('button', { name: 'Receipts', exact: true }).tap();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Shops', exact: true }).tap();
  await page.waitForTimeout(400);
  // WebKit follows the touch with a mouse click on the newly opened page, without another press.
  await shopOf(page, 'fairprice').evaluate(shop => {
    const finger = { pointerType: 'touch', pointerId: 1, bubbles: true };
    shop.dispatchEvent(new PointerEvent('pointerdown', finger));
    shop.dispatchEvent(new PointerEvent('pointerup', finger));
    document.querySelector('.hung')!.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
  });
  await heading(page, 'FairPrice');
  await expect(page.locator('.opened')).toHaveCount(0);
  await papers(page).first().press('Enter');
  await heading(page, 'FairPrice, 22 Dec');
});
