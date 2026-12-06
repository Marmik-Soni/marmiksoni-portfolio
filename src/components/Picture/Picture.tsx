'use client';

import { useRef, type ComponentPropsWithoutRef } from 'react';
import { afterFonts } from '@/lib/fonts';
import { gsap, useGSAP } from '@/lib/gsap';
import {
  LOAD_DELAY,
  prefersReducedMotion,
  REVEAL,
  REVEAL_PICTURE,
  TRANSITION_CLASS,
  TRANSITION_REVEAL_DELAY,
} from '@/lib/motion';
import styles from './Picture.module.css';

type PictureProps = ComponentPropsWithoutRef<'div'> & {
  /** "load" for pictures visible as the page opens; "scroll" for the rest. */
  when?: 'load' | 'scroll';
};

/**
 * A picture frame that drifts up a short way while it fades in, on the same
 * clock as the text reveal (same ease and duration, see docs/TEXT_REVEAL.md).
 * Put the image inside it and size it with a className: the frame gives it a
 * rounded, clipped box.
 *
 * Only the frame moves. The image inside is left alone so a hover effect on it
 * (the Work photos push in) never fights the reveal.
 */
export function Picture({ when = 'scroll', className, children, ...props }: PictureProps) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP((_, contextSafe) => {
    const el = ref.current;
    // Reduced motion: the CSS never hides the frame.
    if (!el || prefersReducedMotion()) return;

    // Read now: the page transition's class is only on <html> while it runs.
    const delay =
      when === 'load'
        ? document.documentElement.classList.contains(TRANSITION_CLASS)
          ? TRANSITION_REVEAL_DELAY
          : LOAD_DELAY
        : 0;

    // After the fonts, like the text it sits with (Reveal): otherwise, on a slow first
    // load, the picture would arrive before its title. Measured then too, because the
    // text around it may change height when the fonts come in.
    return afterFonts(contextSafe, () => {
      // A share of the frame's height, within limits, so a small picture and a
      // large one both feel like the same gentle lift.
      const { share, min, max } = REVEAL_PICTURE.drift;
      const drift = gsap.utils.clamp(min, max, el.offsetHeight * share);

      const tl = gsap.timeline({
        delay,
        scrollTrigger:
          when === 'scroll' ? { trigger: el, start: REVEAL.start, once: true } : undefined,
        // AGENTS.md §2: nothing left on the element at rest.
        onComplete: () => {
          el.style.transform = 'none';
          el.style.opacity = '';
        },
      });

      tl.from(el, { y: drift, duration: REVEAL.duration, ease: REVEAL.ease }).from(
        el,
        { opacity: 0, duration: REVEAL_PICTURE.fade.duration, ease: REVEAL_PICTURE.fade.ease },
        0
      );

      // The timeline now holds the starting state itself, so the CSS pre-state
      // (and its 4s safety net) can step aside.
      el.setAttribute('data-open', '');
    });
  });

  return (
    <div ref={ref} className={`${styles.picture} ${className ?? ''}`} {...props}>
      {children}
    </div>
  );
}
