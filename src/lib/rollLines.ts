import type { gsap } from '@/lib/gsap';
import { REVEAL } from '@/lib/motion';

/** How lines are split for a roll: each behind a mask of its own. */
export const ROLL_LINES = {
  type: 'lines',
  mask: 'lines',
  linesClass: 'reveal-line',
  aria: 'none',
  // Keep the text's own line breaks and spaces: the lines must break where they did.
  reduceWhiteSpace: false,
} as const;

export interface RollMotion {
  /** How far a line rolls in its mask, % of its height. */
  from: number;
  out: number;
  outFade: number;
  in: number;
  overlap: number;
  /** Between lines. Left out: the reveal's own. */
  stagger?: number;
}

/**
 * One piece of text rolling into another, the way the site reveals text: the old lines drift
 * up out of their mask while they fade, from wherever they are, and the new ones rise into the
 * same place from below, a little after, with a long soft landing (same hand as `REVEAL`).
 * The contact form (`SEND.roll`) and the services (`SERVICES.text`) share it.
 */
export function rollLines(
  timeline: gsap.core.Timeline,
  leaving: Element[],
  arriving: Element[],
  motion: RollMotion,
  at = 0
) {
  const stagger = motion.stagger ?? REVEAL.stagger;
  timeline
    .to(
      leaving,
      { yPercent: -motion.from, duration: motion.out, ease: 'power2.inOut', stagger },
      at
    )
    .to(leaving, { opacity: 0, duration: motion.outFade, ease: 'power1.in', stagger }, at)
    .fromTo(
      arriving,
      { yPercent: motion.from },
      { yPercent: 0, duration: motion.in, ease: REVEAL.ease, stagger },
      at + motion.overlap
    )
    .fromTo(arriving, { opacity: 0 }, { opacity: 1, ...REVEAL.fade, stagger }, at + motion.overlap);
}
