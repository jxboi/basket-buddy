import { expect, test, type Page } from '@playwright/test';
import { HELLO } from './hello';
import { SHELF_FAKES, type ShelfFake } from '../src/fakes';

// Snapping the price labels on a shelf. The samples first, then testers with the server's fake reader on port 4174

const SERVER = 'http://localhost:4174';
const phone = (page: Page) => page.locator('.phone .screen:not(.covered)').last();
const main = (page: Page, name: string | RegExp) => page.locator('.phone').getByRole('button', { name, exact: true });
const heading = (page: Page, text: string | RegExp) => expect(page.getByRole('heading', { level: 1 })).toHaveText(text);
const field = (page: Page) => page.getByLabel('Shop and place');
const coins = (page: Page) => page.locator('.opening .coin-tag');
const earnedTag = (page: Page) => page.locator('.shelf-answer .coin-tag');
const addedPrices = (page: Page, text: string) => expect(phone(page).locator('.total > .added')).toHaveText(text, { timeout: 8_000 });
// Receipts come first in the test control, and some names are in both lists
const pretend = (page: Page, fake: ShelfFake) => page.locator('.test-control').getByRole('button', { name: SHELF_FAKES[fake], exact: true }).last().evaluate((el: HTMLElement) => el.click());
/** The app ignores the second half of a double tap. */
const tap = async (page: Page, name: string | RegExp) => {
  await page.waitForTimeout(300);
  await main(page, name).tap();
};
const phoneScreen = (page: Page, name: RegExp) => expect(phone(page)).toHaveClass(name, { timeout: 8_000 });
const question = (page: Page, text: string) => expect(phone(page).getByRole('heading', { level: 2 })).toHaveText(text);
/** Types the shop while the photo is read. */
const say = async (page: Page, line: string) => {
  await question(page, 'Which shop?');
  await field(page).fill(line);
  await tap(page, 'Next');
};
const first = async (page: Page, line: string) => {
  await nextOne(page, 'or snap a shelf');
  await say(page, line);
  await phoneScreen(page, /shelf-answer/);
};
const nextOne = async (page: Page, button = 'Snap the next shelf') => {
  await tap(page, button);
  await tap(page, 'Take photo');
};
const upperHalf = async (page: Page) => {
  const next = (await main(page, 'Next').boundingBox())!;
  expect(next.y + next.height).toBeLessThan(page.viewportSize()!.height / 2);
};
/** Another day, or after a long break in the same shop. */
const anHourLater = async (page: Page, key: string) => {
  await page.evaluate(key => {
    const state = JSON.parse(localStorage.getItem(key)!);
    state.visit.at -= 3_600_000;
    localStorage.setItem(key, JSON.stringify(state));
  }, key);
  await page.reload();
};

let problems: string[] = [];
test.beforeEach(async ({ page }) => {
  problems = [];
  page.on('pageerror', e => problems.push(e.message));
});
test.afterEach(() => expect(problems).toEqual([]));

test.describe('samples', () => {
  test.beforeEach(({ page }) => page.goto('/?test') as Promise<never>);

  test('shelf-start: the camera first, and only then the shop', async ({ page }) => {
    const line = main(page, 'or snap a shelf');
    expect((await line.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await tap(page, 'or snap a shelf');
    // Closing the camera leads back
    await tap(page, 'Close camera');
    await heading(page, HELLO);
    await nextOne(page, 'or snap a shelf');
    await question(page, 'Which shop?');
    await expect(field(page)).toBeFocused();
    await expect(main(page, 'Next')).toHaveAttribute('aria-disabled', 'true');
    // The answer waits for as long as it takes
    await page.waitForTimeout(3_000);
    await question(page, 'Which shop?');
    await field(page).fill('Giant at Suntec City');
    await field(page).press('Enter');
    await expect(main(page, 'Giant at Suntec City. Change the shop')).toBeVisible();
    await phoneScreen(page, /shelf-answer/);
    await tap(page, 'Snap the next shelf');
    await tap(page, 'Close camera');
    await heading(page, HELLO);
    // An address of an earlier version
    await page.goto('/?test#/shelf');
    await heading(page, HELLO);
  });

  test('shelf-complete: a few letters are enough for the shop, and a tap on the place is the end', async ({ page }) => {
    const rows = page.getByRole('group', { name: 'Suggestions' }).getByRole('button');
    await nextOne(page, 'or snap a shelf');
    await question(page, 'Which shop?');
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
    await upperHalf(page);
    // The list scrolls inside itself
    await rows.last().scrollIntoViewIfNeeded();
    expect(await page.locator('.known').evaluate(el => el.scrollTop)).toBeGreaterThan(0);
    // Taking letters out fills nothing in
    await field(page).press('Backspace');
    await expect(page.locator('.ghost')).toHaveCount(0);
    await field(page).pressSequentially('edok m');
    await tap(page, 'Bedok Mall');
    await expect(main(page, 'Popular Bookstore at Bedok Mall. Change the shop')).toBeVisible();
    await phoneScreen(page, /shelf-answer/);
  });

  test('shelf-fairprice: needs no place, and Finest does', async ({ page }) => {
    await nextOne(page, 'or snap a shelf');
    await question(page, 'Which shop?');
    await field(page).pressSequentially('fairprice f');
    await tap(page, 'FairPrice Finest');
    await expect(field(page)).toHaveValue('FairPrice Finest at ');
    await field(page).fill('');
    await field(page).pressSequentially('fai');
    await tap(page, 'FairPrice');
    await expect(main(page, 'FairPrice. Change the shop')).toBeVisible();
    await phoneScreen(page, /shelf-answer/);
  });

  test('shelf-answer: what is cheaper elsewhere, the number of prices, and a coin for each', async ({ page }) => {
    await first(page, 'Giant at Suntec City');
    await addedPrices(page, '18 prices added');
    await expect(page.locator('.shelf-answer')).toContainText('−$0.90');
    await expect(earnedTag(page)).toHaveText('+18');
    const list = phone(page).getByRole('list', { name: 'Shelf items' });
    await expect(list.getByRole('button')).toHaveCount(18);
    await expect(phone(page).locator('.shelf-count')).toHaveText('18 items');
    await expect(list.locator('.shelf-added')).toHaveCount(0);
    const next = main(page, 'Snap the next shelf');
    await page.waitForTimeout(550);
    const position = await next.boundingBox();
    expect(position!.y + position!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
    expect(await list.evaluate(el => {
      el.scrollTop = el.scrollHeight;
      return el.scrollTop;
    })).toBeGreaterThan(0);
    expect(await next.boundingBox()).toEqual(position);
    await tap(page, 'Close');
    await expect(coins(page)).toHaveText('138');
  });

  test('shelf-again: the same visit asks nothing, and the shop can be changed during the walk', async ({ page }) => {
    await first(page, 'Giant at Suntec City');
    for (const text of ['15 prices added', 'No new prices']) {
      await nextOne(page);
      await expect(main(page, 'Giant at Suntec City. Change the shop')).toBeVisible();
      await expect(phone(page).getByRole('heading', { level: 2 })).toHaveCount(0);
      await expect(page.locator('.shelf-answer')).toContainText(text, { timeout: 8_000 });
    }
    await nextOne(page);
    await tap(page, 'Giant at Suntec City. Change the shop');
    await expect(field(page)).toBeFocused();
    await expect(field(page)).toHaveValue('Giant at Suntec City');
    await expect(page.getByRole('group', { name: 'Suggestions' })).toHaveCount(0);
    await field(page).fill('Popular at Bedok Mall');
    await tap(page, 'Next');
    await expect(page.locator('.shelf-answer')).toContainText('prices added', { timeout: 8_000 });
  });

  test('shelf-hour: another day takes one tap', async ({ page }) => {
    await first(page, 'Giant at Suntec City');
    await anHourLater(page, 'basket-buddy/v1');
    await nextOne(page, 'or snap a shelf');
    await question(page, 'Still at Giant, Suntec City?');
    await page.waitForTimeout(2_500);
    await question(page, 'Still at Giant, Suntec City?');
    await tap(page, 'Yes');
    await expect(page.locator('.shelf-answer')).toContainText('15 prices added', { timeout: 8_000 });
    await anHourLater(page, 'basket-buddy/v1');
    await nextOne(page, 'or snap a shelf');
    await tap(page, 'Change');
    await expect(field(page)).toHaveValue('Giant at Suntec City');
    // Leaving keeps nothing
    await tap(page, 'Close');
    await heading(page, HELLO);
  });

  test('shelf-leaves-no-trace: no receipt and no shop, only the coins and what was liked', async ({ page }) => {
    const kept = () => page.evaluate(() => { const s = JSON.parse(localStorage.getItem('basket-buddy/v1')!); return { receipts: s.receipts.length, map: s.map, likes: s.likes.length }; });
    await first(page, 'Giant at Suntec City');
    const before = await kept();
    await page.locator('.shelf-answer').getByRole('button', { name: /^Like/ }).first().tap();
    await expect.poll(kept).toEqual({ ...before, likes: before.likes + 1 });
    expect(before).toMatchObject({ receipts: 8, map: ['fairprice', 'shengsiong', 'giant', 'coldstorage'] });
    // The answer itself is gone when the app is opened again
    await page.reload();
    await heading(page, HELLO);
  });
});

test.describe('testers', () => {
  const photo = async (page: Page) => Buffer.from(await page.evaluate(async () => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 120, height: 90 });
    canvas.getContext('2d')!.fillRect(0, 0, 60, 60);
    const blob = await new Promise<Blob | null>(done => canvas.toBlob(done, 'image/jpeg'));
    return [...new Uint8Array(await blob!.arrayBuffer())];
  }));
  /** Every button opens the same as "Snap my receipt": the phone's own menu, which offers the camera and the photos. */
  const snap = async (page: Page, fake: ShelfFake, button = 'or snap a shelf') => {
    await pretend(page, fake);
    await page.waitForTimeout(450);
    const picker = page.waitForEvent('filechooser');
    await main(page, button).tap();
    if (await main(page, 'OK').isVisible()) await main(page, 'OK').tap();
    const chooser = await picker;
    expect(await chooser.element().getAttribute('capture')).toBeNull();
    await chooser.setFiles({ name: 'photo.jpg', mimeType: 'image/jpeg', buffer: await photo(page) });
  };
  const start = async (page: Page, fake: ShelfFake, line: string) => {
    await snap(page, fake);
    await say(page, line);
  };
  /** A shop of its own for each run, since the server remembers the prices of earlier ones. */
  const shop = () => `Shop ${Math.random().toString(36).slice(2, 8)} at Bedok Mall`;
  test.beforeEach(({ page }) => page.goto('/?try=test&test') as Promise<never>);

  test('shelf-real: the prices count, and again they do not', async ({ page }) => {
    await start(page, 'shelf', shop());
    await expect(page.locator('.shelf-answer')).toContainText('11 prices added', { timeout: 8_000 });
    await expect(page.locator('.shelf-answer')).toContainText('SongHe Thai');
    await expect(earnedTag(page)).toHaveText('+11');
    await snap(page, 'shelf', 'Snap the next shelf');
    await addedPrices(page, 'No new prices');
    await expect(phone(page).getByRole('list', { name: 'Shelf items' }).getByRole('button')).toHaveCount(11);
    await expect(phone(page).locator('.shelf-added')).toHaveCount(0);
    await expect(earnedTag(page)).toHaveCount(0);
    await tap(page, 'Close');
    await expect(coins(page)).toHaveText('11');
  });

  test('shelf-nothing-cheaper: the list still shows the accepted items and shelf prices', async ({ page }) => {
    await start(page, 'shelf-none', shop());
    await addedPrices(page, '5 prices added');
    const list = phone(page).getByRole('list', { name: 'Shelf items' });
    await expect(list.getByRole('button')).toHaveCount(5);
    await expect(list.getByRole('button').first()).toHaveText(/\$\d+\.\d{2}/);
    await expect(list.locator('.between')).toHaveCount(0);
    await expect(list.locator('.shelf-added')).toHaveCount(0);
  });

  test('shelf-mixed: mark the added prices, keep every price, and sort the savings first', async ({ page }) => {
    const day = '2027-01-02';
    await page.route(/\/shelves\/[^/]+$/, route => route.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*' },
      json: {
        shop: 'Sample Shop', place: 'Bedok Mall', added: 2,
        items: [
          { product: 'Sample Eggs 10s 550g', picture: 'eggs', price: 480, added: false },
          { product: 'Sample Cheese 12s', picture: 'cheese', price: 595, added: false },
          { product: 'Sample Bread 400g', picture: 'bread', price: 295, added: true },
          { product: 'Sample Milk 2L', picture: 'milk', price: 695, added: true },
        ],
        prices: {
          'Sample Eggs 10s 550g': { Giant: { price: 450, day } },
          'Sample Milk 2L': { FairPrice: { price: 640, day } },
        },
      },
    }));
    await start(page, 'shelf', 'Sample Shop at Bedok Mall');
    await addedPrices(page, '2 prices added');
    await expect(earnedTag(page)).toHaveText('+2');
    await expect(phone(page).locator('.shelf-count')).toHaveText('4 items');
    const list = phone(page).getByRole('list', { name: 'Shelf items' });
    await expect(list.locator('li')).toHaveText([
      /Sample Milk 2L.*\$6\.95.*Added.*−\$0\.55.*FairPrice/s,
      /Sample Eggs 10s 550g.*\$4\.80.*−\$0\.30.*Giant/s,
      '',
      /Sample Cheese 12s.*\$5\.95/s,
      /Sample Bread 400g.*\$2\.95.*Added/s,
    ]);
    await expect(list.locator('.shelf-added')).toHaveCount(2);
    const bread = list.getByRole('button', { name: /^Like Sample Bread/ });
    await bread.tap();
    await expect(bread).toHaveAttribute('aria-pressed', 'true');
  });

  test('shelf-closed: a menu that was closed changes nothing', async ({ page }) => {
    const close = async (button: string) => {
      await page.waitForTimeout(450);
      const picker = page.waitForEvent('filechooser');
      await main(page, button).tap();
      if (await main(page, 'OK').isVisible()) await main(page, 'OK').tap();
      await (await picker).setFiles([]);
      await page.locator('input[type=file]:not([capture])').dispatchEvent('cancel');
      await page.waitForTimeout(300);
    };
    await close('or snap a shelf');
    await heading(page, HELLO);
    await start(page, 'shelf-none', shop());
    await addedPrices(page, '5 prices added');
    await close('Snap the next shelf');
    await addedPrices(page, '5 prices added');
    await snap(page, 'shelf-crowd', 'Snap the next shelf');
    await heading(page, 'Too many labels');
    // What a good photo looks like comes only now
    await expect(page.locator('.close-up text')).toHaveCount(4);
    await close('Try again');
    await heading(page, 'Too many labels');
    await tap(page, 'Close');
    await heading(page, HELLO);
  });

  test('shelf-unreadable: the message while the shop is typed, and the letters stay', async ({ page }) => {
    await snap(page, 'unread');
    await question(page, 'Which shop?');
    await field(page).pressSequentially('pop');
    await heading(page, "I can't read these labels");
    await expect(page.locator('.shelf-failed')).toContainText('Go a bit closer');
    await expect(page.locator('.close-up')).toBeVisible();
    await expect(page.locator('.coin-tag')).toHaveCount(0);
    await snap(page, 'shelf-none', 'Try again');
    await expect(field(page)).toHaveValue('pop');
    await expect(main(page, 'Popular Bookstore')).toBeVisible();
    await field(page).fill(shop());
    await tap(page, 'Next');
    await addedPrices(page, '5 prices added');
  });

  for (const [fake, title, advice] of [
    ['shelf-crowd', 'Too many labels', 'Get about 10 in the photo'], ['shelf-no-size', 'I need the size too', 'Show the size on the label'],
    ['shelf-no-price', "I can't see the price", 'Get the price sign in the photo'], ['shelf-no-name', "I can't tell what it is", 'Show the name on the label'], ['shelf-sign', "I can't read these labels", 'Go a bit closer'],
  ] as const)
    test(`${fake}: says what helps, and keeps the shop`, async ({ page }) => {
      const line = shop();
      await start(page, fake, line);
      await heading(page, title);
      await expect(page.locator('.shelf-failed')).toContainText(advice);
      await expect(page.locator('.coin-tag')).toHaveCount(0);
      await snap(page, 'shelf-none', 'Try again');
      await expect(main(page, `${line}. Change the shop`)).toBeVisible();
      await addedPrices(page, '5 prices added');
    });

  test('shelf-change: another shop during the walk, and nothing is saved for the first', async ({ page }) => {
    const [wrong, right] = [shop(), shop()];
    const sent: string[] = [];
    // The names take a while, so that there is time to change
    await page.route(/\/shelves\/[^/]+$/, async route => {
      sent.push(decodeURIComponent(route.request().headers()['x-shop'] ?? ''));
      if (sent.length === 1) await new Promise(done => setTimeout(done, 3_000));
      await route.continue().catch(() => {});
    });
    await start(page, 'shelf-none', wrong);
    await expect.poll(() => sent).toEqual([wrong]);
    await tap(page, `${wrong}. Change the shop`);
    await say(page, right);
    await addedPrices(page, '5 prices added');
    expect(sent).toEqual([wrong, right]);
    await page.waitForTimeout(2_000);
    const { shops } = await (await page.request.get(`${SERVER}/shops`, { headers: { Authorization: 'Bearer test' } })).json();
    expect(shops).toContain(right);
    expect(shops).not.toContain(wrong);
  });

  test('shelf-change-fast: also right after "Next", when everything was read long ago', async ({ page }) => {
    const [wrong, right] = [shop(), shop()];
    await snap(page, 'shelf-none');
    await question(page, 'Which shop?');
    await page.waitForTimeout(2_500);
    await field(page).fill(wrong);
    await main(page, 'Next').tap();
    await page.waitForTimeout(400);
    await main(page, `${wrong}. Change the shop`).tap();
    await say(page, right);
    await addedPrices(page, '5 prices added');
    const { shops } = await (await page.request.get(`${SERVER}/shops`, { headers: { Authorization: 'Bearer test' } })).json();
    expect(shops).toContain(right);
    expect(shops).not.toContain(wrong);
  });

  test('shelf-double-tap: on a shop still leaves room for its place', async ({ page }) => {
    await snap(page, 'shelf-none');
    await question(page, 'Which shop?');
    await page.waitForTimeout(300);
    for (const button of ['Giant', 'Next']) {
      await field(page).fill('');
      await field(page).pressSequentially('gia');
      const box = (await main(page, button).boundingBox())!;
      const [x, y] = [box.x + 60, box.y + box.height / 2];
      await page.touchscreen.tap(x, y);
      await page.waitForTimeout(100);
      await page.touchscreen.tap(x, y);
      await page.waitForTimeout(400);
      await expect(field(page)).toHaveValue('Giant at ');
      await expect(field(page)).toBeFocused();
    }
  });

  test('shelf-trouble: a broken server adds nothing', async ({ page }) => {
    await start(page, 'broken', shop());
    await heading(page, "I can't read it right now");
    // The same photo goes again
    await tap(page, 'Try again');
    await expect(phone(page)).toHaveClass(/wait/);
    await heading(page, "I can't read it right now");
    await pretend(page, 'shelf-none');
    await tap(page, 'Try again');
    await addedPrices(page, '5 prices added');
  });

  test('shelf-long: long names and long places stay clear of the prices', async ({ page }) => {
    const shops = ['Blk 824 Tampines Street 81', 'Parkway Parade Shopping Centre', 'Bedok Mall'];
    const names = ['Samplebrand Retractable Gel Ink Pen 0.7mm Blue 3s', 'Samplebrand Extra Long Lasting Rechargeable Batteries 12s', 'Sample Notebook 80 sheets'];
    await page.route(/\/shelves\/[^/]+$/, route => route.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*' },
      json: {
        shop: 'Samplebrand Books', place: 'Jurong Point', added: 2, items: names.map((product, i) => ({ product, picture: null, price: 1990 + i })),
        prices: Object.fromEntries(names.map((name, i) => [name, { Popular: { price: 1000, day: new Date().toISOString().slice(0, 10), place: shops[i] } }])),
      },
    }));
    await start(page, 'shelf-long', 'Samplebrand Wholesale Supermarket at Jurong Point Shopping');
    await addedPrices(page, '2 prices added');
    await expect(page.locator('.shelf-answer .item')).toHaveCount(3, { timeout: 8_000 });
    await expect(phone(page).locator('.shelf-added')).toHaveCount(0);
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
    await heading(page, HELLO);
    await page.waitForTimeout(600);
    await expect(main(page, 'or snap a shelf')).toHaveCount(0);
    await page.goto('/?test#/shelf');
    await heading(page, HELLO);
  });
});

test.describe('Android', () => {
  test.use({ userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile Safari/537.36' });

  test('shelf-android: the small menu of the app, as for a receipt', async ({ page }) => {
    await page.goto('/?try=test&test');
    await tap(page, 'or snap a shelf');
    await main(page, 'OK').tap();
    const menu = page.getByRole('dialog', { name: 'Your shelf' });
    await expect(menu.getByRole('button')).toHaveText(['Take a photo', 'Pick from my photos']);
    // Clear of the button, which the line under it pushes up
    await page.waitForTimeout(500);
    const [above, button] = await Promise.all(['.photo-menu', '.opening .main-button'].map(at => page.locator(at).boundingBox()));
    const gap = button!.y - above!.y - above!.height;
    expect(gap).toBeGreaterThan(8);
    expect(gap).toBeLessThan(20);
    await page.goBack();
    await expect(menu).toHaveCount(0);
    await heading(page, HELLO);
    for (const [button, capture] of [['Take a photo', 'environment'], ['Pick from my photos', null]] as const) {
      await page.waitForTimeout(420);
      await main(page, 'or snap a shelf').tap();
      const [picker] = await Promise.all([page.waitForEvent('filechooser'), main(page, button).tap()]);
      expect(await picker.element().getAttribute('capture')).toBe(capture);
      await picker.setFiles([]);
      await expect(menu).toHaveCount(0);
    }
  });
});
