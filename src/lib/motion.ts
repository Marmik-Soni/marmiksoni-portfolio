/**
 * True when the visitor has asked the OS for reduced motion.
 *
 * Pairs with the CSS rule pattern used across components: elements only start
 * in their hidden "pre-animation" state under
 * `@media (prefers-reduced-motion: no-preference)` and `html.js`, so when this
 * returns true the content is already visible and the animation is skipped.
 */
export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * The one reveal used across the site (see components/Reveal). Lines drift up
 * a short way out of a mask while they fade in, then take a long time to settle.
 * Little travel, a quick fade and a long soft landing are what keep it light.
 * Images share the drift's ease and duration so everything moves with the same
 * hand.
 *
 * The fade is short on purpose. Anything half-faded is a pale, washed-out ghost
 * of itself (worst on the light theme, where dark text and photos fade up from
 * almost white), and a slow fade keeps it that way for a full second. So the
 * fade does only one job: it hides the mask's edge at the start. Content is at
 * full strength within about half a second and spends the rest of the time
 * drifting into place.
 */
export const REVEAL = {
  /** Start offset, in % of the line's own height. Small on purpose: a line that
   *  has far to travel arrives fast, and fast reads as heavy. */
  from: 80,
  duration: 1.7,
  ease: 'power3.out',
  /** The fade has its own, much shorter clock: full strength in 0.45s (a quarter
   *  of the drift), so a line never lingers pale while it travels. `power1.out`
   *  is the gentlest ease that still arrives early. */
  fade: { duration: 0.45, ease: 'power1.out' },
  /** Delay between consecutive lines. */
  stagger: 0.08,
  /** ScrollTrigger start for reveals further down the page. */
  start: 'top 90%',
} as const;

/**
 * Pictures follow the text (components/Picture): the frame drifts up a little
 * while it fades in, using REVEAL's duration and ease. Only the frame moves.
 */
export const REVEAL_PICTURE = {
  /** Travel as a share of the frame's height, kept between min and max (px). */
  drift: { share: 0.1, min: 24, max: 64 },
  /** A touch longer than the text's fade (it is a bigger surface), but still
   *  well under a second: a half-faded photo is a pale wash over the page. */
  fade: { duration: 0.6, ease: 'power2.out' },
} as const;

/** Wait before above-the-fold text starts on first load. */
export const LOAD_DELAY = 0.15;

/**
 * Wait before text starts on a page that is arriving through the page
 * transition, so lines rise as the new page settles. The transition itself is
 * defined in globals.css ("Page transition").
 */
export const TRANSITION_REVEAL_DELAY = 0.45;

/** Class on <html> while a page transition is running. */
export const TRANSITION_CLASS = 'page-transition';

/**
 * The page transition is the same masked window twice, one after the other
 * (components/PageTransition; the window itself is the CSS "Page transition" in
 * globals.css):
 *   1. The window opens onto a panel that shows the name of where you are going
 *      ("About", "Work", a project's title).
 *   2. The window opens again, onto the new page.
 * These are the only numbers GSAP owns here: the name rising into the panel.
 */
export const PAGE_SWIPE = {
  /** The name rises into the panel, starting (seconds into window 1) as the
   *  window nears full size, like the new page's text (TRANSITION_REVEAL_DELAY). */
  name: { duration: 0.55, ease: 'power3.out', start: 0.3 },
  /** The panel rests with the name in place, so it can be read, before window 2.
   *  start + duration + hold equals the window (0.95s), so window 2 follows
   *  window 1 with no dead pause in between. */
  hold: 0.1,
} as const;

/**
 * Magnetic hover strength: the share of the pointer's distance from the
 * element's centre that the element moves. Only two levels, on purpose.
 */
export const MAGNET = {
  /** The one primary call to action. */
  strong: 0.5,
  /** Text links and small controls. */
  soft: 0.3,
} as const;
