import { expect, test, type Page } from '@playwright/test';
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

/** Scrolls to the end the way a visitor does, so every reveal further down plays. */
async function scrollThrough(page: Page) {
  await page.mouse.move(200, 300);
  await expect
    .poll(
      async () => {
        await page.mouse.wheel(0, 500);
        return page.evaluate(
          () => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
        );
      },
      { intervals: [150], timeout: 20_000 }
    )
    .toBe(true);
}

async function expectStillText(page: Page) {
  // Every block has been revealed and is plain text again.
  await expect
    .poll(() => page.evaluate(() => window.textReport().unfinished), { timeout: 15_000 })
    .toEqual([]);

  const report = await page.evaluate(() => window.textReport());
  expect(report.moved).toEqual([]);
  // The check is only worth something if it saw each block before and after its split ended.
  expect(report.blocks).toBeGreaterThan(0);
  expect(report.watched).toBe(report.blocks);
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
        const held = new Set<string>();
        await page.route('**/fonts/*.woff2', async (route) => {
          held.add(route.request().url());
          await new Promise((resolve) => setTimeout(resolve, FONT_DELAY));
          await route.continue();
        });

        await watchText(page);
        await page.goto(path);
        await scrollThrough(page);
        await expectStillText(page);
        expect(held.size, 'all four font files were held back').toBe(4);
      });
    }
  });
}
