import { expect, test, type CDPSession, type Locator, type Page } from '@playwright/test';

// One test for each feature in features.json, using the app by touch

const heading = (page: Page, text: string) => expect(page.getByRole('heading', { level: 1 })).toHaveText(text);
const main = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const middle = async (what: Locator) => {
  const b = (await what.boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
const shopButton = (page: Page, name: string) => page.locator('.shop', { hasText: name });

/** A real finger: down, a few moves, up. */
async function swipe(page: Page, from: { x: number; y: number }, to: { x: number; y: number }, during?: () => Promise<void>) {
  const touch: CDPSession = await page.context().newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: { x: number; y: number }[]) =>
    touch.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  await send('touchStart', [from]);
  for (let i = 1; i <= 8; i++) await send('touchMove', [{ x: from.x + ((to.x - from.x) * i) / 8, y: from.y + ((to.y - from.y) * i) / 8 }]);
  await during?.();
  await send('touchEnd', []);
}

async function toCoins(page: Page) {
  await page.waitForTimeout(260); // The app ignores the second half of a double tap
  await main(page, 'Snap my receipt').tap();
  await takePhoto(page);
  await heading(page, '+23 coins');
}
async function takePhoto(page: Page) {
  await page.waitForTimeout(260);
  await page.getByRole('button', { name: 'Take photo' }).tap();
  await page.waitForTimeout(260);
  await page.getByRole('button', { name: 'Skip to the result' }).tap();
}
const choose = (page: Page, name: string) => page.locator('.test-control').getByRole('button', { name }).tap();
async function toSavings(page: Page) {
  await toCoins(page);
  await main(page, 'See my savings').tap();
}
async function putToSleep(page: Page, ...names: string[]) {
  await page.goto('/#/profile');
  for (const name of names) {
    await shopButton(page, name).tap();
    await page.waitForTimeout(800);
    await shopButton(page, name).tap();
    await expect(shopButton(page, name)).toHaveAttribute('aria-pressed', 'false');
  }
  await page.getByRole('button', { name: 'Back' }).tap();
}

let problems: string[] = [];
test.beforeEach(async ({ page }) => {
  problems = [];
  page.on('console', m => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', e => problems.push(e.message));
  await page.goto('/');
});
test.afterEach(() => expect(problems).toEqual([]));

test('app-shell: no sideways scroll on any screen', async ({ page }) => {
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  await toSavings(page);
  for (const route of ['', 'camera', 'coins', 'savings', 'items', 'profile', 'jar']) {
    await page.goto(`/#/${route}`);
    expect(await fits(), route).toBe(true);
  }
});

test('tip-now: a tip straight away, evenly spaced', async ({ page }) => {
  await heading(page, 'Psst! Eggs are $7.50 today');
  await expect(page.getByText('At Giant. Poke me for more')).toBeVisible();
  await expect(main(page, 'Snap my receipt')).toBeInViewport({ ratio: 1 });
  await page.waitForTimeout(700);
  const box = async (css: string) => (await page.locator(css).boundingBox())!;
  const [tag, bubble, egg] = [await box('.coin-tag'), await box('.bubble'), await box('.jump > g > path >> nth=0')];
  expect(Math.abs(bubble.y - tag.y - tag.height - (egg.y - bubble.y - bubble.height))).toBeLessThan(1);
});

test('poke: grocery and words always match, however quick', async ({ page }) => {
  const basket = page.getByRole('button', { name: /^The basket/ });
  const pairs = [['rice', 'Rice is $2 off its usual'], ['milk', 'Skip milk at FairPrice'], ['eggs', 'Psst! Eggs are $7.50 today']];
  for (let i = 0; i < 9; i++) {
    await basket.dispatchEvent('click');
    await expect(page.locator('.jump')).toHaveAttribute('data-grocery', pairs[i % 3]![0]!);
    await heading(page, pairs[i % 3]![1]!);
  }
});

test('opening-corners: the jar and the dog', async ({ page }) => {
  await expect(page.locator('.coin-tag')).toHaveText('120');
  await page.locator('.coin-tag').tap();
  await heading(page, '120 coins');
  await page.getByRole('button', { name: 'Back' }).tap();
  await page.locator('.dog-button').tap();
  await heading(page, 'Hi, Mei!');
});

test('camera: a picture of the receipt, and the way out', async ({ page }) => {
  await main(page, 'Snap my receipt').tap();
  await expect(page.locator('.paper-photo g[transform^="translate"]')).toHaveCount(8);
  await expect(page.locator('.paper-photo')).toContainText('Total51.95');
  await page.getByRole('button', { name: 'Close camera' }).tap();
  await heading(page, 'Psst! Eggs are $7.50 today');
});

test('loading: moves on by itself', async ({ page }) => {
  await main(page, 'Snap my receipt').tap();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Take photo' }).tap();
  const start = Date.now();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('the shops...');
  await expect(page).toHaveURL(/coins/, { timeout: 6000 });
  expect(Date.now() - start).toBeGreaterThan(3000);
  expect(Date.now() - start).toBeLessThan(5000);
});

test('coins: added once, whatever happens', async ({ page }) => {
  await toCoins(page);
  await page.reload();
  await heading(page, '+23 coins');
  await main(page, 'See my savings').tap();
  await heading(page, 'Same groceries,$6.40 less');
  await page.goBack();
  await page.goForward();
  await page.goto('/#/jar');
  await heading(page, '143 coins');
});

test('savings: true to scale', async ({ page }) => {
  await toSavings(page);
  await heading(page, 'Same groceries,$6.40 less');
  for (const text of ['$51.95', '$45.55', '−$6.40']) await expect(page.getByText(text, { exact: true })).toBeVisible();
  const [paid, could] = await page.locator('.savings .paper').evaluateAll(all => all.map(p => (p as SVGGraphicsElement).getBBox().height));
  expect(could! / paid! / (45.55 / 51.95)).toBeCloseTo(1, 2);
});

test('items: what costs less, and where', async ({ page }) => {
  await toSavings(page);
  await page.waitForTimeout(260);
  await main(page, "See what's cheaper").tap();
  await expect(page.getByRole('listitem')).toHaveText([
    'RiceSheng Siong−$2.0014.9012.90', 'KopiSheng Siong−$1.207.806.60', 'MilkSheng Siong−$1.006.955.95',
    'EggsGiant−$1.408.907.50', 'Kitchen towelGiant−$0.806.906.10',
  ]);
  await expect(page.locator('.total')).toHaveText('All together−$6.4051.9545.55');
});

test('profile-map: who is awake', async ({ page }) => {
  await page.goto('/#/profile');
  await expect(page.locator('.shop[aria-pressed=true]')).toHaveText(['FairPrice', 'Sheng Siong', 'Giant']);
  await expect(page.locator('.shop[aria-pressed=false]')).toHaveText(['Cold Storage', 'Don Don Donki']);
  await page.locator('.coin-line').tap();
  await heading(page, '120 coins');
});

test('walk-dog: tap, tap again, drag, and empty grass', async ({ page }) => {
  await page.goto('/#/profile');
  const cold = shopButton(page, 'Cold Storage');
  await cold.tap();
  await expect(cold).toHaveAttribute('aria-pressed', 'true');
  await cold.tap();
  await expect(cold).toHaveAttribute('aria-pressed', 'false');
  await page.waitForTimeout(100);
  const donki = shopButton(page, 'Don Don Donki');
  await swipe(page, await middle(page.locator('.dog')), await middle(donki));
  await expect(donki).toHaveAttribute('aria-pressed', 'true');
  await page.waitForTimeout(800);
  const map = (await page.locator('.map').boundingBox())!;
  const grass = { x: map.x + map.width * 0.56, y: map.y + map.height * 0.9 };
  await swipe(page, await middle(page.locator('.dog')), grass);
  await page.waitForTimeout(900);
  const dog = await middle(page.locator('.dog'));
  expect(Math.hypot(dog.x - grass.x, dog.y - grass.y)).toBeLessThan(12);
  await expect(page.locator('.shop[aria-pressed=true]')).toHaveText(['FairPrice', 'Sheng Siong', 'Giant', 'Don Don Donki']);
});

test('walk-dog: one poke gives one hop', async ({ page }) => {
  await page.goto('/#/profile');
  const dog = page.locator('.dog');
  const moves = () => page.locator('.trot').evaluate(d => d.getAnimations().length);
  await dog.tap();
  expect(await moves()).toBe(1);
  await expect.poll(moves).toBe(0);
  const cold = shopButton(page, 'Cold Storage');
  await cold.tap();
  await expect(cold).toHaveAttribute('aria-pressed', 'true');
  expect(await moves()).toBe(0);
  const map = (await page.locator('.map').boundingBox())!;
  const grass = { x: map.x + map.width * 0.56, y: map.y + map.height * 0.9 };
  await swipe(page, await middle(dog), grass, () => expect.poll(moves).toBe(1));
  await expect(dog).not.toHaveClass(/carried/);
  expect(await moves()).toBe(0);
  await dog.tap();
  expect(await moves()).toBe(1);
});

test('move-shops: follow the finger, never cover, stay inside', async ({ page }) => {
  await page.goto('/#/profile');
  await page.waitForTimeout(1500);
  const giant = shopButton(page, 'Giant');
  const road = () => page.locator('.road').getAttribute('d');
  const before = await road();
  const from = await middle(giant);
  const sheng = await middle(shopButton(page, 'Sheng Siong'));
  await swipe(page, from, sheng, async () => {
    const off = async () => {
      const held = await middle(giant);
      return Math.hypot(held.x - sheng.x, held.y - sheng.y);
    };
    await expect.poll(off).toBeLessThan(3);
    expect(await road()).not.toBe(before);
  });
  await page.waitForTimeout(500);
  const boxes = await page.locator('.shop').evaluateAll(all => all.map(s => s.getBoundingClientRect().toJSON()));
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach(b => expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true)));
  await swipe(page, await middle(giant), { x: 2, y: page.viewportSize()!.height - 2 });
  await page.waitForTimeout(500);
  const [box, map] = [(await giant.boundingBox())!, (await page.locator('.map').boundingBox())!];
  expect(box.x).toBeGreaterThanOrEqual(map.x);
  expect(box.y + box.height).toBeLessThanOrEqual(map.y + map.height);
  await expect(page.locator('.shop[aria-pressed=true]')).toHaveText(['FairPrice', 'Sheng Siong', 'Giant']);
  await giant.focus();
  await page.keyboard.press('ArrowUp');
  await expect.poll(async () => (await giant.boundingBox())!.y).toBeLessThan(box.y - 5);
});

test('move-shops: every arrow key moves every shop from the first map', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/profile');
  for (const name of ['FairPrice', 'Sheng Siong', 'Giant', 'Cold Storage', 'Don Don Donki']) {
    for (const [key, axis, way] of [['ArrowUp', 'y', -1], ['ArrowDown', 'y', 1], ['ArrowLeft', 'x', -1], ['ArrowRight', 'x', 1]] as const) {
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      const button = shopButton(page, name);
      const before = (await button.boundingBox())![axis];
      await button.focus();
      await page.keyboard.press(key);
      expect(((await button.boundingBox())![axis] - before) * way, `${name} ${key}`).toBeGreaterThan(0.5);
    }
  }
});

for (const [asleep, title, could, items] of [
  ['Giant', 'Same groceries,$4.20 less', '$47.75', 3],
  ['Sheng Siong', 'Same groceries,$2.20 less', '$49.75', 2],
] as const) {
  test(`awake-compared: ${asleep} asleep`, async ({ page }) => {
    await putToSleep(page, asleep);
    await toSavings(page);
    await heading(page, title);
    await expect(page.getByText(could)).toBeVisible();
    await page.waitForTimeout(260);
    await main(page, "See what's cheaper").tap();
    await expect(page.getByRole('listitem')).toHaveCount(items);
    await page.goto('/#/profile');
    await shopButton(page, asleep).tap();
    await expect(shopButton(page, asleep)).toHaveAttribute('aria-pressed', 'true');
    await page.goto('/#/savings');
    await heading(page, 'Same groceries,$6.40 less');
  });
}

test('nothing-cheaper: a kind answer', async ({ page }) => {
  await putToSleep(page, 'Sheng Siong', 'Giant');
  await toSavings(page);
  await heading(page, 'Good shop! Nothing cheaper nearby');
  await page.waitForTimeout(260);
  await main(page, 'Done').tap();
  await expect(page.locator('.coin-tag')).toHaveText('143');
});

test('washing-line: swipes to the last receipt', async ({ page }) => {
  await page.goto('/#/jar');
  const slips = page.locator('.slip');
  await expect(slips).toHaveCount(8);
  await expect(slips.first()).toHaveAccessibleName('FairPrice, 22 Dec, 28 coins');
  const width = page.viewportSize()!.width;
  const boxes = await slips.evaluateAll(all => all.map(s => s.getBoundingClientRect().toJSON()));
  expect(boxes.some(b => b.left < width - 8 && b.right > width + 8)).toBe(true);
  const y = (await middle(slips.nth(1))).y;
  for (let i = 0; i < 6; i++) {
    await swipe(page, { x: width - 20, y }, { x: 20, y });
    await page.waitForTimeout(150);
  }
  await expect(slips.last()).toBeInViewport({ ratio: 1 });
  await heading(page, '120 coins');
});

test('washing-line: a mouse can drag it, and click a receipt', async ({ page }) => {
  await page.goto('/#/jar');
  const slip = page.locator('.slip').nth(2);
  await expect(slip).toBeVisible();
  await page.waitForTimeout(300); // The fade between screens
  const from = await middle(slip);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x - 120, from.y, { steps: 6 });
  await page.mouse.up();
  expect(await page.locator('.line').evaluate(l => l.scrollLeft)).toBeGreaterThanOrEqual(100);
  await heading(page, '120 coins');
  await page.waitForTimeout(700);
  await page.locator('.slip').nth(4).click();
  await heading(page, '+8 coins');
});

test('tap-receipt: its coins, then the total again', async ({ page }) => {
  await page.goto('/#/jar');
  await page.locator('.slip').nth(1).tap();
  await heading(page, '+19 coins');
  await expect(page.locator('.count p')).toHaveText('Giant, 17 Dec');
  await page.waitForTimeout(300);
  await page.locator('.slip').nth(3).tap();
  await expect(page.locator('.slip').nth(3)).toBeInViewport({ ratio: 0.99 });
  for (let i = 0; i < 10; i++) await page.locator('.slip').nth(2).dispatchEvent('click');
  await heading(page, '120 coins');
  await page.waitForTimeout(1000);
  const jar = (await page.locator('.big-jar').boundingBox())!;
  const discs = await page.locator('.disc').evaluateAll(all => all.map(d => d.getBoundingClientRect().toJSON()));
  for (const d of discs) expect(d.top > jar.y && d.bottom < jar.y + jar.height && d.left > jar.x && d.right < jar.x + jar.width).toBe(true);
});

test('done and kept: the app is up to date, and remembers', async ({ page }) => {
  await toSavings(page);
  await page.waitForTimeout(260);
  await main(page, "See what's cheaper").tap();
  await page.waitForTimeout(260);
  await main(page, 'Done').tap();
  await expect(page.locator('.coin-tag')).toHaveText('143');
  await choose(page, 'Sheng Siong');
  await takePhoto(page);
  await heading(page, '+6 coins');
  await page.goto('/#/profile');
  await shopButton(page, 'Cold Storage').tap();
  await expect(shopButton(page, 'Cold Storage')).toHaveAttribute('aria-pressed', 'true');
  const donki = shopButton(page, 'Don Don Donki');
  await donki.focus();
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(400);
  const moved = (await donki.boundingBox())!;
  await page.reload();
  await expect(shopButton(page, 'Cold Storage')).toHaveAttribute('aria-pressed', 'true');
  expect((await donki.boundingBox())!.x).toBeCloseTo(moved.x, 0);
  await page.goto('/#/jar');
  await heading(page, '149 coins');
  const today = await page.evaluate(() => `${new Date().getDate()} ${new Date().toLocaleString('en-GB', { month: 'short' }).slice(0, 3)}`);
  await expect(page.locator('.slip').first()).toHaveAccessibleName(`Sheng Siong, ${today}, 6 coins`);
  await expect(page.locator('.slip').nth(1)).toHaveAccessibleName(`FairPrice, ${today}, 23 coins`);
  await page.getByRole('button', { name: 'Start over' }).tap();
  await expect(page.locator('.coin-tag')).toHaveText('120');
  await page.goto('/#/profile');
  await expect(shopButton(page, 'Cold Storage')).toHaveAttribute('aria-pressed', 'false');
});

test('choose-receipt: only the next photo changes', async ({ page }) => {
  const receipts = page.getByRole('group', { name: 'Receipt to snap' });
  const chosen = receipts.locator('[aria-pressed=true]');
  await expect(receipts.getByRole('button')).toHaveText(['FairPrice, 8 items', 'Sheng Siong, 3 items', 'Giant, 17 items', 'Cold Storage, 6 items', 'Don Don Donki, 6 items']);
  await expect(chosen).toHaveText('FairPrice, 8 items');
  await toSavings(page);
  await heading(page, 'Same groceries,$6.40 less');
  await choose(page, 'Giant');
  await expect(page.locator('.paper-photo')).toContainText('Giant');
  await page.goBack();
  await heading(page, 'Same groceries,$6.40 less');
  await page.reload();
  await heading(page, 'Same groceries,$6.40 less');
  await expect(chosen).toHaveText('Giant, 17 items');
  await main(page, 'Start over').tap();
  await expect(chosen).toHaveText('FairPrice, 8 items');
});

// As in docs/more-receipts.md
for (const r of [
  { name: 'Sheng Siong', count: 3, coins: 6, paid: '13.75', could: '13.50', saving: '0.25', items: ['Apples'] },
  {
    name: 'Giant', count: 17, coins: 47, paid: '108.45', could: '98.75', saving: '9.70',
    items: ['Toilet rolls', 'Yogurt', 'Apples', 'Bread', 'Rice', 'Kopi', 'Milk', 'Cooking oil', 'Chicken', 'Cheese', 'Noodles', 'Carrots'],
  },
  { name: 'Cold Storage', count: 6, coins: 12, paid: '47.50', could: '36.10', saving: '11.40', items: ['Apples', 'Tofu', 'Chicken', 'Cooking oil', 'Cheese', 'Detergent'] },
]) {
  test(`any-length, own-coins, any-saving, any-items: ${r.name}`, async ({ page }) => {
    await choose(page, r.name);
    await expect(page.locator('.paper-photo g[transform^="translate"]')).toHaveCount(r.count);
    await expect(page.locator('.paper-photo')).toContainText(`Total${r.paid}`);
    const inside = await page.locator('.view').evaluate(view => {
      const corners = view.querySelector('path')!.getBoundingClientRect();
      const paper = view.querySelector('.paper-photo rect')!.getBoundingClientRect();
      return paper.top > corners.top && paper.bottom < corners.bottom && paper.left > corners.left && paper.right < corners.right;
    });
    expect(inside).toBe(true);

    await takePhoto(page);
    await heading(page, `+${r.coins} coins`);
    await main(page, 'See my savings').tap();
    await heading(page, `Same groceries,$${r.saving} less`);
    for (const text of [`$${r.paid}`, `$${r.could}`, `−$${r.saving}`]) await expect(page.getByText(text, { exact: true })).toBeVisible();
    const [paid, could] = await page.locator('.savings .paper').evaluateAll(all => all.map(p => {
      const { width, height } = (p as SVGGraphicsElement).getBBox();
      return { width, height };
    }));
    expect(could!.height / paid!.height / (Number(r.could) / Number(r.paid))).toBeCloseTo(1, 2);
    const wide = await page.getByText(`$${r.paid}`, { exact: true }).evaluate(t => (t as unknown as SVGGraphicsElement).getBBox().width);
    expect(wide).toBeLessThan(paid!.width - 16);

    await page.waitForTimeout(260);
    await main(page, "See what's cheaper").tap();
    await expect(page.locator('.what b')).toHaveText(r.items);
    await expect(page.locator('.total')).toHaveText(`All together−$${r.saving}${r.paid}${r.could}`);
    await expect(page.locator('.total')).toBeInViewport({ ratio: 1 });
    await expect(main(page, 'Done')).toBeInViewport({ ratio: 1 });
    await page.goto('/#/jar');
    await expect(page.locator('.slip').first()).toHaveAccessibleName(new RegExp(`^${r.name}, .*, ${r.coins} coins$`));
  });
}

test('any-items: a long list scrolls by finger and by keyboard', async ({ page }) => {
  await choose(page, 'Giant');
  await takePhoto(page);
  await page.waitForTimeout(300); // A tap during the fade makes Playwright scroll the page
  await main(page, 'See my savings').tap();
  await page.waitForTimeout(260);
  await main(page, "See what's cheaper").tap();
  await page.waitForTimeout(700);
  const list = page.getByRole('list');
  const rows = page.getByRole('listitem');
  const box = (await list.boundingBox())!;
  const cut = (await rows.nth(6).boundingBox())!;
  expect(cut.y).toBeLessThan(box.y + box.height - 15);
  expect(cut.y + cut.height).toBeGreaterThan(box.y + box.height + 15);
  const x = box.x + box.width / 2;
  for (let i = 0; i < 4; i++) {
    await swipe(page, { x, y: box.y + box.height - 20 }, { x, y: box.y + 20 });
    await page.waitForTimeout(150);
  }
  await expect(rows.last()).toBeInViewport({ ratio: 0.99 });
  await expect(main(page, 'Done')).toBeInViewport({ ratio: 1 });
  await list.focus();
  await page.keyboard.press('Home');
  await expect(rows.first()).toBeInViewport({ ratio: 0.99 });
  await page.keyboard.press('End');
  await expect(rows.last()).toBeInViewport({ ratio: 0.99 });
});

// As in docs/when-unsure.md
async function toQuestion(page: Page) {
  await choose(page, 'Don Don Donki');
  await takePhoto(page);
  await heading(page, '+15 coins');
  await page.waitForTimeout(300);
  await main(page, 'See my savings').tap();
}
const toItems = async (page: Page) => {
  await page.waitForTimeout(300);
  await main(page, "See what's cheaper").tap();
};

test('unclear-item, old-price, no-other-price: yes, back, then no', async ({ page }) => {
  await toQuestion(page);
  await heading(page, 'Is this the 2 litre milk?');
  await expect(page.locator('.bubble p')).toHaveText('Fresh milk 7.20');
  await page.reload();
  await heading(page, 'Is this the 2 litre milk?');
  await page.goto('/#/savings');
  await heading(page, 'Is this the 2 litre milk?');
  await expect(page).toHaveURL(/question/);
  await main(page, 'Yes').tap();
  await heading(page, 'Same groceries,$4.35 less');
  await expect(page.getByText('$32.55', { exact: true })).toBeVisible();
  await toItems(page);
  const tea = 'Green teaGiant5.904.90seen 3 Nov';
  const [rolls, milk, noodles, towel] = [
    'Toilet rollsFairPrice−$0.657.606.95', 'MilkSheng Siong−$1.257.205.95', 'NoodlesSheng Siong−$0.653.502.85', 'Kitchen towelGiant−$1.807.906.10',
  ];
  await expect(page.getByRole('listitem')).toHaveText([rolls, milk, noodles, towel, tea]);
  await expect(page.locator('.total')).toHaveText('All together−$4.3536.9032.55');
  await page.goBack();
  await heading(page, 'Same groceries,$4.35 less');
  await page.goBack();
  await heading(page, 'Is this the 2 litre milk?');
  await page.waitForTimeout(300);
  await main(page, 'No').tap();
  await heading(page, 'Same groceries,$3.10 less');
  for (const text of ['$36.90', '$33.80']) await expect(page.getByText(text, { exact: true })).toBeVisible();
  await toItems(page);
  await expect(page.getByRole('listitem')).toHaveText([rolls, noodles, towel, tea]);
  await page.goto('/#/jar');
  await heading(page, '135 coins');
});

test('unclear-item: no question when the answer changes nothing', async ({ page }) => {
  await putToSleep(page, 'Sheng Siong', 'Giant', 'FairPrice');
  await toQuestion(page);
  await heading(page, 'Good shop! Nothing cheaper nearby');
});

for (const [name, says] of [['Blurred', 'Oops, this bit is blurry'], ['Cut off', 'Oops, the end is cut off']] as const) {
  test(`bad-photo: ${name}`, async ({ page }) => {
    const shutter = page.getByRole('button', { name: 'Take photo' });
    for (const receipt of ['Sheng Siong', 'Giant']) {
      await choose(page, receipt);
      await choose(page, name);
      await heading(page, 'Fit the whole receipt');
      await page.waitForTimeout(300);
      await shutter.tap();
      await shutter.tap(); // The second half of a double tap does not take the next photo
      await heading(page, says);
      await expect(page.locator('.blurry').first()).toBeVisible({ visible: name === 'Blurred' });
      await expect(page.locator('.paper-photo').getByText('Total')).toHaveCount(name === 'Blurred' ? 1 : 0);
      await page.waitForTimeout(600);
      const inside = await page.locator('.view').evaluate(view => {
        const corners = view.querySelector('path')!.getBoundingClientRect();
        const box = view.querySelector('.missing > *')!.getBoundingClientRect();
        return box.top > corners.top && box.bottom < corners.bottom && box.left > corners.left && box.right < corners.right;
      });
      expect(inside).toBe(true);
    }
    await page.getByRole('button', { name: 'Close camera' }).tap();
    await expect(page.locator('.coin-tag')).toHaveText('120');
    await choose(page, 'FairPrice');
    await choose(page, name);
    await page.waitForTimeout(300);
    await shutter.tap();
    await heading(page, says);
    await page.waitForTimeout(600);
    await takePhoto(page);
    await heading(page, '+23 coins');
    await choose(page, name);
    await main(page, 'Start over').tap();
    await expect(page.getByRole('group', { name: 'Next photo' }).locator('[aria-pressed=true]')).toHaveText('Clear');
  });
}

// As in docs/same-receipt-twice.md
async function sendAgain(page: Page, name: string) {
  await choose(page, name);
  await takePhoto(page);
  await heading(page, "Hey, we've met!");
}

test('repeat-noticed, repeat-no-coins: every receipt, once each', async ({ page }) => {
  test.setTimeout(40_000);
  const all = [['FairPrice', 23], ['Sheng Siong', 6], ['Giant', 47], ['Cold Storage', 12], ['Don Don Donki', 15]] as const;
  for (const [name, coins] of all) {
    await choose(page, name);
    await takePhoto(page);
    await heading(page, `+${coins} coins`);
  }
  const today = await page.evaluate(() => `${new Date().getDate()} ${new Date().toLocaleString('en-GB', { month: 'short' }).slice(0, 3)}`);
  for (const [name, coins] of all) {
    await sendAgain(page, name);
    await expect(page.locator('.bubble p')).toHaveText(`My ${coins} coins are in your jar`);
    await expect(page.locator('.hang text')).toHaveText([name, today]);
  }
  await page.goto('/#/jar');
  await heading(page, '223 coins');
  await expect(page.locator('.slip')).toHaveCount(13);
  await main(page, 'Start over').tap();
  await toCoins(page);
});

test('repeat-no-coins: reload, back and forward', async ({ page }) => {
  await toCoins(page);
  await page.reload();
  await heading(page, '+23 coins');
  await sendAgain(page, 'FairPrice');
  await expect(page).toHaveURL(/repeat/);
  await page.reload();
  await heading(page, "Hey, we've met!");
  await page.waitForTimeout(300);
  const waves = () => page.locator('.wave').evaluate(w => w.getAnimations().length);
  await expect.poll(waves).toBe(0);
  await page.locator('.hang').tap();
  expect(await waves()).toBe(1);
  await main(page, 'See my savings').tap();
  await heading(page, 'Same groceries,$6.40 less');
  await page.goBack();
  await heading(page, "Hey, we've met!");
  await page.goto('/#/coins');
  await heading(page, "Hey, we've met!");
  await page.goto('/#/jar');
  await heading(page, '143 coins');
  await expect(page.locator('.slip')).toHaveCount(9);
});

test('repeat-no-coins: a photo dropped before its coins is not a repeat', async ({ page }) => {
  await main(page, 'Snap my receipt').tap();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Take photo' }).tap();
  await expect(page).toHaveURL(/loading/);
  await page.goto('/#/');
  await toCoins(page);
});

test('repeat-still-helps: with the shops that are awake now', async ({ page }) => {
  await toCoins(page);
  await putToSleep(page, 'Giant');
  await sendAgain(page, 'FairPrice');
  await page.waitForTimeout(300);
  await main(page, 'See my savings').tap();
  await heading(page, 'Same groceries,$4.20 less');
  await toItems(page);
  await expect(page.getByRole('listitem')).toHaveCount(3);
});

test('repeat-still-helps: the basket does not ask twice', async ({ page }) => {
  for (const [word, saving] of [['Yes', '4.35'], ['No', '3.10']] as const) {
    await main(page, 'Start over').tap();
    await toQuestion(page);
    await page.waitForTimeout(300);
    await main(page, word).tap();
    await heading(page, `Same groceries,$${saving} less`);
    await sendAgain(page, 'Don Don Donki');
    await page.waitForTimeout(300);
    await main(page, 'See my savings').tap();
    await heading(page, `Same groceries,$${saving} less`);
  }
});

test('repeat-noticed: a second poke never makes the receipt jump', async ({ page }) => {
  await toCoins(page);
  await sendAgain(page, 'FairPrice');
  await heading(page, "Hey, we've met!");
  const swing = page.locator('.swing');
  const time = () => swing.evaluate(s => (s.getAnimations()[0]?.currentTime as number | undefined) ?? null);
  await expect.poll(time).toBeNull();
  // In one go, so the time between the two pokes is certain
  const [before, after] = await page.locator('.hang').evaluate(async (hang: HTMLElement) => {
    const now = () => hang.querySelector('.swing')!.getAnimations()[0]?.currentTime as number;
    hang.click();
    await new Promise(done => setTimeout(done, 200));
    const at = now();
    hang.click();
    return [at, now()];
  });
  expect(before).toBeGreaterThan(50);
  expect(after).toBeGreaterThanOrEqual(before!);
});

test('new-start, new-profile: a tip first, and no name', async ({ page }) => {
  await page.getByRole('button', { name: /^The basket/ }).tap();
  await main(page, 'Start as a new shopper').tap();
  await heading(page, 'Psst! Eggs are $7.50 today');
  await expect(page.locator('.coin-tag')).toHaveText('0');
  await expect(main(page, 'Snap my receipt')).toBeInViewport({ ratio: 1 });
  await page.reload();
  await expect(page.locator('.coin-tag')).toHaveText('0');
  await page.waitForTimeout(300);
  await page.locator('.dog-button').tap();
  await heading(page, 'Hi there!');
  await expect(page.locator('.coin-line')).toHaveText('0 coins');
  await expect(page.locator('.shop[aria-pressed=true]')).toHaveCount(5);
  const dog = (await page.locator('.dog').boundingBox())!;
  for (const what of [...(await page.locator('.shop').all()), page.locator('.map h2')]) {
    const box = (await what.boundingBox())!;
    const apart = box.x >= dog.x + dog.width || dog.x >= box.x + box.width || box.y >= dog.y + dog.height || dog.y >= box.y + box.height;
    expect(apart).toBe(true);
  }
  await page.goto('/#/');
  await putToSleep(page, 'FairPrice');
  await main(page, 'Start over').tap();
  await expect(page.locator('.coin-tag')).toHaveText('120');
  await page.goto('/#/jar');
  await expect(page.locator('.slip')).toHaveCount(8);
  await page.goto('/#/profile');
  await heading(page, 'Hi, Mei!');
});

test('empty-jar, first-receipt: from nothing to the first coins', async ({ page }) => {
  await main(page, 'Start as a new shopper').tap();
  await page.waitForTimeout(300);
  await page.locator('.coin-tag').tap();
  await heading(page, '0 coins');
  await expect(page.locator('.disc')).toHaveCount(0);
  const outline = page.getByRole('button', { name: 'Your first receipt will hang here. Snap it' });
  const place = (await outline.boundingBox())!;
  expect(Math.min(place.width, place.height)).toBeGreaterThanOrEqual(44);
  await page.waitForTimeout(300);
  await outline.tap();
  await page.getByRole('button', { name: 'Close camera' }).tap();
  await heading(page, '0 coins');
  await outline.press('Enter');
  await takePhoto(page);
  await heading(page, '+23 coins');
  await main(page, 'See my savings').tap();
  await heading(page, 'Same groceries,$6.40 less');
  await page.goto('/#/');
  await expect(page.locator('.coin-tag')).toHaveText('23');
  await page.goto('/#/jar');
  await heading(page, '23 coins');
  await expect(outline).toHaveCount(0);
  const receipt = page.locator('.line').getByRole('button');
  await expect(receipt).toHaveCount(1);
  await expect(receipt).toHaveAccessibleName(/^FairPrice, .*, 23 coins$/);
  expect((await receipt.boundingBox())!.x).toBeCloseTo(place.x, 0);
  await expect(page.locator('.disc')).toHaveCount(5);
  await page.waitForTimeout(300);
  await receipt.tap();
  await heading(page, '+23 coins');
  await sendAgain(page, 'FairPrice');
  await heading(page, "Hey, we've met!");
  await page.goto('/#/');
  await expect(page.locator('.coin-tag')).toHaveText('23');
});

test('accessible: labels, sizes, reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await toSavings(page);
  for (const route of ['', 'camera', 'coins', 'savings', 'items', 'profile', 'jar']) {
    await page.goto(`/#/${route}`);
    await expect(page.getByRole('main')).toBeVisible();
    const bad = await page.locator('button').evaluateAll(all =>
      (all as HTMLElement[]).filter(b => b.offsetWidth < 44 || b.offsetHeight < 44 || !(b.ariaLabel || b.textContent)).map(b => b.className),
    );
    expect(bad, route).toEqual([]);
    expect(await page.evaluate(() => document.getAnimations().length), route).toBe(0);
  }
  await toQuestion(page);
  await heading(page, 'Is this the 2 litre milk?');
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  await sendAgain(page, 'FairPrice');
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  const small = await page.locator('button').evaluateAll(all => (all as HTMLElement[]).filter(b => b.offsetWidth < 44 || b.offsetHeight < 44).length);
  expect(small).toBe(0);
});

test('accessible: the whole flow by keyboard', async ({ page }) => {
  const press = async (name: string | RegExp) => {
    const target = page.locator('.phone').getByRole('button', { name });
    for (let i = 0; i < 20 && !(await target.evaluate(b => b === document.activeElement)); i++) await page.keyboard.press('Tab');
    await expect(target).toBeFocused();
    await page.keyboard.press('Enter');
  };
  await press(/^The basket/);
  await press('Snap my receipt');
  await press('Take photo');
  await press('Skip to the result');
  await press('See my savings');
  await press("See what's cheaper");
  await press('Done');
  await press(/Open your profile/);
  await press('Cold Storage');
  await expect(shopButton(page, 'Cold Storage')).toHaveAttribute('aria-pressed', 'true');
  await press(/Open the coin jar/);
  await press(/^Giant, 17 Dec/);
  await heading(page, '+19 coins');
});
