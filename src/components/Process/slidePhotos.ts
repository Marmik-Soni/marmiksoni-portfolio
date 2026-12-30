import { gsap } from '@/lib/gsap';
import { prefersReducedMotion, SERVICES } from '@/lib/motion';

/**
 * One photo slides up over another, the way the text's lines arrive. They are never see-through:
 * melting them into each other showed two tablets at once, and four when the mouse ran over the
 * names (the owner's recording, 2026-12-30).
 *
 * The photos on show are a pile, the newest on top. Choosing one that is still under others
 * lets those slide back down; any other goes on top. So a change of mind halfway carries on from
 * where things are.
 */
export function slidePhotos(layers: HTMLElement[]) {
  /** `up` is how far it has come: 0 below the frame, 1 in place. */
  const photos = layers.map((el, index) => ({
    el,
    image: el.firstElementChild as HTMLElement,
    up: index === 0 ? 1 : 0,
  }));
  type Photo = (typeof photos)[number];
  let pile: Photo[] = [photos[0]];

  const draw = () => {
    photos.forEach((photo) => {
      const place = pile.indexOf(photo);
      const { el, image, up } = photo;
      el.style.visibility = place < 0 ? 'hidden' : 'visible';
      el.style.zIndex = place < 0 ? '' : `${place}`;
      if (place < 0) return;
      // The frame's edge travels the whole way and the picture in it only a part, so it is
      // uncovered more than moved. The one underneath gives way a little.
      const over = pile[place + 1]?.up ?? 0;
      const shift = -(1 - up) * (1 - SERVICES.photo.travel) - over * SERVICES.photo.giveWay;
      el.style.transform = up === 1 ? 'none' : `translateY(${(1 - up) * 100}%)`;
      image.style.transform = shift === 0 ? 'none' : `translateY(${shift * 100}%)`;
    });
  };

  /** Whatever is out of sight leaves the pile. */
  const tidy = () => {
    const covered = pile.findLastIndex(({ up }) => up === 1);
    pile = pile.filter(({ up }, place) => place >= covered && up > 0);
    draw();
  };

  const stop = () => gsap.killTweensOf(photos);

  return {
    choose(index: number) {
      const chosen = photos[index];
      if (!pile.includes(chosen)) {
        chosen.up = 0;
        pile.push(chosen);
      }
      if (prefersReducedMotion()) {
        stop();
        chosen.up = 1;
        pile = [chosen];
        return draw();
      }
      const place = pile.indexOf(chosen);
      pile.forEach((photo, at) => {
        const up = at <= place ? 1 : 0;
        const { duration, ease } = SERVICES.photo;
        gsap.to(photo, { up, duration, ease, overwrite: true, onUpdate: draw, onComplete: tidy });
      });
    },
    stop,
  };
}
