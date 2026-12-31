import { expect, test, type Page } from '@playwright/test';
import { open } from './scroll';

// Pressing the theme switch changes the page in one piece (the owner's recording, 2026-12-30:
// a button's words arrived after the button, and the page's background after both). Whether it
// fades or not, and how, is free: no part may be ahead of another.

/** Presses the switch and watches every colour on screen, frame by frame. Each part's
 *  progress goes from 0 (the old theme) to 1 (the new one). Returns the widest gap seen
 *  between two parts in one frame, and who was furthest behind. */
const watchSwitch = (page: Page) =>
  page.evaluate(async () => {
    const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    const cache = new Map<string, number[]>();
    const read = (colour: string) => {
      if (!cache.has(colour)) {
        pen.clearRect(0, 0, 1, 1);
        pen.fillStyle = colour;
        pen.fillRect(0, 0, 1, 1);
        cache.set(colour, [...pen.getImageData(0, 0, 1, 1).data]);
      }
      return cache.get(colour)!;
    };
    // What a visitor can see: not the form's hidden fields, one of them far off the screen.
    const parts = [...document.querySelectorAll('body, body *')].filter(
      (el) =>
        el.checkVisibility({ visibilityProperty: true }) && el.getBoundingClientRect().right > 0
    );
    const look = () =>
      parts.flatMap((el) => {
        const style = getComputedStyle(el);
        return [read(style.color), read(style.backgroundColor)];
      });

    const frames = [look()];
    const press = [...document.querySelectorAll<HTMLElement>('button[aria-label^="Switch to"]')];
    press.find((el) => el.checkVisibility({ visibilityProperty: true }))!.click();
    const start = performance.now();
    while (performance.now() - start < 1800) {
      await new Promise(requestAnimationFrame);
      frames.push(look());
    }

    const first = frames[0];
    const last = frames[frames.length - 1];
    const far = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]));
    // A text reveal that ends meanwhile takes its lines off the page again: they have no colour.
    const moving = first
      .map((_, i) => i)
      .filter((i) => parts[Math.floor(i / 2)].isConnected && far(first[i], last[i]) > 60);
    let gap = 0;
    let behind = '';
    for (const frame of frames) {
      const progress = moving.map((i) => far(first[i], frame[i]) / far(first[i], last[i]));
      const low = Math.min(...progress);
      const spread = Math.max(...progress) - low;
      if (spread > gap) {
        gap = spread;
        const el = parts[Math.floor(moving[progress.indexOf(low)] / 2)];
        behind = `${el.tagName} ${el.textContent?.trim().slice(0, 30)}`;
      }
    }
    return { changed: moving.length, gap, behind };
  });

const sizes = { laptop: { width: 1280, height: 720 }, phone: { width: 390, height: 780 } };

for (const [size, viewport] of Object.entries(sizes)) {
  for (const path of ['/', '/about', '/work', '/work/project-one', '/contact']) {
    test(`the theme changes in one piece: ${path}, ${size}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ colorScheme: 'dark' });
      await open(page, path);
      if (size === 'phone') await page.getByRole('button', { name: 'Menu' }).click();
      await page.waitForTimeout(1500);

      for (const way of ['to light', 'to dark']) {
        const { changed, gap, behind } = await watchSwitch(page);
        expect(changed, way).toBeGreaterThan(5);
        expect(gap, `${way}: ${behind} is behind`).toBeLessThan(0.2);
      }
    });
  }
}

test('a press during the theme’s fade is not lost', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const press = async (name: string | RegExp, role: 'button' | 'link') => {
    const box = (await page.getByRole(role, { name }).first().boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  };
  // Twice, quickly: back where it was.
  await press(/^Switch to/, 'button');
  await page.waitForTimeout(120);
  await press(/^Switch to/, 'button');
  await page.waitForTimeout(700);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  // And straight on to another page.
  await press(/^Switch to/, 'button');
  await page.waitForTimeout(120);
  await press('About', 'link');
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});
