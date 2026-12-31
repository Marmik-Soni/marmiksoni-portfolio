import { expect, test, type Page } from '@playwright/test';

// The titles of the pages, from the narrowest phone to a desktop. What a visitor sees, not
// how it is sized.

async function open(page: Page, path: string) {
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
}

const titleHeight = async (page: Page) =>
  (await page.getByRole('heading', { level: 1 }).boundingBox())!.height;

for (const width of [320, 344, 360, 375, 393, 412, 768, 1440]) {
  test(`every page's title is two lines at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    // Two short lines, whatever the width: what two lines measure.
    await open(page, '/contact');
    const twoLines = await titleHeight(page);
    for (const path of ['/about', '/work']) {
      await open(page, path);
      expect(Math.abs((await titleHeight(page)) - twoLines), path).toBeLessThan(2);
    }
  });
}

for (const width of [375, 570, 700, 768]) {
  test(`a case study's text starts under its title at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page, '/work/project-one');
    const left = async (selector: string) =>
      (await page.locator(selector).first().boundingBox())!.x;
    const title = await left('h1');
    expect(Math.abs((await left('dt')) - title)).toBeLessThan(5);
    expect(Math.abs((await left('main section h2')) - title)).toBeLessThan(5);
  });
}
