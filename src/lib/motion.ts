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
