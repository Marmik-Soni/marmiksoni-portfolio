import chip from './chip.module.css';

/** The up-and-right arrow of "Live site", the button that opens another site. Two copies
 *  in a box that clips them: the hover sends the first out of the corner it points to and
 *  slides the second in from the opposite one (chip.module.css). */
export function ArrowIcon() {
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
