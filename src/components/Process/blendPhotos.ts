import { gsap } from '@/lib/gsap';
import { prefersReducedMotion, SERVICES } from '@/lib/motion';

/**
 * One photo melts into another, the photos lying over one another in one frame.
 *
 * Each has a share of the picture, all on one spring, so the shares always add up to one and a
 * new choice halfway simply changes where they are heading: nothing restarts, dips or flashes,
 * however fast the mouse goes over the names. A layer's opacity is its share of what is left
 * for it and the layers under it, which mixes them in exactly those shares.
 */
export function blendPhotos(layers: HTMLElement[]) {
  const photos = layers.map((el, index) => ({ el, share: index === 0 ? 1 : 0, speed: 0 }));
  let current = 0;

  const draw = () => {
    let under = 0;
    photos.forEach(({ el, share }) => {
      const mine = Math.max(0, share);
      under += mine;
      el.style.opacity = mine === 0 ? '0' : `${mine / under}`;
      const image = el.firstElementChild as HTMLElement;
      image.style.transform = mine === 1 ? 'none' : `scale(${1 + SERVICES.zoom * (1 - mine)})`;
    });
  };

  const stop = () => gsap.ticker.remove(tick);

  const settle = () => {
    stop();
    photos.forEach((photo, index) => {
      photo.share = index === current ? 1 : 0;
      photo.speed = 0;
    });
    draw();
  };

  function tick(_time: number, deltaTime: number) {
    const dt = deltaTime / 1000;
    const { pace } = SERVICES;
    const left = Math.exp(-pace * dt);
    let resting = true;
    photos.forEach((photo, index) => {
      const target = index === current ? 1 : 0;
      const from = photo.share - target;
      const push = photo.speed + pace * from;
      photo.share = target + (from + push * dt) * left;
      photo.speed = (photo.speed - pace * push * dt) * left;
      if (Math.abs(photo.share - target) > 0.002) resting = false;
    });
    if (resting) settle();
    else draw();
  }

  return {
    choose(index: number) {
      if (index === current) return;
      current = index;
      if (prefersReducedMotion()) return settle();
      stop();
      gsap.ticker.add(tick);
    },
    stop,
  };
}
