import type { Ref } from 'react';
import { tapIn } from '@/lib/tap';
import chip from './chip.module.css';

/** The up-and-right arrow: two copies in a box that clips them. The hover sends the first
 *  out of the corner it points to and slides the second in from the opposite one. */
function Arrow() {
  const arrow = (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className={chip.arrow}>
      <path
        d="M4 12 12 4M5.5 4H12v6.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  return (
    <span className={chip.slot} aria-hidden="true">
      {arrow}
      {arrow}
    </span>
  );
}

interface LiveSiteLinkProps {
  href: string;
  /** The project's name, for screen readers, where several of these share a page. */
  name?: string;
  ref?: Ref<HTMLAnchorElement>;
}

/**
 * "Live site": the small chip that opens a project's site in a new tab (chip.module.css:
 * a fill that grows from the arrow, and an arrow that launches). Used on the home page's
 * Work frames and, magnetic, on a case study (LiveButton).
 */
export function LiveSiteLink({ href, name, ref }: LiveSiteLinkProps) {
  return (
    <a
      ref={ref}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={chip.chip}
      data-tap=""
      onClick={tapIn}
    >
      <span>Live site</span>
      <Arrow />
      <span className="sr-only"> ({name ? `${name}, ` : ''}opens in a new tab)</span>
    </a>
  );
}
