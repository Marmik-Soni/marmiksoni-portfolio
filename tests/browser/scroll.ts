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
