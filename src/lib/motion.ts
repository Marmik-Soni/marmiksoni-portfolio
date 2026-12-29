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
 * a short way out of a mask while they fade in, then settle softly.
 * Little travel, a quick fade and a soft landing are what keep it light. Short, too: a
 * visitor who scrolls is reading, and text that is still moving is in their way (the
 * drift was 1.7s until the 2026-12-29 review).
 * Images share the drift's ease and duration so everything moves with the same
 * hand.
 *
 * The fade is short on purpose. Anything half-faded is a pale, washed-out ghost
 * of itself (worst on the light theme, where dark text and photos fade up from
 * almost white), and a slow fade keeps it that way for a full second. So the
 * fade does only one job: it hides the mask's edge at the start. Content is at
 * full strength within about a third of a second and spends the rest of the time
 * drifting into place.
 *
 * The page titles have the same movement in CSS (components/Headline): change both.
 */
export const REVEAL = {
  /** Start offset, in % of the line's own height. Small on purpose: a line that
   *  has far to travel arrives fast, and fast reads as heavy. */
  from: 80,
  duration: 0.8,
  ease: 'power3.out',
  /** The fade has its own, much shorter clock: full strength in 0.35s (under half
   *  of the drift), so a line never lingers pale while it travels. `power1.out`
   *  is the gentlest ease that still arrives early. */
  fade: { duration: 0.35, ease: 'power1.out' },
  /** Delay between consecutive lines. */
  stagger: 0.06,
  /** ScrollTrigger start for reveals further down the page: as it comes on screen, so a
   *  quick scroll never meets an empty space. */
  start: 'top 98%',
} as const;

/**
 * Pictures follow the text (components/Picture): the frame drifts up a little
 * while it fades in, using REVEAL's duration and ease. Only the frame moves.
 */
export const REVEAL_PICTURE = {
  /** Travel as a share of the frame's height, kept between min and max (px). */
  drift: { share: 0.1, min: 24, max: 64 },
  /** A touch longer than the text's fade (it is a bigger surface), but still
   *  short: a half-faded photo is a pale wash over the page. */
  fade: { duration: 0.4, ease: 'power2.out' },
} as const;

/** Wait before above-the-fold text starts on first load. */
export const LOAD_DELAY = 0.15;

/**
 * How long text waits for the site's fonts before it is revealed anyway (`fontsReady`,
 * lib/fonts.ts). Milliseconds. `until` is counted from when the page opened, and it has
 * to stay well under the 4s after which the CSS shows hidden text by itself
 * (`reveal-fallback`, globals.css); `least` is the shortest wait, for a page that
 * opens late (a client-side page change, where the fonts are already in anyway).
 */
export const FONT_WAIT = { until: 3000, least: 400 } as const;

/**
 * Wait before text starts on a page that is arriving through the page
 * transition, so lines rise as the new page settles. The transition itself is
 * defined in styles/transition.css.
 */
export const TRANSITION_REVEAL_DELAY = 0.25;

/** Class on <html> while a page transition is running. */
export const TRANSITION_CLASS = 'page-transition';

/** Beside it when the link pressed was in the phone menu, whose words leave first. */
export const FROM_MENU_CLASS = 'from-menu';

/**
 * How long something on screen as the page opens waits before it starts: `LOAD_DELAY`
 * on a first load, `TRANSITION_REVEAL_DELAY` on a page arriving through the transition.
 * Call it when the component mounts: the transition's class is only on <html> while it
 * runs.
 */
export function arrivalDelay(): number {
  return document.documentElement.classList.contains(TRANSITION_CLASS)
    ? TRANSITION_REVEAL_DELAY
    : LOAD_DELAY;
}

/**
 * Swapping the Work list and the Work cards (components/WorkIndex), in three
 * beats studied from a reference recording (see docs/TEXT_REVEAL.md). Seconds.
 */
export const VIEW_SWITCH = {
  /** The text fades out where it stands. */
  out: 0.18,
  /** Each picture glides and resizes to its new place (GSAP Flip)... */
  move: 0.6,
  ease: 'power2.inOut',
  /** ...one after another, so the pictures cascade instead of jumping together. */
  stagger: 0.035,
  /** The new layout's text fades in as the pictures settle. */
  in: 0.3,
  inDelay: 0.42,
  inStagger: 0.02,
} as const;

/**
 * How the page follows the wheel or the trackpad (`SmoothScrollProvider`, `wheelSpring.ts`).
 *
 * It used to be Lenis's own tween: every wheel tick restarted a 1.2s exponential-out
 * curve from the current position, and that curve sets off at about seven times its
 * average speed, so each tick (and above all a tick against the direction of travel,
 * when the page had not finished) made the speed jump at once: a visible step, felt as
 * jitter. Now the page is a critically damped spring pulled towards where the wheel has
 * asked it to go: the speed is kept from one tick to the next, so a tick changes how
 * the page accelerates and never how fast it is already going, and a reversal turns
 * round in a smooth curve. The numbers are matched to the old curve's finish (the page
 * was within 1% of its target in about 0.66s either way, at 10 rad/s). At 10 the page
 * trailed the hand, so it is 18 now: within 1% in about 0.37s (2026-12-29 review).
 */
export const SCROLL = {
  /** Spring stiffness in rad/s: the page is within 1% of a target after 6.64 / spring seconds. */
  spring: 18,
  /** In-page links (`#top`, `#contact`): a tween as before, since it has a fixed distance. */
  anchor: {
    duration: 1.2,
    ease: (t: number) => Math.min(1, 1.001 - 2 ** (-10 * t)),
  },
} as const;

/**
 * The footer curtain (`Footer`, globals.css "Footer curtain"): the footer waits still at
 * the bottom of the screen, under the page, and is uncovered as the page slides up and
 * away. Two quiet things go with it, both tied to the scroll and both gone when it ends,
 * so the footer feels like it settles as it appears and not like it is switched on.
 */
export const CURTAIN = {
  /** The headline and button start this far (px) below their place and settle up into it. */
  rise: 40,
  /** How dark (0 to 1) the footer is while the page still covers it; the shade thins out to
   *  nothing as the footer is uncovered. A depth cue only: the footer is never washed out. */
  shade: 0.5,
  /** The headline's reveal starts when the page's bottom edge has climbed to here, a little
   *  before the edge passes the headline, so its lines are already rising as it is uncovered. */
  revealStart: 'bottom 45%',
} as const;

/**
 * When the page has to move for the visitor (a form field that needs attention),
 * it slides there instead of jumping: slow, easing in and out like a breath.
 * `glideTo` (SmoothScrollProvider) reads these.
 */
export const GLIDE = {
  /** Where the target lands: this share of the free space above it (0.5 is the middle). */
  place: 0.38,
  /** A target already this far inside the screen's edges (a share of the height) stays put. */
  margin: 0.14,
  /** Seconds. Even a short hop is slow; a long one is capped. `distance` is in px. */
  duration: (distance: number) => Math.min(1.9, 0.9 + distance / 1700),
  /**
   * Quart in and out (the "expo-ish" curve big portfolio sites use for page moves):
   * it sets off slowly, rushes through the middle at about four times the average
   * speed, then takes a long soft landing. Sine was too even and felt flat.
   */
  ease: (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2),
} as const;

/**
 * The contact form's Send button keeps its size and changes what is inside it (the
 * morph itself is CSS, `SendButton.module.css`). A delivered message stays on the
 * button until the form is edited; `failedHold` is how long (ms) a failure stays on it
 * before the button can be pressed again.
 *
 * After a delivery the form empties, as a roll: `clearDelay` (ms) after "Delivered"
 * (the tick is drawn by then, about 0.75s in) what was typed drifts up out of its mask
 * and the placeholder rises into its place, the way a reveal does (`lib/rollAnswers.ts`).
 * "* Required" and the thank-you line roll into each other the same way (CSS, which
 * `ContactForm.tsx` hands these numbers to as `--roll-*`, so the two never disagree).
 * Same hand as `REVEAL`: a short drift (`REVEAL.from`), the same ease and fade for the
 * arrival, only a shorter landing, since this is feedback and not an entrance. Seconds.
 */
export const SEND = {
  failedHold: 2800,
  clearDelay: 900,
  roll: {
    /** What leaves: drifts up (`power2.inOut`) while it fades (`power1.in`). */
    out: 0.5,
    outFade: 0.32,
    /** What arrives: rises from below to rest (`REVEAL.ease`) and fades in (`REVEAL.fade`). */
    in: 1,
    /** The newcomer starts this long after the leaver, so the two cross. */
    overlap: 0.15,
    /** From one row to the next, and from one line to the next. */
    row: 0.07,
    /** The message box closing to its empty height (CSS, with the form's ease). */
    collapse: 0.9,
  },
} as const;

/**
 * Copying the email address (components/EmailLink): the address gives way to
 * "Copied to clipboard" and, after this long (ms, counted from the click and
 * including the 0.4s morph in), comes back, over another 0.4s. The morph is CSS.
 * The note is fully on show for about 1.4s: long enough to read three words, short
 * enough not to linger (it was 2.8s with a 0.7s morph until the owner asked for
 * both shorter, 2026-12-04).
 */
export const COPY = {
  hold: 1800,
} as const;

/**
 * Magnetic hover strength: the share of the pointer's distance from the
 * element's centre that the element moves. Three levels, on purpose.
 */
export const MAGNET = {
  /** The one primary call to action. */
  strong: 0.5,
  /** Text links and small controls. */
  soft: 0.3,
  /**
   * The links in the contact details (email, intro call, socials): a lean you
   * notice only when you look for it. Also small enough (at most about 15px at the
   * end of the email address) to stay inside the room their reveal mask leaves.
   */
  gentle: 0.2,
} as const;
