import { gsap } from '@/lib/gsap';
import { prefersReducedMotion, SERVICES } from '@/lib/motion';

/**
 * One photo fades in over another: a plain, soft fade, no movement and no zoom (the owner,
 * 2026-12-31: "so simple", "gentler on my eyes"). The old one stays solid underneath until the
 * new one is in, so the page never shows through. `takeTurns` lets one finish before the next.
 */
export function fadePhotos(layers: HTMLElement[]) {
  let playing: gsap.core.Tween | null = null;
  let shown = layers[0];

  const rest = () =>
    layers.forEach((el) => {
      el.style.opacity = el === shown ? '1' : '0';
      el.style.zIndex = '';
    });

  return {
    show(index: number) {
      playing?.kill();
      rest();
      shown = layers[index];
      if (prefersReducedMotion()) return rest();
      shown.style.zIndex = '1';
      playing = gsap.fromTo(
        shown,
        { opacity: 0 },
        { opacity: 1, ...SERVICES.photo, onComplete: rest }
      );
    },
    stop: () => playing?.kill(),
  };
}
