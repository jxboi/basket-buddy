import { expect, test, type Page } from '@playwright/test';

let problems: string[] = [];
test.beforeEach(async ({ page }) => {
  problems = [];
  page.on('console', m => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', e => problems.push(e.message));
  await page.goto('/?test#/jar');
});
test.afterEach(() => expect(problems).toEqual([]));

const prize = (page: Page, id: string) => page.locator(`[data-reward=${id}]`);
const coins = (page: Page, n: number) => expect(page.getByRole('heading', { level: 1 })).toHaveText(`${n} coins`);
/** The app ignores a tap right after something new has appeared. */
const settle = (page: Page) => page.waitForTimeout(600);

async function unlock(page: Page, id: string, price: number) {
  await prize(page, id).tap();
  await settle(page);
  await page.getByRole('button', { name: `Unlock for ${price} coins` }).tap();
}

test('jar-games: look, unlock once and play', async ({ page }) => {
  await coins(page, 120);
  await expect(prize(page, 'catch')).toHaveAccessibleName('Catch!, 30 coins, locked');
  await prize(page, 'catch').tap();
  const card = page.getByRole('dialog', { name: 'Catch!' });
  await settle(page);
  await card.getByRole('button', { name: 'Maybe later' }).tap();
  await expect(card).toHaveCount(0);
  await expect(prize(page, 'catch')).toBeFocused();
  await coins(page, 120);
  await settle(page);
  await prize(page, 'catch').tap();
  await settle(page);
  // A double tap pays once and does not start the game
  const buy = card.locator('.reward-unlock');
  await buy.dblclick();
  await expect(buy).toHaveText('Play');
  await coins(page, 90);
  await settle(page);
  await buy.tap();
  await expect(page).toHaveURL(/#\/game\/catch$/);
  await expect(page.locator('main.game')).toBeVisible();
  await settle(page);
  await page.goBack();
  await coins(page, 90);
  await expect(page).toHaveURL(/#\/jar$/);
  await expect(prize(page, 'catch')).toHaveAccessibleName('Catch!, Play, owned');
  await page.reload();
  await coins(page, 90);
  await settle(page);
  await prize(page, 'catch').tap();
  await expect(page).toHaveURL(/#\/game\/catch$/);
  await settle(page);
  await page.getByRole('button', { name: 'Back' }).tap();
  await coins(page, 90);
});

test('jar-games: too dear, and no way in without paying', async ({ page }) => {
  await unlock(page, 'cat', 60);
  await coins(page, 60);
  await expect(prize(page, 'tower')).toHaveAccessibleName('Tall tower, 80 coins, locked, not enough coins');
  await settle(page);
  await prize(page, 'tower').tap();
  await expect(page.getByRole('dialog', { name: 'Tall tower' })).toHaveText(/20 more coins to go/);
  await expect(page.getByRole('button', { name: /^Unlock for/ })).toHaveCount(0);
  await page.goto('/?test#/game/tower');
  await expect(page).toHaveURL(/#\/jar$/);
  await page.goto('/?test#/game/chess');
  await expect(page).toHaveURL(/#\/jar$/);
});

test('game-tower: a tap drops one, a miss ends it, and the best score stays', async ({ page }) => {
  await unlock(page, 'tower', 80);
  await settle(page);
  await page.getByRole('button', { name: 'Play', exact: true }).tap();
  const score = page.locator('.game h1');
  await expect(score).toHaveText('Tall tower, 0');
  await settle(page);
  const canvas = page.locator('.game canvas');
  await canvas.tap();
  // The first one always lands
  await expect(score).toHaveText('Tall tower, 1');
  const card = page.getByRole('dialog', { name: 'Tall tower' });
  for (let i = 0; i < 40 && !(await card.isVisible()); i++) {
    await canvas.tap({ force: true, timeout: 1000 }).catch(() => {});
    await page.waitForTimeout(120);
  }
  await expect(card).toBeVisible();
  const reached = Number(await card.getByRole('heading').textContent());
  expect(reached).toBeGreaterThan(0);
  await expect(card).toHaveText(new RegExp(`Best ${reached}`));
  await settle(page);
  await card.getByRole('button', { name: 'Play again' }).tap();
  await expect(card).toHaveCount(0);
  await expect(score).toHaveText('Tall tower, 0');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('basket-buddy/v1')!).games)).toEqual({ tower: reached });
  await settle(page);
  await page.getByRole('button', { name: 'Back' }).tap();
  await coins(page, 40);
});

test('game-catch: waits for a touch, follows the finger, and ends after three on the floor', async ({ page }) => {
  test.setTimeout(45_000);
  await unlock(page, 'catch', 30);
  await settle(page);
  await page.getByRole('button', { name: 'Play', exact: true }).tap();
  const canvas = page.locator('.game canvas');
  await expect(canvas).toBeVisible();
  await page.waitForTimeout(4000);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const { width, height } = page.viewportSize()!;
  await page.touchscreen.tap(width * 0.14, height * 0.85);
  // Left alone in the corner it loses soon
  const card = page.getByRole('dialog', { name: 'Catch!' });
  await expect(card).toBeVisible({ timeout: 30_000 });
  await settle(page);
  await card.getByRole('button', { name: 'Done' }).tap();
  await coins(page, 90);
});

/** With coins for everything. */
async function rich(page: Page) {
  // The app saves only when something changes
  await unlock(page, 'cat', 60);
  await coins(page, 60);
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('basket-buddy/v1')!);
    state.receipts[0].coins = 1000;
    localStorage.setItem('basket-buddy/v1', JSON.stringify(state));
  });
  await page.reload();
}
/** A finger that goes from one point to another. */
async function swipe(page: Page, from: [number, number], to: [number, number], steps = 8) {
  const touch = await page.context().newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', at?: [number, number]) =>
    touch.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [{ x: at[0], y: at[1] }] : [] });
  await send('touchStart', from);
  for (let i = 1; i <= steps; i++) await send('touchMove', [from[0] + ((to[0] - from[0]) * i) / steps, from[1] + ((to[1] - from[1]) * i) / steps]);
  await send('touchEnd');
}

test('game-chop: waits for the first cut, and ends after three got away', async ({ page }) => {
  test.setTimeout(60_000);
  await unlock(page, 'chop', 100);
  await settle(page);
  await page.getByRole('button', { name: 'Play', exact: true }).tap();
  const score = page.locator('.game h1');
  await expect(score).toHaveText('Chop chop!, 0');
  await page.waitForTimeout(3000);
  const { width, height } = page.viewportSize()!;
  // A tap cuts nothing
  await page.touchscreen.tap(width / 2, height * 0.474);
  await expect(score).toHaveText('Chop chop!, 0');
  await swipe(page, [width * 0.2, height * 0.49], [width * 0.8, height * 0.46]);
  await expect(score).toHaveText('Chop chop!, 1');
  const card = page.getByRole('dialog', { name: 'Chop chop!' });
  await expect(card).toBeVisible({ timeout: 30_000 });
  await expect(card).toHaveText(/Best 1/);
  await settle(page);
  await card.getByRole('button', { name: 'Play again' }).tap();
  await expect(score).toHaveText('Chop chop!, 0');
  await page.reload();
  await expect(score).toHaveText('Chop chop!, 0');
  await page.getByRole('button', { name: 'Back' }).tap();
  await coins(page, 20);
});

test('game-durians: throws, goes on after a cleared level, and tries again', async ({ page }) => {
  test.setTimeout(90_000);
  await rich(page);
  await prize(page, 'durians').scrollIntoViewIfNeeded();
  await unlock(page, 'durians', 150);
  await settle(page);
  await page.getByRole('button', { name: 'Play', exact: true }).tap();
  const title = page.locator('.game h1');
  await expect(title).toHaveText('Durian down!, Level 1');
  await settle(page);
  const { width, height } = page.viewportSize()!;
  const unit = Math.min(width / 390, height / 690);
  const pull = async (x: number, y: number) => {
    await swipe(page, [width / 2, height * 0.8], [width / 2 + x * unit, height * 0.8 + y * unit]);
    await page.waitForTimeout(1500);
  };
  await pull(-84, 22);
  await expect(title).toHaveText('Durian down!, Level 2');
  // Leaving keeps the level, and the line stands where it was
  await page.getByRole('button', { name: 'Back' }).tap();
  await settle(page);
  await expect(prize(page, 'durians')).toBeInViewport({ ratio: 1 });
  await page.reload();
  await prize(page, 'durians').tap();
  await expect(title).toHaveText('Durian down!, Level 2');
  await settle(page);
  const card = page.getByRole('dialog', { name: 'Durian down!' });
  for (let i = 0; i < 12 && !(await card.isVisible()); i++) await pull(84, 10);
  await expect(card).toHaveText(/Level 2.*2 durians left.*Try again.*Done/s);
  await settle(page);
  await card.getByRole('button', { name: 'Try again' }).tap();
  await expect(card).toHaveCount(0);
  await expect(title).toHaveText('Durian down!, Level 2');
});

test('test-coins: the test control adds 1000 coins that stay and can be spent', async ({ page }) => {
  await settle(page);
  const add = page.getByRole('button', { name: 'Add 1000 coins' });
  await add.tap();
  await coins(page, 1120);
  await settle(page);
  await add.tap();
  await coins(page, 2120);
  await settle(page);
  await unlock(page, 'durians', 150);
  await coins(page, 1970);
  await page.goto('/#/jar');
  await page.reload();
  await coins(page, 1970);
  await expect(add).toHaveCount(0);
});
