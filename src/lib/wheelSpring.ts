import type Lenis from 'lenis';

/**
 * Makes the wheel and trackpad scroll of a Lenis follow a critically damped spring
 * instead of Lenis's own tween (see `SCROLL` in `lib/motion.ts` for why).
 *
 * Lenis does all the input work (which events count, nested scroll areas, locking,
 * units, the page's limits) and starts a "smooth" animation from the page's position
 * to a new target on every tick. What it animates with is its `Animate` object, which
 * is not public; this replaces how that object moves, and only for animations that
 * were asked for without a duration (the wheel's: `lerp` set, no `duration`). A slide
 * with a duration (`glideTo`, the in-page links) runs as it always did. The speed is
 * kept between restarts, which is the whole point: a restart changes the target and
 * nothing else.
 *
 * If a later Lenis changes that object, nothing is replaced and the page scrolls
 * with Lenis's own smoothing, as before.
 */
type AnimateOptions = {
  lerp?: number;
  duration?: number;
  easing?: (t: number) => number;
  onStart?: () => void;
  onUpdate?: (value: number, completed: boolean) => void;
};

type LenisAnimate = {
  isRunning: boolean;
  value: number;
  to: number;
  onUpdate?: (value: number, completed: boolean) => void;
  fromTo: (from: number, to: number, options: AnimateOptions) => void;
  advance: (deltaTime: number) => void;
  stop: () => void;
};

/** Close enough to stop: under this far (px) from the target, and under this fast (px/s). */
const REST_DISTANCE = 0.4;
const REST_SPEED = 8;

export function springWheel(lenis: Lenis, stiffness: number): boolean {
  const animate = (lenis as unknown as { animate?: Partial<LenisAnimate> }).animate;
  if (
    !animate ||
    typeof animate.fromTo !== 'function' ||
    typeof animate.advance !== 'function' ||
    typeof animate.stop !== 'function'
  ) {
    return false;
  }
  const a = animate as LenisAnimate;
  const fromTo = a.fromTo.bind(a);
  const advance = a.advance.bind(a);
  const stop = a.stop.bind(a);

  let speed = 0;
  let springing = false;

  a.fromTo = (from, to, options) => {
    // The wheel's animations have `lerp` below 1 and no duration (Lenis sets `lerp` to
    // 1 for reduced motion, which must stay instant).
    springing = !options.duration && (options.lerp ?? 1) < 1;
    if (!springing) speed = 0;
    fromTo(from, to, options);
  };

  a.stop = () => {
    speed = 0;
    stop();
  };

  a.advance = (deltaTime) => {
    if (!springing || !a.isRunning) {
      // A slide with a duration: let it run, and note how fast it goes, so a wheel tick
      // in the middle of it carries on from that speed instead of stopping dead first.
      const before = a.value;
      advance(deltaTime);
      if (a.isRunning && deltaTime > 0) speed = (a.value - before) / deltaTime;
      return;
    }

    // The exact solution of a critically damped spring over `deltaTime`, so it is as
    // right at 30Hz as at 240Hz.
    const away = a.value - a.to;
    const decay = Math.exp(-stiffness * deltaTime);
    const carried = speed + stiffness * away;
    a.value = a.to + (away + carried * deltaTime) * decay;
    speed = (speed - stiffness * carried * deltaTime) * decay;

    const arrived = Math.abs(a.value - a.to) < REST_DISTANCE && Math.abs(speed) < REST_SPEED;
    if (arrived) {
      a.value = a.to;
      a.stop();
    }
    a.onUpdate?.(a.value, arrived);
  };

  return true;
}
