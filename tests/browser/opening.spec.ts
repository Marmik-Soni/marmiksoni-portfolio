import { expect, test, type Page } from '@playwright/test';
import { covered } from './scroll';

// The opening: the name in the middle of a plain screen, then in the header. What a
// visitor gets, not how or how fast it is drawn.

/** Where the name is drawn, and whether the page can be read and used. */
const look = (page: Page) =>
  page.evaluate(() => {
    const name = document.querySelector('header a')!;
    const range = document.createRange();
    range.selectNodeContents(name);
    const box = range.getBoundingClientRect();
    const title = document.querySelector('h1')!.getBoundingClientRect();
    const top = document.elementFromPoint(title.left + 20, title.top + title.height / 2);
    return {
      x: box.left + box.width / 2,
      y: box.top + box.height / 2,
      width: box.width,
      usable: Boolean(top?.closest('main')),
    };
  });

const place = (page: Page) =>
  page.evaluate(() => ({ y: window.scrollY, path: window.location.pathname }));

const inTheMiddle = async (page: Page) => {
  await page.waitForFunction(() => document.querySelector('header a'));
  const { width, height } = page.viewportSize()!;
  const at = await look(page);
  return Math.abs(at.x - width / 2) < 60 && Math.abs(at.y - height / 2) < 20;
};

for (const [screen, viewport] of [
  ['phone', { width: 390, height: 720 }],
  ['laptop', { width: 1440, height: 810 }],
] as const) {
  test.describe(screen, () => {
    test.use({ viewport });

    test('it plays, and the name lands where it stays', async ({ page }) => {
      await page.goto('/work', { waitUntil: 'commit' });
      expect(await inTheMiddle(page)).toBe(true);
      await expect.poll(async () => (await look(page)).usable, { timeout: 6000 }).toBe(true);
      await page.waitForTimeout(4000);
      const landed = await look(page);

      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.reload();
      const plain = await look(page);
      for (const key of ['x', 'y', 'width'] as const)
        expect(Math.abs(landed[key] - plain[key]), key).toBeLessThan(0.1);
    });

    for (const path of ['/', '/about', '/work/project-one']) {
      test(`a reload plays it again, and leaves the visitor where they were: ${path}`, async ({
        page,
      }) => {
        await page.goto(path);
        await page.waitForTimeout(4500);
        await page.evaluate(() => window.scrollTo({ top: 1300, behavior: 'instant' }));
        await page.waitForTimeout(2000); // the text there has come to rest
        const before = await place(page);
        expect(before.y).toBeGreaterThan(300);

        for (let times = 0; times < 2; times++) {
          await page.reload();
          expect(await covered(page)).toBe(true);
          await expect.poll(() => covered(page), { timeout: 6000 }).toBe(false);
          await page.waitForTimeout(1500);
          const after = await place(page);
          expect(after.path).toBe(before.path);
          expect(Math.abs(after.y - before.y)).toBeLessThan(2);
        }
      });
    }

    test('a link opens the next page from its top, also after a reload', async ({ page }) => {
      await page.goto('/');
      await page.waitForTimeout(4500);
      for (const reload of [false, true]) {
        const link = page.locator('main a[href^="/work/"]').first();
        await link.scrollIntoViewIfNeeded();
        await page.waitForTimeout(500);
        if (reload) {
          await page.reload();
          await expect.poll(() => covered(page), { timeout: 6000 }).toBe(false);
          await page.waitForTimeout(1500);
        }
        expect((await place(page)).y).toBeGreaterThan(300);
        // Still rolling as it is pressed.
        await page.mouse.wheel(0, 60);
        await link.evaluate((el: HTMLElement) => el.click());
        await page.waitForURL('**/work/**');
        await page.waitForTimeout(1500);
        expect((await place(page)).y).toBe(0);
        await page.goBack();
        await page.waitForTimeout(1500);
      }
    });

    test('the page is there without the site’s scripts', async ({ page }) => {
      await page.route('**/_next/static/**/*.js', (route) => route.abort());
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await expect.poll(async () => (await look(page)).usable, { timeout: 6000 }).toBe(true);
    });
  });
}

// The owner, 2027-01-01: "Clicking my name doesn't do anything if we're already on the hero home".
for (const from of [0, 300])
  test(`the name on the home page opens the site again, from ${from}px down`, async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(4500);
    await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), from);
    await page.waitForTimeout(300);
    await page.evaluate(() => Object.assign(window, { before: true }));
    await page.locator('header a').first().dispatchEvent('click');
    await page.waitForFunction(() => !('before' in window));
    expect(await inTheMiddle(page)).toBe(true);
    await expect.poll(async () => (await look(page)).usable, { timeout: 6000 }).toBe(true);
    await page.waitForTimeout(1500);
    expect(await place(page)).toEqual({ y: 0, path: '/' });
  });

// The owner's recording, 2027-01-01: back at the top, or a few pixels short of it, a reload showed
// the name fading in the middle and another one on its way to the header.
for (const from of [2, 20, 250])
  test(`a reload ${from}px down shows one name, all the way`, async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(4000);
    await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), from);
    await page.waitForTimeout(300);
    await page.reload({ waitUntil: 'commit' });
    await page.waitForFunction(() => document.querySelector('header a'));
    const seen = await page.evaluate(async () => {
      let most = 0;
      let inHeader = 0;
      const start = performance.now();
      while (performance.now() - start < 4000) {
        const names = [...document.querySelectorAll('.opening-glide')].filter((el) => {
          let opacity = 1;
          for (let at: Element | null = el; at; at = at.parentElement)
            opacity *= Number(getComputedStyle(at).opacity);
          const { top, bottom } = el.getBoundingClientRect();
          // Under the other one's screen it is not seen.
          const cover = document.querySelector('.opening-away')!;
          const hidden =
            !cover.contains(el) &&
            getComputedStyle(cover).display !== 'none' &&
            Number(getComputedStyle(cover).opacity) > 0.95;
          return el.checkVisibility() && opacity > 0.05 && bottom > 0 && top > 120 && !hidden;
        });
        most = Math.max(most, names.length);
        inHeader = document.querySelector('header .opening-glide')!.getBoundingClientRect().top;
        await new Promise(requestAnimationFrame);
      }
      return { most, inHeader };
    });
    expect(seen.most, 'names away from the header at once').toBe(1);
    expect(seen.inHeader).toBeLessThan(120);
  });

// The owner, 2027-01-01, from the contact page: the opening "started" on the next page, which was
// already on screen, and was cut off.
for (const wait of [0, 700, 1300])
  test(`a link pressed ${wait}ms after the page came in does not open it again`, async ({
    page,
  }) => {
    await page.goto('/contact');
    await expect.poll(() => covered(page), { timeout: 6000, intervals: [50] }).toBe(false);
    await page.waitForTimeout(wait);
    await page.locator('header a').first().click();
    await page.waitForURL((url) => url.pathname === '/');
    for (let times = 0; times < 12; times++) {
      const { x, y } = await look(page);
      expect(x, 'the name is in the header').toBeLessThan(200);
      expect(y, 'the name is in the header').toBeLessThan(100);
      await page.waitForTimeout(120);
    }
  });

// The owner, 2027-01-01, typing the address: the browser opens the page in the background
// meanwhile, and the opening was half over when it came on screen.
test('it waits for the page to be looked at', async ({ page }) => {
  await page.addInitScript(() => {
    let hidden = true;
    Object.defineProperty(document, 'hidden', { get: () => hidden });
    Object.defineProperty(document, 'visibilityState', {
      get: () => (hidden ? 'hidden' : 'visible'),
    });
    Object.assign(window, {
      look: () => {
        hidden = false;
        document.dispatchEvent(new Event('visibilitychange'));
      },
    });
  });
  await page.goto('/');
  await page.waitForTimeout(6000);
  expect(await inTheMiddle(page)).toBe(true);
  expect(await covered(page)).toBe(true);
  /** How much of the name's second letter shows. */
  const open = () =>
    page.evaluate(() => {
      let opacity = 1;
      const walker = document.createTreeWalker(
        document.querySelector('header a')!,
        NodeFilter.SHOW_TEXT
      );
      walker.nextNode();
      for (let el = walker.nextNode()!.parentElement; el; el = el.parentElement)
        opacity *= Number(getComputedStyle(el).opacity);
      return opacity;
    });
  expect(await open()).toBe(0);

  await page.evaluate(() => (window as unknown as { look: () => void }).look());
  await expect.poll(open).toBeGreaterThan(0.9);
  await expect.poll(async () => (await look(page)).usable, { timeout: 6000 }).toBe(true);
  await page.waitForTimeout(2000);
  expect(await inTheMiddle(page)).toBe(false);
});

test('it does not play with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/about', { waitUntil: 'commit' });
  expect(await inTheMiddle(page)).toBe(false);
});

test('a wheel turned during it does not move the page from under it', async ({ page }) => {
  await page.goto('/', { waitUntil: 'commit' });
  await page.waitForTimeout(400);
  await page.mouse.move(300, 300);
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await page.waitForTimeout(4500);
  await page.mouse.wheel(0, 400);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
});
