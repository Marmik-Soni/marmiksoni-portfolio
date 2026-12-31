import type { MouseEvent } from 'react';

/**
 * Buttons on a screen you touch (owner, 2026-12-06: "on the phone there is no such thing as
 * hover, so clicking the button has no effect now: one way transition for a tap, in any
 * touch based environment; only hovering with a mouse triggers the two way one").
 *
 * A finger has no "over": it arrives, taps and leaves in the same instant, so a hover that
 * plays in and back out has nothing to hold on to (and `:hover` is not applied at all where
 * `(hover: none)`, see the `@media (hover: hover)` in pill.module.css and chip.module.css).
 * A tap plays the way in only, once: `data-tapped` on the button, which the CSS
 * treats as the hovered state, and nothing plays it back. It starts as the finger lands on a
 * `data-tap` button and not when it lifts, so it has been seen by the time the next page is
 * there: that is often a few hundredths of a second after the tap, and then the button jumped to
 * its end and nothing was seen to move (the owner, 2026-12-31). What comes after the tap (the
 * page change, the new tab) is what takes the visitor off it; a button that is still there
 * is put back to rest without a transition, when it cannot be seen being put back.
 */

/** ms a finger rests on a button before it answers: a scroll that begins on it is over by then. */
const REST = 50;
/** ms of the way in that are always seen before the page changes: by then the fill covers the
 *  button (pill.module.css). Most of it passes while the finger is still down. */
const SEEN = 150;

/** Whether the last thing to touch the screen was a finger or a pen, and not a mouse. */
let touched = false;

/** Buttons that have played their way in: when it began, and how to put them back. */
const tapped = new WeakMap<Element, { since: number; reset: () => void }>();

/** The button under the finger, until it is lifted. */
let resting: { element: HTMLElement; timer: number; played: boolean } | null = null;

if (typeof window !== 'undefined') {
  const options = { capture: true, passive: true };
  window.addEventListener(
    'pointerdown',
    (event) => {
      touched = event.pointerType !== 'mouse';
      window.clearTimeout(resting?.timer);
      resting = null;
      const element = (event.target as Element).closest?.<HTMLElement>('[data-tap]');
      if (!touched || !element) return;
      const rest = { element, timer: 0, played: false };
      rest.timer = window.setTimeout(() => {
        rest.played = true;
        play(element);
      }, REST);
      resting = rest;
    },
    options
  );
  // It was a scroll (or a long press), not a tap: the fill draws back.
  const letGo = () => {
    if (!resting) return;
    window.clearTimeout(resting.timer);
    if (resting.played) tapped.get(resting.element)?.reset();
    resting = null;
  };
  window.addEventListener('pointercancel', letGo, options);
  // Lifted somewhere else: no click will come.
  window.addEventListener(
    'pointerup',
    (event) => {
      const under = document.elementFromPoint(event.clientX, event.clientY);
      if (!resting?.element.contains(under)) letGo();
    },
    options
  );
}

/** Plays the way in, from the start. */
function play(element: HTMLElement) {
  // Tapped before and still filled: from rest again, or the tap would show nothing.
  if (tapped.has(element)) atOnce(element, () => tapped.get(element)?.reset());

  const reset = () => {
    observer.disconnect();
    document.removeEventListener('visibilitychange', onHidden);
    document.removeEventListener('pointerdown', onOutside, true);
    tapped.delete(element);
    element.removeAttribute('data-tapped');
  };
  // Put back when it cannot be seen being put back: the tab goes away (a "Live site" opens its
  // own), the button scrolls off the screen or leaves the page (the page changed), or the next
  // touch lands somewhere else.
  const onHidden = () => {
    if (document.visibilityState === 'hidden') atOnce(element, reset);
  };
  const onOutside = (pointer: PointerEvent) => {
    if (!element.contains(pointer.target as Node)) atOnce(element, reset);
  };
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) atOnce(element, reset);
  });
  observer.observe(element);
  document.addEventListener('visibilitychange', onHidden);
  document.addEventListener('pointerdown', onOutside, true);

  tapped.set(element, { since: performance.now(), reset });
  element.setAttribute('data-tapped', '');
}

/** Changes the button with no transition (`[data-snap]`, globals.css). */
function atOnce(element: HTMLElement, change?: () => void) {
  element.setAttribute('data-snap', '');
  change?.();
  // Read a layout value so the style is computed with the transitions off.
  void element.offsetWidth;
  element.removeAttribute('data-snap');
}

/**
 * The pressed button at the very end of its way in (a tap's, or a mouse's hover), at once: what
 * is left of the sweep is done in the same moment. The page transition photographs the old page,
 * and a pill photographed half way is a blob.
 */
export function finishTap(element: HTMLElement) {
  atOnce(element);
}

/** ms until a tapped button's way in has been seen: 0 for a mouse or the keyboard. */
export function tapLeft(element: HTMLElement): number {
  const tap = tapped.get(element);
  return tap ? Math.max(0, tap.since + SEEN - performance.now()) : 0;
}

/**
 * Call from the `onClick` of a button that has `data-tap`. If the click is a tap (a finger or a
 * pen, and not a mouse or the keyboard, which have hover and focus of their own), makes sure the
 * way in plays: a very quick tap is over before the finger has rested.
 */
export function tapIn(event: MouseEvent<HTMLElement>) {
  // `detail` is 0 for a click made with the keyboard (or by a script).
  if (!touched || event.detail === 0) return;
  const element = event.currentTarget;
  const began = resting?.element === element && resting.played;
  window.clearTimeout(resting?.timer);
  resting = null;
  if (!began) play(element);
}
