import type { MouseEvent } from 'react';

/**
 * Buttons on a screen you touch (owner, 2026-12-06: "on the phone there is no such thing as
 * hover, so clicking the button has no effect now: one way transition for a tap, in any
 * touch based environment; only hovering with a mouse triggers the two way one").
 *
 * A finger has no "over": it arrives, taps and leaves in the same instant, so a hover that
 * plays in and back out has nothing to hold on to (and `:hover` is not applied at all where
 * `(hover: none)`, see the `@media (hover: hover)` in pill.module.css and chip.module.css).
 * A tap plays the way in only, once: `tapIn` puts `data-tapped` on the button, which the CSS
 * treats as the hovered state, and nothing plays it back. What comes after the tap (the
 * page change, the new tab) is what takes the visitor off it; a button that is still there
 * is put back to rest without a transition, when it cannot be seen being put back.
 */

/** Whether the last thing to touch the screen was a finger or a pen, and not a mouse. */
let touched = false;

if (typeof window !== 'undefined') {
  window.addEventListener(
    'pointerdown',
    (event) => {
      touched = event.pointerType !== 'mouse';
    },
    { capture: true, passive: true }
  );
}

/**
 * The pressed button at the very end of its way in (a tap's, or a mouse's hover), at once: what is left of the sweep (the
 * last of the fill, the arrow) is done in the same moment, with no transition. The page
 * transition photographs the old page a moment after the tap, while the sweep is still
 * running, and a pill photographed half way is a blob; this makes the photograph the finished
 * pill, so the transition can begin as the sweep does and not after it.
 */
export function finishTap(element: HTMLElement) {
  element.setAttribute('data-snap', '');
  // Read a layout value so the style is computed with the transitions off.
  void element.offsetWidth;
  element.removeAttribute('data-snap');
}

/**
 * Call from a button's `onClick`. If the click is a tap (a finger or a pen, and not a mouse
 * or the keyboard, which have hover and focus of their own), plays the way in and returns
 * true. Otherwise does nothing and returns false.
 */
export function tapIn(event: MouseEvent<HTMLElement>): boolean {
  // `detail` is 0 for a click made with the keyboard (or by a script).
  if (!touched || event.detail === 0) return false;

  const element = event.currentTarget;
  if (element.hasAttribute('data-tapped')) return true;
  element.setAttribute('data-tapped', '');

  /** Back to rest at once, with no transition (`[data-snap]`, globals.css). */
  const reset = () => {
    stop();
    element.setAttribute('data-snap', '');
    element.removeAttribute('data-tapped');
    // Read a layout value so the style is computed with the transitions off.
    void element.offsetWidth;
    element.removeAttribute('data-snap');
  };

  // When it cannot be seen being put back: the tab goes away (a "Live site" opens its own),
  // the button scrolls off the screen or leaves the page (the page changed), or the next
  // touch lands somewhere else.
  const onHidden = () => {
    if (document.visibilityState === 'hidden') reset();
  };
  const onOutside = (pointer: PointerEvent) => {
    if (!element.contains(pointer.target as Node)) reset();
  };
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) reset();
  });
  function stop() {
    observer.disconnect();
    document.removeEventListener('visibilitychange', onHidden);
    document.removeEventListener('pointerdown', onOutside, true);
  }
  observer.observe(element);
  document.addEventListener('visibilitychange', onHidden);
  document.addEventListener('pointerdown', onOutside, true);

  return true;
}
