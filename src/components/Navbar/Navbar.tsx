'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { prefersReducedMotion } from '@/lib/motion';
import { ThemeToggle } from '../ThemeToggle';
import styles from './Navbar.module.css';

// Only sections that exist on the page. Add "Process" back once that section
// is built, so the nav never points at nothing.
// Plain <a> (not next/link) for same-page hashes: Lenis (`anchors: true`)
// handles the smooth scroll, and they work without JavaScript too.
const navLinks = [
  { href: '#about', label: 'About' },
  { href: '#work', label: 'Work' },
  { href: '#contact', label: 'Drop me a line' },
];

export function Navbar() {
  const barRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      // Very smooth, effortless full-bar fade in. Starting state
      // (opacity 0, -15px) comes from Navbar.module.css.
      gsap.to(barRef.current, {
        opacity: 1,
        y: 0,
        duration: 1.5,
        ease: 'power3.out',
        delay: 0.4, // Delays just enough so the eye is drawn to the Hero text first
        onComplete: () => {
          if (barRef.current) {
            barRef.current.style.transform = 'none';
          }
        },
      });
    });

    return () => ctx.revert();
  }, []);

  return (
    <header className={`grid-12 ${styles.bar}`} ref={barRef}>
      <a href="#top" className={styles.name}>
        Marmik Soni
      </a>

      <nav className={styles.nav} aria-label="Primary">
        {navLinks.map((link) => (
          <a key={link.href} href={link.href}>
            {link.label}
          </a>
        ))}
      </nav>

      <ThemeToggle className={styles.theme} />
    </header>
  );
}
