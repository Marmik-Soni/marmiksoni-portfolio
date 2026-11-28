'use client';

import { useCallback } from 'react';
import { gsap } from '@/lib/gsap';
import { prefersReducedMotion } from '@/lib/motion';

/**
 * Magnetic hover: the element leans toward the mouse, then springs back.
 *
 * Returns a callback ref, so it keeps working if React swaps the DOM node
 * (e.g. an <a> becoming a <Link> after a route change).
 *
 * The element must not have a CSS transition on `transform` (it would fight
 * GSAP), and must not be `display: inline` (transforms do nothing there).
 */
export function useMagnetic(strength: number) {
  return useCallback(
    (el: HTMLElement | null) => {
      if (!el) return;
      // Mouse and trackpad only: touch screens fire emulated mouse events
      // after a tap, which would leave the element stuck off-centre.
      if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
      if (prefersReducedMotion()) return;

      const onMove = (event: PointerEvent) => {
        if (event.pointerType !== 'mouse') return;

        // The rect includes the current offset. Subtract it so we always
        // measure from the resting centre and the pull stays consistent.
        const rect = el.getBoundingClientRect();
        const restX = rect.left + rect.width / 2 - Number(gsap.getProperty(el, 'x'));
        const restY = rect.top + rect.height / 2 - Number(gsap.getProperty(el, 'y'));

        gsap.to(el, {
          x: (event.clientX - restX) * strength,
          y: (event.clientY - restY) * strength,
          duration: 0.5,
          ease: 'power2.out',
          overwrite: 'auto',
        });
      };

      const onLeave = () => {
        gsap.to(el, {
          x: 0,
          y: 0,
          duration: 0.5,
          ease: 'elastic.out(1, 0.4)',
          overwrite: 'auto',
          // AGENTS.md §2: no transform left at rest (Windows ClearType).
          onComplete: () => {
            el.style.transform = 'none';
          },
        });
      };

      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerleave', onLeave);

      return () => {
        el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerleave', onLeave);
        gsap.killTweensOf(el, 'x,y');
        el.style.transform = '';
      };
    },
    [strength]
  );
}
