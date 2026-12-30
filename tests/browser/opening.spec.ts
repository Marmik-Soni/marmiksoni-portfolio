import { expect, test, type Page } from '@playwright/test';

// The opening of a visit: the name in the middle of a plain screen, then in the header. What a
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

    test('it plays on the first page only, and the name lands where it stays', async ({ page }) => {
      await page.goto('/work', { waitUntil: 'commit' });
      expect(await inTheMiddle(page)).toBe(true);
      await expect.poll(async () => (await look(page)).usable, { timeout: 4000 }).toBe(true);
      await page.waitForTimeout(3000);
      const landed = await look(page);

      await page.reload({ waitUntil: 'commit' });
      expect(await inTheMiddle(page)).toBe(false);
      await page.waitForTimeout(1000);
      const plain = await look(page);
      for (const key of ['x', 'y', 'width'] as const)
        expect(Math.abs(landed[key] - plain[key]), key).toBeLessThan(0.1);
    });

    test('the page is there without the site’s scripts', async ({ page }) => {
      await page.route('**/_next/static/**/*.js', (route) => route.abort());
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await expect.poll(async () => (await look(page)).usable, { timeout: 4000 }).toBe(true);
    });
  });
}

test('it does not play with reduced motion, or on the way to a section', async ({ page }) => {
  await page.goto('/#work', { waitUntil: 'commit' });
  expect(await inTheMiddle(page)).toBe(false);
  await page.evaluate(() => sessionStorage.clear());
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
  await page.waitForTimeout(2500);
  await page.mouse.wheel(0, 400);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
});
