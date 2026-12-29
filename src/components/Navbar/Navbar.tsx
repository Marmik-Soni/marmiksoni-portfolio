'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { TransitionLink } from '@/components/PageTransition/PageTransition';
import { site } from '@/content/site';
import { useMagnetic } from '@/hooks/useMagnetic';
import { MAGNET } from '@/lib/motion';
import { ThemeToggle } from '@/components/ThemeToggle/ThemeToggle';
import { MobileMenu } from './MobileMenu';
import styles from './Navbar.module.css';

interface NavItemProps {
  /** A same-page hash ("#top") or a route ("/contact", "/about"). */
  href: string;
  className: string;
  current?: boolean;
  children: ReactNode;
}

function NavItem({ href, className, current, children }: NavItemProps) {
  const ref = useMagnetic(MAGNET.soft);
  const props = { ref, className, 'aria-current': current ? ('page' as const) : undefined };

  // Same-page hashes are plain <a>: SmoothScrollProvider scrolls them smoothly
  // and they work without JavaScript. Everything else changes page.
  return href.startsWith('#') ? (
    <a href={href} {...props}>
      {children}
    </a>
  ) : (
    <TransitionLink href={href} {...props}>
      {children}
    </TransitionLink>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const isHome = pathname === '/';

  return (
    // The bar fades in (opacity), so it cannot be the opaque layer itself: `.top` is, and
    // it sits above the footer that waits pinned under the page (globals.css "Footer
    // curtain"), the same layer as the page's `main`.
    <div className={styles.top}>
      <header className={styles.bar}>
        <NavItem href={isHome ? '#top' : '/'} className={styles.name}>
          {site.name}
        </NavItem>

        {/* The links and the theme switch sit together on the right. */}
        <div className={styles.right}>
          <nav className={styles.nav} aria-label="Primary">
            {site.pages.map((page) => (
              <NavItem
                key={page.href}
                href={page.href}
                className={styles.link}
                // Work stays marked while you read one of its case studies.
                current={pathname === page.href || pathname.startsWith(`${page.href}/`)}
              >
                {page.label}
              </NavItem>
            ))}
            {/* A dot under the link marks the page you are on (aria-current). */}
            <NavItem
              href={site.contact.href}
              className={styles.link}
              current={pathname === site.contact.href}
            >
              {site.contact.label}
            </NavItem>
          </nav>

          {/* Phones: the links are hidden, so this opens them full screen. */}
          <MobileMenu />

          <ThemeToggle className={styles.theme} />
        </div>
      </header>
    </div>
  );
}
