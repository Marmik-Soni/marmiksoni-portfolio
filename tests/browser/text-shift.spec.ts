import { expect, test, type Page } from '@playwright/test';
import { scrollThrough } from './scroll';
import { watchText } from './watchText';

// Text must not move after it appears: docs/TEXT_REVEAL.md, "Text must not move after it
// appears", says what made it move and why these widths.

const PAGES = ['/', '/about', '/work', '/work/project-one', '/contact', '/no-such-page'];

/** A phone, and the two desktop widths where a hyphenated word used to re-wrap. */
const WIDTHS = [390, 1440, 1536];

/**
 * How late the fonts are in the slow test (ms). It has to stay under `FONT_WAIT.until`
 * (lib/motion.ts, 3s from the page opening): past that the text is shown in the fallback
 * font on purpose, and does move when the real one comes.
 */
const FONT_DELAY = 2000;

/** How long the text must be at rest (ms) before the page counts as finished. */
const AT_REST = 1000;

async function expectStillText(page: Page) {
  // All of it has come in (the opening covers the page first), and then come to rest.
  await expect
    .poll(() => page.evaluate(() => window.textReport().hidden), {
      message: 'text that never appeared',
      timeout: 15_000,
    })
    .toEqual([]);
  await expect
    .poll(() => page.evaluate(() => window.textReport().quiet), { timeout: 15_000 })
    .toBeGreaterThan(AT_REST);

  const report = await page.evaluate(() => window.textReport());
  expect(report.moved, 'text that moved after it appeared').toEqual([]);
  expect(report.hidden, 'text that never appeared').toEqual([]);
  expect(report.blocks).toBeGreaterThan(0);
}

for (const width of WIDTHS) {
  test.describe(`${width}px wide`, () => {
    test.use({ viewport: { width, height: 800 } });

    for (const path of PAGES) {
      test(`${path}: text stays where it appeared`, async ({ page }) => {
        await watchText(page);
        await page.goto(path);
        await scrollThrough(page);
        await expectStillText(page);
      });

      test(`${path}: text stays where it appeared when fonts are slow`, async ({ page }) => {
        let held = 0;
        await page.route('**/fonts/*.woff2', async (route) => {
          await new Promise((resolve) => setTimeout(resolve, FONT_DELAY));
          await route.continue();
          held += 1;
        });

        await watchText(page);
        await page.goto(path);
        await scrollThrough(page);
        // A page may show text before its fonts are in, so judge it only once they are.
        await expect.poll(() => held).toBeGreaterThan(0);
        await page.evaluate(() => document.fonts.ready);
        await expectStillText(page);
      });
    }
  });
}

// The home page's other layouts: a tablet held upright, and a phone on its side.
for (const [width, height] of [
  [820, 1106],
  [776, 280],
]) {
  test.describe(`${width} by ${height}`, () => {
    test.use({ viewport: { width, height } });

    test('/: text stays where it appeared', async ({ page }) => {
      await watchText(page);
      await page.goto('/');
      await scrollThrough(page);
      await expectStillText(page);
    });
  });
}
