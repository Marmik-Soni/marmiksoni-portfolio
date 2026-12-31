import { expect, type Page } from '@playwright/test';

/** Scrolls to the end the way a visitor does, so everything further down is revealed. */
export async function scrollThrough(page: Page) {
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

/**
 * Opens a page and waits until it is in the visitor's hands: loaded, its scripts have taken
 * over, and nothing lies over it any more (the opening, lib/opening.ts).
 */
export async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  await uncovered(page);
}

/** The screen shows the page. */
export async function uncovered(page: Page) {
  await expect.poll(() => covered(page), { timeout: 8000, intervals: [100] }).toBe(false);
}

/** Nothing of the page can be reached in the middle of the screen. */
export function covered(page: Page) {
  return page.evaluate(
    () =>
      !document
        .elementFromPoint(window.innerWidth / 2, window.innerHeight / 2)
        ?.closest('main, footer')
  );
}
