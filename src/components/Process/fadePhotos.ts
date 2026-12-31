import { gsap } from '@/lib/gsap';
import { prefersReducedMotion, SERVICES } from '@/lib/motion';

/**
 * One photo fades in over another: a plain fade, no movement and no zoom (the owner, 2026-12-31:
 * "so simple", "almost seamless"). What is under it stays solid, so the page never shows
 * through. Another photo wanted meanwhile fades in from there, over whatever is on show: it
 * neither waits nor jumps.
 */
export function fadePhotos(layers: HTMLElement[]) {
  /** On show, the lowest first. */
  let stack = [layers[0]];

  return {
    show(index: number) {
      const next = layers[index];
      gsap.killTweensOf(layers);
      // Still under the ones that came after it: those fade away again.
      const place = stack.indexOf(next);
      const above = place < 0 ? [] : stack.slice(place + 1);
      if (place < 0) {
        gsap.set(next, { opacity: 0 });
        stack.push(next);
      }
      stack.forEach((el, i) => {
        el.style.zIndex = String(i);
      });
      const done = () => {
        stack = [next];
        layers.forEach((el) => {
          el.style.opacity = el === next ? '1' : '0';
          el.style.zIndex = '';
        });
      };
      if (prefersReducedMotion()) return done();
      gsap.to(next, { opacity: 1, ...SERVICES.photo, onComplete: done });
      if (above.length) gsap.to(above, { opacity: 0, ...SERVICES.photo });
    },
    stop: () => gsap.killTweensOf(layers),
  };
}
