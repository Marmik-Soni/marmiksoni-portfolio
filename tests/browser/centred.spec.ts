import { expect, test, type Page } from '@playwright/test';
import { open } from './scroll';

// The owner, 2027-01-01: "center the divs for these small things ... check all the buttons".

test.use({ viewport: { width: 1440, height: 810 } });

/** The free space at both ends of a pill: to its dot or word, and to its word or arrow. */
const space = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((pill) => {
      const box = pill.getBoundingClientRect();
      const range = document.createRange();
      const words = [...pill.querySelectorAll('[data-on="true"]'), pill][0];
      range.selectNodeContents(words);
      const text = range.getBoundingClientRect();
      const arrow = getComputedStyle(pill, '::after');
      const em = parseFloat(getComputedStyle(pill).fontSize);
      // The arrow's drawing is an eighth of an em inside its box; the border is 1px.
      return Number(arrow.opacity) > 0.9
        ? [text.left - box.left, parseFloat(arrow.right) + em / 8 + 1]
        : [
            // The dot, a circle cut out of the fill.
            ((circle) => parseFloat(circle[2]) - parseFloat(circle[1]))(
              /circle\(([\d.]+)px at ([\d.]+)px/.exec(getComputedStyle(pill, '::before').clipPath)!
            ),
            box.right - text.right,
          ];
    });

for (const [path, selector] of [
  ['/', 'footer a[href="/contact"]'],
  ['/', 'main a[href="/work"]'],
  ['/contact', 'button[type="submit"]'],
])
  test(`what is in the button is in its middle: ${path} ${selector}`, async ({ page }) => {
    await open(page, path);
    const [left, right] = await space(page, selector);
    expect(Math.abs(left - right), 'at rest').toBeLessThan(1.5);

    await page
      .locator(selector)
      .first()
      .evaluate((pill) => pill.setAttribute('data-tapped', ''));
    await page.waitForTimeout(800);
    const [start, end] = await space(page, selector);
    expect(Math.abs(start - end), 'hovered').toBeLessThan(1.5);
  });

for (const width of [1024, 1440, 1920])
  test(`the theme switch is level with the links' capitals at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 810 });
    await open(page, '/about');
    await page.waitForTimeout(2500);
    const off = await page.evaluate(() => {
      const icon = document.querySelector('header button[aria-label*="theme"] svg')!;
      const { top, bottom } = icon.getBoundingClientRect();
      const link = document.querySelector('header nav a')!;
      // Something empty at the end of the word stands on its baseline.
      const mark = document.createElement('span');
      mark.style.display = 'inline-block';
      link.append(mark);
      const baseline = mark.getBoundingClientRect().bottom;
      mark.remove();
      const canvas = document.createElement('canvas').getContext('2d')!;
      const { fontWeight, fontSize, fontFamily } = getComputedStyle(link);
      canvas.font = `${fontWeight} ${fontSize} ${fontFamily}`;
      const capital = canvas.measureText('H').actualBoundingBoxAscent;
      return (top + bottom) / 2 - (baseline - capital / 2);
    });
    expect(Math.abs(off)).toBeLessThan(0.6);
  });
