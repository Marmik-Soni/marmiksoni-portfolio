import { expect, test, type Page } from '@playwright/test';
import { open } from './scroll';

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
  await open(page, '/');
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
    }
    await page.waitForTimeout(SETTLED);
    expect(await shown(page)).toEqual(only(3));
  });

  // The owner, 2026-12-31: "when we are spamming the hover, the text cannot keep up".
  test('the text keeps up with quick hovers', async ({ page }) => {
    await toServices(page);
    const late = await page.evaluate(async () => {
      const names = [...document.querySelectorAll<HTMLElement>('#process button')];
      const texts = [...document.querySelectorAll<HTMLElement>('#process p')];
      const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
      /** How clearly the first line of a text can be read, 0 to 1. */
      const clear = (text: HTMLElement) => {
        if (getComputedStyle(text).visibility !== 'visible') return 0;
        const line = [...text.querySelectorAll('*')].find((el) => !el.children.length);
        let opacity = 1;
        for (let el = line; el && el !== text; el = el.parentElement!)
          opacity *= Number(getComputedStyle(el).opacity);
        return opacity;
      };
      const waits: number[] = [];
      // Four bursts of hovers, each ending somewhere else.
      for (const burst of [
        [1, 2, 3, 4, 3, 2],
        [3, 4],
        [3, 2, 1, 2, 1, 0],
        [1, 2, 3, 2, 3, 4],
      ]) {
        for (const index of burst) {
          names[index].click();
          await pause(130);
        }
        const last = texts[burst.at(-1)!];
        const start = performance.now() - 130;
        while (clear(last) < 0.5 && performance.now() - start < 3000)
          await new Promise(requestAnimationFrame);
        waits.push(performance.now() - start);
        await pause(1200);
      }
      return Math.max(...waits);
    });
    expect(late, 'ms until the last text can be read').toBeLessThan(480);
  });

  // The owner, 2026-12-31: "when someone jumps first to last, it should simply skip the rest".
  test('going from the first name to the last skips the photos between', async ({ page }) => {
    await toServices(page);
    await page.evaluate(() => {
      const seen = new Set<string>();
      Object.assign(window, { seen });
      const look = () => {
        document.querySelectorAll('#process img').forEach((el) => {
          if (el.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
            seen.add(el.getAttribute('alt')!);
        });
        requestAnimationFrame(look);
      };
      look();
    });
    for (const index of [0, 1, 2, 3, 4]) {
      const box = (await name(page, index).boundingBox())!;
      await page.mouse.move(box.x + 80, box.y + box.height / 2);
      if (index < 4) await page.waitForTimeout(30);
    }
    await page.waitForTimeout(SETTLED);
    expect(await shown(page)).toEqual(only(4));
    // The first and the last.
    const seen = await page.evaluate(() => [...(window as unknown as { seen: Set<string> }).seen]);
    expect(seen).toHaveLength(2);
  });

  // The owner, 2026-12-31: "the hover doesn't work unless the scroll finishes".
  test('hover works while the page scrolls under a still mouse', async ({ page }) => {
    await toServices(page, 420);
    const box = (await name(page, 0).boundingBox())!;
    await page.mouse.move(box.x + 80, box.y - 40);
    // Scrolling all the time: one small step per frame, until the third name is under the mouse.
    const pitch = (await name(page, 1).boundingBox())!.y - box.y;
    const during = await page.evaluate(
      (distance) =>
        new Promise<number>((resolve) => {
          const from = window.scrollY;
          const start = performance.now();
          const step = (now: number) => {
            const y = Math.min(distance, (now - start) * 0.25);
            window.scrollTo({ top: from + y, behavior: 'instant' });
            if (y < distance) return requestAnimationFrame(step);
            const names = [...document.querySelectorAll('#process button')];
            resolve(names.findIndex((el) => el.getAttribute('aria-pressed') === 'true'));
          };
          requestAnimationFrame(step);
        }),
      40 + pitch * 2.6
    );
    expect(during, 'the name lit when the page stops').toBe(2);
    await page.waitForTimeout(SETTLED);
    expect(await shown(page)).toEqual(only(2));
  });

  test('the keyboard chooses a service', async ({ page }) => {
    await toServices(page);
    await name(page, 0).focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.waitForTimeout(SETTLED);
    expect(await shown(page)).toEqual(only(2));
  });

  // The owner, 2026-12-31: "leave some space on both top and bottom".
  for (const width of [1024, 1440, 1920])
    test(`the words sit inside the photo's height at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 810 });
      await toServices(page);
      const { above, below } = await page.evaluate(() => {
        const box = (el: Element) => el.getBoundingClientRect();
        const section = document.querySelector('#process')!;
        const photo = box(section.querySelector('img')!);
        const texts = [...section.querySelectorAll('p')].map((el) => box(el).bottom);
        return {
          above: box(section.querySelector('button')!).top - photo.top,
          below: photo.bottom - Math.max(...texts),
        };
      });
      expect(above).toBeGreaterThan(8);
      expect(below).toBeGreaterThan(8);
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
    // One line down the page (the owner, 2026-12-31).
    const names = (await name(page, 0).boundingBox())!;
    expect(Math.abs(names.x - portrait.left)).toBeLessThan(1);
    // And the same space between the two in both rows, the photo as tall as the portrait.
    const photo = (await page.locator('#process img').first().boundingBox())!;
    expect(Math.abs(photo.x + photo.width - text.right)).toBeLessThan(1);
    expect(Math.abs(photo.height - portrait.height)).toBeLessThan(3);
    expect(
      Math.max(text.bottom, portrait.bottom) - Math.min(text.top, portrait.top)
    ).toBeLessThanOrEqual(810);
  });
});

for (const width of [360, 390, 412, 1024, 1366])
  test(`the texts keep their lines as they come to rest at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 760 });
    await toServices(page);
    const moved = await page.evaluate(async () => {
      const names = [...document.querySelectorAll<HTMLElement>('#process button')];
      const texts = [...document.querySelectorAll<HTMLElement>('#process p')];
      /** Which line each word is on. */
      const lines = (text: HTMLElement) => {
        const range = document.createRange();
        const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
        const found: string[] = [];
        for (let node = walker.nextNode(); node; node = walker.nextNode())
          for (const { 0: word, index } of (node.nodeValue ?? '').matchAll(/\S+/g)) {
            range.setStart(node, index);
            range.setEnd(node, index + word.length);
            found.push(`${word} ${Math.round(range.getBoundingClientRect().left / 4)}`);
          }
        return found.join();
      };
      const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
      const wrong: string[] = [];
      for (const index of [1, 2, 3, 4, 0]) {
        names[index].click();
        await pause(350);
        const moving = lines(texts[index]);
        await pause(1100);
        if (lines(texts[index]) !== moving) wrong.push(names[index].textContent!);
      }
      return wrong;
    });
    expect(moved).toEqual([]);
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

// The owner, 2026-12-31, about a phone: select the title, and the photo and the text change
// below it, in order. The heights are those with Chrome's bars shown.
for (const [width, height] of [
  [412, 735],
  [390, 695],
  [360, 640],
]) {
  test.describe(`on a ${width}px phone`, () => {
    test.use({ viewport: { width, height }, hasTouch: true, isMobile: true });

    test('names, photo and text read downwards on one screen', async ({ page }) => {
      await toServices(page, 20);
      await name(page, 3).tap();
      await page.waitForTimeout(SETTLED);
      expect(await shown(page)).toEqual(only(3));
      const at = await page.evaluate(() => {
        const box = (el: Element) => el.getBoundingClientRect();
        const section = document.querySelector('#process')!;
        const names = [...section.querySelectorAll('button')].map(box);
        const photo = box(section.querySelector('img')!);
        const texts = [...section.querySelectorAll('p')].map(box);
        return [
          names[0].top,
          names[4].bottom,
          photo.top,
          photo.bottom,
          Math.min(...texts.map((b) => b.top)),
          Math.max(...texts.map((b) => b.bottom)),
          window.innerHeight,
        ];
      });
      // Five edges, each under the last, from the first name to the end of the screen. A row's
      // own padding may reach a few pixels under the photo's edge.
      at.slice(1).forEach((edge, i) => expect(edge, `edge ${i + 1}`).toBeGreaterThan(at[i] - 8));
    });
  });
}

test.describe('projects on a phone', () => {
  test.use({ viewport: { width: 390, height: 695 }, hasTouch: true, isMobile: true });

  test('a card has one button, and the live site is in the case study', async ({ page }) => {
    await open(page, '/');
    const card = page.locator('#work li').filter({ hasText: 'Project One' }).first();
    await expect(card.getByRole('link', { name: /Live site/ })).toHaveCount(0);
    await card.getByRole('link', { name: 'Case study: Project One' }).tap();
    await expect(page).toHaveURL(/project-one$/);
    await expect(page.getByRole('link', { name: /Live site/ })).toBeVisible();
  });
});
