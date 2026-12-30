'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { gsap } from '@/lib/gsap';
import { prefersReducedMotion, REVEAL, REVEAL_SCROLL, ROWS } from '@/lib/motion';
import styles from './Process.module.css';

/**
 * The list of services, one of them always open. Its rows are the `li`s inside: each has a
 * `button` and a `data-row-picture`.
 *
 * Nothing changes size. Every row is a full opaque sheet, its picture included, lying over the
 * one before, and a row "opens" because the sheets after it slide down off its picture
 * (Process.module.css). So only transforms and opacity move, the list keeps its height, and the
 * row under the mouse is still under it when the slide ends, wherever the mouse is.
 */
export function OpenRows({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const list = ref.current;
    if (!list) return;

    const rows = [...list.children].map((el) => ({
      el: el as HTMLElement,
      button: el.querySelector('button')!,
      picture: el.querySelector<HTMLElement>('[data-row-picture]')!,
      open: 0,
      speed: 0,
    }));
    rows[0].open = 1;
    let current = 0;

    const draw = () => {
      let before = 0;
      rows.forEach(({ el, picture, open }) => {
        el.style.setProperty('--row-open', `${open}`);
        // `--open` is the height of a picture's part, so this holds at any width.
        el.style.transform = `translateY(calc(var(--open) * ${before}))`;
        // Under the next sheet, whose edge may fall between two pixels.
        picture.parentElement!.style.visibility = open > 0 ? 'visible' : 'hidden';
        picture.style.transform = open === 1 ? 'none' : `scale(${1 + ROWS.zoom * (1 - open)})`;
        before += open;
      });
    };

    const tick = (_time: number, deltaTime: number) => {
      const dt = deltaTime / 1000;
      const left = Math.exp(-ROWS.pace * dt);
      let resting = true;
      // One critically damped spring for all, so what they are open always adds up to one.
      rows.forEach((row, index) => {
        const target = index === current ? 1 : 0;
        const from = row.open - target;
        const push = row.speed + ROWS.pace * from;
        row.open = target + (from + push * dt) * left;
        row.speed = (row.speed - ROWS.pace * push * dt) * left;
        if (Math.abs(row.open - target) > 0.0004 || Math.abs(row.speed) > 0.004) resting = false;
      });
      if (resting) settle();
      else draw();
    };

    const settle = () => {
      gsap.ticker.remove(tick);
      rows.forEach((row, index) => {
        row.open = index === current ? 1 : 0;
        row.speed = 0;
      });
      draw();
    };

    const open = (index: number) => {
      window.clearTimeout(resting);
      if (index === current) return;
      current = index;
      rows.forEach(({ button }, i) => button.setAttribute('aria-expanded', `${i === index}`));

      // Rows that move up may now be higher than where their text was going to be revealed.
      rows.slice(0, index + 1).forEach(({ el }) => {
        const lines = [...el.querySelectorAll('.reveal-line, [data-reveal-item]')].filter(
          (line) => getComputedStyle(line).opacity === '0'
        );
        if (lines.length)
          gsap.to(lines, { y: 0, opacity: 1, duration: REVEAL_SCROLL.fade, ease: REVEAL.ease });
      });

      if (prefersReducedMotion()) settle();
      else {
        gsap.ticker.remove(tick);
        gsap.ticker.add(tick);
      }
    };

    /** Opened without a mouse, its title may end up above the screen: bring it back. */
    const keepInView = (index: number) => {
      const top =
        list.getBoundingClientRect().top + rows[index].el.offsetTop - rows[0].el.offsetTop;
      const room = window.innerHeight * 0.12;
      if (top < room)
        window.scrollBy({
          top: top - room,
          behavior: prefersReducedMotion() ? 'instant' : 'smooth',
        });
    };

    const rowOf = (target: EventTarget | null) =>
      rows.findIndex(({ el }) => el.contains(target as Node | null));

    // The mouse. Only a hand moving it counts: when the page scrolls or a row slides, the
    // browser reports a move too, from the very same place.
    let resting = 0;
    let waiting = -1;
    let x = -1;
    let y = -1;
    let scrolledAt = -Infinity;
    const onScroll = () => {
      scrolledAt = performance.now();
      window.clearTimeout(resting);
      waiting = -1;
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      if (event.clientX === x && event.clientY === y) return;
      x = event.clientX;
      y = event.clientY;
      if (performance.now() - scrolledAt < ROWS.afterScroll) return;
      const index = rowOf(event.target);
      if (index === waiting) return;
      window.clearTimeout(resting);
      waiting = index;
      if (index >= 0 && index !== current)
        resting = window.setTimeout(() => open(index), ROWS.rest);
    };
    const onLeave = () => {
      window.clearTimeout(resting);
      waiting = -1;
    };

    const onClick = (event: MouseEvent) => {
      const index = rowOf(event.target);
      if (index < 0 || index === current) return;
      open(index);
      keepInView(index);
    };
    const onFocus = (event: FocusEvent) => {
      const index = rowOf(event.target);
      if (index < 0 || !(event.target as Element).matches(':focus-visible')) return;
      open(index);
      keepInView(index);
    };

    // Near the screen: the pictures under the other rows are loaded and unpacked before they
    // are needed, and the rows are kept on the graphics card.
    const near = new IntersectionObserver(
      ([entry]) => {
        list.toggleAttribute('data-live', entry.isIntersecting);
        if (!entry.isIntersecting) return;
        list.querySelectorAll('img').forEach((img) => {
          img.loading = 'eager';
          img.decode().catch(() => {});
        });
      },
      { rootMargin: '60% 0%' }
    );
    near.observe(list);

    window.addEventListener('scroll', onScroll, { passive: true });
    list.addEventListener('pointermove', onMove);
    list.addEventListener('pointerleave', onLeave);
    list.addEventListener('click', onClick);
    list.addEventListener('focusin', onFocus);
    return () => {
      near.disconnect();
      gsap.ticker.remove(tick);
      window.clearTimeout(resting);
      window.removeEventListener('scroll', onScroll);
      list.removeEventListener('pointermove', onMove);
      list.removeEventListener('pointerleave', onLeave);
      list.removeEventListener('click', onClick);
      list.removeEventListener('focusin', onFocus);
    };
  }, []);

  return (
    <ol ref={ref} className={styles.list}>
      {children}
    </ol>
  );
}
