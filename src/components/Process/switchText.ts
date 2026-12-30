import { gsap, SplitText } from '@/lib/gsap';
import { prefersReducedMotion, SERVICES } from '@/lib/motion';

/**
 * One text changes into another line by line (the owner's recording, 2026-12-30): each line in
 * a mask of its own, the old ones leave through the top one after another, then the new ones
 * rise from below.
 *
 * Never more than one text at a time. While the old one leaves, a new choice only changes what
 * comes next; while the new one arrives, it turns round from where it is. So a mouse running
 * over all the names shows the last one's text, and nothing piles up.
 */
export function switchText(texts: HTMLElement[]) {
  let wanted = 0;
  let shown = 0;
  let leaving = false;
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

  const lines = (index: number) => {
    split ??= SplitText.create(texts[index], { type: 'lines', mask: 'lines', aria: 'none' });
    return split.lines;
  };

  /** All its lines together take the same time, however many there are. */
  const spread = (amount: number) => ({ amount });

  const arrive = () => {
    clear();
    leaving = false;
    shown = wanted;
    show(shown);
    const { duration, ease, stagger } = SERVICES.arrive;
    playing = gsap.fromTo(
      lines(shown),
      { yPercent: 100 },
      { yPercent: 0, duration, ease, stagger: spread(stagger), onComplete: clear }
    );
  };

  const leave = () => {
    playing?.kill();
    leaving = true;
    const { duration, ease, stagger } = SERVICES.leave;
    playing = gsap.to(lines(shown), {
      yPercent: -100,
      duration,
      ease,
      stagger: spread(stagger),
      onComplete: arrive,
    });
  };

  return {
    choose(index: number) {
      if (index === wanted) return;
      wanted = index;
      if (prefersReducedMotion()) {
        clear();
        shown = index;
        show(index);
      } else if (!leaving) leave();
    },
    stop: clear,
  };
}
