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
 * Magnetic hover strength: the share of the pointer's distance from the
 * element's centre that the element moves. Only two levels, on purpose.
 */
export const MAGNET = {
  /** The one primary call to action. */
  strong: 0.5,
  /** Text links and small controls. */
  soft: 0.3,
} as const;
