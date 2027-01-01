import { gsap } from '@/lib/gsap';
import { REVEAL, REVEAL_PICTURE, REVEAL_SCROLL, scrollFade } from '@/lib/motion';
import { revealStart } from '@/lib/revealStart';

interface RiseIn {
  /** How far below its place it starts, in px. */
  drift: number;
  /** Seconds before it starts (see `arrivalDelay`). */
  delay?: number;
  /** Starts when this is properly in view (`REVEAL_SCROLL`) instead of at once. */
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
  const tl = gsap.timeline({
    delay,
    scrollTrigger: trigger
      ? {
          trigger,
          start: () => revealStart([trigger]),
          once: true,
          // It keeps up with the page, like the lines of text.
          onEnter: (self) => {
            fade.duration(scrollFade(self.getVelocity()));
          },
        }
      : undefined,
    onComplete: () => {
      el.style.transform = 'none';
      el.style.opacity = '';
    },
  });

  const fade = gsap.from(el, { opacity: 0, ...REVEAL_PICTURE.fade });
  const duration = trigger ? REVEAL_SCROLL.duration : REVEAL.duration;
  tl.from(el, { y: drift, duration, ease: REVEAL.ease }).add(fade, 0);

  el.setAttribute('data-open', '');
  return tl;
}
