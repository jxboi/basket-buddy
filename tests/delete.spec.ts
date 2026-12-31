import { expect, test, type Page } from '@playwright/test';

// Deleting one saved receipt, by touch. See docs/open-a-receipt.md

const heading = (page: Page, text: string | RegExp) => expect(page.locator('.screen:not(.covered)').getByRole('heading', { level: 1 })).toHaveText(text);
const main = (page: Page, name: string | RegExp) => page.locator('.phone').getByRole('button', { name, exact: true });
const sheet = (page: Page) => page.getByRole('alertdialog');
const saved = (page: Page) => page.locator('.receipt-days [data-receipt]');
const shopOf = (page: Page, id: string) => page.locator(`.map .shop:not(.away)[data-shop="${id}"]`);
/** The app ignores the second half of a double tap. */
const tap = async (page: Page, name: string | RegExp) => {
  await page.waitForTimeout(300);
  await main(page, name).tap();
};
async function remove(page: Page) {
  await tap(page, 'Delete receipt');
  await expect(sheet(page)).toBeVisible();
  await tap(page, 'Delete');
  await expect(sheet(page)).toHaveCount(0);
}
async function send(page: Page, name: string) {
  await page.locator('.test-control').getByRole('button', { name }).tap();
  for (const button of ['Take photo', 'Skip to the result']) await tap(page, button);
  await expect(page.locator('.items')).toBeVisible();
}

let problems: string[] = [];
test.beforeEach(async ({ page }) => {
  problems = [];
  page.on('console', m => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', e => problems.push(e.message));
  await page.goto('/?test#/profile/receipts');
});
test.afterEach(() => expect(problems).toEqual([]));

test('delete-receipt: the app asks first, and five ways keep it', async ({ page }) => {
  await page.waitForTimeout(300);
  await saved(page).nth(1).tap();
  await heading(page, 'Giant, 17 Dec');
  const bin = main(page, 'Delete receipt');
  const [box, arrow] = [(await bin.boundingBox())!, (await main(page, 'Back').boundingBox())!];
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  expect(box.y).toBe(arrow.y);
  expect(page.viewportSize()!.width - box.x - box.width).toBeCloseTo(arrow.x, 0);
  for (const keep of [
    () => tap(page, 'Keep it'), () => page.touchscreen.tap(160, 60), () => page.goBack(), () => page.keyboard.press('Escape'),
    async () => { await page.reload(); await expect(sheet(page)).toBeVisible(); await tap(page, 'Keep it'); },
  ]) {
    await tap(page, 'Delete receipt');
    await expect(sheet(page)).toHaveAccessibleName('Delete this receipt? You keep your coins');
    await expect(sheet(page)).toHaveText('Delete this receipt?You keep your coinsKeep itDelete');
    await expect(sheet(page)).toBeFocused();
    await page.waitForTimeout(300);
    await keep();
    await expect(sheet(page)).toHaveCount(0);
    await heading(page, 'Giant, 17 Dec');
    await expect(bin).toBeFocused();
  }
  await tap(page, 'Back');
  await expect(saved(page)).toHaveCount(8);
});

test('delete-receipt: gone from My receipts for good, and the coins and likes stay', async ({ page }) => {
  await page.waitForTimeout(300);
  await saved(page).nth(1).tap();
  await page.locator('.item').first().tap();
  await remove(page);
  await heading(page, 'My receipts');
  await expect(saved(page)).toHaveCount(7);
  await expect(page.locator('.receipt-days')).not.toContainText('17 Dec');
  await expect(page.locator('.coin-tag')).toHaveText('120');
  // The phone's own forward button does not bring it back
  await page.goForward();
  await heading(page, 'My receipts');
  await page.reload();
  await expect(saved(page)).toHaveCount(7);
  await tap(page, 'Likes');
  await expect(page.locator('.liked button')).toHaveCount(1);
});

test('delete-receipt: one of two leaves the page of the shop there, and the last one leads to the map', async ({ page }) => {
  await page.goto('/?test#/profile');
  await page.waitForTimeout(400);
  await shopOf(page, 'giant').tap();
  await page.waitForTimeout(300);
  await page.locator('.hung').first().tap();
  await heading(page, 'Giant, 17 Dec');
  await remove(page);
  await heading(page, 'Giant');
  await expect(page.locator('.hung')).toHaveText(['15 Nov$16.05']);
  await page.reload();
  await page.waitForTimeout(300);
  // The page stays under the one that is left
  await page.locator('.hung').tap();
  await tap(page, 'Back');
  await heading(page, 'Giant');
  await expect(page.locator('.hung')).toBeFocused();
  await page.waitForTimeout(300);
  await page.locator('.hung').tap();
  await remove(page);
  await heading(page, 'Shops I visited');
  await expect(shopOf(page, 'giant')).toHaveCount(0);
  await expect(page.locator('.coin-tag')).toHaveText('120');
  // Back leaves the profile, and not into a page that is gone
  await tap(page, 'Back');
  await expect(page.locator('.opening')).toBeVisible();
});

test('delete-receipt: the only one takes its shop off the map until the next receipt', async ({ page }) => {
  await page.goto('/?test#/profile');
  await page.waitForTimeout(400);
  await shopOf(page, 'coldstorage').tap();
  await heading(page, 'Cold Storage, 29 Nov');
  await remove(page);
  await heading(page, 'Shops I visited');
  await expect(page.locator('.map .shop:not(.away)')).toHaveText(['FairPrice', 'Sheng Siong', 'Giant']);
  await tap(page, 'Options');
  await expect(main(page, 'More shops')).toHaveCount(0);
  await send(page, 'Cold Storage');
  await expect(page.locator('.items .coin-tag')).toHaveText('+12');
  await page.goto('/?test#/profile');
  await expect(shopOf(page, 'coldstorage')).toBeVisible();
});

test('delete-receipt: snapped again it is saved, and earns nothing', async ({ page }) => {
  await send(page, 'Giant');
  await expect(page.locator('.items .coin-tag')).toHaveText('+47');
  await page.goto('/?test#/profile/receipts');
  await page.waitForTimeout(300);
  await saved(page).first().tap();
  await remove(page);
  await expect(saved(page)).toHaveCount(8);
  await expect(page.locator('.coin-tag')).toHaveText('167');
  // Its list was open before, and does not save it again
  await page.goBack();
  await page.goto('/?test#/items');
  await expect(page.locator('.opening')).toBeVisible();
  await send(page, 'Giant');
  await expect(page.locator('.items .item')).toHaveCount(13);
  await expect(page.locator('.items .coin-tag')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.items .coin-tag')).toHaveCount(0);
  await page.goto('/?test#/profile/receipts');
  await expect(saved(page)).toHaveCount(9);
  await expect(page.locator('.coin-tag')).toHaveText('167');
});

test('delete-receipt: another tab does not bring it back', async ({ page, context }) => {
  await send(page, 'Giant');
  const other = await context.newPage();
  await other.goto('/?test#/profile/receipts');
  await other.waitForTimeout(300);
  await saved(other).first().tap();
  await remove(other);
  await expect(page.locator('.opening')).toBeVisible();
  await page.goto('/?test#/items');
  await expect(page.locator('.opening')).toBeVisible();
  await page.goto('/?test#/profile/receipts');
  await expect(saved(page)).toHaveCount(8);
  await expect(page.locator('.coin-tag')).toHaveText('167');
});

test('delete-receipt: quick double taps, the keyboard and an old link', async ({ page }) => {
  await page.goto('/?test#/receipt/sample-2026-12-06');
  await heading(page, 'FairPrice, 6 Dec');
  await page.waitForTimeout(300);
  const bin = (await main(page, 'Delete receipt').boundingBox())!;
  for (let i = 0; i < 2; i++) await page.touchscreen.tap(bin.x + 20, bin.y + 20);
  await expect(sheet(page)).toBeVisible();
  await page.waitForTimeout(300);
  await page.keyboard.press('Tab');
  await expect(main(page, 'Keep it')).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await heading(page, '120 coins');
  await page.goto('/?test#/profile/receipts');
  await page.waitForTimeout(300);
  await saved(page).first().tap();
  await tap(page, 'Delete receipt');
  await page.waitForTimeout(300);
  const yes = (await main(page, 'Delete').boundingBox())!;
  for (let i = 0; i < 2; i++) await page.touchscreen.tap(yes.x + 90, yes.y + 20);
  await heading(page, 'My receipts');
  await expect(saved(page)).toHaveCount(6);
});
