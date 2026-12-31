import { gsap } from '@/lib/gsap';
import { prefersReducedMotion, SERVICES } from '@/lib/motion';

/**
 * One photo for another: a plain fade, over before it is noticed (the owner, 2026-12-31: "he just
 * does it quick enough to make it seamless"). Behind them is the wall they all share (the
 * frame's own background, Process.module.css), so it never changes either.
 *
 * Every photo heads for where it should be from wherever it is, so another choice can take
 * over at any moment.
 */
export function fadePhotos(layers: HTMLElement[]) {
  return {
    show(index: number) {
      gsap.killTweensOf(layers);
      const others = layers.filter((_, i) => i !== index);
      if (prefersReducedMotion()) {
        gsap.set(others, { opacity: 0 });
        gsap.set(layers[index], { opacity: 1 });
        return;
      }
      gsap.to(others, { opacity: 0, ...SERVICES.photo });
      gsap.to(layers[index], { opacity: 1, ...SERVICES.photo });
    },
    stop: () => gsap.killTweensOf(layers),
  };
}
