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
 * The one reveal used across the site (see components/Reveal): each line lifts a little into
 * place while it fades in. No mask, no long rise, hardly a wait between lines. "Clean and to
 * the point yet minimalistic and super smooth" (the owner, 2026-12-29; a full-height rise out
 * of a soft-edged mask was "dramatic"). Images share its ease and duration so everything moves
 * with the same hand.
 *
 * The fade is short on purpose. Anything half-faded is a pale, washed-out ghost of itself
 * (worst on the light theme), and a slow fade keeps it that way for a full second.
 *
 * The page titles do the same in CSS (components/Headline.module.css).
 */
export const REVEAL = {
  /** Start offset, in % of the line's own height: a lift, not a journey. */
  from: 35,
  duration: 0.9,
  /** `butter` (lib/gsap.ts): sets off from rest instead of at full speed, then a long landing. */
  ease: 'butter',
  /** The fade has its own, much shorter clock: full strength in 0.4s, so a
   *  line never lingers pale while it travels. `power1.out`
   *  is the gentlest ease that still arrives early. */
  fade: { duration: 0.4, ease: 'power1.out' },
  /** Delay between consecutive lines. */
  stagger: 0.05,
} as const;

/**
 * The same reveal for what is scrolled to, slower and later. On REVEAL's own clock, started as a
 * block came on screen, it was over before the eye got there: "too quick for anyone to catch up,
 * like the text is already revealed there even before I reach" (the owner, 2026-12-30). So each
 * line has its own start, once it is properly in view, and takes its time.
 */
export const REVEAL_SCROLL = {
  /** A line starts when its top has climbed to this share of the screen's height. */
  startAt: 0.86,
  /** The lift: a share of the line's height, never more than `most` px (big titles). */
  lift: { share: 0.6, most: 26 },
  duration: 1.3,
  fade: 0.8,
  stagger: 0.09,
  /** The fade keeps up with the scroll: a line is solid within about this share of the screen
   *  of travel, so a flick does not carry pale text to the top (the owner's phone recording,
   *  2026-12-29: "unpolished"). Never shorter than `fadeLeast`, or it cannot be seen. */
  solidWithin: 0.45,
  fadeLeast: 0.4,
} as const;

/** How long a fade takes when the page moves at this speed (px/s). */
export function scrollFade(velocity: number): number {
  const { fade, fadeLeast, solidWithin } = REVEAL_SCROLL;
  const keepingUp = (solidWithin * window.innerHeight) / Math.max(1, Math.abs(velocity));
  return Math.min(fade, Math.max(fadeLeast, keepingUp));
}

/**
 * The scroll position at which something starts: when it reaches `startAt`. What is on screen
 * before the visitor has scrolled does not wait, and neither does the end of the page, which
 * may never climb that far.
 */
export function revealAt(el: Element): number {
  const top = el.getBoundingClientRect().top;
  if (window.scrollY < 2 && top < window.innerHeight) return -1;
  const end = document.documentElement.scrollHeight - window.innerHeight;
  return Math.min(top + window.scrollY - REVEAL_SCROLL.startAt * window.innerHeight, end - 2);
}

/**
 * Pictures follow the text (components/Picture): the frame drifts up a little
 * while it fades in, using REVEAL's duration and ease. Only the frame moves.
 */
export const REVEAL_PICTURE = {
  /** Travel as a share of the frame's height, kept between min and max (px). */
  drift: { share: 0.05, min: 12, max: 28 },
  /** A touch longer than the text's fade (it is a bigger surface), but still
   *  short: a half-faded photo is a pale wash over the page. */
  fade: { duration: 0.4, ease: 'power2.out' },
} as const;

/**
 * The services on the home page (components/Process): choosing another name changes the photo
 * and the text (the owner's reference, 2026-12-30).
 */
export const SERVICES = {
  /** One photo for another, quick enough that the eye does not see how: half done in 0.05s, 90%
   *  in 0.13s. The reference's is the same curve over 0.3s. Everything slower was turned down,
   *  0.3s through a bare wall included ("make it super quick", the owner, 2026-12-31). */
  photo: { duration: 0.25, ease: 'power2.out' },
  /** ms the mouse or the keyboard stays on a name before the photo follows (the name lights up
   *  and the text sets off at once): the photos on the way to another are skipped. */
  rest: 60,
  /** The text's reel (Process/switchText.ts), approved by the owner in a sketch, 2026-12-31. */
  reel: {
    /** 1/s, how hard the chosen name pulls: its text can be read 0.3s after the last hover. */
    pull: 12.5,
    /** s, each line after the one above it. */
    trail: 0.04,
    /** From one service's line to the next one's, % of a line's height. */
    gap: 125,
    /** A line is gone 1 / `fade` of the way to the next one. */
    fade: 1.45,
    /** Services per second at which a line passing by is half as strong. */
    blur: 9,
  },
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
export const TRANSITION_REVEAL_DELAY = 0.4;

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
  out: 0.14,
  /** Each picture glides and resizes to its new place (glidePictures.ts)... */
  move: 0.85,
  /** Eases in for a moment, then a long landing (CSS, it runs in the browser's compositor). */
  ease: 'cubic-bezier(0.45, 0.05, 0.1, 1)',
  /** ...one after another, so the pictures cascade instead of jumping together. */
  stagger: 0.04,
  /** Each row's text fades in as its picture lands. */
  in: 0.45,
  inDelay: 0.48,
} as const;

/**
 * How the page follows the wheel or the trackpad (`SmoothScrollProvider`, `wheelGlide.ts`).
 *
 * Smooth and slightly heavy, with momentum (the owner's words, 2026-12-29: "that smooth yet
 * slightly heavy scroll with velocity effect"; the browser's own scroll and a stiff spring
 * were both "too fast"). The page keeps its speed from one tick to the next, so a tick changes
 * how it accelerates and never how fast it is already going: no steps, and a reversal turns
 * round in a smooth curve.
 */
export const SCROLL = {
  /** 1/s. A push covers half its way in about 0.2s and 90% in half a second, then coasts. */
  glide: { answer: 16, coast: 5 },
  /** Rolled fast, each tick carries up to `gain` further: in full once `full` px have been
   *  asked for within about `memory` seconds. */
  momentum: { gain: 0.5, full: 700, memory: 0.25 },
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
 * The arrival has `REVEAL`'s ease and fade. Seconds.
 */
export const SEND = {
  failedHold: 2800,
  clearDelay: 900,
  roll: {
    /** How far a line rolls in its mask, % of its height. */
    from: 80,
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
