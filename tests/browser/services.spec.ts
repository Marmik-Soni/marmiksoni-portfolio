import { expect, test, type Page } from '@playwright/test';
import { open } from './scroll';

// The services on the home page are seen by scrolling (the owner, 2027-01-01: "they keep scrolling
// and they get to see them without interruption"). What a visitor sees, not how it is done.

const SETTLED = 1500;
const COUNT = 5;

const name = (page: Page, index: number) => page.locator('#process button').nth(index);

/** Which service the words beside the photos are about, and which photo is in the middle. */
const shown = (page: Page) =>
  page.evaluate(() => {
    const section = document.querySelector('#process')!;
    const middle = window.innerHeight / 2;
    const strong = (el: Element) => {
      let opacity = 1;
      for (let at: Element | null = el; at; at = at.parentElement)
        opacity *= Number(getComputedStyle(at).opacity);
      return opacity > 0.9 && el.checkVisibility({ visibilityProperty: true });
    };
    const which = (elements: Element[], test: (el: Element) => boolean) =>
      elements.flatMap((el, index) => (test(el) ? [index] : []));
    return {
      name: which([...section.querySelectorAll('button span')], strong),
      text: which([...section.querySelectorAll('button')], (button) =>
        strong(document.getElementById(button.getAttribute('aria-describedby')!)!)
      ),
      photo: which([...section.querySelectorAll('img')], (el) => {
        const { top, bottom } = el.getBoundingClientRect();
        return top < middle && bottom > middle;
      }),
    };
  });
const only = (index: number) => ({ name: [index], text: [index], photo: [index] });

/** Scrolls like a visitor, over about `ms`, until a photo's middle is the screen's. */
const scrollToPhoto = (page: Page, index: number, ms = 400) =>
  page.evaluate(
    ([at, time]) =>
      new Promise<void>((resolve) => {
        const photo = document.querySelectorAll('#process ol > li')[at].getBoundingClientRect();
        const from = window.scrollY;
        const way = (photo.top + photo.bottom - window.innerHeight) / 2;
        const start = performance.now();
        const step = (now: number) => {
          const share = Math.min(1, (now - start) / time);
          window.scrollTo({ top: from + way * share, behavior: 'instant' });
          if (share < 1) requestAnimationFrame(step);
          else resolve();
        };
        requestAnimationFrame(step);
      }),
    [index, ms]
  );

const places = (page: Page) =>
  page.evaluate(() => {
    const top = (el: Element) => el.getBoundingClientRect().top;
    const section = document.querySelector('#process')!;
    return {
      names: top(section.querySelector('button')!),
      photo: top(section.querySelector('ol > li')!),
    };
  });

for (const [width, height] of [
  [1024, 700],
  [1366, 641],
  [1920, 1000],
])
  test.describe(`on a ${width}px screen`, () => {
    test.use({ viewport: { width, height } });

    test('the words follow the photos, down and back up', async ({ page }) => {
      await open(page, '/');
      for (const index of [0, 1, 2, 3, 4, 2, 0]) {
        await scrollToPhoto(page, index);
        await page.waitForTimeout(SETTLED);
        expect(await shown(page)).toEqual(only(index));
      }
    });

    test('the names stay while the photos never stop', async ({ page }) => {
      await open(page, '/');
      await scrollToPhoto(page, 0);
      await page.waitForTimeout(SETTLED);
      let before = await places(page);
      expect(before.names).toBeGreaterThan(0);
      for (let index = 1; index < COUNT; index++) {
        await scrollToPhoto(page, index);
        const now = await places(page);
        expect(Math.abs(now.names - before.names)).toBeLessThan(1);
        expect(now.photo).toBeLessThan(before.photo - 200);
        before = now;
      }
      // Then they leave with the last photo.
      await page.evaluate(() => window.scrollBy({ top: 200, behavior: 'instant' }));
      expect(Math.abs((await places(page)).names - before.names + 200)).toBeLessThan(1);
    });

    test('all the words are on the screen beside every photo', async ({ page }) => {
      await open(page, '/');
      for (let index = 0; index < COUNT; index++) {
        await scrollToPhoto(page, index);
        await page.waitForTimeout(SETTLED);
        const text = page.locator(`#service-${index + 1}`);
        const box = (await text.boundingBox())!;
        expect((await name(page, 0).boundingBox())!.y).toBeGreaterThan(0);
        expect(box.y + box.height).toBeLessThan(height);
      }
    });
  });

test.describe('with a mouse', () => {
  test.use({ viewport: { width: 1440, height: 810 } });

  test('a mouse over a name changes nothing', async ({ page }) => {
    await open(page, '/');
    await scrollToPhoto(page, 1);
    await name(page, 3).hover();
    await page.waitForTimeout(SETTLED);
    expect(await shown(page)).toEqual(only(1));
  });

  test('a click on a name slides to its photo', async ({ page }) => {
    await open(page, '/');
    await scrollToPhoto(page, 0);
    for (const index of [4, 1, 2]) {
      await name(page, index).click();
      await expect.poll(() => shown(page), { timeout: 6000 }).toEqual(only(index));
      await page.waitForTimeout(700);
      expect(await shown(page)).toEqual(only(index));
    }
  });

  // The owner, 2027-01-01: "it doesn't skip to last, it follows whole order".
  test('a click goes straight to its text, past the ones between', async ({ page }) => {
    await open(page, '/');
    await scrollToPhoto(page, 0);
    await page.waitForTimeout(SETTLED);
    for (const [from, to] of [
      [0, 4],
      [4, 1],
    ]) {
      const seen = await page.evaluate(async (index) => {
        const texts = [...document.querySelectorAll('#process button')].map((el) =>
          document.getElementById(el.getAttribute('aria-describedby')!)!
        );
        const found = new Set<number>();
        document.querySelectorAll<HTMLElement>('#process button')[index].click();
        const start = performance.now();
        while (performance.now() - start < 3000) {
          texts.forEach((text, i) => {
            const words = [text, ...text.querySelectorAll('*')].filter((el) => !el.children.length);
            if (
              words.some((el) =>
                el.checkVisibility({ visibilityProperty: true, opacityProperty: true })
              )
            )
              found.add(i);
          });
          await new Promise(requestAnimationFrame);
        }
        return [...found].sort();
      }, to);
      expect(seen).toEqual([from, to].sort());
    }
  });

  // The owner, 2027-01-01: "a little blur on coming photos except the last one".
  test('a photo on its way in is soft, and sharp in the middle', async ({ page }) => {
    await open(page, '/');
    const blurred = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('#process img')].map(
          (el) => Number(/blur\(([\d.]+)px/.exec(getComputedStyle(el).filter)?.[1] ?? 0) > 1
        )
      );
    for (let index = 0; index < COUNT; index++) {
      await scrollToPhoto(page, index);
      await page.waitForTimeout(200);
      const now = await blurred();
      // This one and those before it are sharp, and so is the last; the next one is not yet.
      expect(now.slice(0, index + 1)).not.toContain(true);
      expect(now[COUNT - 1]).toBe(false);
      if (index + 1 < COUNT - 1) expect(now[index + 1]).toBe(true);
    }
  });

  test('the scroll takes over from a click', async ({ page }) => {
    await open(page, '/');
    await scrollToPhoto(page, 0);
    await name(page, 4).click();
    await page.waitForTimeout(250);
    await page.mouse.wheel(0, -2000);
    await page.waitForTimeout(3500);
    await scrollToPhoto(page, 1);
    await page.waitForTimeout(SETTLED);
    expect(await shown(page)).toEqual(only(1));
  });

  test('the keyboard opens a service', async ({ page }) => {
    await open(page, '/');
    await scrollToPhoto(page, 0);
    await name(page, 0).focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect.poll(() => shown(page), { timeout: 6000 }).toEqual(only(2));
  });

  // The owner, 2026-12-31, about quick hovers: "the text cannot keep up".
  test('the text keeps up with a quick scroll', async ({ page }) => {
    await open(page, '/');
    await scrollToPhoto(page, 0);
    await page.waitForTimeout(SETTLED);
    for (const [index, ms] of [
      [4, 500],
      [0, 500],
      [3, 250],
    ]) {
      await scrollToPhoto(page, index, ms);
      await page.waitForTimeout(600);
      expect((await shown(page)).text).toEqual([index]);
    }
  });

  test('the large paragraph and the portrait line up with the services', async ({ page }) => {
    await open(page, '/');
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
    const photo = (await page.locator('#process ol > li').first().boundingBox())!;
    expect(Math.abs(photo.x + photo.width - text.right)).toBeLessThan(1);
    expect(Math.abs(photo.height - portrait.height)).toBeLessThan(3);
  });
});

for (const [width, height] of [
  [1024, 760],
  [1366, 760],
])
  test(`the texts keep their lines as they come to rest at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, '/');
    await scrollToPhoto(page, 0);
    await page.waitForTimeout(SETTLED);
    /** Which line each word of a text is on. */
    const lines = (index: number) =>
      page.evaluate((at) => {
        const range = document.createRange();
        const walker = document.createTreeWalker(
          document.getElementById(`service-${at + 1}`)!,
          NodeFilter.SHOW_TEXT
        );
        const found: string[] = [];
        for (let node = walker.nextNode(); node; node = walker.nextNode())
          for (const { 0: word, index: from } of (node.nodeValue ?? '').matchAll(/\S+/g)) {
            range.setStart(node, from);
            range.setEnd(node, from + word.length);
            found.push(`${word} ${Math.round(range.getBoundingClientRect().left / 4)}`);
          }
        return found.join();
      }, index);
    for (const index of [1, 2, 3, 4, 0]) {
      await scrollToPhoto(page, index, 200);
      const moving = await lines(index);
      await page.waitForTimeout(SETTLED);
      expect(await lines(index)).toBe(moving);
    }
  });

/** Each service by itself: where its name, photo and text are. */
const services = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('#process ol > li')].map((service) =>
      ['h3', 'img', 'p'].map((part) => {
        const { left, right, top, bottom } = service.querySelector(part)!.getBoundingClientRect();
        return { left, right, top, bottom };
      })
    )
  );

// The owner, 2027-01-01, about a phone: name, photo, text.
for (const [width, height] of [
  [412, 735],
  [360, 640],
  [320, 568],
])
  test(`name, photo and text read downwards on a ${width}px phone`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, '/');
    await expect(name(page, 0)).toBeHidden();
    const all = await services(page);
    expect(all).toHaveLength(COUNT);
    all.forEach(([title, photo, text], index) => {
      expect(photo.top).toBeGreaterThan(title.bottom - 8);
      expect(text.top).toBeGreaterThan(photo.bottom);
      expect(title.right).toBeLessThanOrEqual(width - 16);
      // More space before the next service than inside this one.
      const next = all[index + 1];
      if (next) expect(next[0].top - text.bottom).toBeGreaterThan((text.top - photo.bottom) * 1.5);
    });
  });

for (const [width, height] of [
  [600, 960],
  [820, 1106],
  [776, 280],
])
  test(`name and text are beside the photo at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, '/');
    for (const [title, photo, text] of await services(page)) {
      expect(title.left).toBeGreaterThan(photo.right);
      expect(title.top).toBeGreaterThan(photo.top - 12);
      expect(text.top).toBeGreaterThan(title.bottom - 8);
      expect(text.bottom).toBeLessThan(photo.bottom + 12);
    }
  });

test.describe('projects on a phone', () => {
  test.use({ viewport: { width: 390, height: 695 }, hasTouch: true, isMobile: true });

  for (const width of [320, 360, 430])
    test.describe(`the large paragraph on a ${width}px phone`, () => {
      test.use({ viewport: { width, height: 780 } });

      test('is as big as the names of the services, and stays on the screen', async ({ page }) => {
        await open(page, '/');
        const { paragraph, name, over } = await page.evaluate(() => {
          const size = (el: Element) => getComputedStyle(el).fontSize;
          const p = [...document.querySelectorAll('main p')].find((el) =>
            /I help brands/.test(el.textContent!)
          )!;
          return {
            paragraph: size(p),
            name: size(document.querySelector('#process h3')!),
            over: p.scrollWidth - p.clientWidth,
          };
        });
        expect(paragraph).toBe(name);
        expect(over).toBeLessThanOrEqual(0);
      });
    });

  test('a card has one button, and the live site is in the case study', async ({ page }) => {
    await open(page, '/');
    const card = page.locator('#work li').filter({ hasText: 'Project One' }).first();
    await expect(card.getByRole('link', { name: /Live site/ })).toHaveCount(0);
    await card.getByRole('link', { name: 'Case study: Project One' }).tap();
    await expect(page).toHaveURL(/project-one$/);
    await expect(page.getByRole('link', { name: /Live site/ })).toBeVisible();
  });
});
