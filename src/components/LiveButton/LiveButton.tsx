'use client';

import { useRef } from 'react';
import { useMagnetic } from '@/hooks/useMagnetic';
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
import styles from './LiveButton.module.css';

/** The button arrives a beat after the picture it sits on. */
const AFTER_PICTURE = 0.35;

/**
 * The round "Live site" button that sits on the top edge of a case study's
 * first picture. It opens the project's site in a new tab and leans toward the
 * mouse like the other buttons (useMagnetic).
 *
 * `className` goes on the outer holder: use it to place the button. The holder
 * does the reveal (a short drift and a soft fade, the same clock as Picture)
 * and the link inside does the magnetic movement, so the two never fight over
 * one transform. Not the text Reveal, whose mask would clip the circle.
 */
export function LiveButton({ href, className }: { href: string; className?: string }) {
  const holder = useRef<HTMLDivElement>(null);
  const linkRef = useMagnetic(MAGNET.strong);

  useGSAP(() => {
    const el = holder.current;
    // Reduced motion: the CSS never hides the button.
    if (!el || prefersReducedMotion()) return;

    const delay =
      (document.documentElement.classList.contains(TRANSITION_CLASS)
        ? TRANSITION_REVEAL_DELAY
        : LOAD_DELAY) + AFTER_PICTURE;

    const tl = gsap.timeline({
      delay,
      // AGENTS.md §2: nothing left on the element at rest.
      onComplete: () => {
        el.style.transform = 'none';
        el.style.opacity = '';
      },
    });
    tl.from(el, { y: REVEAL_PICTURE.drift.min, duration: REVEAL.duration, ease: REVEAL.ease }).from(
      el,
      { opacity: 0, duration: REVEAL_PICTURE.fade.duration, ease: REVEAL_PICTURE.fade.ease },
      0
    );
    // The timeline now holds the starting state, so the CSS pre-state steps aside.
    el.setAttribute('data-open', '');
  });

  return (
    <div ref={holder} className={`${styles.holder} ${className ?? ''}`}>
      <a
        ref={linkRef}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.button}
      >
        <span>Live site</span>
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className={styles.arrow}>
          <path
            d="M4 12 12 4M5.5 4H12v6.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </div>
  );
}
