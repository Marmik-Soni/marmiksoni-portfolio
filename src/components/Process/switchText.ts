import { gsap, SplitText } from '@/lib/gsap';
import { prefersReducedMotion, SERVICES } from '@/lib/motion';

/**
 * One text changes into another line by line (the owner's recording, 2026-12-30): each line in
 * a mask of its own, the old ones leave through the top one after another, then the new ones
 * rise from below. `takeTurns` lets one change be read before the next.
 */
export function switchText(texts: HTMLElement[]) {
  let shown = 0;
  let split: SplitText | null = null;
  let playing: gsap.core.Tween | null = null;

  const show = (index: number) =>
    texts.forEach((el, i) => {
      el.style.visibility = i === index ? 'visible' : 'hidden';
    });

  /** Whole again: plain text, which wraps by itself when the window changes. */
  const clear = () => {
    playing?.kill();
    playing = null;
    split?.revert();
    split = null;
  };

  const lines = () => {
    split ??= SplitText.create(texts[shown], { type: 'lines', mask: 'lines', aria: 'none' });
    return split.lines;
  };

  /** All its lines together take the same time, however many there are. */
  const timing = ({ duration, ease, stagger }: (typeof SERVICES)['leave' | 'arrive']) => ({
    duration,
    ease,
    stagger: { amount: stagger },
  });

  return {
    show(index: number) {
      const arrive = () => {
        clear();
        shown = index;
        show(index);
        if (prefersReducedMotion()) return;
        playing = gsap.fromTo(
          lines(),
          { yPercent: 100 },
          { yPercent: 0, ...timing(SERVICES.arrive), onComplete: clear }
        );
      };
      if (prefersReducedMotion()) return arrive();
      playing?.kill();
      playing = gsap.to(lines(), {
        yPercent: -100,
        ...timing(SERVICES.leave),
        onComplete: arrive,
      });
    },
    stop: clear,
  };
}
