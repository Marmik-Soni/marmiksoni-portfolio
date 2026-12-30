'use client';

import { useRef, type ReactNode } from 'react';
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap';
import { STEPS } from '@/lib/motion';
import styles from './Process.module.css';

const clamp = gsap.utils.clamp;

/** 1 up to `from`, 0 from `to`, and a soft curve in between. */
function fadeOver(from: number, to: number, value: number) {
  const t = clamp(0, 1, (value - from) / (to - from));
  return 1 - t * t * (3 - 2 * t);
}

/**
 * Holds the screen while the opening and the steps take turns in the same two places (see
 * `STEPS` in lib/motion.ts). The slides are the elements inside with `data-slide`, in order;
 * in each, `data-slide-text` and `data-slide-photo` are what moves.
 *
 * One number, `at`, says what is on screen: 0 is the opening, 1 the first step, 1.5 halfway to
 * the second. Everything is drawn from it, so a change can turn round at any moment. Where the
 * screen does not hold (`STEPS.held`) this does nothing and the slides are plain rows.
 */
export function HeldSteps({ children }: { children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const trackEl = track.current;
    const stageEl = stage.current;
    if (!trackEl || !stageEl) return;

    const slides = [...stageEl.querySelectorAll<HTMLElement>('[data-slide]')].map((el) => ({
      el,
      text: el.querySelector<HTMLElement>('[data-slide-text]')!,
      photo: el.querySelector<HTMLElement>('[data-slide-photo]')!,
    }));
    const last = slides.length - 1;

    const hold = () => {
      let start = 0;
      let perStep = 1;
      let height = 0;
      let at = -1;
      let speed = 0;
      let drawn = '';

      /** The scroll in steps: 0 as the screen starts to hold, 1 a step's worth later. */
      const scrolled = () => (window.scrollY - start) / perStep;
      const wanted = () => clamp(0, last, Math.floor(scrolled() + 1 - STEPS.opening));

      const draw = () => {
        const scroll = scrolled();
        const key = `${at.toFixed(4)} ${scroll.toFixed(4)} ${height}`;
        if (key === drawn) return;
        drawn = key;

        slides.forEach(({ el, text, photo }, index) => {
          /** Above 0 it is still to come, below 0 it has been. */
          const away = clamp(-1, 1, index - at);
          const shown = fadeOver(0.1, 0.5, Math.abs(away));
          text.style.opacity = shown === 1 ? '' : `${shown}`;
          // AGENTS.md §2: no transform left at rest.
          text.style.transform =
            away === 0 ? 'none' : `translate3d(0, ${away * STEPS.travel * height}px, 0)`;
          el.toggleAttribute('data-waiting', shown === 0);

          // Its middle of the hold is where the photo sits straight. A little over its own
          // height when it waits, for the spare part above it.
          const middle = index === 0 ? 0 : index + 0.5 - (1 - STEPS.opening);
          const drift = clamp(-1, 1, (middle - scroll) * 2) * STEPS.drift;
          const slide = away > 0 ? away * 1.08 : away * STEPS.giveWay;
          photo.style.transform = `translate3d(0, ${(slide + drift) * height}px, 0)`;
          // Under the photo that covers it, or still below the frame. The portrait has a
          // description, so it is left for screen readers.
          photo.style.visibility = index > 0 && Math.abs(away) === 1 ? 'hidden' : '';
        });
      };

      const measure = () => {
        start = trackEl.getBoundingClientRect().top + window.scrollY;
        perStep = Math.max(1, (trackEl.offsetHeight - stageEl.offsetHeight) / last);
        height = slides[0]?.photo.parentElement?.offsetHeight ?? 0;
      };

      const tick = (_time: number, deltaTime: number) => {
        const target = wanted();
        // A critically damped spring, solved exactly, so it is the same at 60 and 144Hz.
        const dt = deltaTime / 1000;
        const from = at - target;
        const push = speed + STEPS.pace * from;
        const left = Math.exp(-STEPS.pace * dt);
        at = target + (from + push * dt) * left;
        speed = (speed - STEPS.pace * push * dt) * left;
        if (Math.abs(at - target) < 0.0005 && Math.abs(speed) < 0.005) {
          at = target;
          speed = 0;
        }
        draw();
      };

      /** Not seen, so nothing plays: it is simply on the right step. */
      const settle = () => {
        at = wanted();
        speed = 0;
        draw();
      };

      // Works, and keeps its pictures on the graphics card, only while it is near the screen.
      const near = ScrollTrigger.create({
        trigger: trackEl,
        start: 'top bottom+=50%',
        end: 'bottom top-=50%',
        onRefresh: (self) => {
          measure();
          if (!self.isActive || at < 0) settle();
          else draw();
        },
        onToggle: ({ isActive }) => {
          stageEl.toggleAttribute('data-live', isActive);
          settle();
          gsap.ticker.remove(tick);
          if (!isActive) return;
          gsap.ticker.add(tick);
          // The browser does not load a lazy picture that waits outside its frame, so they
          // are asked for here, and unpacked before they are needed.
          stageEl.querySelectorAll('img').forEach((img) => {
            img.loading = 'eager';
            img.decode().catch(() => {});
          });
        },
      });
      measure();
      settle();
      slides.forEach(({ el }) => el.setAttribute('data-placed', ''));

      return () => {
        near.kill();
        gsap.ticker.remove(tick);
        stageEl.removeAttribute('data-live');
        slides.forEach(({ el, text, photo }) => {
          el.removeAttribute('data-waiting');
          el.removeAttribute('data-placed');
          [text, photo].forEach((part) => part.removeAttribute('style'));
        });
      };
    };

    // Not gsap.matchMedia: when its answer changed (a window made wider), ScrollTrigger put
    // the page back to the top.
    const query = window.matchMedia(STEPS.held);
    let release: (() => void) | undefined;
    const follow = () => {
      release?.();
      release = query.matches ? hold() : undefined;
    };
    follow();
    query.addEventListener('change', follow);
    return () => {
      query.removeEventListener('change', follow);
      release?.();
    };
  });

  return (
    <div ref={track} className={styles.track}>
      <div ref={stage} className={styles.stage}>
        {children}
      </div>
    </div>
  );
}
