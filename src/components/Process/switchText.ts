import { gsap, SplitText } from '@/lib/gsap';
import { prefersReducedMotion, REVEAL, SERVICES } from '@/lib/motion';

/**
 * One text changes into another: the old one fades out, then the new one arrives with the
 * site's own reveal (`REVEAL`), line by line. Another text wanted meanwhile takes over: the old
 * one goes out only once, however many names were passed.
 */
export function switchText(texts: HTMLElement[]) {
  let shown = 0;
  let wanted = 0;
  let leaving = false;
  let split: SplitText | null = null;
  let playing: gsap.core.Animation | null = null;

  /** Whole again: plain text, which wraps by itself when the window changes. */
  const clear = () => {
    playing?.kill();
    playing = null;
    split?.revert();
    split = null;
  };

  const arrive = () => {
    clear();
    leaving = false;
    shown = wanted;
    texts.forEach((el, i) => {
      el.style.visibility = i === shown ? 'visible' : 'hidden';
      el.style.opacity = '';
    });
    if (prefersReducedMotion()) return;
    split = SplitText.create(texts[shown], { type: 'lines', aria: 'none' });
    const { from, duration, ease, fade, stagger } = REVEAL;
    playing = gsap
      .timeline({ onComplete: clear })
      .from(split.lines, { yPercent: from, duration, ease, stagger }, 0)
      .from(split.lines, { opacity: 0, ...fade, stagger }, 0);
  };

  return {
    show(index: number) {
      wanted = index;
      if (prefersReducedMotion()) return arrive();
      if (leaving) return;
      if (index === shown) return;
      leaving = true;
      // Whatever has arrived of it so far goes, from where it is.
      playing?.pause();
      const old = texts[shown];
      playing = gsap.to(old, { opacity: 0, ...SERVICES.leave, onComplete: arrive });
    },
    stop: clear,
  };
}
