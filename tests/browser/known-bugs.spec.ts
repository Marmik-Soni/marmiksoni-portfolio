import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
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

test('1: a lost connection keeps the message and offers another way to send it', async ({
  page,
}) => {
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
});

test('1: a page opened before the site was updated can still send', async ({ page }) => {
  await open(page, '/contact');
  await page.locator('[name=name]').fill('Ada Lovelace');
  await page.locator('[name=email]').fill('ada@example.com');
  await page.locator('[name=message]').fill('A small site for an engine.');

  // What a new build does to an old page: it no longer knows the page's server actions.
  await page.route('**/*', (route) =>
    route.request().headers()['next-action'] ? route.fulfill({ status: 404 }) : route.fallback()
  );
  await page.getByRole('button', { name: contactCopy.send }).click();

  // The server's own answer without an email key, and not "Your message didn't send".
  await expect(page.getByText(contactCopy.notices.unavailable)).toBeVisible();
});

test('1: the form also sends without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/contact');
  await page.locator('[name=name]').fill('Ada Lovelace');
  await page.locator('[name=email]').fill('ada@example.com');
  await page.locator('[name=message]').fill('A small site for an engine.');
  await page.locator('button[type=submit]').click();

  // The tests have no email key, so the server's answer is the email link.
  await expect(page.locator('a[href^="mailto:"][href*="engine"]')).toBeVisible();
  await expect(page.locator('[name=message]')).toHaveValue('A small site for an engine.');
  await context.close();
});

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

test('9: “See more” follows the mouse over the whole project and goes when it leaves', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, '/');
  const labels = page.getByText('See more');
  const label = labels.first();
  const title = page.getByRole('heading', { name: 'Project One' });
  await title.scrollIntoViewIfNeeded();
  const photo = page.locator('[data-photo]').first();
  await page.evaluate(() => {
    const top = document.querySelector('[data-photo]')!.getBoundingClientRect().top;
    window.scrollTo(0, window.scrollY + top - 100);
  });
  await after(2000); // the project has arrived

  const box = await photo.boundingBox();
  const text = await title.boundingBox();
  if (!box || !text) throw new Error('The project is not on screen.');
  const distance = async (x: number) => {
    const at = await label.boundingBox();
    if (!at) throw new Error('The label is not on screen.');
    return Math.abs(at.x + at.width / 2 - x);
  };
  const showing = () =>
    labels.evaluateAll((all) => all.filter((el) => getComputedStyle(el).opacity !== '0').length);

  const onPhoto = { x: box.x + 200, y: box.y + 200 };
  const onText = { x: text.x + 120, y: box.y + box.height / 2 };

  await page.mouse.move(onPhoto.x, onPhoto.y);
  await after(50);
  expect(await distance(onPhoto.x), 'distance from the mouse (px)').toBeLessThan(80);

  // Over the text too, whole.
  await page.mouse.move(onText.x, onText.y);
  await page.mouse.move(onText.x - 2, onText.y);
  await after(1000);
  await expect(label).toHaveCSS('opacity', '1');
  expect(await distance(onText.x), 'distance from the mouse (px)').toBeLessThan(80);

  // Never in the way of a button.
  const button = await page.getByRole('link', { name: 'Case study: Project One' }).boundingBox();
  if (!button) throw new Error('The button is not on screen.');
  await page.mouse.move(button.x + button.width / 2, button.y + button.height / 2);
  await expect.poll(showing).toBe(0);

  // Gone once the mouse is out, or the project has scrolled away from under it.
  await page.mouse.move(onPhoto.x, onPhoto.y);
  await expect.poll(showing).toBe(1);
  await page.mouse.move(onPhoto.x, box.y - 40);
  await expect.poll(showing).toBe(0);

  await page.mouse.move(onPhoto.x, onPhoto.y);
  await expect.poll(showing).toBe(1);
  await page.evaluate(() => window.scrollBy(0, -700));
  await expect.poll(showing).toBe(0);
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

  test('follows a system set to dark', async ({ page }) => {
    await open(page, '/');
    expect(await lightness(page)).toBeLessThan(80);
  });

  test('changes with the system while the page is open', async ({ page }) => {
    await open(page, '/');
    await page.emulateMedia({ colorScheme: 'light' });
    await expect.poll(() => lightness(page)).toBeGreaterThan(200);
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

test('Back and Forward change page like a link does, to where the visitor was', async ({
  page,
}) => {
  await open(page, '/');
  await scrollThrough(page);
  await after(2000); // the scroll has come to rest
  await page.evaluate(() => window.scrollTo(0, 1500));
  await after(300);
  expect(await page.evaluate(() => window.scrollY)).toBe(1500);
  await page.getByRole('link', { name: 'Case study: Project One' }).evaluate((el) => {
    (el as HTMLElement).click();
  });
  await expect(page).toHaveURL(/project-one$/);
  await after(1500);

  // Every frame: how far down the page is, whose it is, and if two pages are on screen.
  await page.evaluate(() => {
    const seen: { y: number; home: boolean; moving: boolean }[] = [];
    Object.assign(window, { seen });
    const look = () => {
      seen.push({
        y: Math.round(window.scrollY),
        home: Boolean(document.getElementById('work')),
        moving: document
          .getAnimations()
          .some((a) =>
            (a.effect as KeyframeEffect | null)?.pseudoElement?.startsWith('::view-transition')
          ),
      });
      requestAnimationFrame(look);
    };
    look();
  });
  const seen = () =>
    page.evaluate(() =>
      (window as unknown as { seen: { y: number; home: boolean; moving: boolean }[] }).seen.splice(
        0
      )
    );

  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await after(1500);
  const back = await seen();
  expect(back.some((frame) => frame.moving)).toBe(true);
  // The page being left does not jump, and the one that opens is there from its first frame.
  expect(new Set(back.filter((f) => !f.home).map((f) => f.y))).toEqual(new Set([0]));
  expect(new Set(back.filter((f) => f.home).map((f) => f.y))).toEqual(new Set([1500]));

  await page.goForward();
  await expect(page).toHaveURL(/project-one$/);
  await after(1500);
  const forward = await seen();
  expect(forward.some((frame) => frame.moving)).toBe(true);
  expect(new Set(forward.filter((f) => f.home).map((f) => f.y))).toEqual(new Set([1500]));
  expect(new Set(forward.filter((f) => !f.home).map((f) => f.y))).toEqual(new Set([0]));
});

for (const { name, width } of [
  { name: 'the bar', width: 1440 },
  { name: 'the phone menu', width: 390 },
]) {
  test(`the focus ring is whole on every link and button in ${name}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height: 800 });
    await open(page, '/work');
    if (width === 390) {
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
      await expect(page.getByRole('dialog')).toBeVisible();
    }

    const seen = new Set<string>();
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Tab');
      await after(400);
      const ring = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        const { outlineWidth, outlineOffset, outlineColor } = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        return {
          name: el.textContent || el.getAttribute('aria-label') || '',
          color: outlineColor,
          left: box.left,
          right: box.right,
          top: box.top,
          bottom: box.bottom,
          out: parseFloat(outlineOffset) + parseFloat(outlineWidth) / 2,
        };
      });
      seen.add(ring.name);

      // The ring's colour is there in the middle of each of its sides.
      const middle = { x: (ring.left + ring.right) / 2, y: (ring.top + ring.bottom) / 2 };
      const shot = (await page.screenshot()).toString('base64');
      const drawn = await page.evaluate(
        async ({ shot, points, color }) => {
          const image = new Image();
          image.src = `data:image/png;base64,${shot}`;
          await image.decode();
          const canvas = document.createElement('canvas');
          canvas.width = image.width;
          canvas.height = image.height;
          const context = canvas.getContext('2d')!;
          context.drawImage(image, 0, 0);
          const wanted = color.match(/\d+/g)!.map(Number);
          return points.map(({ x, y }) => {
            const { data } = context.getImageData(Math.round(x) - 2, Math.round(y) - 2, 5, 5);
            for (let at = 0; at < data.length; at += 4) {
              if ([0, 1, 2].every((c) => Math.abs(data[at + c] - wanted[c]) < 40)) return true;
            }
            return false;
          });
        },
        {
          shot,
          color: ring.color,
          points: [
            { x: middle.x, y: ring.top - ring.out },
            { x: ring.right + ring.out, y: middle.y },
            { x: middle.x, y: ring.bottom + ring.out },
            { x: ring.left - ring.out, y: middle.y },
          ],
        }
      );
      expect(drawn, `${ring.name}: top, right, bottom, left`).toEqual([true, true, true, true]);
    }
    expect(seen.size).toBe(5);
  });
}

test.describe('scrolling back up from the end of the page', () => {
  test.use({ viewport: { width: 1600, height: 900 } });

  /** Scrolls down to the end and returns while the page is still settling there. */
  async function rollToTheEnd(page: Page) {
    await page.mouse.move(100, 450);
    await scrollThrough(page);
  }

  const place = (page: Page) => page.evaluate(() => window.scrollY);

  test('the page follows the wheel with the pointer over the empty message box', async ({
    page,
  }) => {
    await open(page, '/contact');
    await rollToTheEnd(page);
    const box = (await page.locator('textarea').boundingBox())!;
    await page.mouse.move(box.x + 100, box.y + box.height / 2);
    const start = await place(page);
    for (let i = 0; i < 4; i++) {
      await page.mouse.wheel(0, -120);
      await after(60);
    }
    await after(1500);
    // At least what the wheel asked for, less a little for where the pointer ends up.
    expect(start - (await place(page))).toBeGreaterThan(400);
  });

  test('a key pressed while the page still glides is not lost', async ({ page }) => {
    await open(page, '/work');
    await rollToTheEnd(page);
    const start = await place(page);
    await page.mouse.wheel(0, -60);
    await after(100);
    await page.keyboard.press('PageUp');
    await after(1500);
    expect(start - (await place(page))).toBeGreaterThan(400);
  });

  test('a long message still scrolls inside its box', async ({ page }) => {
    await open(page, '/contact');
    const message = page.locator('textarea');
    await message.fill('A line of the message.\n'.repeat(40));
    await message.evaluate((box) => {
      box.scrollIntoView({ block: 'center' });
      box.scrollTop = 0;
    });
    await after(1500);
    const start = await place(page);
    const box = (await message.boundingBox())!;
    await page.mouse.move(box.x + 100, box.y + box.height / 2);
    await page.mouse.wheel(0, 200);
    await after(800);
    expect(await message.evaluate((el) => el.scrollTop)).toBeGreaterThan(100);
    expect(Math.abs((await place(page)) - start)).toBeLessThan(3);
  });
});

for (const path of ['/', '/work/project-one']) {
  test(`the page covers the footer from its first moment on a slow connection: ${path}`, async ({
    page,
    baseURL,
  }) => {
    // The page's HTML arrives in two parts, cut just before the footer. Everything else is
    // passed on, from the same address, so the page's scripts run as they do on the site.
    const html = await (await fetch(baseURL + path)).text();
    const cut = html.indexOf('<footer');
    expect(cut).toBeGreaterThan(0);
    const server = createServer(async (request, response) => {
      if (request.url !== path) {
        const file = await fetch(baseURL + request.url!, {
          headers: request.headers.rsc ? { rsc: '1' } : {},
        });
        response.writeHead(file.status, {
          'content-type': file.headers.get('content-type') ?? 'text/plain',
        });
        response.end(Buffer.from(await file.arrayBuffer()));
        return;
      }
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      response.write(html.slice(0, cut));
      setTimeout(() => response.end(html.slice(cut)), 700);
    });
    await new Promise<void>((resolve) => server.listen(0, () => resolve()));
    try {
      await page.addInitScript(() => {
        const seen: number[] = [];
        Object.assign(window, { seen });
        const look = () => {
          const main = document.querySelector('main');
          if (main && document.querySelector('footer')) {
            const parts = getComputedStyle(main).backgroundColor.match(/[\d.]+/g)!;
            seen.push(parts.length > 3 ? Number(parts[3]) : 1);
          }
          requestAnimationFrame(look);
        };
        look();
      });
      await page.goto(`http://localhost:${(server.address() as AddressInfo).port}${path}`);
      await after(1200);
      const seen = await page.evaluate(() => (window as unknown as { seen: number[] }).seen);
      expect(seen.length).toBeGreaterThan(20);
      expect(Math.min(...seen)).toBeGreaterThan(0.98);
    } finally {
      server.close();
    }
  });
}

/** The page's scripts are held back, as on a slow phone. */
async function holdScripts(page: Page) {
  await page.route('**/_next/static/**/*.js', async (route) => {
    await after(10_000); // longer than the test looks
    await route.continue().catch(() => {});
  });
}

test('the first screen of a phone arrives as one, without waiting for the scripts', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 760 });
  await holdScripts(page);
  await page.goto('/', { waitUntil: 'commit' });
  const shown = (selector: string) =>
    page.evaluate((selector) => {
      const all = [...document.querySelectorAll(selector)].filter((el) => el.clientWidth);
      let opacity = all.length ? 1 : 0;
      for (let el: Element | null = all[0] ?? null; el; el = el.parentElement)
        opacity *= Number(getComputedStyle(el).opacity);
      return opacity;
    }, selector);
  // Under the 4s after which hidden things are shown anyway.
  for (const part of ['h1', 'header', 'main img'])
    await expect
      .poll(() => shown(part), { message: part, timeout: 2500, intervals: [100] })
      .toBe(1);
});

test.describe('on a screen with a fractional pixel ratio', () => {
  test.use({ viewport: { width: 384, height: 687 }, deviceScaleFactor: 1.34, isMobile: true });

  test('no line shows under the header while the page loads', async ({ page }) => {
    // Not the first page of the visit: the opening would cover the header (lib/opening.ts).
    await page.addInitScript(() => sessionStorage.setItem('opening-seen', '1'));
    await holdScripts(page);
    await page.goto('/', { waitUntil: 'commit' });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await after(200);
    // The empty strip between the header's words and the headline is all one colour.
    const shot = (await page.screenshot({ animations: 'allow' })).toString('base64');
    const difference = await page.evaluate(async (shot) => {
      const image = new Image();
      image.src = `data:image/png;base64,${shot}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d')!;
      context.drawImage(image, 0, 0);
      const ratio = image.width / window.innerWidth;
      const end = document.querySelector('h1')!.getBoundingClientRect().top * ratio;
      const { data } = context.getImageData(image.width / 2, 0, 1, Math.floor(end));
      const greys = [];
      for (let i = 0; i < data.length; i += 4) greys.push(data[i]);
      return Math.max(...greys) - Math.min(...greys);
    }, shot);
    expect(difference).toBeLessThan(6);
  });
});

test.describe('on a touch screen', () => {
  test.use({ viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true });

  test('a project has no “See more”, and tapping its picture opens it', async ({ page }) => {
    await open(page, '/');
    const photo = page.locator('[data-photo]').first();
    await photo.scrollIntoViewIfNeeded();
    await after(1500); // the project has arrived
    for (const label of await page.getByText('See more').all()) await expect(label).toBeHidden();
    const box = await photo.boundingBox();
    if (!box) throw new Error('The picture is not on screen.');
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page).toHaveURL(/\/work\/project-one$/);
  });
});

for (const theme of ['light', 'dark'] as const) {
  test(`the achievements run right up to the footer, and the two are told apart: ${theme}`, async ({
    page,
  }) => {
    await page.addInitScript((theme) => localStorage.setItem('theme', theme), theme);
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
    await open(page, '/about');
    const seen = await page.evaluate(async () => {
      /** The colour drawn at the left edge of the screen at this height. */
      const colourAt = (y: number) => {
        for (const el of document.elementsFromPoint(2, y)) {
          const colour = getComputedStyle(el).backgroundColor;
          if (!/, 0\)$|transparent/.test(colour)) return colour;
        }
        return '';
      };
      const footer = document.querySelector('footer')!;
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' });
      await new Promise((resolve) => setTimeout(resolve, 600));
      window.scrollBy({ top: -200, behavior: 'instant' });
      await new Promise((resolve) => setTimeout(resolve, 300));
      const end = document.querySelector('main')!.getBoundingClientRect().bottom;
      const heading = [...document.querySelectorAll('h2')].find((el) => el.closest('main'))!;
      let band = '';
      for (let el: Element | null = heading; el && !band; el = el.parentElement) {
        const colour = getComputedStyle(el).backgroundColor;
        if (!/, 0\)$|transparent/.test(colour)) band = colour;
      }
      return { above: colourAt(end - 4), band, footer: getComputedStyle(footer).backgroundColor };
    });
    expect(seen.above).toBe(seen.band);
    expect(seen.band).not.toBe(seen.footer);
  });
}

test('the star stays with its question on a narrow phone', async ({ page }) => {
  for (const width of [320, 342]) {
    await page.setViewportSize({ width, height: 800 });
    await open(page, '/contact');
    const label = page.locator('label[for=name]');
    // From its first moment on screen to its rest.
    for (let look = 0; look < 8; look += 1) {
      await after(250);
      const apart = await label.evaluate((el) => {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        const tops: number[] = [];
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          for (const match of (node.nodeValue ?? '').matchAll(/\S+/g)) {
            const range = document.createRange();
            range.setStart(node, match.index);
            range.setEnd(node, match.index + match[0].length);
            tops.push(range.getBoundingClientRect().top);
          }
        }
        return Math.abs(tops[tops.length - 1] - tops[tops.length - 2]);
      });
      expect(apart, `at ${width}px`).toBeLessThan(5);
    }
  }
});
