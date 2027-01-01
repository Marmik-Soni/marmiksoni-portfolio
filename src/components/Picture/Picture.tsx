'use client';

import { useLayoutEffect, useRef, type ComponentPropsWithoutRef } from 'react';
import { afterFonts } from '@/lib/fonts';
import { gsap, useGSAP } from '@/lib/gsap';
import { arrivalDelay, prefersReducedMotion, REVEAL_PICTURE, TRANSITION_CLASS } from '@/lib/motion';
import { wasRestored } from '@/lib/restored';
import { riseIn } from '@/lib/riseIn';
import styles from './Picture.module.css';

type PictureProps = ComponentPropsWithoutRef<'div'> & {
  /** "load" for pictures visible as the page opens; "scroll" for the rest. */
  when?: 'load' | 'scroll';
  /** It has text inside, so it waits for the fonts: text must not move once it shows. */
  hasText?: boolean;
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
export function Picture({
  when = 'scroll',
  hasText = false,
  className,
  children,
  ...props
}: PictureProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inCss = when === 'load' && !hasText;

  // A picture on the first screen plays in CSS (Picture.module.css). How it plays is decided
  // once, as the page mounts and before it is drawn, like the headline's.
  useLayoutEffect(() => {
    if (!inCss) return;
    if (wasRestored()) ref.current?.setAttribute('data-still', '');
    else if (document.documentElement.classList.contains(TRANSITION_CLASS))
      ref.current?.setAttribute('data-arriving', '');
  }, [inCss]);

  useGSAP((_, contextSafe) => {
    const el = ref.current;
    // Reduced motion: the CSS never hides the frame.
    if (!el || inCss || prefersReducedMotion()) return;

    // Back to a page they have seen.
    if (wasRestored()) {
      el.setAttribute('data-open', '');
      return;
    }

    // After the fonts, like the text it sits with (Reveal). Measured then too, because the
    // text around it may change height when the fonts come in.
    return afterFonts(contextSafe, () => {
      // A share of the frame's height, within limits, so a small picture and a
      // large one both feel like the same gentle lift.
      const { share, min, max } = REVEAL_PICTURE.drift;
      riseIn(el, {
        drift: gsap.utils.clamp(min, max, el.offsetHeight * share),
        delay: when === 'load' ? arrivalDelay() : 0,
        trigger: when === 'load' ? undefined : el,
      });
    });
  });

  return (
    <div
      ref={ref}
      className={`${styles.picture} ${className ?? ''}`}
      data-load={inCss ? '' : undefined}
      data-reveal-picture={when === 'scroll' ? '' : undefined}
      {...props}
    >
      {children}
    </div>
  );
}
