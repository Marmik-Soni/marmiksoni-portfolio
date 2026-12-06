'use client';

import { useRef, type ComponentPropsWithoutRef, type ElementType } from 'react';
import { gsap, SplitText, useGSAP } from '@/lib/gsap';
import {
  LOAD_DELAY,
  prefersReducedMotion,
  REVEAL,
  TRANSITION_CLASS,
  TRANSITION_REVEAL_DELAY,
} from '@/lib/motion';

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

/**
 * The site's one text reveal. Every line inside the block drifts up out of a
 * mask while it fades in, one after another, top to bottom.
 *
 * Mark what to reveal (the block itself, or anything inside it):
 *   data-reveal       Text that is split into lines. STATIC TEXT ONLY: splitting
 *                     rewrites the DOM, so React must never need to update it.
 *   data-reveal-item  Moves as a single line without being split. Use for
 *                     content React updates. Render it with <RevealItem>.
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

  useGSAP(() => {
    const root = ref.current;
    if (!root || prefersReducedMotion()) return; // text is already visible

    const find = (selector: string) => [
      ...(root.matches(selector) ? [root] : []),
      ...root.querySelectorAll<HTMLElement>(selector),
    ];
    const textBlocks = find('[data-reveal]');
    const items = find('[data-reveal-item]');

    let delay = 0;
    if (when === 'load') {
      delay = document.documentElement.classList.contains(TRANSITION_CLASS)
        ? TRANSITION_REVEAL_DELAY
        : LOAD_DELAY;
    }

    const animate = (lines: Element[], onDone: () => void) => {
      // Lines are now hidden behind their masks, so the blocks can be shown.
      // A data attribute survives SplitText's revert; inline styles may not.
      [...textBlocks, ...items].forEach((el) => el.setAttribute('data-revealed', ''));

      const all = [...lines, ...items].sort((a, b) =>
        a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
      );

      // One timeline, because the drift and the fade run on different clocks.
      // Returned so SplitText can restore it if the text is split again.
      const tl = gsap.timeline({
        delay,
        scrollTrigger:
          when === 'scroll'
            ? { trigger: trigger?.() ?? root, start: start ?? REVEAL.start, once: true }
            : undefined,
        onComplete: () => {
          // AGENTS.md §2: no transforms left at rest (Windows ClearType).
          items.forEach((el) => {
            el.style.transform = 'none';
            el.style.opacity = '';
          });
          onDone();
        },
      });

      tl.from(all, {
        yPercent: REVEAL.from,
        duration: REVEAL.duration,
        ease: REVEAL.ease,
        stagger: REVEAL.stagger,
      }).from(
        all,
        {
          opacity: 0,
          duration: REVEAL.fade.duration,
          ease: REVEAL.fade.ease,
          stagger: REVEAL.stagger,
        },
        0
      );

      return tl;
    };

    if (textBlocks.length === 0) {
      animate([], () => {});
      return;
    }

    SplitText.create(textBlocks, {
      type: 'lines',
      mask: 'lines',
      linesClass: 'reveal-line',
      // Leave the text readable by screen readers as it is.
      aria: 'none',
      // Re-split if fonts arrive or the width changes before the reveal ends.
      autoSplit: true,
      // Put the plain text back when done: it reflows normally again.
      onSplit: (self) => animate(self.lines, () => self.revert()),
    });
  });

  return (
    <Tag ref={ref} {...props}>
      {children}
    </Tag>
  );
}

/** One masked line that is never split, so React can safely update it. */
export function RevealItem({ children, className }: ComponentPropsWithoutRef<'div'>) {
  return (
    <div className={`reveal-line-mask ${className ?? ''}`}>
      <div data-reveal-item="">{children}</div>
    </div>
  );
}
