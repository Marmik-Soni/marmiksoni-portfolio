import { expect, test, type Page } from '@playwright/test';

// The text reveal on a phone (the owner, 2026-12-29: "There is no text reveal animation on
// phone"; the day's first version left "unpolished" pale text up the screen). What a visitor
// sees, not how it is done.

test.use({ viewport: { width: 390, height: 720 }, isMobile: true, hasTouch: true });

/** Text a visitor can see that is not at full strength. */
const pale = (page: Page) =>
  page.evaluate(() => {
    const found: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement!;
      const box = el.getBoundingClientRect();
      if (!node.nodeValue?.trim() || !box.width || !el.closest('main')) continue;
      if (box.bottom < 0 || box.top > window.innerHeight * 0.9) continue;
      let opacity = 1;
      for (let at: Element | null = el; at; at = at.parentElement)
        opacity *= Number(getComputedStyle(at).opacity);
      if (el.closest('[data-reveal], [data-reveal-item]') && opacity < 0.98)
        found.push(node.nodeValue.trim());
    }
    return found;
  });

for (const path of ['/', '/about', '/work/project-one']) {
  test(`text fades in on screen as a phone scrolls, and is solid soon after: ${path}`, async ({
    page,
  }) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);
    // A calm scroll, at 600px a second. How many moments show text on its way in, and how far
    // up the screen it is still faint.
    const seen = await page.evaluate(
      () =>
        new Promise<{ moments: number; highest: number }>((resolve) => {
          const from = performance.now();
          let moments = 0;
          let highest = 0;
          const step = (now: number) => {
            const y = Math.min(1800, (now - from) * 0.6);
            window.scrollTo({ top: y, behavior: 'instant' });
            let faint = false;
            for (const el of document.querySelectorAll(
              'main [data-reveal] *, main [data-reveal], main [data-reveal-item]'
            )) {
              const opacity = Number(getComputedStyle(el).opacity);
              const up = window.innerHeight - el.getBoundingClientRect().bottom;
              if (up < 4 || up > window.innerHeight || opacity > 0.7) continue;
              faint = true;
              highest = Math.max(highest, up);
            }
            if (faint) moments += 1;
            if (y < 1800) requestAnimationFrame(step);
            else resolve({ moments, highest });
          };
          requestAnimationFrame(step);
        })
    );
    expect(seen.moments, 'moments with text on its way in').toBeGreaterThan(10);
    expect(seen.highest, 'px up the screen').toBeLessThan(720 / 2);

    await page.waitForTimeout(1500);
    expect(await pale(page)).toEqual([]);
  });
}

test('text stays when the phone is turned, and is there after a jump down the page', async ({
  page,
}) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => window.scrollTo({ top: 900, behavior: 'instant' }));
  await page.waitForTimeout(300); // some lines are in, some on their way
  await page.setViewportSize({ width: 720, height: 390 });
  await page.waitForTimeout(1500);
  expect(await pale(page)).toEqual([]);

  await page.setViewportSize({ width: 390, height: 720 });
  await page.waitForTimeout(300);
  await page.evaluate(() =>
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
  );
  await page.waitForTimeout(1500);
  expect(await pale(page)).toEqual([]);
  // What the jump passed over is there on the way back up.
  await page.evaluate(() => window.scrollTo({ top: 1500, behavior: 'instant' }));
  await page.waitForTimeout(1500);
  expect(await pale(page)).toEqual([]);
});
