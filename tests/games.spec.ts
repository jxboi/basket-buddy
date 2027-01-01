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
