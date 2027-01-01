import { expect, test, type Browser, type Page } from '@playwright/test';
import { FAKES, type Fake } from '../src/fakes';

// Real accounts of testers, with the server's fake reader and stand-in mailbox on port 4174. Its code is always 123456

const SERVER = 'http://localhost:4174';
const main = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true });
const tap = async (page: Page, name: string | RegExp) => {
  await page.waitForTimeout(300);
  await main(page, name).tap();
};
const heading = (page: Page, text: string) => expect(page.getByRole('heading', { level: 1 })).toHaveText(text);
const HELLO = "I'll find where it's cheaper";
const coins = (page: Page) => page.locator('.coin-tag');
const email = (page: Page) => page.getByRole('textbox', { name: 'Your email' });
const code = (page: Page) => page.getByRole('textbox', { name: 'The six numbers' });
const sheet = (page: Page) => page.getByRole('alertdialog');
let n = 0;
const someone = () => `mei.${Date.now()}.${process.pid}.${++n}@example.com`;

async function phone(browser: Browser, viewport: { width: number; height: number } | null) {
  const page = await (await browser.newContext({ viewport, hasTouch: true, isMobile: true, baseURL: 'http://localhost:4173' })).newPage();
  await openApp(page);
  return page;
}
async function openApp(page: Page) {
  const known = page.waitForResponse(`${SERVER}/health`);
  await page.goto('/?try=test&test');
  await known;
}
async function send(page: Page, fake: Fake) {
  await page.locator('.test-control').getByRole('button', { name: FAKES[fake], exact: true }).tap();
  await page.waitForTimeout(420);
  const picker = page.waitForEvent('filechooser');
  await main(page, 'Snap my receipt').tap();
  if (await main(page, 'OK').isVisible()) await main(page, 'OK').tap();
  if (await main(page, 'Pick from my photos').isVisible()) await main(page, 'Pick from my photos').tap();
  const buffer = Buffer.from(await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 40;
    return c.toDataURL('image/png').split(',')[1]!;
  }), 'base64');
  await (await picker).setFiles({ name: 'photo.png', mimeType: 'image/png', buffer });
  await expect(page.locator('.items')).toBeVisible({ timeout: 12_000 });
  await page.evaluate(() => scrollTo(0, 0)); // The test control is below the app
  await tap(page, 'Done');
}
async function signIn(page: Page, address: string) {
  await email(page).fill(address);
  await tap(page, 'Send me a code');
  await heading(page, 'Check your email');
  await code(page).fill('123456');
}
async function fromMenu(page: Page, address: string) {
  await page.goto('/?test#/profile/me');
  await tap(page, 'Sign in');
  await signIn(page, address);
  await heading(page, 'Shops I visited');
}
const settled = (page: Page) => page.waitForTimeout(1300);

test('account: sign up after the first receipt, sign out, and sign in on another phone', async ({ page, browser }) => {
  const mei = someone();
  await openApp(page);
  await send(page, 'fairprice');
  await heading(page, 'Keep your receipts');
  await tap(page, 'Terms and privacy');
  await expect(page.getByText('Your email, your receipts, coins and likes')).toBeInViewport({ ratio: 1 });
  await expect(page.getByText('nothing says whose receipt')).toBeInViewport({ ratio: 1 });
  await tap(page, 'Back');
  await signIn(page, mei);
  await heading(page, 'Your receipts are safe now');
  const had = await coins(page).innerText();
  expect(Number(had)).toBeGreaterThan(0);
  await settled(page);

  const other = await phone(browser, page.viewportSize());
  await fromMenu(other, mei);
  await expect(coins(other)).toHaveText(had);
  await expect(other.locator('.map .shop:not(.away)')).toHaveCount(1);

  await page.goto('/?test#/profile/me');
  await tap(page, 'Sign out');
  await expect(sheet(page)).toContainText(`Your receipts are safe with ${mei}`);
  await expect(sheet(page).getByRole('button', { name: 'Stay' })).toBeInViewport({ ratio: 1 });
  await sheet(page).getByRole('button', { name: 'Sign out' }).tap();
  await heading(page, HELLO);
  await expect(coins(page)).toHaveText('0');
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toContain(mei);

  // A receipt of somebody without an account comes along, and what the account had is back
  await send(page, 'fairprice');
  await signIn(page, mei);
  await heading(page, 'Welcome back!');
  await expect(coins(page)).toHaveText(had);
  await other.context().close();
});

test('account: what changes on one phone shows on the other, and deleting takes all of it', async ({ page, browser }) => {
  const mei = someone();
  await openApp(page);
  await fromMenu(page, mei);
  const other = await phone(browser, page.viewportSize());
  await fromMenu(other, mei);
  await page.goto('/?test#/');
  await send(page, 'fairprice');
  await heading(page, HELLO);
  const had = await coins(page).innerText();
  await settled(page);
  await other.reload();
  await expect(coins(other)).toHaveText(had);

  await other.goto('/?test#/profile/me');
  await tap(other, 'Delete account');
  await sheet(other).getByRole('button', { name: 'Delete' }).tap();
  await heading(other, HELLO);
  await expect(coins(other)).toHaveText('0');
  // What is on the first phone stays there, and it is no longer signed in
  await page.goto('/?test#/profile/me');
  await page.reload();
  await expect(main(page, 'Sign in')).toBeVisible();
  await expect(coins(page)).toHaveText(had);
  await fromMenu(other, mei);
  await expect(coins(other)).toHaveText('0');
  await other.context().close();
});

test('account: a wrong code, no server, and nothing lost', async ({ page }) => {
  await openApp(page);
  await page.goto('/?test#/profile/me');
  await tap(page, 'Sign in');
  await page.route(`${SERVER}/account/code`, route => route.abort());
  await email(page).fill(someone());
  await tap(page, 'Send me a code');
  await expect(page.getByText("I can't send it right now")).toBeInViewport({ ratio: 1 });
  await page.unroute(`${SERVER}/account/code`);
  await tap(page, 'Send me a code');
  await code(page).fill('000000');
  await expect(page.getByText("That's not it. Try again")).toBeVisible();
  await expect(code(page)).toHaveValue('');
  await tap(page, 'Send it again');
  await expect(main(page, 'Sent')).toBeVisible();
  await code(page).fill('123456');
  await heading(page, 'Shops I visited');
  await page.goto('/?test#/');
  await page.route(`${SERVER}/account*`, route => route.abort());
  await send(page, 'fairprice');
  await heading(page, HELLO);
  const had = await coins(page).innerText();
  for (const [open, button] of [['Sign out', 'Sign out'], ['Delete account', 'Delete']] as const) {
    await page.goto('/?test#/profile/me');
    await tap(page, open);
    await sheet(page).getByRole('button', { name: button }).tap();
    await expect(sheet(page)).toContainText(/I can't (sign you out|delete it) right now/);
    await page.keyboard.press('Escape');
    await expect(coins(page)).toHaveText(had);
  }
  // The storage of the phone is lost, but not the account
  await page.unroute(`${SERVER}/account*`);
  await page.reload();
  await settled(page);
  await page.evaluate(() => localStorage.removeItem('basket-buddy/tester/v1'));
  await page.reload();
  await expect(coins(page)).toHaveText(had);
});

test('account: without a mailbox nobody is offered one', async ({ page }) => {
  await page.route(`${SERVER}/health`, route => route.fulfill({ json: { ok: true }, headers: { 'Access-Control-Allow-Origin': '*' } }));
  await openApp(page);
  await send(page, 'fairprice');
  await heading(page, HELLO);
  await page.goto('/?test#/sign-in');
  await heading(page, HELLO);
  await page.goto('/?test#/profile/me');
  await expect(page.locator('.menu button')).toHaveText(['Pick your animal']);
});

test('account: a slow server, and somebody who changes their mind', async ({ page }) => {
  test.slow();
  const mei = someone();
  await openApp(page);
  await send(page, 'fairprice');
  await email(page).fill(mei);
  await tap(page, 'Terms and privacy');
  await tap(page, 'Back');
  await expect(email(page)).toHaveValue(mei); // What was typed is still there
  await signIn(page, mei);
  await heading(page, 'Your receipts are safe now');
  const had = await coins(page).innerText();
  await settled(page);
  await page.route(`${SERVER}/account`, async route => {
    await new Promise(done => setTimeout(done, 1500));
    await route.continue().catch(() => {});
  });
  // "Stay" stops a sign-out that is on its way
  await page.goto('/?test#/profile/me');
  await tap(page, 'Sign out');
  await sheet(page).getByRole('button', { name: 'Sign out' }).tap();
  await expect(sheet(page).getByRole('button', { name: 'Sign out' })).toHaveAttribute('aria-disabled', 'true');
  await sheet(page).getByRole('button', { name: 'Stay' }).tap();
  await page.waitForTimeout(2500);
  await expect(coins(page)).toHaveText(had);
  // A name given in another tab meanwhile reaches the account too
  const tab = await page.context().newPage();
  await tab.goto('/?test#/profile/rename/fairprice');
  await tab.getByRole('textbox').fill('Near home');
  await page.bringToFront();
  await tap(page, /Animals and account/);
  await tap(page, 'Sign out');
  await sheet(page).getByRole('button', { name: 'Sign out' }).tap();
  await tab.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(HELLO, { timeout: 15_000 }); // Each of its requests takes 1.5 seconds
  await page.unroute(`${SERVER}/account`);
  await tab.close();
  await fromMenu(page, mei);
  await expect(page.locator('.map')).toContainText('Near home');
  // A deletion cannot be called back, so the sheet waits for it
  await page.route(`${SERVER}/account`, async route => {
    await new Promise(done => setTimeout(done, 1500));
    await route.continue().catch(() => {});
  });
  await tap(page, /Animals and account/);
  await tap(page, 'Delete account');
  await sheet(page).getByRole('button', { name: 'Delete' }).tap();
  await sheet(page).getByRole('button', { name: 'Keep it' }).dispatchEvent('click');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await expect(sheet(page)).toBeVisible();
  await heading(page, HELLO);
  await expect(coins(page)).toHaveText('0');
});
