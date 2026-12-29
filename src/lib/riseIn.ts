import { gsap } from '@/lib/gsap';
import { REVEAL, REVEAL_PICTURE, revealClock } from '@/lib/motion';

interface RiseIn {
  /** How far below its place it starts, in px. */
  drift: number;
  /** Seconds before it starts (see `arrivalDelay`). */
  delay?: number;
  /** Starts when this reaches `REVEAL.start` instead of at once. */
  trigger?: Element;
}

/**
 * The arrival of anything that is not text (a picture frame, the "Live site" button):
 * it drifts up a short way while it fades in, on the text reveal's clock (same ease and
 * duration, see docs/TEXT_REVEAL.md), with a fade a touch longer than the text's.
 *
 * The element's CSS keeps it hidden until it has `data-open`, which this sets once the
 * timeline holds the starting state, so it never flashes in between. Nothing is left on
 * the element at rest (AGENTS.md §2).
 */
export function riseIn(el: HTMLElement, { drift, delay = 0, trigger }: RiseIn) {
  const clock = revealClock();
  const tl = gsap.timeline({
    delay,
    scrollTrigger: trigger ? { trigger, start: clock.start, once: true } : undefined,
    onComplete: () => {
      el.style.transform = 'none';
      el.style.opacity = '';
    },
  });

  tl.from(el, { y: drift, duration: REVEAL.duration, ease: REVEAL.ease }).from(
    el,
    {
      opacity: 0,
      duration: Math.min(clock.fade, REVEAL_PICTURE.fade.duration),
      ease: REVEAL_PICTURE.fade.ease,
    },
    0
  );

  el.setAttribute('data-open', '');
  return tl;
}
