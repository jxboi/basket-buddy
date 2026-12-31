import { expect, test, type Page } from '@playwright/test';

// Giving a visited shop another name, by touch. See docs/shops-i-visited.md

const phone = (page: Page) => page.locator('.phone');
const main = (page: Page, name: string | RegExp) => phone(page).getByRole('button', { name, exact: true });
const sheet = (page: Page) => page.getByRole('dialog', { name: 'Rename this shop' });
const field = (page: Page) => page.getByRole('textbox', { name: 'Name of the shop' });
const shopOf = (page: Page, id: string) => page.locator(`.map .shop:not(.away)[data-shop="${id}"]`);
const onMap = (page: Page) => page.locator('.map .shop:not(.away)');
/** The app ignores the second half of a double tap. */
const tap = async (page: Page, name: string | RegExp) => {
  await page.waitForTimeout(300);
  await main(page, name).tap();
};
const tapShop = async (page: Page, id: string) => {
  await page.waitForTimeout(400);
  await shopOf(page, id).tap();
};
async function start(page: Page) {
  await tap(page, 'Options');
  await tap(page, 'Rename a shop');
  await expect(page.locator('.pencil')).toHaveCount(await onMap(page).count());
}
async function rename(page: Page, id: string, name: string) {
  await tapShop(page, id);
  await field(page).fill(name);
  await tap(page, 'Save');
  await expect(sheet(page)).toHaveCount(0);
}
/** Puts the keyboard of a phone up, which leaves only the top of the page in view. */
const keyboard = (page: Page, height: number) => page.evaluate(height => {
  const view = window.visualViewport!;
  Object.defineProperty(view, 'height', { configurable: true, get: () => innerHeight - height });
  view.dispatchEvent(new Event('resize'));
}, height);

let problems: string[] = [];
test.beforeEach(async ({ page }) => {
  problems = [];
  page.on('console', m => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', e => problems.push(e.message));
  await page.goto('/?test#/profile');
});
test.afterEach(() => expect(problems).toEqual([]));

test('rename-shop: several shops from the plus menu, until "Done"', async ({ page }) => {
  await start(page);
  await tapShop(page, 'giant');
  await expect(sheet(page)).toBeVisible();
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toHaveValue('Giant');
  expect(await field(page).evaluate((el: HTMLInputElement) => el.value.slice(el.selectionStart!, el.selectionEnd!))).toBe('Giant');
  await expect(page.locator('.printed')).toHaveCount(0);
  await page.keyboard.type('  Near office ');
  await page.waitForTimeout(300);
  await page.keyboard.press('Enter');
  await expect(sheet(page)).toHaveCount(0);
  await expect(shopOf(page, 'giant')).toBeFocused();
  // The keys of the phone bring no box around the shop
  await expect(shopOf(page, 'giant')).toHaveCSS('outline-style', 'none');
  await expect(shopOf(page, 'giant')).toHaveAccessibleName('Rename Near office');
  await expect(page.locator('.pencil')).toHaveCount(4);
  await rename(page, 'fairprice', 'Corner (big one)');
  await tap(page, 'Done');
  await expect(page.locator('.pencil')).toHaveCount(0);
  // Brackets that somebody typed stay, and the drawing too
  await expect(onMap(page)).toHaveText([/^Corner \(big one\) ?$/, 'Sheng Siong', /^Near office ?$/, 'Cold Storage']);
  await expect(shopOf(page, 'giant').locator('path[fill="#8FDDB4"]').first()).toBeVisible();
  await page.reload();
  await expect(shopOf(page, 'giant')).toHaveText(/^Near office ?$/);
  // Without the pencils a tap opens its receipts, as before
  await tapShop(page, 'giant');
  await expect(page.locator('.shop-receipts h1')).toHaveText(/^Near office ?$/);
});

test('rename-shop: the printed name is a tap away, and only after a change', async ({ page }) => {
  await start(page);
  await rename(page, 'giant', 'Near office');
  await tapShop(page, 'giant');
  await tap(page, 'On the receipt: Giant');
  await expect(field(page)).toHaveValue('Giant');
  await expect(field(page)).toBeFocused();
  await tap(page, 'Rename this shop. Close');
  await expect(shopOf(page, 'giant')).toHaveText(/Near office/);
  await tapShop(page, 'giant');
  await tap(page, 'On the receipt: Giant');
  await tap(page, 'Save');
  await expect(shopOf(page, 'giant')).toHaveText(/Giant/);
  await tapShop(page, 'giant');
  await expect(sheet(page)).toBeVisible();
  await expect(page.locator('.printed')).toHaveCount(0);
});

test('rename-shop: no empty name, none that is taken, and 40 letters at most', async ({ page }) => {
  await start(page);
  await tapShop(page, 'giant');
  const save = main(page, 'Save');
  await field(page).fill('   ');
  await expect(save).toHaveAttribute('aria-disabled', 'true');
  await page.waitForTimeout(300);
  await save.tap({ force: true });
  await page.keyboard.press('Enter');
  await expect(sheet(page)).toBeVisible();
  const taken = page.getByRole('alert');
  for (const name of [' fairPRICE', 'Don Don Donki']) {
    await field(page).fill(name);
    await expect(taken).toHaveText('');
    await save.tap();
    await expect(taken).toHaveText('You already have a shop with this name');
    await expect(field(page)).toBeFocused();
  }
  await field(page).fill('');
  await page.keyboard.type('x'.repeat(45));
  await expect(field(page)).toHaveValue('x'.repeat(40));
});

test('rename-shop: five ways close the sheet and change nothing', async ({ page }) => {
  await start(page);
  for (const close of [
    () => tap(page, 'Rename this shop. Close'), () => page.touchscreen.tap(160, 60), () => page.goBack(), () => page.keyboard.press('Escape'),
    async () => { await page.reload(); await expect(sheet(page)).toBeVisible(); await tap(page, 'Rename this shop. Close'); },
  ]) {
    await tapShop(page, 'giant');
    await field(page).fill('Near office');
    await page.waitForTimeout(400);
    await close();
    await expect(sheet(page)).toHaveCount(0);
    await expect(page.locator('.pencil')).toHaveCount(4);
    await expect(shopOf(page, 'giant')).toHaveText('Rename Giant');
  }
  // The pencils end the same way, and then the profile is there
  await page.keyboard.press('Escape');
  await expect(page.locator('.pencil')).toHaveCount(0);
  await expect(main(page, 'Options')).toBeVisible();
});

test('rename-shop: the name is everywhere, also in prices', async ({ page }) => {
  await start(page);
  await rename(page, 'shengsiong', 'The shop with a really very long name 24');
  await tap(page, 'Done');
  await tap(page, 'Receipts');
  await expect(page.locator('.receipt-days')).toContainText('The shop with a really very long name 24');
  await expect(page.locator('.receipt-days')).not.toContainText('Sheng Siong');
  await page.waitForTimeout(300);
  await page.locator('[data-receipt]').first().tap();
  const first = page.locator('.opened .item').first();
  await expect(first).toContainText('at The shop with a really very long name 24');
  await expect(first).toHaveAccessibleName(/less at The shop with a really very long name 24$/);
  // Nothing runs into the name of the item or off the paper
  // Once it hangs still: it unrolls a little past its size first
  await page.waitForTimeout(500);
  for (const item of await page.locator('.opened .item').all()) {
    const [row, name, money] = await Promise.all(['.pic', '.bought', '.money'].map(part => item.locator(part).boundingBox()));
    const right = (await item.boundingBox())!;
    expect(row!.x + row!.width).toBeLessThanOrEqual(name!.x + 1);
    expect(money!.x + money!.width).toBeLessThanOrEqual(right.x + right.width + 1);
    const words = await item.locator('.what > span').evaluateAll(els => Math.max(...els.map(el => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().right; })));
    const where = (await item.locator('.where').boundingBox())!;
    const second = await item.locator('.what > span').last().evaluate(el => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().right; });
    expect(second).toBeLessThanOrEqual(where.x + 1);
    expect(words).toBeLessThanOrEqual(right.x + right.width);
  }
  await first.tap();
  await tap(page, 'Back');
  await tap(page, 'Likes');
  await expect(page.locator('.liked')).toContainText('at The shop with a really very long name 24');
  // The paper receipt in the camera keeps what is printed on it
  await page.locator('.test-control').getByRole('button', { name: 'Sheng Siong, 3 items' }).tap();
  await expect(page.locator('.camera')).toContainText('Sheng Siong');
});

test('rename-shop: off the map it keeps the name, and without a receipt it loses it', async ({ page }) => {
  await start(page);
  await rename(page, 'coldstorage', 'Near office');
  await tap(page, 'Done');
  await tap(page, 'Options');
  await tap(page, 'Remove a shop');
  await tap(page, 'Remove Near office');
  await tap(page, 'Done');
  await tap(page, 'Options');
  await tap(page, 'More shops');
  await tap(page, 'Near office. Put it back on the map');
  await tapShop(page, 'coldstorage');
  await expect(page.locator('.opened h1')).toHaveText('Near office, 29 Nov');
  await tap(page, 'Delete receipt');
  await tap(page, 'Delete');
  await page.locator('.test-control').getByRole('button', { name: 'Cold Storage' }).tap();
  for (const button of ['Take photo', 'Skip to the result']) await tap(page, button);
  await expect(page.locator('.items')).toBeVisible();
  await page.goto('/?test#/profile');
  await expect(shopOf(page, 'coldstorage')).toHaveText('Cold Storage');
});

test('rename-shop: the field and "Save" stay above the keyboard', async ({ page }) => {
  await start(page);
  await rename(page, 'giant', 'Near office');
  await tapShop(page, 'giant');
  await expect(field(page)).toBeFocused();
  const { height } = page.viewportSize()!;
  // The largest that phones of these sizes have, with its row of buttons
  const keys = height > 700 ? 380 : 304;
  await keyboard(page, keys);
  await field(page).fill('FairPrice');
  await page.waitForTimeout(400);
  await main(page, 'Save').tap();
  await expect(page.getByRole('alert')).toBeVisible();
  const [box, save] = [(await field(page).boundingBox())!, (await main(page, 'Save').boundingBox())!];
  expect(save.y + save.height).toBeLessThanOrEqual(height - keys);
  expect(save.y + save.height).toBeGreaterThan(height - keys - 40);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(Math.min(box.height, save.height)).toBeGreaterThanOrEqual(44);
  // The keyboard goes, and the sheet comes down again
  await keyboard(page, 0);
  await expect.poll(async () => Math.round((await sheet(page).boundingBox())!.height - (await main(page, 'Save').boundingBox())!.y - save.height + (await sheet(page).boundingBox())!.y)).toBeLessThan(40);
});

test('rename-shop: a quick double tap on a shop opens one sheet, and pencils do not stop a drag', async ({ page }) => {
  await start(page);
  await page.waitForTimeout(400);
  const box = (await shopOf(page, 'giant').boundingBox())!;
  for (let i = 0; i < 2; i++) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await expect(sheet(page)).toBeVisible();
  await page.goBack();
  await expect(sheet(page)).toHaveCount(0);
  await expect(page.locator('.pencil')).toHaveCount(4);
  await shopOf(page, 'giant').focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await shopOf(page, 'giant').boundingBox())!.x).toBeGreaterThan(box.x + 5);
});
