'use client';

import { useRef, type ComponentPropsWithoutRef } from 'react';
import { afterFonts } from '@/lib/fonts';
import { gsap, useGSAP } from '@/lib/gsap';
import { arrivalDelay, prefersReducedMotion, REVEAL_PICTURE } from '@/lib/motion';
import { wasRestored } from '@/lib/restored';
import { riseIn } from '@/lib/riseIn';
import styles from './Picture.module.css';

type PictureProps = ComponentPropsWithoutRef<'div'> & {
  /** "load" for pictures visible as the page opens; "scroll" for the rest. */
  when?: 'load' | 'scroll';
};

/**
 * A picture frame that drifts up a short way while it fades in, on the same
 * clock as the text reveal (`riseIn`, see docs/TEXT_REVEAL.md).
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

    // Back to a page they have seen.
    if (wasRestored()) {
      el.setAttribute('data-open', '');
      return;
    }

    const delay = when === 'load' ? arrivalDelay() : 0;

    // After the fonts, like the text it sits with (Reveal): otherwise, on a slow first
    // load, the picture would arrive before its title. Measured then too, because the
    // text around it may change height when the fonts come in.
    return afterFonts(contextSafe, () => {
      // A share of the frame's height, within limits, so a small picture and a
      // large one both feel like the same gentle lift.
      const { share, min, max } = REVEAL_PICTURE.drift;
      riseIn(el, {
        drift: gsap.utils.clamp(min, max, el.offsetHeight * share),
        delay,
        trigger: when === 'scroll' ? el : undefined,
      });
    });
  });

  return (
    <div ref={ref} className={`${styles.picture} ${className ?? ''}`} {...props}>
      {children}
    </div>
  );
}
