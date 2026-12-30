import { expect, test, type Page } from '@playwright/test';

// The text reveal as a visitor scrolls, on a phone and a laptop. The owner, 2026-12-29 and 30:
// "There is no text reveal animation on phone", "too quick for anyone to catch up like the text
// is already revealed there even before I reach"; and before that "unpolished", for pale text
// high up the screen. What a visitor sees, not how it is done.

const phone = { viewport: { width: 390, height: 720 }, isMobile: true, hasTouch: true };
const laptop = { viewport: { width: 1440, height: 810 } };

/** Text a visitor can see that is not at full strength. */
const pale = (page: Page) =>
  page.evaluate(() => {
    const found: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement!;
      const box = el.getBoundingClientRect();
      if (!node.nodeValue?.trim() || !box.width || !el.closest('main')) continue;
      if (box.bottom < 0 || box.top > window.innerHeight * 0.8) continue;
      // A step waiting its turn on the held screen: steps.spec.ts looks at those.
      if (el.closest('[data-slide][data-waiting]')) continue;
      let opacity = 1;
      for (let at: Element | null = el; at; at = at.parentElement)
        opacity *= Number(getComputedStyle(at).opacity);
      if (el.closest('[data-reveal], [data-reveal-item]') && opacity < 0.98)
        found.push(node.nodeValue.trim());
    }
    return found;
  });

for (const [screen, use] of [
  ['phone', phone],
  ['laptop', laptop],
] as const) {
  test.describe(screen, () => {
    test.use(use);
    for (const path of ['/', '/about', '/work/project-one']) {
      test(`text can be seen coming in, and is solid soon after: ${path}`, async ({ page }) => {
        await page.goto(path);
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(1500);
        // A calm scroll, at 600px a second.
        const seen = await page.evaluate(
          () =>
            new Promise<{ seen: number; highest: number }>((resolve) => {
              const from = performance.now();
              /** For each block of text: how long a visitor could see a line of it on its way in, ms. */
              const faint = new Map<Element, number>();
              const coming = new Map<Element, number>();
              let highest = 0;
              let before = from;
              const step = (now: number) => {
                const y = Math.min(1800, (now - from) * 0.6);
                window.scrollTo({ top: y, behavior: 'instant' });
                for (const el of document.querySelectorAll(
                  'main [data-reveal] > *, main [data-reveal-item]'
                )) {
                  const opacity = Number(getComputedStyle(el).opacity);
                  const up = window.innerHeight - el.getBoundingClientRect().bottom;
                  // Clear of the screen's edge, where nobody is reading yet.
                  if (up < window.innerHeight * 0.1 || up > window.innerHeight) continue;
                  // A step waiting its turn: steps.spec.ts.
                  if (el.closest('[data-slide][data-waiting]')) continue;
                  const pale = opacity > 0.05 && opacity < 0.9;
                  const time = (coming.get(el) ?? 0) + (pale ? now - before : 0);
                  coming.set(el, time);
                  // By block, because the lines are gone once it is plain text again.
                  const block = el.closest('[data-reveal]') ?? el;
                  faint.set(block, Math.max(faint.get(block) ?? 0, time));
                  if (opacity < 0.7) highest = Math.max(highest, up / window.innerHeight);
                }
                before = now;
                if (y < 1800) requestAnimationFrame(step);
                else {
                  const times = [...faint.values()].sort((a, b) => a - b);
                  resolve({ seen: times[times.length >> 1] ?? 0, highest });
                }
              };
              requestAnimationFrame(step);
            })
        );
        expect(seen.seen, 'ms a typical text is seen coming in').toBeGreaterThan(200);
        expect(seen.highest, 'share of the screen').toBeLessThan(0.55);

        await page.waitForTimeout(2000);
        expect(await pale(page)).toEqual([]);
      });
    }
  });
}

test.describe('phone', () => {
  test.use(phone);
  test('text stays when the phone is turned, and is there after a jump down the page', async ({
    page,
  }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => window.scrollTo({ top: 900, behavior: 'instant' }));
    await page.waitForTimeout(300); // some lines are in, some on their way
    await page.setViewportSize({ width: 720, height: 390 });
    await page.waitForTimeout(2000);
    expect(await pale(page)).toEqual([]);

    await page.setViewportSize({ width: 390, height: 720 });
    await page.waitForTimeout(300);
    await page.evaluate(() =>
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
    );
    await page.waitForTimeout(2000);
    expect(await pale(page)).toEqual([]);
    // What the jump passed over is there on the way back up.
    await page.evaluate(() => window.scrollTo({ top: 1500, behavior: 'instant' }));
    await page.waitForTimeout(2000);
    expect(await pale(page)).toEqual([]);
  });
});
