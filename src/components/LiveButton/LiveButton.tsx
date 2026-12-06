'use client';

import { useRef } from 'react';
import { ArrowIcon } from '@/components/Chip/ArrowIcon';
import chip from '@/components/Chip/chip.module.css';
import { useMagnetic } from '@/hooks/useMagnetic';
import { afterFonts } from '@/lib/fonts';
import { gsap, useGSAP } from '@/lib/gsap';
import {
  LOAD_DELAY,
  MAGNET,
  prefersReducedMotion,
  REVEAL,
  REVEAL_PICTURE,
  TRANSITION_CLASS,
  TRANSITION_REVEAL_DELAY,
} from '@/lib/motion';
import { tapIn } from '@/lib/tap';
import styles from './LiveButton.module.css';

/** The button arrives after the facts beside it, whose lines rise one by one. */
const AFTER_FACTS = 0.45;

/**
 * The "Live site" button of a case study: the site's small chip (the same as the
 * home page's Work frames), at the end of the Role / Built with / Year row. It
 * opens the project's site in a new tab and leans toward the mouse like the other
 * buttons (useMagnetic).
 *
 * `className` goes on the outer holder: use it to place the button. The holder
 * does the reveal (a short drift and a soft fade, the same clock as Picture)
 * and the link inside does the magnetic movement, so the two never fight over
 * one transform. Not the text Reveal, whose mask would clip the lean.
 */
export function LiveButton({ href, className }: { href: string; className?: string }) {
  const holder = useRef<HTMLDivElement>(null);
  const linkRef = useMagnetic(MAGNET.gentle);

  useGSAP((_, contextSafe) => {
    const el = holder.current;
    // Reduced motion: the CSS never hides the button.
    if (!el || prefersReducedMotion()) return;

    // Read now: the page transition's class is only on <html> while it runs.
    const delay =
      (document.documentElement.classList.contains(TRANSITION_CLASS)
        ? TRANSITION_REVEAL_DELAY
        : LOAD_DELAY) + AFTER_FACTS;

    // On the same clock as the facts, which wait for the fonts (Reveal): started before
    // them, on a slow first load the button would arrive beside an empty row.
    return afterFonts(contextSafe, () => {
      const tl = gsap.timeline({
        delay,
        // AGENTS.md §2: nothing left on the element at rest.
        onComplete: () => {
          el.style.transform = 'none';
          el.style.opacity = '';
        },
      });
      tl.from(el, {
        y: REVEAL_PICTURE.drift.min,
        duration: REVEAL.duration,
        ease: REVEAL.ease,
      }).from(
        el,
        { opacity: 0, duration: REVEAL_PICTURE.fade.duration, ease: REVEAL_PICTURE.fade.ease },
        0
      );
      // The timeline now holds the starting state, so the CSS pre-state steps aside.
      el.setAttribute('data-open', '');
    });
  });

  return (
    <div ref={holder} className={`${styles.holder} ${className ?? ''}`}>
      <a
        ref={linkRef}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={chip.chip}
        onClick={tapIn}
      >
        <span>Live site</span>
        <ArrowIcon />
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </div>
  );
}
