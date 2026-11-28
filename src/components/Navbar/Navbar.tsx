'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { site } from '@/content/site';
import { useMagnetic } from '@/hooks/useMagnetic';
import { gsap } from '@/lib/gsap';
import { MAGNET, prefersReducedMotion } from '@/lib/motion';
import { ThemeToggle } from '../ThemeToggle';
import styles from './Navbar.module.css';

interface NavItemProps {
  /** A same-page hash ("#about") or a route ("/contact", "/#about"). */
  href: string;
  className: string;
  current?: boolean;
  children: ReactNode;
}

function NavItem({ href, className, current, children }: NavItemProps) {
  const ref = useMagnetic(MAGNET.soft);
  const props = { ref, className, 'aria-current': current ? ('page' as const) : undefined };

  // Same-page hashes are plain <a>: SmoothScrollProvider scrolls them smoothly
  // and they work without JavaScript. Everything else is a client navigation.
  return href.startsWith('#') ? (
    <a href={href} {...props}>
      {children}
    </a>
  ) : (
    <Link href={href} {...props}>
      {children}
    </Link>
  );
}

export function Navbar() {
  const barRef = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const isHome = pathname === '/';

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
      <NavItem href={isHome ? '#top' : '/'} className={styles.name}>
        {site.name}
      </NavItem>

      <nav className={styles.nav} aria-label="Primary">
        {site.sections.map((section) => (
          <NavItem
            key={section.id}
            href={`${isHome ? '' : '/'}#${section.id}`}
            className={styles.link}
          >
            {section.label}
          </NavItem>
        ))}
        <NavItem
          href={site.contact.href}
          className={styles.link}
          current={pathname === site.contact.href}
        >
          {site.contact.label}
        </NavItem>
      </nav>

      <ThemeToggle className={styles.theme} />
    </header>
  );
}
