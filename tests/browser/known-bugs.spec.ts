import { expect, test, type Page } from '@playwright/test';
import { contactCopy } from '@/content/contactCopy';
import { faintText } from './faintText';
import { scrollThrough } from './scroll';

// One test per bug a review found, numbered as in the review of 2026-12-29. Each says what a
// visitor must get, never how the code does it, so any good fix passes.
//
// `test.fail()` marks a bug that is still there: the test runs, and is expected to fail. The
// fix makes it pass, Playwright reports that as an error, and the mark is deleted with the fix.
// From then on the bug cannot come back unnoticed.

const after = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The page is in the visitor's hands: loaded, and its scripts have taken over. */
async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
}

const nav = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name, exact: true });

test.fail(
  '1: a lost connection keeps the message and offers another way to send it',
  async ({ page }) => {
    const message = 'A small site for an engine.';
    await open(page, '/contact');
    await page.locator('[name=name]').fill('Ada Lovelace');
    await page.locator('[name=email]').fill('ada@example.com');
    await page.locator('[name=message]').fill(message);

    // Nothing leaves the browser: the send fails on the way out.
    await page.route('**/*', (route) =>
      route.request().method() === 'POST' ? route.abort('internetdisconnected') : route.fallback()
    );
    await page.getByRole('button', { name: contactCopy.send }).click();

    const byEmail = page.locator(`a[href^="mailto:"][href*="${encodeURIComponent(message)}"]`);
    await expect(byEmail).toBeVisible();
    await expect(page.locator('[name=message]')).toHaveValue(message);
  }
);

test('3: a click during a page change is not lost', async ({ page }) => {
  await open(page, '/');
  const about = await nav(page, 'About').boundingBox();
  const work = await nav(page, 'Work').boundingBox();
  if (!about || !work) throw new Error('The navigation is not on screen.');

  // By position, as a hand does it: a locator would wait for the page to be ready again.
  await page.mouse.click(about.x + about.width / 2, about.y + about.height / 2);
  await after(300);
  await page.mouse.click(work.x + work.width / 2, work.y + work.height / 2);

  await expect(page).toHaveURL(/\/work$/);
});

test('4: a slow next page never freezes the screen', async ({ page }) => {
  // Everything Next.js asks for to change page, ahead of time or not, is late.
  await page.route(/[?&]_rsc=/, async (route) => {
    await after(1500);
    await route.continue().catch(() => {}); // the page may have dropped it
  });
  await page.goto('/');
  await expect(nav(page, 'About')).toBeVisible();

  await page.evaluate(() => {
    const state = { last: performance.now(), longest: 0 };
    const frame = () => {
      const now = performance.now();
      state.longest = Math.max(state.longest, now - state.last);
      state.last = now;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    Object.assign(window, { frames: state });
  });
  await nav(page, 'About').click();
  await expect(page).toHaveURL(/\/about$/);
  await after(300);

  const longest = await page.evaluate(
    () => (window as unknown as { frames: { longest: number } }).frames.longest
  );
  expect(longest, 'longest time without a new frame (ms)').toBeLessThan(500);
});

test('5: the first headline does not wait for the scripts', async ({ page }) => {
  await page.route('**/_next/static/**/*.js', async (route) => {
    await after(10_000); // longer than the test looks
    await route.continue().catch(() => {});
  });
  await page.goto('/', { waitUntil: 'commit' });

  const headline = page.getByRole('heading', { level: 1 });
  // Under the 4s after which hidden text is shown anyway (`reveal-fallback`, reveal.css).
  await expect(headline).toBeVisible({ timeout: 2500 });
  await expect(headline).toHaveCSS('opacity', '1', { timeout: 1000 });
});

test('9: “See more” appears at the mouse, stays when it leaves, and follows it again', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, '/');
  const label = page.getByText('See more').first();
  const photo = page.locator('[data-photo]').first();
  await photo.scrollIntoViewIfNeeded();
  await after(2500); // the photo has arrived

  const box = await photo.boundingBox();
  if (!box) throw new Error('The photo is not on screen.');
  const y = Math.max(box.y, 0) + 200;
  const left = { x: box.x + 200, y };
  const right = { x: box.x + box.width - 200, y };
  const outside = { x: box.x + box.width / 2, y: box.y - 40 };
  const distance = async (x: number) => {
    const at = await label.boundingBox();
    if (!at) throw new Error('The label is not on screen.');
    return Math.abs(at.x + at.width / 2 - x);
  };

  await page.mouse.move(left.x, left.y);
  await after(50);
  expect(await distance(left.x), 'distance from the mouse (px)').toBeLessThan(80);

  // It stays, and it is all there, not cut by the photo's edge.
  await after(800);
  await page.mouse.move(outside.x, outside.y);
  await after(800);
  await expect(label).toHaveCSS('opacity', '1');
  expect(await distance(left.x), 'distance from where it was left (px)').toBeLessThan(80);

  await page.mouse.move(right.x, right.y);
  await page.mouse.move(right.x - 2, right.y);
  await after(1000);
  expect(await distance(right.x), 'distance from the mouse (px)').toBeLessThan(80);

  await page.mouse.move(box.x + box.width - 1, y);
  await after(1000);
  const at = await label.boundingBox();
  if (!at) throw new Error('The label is not on screen.');
  expect(at.x + at.width).toBeLessThanOrEqual(box.x + box.width);
});

test('10: the last click on the Work layout switch wins', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, '/work');
  const list = page.getByRole('button', { name: 'List' });
  const grid = page.getByRole('button', { name: 'Grid' });
  await expect(list).toHaveAttribute('aria-pressed', 'true');

  await grid.click();
  await after(100);
  await list.click();
  await after(2000); // whatever plays is over

  await expect(list).toHaveAttribute('aria-pressed', 'true');
  await expect(grid).toHaveAttribute('aria-pressed', 'false');
});

test.describe('11: the theme', () => {
  /** How light the page is, 0 to 255. */
  const lightness = (page: Page) =>
    page.evaluate(() => {
      const [r, g, b] = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g) ?? [];
      return (Number(r) + Number(g) + Number(b)) / 3;
    });

  test.use({ colorScheme: 'dark' });

  test.fail('follows a system set to dark', async ({ page }) => {
    await open(page, '/');
    expect(await lightness(page)).toBeLessThan(80);
  });

  test('keeps what the visitor chose, whatever the system says', async ({ page }) => {
    const isDark = async () => (await lightness(page)) < 128;
    await open(page, '/');
    const before = await isDark();
    await page.getByRole('button', { name: /^Switch to/ }).click();
    await expect.poll(isDark).toBe(!before);

    await page.reload();
    expect(await isDark()).toBe(!before);
  });
});

for (const theme of ['light', 'dark'] as const) {
  for (const path of ['/', '/about', '/work', '/work/project-one', '/contact']) {
    test(`12: text is dark enough to read: ${path}, ${theme}`, async ({ page }) => {
      test.fail(theme === 'light', 'the lighter grey is too light');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.addInitScript((value) => localStorage.setItem('theme', value), theme);
      await open(page, path);
      expect(await page.evaluate(faintText)).toEqual([]);
    });
  }
}

test('14: the 404 page’s button is never cut off', async ({ page }) => {
  // Watched from the first frame, because it is while it arrives that a mask cuts it.
  await page.addInitScript(() => {
    const cut = new Set<string>();
    Object.assign(window, { cut });
    const frame = () => {
      const button = document.querySelector('main a[href="/"]');
      if (button?.checkVisibility({ visibilityProperty: true, opacityProperty: true })) {
        const box = button.getBoundingClientRect();
        for (let el = button.parentElement; el && el !== document.body; el = el.parentElement) {
          const { overflowX, overflowY } = getComputedStyle(el);
          if (overflowX === 'visible' && overflowY === 'visible') continue;
          const room = el.getBoundingClientRect();
          if (box.bottom > room.bottom + 1 || box.top < room.top - 1) cut.add(el.className);
        }
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  await open(page, '/no-such-page');
  await expect(page.locator('main a[href="/"]')).toBeVisible();
  await scrollThrough(page);
  await after(2000);

  expect(await page.evaluate(() => [...(window as unknown as { cut: Set<string> }).cut])).toEqual(
    []
  );
});
