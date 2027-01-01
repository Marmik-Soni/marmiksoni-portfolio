'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import { TransitionLink } from '@/components/PageTransition/PageTransition';
import { lockScroll } from '@/components/providers/SmoothScrollProvider';
import { ThemeToggle } from '@/components/ThemeToggle/ThemeToggle';
import { site } from '@/content/site';
import { useHydrated } from '@/hooks/useHydrated';
import navStyles from './Navbar.module.css';
import styles from './MobileMenu.module.css';

/**
 * 'closed'  : hidden (it fades out).
 * 'open'    : covers the screen.
 * 'instant' : hidden at once, no fade. Set once the page transition has
 *             photographed the screen with the menu on it, so the new page is
 *             photographed without the menu and never with a half-faded one.
 */
type MenuState = 'closed' | 'open' | 'instant';

/** The phone menu: a "Menu" button in the bar (768px and below, where the links
 *  are hidden) and a full-screen list of the pages. The screen is covered by a
 *  portal on <body>, because a fixed element inside `.page` would be sized to the
 *  page (it has will-change: transform), not to the screen. */
export function MobileMenu() {
  const [state, setState] = useState<MenuState>('closed');
  const mounted = useHydrated();
  const pathname = usePathname();
  const isHome = pathname === '/';
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef(false);

  // A new page (the back button, say) always closes the menu.
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setState('closed');
  }

  const open = state === 'open';

  useEffect(() => {
    if (!open) return;

    const page = document.querySelector('.page');
    const button = buttonRef.current;
    // Nothing behind the menu can be reached by keyboard or screen reader.
    page?.setAttribute('inert', '');
    lockScroll(true);
    menuRef.current?.querySelector<HTMLElement>('a[href]')?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      restoreFocus.current = true;
      setState('closed');
    };
    // Turning the phone sideways or resizing past the breakpoint hides the
    // button, so the menu must not stay open without it.
    const wide = window.matchMedia('(min-width: 769px)');
    const onWide = () => {
      if (wide.matches) setState('closed');
    };
    document.addEventListener('keydown', onKey);
    wide.addEventListener('change', onWide);

    return () => {
      document.removeEventListener('keydown', onKey);
      wide.removeEventListener('change', onWide);
      page?.removeAttribute('inert');
      lockScroll(false);
      // Back to the button after closing it, unless the menu closed to go to a page.
      if (restoreFocus.current) {
        restoreFocus.current = false;
        button?.focus();
      }
    };
  }, [open]);

  const close = () => {
    restoreFocus.current = true;
    setState('closed');
  };
  /**
   * A link to another page was tapped. The menu stays up until the page
   * transition has photographed the screen (so the window opens over the menu
   * the visitor was looking at, not a gap), then goes at once: a fade would be
   * photographed half-done. The lines drop away as part of the transition itself
   * (globals.css), at the same time as the window rises. Tapping the page you
   * are on just closes the menu.
   */
  const leave = (href: string) => setState(href === pathname ? 'closed' : 'instant');

  const current = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const links = [...site.pages, site.contact];

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`${styles.toggle} opening-item`}
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setState('open')}
      >
        Menu
      </button>

      {mounted &&
        createPortal(
          <div
            id="mobile-menu"
            ref={menuRef}
            className={styles.menu}
            data-state={state}
            data-lenis-prevent=""
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
          >
            <div className={styles.screen}>
              {/* The same row as the bar underneath, so the name stays where it is and
                  "Menu" becomes "Close". */}
              <div className={styles.top}>
                {isHome ? (
                  // Opens the site again (Navbar).
                  // eslint-disable-next-line @next/next/no-html-link-for-pages
                  <a href="/" className={navStyles.name}>
                    {site.name}
                  </a>
                ) : (
                  <TransitionLink href="/" className={navStyles.name} onCovered={() => leave('/')}>
                    {site.name}
                  </TransitionLink>
                )}
                <button type="button" className={styles.close} onClick={close}>
                  Close
                </button>
              </div>

              {/* The pages and the theme switch, low and to the right, where the thumb is.
                  The page you are on is the lighter link: you are already there. */}
              <div className={styles.bottom}>
                <nav className={styles.links} aria-label="Primary">
                  {links.map((link, index) => (
                    <div key={link.href} className={`reveal-line-mask ${styles.item}`}>
                      <TransitionLink
                        href={link.href}
                        className={`${styles.rise} ${styles.link}`}
                        style={{ '--i': index } as CSSProperties}
                        aria-current={current(link.href) ? 'page' : undefined}
                        onCovered={() => leave(link.href)}
                      >
                        {link.label}
                      </TransitionLink>
                    </div>
                  ))}
                </nav>

                {/* The same icon as the desktop bar. Not inside a text mask: it leans toward
                    the pointer, and a mask would clip that (AGENTS.md section 6). */}
                <ThemeToggle className={styles.theme} />
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
