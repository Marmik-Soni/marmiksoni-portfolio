import type { Page } from '@playwright/test';

export interface TextReport {
  /** Blocks of text the page lays out at this width. */
  blocks: number;
  /** Blocks that never showed. */
  hidden: string[];
  /** One line per block that moved after it appeared. Empty is what we want. */
  moved: string[];
  /** Milliseconds since any text last appeared, moved or faded. */
  quiet: number;
}

declare global {
  interface Window {
    textReport: () => TextReport;
  }
}

/**
 * Runs in the page, before the page's own scripts. Once per frame it notes where every word
 * of the page's text is laid out, and compares that with where the word was in the first
 * frame its block was shown.
 *
 * Positions are measured with any animation's own motion taken out (the transforms on the
 * text and what is around it), so a drift is not a move. What is left is layout: a line that
 * breaks elsewhere, a font that arrives late, a block above that changes height.
 *
 * It knows nothing of how a reveal is made (GSAP, CSS, or none at all), on purpose: a page
 * that reveals its text in a better way must pass without a change here.
 */
function watch() {
  // Not the contact form's own notes: they are not revealed, so they show before the fonts
  // are in and shift by 2 or 3px when they come (as the navbar's words do).
  const TEXT = 'main :is(h1, h2, h3, h4, p, dt, dd):not(form *), footer h2, [data-reveal]';

  /** Pixels. Less than this is rounding. */
  const TOLERANCE = 1;

  interface Word {
    text: string;
    left: number;
    right: number;
    top: number;
    bottom: number;
  }
  interface Seen {
    first: Word[];
    /** Where it is drawn, motion included, to tell when it has come to rest. */
    drawn: string;
    moved?: string;
  }
  const seen = new Map<Element, Seen>();
  let lastChange = 0;

  /** The text of a service that is not chosen: hidden until it is its turn (services.spec.ts). */
  const isWaiting = (block: Element) =>
    !!block.id &&
    !!document.querySelector(`[aria-current="false"][aria-describedby="${block.id}"]`);

  /** Text laid out at this width (some blocks are `display: none`), and not only for screen readers. */
  const textBlocks = () =>
    [...document.querySelectorAll(TEXT)].filter(
      (block) =>
        block.checkVisibility() &&
        !block.closest('.sr-only') &&
        !isWaiting(block) &&
        (block.textContent ?? '').trim()
    );

  const nameOf = (block: Element) => `"${(block.textContent ?? '').trim().slice(0, 40)}"`;

  /** How far transforms have moved an element from its place in the layout. */
  const shiftOf = (element: Element | null) => {
    let x = 0;
    let y = 0;
    for (let el = element; el; el = el.parentElement) {
      const { transform } = getComputedStyle(el);
      if (transform === 'none') continue;
      const matrix = new DOMMatrix(transform);
      x += matrix.m41;
      y += matrix.m42;
    }
    return { x, y };
  };

  const wordsOf = (block: Element) => {
    // The footer is pinned under the page, and the services' words stay while the photos pass, so
    // their text is measured from their own corner. Everything else is measured from the top of the
    // document.
    const held = block.closest<HTMLElement>('footer, [data-services-side]');
    const corner = held?.getBoundingClientRect();
    const away = shiftOf(held);
    const origin = corner
      ? { x: corner.left - away.x, y: corner.top - away.y }
      : { x: -window.scrollX, y: -window.scrollY };

    const words: Word[] = [];
    const drawn: string[] = [];
    let shown = false;
    const range = document.createRange();
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const found = [...(node.nodeValue ?? '').matchAll(/\S+/g)];
      if (found.length === 0) continue;
      const shift = shiftOf(node.parentElement);
      let opacity = 1;
      for (let el = node.parentElement; el; el = el.parentElement) {
        opacity *= Number(getComputedStyle(el).opacity);
      }
      shown ||= opacity > 0;
      for (const { 0: text, index } of found) {
        range.setStart(node, index);
        range.setEnd(node, index + text.length);
        const box = range.getBoundingClientRect();
        const place = [box.left - origin.x, box.top - origin.y, opacity];
        drawn.push(place.map((value) => value.toFixed(1)).join());
        words.push({
          text,
          left: box.left - shift.x - origin.x,
          right: box.right - shift.x - origin.x,
          top: box.top - shift.y - origin.y,
          bottom: box.bottom - shift.y - origin.y,
        });
      }
    }
    return { words, shown, drawn: drawn.join(' ') };
  };

  const compare = (first: Word[], now: Word[]): string | undefined => {
    const text = (words: Word[]) => words.map((word) => word.text).join(' ');
    if (text(first) !== text(now)) return `its words changed to "${text(now)}"`;
    for (const [index, before] of first.entries()) {
      const after = now[index];
      for (const side of ['left', 'right', 'top', 'bottom'] as const) {
        if (Math.abs(after[side] - before[side]) > TOLERANCE) {
          return `the ${side} of "${before.text}" went from ${before[side].toFixed(1)} to ${after[side].toFixed(1)}`;
        }
      }
    }
  };

  const look = () => {
    for (const block of textBlocks()) {
      if (!block.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
      const { words, shown, drawn } = wordsOf(block);
      // Its lines may be see-through while the block itself is not: it is about to appear.
      if (!shown) {
        lastChange = performance.now();
        continue;
      }
      const record = seen.get(block) ?? { first: words, drawn: '' };
      seen.set(block, record);

      if (record.drawn !== drawn) lastChange = performance.now();
      record.drawn = drawn;

      const change = record.moved ? undefined : compare(record.first, words);
      if (change) record.moved = `${Math.round(performance.now())}ms: ${nameOf(block)}: ${change}`;
    }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);

  window.textReport = () => {
    const blocks = textBlocks();
    return {
      blocks: blocks.length,
      hidden: blocks.filter((block) => !seen.has(block)).map(nameOf),
      moved: [...seen.values()].flatMap((record) => record.moved ?? []),
      quiet: performance.now() - lastChange,
    };
  };
}

/** Call before `page.goto`. Read the result with `page.evaluate(() => window.textReport())`. */
export async function watchText(page: Page) {
  await page.addInitScript(watch);
}
