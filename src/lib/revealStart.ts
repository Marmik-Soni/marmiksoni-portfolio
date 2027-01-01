import { gsap } from '@/lib/gsap';
import { REVEAL_SCROLL } from '@/lib/motion';

/** Everything that arrives with a scroll: text, an unsplit line, a picture frame. */
const PIECES = '[data-reveal], [data-reveal-item], [data-reveal-picture]';

/** Where the highest of these rests on the screen, wherever the reveal holds them meanwhile. */
function topOf(pieces: Iterable<Element>): number {
  let top = Infinity;
  for (const el of pieces) {
    if (!el.getClientRects().length) continue; // not laid out at this width
    top = Math.min(top, el.getBoundingClientRect().top - Number(gsap.getProperty(el, 'y')));
  }
  return top;
}

/**
 * The scroll position at which something starts to arrive: when its first line has climbed to
 * `startAt`. Then all of it comes in, to the last line, scrolled further or not (the owner,
 * 2027-01-01: "if I scroll slow enough the second line won't come up, this breaks the
 * continuity").
 *
 * Inside a `data-reveal-pack` (a project: its picture and its text) the first thing to get there
 * brings the others. What is still under the screen then would play unseen, so it comes in as
 * soon as it is on the screen (`joinAt`).
 *
 * What is on screen before the visitor has scrolled does not wait, and neither does the end of
 * the page, which may never climb that far.
 */
export function revealStart(pieces: Element[]): number {
  const height = window.innerHeight;
  const top = topOf(pieces);
  if (top === Infinity || (window.scrollY < 2 && top < height)) return -1;

  const at = (y: number, share: number) => y + window.scrollY - share * height;
  let start = at(top, REVEAL_SCROLL.startAt);
  const pack = pieces[0]?.closest('[data-reveal-pack]');
  if (pack) {
    const first = at(topOf(pack.querySelectorAll(PIECES)), REVEAL_SCROLL.startAt);
    start = Math.min(start, Math.max(first, at(top, REVEAL_SCROLL.joinAt)));
  }
  const end = document.documentElement.scrollHeight - height;
  return Math.min(start, end - 2);
}

/**
 * The same for the end of a block that may stand far under its beginning (`data-reveal-part`): it
 * starts with the beginning if it is on the screen by then, or nearly, and by itself if not.
 */
export function revealPartStart(pieces: Element[], beginning: Element[]): number {
  const first = revealStart(beginning);
  const near = topOf(pieces) + window.scrollY - first < REVEAL_SCROLL.near * window.innerHeight;
  return near ? first : Math.max(first, revealStart(pieces));
}
