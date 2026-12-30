import { expect, test, type Page } from '@playwright/test';

// The services on the home page: hovering one opens it over its picture (the owner's idea,
// 2026-12-30). What a visitor sees, not how it is done.

// A slide is over well within this, its last half pixel included.
const SETTLED = 2200;

const rows = (page: Page) => page.locator('#process li');

/** Which row says it is open, and which picture can be seen and has loaded. */
const open = (page: Page) =>
  page.evaluate(() => {
    const all = [...document.querySelectorAll('#process li')];
    const shown = all.flatMap((row, index) => {
      const img = row.querySelector('img')!;
      const visible = img.checkVisibility({ visibilityProperty: true, opacityProperty: true });
      return visible && img.complete && img.naturalWidth ? [index] : [];
    });
    return {
      says: all.flatMap((row, i) => (row.querySelector('[aria-expanded="true"]') ? [i] : [])),
      shown,
    };
  });

async function toList(page: Page, above = 60) {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.evaluate((space) => {
    const top = document.querySelector('#process ol')!.getBoundingClientRect().top;
    window.scrollTo({ top: top + window.scrollY - space, behavior: 'instant' });
  }, above);
  await page.waitForTimeout(1800);
}

test.describe('with a mouse', () => {
  // Tall, so every row is on screen.
  test.use({ viewport: { width: 1440, height: 1440 } });

  test('hovering a row opens it alone, and it stays under the mouse', async ({ page }) => {
    await toList(page);
    expect(await open(page)).toEqual({ says: [0], shown: [0] });
    const height = await page.evaluate(() => document.documentElement.scrollHeight);

    for (const [row, edge] of [
      [3, 'top'],
      [1, 'bottom'],
      [4, 'bottom'],
      [0, 'top'],
      [2, 'bottom'],
    ] as const) {
      const box = (await rows(page).nth(row).boundingBox())!;
      const y = edge === 'top' ? box.y + 4 : box.y + box.height - 4;
      expect(y, 'on screen').toBeLessThan(1440);
      await page.mouse.move(700, y, { steps: 4 });
      await page.waitForTimeout(SETTLED);
      expect(await open(page), `row ${row}`).toEqual({ says: [row], shown: [row] });
      const under = await page.evaluate(
        (at) =>
          [...document.querySelectorAll('#process li')].findIndex((el) =>
            el.contains(document.elementFromPoint(700, at))
          ),
        y
      );
      expect(under, 'the row under the mouse').toBe(row);
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
    }
  });

  test('scrolling past with a still mouse opens nothing', async ({ page }) => {
    await toList(page, 1000);
    await page.mouse.move(700, 700);
    await page.waitForTimeout(300);
    for (let i = 0; i < 10; i += 1) {
      await page.mouse.wheel(0, 100);
      await page.waitForTimeout(80);
    }
    await page.waitForTimeout(SETTLED);
    expect((await open(page)).says).toEqual([0]);
  });

  test('the keyboard opens a row, with its title on screen', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 810 });
    await toList(page);
    await rows(page).nth(0).getByRole('button').focus();
    for (const row of [1, 2, 3, 4]) {
      await page.keyboard.press('Tab');
      await page.waitForTimeout(SETTLED);
      expect(await open(page)).toEqual({ says: [row], shown: [row] });
      const title = (await rows(page).nth(row).getByRole('heading').boundingBox())!;
      expect(title.y).toBeGreaterThanOrEqual(0);
      expect(title.y).toBeLessThan(810);
    }
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 720 }, isMobile: true, hasTouch: true });

  test('a tap opens a row and its title is on screen', async ({ page }) => {
    await toList(page);
    for (const row of [1, 2, 4, 0]) {
      await rows(page).nth(row).getByRole('heading').tap();
      await page.waitForTimeout(SETTLED);
      expect(await open(page)).toEqual({ says: [row], shown: [row] });
      const title = (await rows(page).nth(row).getByRole('heading').boundingBox())!;
      expect(title.y).toBeGreaterThanOrEqual(0);
      expect(title.y).toBeLessThan(720);
    }
  });
});
