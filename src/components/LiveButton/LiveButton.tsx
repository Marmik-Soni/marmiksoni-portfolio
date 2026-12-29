'use client';

import { useRef } from 'react';
import { LiveSiteLink } from '@/components/Chip/LiveSiteLink';
import { useMagnetic } from '@/hooks/useMagnetic';
import { afterFonts } from '@/lib/fonts';
import { useGSAP } from '@/lib/gsap';
import { arrivalDelay, MAGNET, prefersReducedMotion, REVEAL_PICTURE } from '@/lib/motion';
import { wasRestored } from '@/lib/restored';
import { riseIn } from '@/lib/riseIn';
import styles from './LiveButton.module.css';

/** The button arrives after the facts beside it, whose lines rise one by one. */
const AFTER_FACTS = 0.25;

/**
 * The "Live site" button of a case study: the site's small chip (the same as the
 * home page's Work frames), at the end of the Role / Built with / Year row. It
 * opens the project's site in a new tab and leans toward the mouse like the other
 * buttons (useMagnetic).
 *
 * `className` goes on the outer holder: use it to place the button. The holder
 * does the reveal (`riseIn`, the same clock as Picture) and the link inside does
 * the magnetic movement, so the two never fight over one transform. Not the text
 * Reveal: that would hold the row's last line back for a button.
 */
export function LiveButton({ href, className }: { href: string; className?: string }) {
  const holder = useRef<HTMLDivElement>(null);
  const linkRef = useMagnetic(MAGNET.gentle);

  useGSAP((_, contextSafe) => {
    const el = holder.current;
    // Reduced motion: the CSS never hides the button.
    if (!el || prefersReducedMotion()) return;

    // Back to a page they have seen.
    if (wasRestored()) {
      el.setAttribute('data-open', '');
      return;
    }

    const delay = arrivalDelay() + AFTER_FACTS;

    // On the same clock as the facts, which wait for the fonts (Reveal): started before
    // them, on a slow first load the button would arrive beside an empty row.
    return afterFonts(contextSafe, () => riseIn(el, { drift: REVEAL_PICTURE.drift.min, delay }));
  });

  return (
    <div ref={holder} className={`${styles.holder} ${className ?? ''}`}>
      <LiveSiteLink ref={linkRef} href={href} />
    </div>
  );
}
