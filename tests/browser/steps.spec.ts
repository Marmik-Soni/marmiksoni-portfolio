import { expect, test, type Page } from '@playwright/test';

// The steps on the home page take turns in one place, each with its photo (the owner's idea,
// 2026-12-30). What a visitor sees, not how it is done.

const TITLES = [
  'Consultation',
  'Design & Concept',
  'Technology Selection',
  'Development',
  'Launch',
];

/** The step titles, and pictures in the section, a visitor can see now. */
const onScreen = (page: Page) =>
  page.evaluate(() => {
    const strength = (el: Element | null) => {
      let opacity = 1;
      for (; el; el = el.parentElement) opacity *= Number(getComputedStyle(el).opacity);
      return opacity;
    };
    const inView = (el: Element) => {
      const box = el.getBoundingClientRect();
      return box.height > 0 && box.top >= 0 && box.bottom <= window.innerHeight;
    };
    const titles = [...document.querySelectorAll('#process h3')].filter(inView);
    // The picture on top in the middle of the right half.
    const x = window.innerWidth * 0.75;
    const y = window.innerHeight / 2;
    const right = [...document.querySelectorAll<HTMLImageElement>('#process img')]
      .filter((el) => {
        const box = el.getBoundingClientRect();
        const covers = box.left < x && box.right > x && box.top < y && box.bottom > y;
        return covers && el.checkVisibility({ visibilityProperty: true });
      })
      .at(-1);
    return {
      solid: titles.filter((el) => strength(el) > 0.98).map((el) => el.textContent),
      pale: titles.filter((el) => strength(el) > 0 && strength(el) <= 0.98).length,
      photo: right?.complete && right.naturalWidth ? right.currentSrc : null,
    };
  });

const section = (page: Page) =>
  page.evaluate(() => {
    const box = document.querySelector('#process')!.getBoundingClientRect();
    return { top: box.top + window.scrollY, bottom: box.bottom + window.scrollY };
  });

test.describe('laptop', () => {
  test.use({ viewport: { width: 1440, height: 810 } });

  test('making the window narrow and wide again does not lose the place', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const { top } = await section(page);
    await page.evaluate((to) => window.scrollTo({ top: to, behavior: 'instant' }), top + 1700);
    await page.waitForTimeout(1500);
    await page.setViewportSize({ width: 900, height: 700 });
    await page.waitForTimeout(800);
    await page.setViewportSize({ width: 1440, height: 810 });
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(top);
    expect((await onScreen(page)).solid).toHaveLength(1);
  });

  test('every step is shown alone, at full strength, on the way down and back up', async ({
    page,
  }) => {
    test.setTimeout(45_000);
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const { top, bottom } = await section(page);

    /** What is at rest at each stop. */
    const walk = async (from: number, to: number) => {
      const seen: string[] = [];
      for (let y = from; from < to ? y <= to : y >= to; y += from < to ? 500 : -500) {
        await page.evaluate((to) => window.scrollTo({ top: to, behavior: 'instant' }), y);
        await page.waitForTimeout(1600);
        const now = await onScreen(page);
        expect(now.pale, `half shown at ${y}`).toBe(0);
        expect(now.solid.length, `titles at ${y}`).toBeLessThan(2);
        const title = now.solid[0];
        if (!title) continue;
        expect(now.photo, `photo of ${title}`).toBeTruthy();
        if (seen.at(-1) !== `${title} ${now.photo}`) seen.push(`${title} ${now.photo}`);
      }
      return seen;
    };

    const down = await walk(top, bottom - 810);
    expect(down.map((one) => one.replace(/ http.*/, ''))).toEqual(TITLES);
    expect(new Set(down.map((one) => one.replace(/.* http/, ''))).size).toBe(TITLES.length);
    expect(await walk(bottom - 810, top)).toEqual([...down].reverse());
  });
});

for (const [name, use] of [
  ['reduced motion', { viewport: { width: 1440, height: 810 }, reducedMotion: 'reduce' }],
  ['a very low window', { viewport: { width: 1280, height: 460 } }],
  ['a phone', { viewport: { width: 390, height: 720 }, isMobile: true, hasTouch: true }],
] as const) {
  test(`${name}: the steps are a plain list`, async ({ browser }) => {
    const page = await browser.newPage(use);
    const photos: string[] = [];
    page.on(
      'request',
      (one) => /consultation|technology|launch/.test(one.url()) && photos.push(one.url())
    );
    await page.goto('/');
    for (const title of TITLES) {
      const heading = page.getByRole('heading', { name: title, exact: true });
      await heading.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await expect.poll(async () => (await onScreen(page)).solid).toContain(title);
    }
    // Each is further down the page than the one before.
    const tops = await page
      .locator('#process h3')
      .evaluateAll((all) => all.map((el) => el.getBoundingClientRect().top));
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
    expect(new Set(tops).size).toBe(TITLES.length);
    // A phone shows no step photos, so it does not pay for them.
    if (name === 'a phone') expect(photos).toEqual([]);
    await page.close();
  });
}
