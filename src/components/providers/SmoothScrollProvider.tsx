'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';
import { fontsLoaded } from '@/lib/fonts';
import { gsap, ScrollTrigger } from '@/lib/gsap';
import { GLIDE, prefersReducedMotion, SCROLL } from '@/lib/motion';
import { isCovered, opened } from '@/lib/opening';
import { glideWheel, momentum, scrollsInside } from '@/lib/wheelGlide';

let activeLenis: Lenis | null = null;

/** Jump to a position or element without animation, keeping Lenis in step. */
export function jumpTo(target: number | HTMLElement) {
  if (activeLenis) {
    // The page may have just changed height.
    activeLenis.resize();
    activeLenis.scrollTo(target, { immediate: true, force: true });
  } else if (typeof target === 'number') {
    window.scrollTo(0, target);
  } else {
    target.scrollIntoView();
  }
}

/**
 * Runs `change`, which must put its update on the page before it returns (a
 * `flushSync`), and keeps what is on screen where it was. If the change adds or
 * removes height above the screen (error lines appearing in rows scrolled past), the
 * page is scrolled by the same amount in the same frame, so nothing visible moves.
 *
 * Chrome and Firefox already do this themselves (scroll anchoring), so there the shift
 * measured here is zero and nothing is done; Safari has no scroll anchoring, so the
 * whole screen would drop by the new height. Either way the smooth scroller has to be
 * told where the page now is, or its next slide starts from where it was (see
 * `glideTo`); `jumpTo` does that.
 *
 * The anchor is the first of `anchors` whose bottom is on screen.
 */
export function holdPosition(anchors: Array<HTMLElement | null>, change: () => void) {
  const anchor = anchors.find((el) => el && el.getBoundingClientRect().bottom > 0);
  const before = anchor?.getBoundingClientRect().top ?? 0;

  change();

  if (!anchor) return;
  const shift = anchor.getBoundingClientRect().top - before;
  if (Math.abs(shift) >= 0.5) jumpTo(window.scrollY + shift);
}

/**
 * Slides the page to an element, gently (see GLIDE in lib/motion.ts), and calls
 * `onArrive` once it is there. Nothing moves if the element is already well inside
 * the screen. With reduced motion, or no smooth scroller, the element is simply
 * brought into view at once and `onArrive` runs straight away.
 *
 * `onArrive` also runs if the visitor takes over the scroll before it finishes (a
 * timer covers that), so whatever waits for it (focus) is never lost.
 *
 * `middle`: to the middle of the screen exactly, also from elsewhere on the screen.
 */
export function glideTo(el: HTMLElement, onArrive?: () => void, { middle = false } = {}) {
  const height = window.innerHeight;
  const rect = el.getBoundingClientRect();
  const edge = height * GLIDE.margin;

  if (!middle && rect.top >= edge && rect.bottom <= height - edge) {
    onArrive?.();
    return;
  }

  if (!activeLenis || prefersReducedMotion()) {
    el.scrollIntoView({ block: 'center' });
    onArrive?.();
    return;
  }

  // Land with the element's top a share of the free space down the screen, but
  // never closer to the top edge than the margin (a tall element starts there).
  const wanted = middle
    ? (height - rect.height) / 2
    : Math.max(edge, (height - rect.height) * GLIDE.place);
  const duration = GLIDE.duration(Math.abs(rect.top - wanted));

  let arrived = false;
  const arrive = () => {
    if (arrived) return;
    arrived = true;
    window.clearTimeout(timer);
    onArrive?.();
  };
  const timer = window.setTimeout(arrive, duration * 1000 + 150);

  // Lenis keeps its own idea of where the page is, and it only learns of a scroll it
  // did not make from the browser's scroll event, which comes later. When the page has
  // just moved on its own (scroll anchoring, as the error lines of a first Send go in
  // above the screen), a slide would start from the old place, and its first frame
  // would pull the whole page back by the difference: a visible jump before the slide.
  // So tell it the truth (and the new page height) first.
  activeLenis.resize();

  activeLenis.scrollTo(el, { offset: -wanted, duration, easing: GLIDE.ease, onComplete: arrive });
}

/**
 * Slides to the very end of the page, gently (the same slide as `glideTo`). The footer
 * waits under the page and is uncovered at the end, so something in it that gets the
 * keyboard's focus while it is still covered asks for this, or the focus ring would sit
 * hidden under the page: the browser sees the footer as already on screen and does not
 * scroll to it.
 */
export function glideToEnd() {
  if (!activeLenis || prefersReducedMotion()) {
    window.scrollTo(0, document.documentElement.scrollHeight);
    return;
  }
  activeLenis.resize();
  const distance = Math.abs(activeLenis.limit - activeLenis.scroll);
  activeLenis.scrollTo(activeLenis.limit, {
    duration: GLIDE.duration(distance),
    easing: GLIDE.ease,
  });
}

/**
 * Freezes or releases page scrolling while something covers the whole screen
 * (the phone menu). Lenis only handles the wheel, so touch scrolling is stopped
 * with overflow on <html> as well.
 */
export function lockScroll(locked: boolean) {
  const root = document.documentElement;
  if (locked) {
    activeLenis?.stop();
    root.style.overflow = 'hidden';
  } else {
    root.style.overflow = '';
    activeLenis?.start();
  }
}

export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // No `duration` or `easing` here on purpose: the wheel is followed by a spring that
    // keeps its speed from one tick to the next (`glideWheel`, see `SCROLL`), and a
    // slide that wants a duration says so itself (`glideTo`, the links below).
    const push = momentum(SCROLL.momentum);
    const lenis: Lenis = new Lenis({
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 2,
      // A long message scrolls inside its box, but only when there is more of it that way
      // and the page is at rest: a wheel turned as the box passes under the pointer goes on
      // moving the page.
      virtualScroll: (data) =>
        lenis.isScrolling !== 'smooth' && scrollsInside(data) ? false : push(data),
    });
    glideWheel(lenis, SCROLL.glide);
    activeLenis = lenis;

    // Not under the opening's cover (styles/opening.css holds the browser's own scroll).
    if (isCovered()) {
      lenis.stop();
      void opened().then(() => activeLenis === lenis && lenis.start());
    }

    // Smooth-scroll same-page links like <a href="#contact">. Lenis's own
    // `anchors` option doesn't cancel the browser's native jump, and the two
    // fight each other, so the click is handled here instead.
    const onAnchorClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
      const hash = link?.getAttribute('href');
      if (!hash || hash === '#') return;

      const target = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (!target) return;

      event.preventDefault();
      // #top means the very top of the page, not the hero's offset below the navbar.
      lenis.scrollTo(hash === '#top' ? 0 : target, {
        duration: SCROLL.anchor.duration,
        easing: SCROLL.anchor.ease,
      });
      history.pushState(null, '', hash);

      // Move keyboard focus to the section, as a native jump would.
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    };
    document.addEventListener('click', onAnchorClick);

    // Triggers made before the fonts came in were measured in the fallback font; once
    // the real one is in the text above them has changed height, so measure again.
    let unmounted = false;
    // fontsLoaded and not fontsReady: this waits however long the fonts take.
    void fontsLoaded().then(() => !unmounted && ScrollTrigger.refresh());

    // Synchronize Lenis scrolling with GSAP's ScrollTrigger plugin
    lenis.on('scroll', ScrollTrigger.update);

    // Add Lenis's requestAnimationFrame (raf) method to GSAP's ticker
    // This ensures Lenis's smooth scroll animation updates on each GSAP tick
    const lenisRaf = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(lenisRaf);

    // After a stall (a busy phone, a heavy picture) animations carry on from where they were
    // instead of jumping to where they would have been. GSAP does this from 500ms by
    // default, which lets a jump of half a reveal through. The scroll is on the same clock,
    // so the two stay together.
    gsap.ticker.lagSmoothing(100, 33);

    return () => {
      unmounted = true;
      document.removeEventListener('click', onAnchorClick);
      activeLenis = null;
      lenis.destroy();
      gsap.ticker.remove(lenisRaf);
    };
  }, []);

  return <>{children}</>;
}
