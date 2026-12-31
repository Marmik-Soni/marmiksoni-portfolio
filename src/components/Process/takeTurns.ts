import { prefersReducedMotion, SERVICES } from '@/lib/motion';

/**
 * Decides when the photo and the text change, so that they never race (the owner, 2026-12-31:
 * "it should simply skip the rest and switch directly to the one that is being hovered").
 *
 * - A name the mouse only passes over is skipped: it has to stay (`wait`) before it counts.
 * - A change that has started is finished. Whatever was wanted meanwhile comes after it, and only
 *   the last of it.
 */
export function takeTurns(change: (index: number) => void) {
  let shown = 0;
  let wanted = 0;
  let waiting = 0;
  let busy = 0;

  const next = () => {
    if (waiting || busy || wanted === shown) return;
    shown = wanted;
    change(shown);
    if (prefersReducedMotion()) return;
    busy = window.setTimeout(() => {
      busy = 0;
      next();
    }, SERVICES.turn);
  };

  return {
    choose(index: number, wait = 0) {
      wanted = index;
      window.clearTimeout(waiting);
      waiting = window.setTimeout(() => {
        waiting = 0;
        next();
      }, wait);
    },
    stop() {
      window.clearTimeout(waiting);
      window.clearTimeout(busy);
    },
  };
}
