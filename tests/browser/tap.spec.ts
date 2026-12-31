import { expect, test, type Page } from '@playwright/test';
import { open } from './scroll';

// A tapped button on a phone (the owner, 2026-12-31: "it holds the page transition until the
// button animation completes", "sometimes the button animation doesn't work at all"): it is
// seen to move on every tap, and the page change does not wait for more than that.

test.use({ viewport: { width: 412, height: 735 }, hasTouch: true, isMobile: true });

/** A finger, down for `hold` ms. `slide`: it moves up the screen first, which scrolls. */
async function finger(page: Page, name: RegExp, hold: number, slide = 0) {
  const box = (await page.getByRole('link', { name }).first().boundingBox())!;
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const cdp = await page.context().newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', y = point.y) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x: point.x, y }],
    });
  await send('touchStart');
  await page.waitForTimeout(hold);
  for (let y = 0; y < slide; y += 15) await send('touchMove', point.y - y);
  await send('touchEnd');
}

/** Notes, from the finger's landing, in how many frames the button moved before the page
 *  changed, and how long after the finger lifted that was. */
const watch = (page: Page, name: string) =>
  page.evaluate((label) => {
    const button = [...document.querySelectorAll('a')].find((el) =>
      (el.getAttribute('aria-label') ?? el.textContent)!.startsWith(label)
    )!;
    const seen = { moved: 0, changed: false, waited: 0 };
    Object.assign(window, { seen });
    let lifted = 0;
    addEventListener('pointerup', () => (lifted = performance.now()), true);
    const start = document.startViewTransition?.bind(document);
    document.startViewTransition = (update) => {
      Object.assign(seen, { changed: true, waited: performance.now() - lifted });
      return start(update);
    };
    const look = () => {
      if (!seen.changed && button.getAnimations({ subtree: true }).length) seen.moved++;
      requestAnimationFrame(look);
    };
    look();
  }, name);
const seen = (page: Page) =>
  page.evaluate(
    () => (window as unknown as { seen: { moved: number; changed: boolean; waited: number } }).seen
  );

async function toProject(page: Page) {
  await open(page, '/');
  await page.getByRole('link', { name: 'Case study: Project One' }).evaluate((el) => {
    window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 400, behavior: 'instant' });
  });
  await page.waitForTimeout(2000);
}

for (const hold of [0, 90]) {
  test(`a tap of ${hold}ms is seen, and the page follows at once`, async ({ page }) => {
    await toProject(page);
    await watch(page, 'Case study: Project One');
    await finger(page, /^Case study: Project One/, hold);
    await expect(page).toHaveURL(/project-one$/);
    const { moved, waited } = await seen(page);
    expect(moved, 'frames in which the button moved').toBeGreaterThan(4);
    expect(waited, 'ms from the finger to the page change').toBeLessThan(400);
  });
}

test('a button tapped again moves again', async ({ page }) => {
  await open(page, '/work/project-one');
  await page.evaluate(() => {
    addEventListener('click', (event) => event.preventDefault(), true); // no new tab
  });
  for (let tap = 0; tap < 2; tap++) {
    await watch(page, 'Live site');
    await finger(page, /^Live site/, 90);
    await page.waitForTimeout(900);
    expect((await seen(page)).moved, `tap ${tap + 1}`).toBeGreaterThan(4);
  }
});

test('a scroll that begins on a button leaves it as it was', async ({ page }) => {
  await toProject(page);
  const button = page.getByRole('link', { name: 'Case study: Project One' });
  const colour = () => button.evaluate((el) => getComputedStyle(el).color);
  const before = await colour();
  await finger(page, /^Case study: Project One/, 80, 120);
  await page.waitForTimeout(900);
  expect(await colour()).toBe(before);
  await expect(page).toHaveURL(/\/$/);
});
