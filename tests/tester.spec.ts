import { expect, test, type Page } from '@playwright/test';
import { HELLO } from './hello';
import { swipe } from './swipe';
import type { Answer } from '../src/answer';
import { FAKES, type Fake } from '../src/fakes';

// The app for invited testers, with the server's fake reader on port 4174

const SERVER = 'http://localhost:4174';
const main = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const heading = (page: Page, text: string | RegExp) => expect(page.getByRole('heading', { level: 1 })).toHaveText(text);
const pretend = (page: Page, fake: Fake) => page.locator('.test-control').getByRole('button', { name: FAKES[fake], exact: true }).tap();
const coins = (page: Page) => page.locator('.opening .coin-tag');

const asFile = (buffer: Buffer) => ({ name: 'photo.jpg', mimeType: 'image/jpeg', buffer });

async function album(page: Page, button = 'Snap my receipt') {
  await page.waitForTimeout(420);
  const picker = page.waitForEvent('filechooser');
  await main(page, button).tap();
  if (await main(page, 'OK').isVisible()) await main(page, 'OK').tap();
  if (await main(page, 'Pick from my photos').isVisible()) await main(page, 'Pick from my photos').tap();
  return picker;
}

async function snap(page: Page) {
  await (await album(page)).setFiles(asFile(await lying(page, 120, 90)));
  await expect(page.locator('.loading')).toBeVisible();
}
async function send(page: Page, fake: Fake) {
  await pretend(page, fake);
  await snap(page);
}
/** Instead of the server. */
const say = (page: Page, answer: object, status = 200) => page.route(`${SERVER}/receipts*`, route => route.fulfill({ status, json: answer, headers: { 'Access-Control-Allow-Origin': '*' } }));

let problems: string[] = [];
test.beforeEach(async ({ page }) => {
  problems = [];
  page.on('pageerror', e => problems.push(e.message));
  // Playwright does not see the photo in a request, so the page keeps what it sends
  await page.addInitScript(() => {
    const real = window.fetch;
    const sent: Blob[] = ((window as any).sent = []);
    window.fetch = (to, how) => {
      if (how?.body instanceof Blob) sent.push(how.body);
      // As on a server without a mailbox, so that no sign-in page follows the first receipt. Accounts are in account.spec.ts
      if (String(to).endsWith('/health')) return real(to, how).then(answer => (answer.ok ? Response.json({ ok: true }) : answer));
      return real(to, how);
    };
  });
  await page.goto('/?try=test&test');
});
/** The photos this page has sent. */
const photosOf = async (page: Page) =>
  (await page.evaluate(() => Promise.all((window as any).sent.map(async (b: Blob) => [...new Uint8Array(await b.arrayBuffer())])))).map((bytes: any) => Buffer.from(bytes));

test.afterEach(() => expect(problems).toEqual([]));

test('invite: the code leaves the address, and the tester starts with nothing', async ({ page }) => {
  await expect(page).toHaveURL('/?test');
  await expect(coins(page)).toHaveText('0');
  await expect(main(page, 'Your dog. Open your profile')).toBeVisible();
  await expect(page.locator('.outside')).toContainText('Prices were checked by hand or seen on receipts, and can be out of date');
  await page.reload();
  await expect(coins(page)).toHaveText('0');
  // The tips have invented prices
  await main(page, 'The basket').tap();
  await heading(page, HELLO);
  // The samples are as they were
  await page.evaluate(() => localStorage.removeItem('basket-buddy/try'));
  await page.goto('/');
  await expect(coins(page)).toHaveText('120');
});

test('invite: without a code nothing leaves the app', async ({ browser }) => {
  const page = await (await browser.newContext()).newPage();
  const asked: string[] = [];
  page.on('request', r => r.url().startsWith('http://localhost:4173') || r.url().startsWith('blob:') || asked.push(r.url()));
  await page.goto('/');
  await page.waitForTimeout(300);
  await main(page, 'Snap my receipt').click();
  await page.waitForTimeout(300);
  await expect(page.locator('input[type=file]')).toHaveCount(0);
  await main(page, 'Take photo').click();
  await expect(page.locator('.items')).toBeVisible();
  expect(asked).toEqual([]);
});

test('invite: an unknown code leads to the samples', async ({ page }) => {
  await page.goto('/?try=nobody');
  await heading(page, "I don't know this invite");
  const lines = page.locator('.bubble p > span');
  await expect(lines).toHaveText(['Ask for a new link,', 'or look around first']);
  // Two whole lines, one under the other
  const [first, second] = await lines.evaluateAll(all => all.map(el => {
    const { left, top, bottom } = el.getBoundingClientRect();
    return { left, top, bottom, cut: el.scrollWidth > el.clientWidth, tall: el.clientHeight };
  }));
  expect([first!.cut, second!.cut]).toEqual([false, false]);
  expect(second!.top).toBeGreaterThanOrEqual(first!.bottom - 1);
  expect(second!.left).toBe(first!.left);
  expect(second!.tall).toBe(first!.tall);
  await page.waitForTimeout(300);
  await main(page, 'Look around').tap();
  await expect(coins(page)).toHaveText('120');
  await expect(page).toHaveURL('/');
});

/** A photo as a phone keeps it: lying on its side, and EXIF says turn it, and where it was taken. */
async function lying(page: Page, width: number, height: number) {
  const plain = await page.evaluate(async ([width, height]) => {
    const canvas = Object.assign(document.createElement('canvas'), { width, height });
    const pen = canvas.getContext('2d')!;
    pen.fillStyle = '#FFFFFF';
    pen.fillRect(0, 0, width!, height!);
    // The left end is the top once it is turned
    pen.fillStyle = '#FF0000';
    pen.fillRect(0, 0, width! / 4, height!);
    // Fine print: three dark strokes two pixels thick after shrinking, with white gaps.
    pen.fillStyle = '#000000';
    for (const offset of [0, 16, 32]) pen.fillRect(width! / 2 + offset, height! / 2 - 24, 8, 48);
    const blob = await new Promise<Blob>(done => canvas.toBlob(b => done(b!), 'image/jpeg'));
    return [...new Uint8Array(await blob.arrayBuffer())];
  }, [width, height]);
  const exif = Buffer.from('45786966000049492a00080000000100120103000100000006000000000000005345435245542d504c414345', 'hex');
  const app1 = Buffer.concat([Buffer.from([0xff, 0xe1, 0, exif.length + 2]), exif]);
  return Buffer.concat([Buffer.from(plain.slice(0, 2)), app1, Buffer.from(plain.slice(2))]);
}
test('album: a large photo goes the same way, and the receipt snapped after it earns nothing', async ({ page }) => {
  const photo = await lying(page, 8064, 6048);
  await (await album(page)).setFiles(asFile(photo));
  await expect(page.locator('.items .coin-tag')).toHaveText('+8');
  const [body] = await photosOf(page);
  expect(photo.includes('SECRET-PLACE')).toBe(true);
  expect(body!.includes('SECRET-PLACE')).toBe(false);
  const seen = await page.evaluate(async bytes => {
    const picture = await createImageBitmap(new Blob([new Uint8Array(bytes)]));
    const pen = Object.assign(document.createElement('canvas'), { width: picture.width, height: picture.height }).getContext('2d')!;
    pen.drawImage(picture, 0, 0);
    const green = (y: number) => pen.getImageData(750, y, 1, 1).data[1]! > 128;
    return [picture.width, picture.height, green(100), green(1900), ...[1001, 1003, 1005, 1007, 1009].map(green)];
  }, [...body!]);
  expect(seen).toEqual([1500, 2000, false, true, false, true, false, true, false]);
  await main(page, 'Done').tap();
  await snap(page);
  await expect(page.locator('.items .item')).toHaveCount(5);
  await expect(page.locator('.items .coin-tag')).toHaveCount(0);
});

test('cut-off-real: without any item the basket lets you try another photo', async ({ page }) => {
  const photo = asFile(await lying(page, 1200, 900));
  await pretend(page, 'cut-off');
  await (await album(page)).setFiles(photo);
  await heading(page, 'Oops, the end is cut off');
  await expect(page.locator('.trouble .poke')).toBeVisible();
  await expect(page.getByAltText('Your photo')).toHaveCount(0);
  await pretend(page, 'fairprice');
  await page.waitForTimeout(300);
  const [next] = await Promise.all([page.waitForEvent('filechooser'), main(page, 'Try again').tap()]);
  await next.setFiles(photo);
  await expect(page.locator('.items')).toBeVisible();
});

test('add-receipt: the first sheet slides up opaque while only the background fades', async ({ page }) => {
  // Pause before the browser focuses OK, then inspect the same frames on any machine.
  await page.addStyleTag({ content: '.promise, .promise::before, .promise .from-below { animation-play-state: paused !important }' });
  await main(page, 'Snap my receipt').press('Enter');
  await expect(main(page, 'OK')).toBeFocused();
  const frames = await page.getByRole('dialog').evaluate(dialog => {
    const sheet = dialog.querySelector('.from-below')!;
    const animations = dialog.getAnimations({ subtree: true });
    return [0, 60, 300].map(ms => {
      for (const animation of animations) animation.currentTime = ms;
      return {
        visible: dialog.getBoundingClientRect().bottom - sheet.getBoundingClientRect().top,
        height: sheet.getBoundingClientRect().height,
        scroll: dialog.scrollTop,
        opacity: Number(getComputedStyle(dialog).opacity) * Number(getComputedStyle(sheet).opacity),
        shade: Number(getComputedStyle(dialog, '::before').opacity),
      };
    });
  });
  for (const frame of frames) {
    expect(frame.scroll).toBe(0);
    expect(frame.opacity).toBe(1);
  }
  expect(frames[0]!.visible).toBeCloseTo(0, 0);
  expect(frames[1]!.visible).toBeGreaterThan(0);
  expect(frames[1]!.visible).toBeLessThan(frames[1]!.height);
  expect(frames[1]!.shade).toBeGreaterThan(0);
  expect(frames[1]!.shade).toBeLessThan(1);
  expect(frames[2]!.visible).toBeCloseTo(frames[2]!.height, 0);
});

for (const device of ['iPhone', 'iPad', 'Computer']) test.describe(device, () => {
  test.use({ userAgent: device, reducedMotion: 'reduce' });
  test('add-receipt: OK and later taps open the native picker directly', async ({ page }) => {
    const snap = main(page, 'Snap my receipt');
    const sheet = page.getByRole('dialog', { name: "Your photo is read by AI, and we don't keep it. We only keep the prices and the shop." });
    for (const method of ['Escape', 'outside', 'Back']) {
      await snap.press('Enter');
      await expect(sheet).toBeVisible();
      await expect(main(page, 'OK')).toBeFocused();
      await expect(main(page, 'OK')).toBeInViewport({ ratio: 1 });
      await snap.evaluate(button => button.focus());
      await expect(main(page, 'OK')).toBeFocused();
      if (method === 'Back') await page.goBack();
      else if (method === 'outside') await page.touchscreen.tap(20, 20);
      else await page.keyboard.press('Escape');
      await expect(sheet).toHaveCount(0);
      await expect(snap).toBeFocused();
      await expect.poll(() => page.evaluate(() => !!history.state?.photoChoices)).toBe(false);
    }
    await snap.tap();
    for (const trigger of ['OK', 'Snap my receipt']) {
      const [picker] = await Promise.all([page.waitForEvent('filechooser'), main(page, trigger).tap()]);
      expect(await picker.element().getAttribute('accept')).toBe('image/jpeg,image/png,image/webp');
      expect(await picker.element().getAttribute('capture')).toBeNull();
      await picker.setFiles([]);
      await expect(snap).toBeVisible();
      await page.reload();
    }
  });
});

test('add-receipt: cancelling from the shop outline and the plus menu preserves the screen', async ({ page }) => {
  for (const [route, button] of [
    ['profile/menu', 'Snap a receipt'],
    ['profile', 'Your first shop will stand here. Snap a receipt'],
  ] as const) {
    await page.goto('/?test#/' + route);
    await (await album(page, button)).setFiles([]);
    await expect(page).toHaveURL('/?test#/' + route);
    await expect(main(page, button)).toBeVisible();
  }
});

test('add-receipt: one picker and one upload for a double tap', async ({ page }) => {
  let opened = 0;
  page.on('filechooser', () => opened++);
  await main(page, 'Snap my receipt').tap();
  const picker = page.waitForEvent('filechooser');
  await main(page, 'OK').dblclick();
  await (await picker).setFiles(asFile(await lying(page, 240, 180)));
  await expect(page.locator('.items')).toBeVisible();
  expect(opened).toBe(1);
  expect(await sentPhotos(page)).toBe(1);
});

test('add-receipt: leaving while the phone opens the file drops it, even after coming back', async ({ page }) => {
  // A phone that needs a while to open the photo
  await page.evaluate(() => {
    const decode = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = async function () {
      await new Promise(done => setTimeout(done, 2000));
      await decode.call(this);
      (window as any).opened = true;
    };
  });
  await (await album(page)).setFiles(asFile(await lying(page, 1200, 900)));

  await main(page, 'Your dog. Open your profile').tap();
  await expect(page.locator('.profile')).toBeVisible();
  await page.goBack();
  await expect(coins(page)).toHaveText('0');
  await page.waitForFunction(() => (window as any).opened);
  expect(await sentPhotos(page)).toBe(0);
});

test('add-receipt: a file that cannot be opened stays local and can be replaced', async ({ page }) => {
  await (await album(page)).setFiles(asFile(Buffer.from('not a photo')));
  await heading(page, "I can't open this photo");
  await (await album(page, 'Try again')).setFiles([]);
  await heading(page, "I can't open this photo");
  expect(await sentPhotos(page)).toBe(0);
  await main(page, 'Close').tap();
  await expect(coins(page)).toHaveText('0');
});

test('cut-off-real: an empty receipt after a blurry one can be closed', async ({ page }) => {
  await send(page, 'blurred');
  await heading(page, 'This photo is blurry');
  await expect(page.locator('.trouble .poke')).toBeVisible();
  await (await album(page, 'Try again')).setFiles(asFile(Buffer.from('broken')));
  await heading(page, "I can't open this photo");
  await pretend(page, 'cut-off');
  await (await album(page, 'Try again')).setFiles(asFile(await lying(page, 120, 90)));
  await heading(page, 'Oops, the end is cut off');
  await page.waitForTimeout(300);
  await main(page, 'Close').tap();
  await expect(coins(page)).toHaveText('0');
});

const cutNotice = (page: Page) => page.locator('.items .cut-result p').first();
const sentPhotos = (page: Page) => page.evaluate(() => (window as any).sent.length as number);

test('cut-off-real: immediately saves the result, and the whole receipt earns only the rest', async ({ page }) => {
  await send(page, 'cut-items');
  await expect(cutNotice(page)).toContainText('of 6 items compared');
  await expect(page.locator('.items .coin-tag')).toHaveText('+6');
  expect(await sentPhotos(page)).toBe(1);
  await page.reload();
  await expect(cutNotice(page)).toBeVisible();
  await main(page, 'Done').tap();
  await expect(coins(page)).toHaveText('6');

  await send(page, 'fairprice');
  await expect(page.locator('.items .coin-tag')).toHaveText('+2');
  await main(page, 'Done').tap();
  await expect(coins(page)).toHaveText('8');

  await send(page, 'cut-items');
  await expect(cutNotice(page)).toBeVisible();
  await expect(page.locator('.items .item').first()).toBeVisible();
  await expect(page.locator('.items .coin-tag')).toHaveCount(0);
  await page.goto('/?test#/jar');
  await heading(page, '8 coins');
  await page.goto('/?test#/profile/receipts');
  await expect(page.locator('.day-paper [data-receipt]')).toHaveCount(1);
});

test('cut-off-real: no comparisons still shows every readable item and price', async ({ page }) => {
  await send(page, 'cut-no-prices');
  await expect(cutNotice(page)).toHaveText('End cut off · 0 of 4 items compared');
  await expect(page.locator('.items .other')).toHaveCount(4);
  await expect(page.locator('.items .other .paid')).toHaveCount(4);
  await expect(page.locator('.total')).toContainText('4 items');
  await expect(page.locator('.total')).toContainText('$17.60');
  await expect(page.getByText(/best price|You paid|At least/i)).toHaveCount(0);
  await main(page, 'Done').tap();
  await expect(coins(page)).toHaveText('4');
  await page.goto('/?test#/profile/receipts');
  const receipt = page.locator('.day-paper [data-receipt]');
  await expect(receipt).toHaveAccessibleName(/4 items, \$17.60, End cut off/);
  await receipt.press('Enter');
  await expect(page.locator('.opened .other')).toHaveCount(4);
});

test('cut-off-real: cancelling the picker keeps the cut-off result, even without a shop', async ({ page }) => {
  await send(page, 'cut-no-shop');
  await expect(cutNotice(page)).toBeVisible();
  const [next] = await Promise.all([page.waitForEvent('filechooser'), main(page, 'Pick another photo').press('Enter')]);
  expect(await next.element().getAttribute('capture')).toBeNull();
  await next.setFiles([]);
  await expect(cutNotice(page)).toBeVisible();
  expect(await sentPhotos(page)).toBe(1);
  await page.goto('/?test#/profile/receipts');
  await expect(page.locator('.day-paper [data-receipt]')).toHaveAccessibleName(/Shop\?/);
});

test.describe('Android', () => {
  test.use({ userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile Safari/537.36' });

  test('add-receipt: both choices fit, close outside and use the right input', async ({ page }) => {
    await page.goto('/?test#/profile/menu');
    await main(page, 'Snap a receipt').press('Enter');
    await main(page, 'OK').press('Enter');
    const menu = page.getByRole('dialog', { name: 'Your receipt' });
    await expect(menu.getByRole('button')).toHaveText(['Take a photo', 'Pick from my photos']);
    await expect(main(page, 'Take a photo')).toBeFocused();
    await expect(main(page, 'Pick from my photos')).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Escape');
    await expect(main(page, 'Snap a receipt')).toBeFocused();
    for (const action of ['outside', 'Take a photo', 'Pick from my photos']) {
      await page.waitForTimeout(420);
      await main(page, 'Snap a receipt').tap();
      if (action === 'outside') await page.touchscreen.tap(20, 20);
      else {
        const [picker] = await Promise.all([page.waitForEvent('filechooser'), main(page, action).tap()]);
        expect(await picker.element().getAttribute('capture')).toBe(action === 'Take a photo' ? 'environment' : null);
        await picker.setFiles([]);
      }
      await expect(menu).toHaveCount(0);
      await expect(main(page, 'Snap a receipt')).toBeVisible();
    }
  });
  for (const close of ['Escape', 'Back'] as const) test(`cut-off-real: retry offers camera or photos, and ${close} returns to the result`, async ({ page }) => {
    await send(page, 'cut-no-shop');
    await expect(cutNotice(page)).toBeVisible();
    await main(page, 'Pick another photo').press('Enter');
    await expect(main(page, 'Take a photo')).toBeFocused();
    await expect(main(page, 'Pick from my photos')).toBeVisible();
    if (close === 'Back') await page.goBack();
    else await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(cutNotice(page)).toBeVisible();
    expect(await sentPhotos(page)).toBe(1);
  });
});

test('cut-off-real: the same file can be picked again, and a clearer read replaces the cut-off result', async ({ page }) => {
  const photo = asFile(await lying(page, 1200, 900));
  await pretend(page, 'cut-items');

  const first = await album(page);
  await first.setFiles(photo);
  await expect(cutNotice(page)).toBeVisible({ timeout: 10_000 });
  await pretend(page, 'fairprice');
  const [second] = await Promise.all([page.waitForEvent('filechooser'), main(page, 'Pick another photo').press('Enter')]);
  await second.setFiles(photo);
  await expect(page.locator('.items .coin-tag')).toHaveText('+2', { timeout: 10_000 });
  await expect(cutNotice(page)).toHaveCount(0);
});

test('answer: the whole way, and the same receipt again earns nothing', async ({ page }) => {
  await send(page, 'fairprice');
  await expect(page.locator('.items .item')).toHaveCount(5);
  await expect(page.locator('.items .coin-tag')).toHaveText('+8');
  await expect(page.locator('.total')).toContainText('51.95');
  await expect(page.locator('.item').first()).toContainText('SongHe Thai Rice 5kg');
  await page.locator('.item').first().tap();
  await page.reload();
  await expect(page.locator('.item[aria-pressed="true"]')).toHaveCount(1);
  await main(page, 'Done').tap();
  await expect(coins(page)).toHaveText('8');
  await snap(page);
  await expect(page.locator('.items .item')).toHaveCount(5);
  await expect(page.locator('.items .coin-tag')).toHaveCount(0);
  await main(page, 'Done').tap();
  await expect(coins(page)).toHaveText('8');
  await page.goto('/?test#/profile/receipts');
  await expect(page.locator('.day-paper [data-receipt]')).toHaveCount(1);
  await page.goto('/?test#/profile');
  await expect(page.locator('.map .shop:not(.away)')).toHaveText(['FairPrice']);
  await page.goto('/?test#/profile/likes');
  await expect(page.locator('.liked button')).toHaveAttribute('aria-label', 'Like SongHe Thai Rice 5kg, 14.10 at Sheng Siong');
});

test('answer: a shop and items without a drawing', async ({ page }) => {
  await send(page, 'mixed');
  await expect(page.locator('.item')).toHaveCount(3);
  await expect(page.locator('.item').filter({ hasText: '2 × Koka' })).toContainText('−$0.50');
  await expect(page.locator('.other .pic > svg:first-child')).toHaveCount(3);
  await expect(page.locator('.other')).toHaveText([/HL ROSELLE JAM 340G ?4\.80/, /BANANAS 0\.62KG ?2\.15/, /PLASTIC BAG ?0\.10/]);
  await main(page, 'Done').tap();
  await page.goto('/?test#/profile');
  await expect(page.locator('.map').getByRole('button', { name: 'Corner Minimart' })).toBeVisible();
});

test('answer: names of any length fit, and keep the size and the day', async ({ page }) => {
  const at = 'Mustafa Centre Shopping Mall';
  const cheaper = [['Fresh Milk 2L', 'Prime Supermarket'], ['Kang Kang Premium Fragrant Thai Jasmine Rice 5kg', 'Prime Supermarket'], ['Dettol Antibacterial Handwash Original 250ml', 'FairPrice'], ['Supercalifragilistic', 'Sheng Siong']] as const;
  const item = (line: string) => ({ line, product: line, picture: null, quantity: 1, price: 900, paid: 900, sure: true });
  await say(page, {
    shop: at, day: '2026-12-27', total: 4500, newPrices: 0,
    items: [...cheaper.map(([name]) => item(name)), item('Old Town White Coffee Classic Hazelnut 15 x 38g')],
    prices: Object.fromEntries(cheaper.map(([name, shop], i) => [name, { [shop]: { price: 300 + 50 * i, day: '2026-12-20' } }])),
  } satisfies Answer);
  await page.setViewportSize({ width: 320, height: 568 });
  await snap(page);
  const names = page.locator('.item .what');
  await expect(names).toHaveCount(4);
  await page.waitForTimeout(600);
  await expect(names.filter({ hasText: 'Milk' })).toHaveText(/^Fresh ?Milk 2L$/);
  await expect(names.filter({ hasText: 'Kang' })).toHaveText(/\.\.\. ?(Jasmine )?Rice 5kg$/);
  await expect(names.filter({ hasText: 'Dettol' })).toHaveText(/^Dettol.*\.\.\. ?(Original )?250ml$/);
  // No line of a name touches how much or where
  const touching = await page.locator('.item').evaluateAll(rows => rows.flatMap(row => {
    const boxes = (all: Iterable<Element>) => [...all].map(el => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getBoundingClientRect();
    });
    const right = [...boxes(row.querySelectorAll('.money b')), ...[...row.querySelectorAll('.where')].map(el => el.getBoundingClientRect())];
    return boxes(row.querySelectorAll('.what > span')).filter(a => right.some(b => a.right + 4 > b.left && a.bottom > b.top + 3 && a.top < b.bottom - 3)).map(() => row.textContent);
  }));
  expect(touching).toEqual([]);
  // Even when the name is shortened, the picture uses the full name.
  for (const [name, picture] of [['Fresh Milk', 'milk'], ['Kang Kang', 'rice'], ['Dettol', 'packet'], ['Supercalifragilistic', 'packet']] as const) {
    const drawing = page.getByRole('button', { name: `Like ${name}` }).locator('.pic > svg').first();
    await expect(drawing).toHaveAttribute('data-picture', picture);
    await expect(drawing.locator('ellipse')).toHaveCount(picture === 'packet' ? 0 : 2);
  }
  await expect(page.locator('.other')).toHaveText(/15 x 38g ?9\.00$/);
  await expect(page.locator('.other .pic > svg:first-child')).toHaveAttribute('data-picture', 'kopi');
  await main(page, 'Done').tap();

  await page.goto('/?test#/profile/receipts');
  const saved = page.locator('.day-paper [data-receipt]');
  await expect(saved).toHaveAccessibleName(/Mustafa Centre/);
  await page.waitForTimeout(500);
  await saved.tap();
  await expect(page.locator('.opened .title')).toHaveText(/^Mustafa Centre\.\.\., \d+ \w+$/);
});

test('answer: ordinary shop names leave room for the total in My receipts', async ({ page }) => {
  const names = ['Hao Mart Food Hall Toa Payoh', 'Prime Supermarket (1996) Pte Ltd', 'Ang Mo Supermarket'];
  for (const [i, shop] of names.entries()) {
    await page.unrouteAll();
    await say(page, { shop, day: '2026-12-27', total: 900 + i, newPrices: 0, prices: {}, items: [{ line: 'X', product: 'X', picture: null, quantity: 1, price: 900 + i, paid: 900 + i, sure: true }] } satisfies Answer);
    await snap(page);
    await main(page, 'Done').tap();
  }
  await page.goto('/?test#/profile/receipts');
  await page.waitForTimeout(500);
  const receipts = page.locator('.day-paper [data-receipt]');
  await expect(receipts).toHaveCount(3);
  for (const name of names) {
    const row = receipts.getByText(name, { exact: true }).locator('..').locator('..');
    const [shop, total] = await Promise.all([row.locator('.purchase-info').boundingBox(), row.locator('strong').boundingBox()]);
    expect(shop!.x + shop!.width).toBeLessThan(total!.x);
  }
});

test('answer: no question, and a doubtful item is shown as printed', async ({ page }) => {
  await send(page, 'donki');
  await expect(page.locator('.item')).toHaveCount(3);
  await expect(page.locator('.other').filter({ hasText: 'Meiji Milk' })).toHaveCount(1);
  await expect(page.locator('.other').filter({ hasText: 'Lipton' })).toContainText('5.60 at Giant on');
});

test('answer: how far a shop is, and a far one is last and not counted', async ({ page }) => {
  await send(page, 'mixed');
  const rows = page.locator('.item');
  const told = [/SongHe.* 14\.90 −\$0\.80 at Sheng Siong 600 m away$/, /Koka.*−\$0\.50 at Sheng Siong 1\.4 km away$/, /Owl.*−\$0\.30 at Sheng Siong Far, 18 km$/];
  await expect(rows).toHaveText(told);
  await expect(rows.last()).toHaveAccessibleName('Like Owl Kopi-O 30s, paid $7.80, $0.30 less at Sheng Siong, Far, 18 km');
  await expect(page.locator('.total')).toContainText(/−\$1\.30\s*35\.95\s*34\.65/);
  await expect(page.getByText('nearby')).toHaveCount(0);
  await main(page, 'Done').tap();
  await page.goto('/?test#/profile/receipts');
  await page.waitForTimeout(500);
  await page.locator('.day-paper [data-receipt]').tap();
  await expect(page.locator('.opened .item')).toHaveText(told);
  await expect(page.locator('.opened .total')).toContainText('−$1.30');
});

test('answer: when all are far, only what was paid is under them', async ({ page }) => {
  await send(page, 'all-far');
  await expect(page.locator('.item')).toHaveCount(1);
  await expect(page.locator('.total .money')).toHaveText('$7.90');
});

for (const count of [4, 7]) for (const away of [undefined, 600]) {
  test(`answer: half of ${count} items with${away ? '' : 'out'} a distance is at the edge when more are below, on any phone`, async ({ page }, { project }) => {
    test.skip(project.name === 'small phone', 'It tries all sizes itself');
    test.slow();
    const names = Array.from({ length: count }, (_, i) => `Product ${i} 1kg`);
    await say(page, {
      shop: 'Giant', day: '2026-12-26', total: count * 300, newPrices: 0,
      items: names.map(product => ({ line: product, product, picture: null, quantity: 1, price: 300, paid: 300, sure: true })),
      prices: Object.fromEntries(names.map(name => [name, { 'Sheng Siong': { price: 200, day: '2026-12-20', away } }])),
    } satisfies Answer);
    await snap(page);
    await expect(page.locator('.item')).toHaveCount(count);
    /** How many items show, on each phone where not all do. */
    const cut = async () => {
      const seen: string[] = [];
      for (const [width, height] of [[320, 568], [360, 640], [375, 667], [360, 740], [390, 780], [393, 780], [412, 732], [412, 823], [390, 844], [430, 850], [412, 915], [430, 932]] as const) {
        await page.setViewportSize({ width, height });
        // The list takes 0.4 s to change
        await page.waitForTimeout(600);
        const shown = await page.locator('.list ul').evaluate(ul => (ul.scrollHeight > ul.clientHeight + 1 ? ul.clientHeight / ul.querySelector('li')!.getBoundingClientRect().height : 0));
        if (shown) seen.push(`${width}x${height} ${shown.toFixed(2)}`);
      }
      return seen;
    };
    const list = await cut();
    if (count === 7) expect(list.length).toBeGreaterThan(3);
    await page.setViewportSize({ width: 390, height: 844 });
    await main(page, 'Done').tap();
    await page.goto('/?test#/profile/receipts');
    await page.waitForTimeout(500);
    await page.locator('.day-paper [data-receipt]').tap();
    await expect(page.locator('.opened .item')).toHaveCount(count);
    for (const shown of [...list, ...(await cut())]) expect(Math.abs((Number(shown.split(' ')[1]) % 1) - 0.5), shown).toBeLessThan(0.05);
  });
}

test('answer: a long shop name with a distance fits', async ({ page }) => {
  const names = ['Kang Kang Premium Fragrant Thai Jasmine Rice 5kg', 'Dettol Antibacterial Handwash Original 250ml', 'Milk 2L'];
  const at = 'Prime Supermarket (1996) Pte Ltd';
  const known = (away: number) => ({ [at]: { price: 100, day: '2026-12-20', away } });
  await say(page, {
    shop: 'Giant', day: '2026-12-27', total: 90_000, newPrices: 0,
    items: names.map(line => ({ line, product: line, picture: null, quantity: 3, price: 10_000, paid: 30_000, sure: true })),
    prices: { [names[0]!]: known(1400), [names[2]!]: known(600) }, far: { [names[1]!]: known(18_000) },
  } satisfies Answer);
  await page.setViewportSize({ width: 320, height: 568 });
  await snap(page);
  await expect(page.locator('.item')).toHaveCount(3);
  await page.waitForTimeout(1000);
  const wrong = await page.locator('.item').evaluateAll(rows => rows.flatMap(row => {
    const box = (el: Element) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getBoundingClientRect();
    };
    const mine = row.getBoundingClientRect();
    const right = [...[...row.querySelectorAll('.money b')].map(box), ...[...row.querySelectorAll('.where, .way')].map(el => el.getBoundingClientRect())];
    const over = [...row.querySelectorAll('.what > span')].map(box).filter(a => right.some(b => a.right + 4 > b.left && a.bottom > b.top + 3 && a.top < b.bottom - 3));
    return [...over.map(() => `touches: ${row.textContent}`), ...right.filter(b => b.top < mine.top || b.bottom > mine.bottom || b.right > mine.right + 1).map(() => `sticks out: ${row.textContent}`)];
  }));
  expect(wrong).toEqual([]);
});

test('answer: from abroad there is no comparison and no coin, and nothing is kept', async ({ page }) => {
  await send(page, 'ringgit');
  await expect(page.locator('.adds')).toHaveText('I only know Singapore prices');
  await expect(page.locator('.purchases')).toContainText('RM 35.95');
  await expect(page.getByText(/best pick|new price/)).toHaveCount(0);
  await expect(page.locator('.purchases li')).toHaveCount(6);
  await page.reload();
  await expect(page.locator('.adds')).toHaveText('I only know Singapore prices');
  // An item can be liked, and its price says the currency
  const first = page.locator('.purchases li button').first();
  await expect(first).toHaveAccessibleName(/^Like .+, paid RM \d+\.\d\d$/);
  await first.tap();
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await main(page, 'Done').tap();
  await expect(coins(page)).toHaveText('0');
  await page.goto('/?test#/profile/likes');
  await expect(page.locator('.liked button')).toHaveText(/ RM \d+\.\d\d at Lotus’s$/);
  await page.goto('/?test#/profile/receipts');
  await expect(page.locator('.day-paper [data-receipt]')).toHaveCount(0);
});

test('answer: without a shop it is called "Shop?" and is not on the map', async ({ page }) => {
  await send(page, 'no-shop');
  await expect(page.locator('.item')).toHaveCount(3);
  await page.locator('.other').last().evaluate(el => (el as HTMLElement).click());
  await main(page, 'Done').tap();
  await expect(coins(page)).toHaveText('6');
  await page.goto('/?test#/profile/likes');
  await expect(page.locator('.liked button')).toHaveText(/\d+\.\d\d$/);
  await page.goto('/?test#/profile');
  await expect(page.locator('.map .shop:not(.away):not(.first)')).toHaveCount(0);
  await expect(page.locator('.map .shop.first')).toBeVisible();
  await page.goto('/?test#/profile/receipts');
  await page.waitForTimeout(500);
  await page.locator('.day-paper [data-receipt]').tap();
  await expect(page.locator('.opened .title')).toHaveText(/^Shop\?, /);
});

const unknown: Answer = {
  shop: 'Corner Minimart', day: '2026-12-26', total: 500, newPrices: 2,
  items: ['A', 'B'].map(line => ({ line, product: `Product ${line} 1kg`, picture: null, quantity: 1, price: 250, paid: 250, sure: true })),
  prices: { 'Product A 1kg': { 'Corner Minimart': { price: 250, day: '2026-12-26' } } },
};

test('receipt-purchase-day: an older purchase scanned last and a receipt without a day', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 28, 14));
  for (const day of [null, '2026-12-28', '2026-12-20']) {
    await page.unrouteAll();
    await say(page, { ...unknown, day });
    await snap(page);
    await main(page, 'Done').tap();
  }
  await page.goto('/?test#/profile/receipts');
  await expect(page.locator('.receipt-days h2')).toHaveText(['Today', '20 Dec']);
  const today = page.locator('.day-paper').first();
  await expect(today.getByRole('button')).toHaveCount(2);
  await expect(page.getByText('Upload date', { exact: true })).toHaveCount(1);
  const fallback = today.getByRole('button', { name: /Upload date/ });
  await expect(fallback.getByText('Upload date', { exact: true })).toBeVisible();
  await fallback.press('Enter');
  await heading(page, 'Corner Minimart');
  await expect(page.getByText('Uploaded 28 Dec · Purchase date unknown')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Uploaded 28 Dec · Purchase date unknown')).toBeVisible();
  await page.goto('/?test#/profile/receipts');
  await page.locator('.receipt-days button').last().press('Enter');
  await heading(page, 'Corner Minimart, 20 Dec');
  await expect(page.getByText(/Purchase date unknown/)).toHaveCount(0);
  await page.reload();
  await heading(page, 'Corner Minimart, 20 Dec');
  await page.goto('/?test#/profile/shop/Corner%20Minimart');
  await expect(page.locator('.hung')).toHaveText([/28 Dec/, /28 Dec/, /20 Dec/]);
});

test('every-item: what it adds, and the same one again', async ({ page }) => {
  for (const [adds, says] of [[2, 'Your receipt adds 2 new prices'], [1, 'Your receipt adds 1 new price'], [0, 'Nothing to compare yet']] as const) {
    await page.unrouteAll();
    await say(page, { ...unknown, day: `2026-12-2${adds}`, newPrices: adds });
    await snap(page);
    await expect(page.locator('.items .coin-tag')).toHaveText('+' + (2 + adds * 3));
    await expect(page.locator('.adds')).toHaveText(says);
    await expect(page.getByText('best pick')).toHaveCount(0);
    const fits = await page.locator('.adds').evaluateAll(all => all.every(el => el.scrollWidth <= el.clientWidth));
    expect(fits).toBe(true);
    await main(page, 'Done').tap();
  }
  await expect(coins(page)).toHaveText('15');
  // The server can call its prices new again, but they were here before
  await page.unrouteAll();
  await say(page, { ...unknown, day: '2026-12-22' });
  await snap(page);
  await expect(page.locator('.purchases')).toBeVisible();
  await expect(page.locator('.items .coin-tag')).toHaveCount(0);
  await expect(page.locator('.adds')).toHaveText('Nothing to compare yet');
  await page.reload();
  await expect(page.locator('.purchases')).toBeVisible();
  await expect(page.locator('.items .coin-tag')).toHaveCount(0);
  await main(page, 'Done').tap();
  await expect(coins(page)).toHaveText('15');
  // The first result survives the repeat
  await page.goto('/?test#/profile/receipts');
  await page.waitForTimeout(500);
  await page.locator('.receipt-days section').filter({ has: page.locator('time[datetime="2026-12-22"]') }).getByRole('button').tap();
  await heading(page, 'Corner Minimart, 22 Dec');
  await expect(page.locator('.opened .adds')).toHaveText('Your receipt adds 2 new prices');
  await expect(page.locator('.purchases li')).toHaveText(['A 2.50', 'B 2.50']);
});

test('answer: a receipt from a clothes shop counts too', async ({ page }) => {
  await send(page, 'clothes');
  await expect(page.locator('.adds')).toHaveText('Nothing to compare yet');
  await expect(page.getByText(/best pick|new price/)).toHaveCount(0);
  await expect(page.locator('.purchases')).toContainText('102.60');
  await main(page, 'Done').tap();
  await expect(coins(page)).toHaveText('3');
  await page.goto('/?test#/profile');
  await expect(page.locator('.map').getByRole('button', { name: 'Uniqlo' })).toBeVisible();
  await page.goto('/?test#/profile/receipts');
  await page.waitForTimeout(500);
  await page.locator('.day-paper [data-receipt]').tap();
  await heading(page, /^Uniqlo, /);
});

test('answer: an order confirmation counts too', async ({ page }) => {
  await send(page, 'order');
  await expect(page.locator('.adds')).toHaveText('Nothing to compare yet');
  await expect(page.locator('.purchases li')).toHaveCount(2);
  await expect(page.locator('.purchases')).not.toContainText(/gift|delivery/i);
  await expect(page.locator('.purchases')).toContainText('$2,460.00');
  await main(page, 'Done').tap();
  await expect(coins(page)).toHaveText('2');
});

test('answer: a model number is shortened, never the word that says what it is', async ({ page }) => {
  const lines = { washer: 'SAMPLEBRAND WASHER ABC9024D5EF', fridge: 'SAMPLEMAKER FRIDGE AB-CDE46FG-HIJ-K' };
  const items = Object.entries(lines).map(([picture, line]) => ({ line, product: null, picture, quantity: 1, price: 123_000, paid: 123_000, sure: true }));
  await say(page, { shop: 'Sample Electrical', day: '2027-01-01', total: 246_000, newPrices: 0, prices: {}, items } as Answer);
  await snap(page);
  const rows = page.locator('.purchases li');
  await expect(rows).toHaveCount(2);
  for (const [i, [picture, line]] of Object.entries(lines).entries()) {
    await expect(rows.nth(i)).toContainText(new RegExp(line.split(' ')[1]!));
    await expect(rows.nth(i).locator(`[data-picture="${picture}"]`)).toBeVisible();
  }
});

test('opened: the day stays whole beside a shop that nearly fits', async ({ page }) => {
  await say(page, { shop: 'Sample Electrical', day: '2027-01-01', total: 300, newPrices: 0, prices: {}, items: [{ line: 'A', product: null, picture: null, quantity: 1, price: 300, paid: 300, sure: true }] } as Answer);
  await snap(page);
  await main(page, 'Done').tap();
  await page.goto('/?test#/profile/receipts');
  await page.waitForTimeout(500);
  await page.locator('.day-paper [data-receipt]').tap();
  const title = page.locator('.opened .title');
  await expect(title).toHaveText('Sample Electrical, 1 Jan');
  // Less than a pixel too wide is enough to cut the day, and scrollWidth does not show that
  expect(await title.evaluate(el => el.firstElementChild!.getBoundingClientRect().width - el.getBoundingClientRect().width)).toBeLessThanOrEqual(0);
});

test('every-item: real items as they are printed, few and many, long and short', async ({ page }) => {
  const names = ['KANG KANG PREMIUM FRAGRANT THAI JASMINE RICE 5KG', 'OAT DRINK 1L', 'SUPERCALIFRAGILISTICEXPIALIDOCIOUSLYLONG'];
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const count of [1, 20]) {
    await page.unrouteAll();
    const items = Array.from({ length: count }, (_, i) => ({ line: names[i % 3]!, product: i % 3 === 1 ? 'Oatly Oat Drink 1L' : null, picture: null, quantity: 1 + (i % 2), price: 12345, paid: 12345 * (1 + (i % 2)), sure: true }));
    await say(page, { shop: 'Corner Minimart', day: '2026-12-26', total: items.reduce((sum, i) => sum + i.paid, 0), newPrices: 0, prices: {}, items } satisfies Answer);
    await snap(page);
    const bill = page.locator('.purchases');
    await expect(bill).toBeVisible();
    await expect(bill.locator('.fold svg, button.total')).toHaveCount(0);
    if (count === 1) {
      const before = await bill.boundingBox();
      await bill.tap();
      expect(await bill.boundingBox()).toEqual(before);
    } else {
      const list = bill.getByRole('list');
      const shown = await list.evaluate(el => el.clientHeight / el.firstElementChild!.getBoundingClientRect().height);
      expect(shown % 1).toBeCloseTo(0.5, 1);
      await expect(list).toHaveAttribute('tabindex', '0');
      await list.press('End');
      await expect(list.getByRole('listitem').last()).toBeInViewport({ ratio: 0.99 });
      await list.press('Home');
      await expect(list.getByRole('listitem').first()).toBeInViewport({ ratio: 0.99 });
    }
    const rows = bill.getByRole('listitem');
    await expect(rows).toHaveCount(count);
    await expect(rows.locator('.pic > svg:first-child')).toHaveCount(count);
    await expect(rows.first().locator('.what')).toHaveText(/^KANG KANG.*5KG$/);
    await expect(rows.first().getByRole('button')).toHaveAccessibleName(`Like ${names[0]}, paid $123.45`);
    if (count > 1) await expect(rows.nth(1)).toHaveText('2 × OAT DRINK 1L 246.90');
    const wrong = await bill.evaluate(bill => {
      const paper = bill.getBoundingClientRect();
      const text = (el: Element) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return range.getBoundingClientRect();
      };
      const sum = text(bill.querySelector('.money b')!);
      return [
        paper.top < 0 || paper.bottom > document.querySelector('.main-button')!.getBoundingClientRect().top,
        sum.left < paper.left || sum.right > paper.right,
        ...[...bill.querySelectorAll('li')].map(row => text(row.querySelector('.what')!).right + 4 > text(row.querySelector('.paid')!).left),
      ];
    });
    expect(wrong).not.toContain(true);
    await main(page, 'Done').tap();
  }
});

test('scroll-receipt: swipe the purchases immediately after a photo and from My receipts', async ({ page }) => {
  const items = Array.from({ length: 20 }, (_, i) => ({ line: `Tea ${i + 1}`, product: null, picture: null, quantity: 1, price: 100, paid: 100, sure: true }));
  await say(page, { shop: 'Corner Minimart', day: '2026-12-26', total: 2000, newPrices: 0, prices: {}, items } satisfies Answer);
  await snap(page);
  for (const opened of [false, true]) {
    if (opened) {
      await main(page, 'Done').tap();
      await page.goto('/?test#/profile/receipts');
      await page.waitForTimeout(500);
      await page.locator('.day-paper [data-receipt]').tap();
    }
    const list = page.getByRole('list', { name: 'What you bought' });
    await expect(list.getByRole('listitem')).toHaveCount(items.length);
    await expect(page.locator('.fold svg, button.total')).toHaveCount(0);
    await expect(page.locator('.total')).toContainText('You paid$20.00');
    await expect(list).toHaveCSS('transition-duration', '0s');
    await page.locator('.purchases').evaluate(async el => {
      await Promise.all(el.getAnimations({ subtree: true }).map(animation => animation.finished));
    });
    const fixed = () => page.locator('.total, .main-button').evaluateAll(all => all.map(el => el.getBoundingClientRect().top));
    const before = await fixed();
    const box = (await list.boundingBox())!;
    const x = box.x + box.width / 2;
    await swipe(page, { x, y: box.y + box.height - 25 }, { x, y: box.y + 25 });
    await expect.poll(() => list.evaluate(el => el.scrollTop)).toBeGreaterThan(20);
    expect(await fixed()).toEqual(before);
    await expect(page.locator('.total')).toBeInViewport({ ratio: 1 });
    if (!opened) await expect(main(page, 'Done')).toBeInViewport({ ratio: 1 });
  }
});

test('trouble: without the server, nothing is lost', async ({ page }) => {
  await page.route(`${SERVER}/receipts*`, route => route.abort());
  await snap(page);
  await heading(page, "I can't read it right now");
  await page.waitForTimeout(300);
  await page.unroute(`${SERVER}/receipts*`);
  await main(page, 'Try again').tap();
  await expect(page.locator('.items')).toBeVisible();
  const photos = await photosOf(page);
  expect(photos).toHaveLength(2);
  expect(photos[0]!.equals(photos[1]!)).toBe(true);
});

test('trouble: the cross, no receipt, and enough for today', async ({ page }) => {
  await send(page, 'broken');
  await heading(page, "I can't read it right now");
  await page.waitForTimeout(300);
  await main(page, 'Close').tap();
  await expect(coins(page)).toHaveText('0');
  await send(page, 'not-a-receipt');
  await heading(page, 'No receipt in the photo');
  await page.waitForTimeout(300);

  await (await album(page, 'Try again')).setFiles([]);
  await main(page, 'Close').tap();
  await send(page, 'too-many');
  await heading(page, "That's all for today");
  await page.waitForTimeout(300);
  await main(page, 'Done').tap();
  await expect(coins(page)).toHaveText('0');
});

test('trouble: the walk goes on while the answer is slow, and leaving adds nothing', async ({ page }) => {
  await send(page, 'slow');
  await page.waitForTimeout(3000);
  await expect(page.locator('.loading')).toBeVisible();
  await expect(main(page, 'Skip to the result')).toHaveCount(0);
  await page.goBack();

  await expect(coins(page)).toHaveText('0');
  await page.waitForTimeout(6000);
  await expect(coins(page)).toHaveText('0');
});

test('trouble: no answer ends within 30 seconds', async ({ page }) => {
  test.setTimeout(45_000);
  await send(page, 'stuck');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("I can't read it right now", { timeout: 30_000 });
});
