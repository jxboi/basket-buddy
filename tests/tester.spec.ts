import { expect, test, type Page } from '@playwright/test';
import type { Answer } from '../src/answer';
import { FAKES, type Fake } from '../src/fakes';

// The app for invited testers, with the server's fake reader on port 4174

const SERVER = 'http://localhost:4174';
const main = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const heading = (page: Page, text: string | RegExp) => expect(page.getByRole('heading', { level: 1 })).toHaveText(text);
const pretend = (page: Page, fake: Fake) => page.locator('.test-control').getByRole('button', { name: FAKES[fake], exact: true }).tap();
const coins = (page: Page) => page.locator('.opening .coin-tag');

/** From the opening screen to a photo on its way. */
async function snap(page: Page) {
  await page.waitForTimeout(300);
  await main(page, 'Snap my receipt').tap();
  await page.waitForTimeout(500);
  const ok = main(page, 'OK');
  if (await ok.isVisible()) await ok.tap();
  await expect(page.locator('.camera.live')).toBeVisible();
  await page.waitForTimeout(200);
  await main(page, 'Take photo').tap();
  await expect(page.locator('.loading')).toBeVisible();
}
async function send(page: Page, fake: Fake) {
  await pretend(page, fake);
  await snap(page);
}
/** Instead of the server. */
const say = (page: Page, answer: object, status = 200) => page.route(`${SERVER}/receipts*`, route => route.fulfill({ status, json: answer, headers: { 'Access-Control-Allow-Origin': '*' } }));

let problems: string[] = [];
// The small headless browser has no camera, not even a pretend one
test.use({ channel: 'chromium', launchOptions: { args: ['--use-fake-device-for-media-stream'] }, permissions: ['camera'] });
test.beforeEach(async ({ page }) => {
  problems = [];
  page.on('pageerror', e => problems.push(e.message));
  // Playwright does not see the photo in a request, so the page keeps what it sends
  await page.addInitScript(() => {
    const real = window.fetch;
    const sent: Blob[] = ((window as any).sent = []);
    window.fetch = (to, how) => {
      if (how?.body instanceof Blob) sent.push(how.body);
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
  await heading(page, "I'll find where it's cheaper");
  await page.goto('/?test#/sign-in');
  await expect(page.locator('.opening')).toBeVisible();
  await page.goto('/?test#/profile/me');
  await expect(page.locator('.menu button')).toHaveText(['Pick your animal']);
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

test('camera: told once, on only while it shows, and a small photo', async ({ page }) => {
  await page.evaluate(() => {
    const ask = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    const all: MediaStream[] = ((window as any).streams = []);
    navigator.mediaDevices.getUserMedia = async want => {
      const stream = await ask(want);
      all.push(stream);
      return stream;
    };
  });
  const live = () => page.evaluate(() => (window as any).streams.map((s: MediaStream) => s.getTracks()[0]!.readyState));
  await page.waitForTimeout(300);
  await main(page, 'Snap my receipt').tap();
  await expect(page.getByRole('dialog')).toHaveText("Your photo is read by AI, and we don't keep it. We only keep the prices and the shop.OK");
  expect(await live()).toEqual([]);
  await page.waitForTimeout(400);
  await main(page, 'OK').tap();
  await expect(page.locator('.camera.live')).toBeVisible();
  expect(await live()).toEqual(['live']);
  await main(page, 'Close camera').tap();
  await expect(page.locator('.opening')).toBeVisible();
  expect(await live()).toEqual(['ended']);
  await page.waitForTimeout(300);
  await main(page, 'Snap my receipt').tap();
  await expect(page.locator('.camera.live')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('camera: the message slides away, and a double tap on "OK" takes no photo', async ({ page }) => {
  await page.waitForTimeout(300);
  await main(page, 'Snap my receipt').tap();
  await page.waitForTimeout(500);
  const [there, half] = await page.evaluate(async () => {
    const top = () => document.querySelector('.promise')?.getBoundingClientRect().top ?? NaN;
    const first = top();
    document.querySelector<HTMLElement>('.promise .main-button')!.click();
    await new Promise(done => setTimeout(done, 180));
    return [first, top()];
  });
  expect(half).toBeGreaterThan(there! + 5);
  await expect(page.locator('.promise')).toHaveCount(0);
  await expect(main(page, 'Take photo')).toBeFocused();

  await page.evaluate(() => localStorage.clear());
  await page.goto('about:blank');
  await page.goto('/?try=test&test');
  await page.waitForTimeout(300);
  await main(page, 'Snap my receipt').tap();
  await page.waitForTimeout(500);
  const { x, y, width, height } = (await main(page, 'OK').boundingBox())!;
  await page.touchscreen.tap(x + width / 2, y + height / 2);
  await page.waitForTimeout(80);
  await page.touchscreen.tap(x + width / 2, y + height / 2);
  await page.waitForTimeout(700);
  await expect(page.locator('.camera.live')).toBeVisible();
  // The way out works before the message is answered too
  await page.evaluate(() => localStorage.clear());
  await page.goto('about:blank');
  await page.goto('/?try=test&test');
  await page.waitForTimeout(300);
  await main(page, 'Snap my receipt').tap();
  await page.waitForTimeout(500);
  await main(page, 'Close camera').tap();
  await expect(page.locator('.opening')).toBeVisible();
});

test('camera: refused, so the photo picker opens, and the photo is upright, small and without a place', async ({ page, context }) => {
  await context.clearPermissions();
  await page.waitForTimeout(300);
  await main(page, 'Snap my receipt').tap();
  await page.waitForTimeout(500);
  await main(page, 'OK').tap();
  await heading(page, 'Pick a photo of your receipt');
  // 3000 by 1500 pixels, lying on its side: EXIF says turn it, and where it was taken
  const plain = await page.evaluate(async () => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 3000, height: 1500 });
    canvas.getContext('2d')!.fillRect(0, 0, 3000, 1500);
    const blob = await new Promise<Blob>(done => canvas.toBlob(b => done(b!), 'image/jpeg'));
    return [...new Uint8Array(await blob.arrayBuffer())];
  });
  const exif = Buffer.from('45786966000049492a00080000000100120103000100000006000000000000005345435245542d504c414345', 'hex');
  const app1 = Buffer.concat([Buffer.from([0xff, 0xe1, 0, exif.length + 2]), exif]);
  const photo = Buffer.concat([Buffer.from(plain.slice(0, 2)), app1, Buffer.from(plain.slice(2))]);
  const picker = page.waitForEvent('filechooser');
  await main(page, 'Pick a photo').tap();
  await (await picker).setFiles({ name: 'photo.jpg', mimeType: 'image/jpeg', buffer: photo });
  await expect(page.locator('.loading')).toBeVisible();
  const [body] = await photosOf(page);
  expect(photo.includes('SECRET-PLACE')).toBe(true);
  expect(body!.includes('SECRET-PLACE')).toBe(false);
  const size = await page.evaluate(async bytes => {
    const { width, height } = await createImageBitmap(new Blob([new Uint8Array(bytes)]));
    return [width, height];
  }, [...body!]);
  expect(size).toEqual([1000, 2000]);
  await expect(page.locator('.items')).toBeVisible();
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
    const blob = await new Promise<Blob>(done => canvas.toBlob(b => done(b!), 'image/jpeg'));
    return [...new Uint8Array(await blob.arrayBuffer())];
  }, [width, height]);
  const exif = Buffer.from('45786966000049492a00080000000100120103000100000006000000000000005345435245542d504c414345', 'hex');
  const app1 = Buffer.concat([Buffer.from([0xff, 0xe1, 0, exif.length + 2]), exif]);
  return Buffer.concat([Buffer.from(plain.slice(0, 2)), app1, Buffer.from(plain.slice(2))]);
}
/** From the opening screen to the album. */
async function album(page: Page) {
  await page.waitForTimeout(300);
  await main(page, 'Snap my receipt').tap();
  await page.waitForTimeout(500);
  const ok = main(page, 'OK');
  if (await ok.isVisible()) await ok.tap();
  await expect(page.locator('.camera.live')).toBeVisible();
  await expect(page.locator('.promise')).toHaveCount(0);
  return openAlbum(page);
}
async function openAlbum(page: Page) {
  const picker = page.waitForEvent('filechooser');
  await main(page, 'Pick a photo').tap();
  return picker;
}
const asFile = (buffer: Buffer) => ({ name: 'photo.jpg', mimeType: 'image/jpeg', buffer });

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
    return [picture.width, picture.height, green(100), green(1900)];
  }, [...body!]);
  expect(seen).toEqual([1500, 2000, false, true]);
  await main(page, 'Done').tap();
  await snap(page);
  await expect(page.locator('.items .item')).toHaveCount(5);
  await expect(page.locator('.items .coin-tag')).toHaveCount(0);
});

test('album: after the message only, and closing it leaves one working camera', async ({ page }) => {
  await page.evaluate(() => {
    const ask = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    const all: MediaStream[] = ((window as any).streams = []);
    navigator.mediaDevices.getUserMedia = async want => {
      const stream = await ask(want);
      all.push(stream);
      return stream;
    };
  });
  const live = () => page.evaluate(() => (window as any).streams.filter((s: MediaStream) => s.getTracks()[0]!.readyState === 'live').length);
  await page.waitForTimeout(300);
  await main(page, 'Snap my receipt').tap();
  await page.waitForTimeout(500);
  await expect(page.locator('.sheet')).toHaveAttribute('inert');
  await main(page, 'OK').tap();
  await expect(page.locator('.camera.live')).toBeVisible();
  await expect(page.locator('.promise')).toHaveCount(0);
  // The phone took the camera away for its own, and says twice that it is back
  await page.evaluate(() => {
    (window as any).streams[0].getTracks()[0].stop();
    const picker = document.querySelector('input[type=file]')!;
    picker.dispatchEvent(new Event('cancel'));
    picker.dispatchEvent(new Event('cancel'));
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(live).toBe(1);
  await expect(page.locator('.camera.live')).toBeVisible();
  await page.waitForTimeout(500);
  expect(await live()).toBe(1);
  await main(page, 'Take photo').tap();
  await expect(page.locator('.items')).toBeVisible();
  expect(await live()).toBe(0);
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

test('album: a bad photo without a camera leads straight to the album', async ({ page, context }) => {
  await context.clearPermissions();
  const photo = asFile(await lying(page, 1200, 900));
  await pretend(page, 'blurred');
  await page.waitForTimeout(300);
  await main(page, 'Snap my receipt').tap();
  await page.waitForTimeout(500);
  await main(page, 'OK').tap();
  await heading(page, 'Pick a photo of your receipt');
  await expect(page.locator('.promise')).toHaveCount(0);
  await (await openAlbum(page)).setFiles(photo);
  await heading(page, 'Oops, this bit is blurry');
  await expect(page.locator('.take button')).toHaveCount(1);
  await pretend(page, 'fairprice');
  await page.waitForTimeout(300);
  await (await openAlbum(page)).setFiles(photo);
  await expect(page.locator('.items')).toBeVisible();
});

test('album: closing the camera drops the photo, also when it opens again at once', async ({ page }) => {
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
  await main(page, 'Close camera').tap();
  await expect(page.locator('.opening')).toBeVisible();
  await page.waitForTimeout(300);
  await main(page, 'Snap my receipt').tap();
  await expect(page.locator('.camera.live')).toBeVisible();
  expect(await page.evaluate(() => (window as any).opened)).toBeUndefined();
  await page.waitForFunction(() => (window as any).opened);
  await page.waitForTimeout(500);
  await expect(page.locator('.camera.live')).toBeVisible();
  expect(await photosOf(page)).toEqual([]);
  // The camera still works
  await main(page, 'Take photo').tap();
  await expect(page.locator('.items')).toBeVisible();
});

test('album: a file that is no photo says so, and leads back', async ({ page }) => {
  await (await album(page)).setFiles(asFile(Buffer.from('not a photo')));
  await heading(page, "I can't open this photo");
  expect(await photosOf(page)).toEqual([]);
  await page.waitForTimeout(300);
  await main(page, 'Try again').tap();
  await expect(page.locator('.camera.live')).toBeVisible();
});

test('album: not a second button without a camera, and not on the public page', async ({ page, context }) => {
  await context.clearPermissions();
  await page.waitForTimeout(300);
  await main(page, 'Snap my receipt').tap();
  await page.waitForTimeout(500);
  await main(page, 'OK').tap();
  await heading(page, 'Pick a photo of your receipt');
  await expect(main(page, 'Pick a photo')).toHaveCount(1);
  await page.evaluate(() => localStorage.removeItem('basket-buddy/try'));
  await page.goto('about:blank');
  await page.goto('/#/camera');
  await expect(main(page, 'Take photo')).toBeVisible();
  await expect(main(page, 'Pick a photo')).toHaveCount(0);
});

/** The camera is refused, and the message is answered. */
async function refuse(page: Page) {
  await page.context().clearPermissions();
  await page.waitForTimeout(300);
  await main(page, 'Snap my receipt').tap();
  await page.waitForTimeout(500);
  await main(page, 'OK').tap();
  await heading(page, 'Pick a photo of your receipt');
  await expect(page.locator('.promise')).toHaveCount(0);
}

/** Another app was in front. */
const comeBack = (page: Page) => page.evaluate(() => {
  for (const hidden of [true, false]) {
    Object.defineProperty(document, 'hidden', { value: hidden, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  }
});

test('camera: refused, then allowed in the settings, comes on without a tap', async ({ page }) => {
  await refuse(page);
  await page.context().grantPermissions(['camera']);
  await comeBack(page);
  await expect(page.locator('.camera.live')).toBeVisible();
});

test('camera: "Use the camera" with the keyboard leads on to the round button', async ({ page }) => {
  await refuse(page);
  await page.context().grantPermissions(['camera']);
  await main(page, 'Use the camera').press('Enter');
  await expect(page.locator('.camera.live')).toBeVisible();
  await expect(main(page, 'Take photo')).toBeFocused();
});

test('camera: a double tap on "Use the camera" takes no photo, and asks once', async ({ page }) => {
  await refuse(page);
  await page.evaluate(() => {
    const ask = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = want => {
      (window as any).asked = ((window as any).asked ?? 0) + 1;
      return ask(want);
    };
  });
  const { x, y, width, height } = (await main(page, 'Use the camera').boundingBox())!;
  const at = [x + width / 2, y + height / 2] as const;
  const twice = async (apart: number) => {
    await page.touchscreen.tap(...at);
    await page.waitForTimeout(apart);
    await page.touchscreen.tap(...at);
  };
  // Refused at once, without a question
  await twice(100);
  await heading(page, 'The camera is still off');
  expect(await page.evaluate(() => (window as any).asked)).toBe(1);
  await page.waitForTimeout(700);
  await page.context().grantPermissions(['camera']);
  // The second tap finds the round button in the same place. The page does it by itself, because a busy computer can take longer than a double tap.
  await page.evaluate(() => {
    const watch = new MutationObserver(() => {
      const button = document.querySelector<HTMLElement>('.camera.live button[aria-label="Take photo"]');
      if (!button) return;
      watch.disconnect();
      setTimeout(() => {
        button.click();
        (window as any).tapped = true;
      }, 150);
    });
    watch.observe(document.body, { subtree: true, childList: true, attributes: true });
  });
  await page.touchscreen.tap(...at);
  await expect.poll(() => page.evaluate(() => (window as any).tapped)).toBe(true);
  await page.waitForTimeout(700);
  await expect(page.locator('.camera.live')).toBeVisible();
  expect(await photosOf(page)).toEqual([]);
  // And it works after that
  await main(page, 'Take photo').tap();
  await expect(page.locator('.items')).toBeVisible();
});

test('camera: refused, and "Use the camera" asks again straight from the tap', async ({ page }) => {
  // Safari shows its question again only when nothing comes between the tap and the asking
  await page.evaluate(() => {
    const ask = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = want => {
      ((window as any).from ??= []).push(window.event?.type);
      return ask(want);
    };
  });
  await refuse(page);
  await main(page, 'Use the camera').tap();
  await heading(page, 'The camera is still off');
  await expect(page.locator('.sheet p')).toHaveText("Allow it for this page in your browser's settings");
  expect(await page.evaluate(() => (window as any).from.at(-1))).toBe('click');
  // Coming back from another app asks nothing, and the screen stays as it is
  const asked = await page.evaluate(() => (window as any).from.length);
  await comeBack(page);
  await page.waitForTimeout(600);
  await heading(page, 'The camera is still off');
  expect(await page.evaluate(() => (window as any).from.length)).toBe(asked);
  // The album still works, and nothing is cut off
  await expect(main(page, 'Pick a photo')).toBeInViewport({ ratio: 1 });
  await expect(main(page, 'Use the camera')).toBeInViewport({ ratio: 1 });
  await page.context().grantPermissions(['camera']);
  await main(page, 'Use the camera').tap();
  await expect(page.locator('.camera.live')).toBeVisible();
  await expect(main(page, 'Use the camera')).toHaveCount(0);
  // The second half of a double tap would come before this
  await page.waitForTimeout(600);
  await main(page, 'Take photo').tap();
  await expect(page.locator('.items')).toBeVisible();
});

test('camera: a phone without one does not offer it', async ({ page }) => {
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('', 'NotFoundError'); };
  });
  await refuse(page);
  await expect(main(page, 'Use the camera')).toHaveCount(0);
});

test('cut-off-real: an empty receipt after a blurry one can be closed', async ({ page }) => {
  await send(page, 'blurred');
  await heading(page, 'Oops, this bit is blurry');
  await expect(page.getByAltText('Your photo')).toBeVisible();
  await pretend(page, 'cut-off');
  await page.waitForTimeout(300);
  await main(page, 'Take it again').tap();
  await heading(page, 'Fit the whole receipt');
  await expect(page.locator('.camera.live')).toBeVisible();
  await main(page, 'Take photo').tap();
  await heading(page, 'Oops, the end is cut off');
  await page.waitForTimeout(300);
  await main(page, 'Close').tap();
  await expect(coins(page)).toHaveText('0');
  // Coming back starts afresh
  await page.waitForTimeout(300);
  await main(page, 'Snap my receipt').tap();
  await heading(page, 'Fit the whole receipt');
});

const cutOff = (page: Page) => page.getByRole('dialog', { name: 'Your receipt is cut off' });
const sentPhotos = (page: Page) => page.evaluate(() => (window as any).sent.length as number);

test('cut-off-real: "Yes" shows the result at once, and the whole receipt earns only the rest', async ({ page }) => {
  await send(page, 'cut-items');
  await expect(cutOff(page)).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('.camera img')).toBeVisible();
  await page.waitForTimeout(600);
  await main(page, 'Yes, use it').tap();
  await expect(page.locator('.items .coin-tag')).toHaveText('+6');
  expect(await sentPhotos(page)).toBe(1);
  await page.reload();
  await expect(page.locator('.items')).toBeVisible();
  await main(page, 'Done').tap();
  await expect(coins(page)).toHaveText('6');

  await send(page, 'fairprice');
  await expect(page.locator('.items .coin-tag')).toHaveText('+2');
  await main(page, 'Done').tap();
  await expect(coins(page)).toHaveText('8');

  await send(page, 'cut-items');
  await expect(cutOff(page)).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(600);
  await main(page, 'Yes, use it').tap();
  await expect(page.locator('.items .item').first()).toBeVisible();
  await expect(page.locator('.items .coin-tag')).toHaveCount(0);
  await page.goto('/?test#/jar');
  await heading(page, '8 coins');
  await expect(page.locator('.slip[data-receipt]')).toHaveCount(1);
});

test('cut-off-real: "At least" when there is nothing to compare', async ({ page }) => {
  await send(page, 'cut-no-prices');
  await expect(cutOff(page)).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(600);
  await main(page, 'Yes, use it').tap();
  await expect(page.locator('.total')).toContainText('At least');
  await expect(page.locator('.total')).toContainText('$17.60');
  await expect(page.getByText('You paid')).toHaveCount(0);
  await main(page, 'Done').tap();
  await expect(coins(page)).toHaveText('4');
});

test('cut-off-real: "No" goes to the picker, and cancelling leaves nothing, even without a shop', async ({ page }) => {
  await send(page, 'cut-no-shop');
  await expect(cutOff(page)).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(600);
  const [next] = await Promise.all([page.waitForEvent('filechooser'), main(page, 'No, pick another').tap()]);
  expect(await next.element().getAttribute('capture')).toBeNull();
  await next.setFiles([]);
  await expect(coins(page)).toHaveText('0');
  expect(await sentPhotos(page)).toBe(1);
  await page.goto('/?test#/jar');
  await heading(page, '0 coins');
  await expect(page.locator('.slip[data-receipt]')).toHaveCount(0);
});

test.describe('Android', () => {
  test.use({ userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile Safari/537.36' });
  for (const close of ['Escape', 'Back'] as const) test(`cut-off-real: "No" offers camera or photos, ${close} leaves the opening screen`, async ({ page }) => {
    await send(page, 'cut-no-shop');
    await expect(cutOff(page)).toBeVisible();
    await main(page, 'No, pick another').press('Enter');
    await expect(main(page, 'Take a photo')).toBeFocused();
    await expect(main(page, 'Pick from my photos')).toBeVisible();
    if (close === 'Back') await page.goBack();
    else await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(coins(page)).toHaveText('0');
    expect(await sentPhotos(page)).toBe(1);
  });
});

test('cut-off-real: without a camera "No" opens the album', async ({ page, context }) => {
  await context.clearPermissions();
  const photo = asFile(await lying(page, 1200, 900));
  await pretend(page, 'cut-items');
  await page.waitForTimeout(300);
  await main(page, 'Snap my receipt').tap();
  await page.waitForTimeout(500);
  await main(page, 'OK').tap();
  await heading(page, 'Pick a photo of your receipt');
  await page.waitForTimeout(600);
  const [first] = await Promise.all([page.waitForEvent('filechooser'), main(page, 'Pick a photo').tap()]);
  await first.setFiles(photo);
  await expect(cutOff(page)).toBeVisible({ timeout: 10_000 });
  await pretend(page, 'fairprice');
  await page.waitForTimeout(600);
  const [second] = await Promise.all([page.waitForEvent('filechooser'), main(page, 'No, pick another').tap()]);
  await second.setFiles(photo);
  await expect(page.locator('.items')).toBeVisible({ timeout: 10_000 });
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
  await page.goto('/?test#/jar');
  await expect(page.locator('.slip[data-receipt]')).toHaveCount(1);
  await page.goto('/?test#/profile');
  await expect(page.locator('.map .shop:not(.away)')).toHaveText(['FairPrice']);
  await page.goto('/?test#/profile/likes');
  await expect(page.locator('.liked button')).toHaveAttribute('aria-label', 'Like SongHe Thai Rice 5kg, 14.10 at Sheng Siong');
});

test('answer: a shop and items without a drawing', async ({ page }) => {
  await send(page, 'mixed');
  await expect(page.locator('.item')).toHaveCount(3);
  await expect(page.locator('.item').filter({ hasText: '2 × Koka' })).toContainText('−$0.50');
  await page.waitForTimeout(300);
  await page.locator('.total').tap();
  await expect(page.locator('.other > svg')).toHaveCount(3);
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
  // The same face ten times would be too much
  await expect(page.locator('.item ellipse')).toHaveCount(0);
  await page.locator('.total').tap();
  await expect(page.locator('.other')).toHaveText(/15 x 38g ?9\.00$/);
  await main(page, 'Done').tap();

  await page.goto('/?test#/jar');
  const slip = page.locator('.slip[data-receipt]');
  const paper = await slip.boundingBox();
  for (const line of await slip.locator('.from > span > span').all()) {
    const box = (await line.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(paper!.x);
    expect(box.x + box.width).toBeLessThanOrEqual(paper!.x + paper!.width);
  }
  await page.waitForTimeout(500);
  await slip.tap();
  await expect(page.locator('.opened .title')).toHaveText(/^Mustafa Centre\.\.\., \d+ \w+$/);
});

test('answer: ordinary shop names fit on their receipts in the jar, above the coins', async ({ page }) => {
  const names = ['Hao Mart Food Hall Toa Payoh', 'Prime Supermarket (1996) Pte Ltd', 'Ang Mo Supermarket'];
  for (const [i, shop] of names.entries()) {
    await page.unrouteAll();
    await say(page, { shop, day: '2026-12-27', total: 900 + i, newPrices: 0, prices: {}, items: [{ line: 'X', product: 'X', picture: null, quantity: 1, price: 900 + i, paid: 900 + i, sure: true }] } satisfies Answer);
    await snap(page);
    await main(page, 'Done').tap();
  }
  await page.goto('/?test#/jar');
  await page.waitForTimeout(500);
  const slips = page.locator('.slip[data-receipt]');
  await expect(slips).toHaveCount(3);
  const outside = await slips.evaluateAll(all => all.flatMap(slip => {
    // As if it hung straight
    slip.style.transform = 'none';
    const paper = slip.getBoundingClientRect();
    const coins = slip.querySelector('b')!.getBoundingClientRect();
    return [...slip.querySelectorAll('.from > span > span')].filter(line => {
      const range = document.createRange();
      range.selectNodeContents(line);
      const box = range.getBoundingClientRect();
      return box.left < paper.left || box.right > paper.right || box.bottom > coins.top + 2;
    }).map(line => `${line.textContent} on ${slip.textContent}`);
  }));
  expect(outside).toEqual([]);
  for (const slip of await slips.all()) expect(await slip.locator('.from > span > span').count()).toBeLessThanOrEqual(2);
});

test('answer: no question, and a doubtful item is shown as printed', async ({ page }) => {
  await send(page, 'donki');
  await expect(page.locator('.item')).toHaveCount(3);
  await page.waitForTimeout(300);
  await page.locator('.total').tap();
  await expect(page.locator('.other').filter({ hasText: 'Meiji Milk' })).toHaveCount(1);
  await expect(page.locator('.other').filter({ hasText: 'Lipton' })).toContainText('5.60 at Giant on');
});

test('answer: how far a shop is, and a far one is last and not counted', async ({ page }) => {
  await send(page, 'mixed');
  const rows = page.locator('.item');
  const told = [/SongHe.*−\$0\.80 at Sheng Siong 600 m away$/, /Koka.*−\$0\.50 at Sheng Siong 1\.4 km away$/, /Owl.*−\$0\.30 at Sheng Siong Far, 18 km$/];
  await expect(rows).toHaveText(told);
  await expect(rows.last()).toHaveAccessibleName('Like Owl Kopi-O 30s, $0.30 less at Sheng Siong, Far, 18 km');
  await expect(page.locator('.total')).toContainText(/−\$1\.30\s*35\.95\s*34\.65/);
  await expect(page.getByText('nearby')).toHaveCount(0);
  await main(page, 'Done').tap();
  await page.goto('/?test#/jar');
  await page.waitForTimeout(500);
  await page.locator('.slip[data-receipt]').tap();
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
    await page.goto('/?test#/jar');
    await page.waitForTimeout(500);
    await page.locator('.slip[data-receipt]').tap();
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
  await main(page, 'Done').tap();
  await expect(coins(page)).toHaveText('0');
  await page.goto('/?test#/jar');
  await expect(page.locator('.slip[data-receipt]')).toHaveCount(0);
});

test('answer: without a shop it is called "Shop?" and is not on the map', async ({ page }) => {
  await send(page, 'no-shop');
  await expect(page.locator('.item')).toHaveCount(3);
  await main(page, 'Done').tap();
  await expect(coins(page)).toHaveText('6');
  await page.goto('/?test#/profile');
  await expect(page.locator('.map .shop:not(.away):not(.first)')).toHaveCount(0);
  await expect(page.locator('.map .shop.first')).toBeVisible();
  await page.goto('/?test#/jar');
  await page.waitForTimeout(500);
  await page.locator('.slip[data-receipt]').tap();
  await expect(page.locator('.opened .title')).toHaveText(/^Shop\?, /);
});

const unknown: Answer = {
  shop: 'Corner Minimart', day: '2026-12-26', total: 500, newPrices: 2,
  items: ['A', 'B'].map(line => ({ line, product: `Product ${line} 1kg`, picture: null, quantity: 1, price: 250, paid: 250, sure: true })),
  prices: { 'Product A 1kg': { 'Corner Minimart': { price: 250, day: '2026-12-26' } } },
};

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
  await page.goto('/?test#/jar');
  await page.waitForTimeout(500);
  await page.locator('.slip[data-receipt]').last().tap();
  await heading(page, /^Corner Minimart, /);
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
  await page.goto('/?test#/jar');
  await page.waitForTimeout(500);
  await page.locator('.slip[data-receipt]').tap();
  await heading(page, /^Uniqlo, /);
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
    const arrow = bill.getByRole('button', { name: /Show all items/ });
    const folded = await bill.boundingBox();
    if (count === 1) {
      await expect(arrow).toHaveCount(0);
      await bill.tap();
      expect(await bill.boundingBox()).toEqual(folded);
    } else {
      const list = bill.getByRole('list');
      const shown = await list.evaluate(el => el.clientHeight / el.firstElementChild!.getBoundingClientRect().height);
      expect(shown % 1).toBeCloseTo(0.5, 1);
      await arrow.press('Enter');
      await expect(bill.getByRole('button', { name: /Show fewer items/ })).toHaveAttribute('aria-expanded', 'true');
      await expect(list.getByRole('listitem').last()).toBeInViewport({ ratio: 0.99 });
      await list.press('Home');
      await expect(list.getByRole('listitem').first()).toBeInViewport({ ratio: 0.99 });
    }
    const rows = bill.getByRole('listitem');
    await expect(rows).toHaveCount(count);
    await expect(rows.locator('svg')).toHaveCount(count);
    await expect(rows.first().locator('.what')).toHaveText(/^KANG KANG.*5KG$/);
    await expect(rows.first()).toHaveAccessibleName(names[0] + ', 123.45');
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
        ...[...bill.querySelectorAll('li')].map(row => text(row.querySelector('.what')!).right + 4 > text(row.lastElementChild!).left),
      ];
    });
    expect(wrong).not.toContain(true);
    await main(page, 'Done').tap();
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
  await heading(page, "I can't find a receipt");
  await page.waitForTimeout(300);
  await main(page, 'Try again').tap();
  await expect(page.locator('.camera.live')).toBeVisible();
  await main(page, 'Close camera').tap();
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
  await expect(page.locator('.camera')).toBeVisible();
  await page.waitForTimeout(6000);
  await expect(page.locator('.camera')).toBeVisible();
  await main(page, 'Close camera').tap();
  await expect(coins(page)).toHaveText('0');
});

test('trouble: no answer ends within 30 seconds', async ({ page }) => {
  test.setTimeout(45_000);
  await send(page, 'stuck');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("I can't read it right now", { timeout: 30_000 });
});
