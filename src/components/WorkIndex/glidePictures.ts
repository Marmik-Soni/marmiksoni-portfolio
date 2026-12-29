import { VIEW_SWITCH } from '@/lib/motion';

/** Where a picture is seen on the screen, whatever is moving it. */
export interface Seen {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** The pictures' corners (Picture.module.css), px. */
const RADIUS = 4;

/** What is on screen of a picture, also in the middle of a glide (moved, scaled and cut). */
export function seenAt(picture: HTMLElement): Seen {
  const box = picture.getBoundingClientRect();
  const { clipPath } = getComputedStyle(picture);
  if (!clipPath.startsWith('inset(')) return box;

  // `inset(top right bottom left round r)`, in the picture's own unscaled px.
  const sides = clipPath
    .slice(6)
    .split(' round')[0]
    .split(' ')
    .map((side) => parseFloat(side));
  const [top, right = top, bottom = top, left = right] = sides;
  const scale = box.width / picture.offsetWidth;
  return {
    left: box.left + left * scale,
    top: box.top + top * scale,
    width: box.width - (left + right) * scale,
    height: box.height - (top + bottom) * scale,
  };
}

const onScreen = ({ top, height }: Seen) => top < window.innerHeight && top + height > 0;

/**
 * Glides each picture from where it was seen (`from`, before the layout changed) to where it
 * now is. The layout is already the new one and is not touched again: a picture is moved and
 * scaled over its old place and cut to its old shape, and all of that runs back to nothing. So
 * no frame of it makes the browser lay the page out, which is what made this stutter when it
 * was done with widths and heights (owner's recording, 2026-12-29). It is never stretched: the
 * scale is the same both ways, and the cut makes up the difference in shape.
 */
export function glidePictures(pictures: HTMLElement[], from: Seen[]): Animation[] {
  // All reading first, then all writing.
  const moves = pictures.flatMap((picture, index) => {
    const old = from[index];
    const now = picture.getBoundingClientRect();
    if (!now.width || !old.width || !(onScreen(old) || onScreen(now))) return [];

    const scale = Math.max(old.width / now.width, old.height / now.height);
    const x = old.left + old.width / 2 - (now.left + now.width / 2);
    const y = old.top + old.height / 2 - (now.top + now.height / 2);
    const cutX = Math.max(0, (now.width - old.width / scale) / 2);
    const cutY = Math.max(0, (now.height - old.height / scale) / 2);
    return [
      {
        picture,
        start: {
          transform: `translate(${x}px, ${y}px) scale(${scale})`,
          clipPath: `inset(${cutY}px ${cutX}px ${cutY}px ${cutX}px round ${RADIUS / scale}px)`,
        },
      },
    ];
  });

  return moves.map(({ picture, start }, order) => {
    // The frame's own corners are scaled with it; the cut draws them instead.
    picture.setAttribute('data-gliding', '');
    const glide = picture.animate(
      [start, { transform: 'none', clipPath: `inset(0px 0px 0px 0px round ${RADIUS}px)` }],
      {
        duration: VIEW_SWITCH.move * 1000,
        delay: order * VIEW_SWITCH.stagger * 1000,
        easing: VIEW_SWITCH.ease,
        // Nothing is left on the picture at rest (AGENTS.md section 2).
        fill: 'backwards',
      }
    );
    glide.onfinish = () => picture.removeAttribute('data-gliding');
    return glide;
  });
}
