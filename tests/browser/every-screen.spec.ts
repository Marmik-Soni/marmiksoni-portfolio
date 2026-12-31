import { expect, test, type Page } from '@playwright/test';
import { open, scrollThrough } from './scroll';

// The home page on every screen, as the owner approved it in a sketch (2026-12-31).

const box = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => {
      const { left, top, right, bottom, height } = el.getBoundingClientRect();
      return { left, right, height, top: top + scrollY, bottom: bottom + scrollY };
    });

/** The paragraph "I help brands", the portrait beside it, and the services. */
const PORTRAIT = '#top + * img, #about img';

test.describe('a tablet held upright', () => {
  for (const [width, height] of [
    [600, 960],
    [768, 930],
    [820, 1106],
    [1000, 1330],
  ]) {
    test(`the headline, "I help brands" and the portrait are one screen: ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await open(page, '/');
      const portrait = await box(page, PORTRAIT);
      expect(portrait.bottom).toBeLessThanOrEqual(height);
      expect(portrait.top).toBeGreaterThan((await box(page, 'h1')).bottom);
      const services = await box(page, '#process');
      expect(services.height, 'the services fit the screen').toBeLessThan(height);
    });
  }
});

// Seven lines, so that no word gap is wide. Asked of a paragraph 2.5% wider than Chrome's: that is
// how wide another browser sets it.
for (const [width, height] of [
  [360, 643],
  [820, 1106],
]) {
  test(`"I help brands" has its seven lines with room to spare: ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, '/');
    const lines = await page.locator('#top + * p').evaluate((el) => {
      el.style.letterSpacing = `calc(${getComputedStyle(el).letterSpacing} + 0.0115em)`;
      return Math.round(
        el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)
      );
    });
    expect(lines).toBe(7);
  });
}

test('a phone on its side shows each part whole, with the browser’s bar', async ({ page }) => {
  await page.setViewportSize({ width: 776, height: 280 });
  await open(page, '/');
  expect((await box(page, PORTRAIT)).height).toBeLessThan(280);
  expect((await box(page, '#process')).height).toBeLessThan(280);
});

for (const [width, height] of [
  [320, 568],
  [360, 643],
  [430, 756],
  [600, 960],
  [776, 280],
  [770, 600],
  [820, 1106],
  [880, 600],
  [1000, 640],
  [1366, 641],
]) {
  test(`a project's last line is one line, and nothing is wider than the screen: ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await open(page, '/');
    const link = page.getByRole('link', { name: 'Case study: Project One' });
    const seen = await link.evaluate((el) => {
      const card = el.closest('li')!;
      const done = [...card.querySelectorAll('p')].find((p) =>
        p.textContent!.startsWith('Design &')
      )!;
      const [a, b] = [done, el].map((part) => part.getBoundingClientRect());
      return {
        space: b.left - a.right,
        level: Math.abs((a.top + a.bottom) / 2 - (b.top + b.bottom) / 2),
        wider: document.documentElement.scrollWidth - innerWidth,
      };
    });
    expect(seen.space).toBeGreaterThan(8);
    expect(seen.level).toBeLessThan(6);
    expect(seen.wider).toBeLessThanOrEqual(0);
  });
}

test('the arrow of "Case study" moves for a mouse and for the keyboard', async ({ page }) => {
  await open(page, '/');
  const link = page.getByRole('link', { name: 'Case study: Project One' });
  await link.scrollIntoViewIfNeeded();
  await page.waitForTimeout(2000);
  const arrows = () =>
    link.evaluate((el) =>
      [...el.querySelectorAll('svg')].map((svg) => Math.round(svg.getBoundingClientRect().x))
    );
  const rest = await arrows();
  await link.hover();
  await expect.poll(arrows).not.toEqual(rest);
  await page.mouse.move(5, 5);
  await expect.poll(arrows).toEqual(rest);
  await link.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(link).toBeFocused();
  await expect.poll(arrows).not.toEqual(rest);
});

test.describe('the footer on a phone', () => {
  for (const [width, height] of [
    [360, 643],
    [776, 280],
  ]) {
    test(`the message is in the middle, with no socials: ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await open(page, '/about');
      await scrollThrough(page);
      await page.waitForTimeout(1500);
      const footer = page.locator('footer');
      await expect(footer.getByRole('link', { name: 'LinkedIn' })).toBeHidden();
      const [heading, button, row] = await Promise.all([
        footer.getByRole('heading').boundingBox(),
        footer.getByRole('link').first().boundingBox(),
        footer.getByText('Copyright').boundingBox(),
      ]);
      const middle = (heading!.y + button!.y + button!.height) / 2;
      expect(Math.abs(middle - height / 2)).toBeLessThan(8);
      // Clear of the row: over it, or (sideways) well to the right of it.
      const clear = button!.y + button!.height < row!.y || button!.x > row!.x + row!.width + 40;
      expect(clear, 'the button is clear of the bottom row').toBe(true);
    });
  }

  test('the contact page keeps every way to reach the owner', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 643 });
    await open(page, '/contact');
    await expect(page.locator('footer').getByRole('link', { name: 'LinkedIn' })).toBeVisible();
    await expect(page.locator('footer').locator('a[href^="mailto:"]')).toBeVisible();
  });
});
