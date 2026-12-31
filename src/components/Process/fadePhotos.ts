import { gsap } from '@/lib/gsap';
import { prefersReducedMotion, SERVICES } from '@/lib/motion';

/**
 * One photo fades into another, plainly and quickly (the owner's recording, 2026-12-31: "I do
 * not need any fancy photo switch"). No movement and no zoom.
 *
 * Each photo has a share of the picture and the shares always add up to one, so the page behind
 * never shows through halfway, and a new choice carries on from where the last one was.
 */
export function fadePhotos(layers: HTMLElement[]) {
  const photos = layers.map((el, index) => ({ el, share: index === 0 ? 1 : 0 }));

  const draw = () => {
    let sum = 0;
    photos.forEach(({ el, share }) => {
      sum += share;
      // What it adds to the ones under it, which mixes them all in exactly their shares.
      el.style.opacity = share > 0.001 ? `${share / sum}` : '0';
    });
  };

  const stop = () => gsap.killTweensOf(photos);

  return {
    choose(index: number) {
      stop();
      gsap.to(photos, {
        share: (at: number) => (at === index ? 1 : 0),
        ...SERVICES.photo,
        ...(prefersReducedMotion() && { duration: 0 }),
        onUpdate: draw,
        onComplete: draw,
      });
    },
    stop,
  };
}
