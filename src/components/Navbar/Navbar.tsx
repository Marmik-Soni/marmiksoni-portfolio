'use client';

import type { CSSProperties, ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { OpeningName } from '@/components/Opening/OpeningName';
import { TransitionLink } from '@/components/PageTransition/PageTransition';
import { site } from '@/content/site';
import { useMagnetic } from '@/hooks/useMagnetic';
import { MAGNET } from '@/lib/motion';
import { ThemeToggle } from '@/components/ThemeToggle/ThemeToggle';
import { MobileMenu } from './MobileMenu';
import styles from './Navbar.module.css';

interface NavItemProps {
  href: string;
  /** Loads the site again instead of changing page, with the opening. */
  reload?: boolean;
  className: string;
  current?: boolean;
  /** Its turn when the menu arrives in the opening (styles/opening.css). */
  index?: number;
  children: ReactNode;
}

function NavItem({ href, reload, className, current, index, children }: NavItemProps) {
  const ref = useMagnetic(MAGNET.soft);
  const props = {
    ref,
    className: index === undefined ? className : `${className} opening-item`,
    style: index === undefined ? undefined : ({ '--i': index } as CSSProperties),
    'aria-current': current ? ('page' as const) : undefined,
  };

  return reload ? (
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
    <div className={`${styles.top} opening-cover`}>
      <header className={styles.bar}>
        {/* On the home page already, the name opens the site again (the owner, 2027-01-01). */}
        <NavItem href="/" reload={isHome} className={styles.name}>
          <OpeningName />
        </NavItem>

        {/* The links and the theme switch sit together on the right. */}
        <div className={styles.right}>
          <nav className={styles.nav} aria-label="Primary">
            {site.pages.map((page, index) => (
              <NavItem
                key={page.href}
                href={page.href}
                className={styles.link}
                index={index}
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
              index={site.pages.length}
              current={pathname === site.contact.href}
            >
              {site.contact.label}
            </NavItem>
          </nav>

          {/* Phones: the links are hidden, so this opens them full screen. */}
          <MobileMenu />

          <ThemeToggle className={`${styles.theme} opening-item`} />
        </div>
      </header>
    </div>
  );
}
