import { gsap, SplitText } from '@/lib/gsap';
import { prefersReducedMotion, SERVICES } from '@/lib/motion';
import { ROLL_LINES, rollLines } from '@/lib/rollLines';

/**
 * One text rolls into another, line by line, each line behind a mask: the inspiration's switch
 * (the owner's recording) with the site's own soft landing, the same roll as the contact form's.
 *
 * A roll has a moment to itself (`SERVICES.text.turn`) so the lines never race; whatever was
 * wanted meanwhile comes after it, and only the last of it.
 */
export function switchText(texts: HTMLElement[]) {
  let shown = 0;
  let wanted = 0;
  let turn = 0;
  let playing: gsap.core.Timeline | null = null;
  let split: SplitText | null = null;

  const only = (index: number) =>
    texts.forEach((el, i) => {
      el.style.visibility = i === index ? 'visible' : 'hidden';
    });

  /** Whole again: plain text, which wraps by itself when the window changes. */
  const rest = () => {
    playing?.kill();
    playing = null;
    split?.revert();
    split = null;
    only(shown);
  };

  const next = () => {
    if (turn || wanted === shown) return;
    const old = shown;
    shown = wanted;
    if (prefersReducedMotion()) return rest();

    // The lines on show leave from where they are, landed or not.
    playing?.kill();
    const leaving = split ?? SplitText.create(texts[old], ROLL_LINES);
    const arriving = SplitText.create(texts[shown], ROLL_LINES);
    split = arriving;
    only(shown);
    texts[old].style.visibility = 'visible';

    const gone = () => {
      leaving.revert();
      if (old !== shown) texts[old].style.visibility = 'hidden';
    };
    playing = gsap.timeline({ onComplete: rest });
    rollLines(playing, leaving.lines, arriving.lines, SERVICES.text);

    turn = window.setTimeout(() => {
      turn = 0;
      gone();
      next();
    }, SERVICES.text.turn);
  };

  return {
    show(index: number) {
      wanted = index;
      next();
    },
    stop() {
      window.clearTimeout(turn);
      turn = 0;
      rest();
    },
  };
}
