import type { Page } from '@playwright/test';

export interface TextReport {
  /** Blocks of revealed text the page lays out at this width. */
  blocks: number;
  /** Blocks that were seen both while split into lines and as plain text again. */
  watched: number;
  /** Blocks still hidden or still moving. */
  unfinished: string[];
  /** One line per block that moved after it appeared. Empty is what we want. */
  moved: string[];
}

declare global {
  interface Window {
    textReport: () => TextReport;
  }
}

/**
 * Runs in the page, before the page's own scripts. Once per frame it notes where every word
 * of every revealed block (`data-reveal`) is laid out, and compares that with where the word
 * was in the first frame the block was shown.
 *
 * Positions are measured with the reveal's own motion taken out (the transforms on the lines
 * and what is around them), so the drift is not a move. What is left is layout: a line that
 * breaks elsewhere, a font that arrives late, a block above that changes height.
 */
function watch() {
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
    split: boolean;
    plain: boolean;
    moved?: string;
  }
  const seen = new Map<Element, Seen>();

  /** Laid out at all: some blocks are `display: none` at some widths. */
  const inLayout = (block: Element) => block.checkVisibility();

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

  const wordsOf = (block: Element): Word[] => {
    // The footer is pinned under the page, so its text is measured from the footer's own
    // corner. Everything else is measured from the top of the document.
    const footer = block.closest('footer');
    const corner = footer?.getBoundingClientRect();
    const away = shiftOf(footer);
    const origin = corner
      ? { x: corner.left - away.x, y: corner.top - away.y }
      : { x: -window.scrollX, y: -window.scrollY };

    const words: Word[] = [];
    const range = document.createRange();
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const found = [...(node.nodeValue ?? '').matchAll(/\S+/g)];
      if (found.length === 0) continue;
      const shift = shiftOf(node.parentElement);
      for (const { 0: text, index } of found) {
        range.setStart(node, index);
        range.setEnd(node, index + text.length);
        const box = range.getBoundingClientRect();
        words.push({
          text,
          left: box.left - shift.x - origin.x,
          right: box.right - shift.x - origin.x,
          top: box.top - shift.y - origin.y,
          bottom: box.bottom - shift.y - origin.y,
        });
      }
    }
    return words;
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
    for (const block of document.querySelectorAll('[data-reveal]')) {
      if (!inLayout(block) || getComputedStyle(block).visibility === 'hidden') continue;
      const words = wordsOf(block);
      const record = seen.get(block) ?? { first: words, split: false, plain: false };
      seen.set(block, record);

      if (block.querySelector('.reveal-line')) record.split = true;
      else record.plain = true;

      const change = record.moved ? undefined : compare(record.first, words);
      if (change) record.moved = `${Math.round(performance.now())}ms: ${nameOf(block)}: ${change}`;
    }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);

  window.textReport = () => {
    const blocks = [...document.querySelectorAll('[data-reveal]')].filter(inLayout);
    const records = [...seen.values()];
    return {
      blocks: blocks.length,
      watched: records.filter((record) => record.split && record.plain).length,
      unfinished: blocks
        .filter((block) => !seen.has(block) || block.querySelector('.reveal-line'))
        .map(nameOf),
      moved: records.flatMap((record) => record.moved ?? []),
    };
  };
}

/** Call before `page.goto`. Read the result with `page.evaluate(() => window.textReport())`. */
export async function watchText(page: Page) {
  await page.addInitScript(watch);
}
