'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';
import { gsap, ScrollTrigger } from '@/lib/gsap';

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
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 2,
    });
    activeLenis = lenis;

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
      lenis.scrollTo(hash === '#top' ? 0 : target);
      history.pushState(null, '', hash);

      // Move keyboard focus to the section, as a native jump would.
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    };
    document.addEventListener('click', onAnchorClick);

    // Synchronize Lenis scrolling with GSAP's ScrollTrigger plugin
    lenis.on('scroll', ScrollTrigger.update);

    // Add Lenis's requestAnimationFrame (raf) method to GSAP's ticker
    // This ensures Lenis's smooth scroll animation updates on each GSAP tick
    const lenisRaf = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(lenisRaf);

    // Disable GSAP's default lag smoothing to prevent conflicts with Lenis
    gsap.ticker.lagSmoothing(0);

    return () => {
      document.removeEventListener('click', onAnchorClick);
      activeLenis = null;
      lenis.destroy();
      gsap.ticker.remove(lenisRaf);
    };
  }, []);

  return <>{children}</>;
}
