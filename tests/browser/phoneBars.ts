import type { Page } from '@playwright/test';

/** The height of the screen with the browser's bars, and with them hidden. */
export interface Phone {
  width: number;
  small: number;
  large: number;
}

/**
 * A phone browser hides its bars on the way down a page and brings them back on the way up.
 * The window changes height; `svh`, `lvh` and `vh` do not. Chromium's own emulation takes
 * the window of the moment for `lvh`, so those units are given a phone's values as the
 * stylesheets load, and only the window (and `dvh`) follows the bars.
 *
 * Call it before the page is opened. The bars start on screen.
 */
export async function phoneWithBars(page: Page, { width, small, large }: Phone) {
  await page.route('**/*.css*', async (route) => {
    const response = await route.fetch();
    const css = (await response.text()).replace(
      /(\d*\.?\d+)(svh|lvh|vh)\b/g,
      (_, share: string, unit: string) =>
        `${(Number(share) * (unit === 'svh' ? small : large)) / 100}px`
    );
    await route.fulfill({ response, body: css });
  });

  const setBars = async (shown: boolean) => {
    const height = shown ? small : large;
    await page.setViewportSize({ width, height });
    await page.waitForFunction((h) => window.innerHeight === h, height);
    // What listens to the size of the window has had its turn.
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    );
  };
  await setBars(true);
  return { hideBars: () => setBars(false), showBars: () => setBars(true) };
}
