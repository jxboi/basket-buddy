import { expect, test, type Page } from '@playwright/test';
import { SHELF_FAKES, type ShelfFake } from '../src/fakes';

// Snapping the price labels on a shelf. The samples first, then testers with the server's fake reader on port 4174

const SERVER = 'http://localhost:4174';
const phone = (page: Page) => page.locator('.phone .screen:not(.covered)').last();
const main = (page: Page, name: string | RegExp) => page.locator('.phone').getByRole('button', { name, exact: true });
const heading = (page: Page, text: string | RegExp) => expect(page.getByRole('heading', { level: 1 })).toHaveText(text);
const field = (page: Page) => page.getByLabel('Shop and place');
const coins = (page: Page) => page.locator('.opening .coin-tag');
const earnedTag = (page: Page) => page.locator('.shelf-answer .coin-tag');
// Receipts come first in the test control, and some names are in both lists
const pretend = (page: Page, fake: ShelfFake) => page.locator('.test-control').getByRole('button', { name: SHELF_FAKES[fake], exact: true }).last().evaluate((el: HTMLElement) => el.click());
/** The app ignores the second half of a double tap. */
const tap = async (page: Page, name: string | RegExp) => {
  await page.waitForTimeout(300);
  await main(page, name).tap();
};
const start = async (page: Page, line: string) => {
  await tap(page, 'or snap a shelf');
  await field(page).fill(line);
  await tap(page, 'Next');
  await heading(page, 'Go close');
};
const sample = async (page: Page) => {
  await tap(page, 'Snap the shelf');
  await tap(page, 'Take photo');
  await expect(phone(page)).toHaveClass(/shelf-answer/, { timeout: 8_000 });
};

let problems: string[] = [];
test.beforeEach(async ({ page }) => {
  problems = [];
  page.on('pageerror', e => problems.push(e.message));
});
test.afterEach(() => expect(problems).toEqual([]));

test.describe('samples', () => {
  test.beforeEach(({ page }) => page.goto('/?test') as Promise<never>);

  test('shelf-start: the line under the big button, and one line for the shop', async ({ page }) => {
    const line = main(page, 'or snap a shelf');
    expect((await line.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await tap(page, 'or snap a shelf');
    await heading(page, 'Which shop?');
    await expect(field(page)).toBeFocused();
    await expect(main(page, 'Next')).toHaveAttribute('aria-disabled', 'true');
    // Above the keyboard of a phone, which takes about half of the screen
    const next = (await main(page, 'Next').boundingBox())!;
    expect(next.y + next.height).toBeLessThan(page.viewportSize()!.height / 2);
    // A few letters are enough to find a shop that the app knows
    await field(page).fill('fai');
    await tap(page, 'FairPrice');
    await expect(field(page)).toHaveValue('FairPrice at ');
    await field(page).fill('Giant at Suntec City');
    await field(page).press('Enter');
    await heading(page, 'Go close');
    await expect(main(page, 'Giant at Suntec City. Change the shop')).toBeVisible();
    // Two products on each of two shelves, and the shop under the button, easy to tap
    await expect(page.locator('.close-up text')).toHaveCount(4);
    const [snap, change] = [(await main(page, 'Snap the shelf').boundingBox())!, (await main(page, /Change the shop$/).boundingBox())!];
    expect(change.y).toBeGreaterThanOrEqual(snap.y + snap.height);
    expect(change.y + change.height).toBeLessThanOrEqual(page.viewportSize()!.height);
    expect(change.height).toBeGreaterThanOrEqual(44);
  });

  test('shelf-complete: a few letters are enough for the shop and the place', async ({ page }) => {
    const rows = page.getByRole('group', { name: 'Suggestions' }).getByRole('button');
    await tap(page, 'or snap a shelf');
    await expect(rows).toHaveCount(0);
    await field(page).pressSequentially('pop');
    await expect(rows).toHaveText(['Popular Bookstore']);
    await expect(page.locator('.ghost span')).toHaveText('ular Bookstore');
    await field(page).pressSequentially(' at ');
    await expect(field(page)).toHaveValue('Popular Bookstore at ');
    await expect(rows).toHaveCount(0);
    await field(page).pressSequentially('be');
    await expect(main(page, 'Bedok Mall')).toBeVisible();
    // The list and "Next" stay above the keyboard of a phone
    const next = (await main(page, 'Next').boundingBox())!;
    expect(next.y + next.height).toBeLessThan(page.viewportSize()!.height / 2);
    // The list scrolls inside itself
    await rows.last().scrollIntoViewIfNeeded();
    expect(await page.locator('.known').evaluate(el => el.scrollTop)).toBeGreaterThan(0);
    // Taking letters out fills nothing in
    await field(page).press('Backspace');
    await expect(page.locator('.ghost')).toHaveCount(0);
    await field(page).pressSequentially('edok m');
    await tap(page, 'Bedok Mall');
    await expect(field(page)).toHaveValue('Popular Bookstore at Bedok Mall');
    await expect(rows).toHaveCount(0);
    await tap(page, 'Next');
    await heading(page, 'Go close');
    await tap(page, 'Popular Bookstore at Bedok Mall. Change the shop');
    await expect(rows).toHaveCount(0);
    // The first "Next" brings the "at", and the second goes on without a place
    await field(page).fill('');
    await field(page).pressSequentially('fairp');
    await field(page).press('Enter');
    await expect(field(page)).toHaveValue('FairPrice at ');
    await field(page).press('Enter');
    await heading(page, 'Go close');
    await expect(main(page, 'FairPrice. Change the shop')).toBeVisible();
    // The same shop again stays as it is
    await tap(page, 'FairPrice. Change the shop');
    await tap(page, 'Next');
    await heading(page, 'Go close');
  });

  test('shelf-answer: what is cheaper elsewhere, the number of prices, and a coin for each', async ({ page }) => {
    await start(page, 'Giant at Suntec City');
    await sample(page);
    await expect(page.locator('.shelf-answer')).toContainText('18 prices added');
    await expect(page.locator('.shelf-answer')).toContainText('−$0.90');
    await expect(earnedTag(page)).toHaveText('+18');
    // The same answer is not earned again after a reload, because it is gone
    await tap(page, 'Close');
    await expect(coins(page)).toHaveText('138');
    // In the same visit the app does not ask for the shop again
    await tap(page, 'or snap a shelf');
    await heading(page, 'Go close');
  });

  test('shelf-again: the same shelf earns nothing, and the shop can be changed', async ({ page }) => {
    await start(page, 'Giant at Suntec City');
    for (const text of ['18 prices added', '15 prices added', 'No new prices']) {
      await sample(page);
      await expect(page.locator('.shelf-answer')).toContainText(text);
      await tap(page, 'Snap the next shelf');
      await heading(page, 'Go close');
    }
    await tap(page, 'Giant at Suntec City. Change the shop');
    await expect(field(page)).toHaveValue('Giant at Suntec City');
    await field(page).fill('Popular at Bedok Mall');
    await tap(page, 'Next');
    await sample(page);
    await expect(page.locator('.shelf-answer')).toContainText('18 prices added');
    await tap(page, 'Close');
    await expect(coins(page)).toHaveText('171');
  });

  test('shelf-hour: the app asks for the shop again after an hour', async ({ page }) => {
    await start(page, 'Giant at Suntec City');
    await tap(page, 'Close');
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem('basket-buddy/v1')!);
      state.visit.at -= 3_600_000;
      localStorage.setItem('basket-buddy/v1', JSON.stringify(state));
    });
    await page.reload();
    await tap(page, 'or snap a shelf');
    await heading(page, 'Which shop?');
    await expect(field(page)).toHaveValue('');
    await field(page).pressSequentially('gi');
    await expect(main(page, 'Giant at Suntec City')).toBeVisible();
  });

  test('shelf-leaves-no-trace: no receipt and no shop, only the coins and what was liked', async ({ page }) => {
    await start(page, 'Giant at Suntec City');
    const kept = () => page.evaluate(() => { const s = JSON.parse(localStorage.getItem('basket-buddy/v1')!); return { receipts: s.receipts.length, map: s.map, likes: s.likes.length }; });
    const before = await kept();
    await sample(page);
    await page.locator('.shelf-answer').getByRole('button', { name: /^Like/ }).first().tap();
    await expect.poll(kept).toEqual({ ...before, likes: before.likes + 1 });
    // The answer itself is gone when the app is opened again
    await page.reload();
    await heading(page, "I'll find where it's cheaper");
  });
});

test.describe('testers', () => {
  const photo = async (page: Page) => Buffer.from(await page.evaluate(async () => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 120, height: 90 });
    canvas.getContext('2d')!.fillRect(0, 0, 60, 60);
    const blob = await new Promise<Blob | null>(done => canvas.toBlob(done, 'image/jpeg'));
    return [...new Uint8Array(await blob!.arrayBuffer())];
  }));
  const snap = async (page: Page, fake: ShelfFake) => {
    await pretend(page, fake);
    await page.waitForTimeout(450);
    const picker = page.waitForEvent('filechooser');
    await main(page, 'Snap the shelf').tap();
    if (await main(page, 'OK').isVisible()) await main(page, 'OK').tap();
    await (await picker).setFiles({ name: 'photo.jpg', mimeType: 'image/jpeg', buffer: await photo(page) });
  };
  /** A shop of its own for each run, since the server remembers the prices of earlier ones. */
  const shop = () => `Shop ${Math.random().toString(36).slice(2, 8)} at Bedok Mall`;
  test.beforeEach(({ page }) => page.goto('/?try=test&test') as Promise<never>);

  test('shelf-real: the prices count, and again they do not', async ({ page }) => {
    await start(page, shop());
    await snap(page, 'shelf');
    await expect(page.locator('.shelf-answer')).toContainText('11 prices added');
    await expect(page.locator('.shelf-answer')).toContainText('SongHe Thai');
    await expect(earnedTag(page)).toHaveText('+11');
    await tap(page, 'Snap the next shelf');
    await snap(page, 'shelf');
    await expect(page.locator('.shelf-answer')).toContainText('No new prices');
    await expect(earnedTag(page)).toHaveCount(0);
    await tap(page, 'Close');
    await expect(coins(page)).toHaveText('11');
  });

  test('shelf-nothing-cheaper: the basket says how many prices were added', async ({ page }) => {
    await start(page, shop());
    await snap(page, 'shelf-none');
    await heading(page, '5 prices added');
    await expect(page.locator('.shelf-answer .receipt')).toHaveCount(0);
    // A poke makes it jump, and it lands where it was
    await page.waitForTimeout(700);
    const held = page.locator('.jump > g');
    const before = await held.boundingBox();
    await main(page, 'The basket').tap();
    await page.waitForTimeout(900);
    expect(await held.boundingBox()).toEqual(before);
  });

  test('shelf-unreadable: go a bit closer', async ({ page }) => {
    await start(page, shop());
    await snap(page, 'unread');
    await heading(page, "I can't read these labels");
    await expect(page.locator('.trouble')).toContainText('Go a bit closer');
    await expect(page.locator('.coin-tag')).toHaveCount(0);
    await tap(page, 'Try again');
    await heading(page, 'Go close');
    await snap(page, 'shelf-none');
    await heading(page, '5 prices added');
  });

  for (const [fake, title, advice] of [
    ['shelf-crowd', 'Too many labels', 'Get about 10 in the photo'], ['shelf-no-size', 'I need the size too', 'Show the size on the label'],
    ['shelf-no-price', "I can't see the price", 'Get the price sign in the photo'], ['shelf-no-name', "I can't tell what it is", 'Show the name on the label'], ['shelf-sign', "I can't read these labels", 'Go a bit closer'],
  ] as const)
    test(`${fake}: says what helps`, async ({ page }) => {
      await start(page, shop());
      await snap(page, fake);
      await heading(page, title);
      await expect(page.locator('.trouble .bubble')).toContainText(advice);
      await expect(page.locator('.coin-tag')).toHaveCount(0);
      await tap(page, 'Try again');
      await heading(page, 'Go close');
    });

  test('shelf-trouble: a broken server adds nothing', async ({ page }) => {
    await start(page, shop());
    await snap(page, 'broken');
    await heading(page, "I can't read it right now");
    // The same photo goes again, also when only the second AI was down
    await pretend(page, 'shelf-down');
    await tap(page, 'Try again');
    await expect(page.locator('.loading')).toBeVisible();
    await heading(page, "I can't read it right now");
    await pretend(page, 'shelf-none');
    await tap(page, 'Try again');
    await heading(page, '5 prices added');
  });

  test('shelf-long: long names and long places stay clear of the prices', async ({ page }) => {
    const shops = ['Blk 824 Tampines Street 81', 'Parkway Parade Shopping Centre', 'Bedok Mall'];
    const names = ['Samplebrand Retractable Gel Ink Pen 0.7mm Blue 3s', 'Samplebrand Extra Long Lasting Rechargeable Batteries 12s', 'Sample Notebook 80 sheets'];
    await page.route(`${SERVER}/shelves*`, route => route.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*' },
      json: {
        shop: 'Samplebrand Books', place: 'Jurong Point', added: 3, items: names.map((product, i) => ({ product, picture: null, price: 1990 + i })),
        prices: Object.fromEntries(names.map((name, i) => [name, { Popular: { price: 1000, day: new Date().toISOString().slice(0, 10), place: shops[i] } }])),
      },
    }));
    await start(page, 'Samplebrand Wholesale Supermarket at Jurong Point Shopping');
    await snap(page, 'shelf-long');
    await expect(page.locator('.shelf-answer .item')).toHaveCount(3);
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const rows = await page.locator('.shelf-answer .item').evaluateAll(items => items.map(item => {
      const box = (el: Element) => el.getBoundingClientRect();
      const [name, money] = [[...item.querySelectorAll('.what > span')].map(box), [...item.querySelectorAll('.money > *')].map(box)];
      return { touch: name.some(a => money.some(b => a.right > b.left && a.top < b.bottom - 1 && b.top < a.bottom - 1)), way: item.querySelector('.way')!.textContent };
    }));
    expect(rows.map(r => r.touch)).toEqual([false, false, false]);
    // The biggest saving first
    expect(rows.map(r => r.way)).toEqual(['Bedok Mall', expect.stringMatching(/^Parkway P/), expect.stringMatching(/^Blk 824 T/)]);
  });

  test('shelf-off: a server that does not read shelves shows no line for it', async ({ page }) => {
    await page.route(`${SERVER}/health`, route => route.fulfill({ json: { ok: true }, headers: { 'Access-Control-Allow-Origin': '*' } }));
    await page.evaluate(() => localStorage.removeItem('basket-buddy/shelves'));
    await page.goto('/?test');
    await heading(page, "I'll find where it's cheaper");
    await page.waitForTimeout(600);
    await expect(main(page, 'or snap a shelf')).toHaveCount(0);
    await page.goto('/?test#/shelf');
    await heading(page, "I'll find where it's cheaper");
  });
});
