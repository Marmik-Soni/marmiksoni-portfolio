'use client';

import { Fragment, useLayoutEffect, useRef, type CSSProperties } from 'react';
import { TRANSITION_CLASS } from '@/lib/motion';
import { wasRestored } from '@/lib/restored';
import styles from './Headline.module.css';

/**
 * The title a page opens with. It arrives like any text (`Reveal`: each line rises out of a
 * mask while it fades in), but in CSS alone, so it shows as soon as the page does and never
 * waits for the site's scripts. Its typeface is inside the stylesheet (styles/fonts.css), so it
 * is in the right font from its first frame and does not move.
 *
 * `lines` are the lines as they are meant to break. One that does not fit wraps, and rises as
 * one piece.
 */
export function Headline({ lines, className }: { lines: readonly string[]; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);

  // Decided once, as the page mounts and before it is drawn. Attributes React does not know
  // of, so a later render leaves them alone.
  useLayoutEffect(() => {
    if (wasRestored()) ref.current?.setAttribute('data-still', '');
    else if (document.documentElement.classList.contains(TRANSITION_CLASS))
      ref.current?.setAttribute('data-arriving', '');
  }, []);

  return (
    <h1 ref={ref} className={`${styles.headline} ${className ?? ''}`} data-headline="">
      {lines.map((line, index) => (
        <Fragment key={line}>
          <span className={styles.mask}>
            <span className={styles.line} style={{ '--i': index } as CSSProperties}>
              {line}
            </span>
          </span>{' '}
        </Fragment>
      ))}
    </h1>
  );
}
