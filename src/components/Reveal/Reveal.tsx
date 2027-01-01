'use client';

import { useRef, type ComponentPropsWithoutRef, type ElementType } from 'react';
import { afterFonts } from '@/lib/fonts';
import { gsap, ScrollTrigger, SplitText, useGSAP } from '@/lib/gsap';
import {
  arrivalDelay,
  prefersReducedMotion,
  REVEAL,
  REVEAL_SCROLL,
  scrollFade,
} from '@/lib/motion';
import { wasRestored } from '@/lib/restored';
import { revealPartStart, revealStart } from '@/lib/revealStart';

type RevealProps = ComponentPropsWithoutRef<'div'> & {
  as?: ElementType;
  /** "load" for text visible as the page opens; "scroll" for everything else. */
  when?: 'load' | 'scroll';
  /**
   * For a block that waits for something else to reach `start` and not for itself: the
   * footer's headline sits still under the page, so it is the page's bottom edge that
   * tells when it is uncovered. Only for `when="scroll"`.
   */
  trigger?: () => Element | null;
  start?: string;
};

/** A word with a hyphen inside it ("user-friendly"): letters, a hyphen, letters. */
const HYPHENATED = /([\p{L}\p{N}’']+(?:-[\p{L}\p{N}’']+)+)/u;

/**
 * Holds every hyphenated word in a block together on one line, so the lines the split
 * measures are the lines the plain text has once the split is reverted.
 *
 * SplitText measures where lines break with each word in an inline-block, which cannot
 * break inside itself, so it never cuts "high-fidelity" in two. The browser does, after
 * the hyphen, once the text is plain again: the lines re-wrap when the reveal ends, a
 * block can lose a line, and everything below it jumps a second or two after it
 * appeared. A no-wrap span makes the plain text keep the word whole too (the same
 * rule as `whole()` in SetParagraph: "no cutting words", owner, 2026-12-06). The span
 * is in the DOM before the split, so the revert brings it back with the text. Text that
 * is already held together (SetParagraph's own spans) is left alone. Only for text that
 * React never updates, which is what `data-reveal` is for.
 */
function keepHyphenatedWordsWhole(block: HTMLElement) {
  const found: Text[] = [];
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (HYPHENATED.test(node.nodeValue ?? '')) found.push(node as Text);
  }

  found.forEach((text) => {
    const parent = text.parentElement;
    if (!parent || getComputedStyle(parent).whiteSpace.startsWith('nowrap')) return;

    // split() with a capture group alternates: plain text, a word, plain text, a word...
    const pieces: Array<string | HTMLSpanElement> = [];
    text.data.split(HYPHENATED).forEach((piece, index) => {
      if (piece === '') return;
      if (index % 2 === 0) {
        pieces.push(piece);
        return;
      }
      const whole = document.createElement('span');
      whole.style.whiteSpace = 'nowrap';
      whole.textContent = piece;
      pieces.push(whole);
    });
    text.replaceWith(...pieces);
  });
}

/**
 * The site's one text reveal. Every line inside the block lifts a little into
 * place while it fades in, one just after another, top to bottom. Nothing is masked.
 *
 * Mark what to reveal (the block itself, or anything inside it):
 *   data-reveal       Text that is split into lines. STATIC TEXT ONLY: splitting
 *                     rewrites the DOM, so React must never need to update it.
 *   data-reveal-item  Moves as a single line without being split. Use for
 *                     content React updates. Render it with <RevealItem>.
 *
 * Scrolled to, the block comes in as one: its first line brings the rest. `data-reveal-pack` on
 * something around it (or on the block) ties a picture and a text together (lib/revealStart.ts).
 */
export function Reveal({
  as: Tag = 'div',
  when = 'scroll',
  trigger,
  start,
  children,
  ...props
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useGSAP((_, contextSafe) => {
    const root = ref.current;
    if (!root || prefersReducedMotion()) return; // text is already visible

    const find = (selector: string) => [
      ...(root.matches(selector) ? [root] : []),
      ...root.querySelectorAll<HTMLElement>(selector),
    ];
    const textBlocks = find('[data-reveal]');
    const items = find('[data-reveal-item]');

    // Back to a page they have seen: everything is simply there.
    if (wasRestored()) {
      textBlocks.forEach(keepHyphenatedWordsWhole);
      [...textBlocks, ...items].forEach((el) => el.setAttribute('data-revealed', ''));
      return;
    }

    const delay = when === 'load' ? arrivalDelay() : 0;

    const scrolledTo = when === 'scroll' && !trigger;

    // What comes in together: all of it, unless an end of it is marked to follow.
    const grouped = new Map<Element, HTMLElement[]>([[root, []]]);
    [...textBlocks, ...items].forEach((el) => {
      const part = el.closest('[data-reveal-part]') ?? root;
      grouped.set(part, [...(grouped.get(part) ?? []), el]);
    });
    const parts = [...grouped.values()]
      .filter((pieces) => pieces.length > 0)
      .map((pieces) => ({ pieces, started: false }));

    const inOrder = (lines: Element[]) =>
      [...lines, ...items].sort((a, b) =>
        a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
      );

    // The lines are about to be made see-through, so the blocks can be shown.
    // A data attribute survives SplitText's revert; inline styles may not.
    const showBlocks = () =>
      [...textBlocks, ...items].forEach((el) => el.setAttribute('data-revealed', ''));

    let waiting: ScrollTrigger[] = [];
    let playing: gsap.core.Tween[] = [];
    const stop = () => {
      waiting.forEach((one) => one.kill());
      playing.forEach((one) => one.kill());
      waiting = [];
      playing = [];
    };

    const animateParts = (lines: Element[], onDone: () => void) => {
      stop();
      const rest = (el: Element) => gsap.set(el, { clearProps: 'transform,opacity' });
      const all = inOrder(lines);
      let left = parts.length;
      const partDone = () => {
        left -= 1;
        if (left === 0) onDone();
      };

      const { share, most } = REVEAL_SCROLL.lift;
      const lifts = new Map(
        all.map((el) => [el, Math.min(most, el.getBoundingClientRect().height * share)])
      );

      const linesOf = (part: (typeof parts)[number]) =>
        all.filter((el) => part.pieces.some((piece) => piece.contains(el)));

      const [beginning] = parts;
      let first: ScrollTrigger | undefined;
      parts.forEach((part, index) => {
        const own = linesOf(part);
        // Split again (the width changed) after it had started: it has been seen, so it stays.
        if (part.started || own.length === 0) {
          own.forEach(rest);
          partDone();
          return;
        }

        const play = (velocity: number, delay: number) => {
          part.started = true;
          const fade = scrollFade(velocity);
          const stagger = Math.min(
            REVEAL_SCROLL.stagger,
            (fade * REVEAL_SCROLL.spread) / own.length
          );
          playing.push(
            gsap.to(own, {
              y: 0,
              duration: REVEAL_SCROLL.duration,
              ease: REVEAL.ease,
              stagger,
              delay,
              onComplete: () => {
                own.forEach(rest); // AGENTS.md §2
                partDone();
              },
            }),
            gsap.to(own, { opacity: 1, duration: fade, ease: REVEAL.fade.ease, stagger, delay })
          );
        };
        gsap.set(own, { y: (index: number) => lifts.get(own[index]) ?? 0, opacity: 0 });
        const one = ScrollTrigger.create({
          trigger: part.pieces[0],
          start: () =>
            index === 0 ? revealStart(part.pieces) : revealPartStart(part.pieces, beginning.pieces),
          once: true,
          onEnter: (self) => {
            // Together with the beginning: after its last line.
            const together = index > 0 && self.start === first?.start;
            const wait = together ? linesOf(beginning).length * REVEAL_SCROLL.stagger : 0;
            play(self.getVelocity(), wait);
          },
        });
        if (index === 0) first = one;
        waiting.push(one);
      });
      showBlocks();
    };

    const animate = (lines: Element[], onDone: () => void) => {
      if (scrolledTo) return animateParts(lines, onDone);
      showBlocks();

      const all = inOrder(lines);

      // One timeline, because the drift and the fade run on different clocks.
      // Returned so SplitText can restore it if the text is split again.
      const tl = gsap.timeline({
        delay,
        scrollTrigger:
          when === 'scroll' ? { trigger: trigger?.() ?? root, start, once: true } : undefined,
        onComplete: () => {
          // AGENTS.md §2: no transforms left at rest (Windows ClearType).
          items.forEach((el) => {
            el.style.transform = 'none';
            el.style.opacity = '';
          });
          onDone();
        },
      });

      // Uncovered by a scroll (the footer), it takes the same time as what is scrolled to.
      const { duration, stagger } = when === 'scroll' ? REVEAL_SCROLL : REVEAL;
      const fade = when === 'scroll' ? REVEAL_SCROLL.fade : REVEAL.fade.duration;

      tl.from(all, {
        yPercent: REVEAL.from,
        duration,
        ease: REVEAL.ease,
        stagger,
      }).from(
        all,
        {
          opacity: 0,
          duration: fade,
          ease: REVEAL.fade.ease,
          stagger,
        },
        0
      );

      return tl;
    };

    const begin = () => {
      if (textBlocks.length === 0) {
        animate([], () => {});
        return;
      }

      textBlocks.forEach(keepHyphenatedWordsWhole);

      SplitText.create(textBlocks, {
        type: 'lines',
        linesClass: 'reveal-line',
        // Leave the text readable by screen readers as it is.
        aria: 'none',
        // Re-split if the width changes before the reveal ends (and, if the fonts
        // never came in time, when they do).
        autoSplit: true,
        // Put the plain text back when done: it reflows normally again.
        onSplit: (self) => animate(self.lines, () => self.revert()),
      });
    };

    // The text is hidden until it is revealed, so it can wait for the fonts: split in
    // the fallback font, it would jump when the real one arrives (see fontsReady).
    const cancel = afterFonts(contextSafe, begin);
    return () => {
      cancel();
      stop();
    };
  });

  return (
    <Tag ref={ref} {...props}>
      {children}
    </Tag>
  );
}

/**
 * One line that is never split, so React can safely update it. `follows`: it comes after a
 * picture, so it waits until it is on the screen instead of starting with its block.
 */
export function RevealItem({
  children,
  className,
  follows,
}: ComponentPropsWithoutRef<'div'> & { follows?: boolean }) {
  return (
    <div className={className} data-reveal-part={follows ? '' : undefined}>
      <div data-reveal-item="">{children}</div>
    </div>
  );
}
