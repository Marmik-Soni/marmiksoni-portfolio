import { expect, test, type Page } from '@playwright/test';

// The services on the home page: one photo, five names, and a text that change together (the
// owner's reference, 2026-12-30). What a visitor sees, not how it is done.

const SETTLED = 1800;

const name = (page: Page, index: number) => page.locator('#process button').nth(index);

/** Which service each of the three parts shows. */
const shown = (page: Page) =>
  page.evaluate(() => {
    const section = document.querySelector('#process')!;
    const seen = (selector: string) =>
      [...section.querySelectorAll(selector)].flatMap((el, index) =>
        el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) ? [index] : []
      );
    const buttons = [...section.querySelectorAll('button')];
    return {
      name: buttons.flatMap((el, i) => (el.getAttribute('aria-pressed') === 'true' ? [i] : [])),
      photo: seen('img').filter((i) => section.querySelectorAll('img')[i].naturalWidth > 0),
      text: seen('p'),
    };
  });
const only = (index: number) => ({ name: [index], photo: [index], text: [index] });

const size = (page: Page) =>
  page.evaluate(() => {
    const box = document.querySelector('#process')!.getBoundingClientRect();
    return [box.height, document.documentElement.scrollHeight];
  });

async function toServices(page: Page, above = 60) {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.evaluate((space) => {
    const top = document.querySelector('#process')!.getBoundingClientRect().top;
    window.scrollTo({ top: top + window.scrollY - space, behavior: 'instant' });
  }, above);
  await page.waitForTimeout(2000);
}

test.describe('with a mouse', () => {
  test.use({ viewport: { width: 1440, height: 810 } });

  test('hovering a name changes the photo and the text, and nothing moves', async ({ page }) => {
    await toServices(page);
    expect(await shown(page)).toEqual(only(0));
    const before = await size(page);
    for (const index of [2, 4, 1]) {
      await name(page, index).hover();
      await page.waitForTimeout(SETTLED);
      expect(await shown(page)).toEqual(only(index));
      expect(await size(page)).toEqual(before);
    }
  });

  test('a mouse running over the names ends on the last one', async ({ page }) => {
    await toServices(page);
    for (const index of [1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3]) {
      const box = (await name(page, index).boundingBox())!;
      await page.mouse.move(box.x + 80, box.y + box.height / 2);
      await page.waitForTimeout(45);
      // Never two texts over each other.
      expect((await shown(page)).text.length).toBeLessThanOrEqual(1);
      // Nor photos seen through each other (the owner's recording, 2026-12-30).
      const faint = await page.evaluate(() =>
        [...document.querySelectorAll('#process img')].filter((img) => {
          let opacity = 1;
          for (let el: Element | null = img; el; el = el.parentElement)
            opacity *= Number(getComputedStyle(el).opacity);
          return img.checkVisibility({ visibilityProperty: true }) && opacity > 0 && opacity < 1;
        })
      );
      expect(faint).toHaveLength(0);
    }
    await page.waitForTimeout(SETTLED);
    expect(await shown(page)).toEqual(only(3));
  });

  test('scrolling past with a still mouse changes nothing', async ({ page }) => {
    await toServices(page, 700);
    const box = (await name(page, 0).boundingBox())!;
    await page.mouse.move(box.x + 80, 400);
    await page.waitForTimeout(300);
    for (let i = 0; i < 9; i += 1) {
      await page.mouse.wheel(0, 100);
      await page.waitForTimeout(80);
    }
    await page.waitForTimeout(SETTLED);
    expect(await shown(page)).toEqual(only(0));
  });

  test('the keyboard chooses a service', async ({ page }) => {
    await toServices(page);
    await name(page, 0).focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.waitForTimeout(SETTLED);
    expect(await shown(page)).toEqual(only(2));
  });

  test('the large paragraph and the portrait are on the screen together', async ({ page }) => {
    await toServices(page);
    const [text, portrait] = await page.evaluate(() =>
      [
        [...document.querySelectorAll('main p')].find((p) => /I help brands/.test(p.textContent!))!,
        [...document.querySelectorAll('main img[alt^="Portrait"]')].find((i) => i.clientWidth)!,
      ].map((el) => el.getBoundingClientRect().toJSON())
    );
    expect(text.right).toBeLessThan(portrait.left);
    expect(
      Math.max(text.bottom, portrait.bottom) - Math.min(text.top, portrait.top)
    ).toBeLessThanOrEqual(810);
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true });

  test('a tap changes the photo and the text', async ({ page }) => {
    await toServices(page);
    for (const index of [2, 4]) {
      await name(page, index).tap();
      await page.waitForTimeout(SETTLED);
      expect(await shown(page)).toEqual(only(index));
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});
