import { expect, test, type Locator, type Page } from '@playwright/test';
import { site } from '@/content/site';
import { phoneWithBars } from './phoneBars';
import { scrollThrough } from './scroll';

// The site on a phone: the browser's bars hide and return, and the phone is turned on its
// side. Numbered as in the review of 2026-12-29, and like known-bugs.spec.ts these say what
// a visitor gets, never how the code does it.

const UPRIGHT = { width: 393, small: 659, large: 759 };
const NARROW = { width: 320, small: 454, large: 568 };

test.use({ hasTouch: true });

async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
}

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error('Not on the page.');
  return found;
}

const toEnd = (page: Page) =>
  expect
    .poll(() =>
      page.evaluate(() => {
        window.scrollTo(0, document.documentElement.scrollHeight);
        return Math.abs(
          document.documentElement.scrollHeight - window.innerHeight - window.scrollY
        );
      })
    )
    .toBeLessThan(2);

/** The colour on screen at each height down the left edge, where no text is. */
async function edgeColours(page: Page) {
  const shot = await page.screenshot({ scale: 'css' });
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    const { data: pixels } = context.getImageData(4, 0, 1, image.height);
    return Array.from({ length: image.height }, (_, y) =>
      Array.from(pixels.slice(y * 4, y * 4 + 3)).join()
    );
  }, shot.toString('base64'));
}

const menuButton = (page: Page) => page.getByRole('button', { name: 'Menu', exact: true });

for (const path of ['/', '/about', '/work']) {
  test(`15: the footer fills the screen at the end of ${path}, bars or not`, async ({ page }) => {
    const { hideBars, showBars } = await phoneWithBars(page, UPRIGHT);
    await open(page, path);
    await scrollThrough(page);

    // Hidden on the way down, back on the way up, hidden again.
    for (const bars of [hideBars, showBars, hideBars]) {
      await bars();
      await toEnd(page);
      // One colour from top to bottom: no strip of the page, no shade left on it.
      await expect.poll(async () => [...new Set(await edgeColours(page))]).toEqual(['28,28,28']);
    }
  });
}

for (const phone of [UPRIGHT, NARROW]) {
  test(`15: the footer's words are all on screen with the bars (${phone.width}px)`, async ({
    page,
  }) => {
    await phoneWithBars(page, phone);
    await open(page, '/');
    await scrollThrough(page);
    await toEnd(page);

    const footer = page.locator('footer');
    await expect(footer.getByRole('heading')).toBeInViewport({ ratio: 1 });
    await expect(footer.getByRole('link', { name: site.contact.label })).toBeInViewport({
      ratio: 1,
    });
  });
}

test('17: the bars do not rearrange the footer', async ({ page }) => {
  const { hideBars } = await phoneWithBars(page, UPRIGHT);
  await open(page, '/');
  await scrollThrough(page);
  await toEnd(page);

  const footer = page.locator('footer');
  const layout = async () => {
    const heading = await box(footer.getByRole('heading'));
    const last = await box(footer.getByText(site.name));
    return {
      apart: last.y - heading.y,
      page: await page.evaluate(() => document.body.scrollHeight),
    };
  };
  const shown = await layout();
  await hideBars();
  await toEnd(page);
  await expect.poll(async () => Math.abs((await layout()).apart - shown.apart)).toBeLessThan(2);
  expect((await layout()).page, 'the height of the page').toBe(shown.page);
});

for (const [width, height] of [
  [568, 232],
  [667, 331],
  [740, 300],
  [800, 300],
  [852, 320],
  [932, 360],
]) {
  test(`16: the headline can be read sideways (${width} x ${height})`, async ({ page }) => {
    await phoneWithBars(page, { width, small: height, large: height + 50 });
    await open(page, '/');

    const headline = page.getByRole('heading', { level: 1 });
    const size = await headline.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(size, 'headline size (px)').toBeGreaterThanOrEqual(40);

    const title = await box(headline);
    const bar = await box(page.getByRole('link', { name: site.name, exact: true }).first());
    expect(title.y, 'clear of the bar').toBeGreaterThan(bar.y + bar.height - 8);
    expect(title.x + title.width, 'inside the screen').toBeLessThanOrEqual(width);
    // All three lines without scrolling, except on the shortest phone there is.
    if (height >= 300) expect(title.y + title.height).toBeLessThanOrEqual(height);
  });
}

test('18: the links in the open menu stay put when the bars hide and return', async ({ page }) => {
  const { hideBars, showBars } = await phoneWithBars(page, UPRIGHT);
  await open(page, '/');
  await menuButton(page).click();

  const menu = page.getByRole('dialog', { name: 'Menu' });
  const links = menu.getByRole('navigation').getByRole('link');
  const places = async () =>
    Promise.all((await links.all()).map(async (link) => Math.round((await box(link)).y)));
  // Settled: the links rise into place as the menu opens.
  await expect
    .poll(async () => {
      const before = await places();
      await page.waitForTimeout(150);
      return JSON.stringify(before) === JSON.stringify(await places());
    })
    .toBe(true);

  const start = await places();
  expect(start.length).toBeGreaterThan(0);
  await hideBars();
  expect(await places()).toEqual(start);
  // And the menu still covers the whole screen.
  const menuBox = await box(menu);
  expect(menuBox.y + menuBox.height).toBeGreaterThanOrEqual(UPRIGHT.large);
  await showBars();
  expect(await places()).toEqual(start);
});

for (const [width, height] of [
  [667, 331],
  [740, 300],
]) {
  test(`19: everything in the menu is on screen sideways (${width} x ${height})`, async ({
    page,
  }) => {
    await phoneWithBars(page, { width, small: height, large: height + 50 });
    await open(page, '/');
    await menuButton(page).click();

    const menu = page.getByRole('dialog', { name: 'Menu' });
    for (const control of await menu.locator('a, button').all()) {
      await expect(control).toBeInViewport({ ratio: 1 });
    }
  });
}
