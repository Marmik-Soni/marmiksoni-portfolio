import { gsap, SplitText } from '@/lib/gsap';
import { prefersReducedMotion, SERVICES } from '@/lib/motion';
import { ROLL_LINES } from '@/lib/rollLines';
import { keepHyphenatedWordsWhole } from '@/lib/wholeWords';

/** One line of the text: where it is on the reel (0 is the first service), its speed, and the
 *  service it is being pulled to. `next` are the pulls still on their way to it. */
interface Line {
  at: number;
  speed: number;
  to: number;
  next: { time: number; to: number }[];
}

/**
 * The five texts on one reel, in the order of the names, and the service on the screen pulls
 * the reel to its text. There is no animation per choice: a new one only moves the pull, so the reel turns
 * from wherever it is, at the speed it has. Nothing has to finish first and nothing races, however
 * fast the page goes (the owner, 2026-12-31: "This is perfect").
 *
 * Every line is on its own reel behind its own mask, each a moment after the one above.
 */
export function switchText(texts: HTMLElement[]) {
  const { pull, trail, gap, fade, blur } = SERVICES.reel;
  // Or a line breaks elsewhere once the text is plain again, and its words jump.
  texts.forEach(keepHyphenatedWordsWhole);

  let chosen = 0;
  let splits: SplitText[] = [];
  let lines: Line[] = [];
  /** Seconds the reel has been turning. */
  let clock = 0;

  const only = (index: number) =>
    texts.forEach((el, i) => {
      el.style.visibility = i === index ? 'visible' : 'hidden';
    });

  /** Whole again: plain text, which wraps by itself when the window changes. */
  const rest = () => {
    gsap.ticker.remove(turn);
    splits.forEach((split) => split.revert());
    splits = [];
    lines = [];
    only(chosen);
  };

  const draw = () =>
    splits.forEach((split, service) => {
      let seen = false;
      split.lines.forEach((el, row) => {
        const { at, speed } = lines[row];
        const away = service - at;
        // Clear on its place, gone before the edge of the mask, faint while it only passes by.
        const opacity = Math.max(0, 1 - Math.abs(away) * fade) / (1 + (speed / blur) ** 2);
        const style = (el as HTMLElement).style;
        style.opacity = String(opacity);
        style.transform = `translateY(${away * gap}%)`;
        seen ||= opacity > 0;
      });
      texts[service].style.visibility = seen ? 'visible' : 'hidden';
    });

  function turn(_time: number, delta: number) {
    const seconds = Math.min(delta / 1000, 0.05);
    clock += seconds;
    for (const line of lines) {
      while (line.next.length && line.next[0].time <= clock) line.to = line.next.shift()!.to;
      // A critically damped spring, solved exactly: it lands softly, never past its place, and
      // the same at any frame rate.
      const away = line.at - line.to;
      const push = line.speed + pull * away;
      const left = Math.exp(-pull * seconds);
      line.at = line.to + (away + push * seconds) * left;
      line.speed = (line.speed - pull * push * seconds) * left;
    }
    const landed = lines.every(
      ({ at, speed, to, next }) =>
        !next.length && to === chosen && Math.abs(at - to) < 0.002 && Math.abs(speed) < 0.02
    );
    if (landed) rest();
    else draw();
  }

  return {
    show(index: number) {
      if (index === chosen) return;
      const from = chosen;
      chosen = index;
      if (prefersReducedMotion()) return rest();
      if (!splits.length) {
        splits = texts.map((el) => SplitText.create(el, ROLL_LINES));
        const rows = Math.max(...splits.map((split) => split.lines.length));
        lines = Array.from({ length: rows }, () => ({ at: from, speed: 0, to: from, next: [] }));
        draw();
        gsap.ticker.add(turn);
      }
      lines.forEach((line, row) => line.next.push({ time: clock + row * trail, to: index }));
    },
    stop: rest,
  };
}
