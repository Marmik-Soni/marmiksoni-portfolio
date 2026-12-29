import type Lenis from 'lenis';
import { prefersReducedMotion } from '@/lib/motion';

/**
 * Makes the wheel and trackpad scroll of a Lenis follow a heavy, damped glide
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

interface Glide {
  /** 1/s. How soon the page answers the wheel. Lower is heavier to set off. */
  answer: number;
  /** 1/s, below `answer`. How slowly it runs out. Lower glides for longer. */
  coast: number;
}

export function glideWheel(lenis: Lenis, { answer, coast }: Glide): boolean {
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
  let gliding = false;

  a.fromTo = (from, to, options) => {
    // The wheel's animations have `lerp` below 1 and no duration (Lenis sets `lerp` to
    // 1 for reduced motion, which must stay instant).
    gliding = !options.duration && (options.lerp ?? 1) < 1;
    if (!gliding) speed = 0;
    fromTo(from, to, options);
  };

  a.stop = () => {
    speed = 0;
    stop();
  };

  a.advance = (deltaTime) => {
    if (!gliding || !a.isRunning) {
      // A slide with a duration: let it run, and note how fast it goes, so a wheel tick
      // in the middle of it carries on from that speed instead of stopping dead first.
      const before = a.value;
      advance(deltaTime);
      if (a.isRunning && deltaTime > 0) speed = (a.value - before) / deltaTime;
      return;
    }

    // The exact solution of an overdamped spring over `deltaTime`, so it is as right at
    // 30Hz as at 240Hz: two decays, a quick one that sets off and a slow one that runs out.
    const away = a.value - a.to;
    const quick = -(speed + coast * away) / (answer - coast);
    const slow = away - quick;
    const quickLeft = quick * Math.exp(-answer * deltaTime);
    const slowLeft = slow * Math.exp(-coast * deltaTime);
    a.value = a.to + quickLeft + slowLeft;
    speed = -answer * quickLeft - coast * slowLeft;

    const arrived = Math.abs(a.value - a.to) < REST_DISTANCE && Math.abs(speed) < REST_SPEED;
    if (arrived) {
      a.value = a.to;
      a.stop();
    }
    a.onUpdate?.(a.value, arrived);
  };

  return true;
}

/**
 * Lenis's `virtualScroll` hook: the faster the wheel is rolled, the further each tick carries
 * the page, like something heavy that has been given a push. A single tick moves it as far as
 * the browser would.
 */
export function momentum({ gain, full, memory }: { gain: number; full: number; memory: number }) {
  let push = 0;
  let last = 0;

  return (data: { deltaY: number; event: Event }): boolean => {
    if (!data.event.type.includes('wheel') || prefersReducedMotion()) return true;
    const now = performance.now();
    push = push * Math.exp(-(now - last) / 1000 / memory);
    last = now;
    data.deltaY *= 1 + gain * Math.min(1, push / full);
    push += Math.abs(data.deltaY);
    return true;
  };
}
