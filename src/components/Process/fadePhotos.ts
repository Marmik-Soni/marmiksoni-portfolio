import { gsap } from '@/lib/gsap';
import { prefersReducedMotion, SERVICES } from '@/lib/motion';

/**
 * One photo gives way to another through the wall they all share (it is the frame's own
 * background, Process.module.css): the hand and its device melt away and the next ones are
 * there, so the frame never changes and two photos never lie over each other like a double
 * exposure (the owner, 2026-12-31). The next comes in as the last bit of the old one goes: a
 * bare wall in between reads as a blink.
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
      gsap.to(others, { opacity: 0, ...SERVICES.photo.leave });
      gsap.to(layers[index], { opacity: 1, ...SERVICES.photo.arrive });
    },
    stop: () => gsap.killTweensOf(layers),
  };
}
